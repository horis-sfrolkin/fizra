import { defineExercise, mirrorPose } from '../exercise';
import { poses } from './heron_right';

// Зеркальная "Цапля правая": стойка на левой ноге, сгибается и разгибается правая.
export default defineExercise({
  name: 'Цапля левая',
  period: 3,
  anchor: 'none',
  poses: poses.map(({ t, through, ...pose }) => ({ t, through, ...mirrorPose(pose) })),
});
