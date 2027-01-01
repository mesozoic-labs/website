// The 3D view: one animal walks through its landscape, and the small robot walks along at its own pace.
import {Color, Fog, Matrix4, PCFShadowMap, PerspectiveCamera, Scene, WebGLRenderer} from 'three';
import {makeSky, setAir, turnAir, veil} from './air';
import {makeAround, type Around} from './around';
import {Lane} from './lane';
import {filmLook, makeLight, toSun} from './light';
import {makeLook, type Field} from './look';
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
  /** Where words lie on the view. */
  words(): Field[];
}

/** With `still`, nothing moves by itself: the picture tools then draw one moment after another. */
export function makeView(host: HTMLElement, tell: Told, still = false) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new WebGLRenderer({antialias: true, powerPreference: 'high-performance'}),
    canvas = renderer.domElement;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = filmLook;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'group');
  canvas.setAttribute('aria-roledescription', '3D view');
  canvas.setAttribute('aria-describedby', 'guide');
  canvas.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight ArrowUp ArrowDown Plus - Home');
  host.append(canvas);
  const scene = new Scene(),
    camera = new PerspectiveCamera(30, 1, 0.1, 420),
    light = makeLight(renderer, scene),
    prints = makePrints(renderer);
  scene.fog = new Fog(new Color()); // Switches the air on for every material. Its own numbers are not used.
  scene.add(makeSky());

  let around: Around | null = null,
    placeId = '',
    animal: Walker | null = null,
    robot: Walker | null = null;
  let walked = 0,
    paused = still || calm.matches,
    frame = 0,
    seconds = 0;
  /** When the last picture was drawn, or 0 after a rest, for a rest is no slow picture. */
  let last = 0;
  /** Whether the graphics chip knows everything in the scene. While it prepares something new, drawing would stop the whole page. */
  let ready = false;
  const lane = new Lane(),
    picture = new Matrix4();
  const look = makeLook(canvas, camera, wake, tell.words);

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
      robot.at(walked + lane.x);
      robot.root.position.x = lane.x;
      robot.root.position.z = lane.z;
    }
    prints.set([
      ...(animal ? [{entry: animal.entry, walked, x: 0, z: 0, since: -Infinity}] : []),
      ...(robot?.root.visible
        ? [{entry: robot.entry, walked: walked + lane.x, x: lane.x, z: lane.z, since: lane.since}]
        : []),
    ]);
    around?.at(walked, [...(animal?.balls ?? []), ...(robot?.root.visible ? robot.balls : [])]);
  }
  function render() {
    light.follow(look, camera, robot?.root.visible ? robot.root.position : undefined);
    around?.seen(camera, look.spot, seconds);
    if (!quality.plain) around?.reflect?.(scene, camera, 0.5);
    renderer.render(scene, camera);
  }
  function draw(now: number) {
    frame = 0;
    if (!ready) return;
    if (now - last < 9.5) {
      wake();
      return;
    } // Screens that could show 120 pictures a second get every other one, also in Firefox, which counts whole milliseconds. That is smooth, too, and spares the battery.
    const took = last && (now - last) / 1000,
      past = Math.min(0.1, took);
    last = now;
    const turns = look.aim(past),
      lifts = lift(past);
    if (!paused && animal) {
      seconds += past;
      place(past * animal.speed, past);
    }
    render();
    if ((took && quality.watch(Math.min(1, took))) || points !== devicePixelRatio) resize();
    if (!paused || turns || lifts) wake();
    else last = 0;
  }
  /** Draws until everything rests again. In between, nothing runs, which saves the battery. */
  function wake() {
    if (!still && !frame && ready && !document.hidden) frame = requestAnimationFrame(draw);
  }

  // ---------- the mist that closes and opens again when the animal changes ----------
  let closing: (() => void) | null = null,
    turned = 1;
  function lift(past: number) {
    if (turned < 1) {
      turned = calm.matches ? 1 : Math.min(1, turned + past / 0.7);
      turnAir(turned);
      return true;
    } // From mist to water and back.
    const goal = closing ? 1 : 0,
      way = goal - veil.value;
    if (!way) {
      closing?.();
      return false;
    }
    veil.value = calm.matches ? goal : Math.min(1, Math.max(0, veil.value + (Math.sign(way) * past) / 0.9));
    return true;
  }
  /** The first animal needs no mist: a picture of the same view stands there until it comes. */
  const close = () =>
    new Promise<void>(done => {
      if (!animal || document.hidden || still) {
        veil.value = animal ? 1 : 0;
        done();
      } else {
        const before = closing;
        closing = () => {
          closing = null;
          before?.();
          done();
        };
        wake();
      }
    });

  /** What visitors want to see, and what stops the way to it as soon as they want something else. */
  let wanted: Entry | null = null,
    way = new AbortController();
  /** Whether the graphics chip has let go of the view. */
  let lost = false;
  async function show(entry: Entry) {
    wanted = entry;
    way.abort();
    way = new AbortController();
    const stop = way.signal,
      stays = () => !stop.aborted;
    if (lost) return; // As soon as the chip is back, it shows what is wanted by then.
    if (animal?.entry === entry && placeId) {
      tell.shown(entry);
      return;
    } // It is still here: somebody has changed their mind.
    const found = findPlace(entry.about.place),
      swims = isSea(found.place);
    // The animal is the largest file. The other parts count when they are there.
    let animalShare = 0,
      others = 0;
    const tellShare = () => {
      if (stays()) tell.loading(0.6 * animalShare + 0.2 * others);
    };
    const part = <T>(file: Promise<T>) =>
      file.then(made => {
        others++;
        tellShare();
        return made;
      });
    const load = () => {
      animalShare = others = 0;
      tellShare();
      return Promise.all([
        // Phones have less memory and smaller pictures.
        loadWalker(entry, renderer, {
          tell: share => {
            animalShare = share;
            tellShare();
          },
          halved: Math.min(screen.width, screen.height) < 500,
          stop,
        }),
        part(robot || swims || !robotEntry ? Promise.resolve(robot) : loadWalker(robotEntry, renderer)),
        part(found.id === placeId ? Promise.resolve(null) : makeAround(renderer, found, prints)),
        prints.load(entry),
        robotEntry && !swims && prints.load(robotEntry),
      ]);
    };
    try {
      // The old animal goes on until everything new is there. If a file breaks off, as it happens on the road, all of them get a second chance.
      const [next, helper, land] = await load().catch(async reason => {
        console.warn(reason);
        await new Promise(done => setTimeout(done, 1000));
        if (!stays()) throw reason;
        return load();
      });
      if (stays()) await close();
      // The robot stays, whatever is wanted by now. It is seen as soon as it walks beside an animal.
      if (helper && !robot) {
        robot = helper;
        robot.root.visible = false;
        scene.add(robot.root);
      } else if (helper !== robot) helper?.dispose();
      if (!stays() || !next) {
        next?.dispose();
        land?.dispose();
        wake();
        return;
      }
      ready = false;
      if (land) {
        if (around) {
          scene.remove(around.group);
          around.dispose();
        }
        around = land;
        placeId = found.id;
        scene.add(land.group);
        const sun = toSun(found.place.light);
        setAir(found.place.air, sun);
        light.set(found.place.light);
        prints.lie(sun, found.place.ground.water < -10);
        turned = animal && !still ? 0 : 1;
        turnAir(turned);
      }
      if (animal) {
        scene.remove(animal.root);
        animal.dispose();
      }
      animal = next;
      walked = 0;
      scene.add(next.root);
      const {size} = entry.measured;
      if (robot) {
        robot.root.visible = !swims; // It is built for land.
        lane.begin(size, robot.entry.measured.size, found.place.air, toSun(found.place.light));
      }
      const long = (size.front - size.back) * 0.95; // On land, the plants in the foreground throw shadows as well.
      light.cover(swims ? Math.max(0.2, long) : Math.max(2.2, long, Math.min(12, 0.65 * entry.about.view.far)));
      look.show(entry, swims ? found.place.ground.high : 0);
      look.aim(0);
      if (!swims) lane.enter(seen(), camera.position);
      place(0);
      await renderer.compileAsync(scene, camera);
      if (animal !== next) return; // Meanwhile the next one has taken its place, and says when it is ready.
      ready = true;
      last = 0;
      wake();
      if (lost) return;
      tell.shown(entry);
      stage(entry, swims);
    } catch (reason) {
      if (stays()) {
        way.abort();
        wanted = animal?.entry ?? wanted;
        tell.failed(reason);
      }
    } // What still arrives now is of no use any more.
  }

  /** Everything that belongs into the first view has to be free of words, whatever the shape of the window. */
  function stage(
    {
      measured: {
        reach: {back, front, low, high, side},
      },
    }: Entry,
    swims: boolean,
  ) {
    const boxes = [{low: {x: back, y: low, z: -side}, high: {x: front, y: high, z: side}}];
    if (robot && !swims) {
      const {back, front, height, side} = robot.entry.measured.size;
      boxes.push({
        low: {x: lane.x + back, y: 0, z: lane.z - side},
        high: {x: lane.x + front, y: height, z: lane.z + side},
      });
    }
    look.fit(boxes);
  }

  // ---------- as sharp as the device can draw it smoothly ----------
  let points = devicePixelRatio,
    quality = new Quality(points);
  function resize() {
    const {clientWidth: width, clientHeight: height} = host;
    if (!width || !height) return;
    if (points !== devicePixelRatio) quality = new Quality((points = devicePixelRatio)); // Somebody has made the letters of the page larger, or moved it to another screen.
    renderer.setPixelRatio(quality.ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    look.fit();
    look.aim(0);
    if (animal && !still) render(); // A new size empties the picture, so it is drawn again at once.
    wake();
  }
  const sizes = new ResizeObserver(resize);
  sizes.observe(host);
  function pause(on = !paused) {
    paused = on;
    tell.paused(on);
    wake();
  }
  tell.paused(paused); // It rests for people who asked for less motion, also when they do so later.
  calm.addEventListener('change', () => {
    if (calm.matches) pause(true);
  });
  document.addEventListener('visibilitychange', () => {
    last = 0;
    wake();
  });
  canvas.addEventListener('webglcontextlost', () => {
    lost = true;
    way.abort();
    tell.failed('The graphics chip has let go of the view.', true);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    // three.js brings the files back by itself, but not what was worked out from them on the chip: the ground, the prints and the light.
    lost = false;
    placeId = '';
    if (wanted) void show(wanted);
  });

  return {
    canvas,
    look,
    show,
    wake,
    pause,
    get paused() {
      return paused;
    },
    /** For the picture tools: draws the scene after so many metres, with the robot so far ahead, and gives the picture. */
    still(metres: number, robotAt?: number) {
      veil.value = 0;
      walked = 0;
      look.aim(Infinity);
      if (robot?.root.visible && animal) {
        if (robotAt === undefined) lane.enter(seen(), camera.position);
        else lane.x = robotAt;
        lane.x += metres * (1 - robot.speed / animal.speed); // It falls back by as much on the way.
      }
      place(metres);
      render();
      return canvas.toDataURL('image/png');
    },
    inside: {
      scene,
      camera,
      renderer,
      light,
      lane,
      get around() {
        return around;
      },
      get animal() {
        return animal;
      },
      get robot() {
        return robot;
      },
      seconds: () => seconds,
    },
  };
}
