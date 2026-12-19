// Скелет человечка: суставы задаются координатами сцены в метрах (x — вперёд, y — вверх, z — вправо).
// В описаниях поз (PoseSpec) ось z, наоборот, направлена влево: так удобнее писать симметричные позы.
// Формат позы один и тот же для упражнений, заданных вручную, и для будущего импорта из видео.

export type Vec3 = [number, number, number];

export const JOINTS = [
  'pelvis', 'waist', 'neck', 'head',
  'shoulderL', 'elbowL', 'wristL',
  'shoulderR', 'elbowR', 'wristR',
  'hipL', 'kneeL', 'ankleL', 'toeL',
  'hipR', 'kneeR', 'ankleR', 'toeR',
] as const;

export type Joint = (typeof JOINTS)[number];
export type Pose = Record<Joint, Vec3>;

/** Кости в порядке обхода от таза: [родитель, потомок, длина]. */
export const BONES: [Joint, Joint, number][] = [
  ['pelvis', 'waist', 0.25],
  ['waist', 'neck', 0.25],
  ['neck', 'head', 0.2],
  ['neck', 'shoulderL', 0.18],
  ['shoulderL', 'elbowL', 0.28],
  ['elbowL', 'wristL', 0.26],
  ['neck', 'shoulderR', 0.18],
  ['shoulderR', 'elbowR', 0.28],
  ['elbowR', 'wristR', 0.26],
  ['pelvis', 'hipL', 0.1],
  ['hipL', 'kneeL', 0.42],
  ['kneeL', 'ankleL', 0.42],
  ['ankleL', 'toeL', 0.17],
  ['pelvis', 'hipR', 0.1],
  ['hipR', 'kneeR', 0.42],
  ['kneeR', 'ankleR', 0.42],
  ['ankleR', 'toeR', 0.17],
];

/** Расстояние от носков до середины тела в упоре лёжа. */
const PLANK_CENTER = 0.62;

/** Высота центра сустава, стоящего на полу. */
export const FLOOR_OFFSET = 0.05;

export interface Keyframe {
  /** Момент внутри одного повтора, 0..1. */
  t: number;
  pose: Pose;
  /** Проходная поза: движение через неё идёт без остановки (обычно в каждой позе есть короткая пауза). */
  through?: boolean;
}

/** Неподвижный предмет на сцене (опора, перекладина): стержень между двумя точками, метры. */
export interface Prop {
  from: Vec3;
  to: Vec3;
  radius: number;
}

export interface Exercise {
  id: string;
  name: string;
  /** Длительность одного повтора в секундах. */
  period: number;
  /** Ключевые позы по возрастанию t; после последней движение возвращается к первой. */
  keyframes: Keyframe[];
  /**
   * Движение, заданное формулой: поза (без привязки к полу) в момент phase, 0..1 внутри повтора.
   * Если задано, ключевые позы не используются.
   */
  motion?: (phase: number) => Pose;
  /**
   * feet — стопы остаются на месте; plank — упор лёжа: носки на месте, кисти на полу;
   * none — тело только опускается на пол; hang — вис: кисти неподвижны в начале координат
   * (высота перекладины задаётся сдвигом offset).
   */
  anchor: 'feet' | 'plank' | 'none' | 'hang';
  /** Кисти, стоящие на полу, остаются на месте весь повтор (например, в отжиманиях). */
  pinHands?: boolean;
  /** Высота тела над полом в метрах в момент phase (0..1) — для прыжков; без неё тело всегда на полу. */
  lift?: (phase: number) => number;
  /** Развернуть человечка на 180 градусов вокруг вертикали, например лицом к камере. */
  turn?: boolean;
  /** Сдвиг человечка по сцене после привязки к полу, метры: чтобы тело было в центре кадра. */
  offset?: Vec3;
  /** Предметы, которые рисуются рядом с человечком; координаты — в сцене, после привязки к полу. */
  props?: Prop[];
}

const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return l < 1e-6 ? [0, 0, 0] : [v[0] / l, v[1] / l, v[2] / l];
};

const mirror = (v: Vec3): Vec3 => [v[0], v[1], -v[2]];

/** Направления сегментов тела; для парных задаётся левая сторона, правая зеркалится по z. */
export interface PoseSpec {
  /** Туловище: от таза вверх. Если chest не задан, туловище прямое. */
  spine?: Vec3;
  /** Верхняя половина туловища (от поясницы к шее); отличается от spine при прогибе или округлении спины. */
  chest?: Vec3;
  head?: Vec3;
  upperArm?: Vec3;
  forearm?: Vec3;
  thigh?: Vec3;
  shin?: Vec3;
  /** Ступня: от голеностопа к носку, по умолчанию стоит на полу носком вперёд и чуть наружу. */
  foot?: Vec3;
  /** Линия плеч: от шеи к левому плечу, по умолчанию [0, 0, 1]. Меняется при развороте корпуса. */
  shoulders?: Vec3;
  /** Линия таза: от центра таза к левому бедру, по умолчанию [0, 0, 1]. */
  hips?: Vec3;
  /**
   * Сдвиг таза от его обычного места, метры: нужен, когда человечек шагает и опорная ступня должна
   * остаться на месте (см. keepFoot). Действует при привязке anchor: none; высоту задаёт пол.
   */
  pelvis?: Vec3;
  /**
   * Правая сторона, если она отличается от левой. Направления здесь настоящие, без зеркального отражения;
   * чего нет — берётся зеркально с левой стороны.
   */
  right?: Pick<PoseSpec, 'upperArm' | 'forearm' | 'thigh' | 'shin' | 'foot'>;
}

/** Направления левых конечностей, если они не заданы: руки и ноги вниз, ступня вперёд. */
export const DEFAULT_LIMBS: { upperArm: Vec3; thigh: Vec3; foot: Vec3 } = {
  upperArm: [0, -1, 0.1],
  thigh: [0, -1, 0.1],
  foot: [1, 0, 0.2],
};

/** Строит позу из направлений сегментов; без поля right она симметрична относительно плоскости x-y. */
export function buildPose(spec: PoseSpec): Pose {
  const spine = spec.spine ?? [0, 1, 0];
  const chest = spec.chest ?? spine;
  const upperArm = spec.upperArm ?? DEFAULT_LIMBS.upperArm;
  const thigh = spec.thigh ?? DEFAULT_LIMBS.thigh;
  const foot = spec.foot ?? DEFAULT_LIMBS.foot;
  const shoulders = spec.shoulders ?? [0, 0, 1];
  const hips = spec.hips ?? [0, 0, 1];
  const right = spec.right ?? {};
  const upperArmR = right.upperArm ?? mirror(upperArm);
  const thighR = right.thigh ?? mirror(thigh);
  const negate = (v: Vec3): Vec3 => [-v[0], -v[1], -v[2]];
  const dirs: Record<string, Vec3> = {
    waist: spine,
    neck: chest,
    head: spec.head ?? chest,
    shoulderL: shoulders,
    shoulderR: negate(shoulders),
    elbowL: upperArm,
    elbowR: upperArmR,
    wristL: spec.forearm ?? upperArm,
    wristR: right.forearm ?? (right.upperArm ? upperArmR : mirror(spec.forearm ?? upperArm)),
    hipL: hips,
    hipR: negate(hips),
    kneeL: thigh,
    kneeR: thighR,
    ankleL: spec.shin ?? thigh,
    toeL: foot,
    ankleR: right.shin ?? (right.thigh ? thighR : mirror(spec.shin ?? thigh)),
    toeR: right.foot ?? mirror(foot),
  };
  const pose = { pelvis: spec.pelvis ?? [0, 0, 0] } as Pose;
  for (const [from, to, len] of BONES) {
    const d = norm(dirs[to]);
    const p = pose[from];
    pose[to] = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len];
  }
  // В описании позы ось z направлена влево от человечка, а в сцене (x вперёд, y вверх, правая система
  // координат) она указывает вправо. Без этого отражения левая и правая стороны менялись бы местами.
  for (const j of JOINTS) pose[j] = [pose[j][0], pose[j][1], -pose[j][2]];
  return pose;
}

const smooth = (k: number) => k * k * (3 - 2 * k);

const direction = (pose: Pose, from: Joint, to: Joint): Vec3 => {
  const f = pose[from];
  const t = pose[to];
  return norm([t[0] - f[0], t[1] - f[1], t[2] - f[2]]);
};

/** Поворот единичного вектора a к b по кратчайшей дуге, k = 0..1. */
function slerp(a: Vec3, b: Vec3, k: number): Vec3 {
  const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const angle = Math.acos(dot);
  // Почти совпадают либо строго противоположны (дуга не определена) — достаточно прямой.
  if (angle < 1e-4 || Math.PI - angle < 1e-4) {
    const mixed = norm([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]);
    return mixed[0] === 0 && mixed[1] === 0 && mixed[2] === 0 ? a : mixed;
  }
  const wa = Math.sin((1 - k) * angle) / Math.sin(angle);
  const wb = Math.sin(k * angle) / Math.sin(angle);
  return [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb];
}

/**
 * Поза упражнения в момент phase (0..1 внутри повтора): по формуле движения либо интерполяцией
 * между ключевыми позами с восстановлением длин костей; затем привязка к полу.
 */
export function samplePose(ex: Exercise, phase: number): Pose {
  const pose = groundedPose(ex, phase);
  // В висе кисти держатся за перекладину всегда, на полу — только пока стоят на нём.
  const hanging = ex.anchor === 'hang';
  if (!ex.pinHands && !hanging) return pose;

  // Опорные кисти не скользят: их место на полу берётся из начала повтора.
  let pins = handPins.get(ex);
  if (!pins) {
    const start = groundedPose(ex, 0);
    pins = { L: start.wristL, R: start.wristR };
    handPins.set(ex, pins);
  }
  pinHand(pose, 'L', pins.L, hanging);
  pinHand(pose, 'R', pins.R, hanging);
  return pose;
}

const handPins = new WeakMap<Exercise, { L: Vec3; R: Vec3 }>();
const UPPER_ARM = 0.28;
const FOREARM = 0.26;
/** На этой высоте над полом кисть уже считается свободной и к месту не притягивается. */
const PIN_RELEASE = 0.12;

/**
 * Ставит кисть в закреплённую точку, сгибая руку в локте (плечо остаётся на месте).
 * Чем выше кисть поднята над полом, тем слабее притяжение, чтобы рука отрывалась от пола без рывка.
 */
function pinHand(pose: Pose, side: 'L' | 'R', pin: Vec3, always: boolean): void {
  const shoulder = pose[`shoulder${side}`];
  const elbow = pose[`elbow${side}`];
  const wrist = pose[`wrist${side}`];
  const weight = always ? 1 : Math.max(0, 1 - (wrist[1] - FLOOR_OFFSET) / PIN_RELEASE);
  if (weight === 0) return;

  const target = wrist.map((v, i) => v + (pin[i] - v) * weight) as Vec3;
  const toTarget: Vec3 = [target[0] - shoulder[0], target[1] - shoulder[1], target[2] - shoulder[2]];
  const reach = Math.hypot(...toTarget);
  const dist = Math.min(Math.max(reach, Math.abs(UPPER_ARM - FOREARM) + 1e-4), UPPER_ARM + FOREARM - 1e-4);
  const dir = norm(toTarget);

  // Локоть лежит в плоскости, заданной его прежним положением: сторона сгиба сохраняется.
  const along = (dist * dist + UPPER_ARM * UPPER_ARM - FOREARM * FOREARM) / (2 * dist);
  const out = Math.sqrt(Math.max(0, UPPER_ARM * UPPER_ARM - along * along));
  const e: Vec3 = [elbow[0] - shoulder[0], elbow[1] - shoulder[1], elbow[2] - shoulder[2]];
  const dot = e[0] * dir[0] + e[1] * dir[1] + e[2] * dir[2];
  let bend = norm([e[0] - dir[0] * dot, e[1] - dir[1] * dot, e[2] - dir[2] * dot]);
  if (bend[0] === 0 && bend[1] === 0 && bend[2] === 0) bend = norm([0, -dir[2], dir[1]]);

  pose[`elbow${side}`] = shoulder.map((v, i) => v + dir[i] * along + bend[i] * out) as Vec3;
  pose[`wrist${side}`] = shoulder.map((v, i) => v + dir[i] * dist) as Vec3;
}

/** Поза с привязкой к полу, без закрепления кистей. */
function groundedPose(ex: Exercise, phase: number): Pose {
  const pose = standingPose(ex, phase);
  if (ex.turn) for (const j of JOINTS) pose[j] = [-pose[j][0], pose[j][1], -pose[j][2]];
  const [dx, dy, dz] = ex.offset ?? [0, 0, 0];
  const lift = dy + (ex.lift?.(phase) ?? 0);
  if (dx !== 0 || lift !== 0 || dz !== 0) {
    for (const j of JOINTS) pose[j] = [pose[j][0] + dx, pose[j][1] + lift, pose[j][2] + dz];
  }
  return pose;
}

/** Поза, поставленная на пол, без учёта прыжка. */
function standingPose(ex: Exercise, phase: number): Pose {
  if (ex.motion) return ground(ex.motion(phase), ex.anchor);

  const kfs = ex.keyframes;
  let a = kfs[kfs.length - 1];
  let b = kfs[0];
  let k = 0;
  if (kfs.length > 1) {
    let i = kfs.findIndex((f) => f.t > phase);
    if (i === -1) i = kfs.length;
    a = kfs[(i - 1 + kfs.length) % kfs.length];
    b = kfs[i % kfs.length];
    const ta = i === 0 ? a.t - 1 : a.t;
    const tb = i === kfs.length ? b.t + 1 : b.t;
    const u = (phase - ta) / (tb - ta);
    // У проходной позы нет замедления: разгон только от обычной позы, торможение только к обычной.
    if (a.through && b.through) k = u;
    else if (b.through) k = u * u;
    else if (a.through) k = 1 - (1 - u) * (1 - u);
    else k = smooth(u);
  }

  // Таз движется по прямой, а каждая кость поворачивается от одного направления к другому
  // с постоянной угловой скоростью: длины костей сохраняются, рывков при больших поворотах нет.
  const pa = a.pose.pelvis;
  const pb = b.pose.pelvis;
  const out = {
    pelvis: [pa[0] + (pb[0] - pa[0]) * k, pa[1] + (pb[1] - pa[1]) * k, pa[2] + (pb[2] - pa[2]) * k],
  } as Pose;
  for (const [from, to, len] of BONES) {
    const d = slerp(direction(a.pose, from, to), direction(b.pose, from, to), k);
    const p = out[from];
    out[to] = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len];
  }

  return ground(out, ex.anchor);
}

/** Привязывает позу к полу согласно правилу anchor; изменяет и возвращает переданную позу. */
function ground(out: Pose, anchor: Exercise['anchor']): Pose {
  if (anchor === 'hang') {
    // Вис: середина между кистями — в начале координат, пол на положение тела не влияет.
    const shift = [0, 1, 2].map((i) => -(out.wristL[i] + out.wristR[i]) / 2);
    for (const j of JOINTS) out[j] = [out[j][0] + shift[0], out[j][1] + shift[1], out[j][2] + shift[2]];
    return out;
  }

  if (anchor === 'plank') {
    // Упор лёжа: носки на месте, тело поворачивается вокруг них, пока нижняя кисть не коснётся пола.
    // Опорной может быть и одна рука — вторая при этом свободна.
    // Точка опоры — носок, стоящий на полу; если на полу оба, то середина между ними.
    // Поднятая нога на опору не влияет, поэтому тело не смещается, когда ею машут.
    const ay = Math.min(out.toeL[1], out.toeR[1]);
    const wl = Math.max(0, 1 - (out.toeL[1] - ay) / PIN_RELEASE);
    const wr = Math.max(0, 1 - (out.toeR[1] - ay) / PIN_RELEASE);
    const ax = (out.toeL[0] * wl + out.toeR[0] * wr) / (wl + wr);
    const az = (out.toeL[2] * wl + out.toeR[2] * wr) / (wl + wr);
    const angle = -Math.min(
      Math.atan2(out.wristL[1] - ay, out.wristL[0] - ax),
      Math.atan2(out.wristR[1] - ay, out.wristR[0] - ax),
    );
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (const j of JOINTS) {
      const x = out[j][0] - ax;
      const y = out[j][1] - ay;
      // Сдвиг ставит середину тела в центр сцены: камера за человечком не следит.
      out[j] = [x * cos - y * sin - PLANK_CENTER, x * sin + y * cos + FLOOR_OFFSET, out[j][2] - az];
    }
    return out;
  }

  // Привязка к полу: нижняя точка тела стоит на земле, стопы не скользят.
  let minY = Infinity;
  for (const j of JOINTS) minY = Math.min(minY, out[j][1]);
  let dx = 0;
  let dz = 0;
  if (anchor === 'feet') {
    dx = -(out.ankleL[0] + out.ankleR[0]) / 2;
    dz = -(out.ankleL[2] + out.ankleR[2]) / 2;
  }
  const dy = FLOOR_OFFSET - minY;
  for (const j of JOINTS) {
    const p = out[j];
    out[j] = [p[0] + dx, p[1] + dy, p[2] + dz];
  }
  return out;
}
