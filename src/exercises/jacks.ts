import { defineExercise } from '../exercise';

/** Высота прыжка, метры. */
const JUMP = 0.07;

// Небольшой прыжок на каждой смене положения: из "ноги вместе, руки вниз" в "ноги врозь, руки вверх"
// и обратно. За один повтор — два прыжка.
export default defineExercise({
  name: 'Руки вверх, ноги врозь',
  period: 1.4,
  anchor: 'none',
  poses: [
    { t: 0, upperArm: [0, -1, 0.2], thigh: [0, -1, 0.08] },
    { t: 0.5, upperArm: [0, 1, 0.45], thigh: [0, -1, 0.4] },
  ],
  lift: (phase) => {
    const flight = (phase * 2) % 1; // 0 — толчок, 1 — приземление
    return JUMP * 4 * flight * (1 - flight);
  },
});
