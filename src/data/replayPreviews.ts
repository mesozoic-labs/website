import type {RecordedPlant, Species} from './species';

// Manually selected work in progress. An empty list publishes no previews.
// These records never feed the model catalog or determine certification.
type ReplayPreview = {
  species: string;
  embodiment: string;
  stage: string;
  path: string;
  description: string;
  plant?: RecordedPlant;
};

export const replayPreviews: ReplayPreview[] = [];

export function previewFor(model: Species, stageId: string) {
  return replayPreviews.find(
    entry => entry.species === model.species && entry.embodiment === model.embodiment && entry.stage === stageId,
  );
}
