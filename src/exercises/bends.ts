import { defineExercise } from '../exercise';

// Руки всё время свободно висят вниз. При наклоне спина слегка округляется:
// поясница наклоняется меньше, грудной отдел — сильнее.
export default defineExercise({
  name: 'Наклоны вперёд',
  period: 3,
  poses: [
    { t: 0, upperArm: [0, -1, 0.1] },
    {
      t: 0.5,
      spine: [1, -0.1, 0],
      chest: [1, -0.6, 0],
      head: [0.75, -0.9, 0],
      upperArm: [0.05, -1, 0.06],
      thigh: [0.1, -1, 0.1],
    },
  ],
});
