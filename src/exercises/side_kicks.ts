import { defineExercise, mirrorPose, type PoseAt } from '../exercise';
import type { PoseSpec, Vec3 } from '../skeleton';

// Стоя, руки на поясе. Туловище наклоняется вбок, и по ходу наклона противоположная нога поджимается:
// бедро поднимается в сторону, голень складывается назад (колено гнётся только в продольной плоскости
// ноги). В наибольшем наклоне нога выбрасывается в сторону до горизонтали, затем снова поджимается,
// корпус выпрямляется, нога ставится на пол. Затем то же в другую сторону.

/** Наклоняет направление вбок вместе с корпусом на угол angle (радианы); положительный угол — влево. */
const lean = (v: Vec3, angle: number): Vec3 => [
  v[0],
  v[1] * Math.cos(angle) - v[2] * Math.sin(angle),
  v[1] * Math.sin(angle) + v[2] * Math.cos(angle),
];

/** Руки на поясе: кисти на тазовых костях, локти в стороны; наклоняются вместе с корпусом. */
const arms = (angle: number): PoseSpec => ({
  upperArm: lean([-0.026, -0.235, 0.15], angle),
  forearm: lean([0.066, -0.185, -0.17], angle),
  right: {
    upperArm: lean([-0.026, -0.235, -0.15], angle),
    forearm: lean([0.066, -0.185, 0.17], angle),
  },
});

const stand: PoseSpec = { ...arms(0), thigh: [0, -1, 0.1] };

/** Поза с отведённой правой ногой: наклон корпуса влево и направления сегментов ноги. */
const raised = (angle: number, leg: NonNullable<PoseSpec['right']>): PoseSpec => {
  const hands = arms(angle);
  return {
    ...hands,
    // Туловище наклоняется целиком, как одно целое: линии таза и плеч остаются поперёк него.
    hips: lean([0, 0, 1], angle),
    shoulders: lean([0, 0, 1], angle),
    spine: lean([0, 1, 0], angle),
    head: lean([0, 1, 0], angle),
    thigh: [0, -1, 0.1],
    right: { ...hands.right, ...leg },
  };
};

// Корпус уже наклонён, правая нога поджата: бедро поднято в сторону, голень сложена назад, пятка у ягодицы.
const chamber = raised(0.6, { thigh: [0.3, -0.3, -1], shin: [-1.03, 0.09, 0.31], foot: [-0.08, -0.26, -0.87] });

// Наибольший наклон: правая нога выброшена в сторону до горизонтали, носок смотрит вперёд.
const kick = raised(0.85, { thigh: [0.05, -0.03, -1], shin: [0.05, -0.03, -1], foot: [1, 0.05, -0.1] });

const half = (start: number, left: boolean): PoseAt[] => {
  const side = (pose: PoseSpec) => (left ? mirrorPose(pose) : pose);
  return [
    { t: start, ...stand },
    { t: start + 0.14, through: true, ...side(chamber) },
    { t: start + 0.21, ...side(kick) },
    { t: start + 0.28, through: true, ...side(chamber) },
    { t: start + 0.42, ...stand },
  ];
};

export default defineExercise({
  name: 'Выбросы ног в стороны',
  period: 3,
  anchor: 'none',
  poses: [...half(0, false), ...half(0.5, true)],
});
