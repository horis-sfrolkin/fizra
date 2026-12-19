import { defineExercise, mirrorPose } from '../exercise';
import { poses } from './side_knee_elbow_left';

// Зеркальное "Колено к локтю сбоку левое": правое колено к правому локтю.
export default defineExercise({
  name: 'Колено к локтю сбоку правое',
  period: 1.6,
  anchor: 'none',
  poses: poses.map(({ t, through, ...pose }) => ({ t, through, ...mirrorPose(pose) })),
});
