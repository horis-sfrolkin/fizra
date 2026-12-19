import { defineExercise, mirrorPose } from '../exercise';
import type { PoseSpec } from '../skeleton';

// Ноги чуть шире плеч, руки на поясе. Поочерёдно сгибается одна нога: бедро остаётся на месте,
// пятка поднимается назад к ягодице; затем нога ставится на пол. Пока нога поднята, тело сдвигается
// к опорной ноге, чтобы центр тяжести был ближе к ней. Тело при этом не подпрыгивает:
// сначала от пола отрывается пятка, носок остаётся на полу, пока голень не поднимется достаточно.

/** Наибольший сгиб колена, радианы. */
const FLEX = 1.9;
/** Насколько тело сдвигается к опорной ноге, метры. */
const SHIFT = 0.12;
const LEG = 0.84; // длина прямой ноги
/** Расстояние вбок от тазобедренного сустава до ступни в исходной стойке. */
const STANCE = (LEG * 0.22) / Math.hypot(1, 0.22);

const smooth = (k: number) => k * k * (3 - 2 * k);

/** Доля сгиба в момент h половины повтора (0..1): подъём, короткая задержка наверху, опускание. */
function raise(h: number): number {
  if (h < 0.44) return smooth(h / 0.44);
  if (h < 0.6) return 1;
  return smooth((1 - h) / 0.4);
}

/** Поза со сгибом правой ноги: k = 0 — стоим, k = 1 — пятка у ягодицы. */
function kick(k: number): PoseSpec {
  const flex = FLEX * k;
  const shift = SHIFT * k;
  const side = STANCE - shift;
  // Ступня поворачивается вслед за голенью, но не быстрее, чем позволяет пол: носок не уходит под него.
  const toe = Math.min(flex, Math.asin(Math.min(1, 2.3 * (1 - Math.cos(flex)))));
  return {
    // Руки на поясе: кисти лежат на тазовых костях, локти в стороны и чуть назад.
    upperArm: [-0.026, -0.235, 0.15],
    forearm: [0.066, -0.185, -0.17],
    // Тело сдвинуто к опорной левой ноге; её ступня остаётся на месте, поэтому нога становится отвеснее.
    pelvis: [0, 0, shift],
    thigh: [0, -Math.sqrt(LEG * LEG - side * side), side],
    right: {
      thigh: [0.08 * k, -1, -0.22 + 0.04 * k],
      shin: [-Math.sin(flex), -Math.cos(flex), -0.22 * Math.cos(flex)],
      foot: [Math.cos(toe), -Math.sin(toe), -0.2 * Math.cos(toe)],
    },
  };
}

export default defineExercise({
  name: 'Лягания',
  period: 2.4,
  anchor: 'none',
  motion: (phase) => {
    const pose = kick(raise((phase * 2) % 1));
    return phase < 0.5 ? pose : mirrorPose(pose);
  },
});
