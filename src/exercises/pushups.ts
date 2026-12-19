import { defineExercise } from '../exercise';

export default defineExercise({
  name: 'Отжимания',
  period: 2.4,
  anchor: 'plank',
  pinHands: true,
  poses: [
    {
      t: 0,
      spine: [0.931, 0.366, 0],
      head: [0.8, 0.6, 0],
      upperArm: [0, -1, 0.45],
      forearm: [0, -1, 0],
      thigh: [-0.931, -0.366, 0.05],
      shin: [-0.931, -0.366, 0],
      foot: [0.25, -1, 0],
    },
    {
      t: 0.5,
      spine: [0.988, 0.157, 0],
      head: [0.9, 0.4, 0],
      upperArm: [-0.35, 0, 0.94],
      forearm: [0, -1, 0],
      thigh: [-0.988, -0.157, 0.05],
      shin: [-0.988, -0.157, 0],
      foot: [0.25, -1, 0],
    },
  ],
});
