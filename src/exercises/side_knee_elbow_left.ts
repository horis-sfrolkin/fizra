import { defineExercise, keepFoot, type PoseAt } from '../exercise';
import type { PoseSpec } from '../skeleton';

// Ноги на ширине плеч, правая рука на поясе, левая поднята вверх и согнута. Левое колено поднимается
// в сторону, корпус наклоняется влево, левый локоть опускается навстречу колену, а тело
// сдвигается к опорной правой ноге; возврат в стойку.

// Правая рука на поясе, правая нога опорная.
const right: PoseSpec['right'] = {
  upperArm: [-0.026, -0.235, -0.15],
  forearm: [0.066, -0.185, 0.17],
  thigh: [0, -1, -0.2],
  foot: [1, 0, -0.2],
};

const up: PoseSpec = {
  upperArm: [0, 0.8, 0.6],
  forearm: [0, 1, -0.3],
  thigh: [0, -1, 0.2],
  right,
};

// Тело сдвинуто к опорной правой ноге так, что середина таза оказывается почти над её ступнёй:
// нога наклонена внутрь, ступня остаётся на месте.
const crunch: PoseSpec = keepFoot(
  {
    spine: [0, 1, 0.12],
    chest: [0, 1, 0.4],
    head: [0, 1, 0.3],
    upperArm: [0.1, -0.7, 0.8],
    forearm: [0, 1, 0.1],
    thigh: [0.2, 0.6, 1],
    shin: [0, -1, -0.15],
    foot: [0.6, -0.3, 0.5],
    right: { ...right, thigh: [0, -1, 0.08] },
  },
  'R',
  up,
);

export const poses: PoseAt[] = [
  { t: 0, ...up },
  { t: 0.45, ...crunch },
  { t: 0.55, ...crunch },
];

export default defineExercise({
  name: 'Колено к локтю сбоку левое',
  period: 1.6,
  anchor: 'none',
  poses,
});
