import {StudyRecording} from '@site/src/components/AnimalPage/MovementStudy';
import {siteFile} from '@site/src/data/siteRepository';
import {posterFor} from '@site/src/data/species';
import trial from '@site/src/data/studies/quetzalcoatlus_northropi/validation.json';

const end = trial.glide.samples[trial.glide.samples.length - 1];
// Keep the profile, guide and results linked to the same archived films.
const filmRevision = 'fe7439ec7770eaddbf7ce40d008c3a1fd5b0272d';
export const glideRecording = {
  src: '/videos/quetzalcoatlus_northropi_anatomical_reference_glide.mp4',
  label: 'Quetzalcoatlus gliding in still air',
};
export function flightSource(path: string) {
  return siteFile('/static' + path, filmRevision);
}

const recordings = {
  glide: {
    src: glideRecording.src,
    label: 'Silent video of ' + glideRecording.label,
    caption: `The camera follows the model as it descends with both wings extended. The display tracks time, forward distance and altitude. After ${end.time_s} seconds it has traveled ${end.forward_m.toFixed(2)} m and descended from 100 m to ${end.altitude_m.toFixed(2)} m.`,
  },
  bank: {
    src: '/videos/quetzalcoatlus_northropi_anatomical_bank_recovery.mp4',
    label: 'Silent video comparing two Quetzalcoatlus glides from a five-degree bank',
    caption:
      'Both views start with the left wing high. The amber dots show sideways drift. With fixed wing targets the model drifts 5.05 m off course. The model adjusting its wings stays within 22 cm of the starting line, though its body turns 23°.',
  },
};

export default function FlightRecording({study}: {study: keyof typeof recordings}) {
  const recording = recordings[study];
  return (
    <StudyRecording
      recording={{
        ...recording,
        clip: study,
        poster: posterFor(recording.src),
        source: flightSource(recording.src),
      }}
    />
  );
}
