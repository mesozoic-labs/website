// Opens the built page (dist/) in a browser that draws without a graphics chip. The tests here use it.
import {createReadStream, existsSync, statSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname, join, normalize} from 'node:path';
import {chromium} from 'playwright';

const KINDS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

/** Answers as Cloudflare does: a folder's page has a slash at its end. */
export async function serve(folder = 'dist') {
  const server = createServer((request, response) => {
    const {pathname, search} = new URL(request.url, 'http://here'),
      path = join(folder, normalize(decodeURIComponent(pathname)));
    if (existsSync(path) && statSync(path).isDirectory() && !pathname.endsWith('/')) {
      response.writeHead(307, {location: `${pathname}/${search}`}).end();
      return;
    }
    const file = pathname.endsWith('/') ? join(path, 'index.html') : path;
    if (!existsSync(file) || !statSync(file).isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {
      'content-type': KINDS[extname(file)] ?? 'application/octet-stream',
      'content-length': statSync(file).size,
    });
    createReadStream(file).pipe(response);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  return {address: `http://127.0.0.1:${server.address().port}/play/`, close: () => server.close()};
}

export const launch = () =>
  chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
  });

/** A page that keeps what goes wrong in it, and every address that it asks for elsewhere. The window is small, because drawing is slow here. */
export async function open(browser, address, options = {}) {
  const context = await browser.newContext({viewport: {width: 360, height: 420}, ...options}),
    page = await context.newPage(),
    wrong = [],
    elsewhere = [];
  page.setDefaultTimeout(90_000); // Drawing takes long on a busy computer without a graphics chip.
  page.on('pageerror', reason => wrong.push(reason.message));
  page.on('console', message => {
    if (
      message.type() === 'error' ||
      (message.type() === 'warning' && !/GPU stall|swiftshader|parallel_shader/i.test(message.text()))
    )
      wrong.push(message.text());
  });
  await context.route(
    url => !['127.0.0.1', ''].includes(url.hostname),
    route => {
      elsewhere.push(route.request().url());
      return route.abort();
    },
  );
  await page.goto(address);
  return {page, wrong, elsewhere, close: () => context.close()};
}
/** Waits until the 3D view of an animal is there. */
export const shows = (page, id) =>
  page.waitForFunction(
    id => document.documentElement.dataset.who === id && !document.querySelector('.tools').hidden,
    id,
  );
/** What the 3D view shows right now. */
export const picture = async page => (await page.locator('canvas').screenshot()).toString('base64');
