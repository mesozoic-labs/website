// Pictures of the scene, drawn without a graphics chip. `npm start` has to run.
//   node tools/shot.cjs OUT 1280x720 NAME:who=tyrannosaurus_rex&walked=20&yaw=40&pitch=10&zoom=2&robot=3 ...
// walked: how far the animal has come. yaw, pitch and zoom turn the first view. robot: how far ahead the robot is, if not where it starts.
// AT=address takes them from another server than http://127.0.0.1:5173/play/, and DPR=2 draws them twice as fine.
const fs = require('fs'),
  {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const [out, size, ...list] = process.argv.slice(2),
  [width, height] = size.split('x').map(Number),
  base = process.env.AT || 'http://127.0.0.1:5173/play/';
fs.mkdirSync(out, {recursive: true});
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
  });
  const rest = list.map(item => [
    item.slice(0, item.indexOf(':')),
    new URLSearchParams(item.slice(item.indexOf(':') + 1)),
  ]);
  // One page for each animal: its pictures follow one another without loading it again.
  const groups = Map.groupBy(rest, ([, ask]) => ask.get('who') ?? '');
  await Promise.all(
    [...groups].map(async ([who, items]) => {
      const page = await browser.newPage({viewport: {width, height}, deviceScaleFactor: Number(process.env.DPR || 1)}),
        wrong = new Set(),
        start = Date.now();
      page.on('pageerror', e => wrong.add(e.message));
      page.on('console', m => {
        if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()))
          wrong.add(m.text().slice(0, 900));
      });
      await page.goto(`${base}?still&who=${who}`);
      await page
        .waitForFunction(() => window.playground?.ready, null, {timeout: 60000})
        .catch(e => wrong.add(String(e).slice(0, 200)));
      for (const [name, ask] of items) {
        const {picture, info} = await page
          .evaluate(ask => {
            const {view} = window.playground,
              number = (key, usual) => Number(ask[key] ?? usual);
            view.look.reset();
            view.look.turn(number('yaw', 0), number('pitch', 0));
            view.look.zoom(number('zoom', 1));
            const picture = view.still(number('walked', 0), ask.robot && Number(ask.robot)),
              {render, memory} = view.inside.renderer.info;
            return {picture, info: {triangles: render.triangles, calls: render.calls, textures: memory.textures}};
          }, Object.fromEntries(ask))
          .catch(e => (wrong.add(String(e).slice(0, 400)), {}));
        if (picture) fs.writeFileSync(`${out}/${name}.png`, Buffer.from(picture.split(',')[1], 'base64'));
        console.log(name, `${((Date.now() - start) / 1000).toFixed(1)} s`, JSON.stringify(info ?? {}));
      }
      if (wrong.size) console.log('WRONG', who, [...wrong].join('\n'));
      await page.close();
    }),
  );
  await browser.close();
})();
