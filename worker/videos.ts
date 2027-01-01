/**
 * Browsers ask for a part of a video when they jump inside it. Cloudflare's file server always answers with the whole
 * file, so animals jumped back to the start when a visitor turned them, and Safari may not play a video at all.
 * This program sends the part. It runs only for the videos (runWorkerFirst in cloudflare.config.ts).
 */
interface Env {
  ASSETS: {fetch(request: Request): Promise<Response>};
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const file = await env.ASSETS.fetch(request);
    if (file.status !== 200) return file;

    const whole = new Response(file.body, file);
    whole.headers.set('Accept-Ranges', 'bytes');
    const [, first, last] = request.headers.get('Range')?.match(/^bytes=(\d*)-(\d*)$/) ?? [];
    const ifRange = request.headers.get('If-Range');
    // Without a range that makes sense, or with a range of an older version of the file, the whole file is the answer.
    if (
      request.method !== 'GET' ||
      !(first || last) ||
      (first && last && Number(first) > Number(last)) ||
      (ifRange && ifRange !== file.headers.get('ETag'))
    ) {
      return whole;
    }

    const bytes = await whole.arrayBuffer();
    const size = bytes.byteLength;
    // "-500" asks for the last 500 bytes.
    const start = first ? Number(first) : Math.max(size - Number(last), 0);
    const end = first && last ? Math.min(Number(last) + 1, size) : size;
    const headers = new Headers(whole.headers);
    if (start >= size) {
      headers.set('Content-Range', `bytes */${size}`);
      headers.set('Content-Length', '0');
      return new Response(null, {status: 416, headers});
    }
    headers.set('Content-Range', `bytes ${start}-${end - 1}/${size}`);
    headers.set('Content-Length', String(end - start));
    return new Response(bytes.slice(start, end), {status: 206, headers});
  },
};
