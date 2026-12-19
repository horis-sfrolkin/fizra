import { buildPose, DEFAULT_LIMBS, type Exercise, type PoseSpec, type Prop, type Vec3 } from './skeleton';

/** Ключевая поза упражнения: момент внутри повтора (0..1) и направления сегментов тела. */
export interface PoseAt extends PoseSpec {
  t: number;
  /** Проходная поза: без остановки в ней (см. Keyframe.through). */
  through?: boolean;
}

export interface ExerciseSpec {
  /** Название: показывается на экране и произносится голосом. */
  name: string;
  /** Длительность одного повтора в секундах; в плане зарядки её можно переопределить. */
  period: number;
  /** Привязка к полу, по умолчанию feet (см. Exercise.anchor). */
  anchor?: Exercise['anchor'];
  /** Кисти, стоящие на полу, не скользят по нему (см. Exercise.pinHands). */
  pinHands?: boolean;
  /** Прыжок: высота над полом в метрах в момент phase (см. Exercise.lift). */
  lift?: (phase: number) => number;
  /** Развернуть человечка на 180 градусов вокруг вертикали (см. Exercise.turn). */
  turn?: boolean;
  /** Сдвиг человечка вместе с предметами по сцене, метры: чтобы всё упражнение было в центре кадра. */
  offset?: Vec3;
  /** Неподвижные предметы на сцене, например опора для ног; координаты — до сдвига offset. */
  props?: Prop[];
  /** Ключевые позы по возрастанию t; после последней движение возвращается к первой. */
  poses?: PoseAt[];
  /**
   * Вместо ключевых поз — формула: направления сегментов тела в момент phase (0..1 внутри повтора).
   * Удобно для плавных круговых движений, которые плохо складываются из отдельных поз.
   */
  motion?: (phase: number) => PoseSpec;
}

export type ExerciseDef = Omit<Exercise, 'id'>;

/**
 * Описывает упражнение. Файл src/exercises/<id>.ts должен экспортировать результат по умолчанию;
 * имя файла становится идентификатором, по которому упражнение указывается в плане зарядки.
 */
export function defineExercise(spec: ExerciseSpec): ExerciseDef {
  const { motion } = spec;
  const offset = spec.offset ?? [0, 0, 0];
  const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  if (!motion && !spec.poses?.length) throw new Error(`Упражнение "${spec.name}": нужны poses или motion`);
  return {
    name: spec.name,
    period: spec.period,
    anchor: spec.anchor ?? 'feet',
    pinHands: spec.pinHands,
    lift: spec.lift,
    turn: spec.turn,
    offset: spec.offset,
    props: spec.props?.map((p) => ({ ...p, from: add(p.from, offset), to: add(p.to, offset) })),
    keyframes: (spec.poses ?? []).map(({ t, through, ...pose }) => ({ t, through, pose: buildPose(pose) })),
    motion: motion && ((phase) => buildPose(motion(phase))),
  };
}

/** Зеркальная поза: левая и правая стороны меняются местами (для упражнений "на другую сторону"). */
export function mirrorPose(spec: PoseSpec): PoseSpec {
  const flip = (v: Vec3): Vec3 => [v[0], v[1], -v[2]];
  const opt = (v: Vec3 | undefined) => v && flip(v);
  const r = spec.right ?? {};
  const upperArm = spec.upperArm ?? DEFAULT_LIMBS.upperArm;
  const thigh = spec.thigh ?? DEFAULT_LIMBS.thigh;
  return {
    spine: opt(spec.spine),
    chest: opt(spec.chest),
    head: opt(spec.head),
    // Линии плеч и таза направлены к левой стороне, которая теперь была правой.
    shoulders: spec.shoulders && [-spec.shoulders[0], -spec.shoulders[1], spec.shoulders[2]],
    hips: spec.hips && [-spec.hips[0], -spec.hips[1], spec.hips[2]],
    pelvis: opt(spec.pelvis),
    // Новая левая сторона — отражение прежней правой (а если та не задавалась, она и так была зеркальной).
    upperArm: r.upperArm ? flip(r.upperArm) : spec.upperArm,
    forearm: r.forearm ? flip(r.forearm) : r.upperArm ? undefined : spec.forearm,
    thigh: r.thigh ? flip(r.thigh) : spec.thigh,
    shin: r.shin ? flip(r.shin) : r.thigh ? undefined : spec.shin,
    foot: r.foot ? flip(r.foot) : spec.foot,
    // Новая правая сторона — отражение прежней левой, заданное явно.
    right: {
      upperArm: flip(upperArm),
      forearm: flip(spec.forearm ?? upperArm),
      thigh: flip(thigh),
      shin: flip(spec.shin ?? thigh),
      foot: flip(spec.foot ?? DEFAULT_LIMBS.foot),
    },
  };
}

/** Поворачивает направление вокруг вертикали на угол angle (радианы); положительный угол — влево. */
export function turnDir(v: Vec3, angle: number): Vec3 {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [v[0] * cos - v[2] * sin, v[1], v[0] * sin + v[2] * cos];
}

/**
 * Сдвигает таз позы так, чтобы ступня side (L или R) стояла там же, где в позе ref: для шагов,
 * в которых опорная нога остаётся на месте, а тело переносится. Работает при привязке anchor: none.
 */
export function keepFoot(spec: PoseSpec, side: 'L' | 'R', ref: PoseSpec): PoseSpec {
  const at = buildPose(ref)[`ankle${side}`];
  const now = buildPose({ ...spec, pelvis: undefined })[`ankle${side}`];
  // Построенные позы — в координатах сцены, где ось z направлена вправо, а в описании позы — влево.
  return { ...spec, pelvis: [at[0] - now[0], 0, now[2] - at[2]] };
}
