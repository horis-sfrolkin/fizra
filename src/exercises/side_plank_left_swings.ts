import { defineExercise, mirrorPose } from '../exercise';
import { poses } from './side_plank_right_swings';

// Зеркальная "Боковая планка правая с махами ногой": опора на левый бок, махи правой ногой.
export default defineExercise({
  name: 'Боковая планка левая с махами ногой',
  period: 2,
  anchor: 'plank',
  poses: poses.map(({ t, through, ...pose }) => ({ t, through, ...mirrorPose(pose) })),
});
