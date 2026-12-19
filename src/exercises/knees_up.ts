import { defineExercise, mirrorPose } from '../exercise';
import type { PoseSpec } from '../skeleton';

// Стоя, руки подняты вверх. Колено поднимается вперёд до уровня пояса, а прямые руки через перёд опускаются
// вниз; затем нога ставится на пол, руки через перёд возвращаются вверх. Колени чередуются.
// Пока колено поднято, тело сдвигается к опорной ноге, чтобы центр тяжести был над ней.

/** Насколько тело сдвигается к опорной ноге, метры. */
const SHIFT = 0.15;
const LEG = 0.84; // длина прямой ноги
/** Расстояние вбок от тазобедренного сустава до ступни в исходной стойке. */
const STANCE = (LEG * 0.1) / Math.hypot(1, 0.1);

/** Поза с правым коленом: k = 0 — стоим, руки вверху; k = 1 — колено поднято, руки внизу. */
function kneeUp(k: number): PoseSpec {
  const arm = 0.1 + (Math.PI - 0.2) * k; // угол руки от направления "вверх" вперёд
  const hip = 1.75 * k; // угол подъёма бедра от направления "вниз" вперёд
  const shift = SHIFT * k;
  const side = STANCE - shift;
  return {
    upperArm: [Math.sin(arm), Math.cos(arm), 0.12],
    // Тело сдвинуто к опорной левой ноге: середина таза почти над её ступнёй, ступня остаётся на месте.
    pelvis: [0, 0, shift],
    thigh: [0, -Math.sqrt(LEG * LEG - side * side), side],
    right: {
      thigh: [Math.sin(hip), -Math.cos(hip), -0.1 * (1 - k)],
      shin: [0.1 * k, -1, 0],
      foot: [1, -0.4 * k, -0.2 * (1 - k)],
    },
  };
}

export default defineExercise({
  name: 'Колени вверх, руки вниз',
  period: 2,
  anchor: 'none',
  motion: (phase) => {
    const half = (phase * 2) % 1;
    const pose = kneeUp((1 - Math.cos(half * 2 * Math.PI)) / 2);
    return phase < 0.5 ? pose : mirrorPose(pose);
  },
});
