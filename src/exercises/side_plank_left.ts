import { defineExercise, mirrorPose } from '../exercise';
import { pose } from './side_plank_right';

// Зеркальная "Боковая планка правая": левый бок внизу, опора на левое предплечье и ступню правой ноги;
// нижняя, левая нога согнута и пола не касается.
export default defineExercise({
  name: 'Боковая планка левая',
  period: 1,
  anchor: 'plank',
  poses: [{ t: 0, ...mirrorPose(pose) }],
});
