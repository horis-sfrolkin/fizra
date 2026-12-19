import { defineExercise, keepFoot, mirrorPose, turnDir } from '../exercise';
import type { PoseSpec } from '../skeleton';

// Боксёрская стойка: ноги на ширине плеч, кулаки подняты перед плечами. Колено поднимается вперёд,
// одновременно противоположная рука с разворотом корпуса наносит прямой удар: выбрасывается вперёд
// и выпрямляется. Тело при этом переносится на опорную ногу. Возврат в стойку и то же на другую сторону.

const guard: PoseSpec = {
  upperArm: [0.2, -1, 0.35],
  forearm: [0.5, 1, -0.1],
  thigh: [0, -1, 0.2],
};

/** Разворот плеч: левое плечо выходит вперёд. */
const TWIST = -0.7;

// Правое колено поднято, левая рука выброшена вперёд и выпрямлена — прямой удар; правая остаётся
// у плеча. Тело перенесено на опорную левую ногу: середина таза почти над её ступнёй, ступня на месте.
const punch: PoseSpec = keepFoot(
  {
    chest: [0.12, 1, 0],
    head: [0.05, 1, 0],
    shoulders: turnDir([0, 0, 1], TWIST),
    // Рука прямая, кулак на уровне плеч перед серединой груди.
    upperArm: [1, 0.04, -0.15],
    thigh: [0, -1, -0.05],
    right: {
      upperArm: turnDir([0.2, -1, -0.35], TWIST),
      forearm: turnDir([0.5, 1, 0.1], TWIST),
      thigh: [1, 0.3, 0.08],
      shin: [0.05, -1, 0],
      foot: [1, -0.4, 0],
    },
  },
  'L',
  guard,
);

export default defineExercise({
  name: 'Колени с боксом',
  period: 2.4,
  anchor: 'none',
  poses: [
    { t: 0, ...guard },
    { t: 0.22, ...punch },
    { t: 0.28, ...punch },
    { t: 0.5, ...guard },
    { t: 0.72, ...mirrorPose(punch) },
    { t: 0.78, ...mirrorPose(punch) },
  ],
});
