import { defineExercise } from '../exercise';

// Статическое упражнение: упор на предплечья и носки, тело прямое. Одна поза без движения.
export default defineExercise({
  name: 'Планка',
  period: 1,
  anchor: 'plank',
  poses: [
    {
      t: 0,
      spine: [0.996, 0.086, 0],
      head: [1, 0.25, 0],
      upperArm: [0, -1, 0],
      forearm: [1, 0, 0],
      thigh: [-0.996, -0.086, 0.04],
      foot: [0.25, -1, 0],
    },
  ],
});
