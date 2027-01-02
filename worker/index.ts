import {certificationFile} from './certification.ts';
import videos from './videos.ts';

export default {
  async fetch(request: Request, env: Parameters<typeof videos.fetch>[1]) {
    if (new URL(request.url).pathname === '/certification-status.json') {
      return certificationFile(request, (caches as CacheStorage & {default: Cache}).default);
    }
    return videos.fetch(request, env);
  },
};
