import { defineExercise, keepFoot, mirrorPose } from '../exercise';
import type { PoseSpec, Vec3 } from '../skeleton';

// Стоя, руки опущены. Шаг вперёд с переносом веса на переднюю ногу, прямые руки через перёд
// поднимаются вверх; ступни обеих ног стоят на полу целиком, с пяткой. Шаг назад, руки опускаются. Затем шаг другой ногой.

const stand: PoseSpec = { upperArm: [0.25, -1, 0.05], thigh: [0, -1, 0.1] };

// Шаг левой: передняя нога немного согнута, задняя прямая. Обе ступни стоят на полу целиком,
// правая остаётся там, где стояла.
const frontThigh: Vec3 = [0.7, -1, 0.1];
const frontShin: Vec3 = [0.15, -1, 0];
const BONE = 0.42; // длина бедра и голени
/** Высота таза над голеностопом передней ноги; задняя нога отклонена назад так, чтобы высота совпала. */
const height = BONE / Math.hypot(...frontThigh) + BONE / Math.hypot(...frontShin);
const backLean = Math.sqrt(((2 * BONE) / height) ** 2 - 1 - 0.1 ** 2);

const step: PoseSpec = keepFoot(
  {
    spine: [0.03, 1, 0],
    chest: [-0.06, 1, 0],
    upperArm: [0.15, 1, 0.08],
    thigh: frontThigh,
    shin: frontShin,
    foot: [1, 0, 0.2],
    right: { thigh: [-backLean, -1, -0.1], foot: [1, 0, -0.2] },
  },
  'R',
  stand,
);

export default defineExercise({
  name: 'Шаг вперёд, руки вверх',
  period: 4,
  anchor: 'none',
  poses: [
    { t: 0, ...stand },
    { t: 0.2, ...step },
    { t: 0.3, ...step },
    { t: 0.5, ...stand },
    { t: 0.7, ...mirrorPose(step) },
    { t: 0.8, ...mirrorPose(step) },
  ],
});
