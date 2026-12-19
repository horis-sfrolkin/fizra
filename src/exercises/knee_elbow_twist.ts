import { defineExercise, mirrorPose, turnDir } from '../exercise';
import type { PoseSpec, Vec3 } from '../skeleton';

// Ноги на ширине плеч, кисти за головой, локти в стороны. Колено поднимается вперёд и к середине,
// корпус скручивается и наклоняется: противоположный локоть идёт навстречу колену. Возврат в стойку
// и то же на другую сторону.

const mirror = (v: Vec3): Vec3 => [v[0], v[1], -v[2]];

// Левая рука за головой: локоть в сторону и вверх, кисть у затылка.
const upperArm: Vec3 = [0, 0.5, 1];
const forearm: Vec3 = [-0.25, 0.37, -0.9];

const stand: PoseSpec = { upperArm, forearm, thigh: [0, -1, 0.2] };

/** Разворот плеч: левое плечо выходит вперёд. */
const TWIST = -0.8;

// Правое колено к левому локтю.
const crunch: PoseSpec = {
  spine: [0.12, 1, 0],
  chest: [0.4, 1, 0],
  head: [0.3, 1, 0],
  shoulders: turnDir([0, 0, 1], TWIST),
  // Левый локоть опускается вперёд и вниз, к колену.
  upperArm: [0.8, -0.6, 0.1],
  forearm: [-0.6, 0.75, -0.15],
  thigh: [0, -1, 0.2],
  right: {
    upperArm: turnDir(mirror(upperArm), TWIST),
    forearm: turnDir(mirror(forearm), TWIST),
    thigh: [1, 0.7, 0.35],
    shin: [0, -1, 0.05],
    foot: [1, -0.4, 0],
  },
};

export default defineExercise({
  name: 'Колени к локтям на скрутке',
  period: 2.4,
  anchor: 'none',
  poses: [
    { t: 0, ...stand },
    { t: 0.22, ...crunch },
    { t: 0.28, ...crunch },
    { t: 0.5, ...stand },
    { t: 0.72, ...mirrorPose(crunch) },
    { t: 0.78, ...mirrorPose(crunch) },
  ],
});
