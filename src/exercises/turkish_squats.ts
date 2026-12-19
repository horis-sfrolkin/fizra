import { defineExercise } from '../exercise';
import type { PoseSpec, Vec3 } from '../skeleton';

// Ноги скрещиваются стоя, затем приседание до сидения "по-турецки", подъём на скрещённых ногах.
// По пути вниз и вверх — глубокий присед с наклоном вперёд. После подъёма ноги переставляются на другую
// сторону: не сквозь друг друга, а с выносом передней ноги вперёд и обходом снаружи.

const mirror = (v: Vec3): Vec3 => [v[0], v[1], -v[2]];

/** Направления сегментов одной ноги, записанные для левой стороны. */
interface Leg {
  thigh: Vec3;
  shin?: Vec3;
  foot?: Vec3;
}

/** Собирает позу из "передней" и "задней" ноги; leftFront — впереди левая нога, иначе правая. */
function legs(front: Leg, back: Leg, leftFront: boolean): PoseSpec {
  const left = leftFront ? front : back;
  const right = leftFront ? back : front;
  return {
    thigh: left.thigh,
    shin: left.shin,
    foot: left.foot,
    right: {
      thigh: mirror(right.thigh),
      shin: right.shin && mirror(right.shin),
      foot: right.foot && mirror(right.foot),
    },
  };
}

// Стоя: передняя нога заведена перед опорной на другую сторону, задняя — за ней.
const standFront: Leg = { thigh: [0.1, -1, -0.26] };
const standBack: Leg = { thigh: [-0.06, -1, -0.26] };

// Глубокий присед на скрещённых ногах: колени разведены, ступни остаются там же, где стояли.
const squatFront: Leg = { thigh: [0.85, -0.12, 0.35], shin: [-0.08, -0.2, -0.36], foot: [0.8, 0, -0.5] };
const squatBack: Leg = { thigh: [0.8, -0.12, 0.4], shin: [-0.15, -0.2, -0.337], foot: [0.8, 0, -0.5] };

// Сидя: колени разведены в стороны, голени скрещены перед тазом, передняя голень дальше от тела.
const sitFront: Leg = { thigh: [0.85, 0.1, 0.45], shin: [-0.1, -0.1, -0.396], foot: [0, -0.1, -1] };
const sitBack: Leg = { thigh: [0.8, 0.1, 0.5], shin: [-0.14, -0.07, -0.39], foot: [0, -0.1, -1] };

// Перестановка ног: передняя нога поднята и вынесена вперёд, чтобы обойти опорную снаружи.
const carried: Leg = { thigh: [0.45, -1, 0], shin: [0.15, -1, 0.05] };
// Обычная стойка, ноги на своих сторонах.
const apart: Leg = { thigh: [0, -1, 0.12] };

const standing = (leftFront: boolean): PoseSpec => ({
  ...legs(standFront, standBack, leftFront),
  upperArm: [0.5, -1, 0.15],
});

// Глубокий присед с наклоном вперёд, руки вытянуты для равновесия.
const squatting = (leftFront: boolean): PoseSpec => ({
  ...legs(squatFront, squatBack, leftFront),
  spine: [0.5, 1, 0],
  chest: [0.7, 1, 0],
  head: [0.5, 1, 0],
  upperArm: [1, -0.3, 0.15],
});

const sitting = (leftFront: boolean): PoseSpec => ({
  ...legs(sitFront, sitBack, leftFront),
  spine: [0.05, 1, 0],
  // Кисти лежат на коленях.
  upperArm: [0.55, -1, 0.35],
  forearm: [1, -0.3, 0.1],
});

/** Передняя нога в воздухе, вторая остаётся скрещённой сзади. */
const carrying = (leftFront: boolean): PoseSpec => ({
  ...legs(carried, standBack, leftFront),
  upperArm: [0.3, -1, 0.3],
});

const feetApart: PoseSpec = { ...legs(apart, apart, true), upperArm: [0.2, -1, 0.25] };

/** Половина цикла, начиная с момента start: присед и подъём, затем перестановка ног на другую сторону. */
const half = (start: number, leftFront: boolean) => [
  { t: start, ...standing(leftFront) },
  { t: start + 0.08, through: true, ...squatting(leftFront) },
  { t: start + 0.16, ...sitting(leftFront) },
  { t: start + 0.22, ...sitting(leftFront) },
  { t: start + 0.3, through: true, ...squatting(leftFront) },
  { t: start + 0.38, ...standing(leftFront) },
  // Передняя нога выносится вперёд и ставится на свою сторону, затем так же заводится вторая.
  { t: start + 0.41, through: true, ...carrying(leftFront) },
  { t: start + 0.44, through: true, ...feetApart },
  { t: start + 0.47, through: true, ...carrying(!leftFront) },
];

export default defineExercise({
  name: 'Турецкие приседания',
  period: 11,
  poses: [...half(0, true), ...half(0.5, false)],
});
