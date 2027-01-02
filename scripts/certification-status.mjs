// Static hosting and local previews get the same file as the live Worker.
import {writeFile} from 'node:fs/promises';
import {generateStatus} from '../worker/certification.ts';

const snapshot = await generateStatus();
if (snapshot.unavailable)
  console.warn('Some public releases could not be checked. Using catalog evidence for those rows.');
await writeFile(
  new URL('../build/certification-status.json', import.meta.url),
  JSON.stringify(snapshot, null, 2) + '\n',
);
