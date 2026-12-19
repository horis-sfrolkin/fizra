import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BONES, JOINTS, type Joint, type Pose, type Prop } from './skeleton';

const UP = new THREE.Vector3(0, 1, 0);

/** Цвета человечка: обычные и серые на время отдыха, когда он только показывает следующее упражнение. */
const COLORS = { body: 0x5fb4ff, head: 0xffc861, restBody: 0x8a93a0, restHead: 0xb3b9c3 };

/** Вертикальный угол обзора камеры на широком экране, градусы. */
const BASE_FOV = 40;
/** Экран уже этого соотношения сторон считается узким: обзор по ширине дальше не сужается. */
const MIN_ASPECT = 1.25;

/** Половина толщины туловища (спереди назад) в тазу и на пояснице. */
const TORSO_HALF_DEPTH = 0.05;
/** Радиус шеи. */
const NECK_RADIUS = 0.055;
/** Половина толщины туловища вверху, у плеч: чуть больше радиуса шеи, чтобы шея не выступала наружу. */
const SHOULDER_HALF_DEPTH = NECK_RADIUS + 0.002;
/** Половина ширины туловища на уровне таза, поясницы и плеч: в плечах шире, чем в тазу. */
const HALF_WIDTH = { pelvis: 0.14, waist: 0.16, neck: 0.21 };

/** Точек в одном поперечном сечении пластины (чётное число). */
const RING_POINTS = 20;
/** Углы сечений скруглённого торца: от плоской части (0) до самой кромки (90 градусов). */
const CAP_ANGLES = [90, 60, 30, 0].map((deg) => (deg * Math.PI) / 180);

/**
 * Плоский широкий элемент туловища со скруглёнными краями. Поверхность натянута на ряд сечений;
 * каждое сечение — прямоугольник с полукруглыми боками.
 */
class Plate {
  readonly mesh: THREE.Mesh;
  private positions: Float32Array;
  private point = new THREE.Vector3();

  constructor(material: THREE.Material, rings: number) {
    this.positions = new Float32Array(rings * RING_POINTS * 3);
    const index: number[] = [];
    for (let r = 0; r < rings - 1; r++) {
      for (let i = 0; i < RING_POINTS; i++) {
        const a = r * RING_POINTS + i;
        const b = r * RING_POINTS + ((i + 1) % RING_POINTS);
        index.push(a, b, b + RING_POINTS, a, b + RING_POINTS, a + RING_POINTS);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geometry.setIndex(index);
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
  }

  /** Задаёт сечение номер ring: side — вбок, depth — вперёд (единичные векторы). */
  setRing(
    ring: number,
    center: THREE.Vector3,
    side: THREE.Vector3,
    depth: THREE.Vector3,
    halfWidth: number,
    halfDepth: number,
  ): void {
    const half = RING_POINTS / 2;
    for (let i = 0; i < RING_POINTS; i++) {
      const right = i < half;
      const angle = -Math.PI / 2 + (Math.PI * (right ? i : i - half)) / (half - 1);
      const dir = right ? 1 : -1;
      const across = dir * (halfWidth - halfDepth + halfDepth * Math.cos(angle));
      const along = dir * halfDepth * Math.sin(angle);
      this.point.copy(center).addScaledVector(side, across).addScaledVector(depth, along);
      this.point.toArray(this.positions, (ring * RING_POINTS + i) * 3);
    }
  }

  /**
   * Скруглённый торец: занимает сечения с first по first + CAP_ANGLES.length - 1, последнее из них —
   * полное сечение в точке center; outward — направление наружу от пластины.
   */
  setCap(
    first: number,
    reversed: boolean,
    center: THREE.Vector3,
    side: THREE.Vector3,
    depth: THREE.Vector3,
    outward: THREE.Vector3,
    halfWidth: number,
    halfDepth: number,
  ): void {
    const d = halfDepth;
    CAP_ANGLES.forEach((angle, i) => {
      const ring = reversed ? first + CAP_ANGLES.length - 1 - i : first + i;
      const c = center.clone().addScaledVector(outward, d * Math.sin(angle));
      this.setRing(ring, c, side, depth, halfWidth - d * (1 - Math.cos(angle)), d * Math.cos(angle));
    });
  }

  update(): void {
    const geometry = this.mesh.geometry;
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  }
}

/** Сцена с упрощённым 3D-человечком: конечности из цилиндров и шаров, туловище из двух пластин. */
export class FigureView {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 50);
  private controls: OrbitControls;
  private joints = new Map<Joint, THREE.Mesh>();
  private bones: THREE.Mesh[] = [];
  private props = new THREE.Group();
  private shownProps?: Prop[];
  private propMaterial = new THREE.MeshStandardMaterial({ color: 0x7d8796, roughness: 0.8 });
  private bodyMaterials: THREE.MeshStandardMaterial[] = [];
  private headMaterial!: THREE.MeshStandardMaterial;
  private resting = false;
  private lowerTorso!: Plate;
  private upperTorso!: Plate;
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.scene.background = new THREE.Color(0x10141c);

    // Камера неподвижна; расстояние подобрано так, чтобы в кадр помещались и упражнения лёжа,
    // и подтягивания на перекладине.
    this.camera.position.set(2.15, 1.5, 2.97);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.set(0, 0.9, 0);
    this.controls.enablePan = false;
    this.controls.minDistance = 2;
    this.controls.maxDistance = 9;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;

    this.scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x20242c, 1.4));
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(2, 5, 3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -3;
    sun.shadow.camera.right = 3;
    sun.shadow.camera.top = 3;
    sun.shadow.camera.bottom = -3;
    this.scene.add(sun);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(6, 64),
      new THREE.MeshStandardMaterial({ color: 0x1b222e, roughness: 1 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    const grid = new THREE.GridHelper(12, 24, 0x2c3646, 0x232b38);
    grid.position.y = 0.001;
    this.scene.add(grid);

    const body = new THREE.MeshStandardMaterial({ color: COLORS.body, roughness: 0.55 });
    const accent = new THREE.MeshStandardMaterial({ color: COLORS.head, roughness: 0.55 });
    const sphere = new THREE.SphereGeometry(1, 20, 14);
    const cylinder = new THREE.CylinderGeometry(1, 1, 1, 14);

    for (const j of JOINTS) {
      // Шариков в суставах нет: сфера лишь скругляет стык и торец, она той же толщины, что и кость.
      const r =
        j === 'head' ? 0.11
        : j === 'neck' ? NECK_RADIUS
        : j.startsWith('toe') || j.startsWith('ankle') ? 0.045
        : 0.04;
      const m = new THREE.Mesh(sphere, j === 'head' ? accent : body);
      m.scale.setScalar(r);
      m.castShadow = true;
      // Таз и поясница скрыты внутри пластин туловища.
      m.visible = j !== 'pelvis' && j !== 'waist';
      this.scene.add(m);
      this.joints.set(j, m);
    }
    for (const [from, to] of BONES) {
      const m = new THREE.Mesh(cylinder, body);
      m.userData.radius =
        to === 'head' ? NECK_RADIUS
        : from === 'pelvis' || from === 'neck' ? TORSO_HALF_DEPTH
        : to.startsWith('toe') ? 0.045
        : 0.04;
      m.castShadow = true;
      // Позвоночник, линии плеч и таза не рисуются: они внутри пластин туловища.
      m.visible = to === 'head' || (from !== 'pelvis' && from !== 'waist' && from !== 'neck');
      this.scene.add(m);
      this.bones.push(m);
    }

    const flat = new THREE.MeshStandardMaterial({
      color: COLORS.body,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    this.lowerTorso = new Plate(flat, CAP_ANGLES.length + 1);
    this.upperTorso = new Plate(flat, CAP_ANGLES.length + 1);
    this.scene.add(this.lowerTorso.mesh, this.upperTorso.mesh, this.props);
    this.bodyMaterials = [body, flat];
    this.headMaterial = accent;

    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  private resize(): void {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // На узком (вертикальном) экране угол обзора расширяется, чтобы человечек лёжа помещался по ширине.
    const base = Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2));
    const widen = Math.max(1, MIN_ASPECT / this.camera.aspect);
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(base * widen));
    this.camera.updateProjectionMatrix();
  }

  /** Строит пластины туловища по линиям таза и плеч; на пояснице сечение — среднее между ними. */
  private updateTorso(pose: Pose): void {
    const v = (j: Joint) => new THREE.Vector3().fromArray(pose[j]);
    const pelvis = v('pelvis');
    const waist = v('waist');
    const neck = v('neck');
    const hips = v('hipL').sub(v('hipR')).normalize();
    const shoulders = v('shoulderL').sub(v('shoulderR')).normalize();
    const middle = hips.clone().add(shoulders);
    if (middle.lengthSq() < 1e-6) middle.copy(hips);
    middle.normalize();
    const depth = (side: THREE.Vector3, from: THREE.Vector3, to: THREE.Vector3) =>
      new THREE.Vector3().crossVectors(side, to.clone().sub(from)).normalize();

    const atPelvis = depth(hips, pelvis, waist);
    const atWaist = depth(middle, pelvis, neck);
    const atNeck = depth(shoulders, waist, neck);
    const down = pelvis.clone().sub(waist).normalize();
    const up = neck.clone().sub(waist).normalize();
    const n = CAP_ANGLES.length;
    // Нижний элемент: скруглённый край у таза, затем сечение на пояснице.
    this.lowerTorso.setCap(0, false, pelvis, hips, atPelvis, down, HALF_WIDTH.pelvis, TORSO_HALF_DEPTH);
    this.lowerTorso.setRing(n, waist, middle, atWaist, HALF_WIDTH.waist, TORSO_HALF_DEPTH);
    // Верхний элемент: сечение на пояснице, затем скруглённый край у плеч.
    this.upperTorso.setRing(0, waist, middle, atWaist, HALF_WIDTH.waist, TORSO_HALF_DEPTH);
    this.upperTorso.setCap(1, true, neck, shoulders, atNeck, up, HALF_WIDTH.neck, SHOULDER_HALF_DEPTH);
    this.lowerTorso.update();
    this.upperTorso.update();
  }

  /** Перестраивает предметы сцены, когда меняется упражнение. */
  private showProps(props: Prop[] | undefined): void {
    if (props === this.shownProps) return;
    this.shownProps = props;
    for (const m of this.props.children) (m as THREE.Mesh).geometry.dispose();
    this.props.clear();
    for (const prop of props ?? []) {
      const from = new THREE.Vector3().fromArray(prop.from);
      const to = new THREE.Vector3().fromArray(prop.to);
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(prop.radius, from.distanceTo(to), 6, 12), this.propMaterial);
      m.position.copy(from).add(to).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(UP, to.sub(from).normalize());
      m.castShadow = true;
      this.props.add(m);
    }
  }

  /**
   * Ставит человечка в позу и рисует кадр; props — предметы текущего упражнения,
   * resting — упражнение сейчас не выполняется (отдых, пауза, до старта): человечек серый.
   */
  render(pose: Pose, props?: Prop[], resting = false): void {
    if (resting !== this.resting) {
      this.resting = resting;
      for (const m of this.bodyMaterials) m.color.setHex(resting ? COLORS.restBody : COLORS.body);
      this.headMaterial.color.setHex(resting ? COLORS.restHead : COLORS.head);
    }
    this.showProps(props);
    for (const j of JOINTS) this.joints.get(j)!.position.fromArray(pose[j]);
    BONES.forEach(([from, to], i) => {
      const m = this.bones[i];
      this.a.fromArray(pose[from]);
      this.b.fromArray(pose[to]);
      const len = this.a.distanceTo(this.b);
      m.position.copy(this.a).add(this.b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(UP, this.b.sub(this.a).normalize());
      m.scale.set(m.userData.radius, len, m.userData.radius);
    });

    this.updateTorso(pose);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
