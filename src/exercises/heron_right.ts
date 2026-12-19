import { defineExercise, type PoseAt } from '../exercise';
import type { PoseSpec } from '../skeleton';

// Стойка на правой ноге, руки разведены в стороны для равновесия. Левая нога согнута: бедро поднято вперёд
// до горизонтали, голень свисает. Затем левая нога разгибается в колене вперёд и сгибается обратно.

const stance: PoseSpec = {
  upperArm: [0, -0.25, 1],
  // Опорная правая нога стоит под центром тела.
  right: { thigh: [0, -1, 0.12], foot: [1, 0, -0.1] },
};

const bent: PoseSpec = {
  ...stance,
  thigh: [1, 0.05, 0.05],
  shin: [0.05, -1, 0],
  foot: [1, 0, 0.1],
};

// Нога выпрямлена вперёд, носок на себя; корпус чуть отклонён назад для равновесия.
const extended: PoseSpec = {
  ...stance,
  spine: [-0.07, 1, 0],
  head: [0, 1, 0],
  thigh: [1, 0.05, 0.05],
  shin: [1, 0.08, 0],
  foot: [0.15, 1, 0.1],
};

export const poses: PoseAt[] = [
  { t: 0, ...bent },
  { t: 0.4, ...extended },
  { t: 0.55, ...extended },
  { t: 0.95, ...bent },
];

export default defineExercise({
  name: 'Цапля правая',
  period: 3,
  anchor: 'none',
  poses,
});
