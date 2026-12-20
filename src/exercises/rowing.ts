import { defineExercise, turnDir } from '../exercise';
import type { Vec3 } from '../skeleton';

// Ноги на ширине плеч, туловище немного наклонено вперёд, спина округлена. Руки поочерёдно гребут,
// как пловец кролем (вольным стилем), только стоя:
//   пронос — у туловища локоть отводится назад и в сторону, рука сгибается, кисть поднимается выше
//   плеча как раз к тому моменту, когда плечо пойдёт вперёд;
//   вход — согнутая рука идёт сверху вперёд вместе с плечом и вытягивается вперёд и вверх;
//   захват — локоть остаётся высоко, предплечье опускается вниз;
//   гребок — согнутая рука проходит внизу перед туловищем, кисть ближе к середине тела;
//   выход — рука выпрямляется у бедра и уходит немного назад, плечо в это время тоже уходит назад.
// Руки движутся в противофазе. Таз и ноги неподвижны, ступни стоят на месте.

/** Наибольший разворот плеч, радианы. */
const TWIST = 0.65;

/** Положение левой руки в момент t её круга (0..1): направления плеча и предплечья. */
interface ArmKey {
  t: number;
  upperArm: Vec3;
  forearm: Vec3;
}

const STROKE: ArmKey[] = [
  { t: 0, upperArm: [-0.6, -0.3, 0.5], forearm: [0.4, 1, 0] }, // кисть над плечом, начало движения вперёд
  { t: 0.15, upperArm: [0.4, -0.1, 0.45], forearm: [0.85, 0.5, -0.1] }, // согнутая рука идёт вперёд
  { t: 0.3, upperArm: [0.85, 0.4, 0.1], forearm: [0.9, 0.35, 0] }, // вход: рука вытянута вперёд и вверх
  { t: 0.4, upperArm: [0.9, -0.1, 0.15], forearm: [0.5, -0.85, -0.15] }, // захват
  { t: 0.5, upperArm: [0.4, -0.9, 0.25], forearm: [-0.1, -0.95, -0.3] }, // середина гребка
  { t: 0.62, upperArm: [-0.4, -0.9, 0.15], forearm: [-0.45, -0.9, 0.1] }, // выход у бедра
  { t: 0.74, upperArm: [-0.8, -0.4, 0.4], forearm: [0.4, -0.9, 0] }, // локоть назад и вверх, предплечье свисает
  { t: 0.88, upperArm: [-0.8, -0.45, 0.4], forearm: [0.5, 0.7, 0] }, // кисть поднимается у туловища выше плеча
];

const unit = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};

for (const key of STROKE) {
  key.upperArm = unit(key.upperArm);
  key.forearm = unit(key.forearm);
}

/** Гладкая кривая через четыре соседние точки (сплайн Катмулла — Рома), u = 0..1 между p1 и p2. */
function spline(p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, u: number): Vec3 {
  const at = (i: 0 | 1 | 2) =>
    0.5 *
    (2 * p1[i] +
      (p2[i] - p0[i]) * u +
      (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * u * u +
      (3 * p1[i] - p0[i] - 3 * p2[i] + p3[i]) * u * u * u);
  return [at(0), at(1), at(2)];
}

/** Левая рука в момент t её круга: плавный переход между опорными положениями. */
function stroke(t: number): { upperArm: Vec3; forearm: Vec3 } {
  const n = STROKE.length;
  const phase = ((t % 1) + 1) % 1;
  let i = n - 1;
  while (i > 0 && STROKE[i].t > phase) i--;
  const key = (k: number) => STROKE[(((i + k) % n) + n) % n];
  const from = key(0).t;
  const to = i === n - 1 ? 1 : key(1).t;
  const u = (phase - from) / (to - from);
  const part = (name: 'upperArm' | 'forearm') => spline(key(-1)[name], key(0)[name], key(1)[name], key(2)[name], u);
  return { upperArm: part('upperArm'), forearm: part('forearm') };
}

const mirror = (v: Vec3): Vec3 => [v[0], v[1], -v[2]];

export default defineExercise({
  name: 'Гребля',
  period: 2.2,
  motion: (phase) => {
    const left = stroke(phase);
    const right = stroke(phase + 0.5);
    // Плечо идёт вперёд вместе с рукой и дальше всего впереди тогда же, когда и она; назад оно уходит,
    // пока рука возвращается через низ.
    const twist = -TWIST * Math.cos((phase - 0.3) * 2 * Math.PI);
    return {
      spine: [0.25, 1, 0],
      chest: [0.5, 1, 0],
      head: [0.3, 1, 0],
      shoulders: turnDir([0, 0, 1], twist),
      ...left,
      thigh: [0, -1, 0.25],
      right: { upperArm: mirror(right.upperArm), forearm: mirror(right.forearm), thigh: [0, -1, -0.25] },
    };
  },
});
