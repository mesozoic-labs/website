// The 3D view: one animal walks through its landscape, and the small robot walks along at its own pace.
import {Color, Fog, Matrix4, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer} from 'three';
import {makeSky, setAir, turnAir, veil, veilFrom} from './air';
import {makeAround, type Around} from './around';
import {Lane} from './lane';
import {filmLook, makeLight, toSun} from './light';
import {makeLook} from './look';
import {findPlace, isSea} from './places';
import {makePrints} from './prints';
import {Quality} from './quality';
import {loadWalker, type Walker} from './walker';
import {robot as robotEntry, type Entry} from './walkers';

export interface Told {
  /** An animal has come out of the mist. */
  shown(entry: Entry): void;
  /** How much of the next one has arrived, from 0 to 1. */
  loading(share: number): void;
  paused(now: boolean): void;
  /** The view can't go on: a file didn't arrive, or the graphics chip has let go of it (`lost`), which often comes back by itself. */
  failed(reason: unknown, lost?: boolean): void;
}

/** With `still`, nothing moves by itself: the picture tools then draw one moment after another. */
export function makeView(host: HTMLElement, tell: Told, still = false) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new WebGLRenderer({antialias: true, powerPreference: 'high-performance'}), canvas = renderer.domElement;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = filmLook;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'group'); canvas.setAttribute('aria-roledescription', '3D view');
  host.append(canvas);
  const scene = new Scene(), camera = new PerspectiveCamera(30, 1, .1, 420), light = makeLight(renderer, scene), prints = makePrints(renderer);
  scene.fog = new Fog(new Color()); // Switches the air on for every material. Its own numbers are not used.
  scene.add(makeSky());

  let around: Around | null = null, placeId = '', animal: Walker | null = null, robot: Walker | null = null;
  let walked = 0, paused = still || calm.matches, frame = 0, last = 0, seconds = 0;
  const lane = new Lane(), picture = new Matrix4();
  const look = makeLook(canvas, camera, wake);

  // ---------- drawing ----------
  /** What the camera does with every place. */
  const seen = () => picture.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;
  /** The animal walks on by so many metres in this time. The camera must already stand where it takes the next picture. */
  function place(by: number, past = 0) {
    walked += by;
    animal?.at(walked);
    if (robot?.root.visible && animal) {
      // It walks at its own pace, so the animal slowly leaves it behind.
      lane.go(by * (robot.speed / animal.speed - 1), past, walked, lane.seen(seen(), camera.position));
      robot.at(walked + lane.x); robot.root.position.x = lane.x; robot.root.position.z = lane.z;
    }
    prints.set([
      ...animal ? [{entry: animal.entry, walked, x: 0, z: 0, since: -Infinity}] : [],
      ...robot?.root.visible ? [{entry: robot.entry, walked: walked + lane.x, x: lane.x, z: lane.z, since: lane.since}] : [],
    ]);
    around?.at(walked, [...animal?.balls ?? [], ...robot?.root.visible ? robot.balls : []]);
  }
  function render() {
    light.follow(look.middle, camera);
    around?.seen(camera, look.middle, seconds);
    if (!quality.plain) around?.reflect?.(scene, camera, .5);
    renderer.render(scene, camera);
  }
  function draw(now: number) {
    frame = 0;
    const took = Math.max(0, now - last) / 1000, past = Math.min(.1, took);
    last = now;
    const moves = look.aim(past) || lift(past);
    if (!paused && animal) { seconds += past; place(past * animal.speed, past); }
    render();
    if (took && quality.watch(Math.min(1, took))) resize();
    if (!paused || moves) wake();
  }
  /** Draws until everything rests again. In between, nothing runs, which saves the battery. */
  function wake() { if (!still && !frame && animal && !document.hidden) { if (!last || performance.now() - last > 300) last = performance.now(); frame = requestAnimationFrame(draw); } }

  // ---------- the mist that closes and opens again when the animal changes ----------
  let closing: (() => void) | null = null, turned = 1;
  function lift(past: number) {
    if (turned < 1) { turned = calm.matches ? 1 : Math.min(1, turned + past / .7); turnAir(turned); return true; } // From mist to water and back.
    const goal = closing ? 1 : 0, way = goal - veil.value;
    if (!way) { closing?.(); return false; }
    veil.value = calm.matches ? goal : Math.min(1, Math.max(0, veil.value + Math.sign(way) * past / .9));
    return true;
  }
  const close = () => new Promise<void>(done => { if (!animal || document.hidden || still) { veil.value = 1; done(); } else { const before = closing; closing = () => { closing = null; before?.(); done(); }; wake(); } });

  let wanted: Entry | null = null;
  async function show(entry: Entry) {
    wanted = entry;
    const found = findPlace(entry.about.place), swims = isSea(found.place);
    // The animal is the largest file. The other parts count when they are there.
    let animalShare = 0, others = 0;
    const tellShare = () => { if (wanted === entry) tell.loading(.6 * animalShare + .2 * others); };
    const part = <T>(file: Promise<T>) => file.then(made => { others++; tellShare(); return made; });
    tellShare();
    try {
      // The old animal goes on until everything new is there.
      const [next, helper, land] = await Promise.all([
        loadWalker(entry, renderer, share => { animalShare = share; tellShare(); }),
        part(robot || swims || !robotEntry ? Promise.resolve(robot) : loadWalker(robotEntry, renderer)),
        part(found.id === placeId ? Promise.resolve(null) : makeAround(renderer, found, prints)),
        prints.load(entry), robotEntry && !swims && prints.load(robotEntry),
      ]);
      await close();
      if (helper && !robot) { robot = helper; scene.add(helper.root); } else if (helper !== robot) helper?.dispose();
      if (wanted !== entry) { next.dispose(); land?.dispose(); wake(); return; }
      if (land) {
        if (around) { scene.remove(around.group); around.dispose(); }
        around = land; placeId = found.id; scene.add(land.group);
        const sun = toSun(found.place.light);
        setAir(found.place.air, sun); light.set(found.place.light); prints.lie(sun, found.place.ground.water < -10);
        turned = animal && !still ? 0 : 1; turnAir(turned);
      }
      if (animal) { scene.remove(animal.root); animal.dispose(); }
      animal = next; walked = 0; scene.add(next.root);
      const {size} = entry.measured;
      if (robot) {
        robot.root.visible = !swims; // It is built for land.
        lane.begin(size, robot.entry.measured.size, found.place.air, toSun(found.place.light));
      }
      // The robot keeps its shadow while it walks through the first view. Plants throw none that is farther away than 12 m.
      const reach = Math.max(swims ? .2 : 2.2, (size.front - size.back) * .95), along = (share: number) => swims ? reach : Math.max(reach, Math.min(12, share * entry.about.view.far));
      light.cover(reach, along(.65), along(2));
      veilFrom.value = entry.about.view.far * .4;
      look.show(entry.about, swims ? found.place.ground.high : 0); look.aim(0);
      if (!swims) lane.enter(seen(), camera.position);
      place(0);
      await renderer.compileAsync(scene, camera);
      closing = null; wake();
      tell.shown(entry);
    } catch (reason) { if (wanted === entry) tell.failed(reason); }
  }

  // ---------- as sharp as the device can draw it smoothly ----------
  const quality = new Quality(devicePixelRatio);
  function resize() {
    const {clientWidth: width, clientHeight: height} = host;
    if (!width || !height) return;
    renderer.setPixelRatio(quality.ratio); renderer.setSize(width, height, false);
    camera.aspect = width / height; look.fit(); look.aim(0);
    if (animal && !still) render(); // A new size empties the picture, so it is drawn again at once.
    wake();
  }
  const sizes = new ResizeObserver(resize); sizes.observe(host);
  tell.paused(paused); // It starts at rest for people who asked for less motion.
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', () => tell.failed('The graphics chip has let go of the view.', true));
  canvas.addEventListener('webglcontextrestored', () => {
    // three.js brings the files back by itself, but not what was worked out from them on the chip: the ground, the prints and the light.
    if (wanted) { placeId = ''; void show(wanted); }
  });

  return {
    canvas, look, show, wake,
    get paused() { return paused; },
    pause(on = !paused) { paused = on; tell.paused(on); wake(); },
    /** For the picture tools: draws the scene after so many metres, with the robot so far ahead, and gives the picture. */
    still(metres: number, robotAt?: number) {
      veil.value = 0; walked = 0; look.aim(0);
      if (robot?.root.visible && animal) {
        if (robotAt === undefined) lane.enter(seen(), camera.position); else lane.x = robotAt;
        lane.x += metres * (1 - robot.speed / animal.speed); // It falls back by as much on the way.
      }
      place(metres); render();
      return canvas.toDataURL('image/png');
    },
    inside: {scene, camera, renderer, light, lane, middle: new Vector3(), get around() { return around; }, get animal() { return animal; }, get robot() { return robot; }, seconds: () => seconds},
  };
}
