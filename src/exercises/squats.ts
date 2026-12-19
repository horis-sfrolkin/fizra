import { defineExercise } from '../exercise';

export default defineExercise({
  name: 'Приседания',
  period: 3,
  poses: [
    { t: 0 },
    {
      t: 0.5,
      spine: [0.5, 1, 0],
      head: [0.2, 1, 0],
      upperArm: [1, 0.1, 0],
      thigh: [1, -0.2, 0.25],
      shin: [-0.5, -1, 0],
    },
  ],
});
