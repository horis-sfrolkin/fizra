import { defineExercise } from '../exercise';
import type { PoseSpec } from '../skeleton';

// Отжимание, затем после выпрямления рук разворот в боковой упор: одна рука вместе с плечом
// поднимается вверх; таз не разворачивается. Ноги с самого начала стоят широко и не двигаются. Стороны чередуются: отжимание — левая рука, отжимание — правая.

/** Насколько разведены ноги (доля отклонения в сторону). */
const WIDE = 0.34;

const up: PoseSpec = {
  spine: [0.931, 0.366, 0],
  head: [0.8, 0.6, 0],
  upperArm: [0, -1, 0.45],
  forearm: [0, -1, 0],
  thigh: [-0.931, -0.366, WIDE],
  foot: [0.25, -1, 0],
};

const down: PoseSpec = {
  spine: [0.988, 0.157, 0],
  head: [0.9, 0.4, 0],
  upperArm: [-0.35, 0, 0.94],
  forearm: [0, -1, 0],
  thigh: [-0.988, -0.157, WIDE],
  foot: [0.25, -1, 0],
};

const body: PoseSpec = {
  spine: [0.931, 0.366, 0],
  head: [0.931, 0.366, 0],
  thigh: [-0.931, -0.366, WIDE],
  foot: [0.25, -1, 0],
};

// Левая рука вверху: плечи развёрнуты почти вертикально, опора на правую руку.
const leftUp: PoseSpec = {
  ...body,
  shoulders: [-0.354, 0.899, 0.259],
  upperArm: [-0.25, 1, 0.15],
  right: { upperArm: [0, -0.7, -0.7] },
};

// То же зеркально: правая рука вверху, опора на левую.
const rightUp: PoseSpec = {
  ...body,
  shoulders: [0.354, -0.899, 0.259],
  upperArm: [0, -0.7, 0.7],
  right: { upperArm: [-0.25, 1, -0.15] },
};

export default defineExercise({
  name: 'Отжимания с поворотами',
  period: 7,
  anchor: 'plank',
  pinHands: true,
  poses: [
    { t: 0, ...up },
    { t: 0.12, ...down },
    { t: 0.25, ...up },
    { t: 0.38, ...leftUp },
    { t: 0.5, ...up },
    { t: 0.62, ...down },
    { t: 0.75, ...up },
    { t: 0.88, ...rightUp },
  ],
});
