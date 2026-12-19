import { defineExercise, turnDir } from '../exercise';
import type { Vec3 } from '../skeleton';

// Ноги широко, прямые руки вытянуты вперёд на уровне плеч, кисти сцеплены. Корпус плавно поворачивается
// вправо и влево: плечи — почти на четверть оборота, таз — вдвое меньше. Ступни стоят неподвижно: не сдвигаются и не поворачиваются.

/** Наибольший поворот плеч в каждую сторону, радианы. */
const TWIST = 1.3;
/** Половина расстояния между ступнями, метры. */
const HALF_STANCE = 0.34;
const HIP = 0.1; // от центра таза до тазобедренного сустава
const LEG = 0.84; // длина прямой ноги

/** Направление прямой ноги от сустава, сдвинутого поворотом таза, к ступне, стоящей на своём месте. */
function leg(hips: Vec3, side: 1 | -1): Vec3 {
  const dx = -side * HIP * hips[0];
  const dz = side * (HALF_STANCE - HIP * hips[2]);
  return [dx, -Math.sqrt(LEG * LEG - dx * dx - dz * dz), dz];
}

export default defineExercise({
  name: 'Скрутка тела вправо и влево',
  period: 3,
  motion: (phase) => {
    const angle = TWIST * Math.sin(phase * 2 * Math.PI);
    const forward = turnDir([1, -0.06, 0], angle);
    const shoulders = turnDir([0, 0, 1], angle);
    const hips = turnDir([0, 0, 1], angle * 0.4);
    // Кисти сходятся в одной точке перед серединой груди.
    const arm = (side: 1 | -1): Vec3 => [
      forward[0] * 0.5 - side * 0.18 * shoulders[0],
      forward[1] * 0.5,
      forward[2] * 0.5 - side * 0.18 * shoulders[2],
    ];
    return {
      shoulders,
      hips,
      upperArm: arm(1),
      thigh: leg(hips, 1),
      foot: [1, 0, 0.25],
      right: { upperArm: arm(-1), thigh: leg(hips, -1), foot: [1, 0, -0.25] },
    };
  },
});
