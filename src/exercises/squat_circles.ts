import { defineExercise } from '../exercise';

// В нижней точке полуприседа руки внизу. При выпрямлении ног руки через стороны поднимаются вверх,
// при сгибании ног — через стороны опускаются вниз.
export default defineExercise({
  name: 'Полуприседы с круговыми махами рук',
  period: 2.4,
  motion: (phase) => {
    const depth = (1 + Math.cos(phase * 2 * Math.PI)) / 2; // 1 — нижняя точка полуприседа, 0 — стоим прямо
    const lift = 0.12 + (Math.PI - 0.24) * (1 - depth); // угол руки от направления "вниз" в сторону
    const arm: [number, number, number] = [0, -Math.cos(lift), Math.sin(lift)];
    return {
      spine: [0.25 * depth, 1, 0],
      head: [0.1 * depth, 1, 0],
      upperArm: arm,
      forearm: arm,
      thigh: [0.7 * depth, -1 + 0.3 * depth, 0.12 + 0.08 * depth],
      shin: [-0.38 * depth, -1, 0],
    };
  },
});
