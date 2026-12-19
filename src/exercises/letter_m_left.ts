import { defineExercise, mirrorPose } from '../exercise';
import { pose } from './letter_m_right';

// Зеркальная "Буква М правая": опора на левую руку и правую ногу.
export default defineExercise({
  name: 'Буква М левая',
  period: 1,
  anchor: 'none',
  poses: [{ t: 0, ...mirrorPose(pose) }],
});
