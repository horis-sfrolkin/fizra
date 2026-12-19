import { defineExercise } from '../exercise';
import type { PoseSpec } from '../skeleton';

// Лёжа на спине, колени согнуты, ступни заведены под опору. Руки согнуты, кисти за головой, локти в стороны.
// Корпус поднимается из положения лёжа до конца — к коленям — и опускается обратно.

const legs: PoseSpec = {
  thigh: [1, 0.8, 0.05],
  shin: [1, -0.8, 0],
  foot: [1, 0, 0.1],
};

const lying: PoseSpec = {
  ...legs,
  spine: [-1, 0, 0],
  head: [-1, 0.1, 0],
  upperArm: [-0.6, 0.1, 0.8],
  forearm: [-0.3, 0.1, -1],
};

// Середина подъёма: спина округлена, лопатки уже оторваны от пола.
const curled: PoseSpec = {
  ...legs,
  spine: [-0.8, 0.5, 0],
  chest: [-0.5, 0.85, 0],
  head: [-0.45, 0.9, 0],
  upperArm: [-0.215, 0.56, 0.8],
  forearm: [-0.065, 0.305, -1],
};

const up: PoseSpec = {
  ...legs,
  spine: [0.25, 1, 0],
  chest: [0.45, 1, 0],
  head: [0.4, 1, 0],
  upperArm: [0.33, 0.51, 0.8],
  forearm: [0.21, 0.24, -1],
};

export default defineExercise({
  name: 'Пресс',
  period: 3.5,
  // Закреплены ступни, а тело лежит в сторону головы — сдвигаем всё к центру сцены.
  offset: [0.65, 0, 0],
  poses: [
    { t: 0, ...lying },
    { t: 0.22, through: true, ...curled },
    { t: 0.45, ...up },
    { t: 0.55, ...up },
    { t: 0.78, through: true, ...curled },
  ],
  // Опора над ступнями: перекладина на двух стойках.
  props: [
    { from: [0.09, 0.14, -0.3], to: [0.09, 0.14, 0.3], radius: 0.025 },
    { from: [0.09, 0, -0.3], to: [0.09, 0.14, -0.3], radius: 0.025 },
    { from: [0.09, 0, 0.3], to: [0.09, 0.14, 0.3], radius: 0.025 },
  ],
});
