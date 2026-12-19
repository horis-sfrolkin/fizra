import { defineExercise, keepFoot, mirrorPose, type PoseAt } from '../exercise';
import type { PoseSpec, Vec3 } from '../skeleton';

// Ноги широко, руки опущены. Левая нога делает зашаг — ставится на носок позади правой и накрест,
// а обе руки параллельно описывают полукруг перед собой: снизу через левую сторону наверх. Нога
// возвращается в широкую стойку, руки тем же путём, через левую сторону, опускаются вниз. Затем зашаг
// правой ногой, и руки так же поднимаются и опускаются через правую сторону.

/**
 * Обе руки направлены одинаково: angle = 0 — вниз, четверть оборота — влево, половина — вверх.
 * Рука, идущая поперёк груди, вынесена вперёд сильнее, чтобы не проходить сквозь туловище.
 */
function arms(angle: number): PoseSpec {
  const arm = (side: 1 | -1): Vec3 => {
    const across = Math.max(0, -side * Math.sin(angle));
    return [0.2 + 0.3 * across, -Math.cos(angle), Math.sin(angle) + side * 0.08];
  };
  return { upperArm: arm(1), right: { upperArm: arm(-1) } };
}

/** Добавляет к рукам ноги и корпус; right — направления правой ноги. */
const pose = (angle: number, body: PoseSpec, right: NonNullable<PoseSpec['right']>): PoseSpec => {
  const hands = arms(angle);
  return { ...body, ...hands, right: { ...hands.right, ...right } };
};

const wide = pose(0, { thigh: [0, -1, 0.35] }, { thigh: [0, -1, -0.35] });

// Правая нога опорная: её ступня остаётся на месте, тело переносится на неё.
const planted = (spec: PoseSpec) => keepFoot(spec, 'R', wide);

// Левая нога оторвана от пола и идёт назад (или возвращается); обе руки направлены влево.
const between = planted(
  pose(
    Math.PI / 2,
    { thigh: [-0.05, -1, 0.08], shin: [-0.4, -1, 0], foot: [0.8, -0.5, 0.1] },
    { thigh: [0, -1, -0.2], foot: [1, 0, -0.2] },
  ),
);

// Зашаг левой ногой за правую, руки вверху.
const cross = planted(
  pose(
    Math.PI,
    { spine: [0, 1, -0.06], thigh: [-0.2, -1, -0.6], shin: [-0.35, -1, -0.45], foot: [0.5, -0.85, 0] },
    { thigh: [0, -1, -0.06], foot: [1, 0, -0.2] },
  ),
);

/** Зашаг одной ногой с полукругом рук вверх и обратно, начиная с момента start; right — правой ногой. */
const half = (start: number, right: boolean): PoseAt[] => {
  const side = (spec: PoseSpec) => (right ? mirrorPose(spec) : spec);
  return [
    { t: start, ...wide },
    { t: start + 0.125, through: true, ...side(between) },
    { t: start + 0.25, ...side(cross) },
    { t: start + 0.375, through: true, ...side(between) },
  ];
};

export default defineExercise({
  name: 'Круги руками с зашагом',
  period: 2.8,
  anchor: 'none',
  poses: [...half(0, false), ...half(0.5, true)],
});
