// Static hosting and local previews get the same file as the live Worker.
import {writeFile} from 'node:fs/promises';
import {generateStatus} from '../worker/certification.ts';

const snapshot = await generateStatus();
if (snapshot.unavailable)
  console.warn('Some Hugging Face releases could not be checked. Their certifications remain unverified.');
await writeFile(
  new URL('../build/certification-status.json', import.meta.url),
  JSON.stringify(snapshot, null, 2) + '\n',
);
