import { defineExercise } from '../exercise';
import type { PoseSpec } from '../skeleton';

// Лёжа на животе, руки вытянуты вперёд. Тело прогибается дугой: руки, грудь и ноги поднимаются,
// опора остаётся на животе; короткая задержка наверху и возврат.
// Ступни не вытягиваются в линию с голенью, а остаются немного согнутыми.
const lying: PoseSpec = {
  spine: [1, 0, 0],
  head: [1, 0.1, 0],
  upperArm: [1, 0, 0.12],
  thigh: [-1, 0, 0.08],
  shin: [-1, 0.1, 0.08],
  foot: [-1, -0.35, 0],
};

const arched: PoseSpec = {
  spine: [1, 0.12, 0],
  chest: [1, 0.5, 0],
  head: [1, 0.75, 0],
  upperArm: [1, 0.6, 0.18],
  thigh: [-1, 0.2, 0.1],
  shin: [-1, 0.36, 0.1],
  foot: [-1, -0.08, 0],
};

export default defineExercise({
  name: 'Рыбка',
  period: 4,
  anchor: 'none',
  poses: [
    { t: 0, ...lying },
    { t: 0.3, ...arched },
    { t: 0.7, ...arched },
  ],
});
