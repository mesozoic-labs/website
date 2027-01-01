// Looking around: dragging, pinching, the wheel, the keys and the buttons turn the view and bring it closer.
import {MathUtils, Vector3, type PerspectiveCamera} from 'three';
import type {Box} from './lane';
import type {Place} from './places';
import type {About, Measured, Sight} from './walkers';

export const TURN_STEP = 15;
const DEGREE = Math.PI / 180,
  clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
/** A window this wide against its height gets the wide view, and an upright one the tall one. In between, both mix. The tall view is as wide as the first picture, which has this shape. */
const WIDE = 1.55,
  UPRIGHT = 5 / 6,
  TALL = 0.62;
/** In a low window, as on a phone held sideways, the words stand on the left. Then the animal walks to the right of them. page.css does the same with the first picture. */
const LOW = '(max-height: 30em) and (min-aspect-ratio: 8/5)',
  ASIDE = 0.24;

/**
 * What the camera looks at, and where it stands: from far away it looks at the middle of the animal, and the nearer it comes, at its head.
 * It never gets into the animal, for it stays outside of the box that this one needs to move.
 */
export function stand(
  {yaw, pitch, far, up, ahead}: Sight,
  zoom: number,
  {nearest}: About,
  {head, reach: {back, front, low, high, side}}: Measured,
) {
  const way = [
    Math.cos(pitch * DEGREE) * Math.cos(yaw * DEGREE),
    Math.sin(pitch * DEGREE),
    -Math.cos(pitch * DEGREE) * Math.sin(yaw * DEGREE),
  ];
  const close = clamp(Math.log(zoom) / Math.log(far / nearest), 0, 1),
    spot = [ahead + close * (head.ahead - ahead), up + close * (head.up - up), 0];
  const box = [
      [back, front],
      [low, high],
      [-side, side],
    ],
    spare = 0.25 * nearest;
  const outside = Math.min(
    ...box.map(
      ([from, to], k) => ((way[k] > 0 ? to - spot[k] : spot[k] - from) + spare) / Math.max(1e-6, Math.abs(way[k])),
    ),
  );
  const distance = Math.max(far / zoom, outside);
  return {spot, eye: spot.map((value, k) => value + way[k] * distance), distance, free: distance - outside + spare};
}

/**
 * How a small window can keep the animal and the robot free of words: so many times farther away, up or down by this share of the window's height,
 * and in low windows by this share more to the right. The gentlest comes first.
 */
const VERTICAL = [0, ...[0.02, 0.04, 0.06, 0.08, 0.1, 0.12].flatMap(step => [step, -step])];
const WAYS_OUT = [1, 1.06, 1.13, 1.21, 1.3, 1.4]
  .flatMap(farther =>
    VERTICAL.flatMap(up =>
      (up < 0 ? [0] : [0, 0.06, 0.12, 0.18, 0.24]).map(aside => ({
        farther,
        up,
        aside,
        price: farther - 1 + Math.abs(up) + aside / 2,
      })),
    ),
  )
  .sort((a, b) => a.price - b.price);

/** Something that lies on the window, in points from its top left corner. */
export interface Field {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** `wake` is called whenever the view has to be drawn again, and `words` says where words lie on it. */
export function makeLook(canvas: HTMLElement, camera: PerspectiveCamera, wake: () => void, words: () => Field[]) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'),
    low = matchMedia(LOW);
  let about: About | null = null,
    measured: Measured | null = null,
    home: Sight = {yaw: 0, pitch: 0, far: 10, up: 1, ahead: 0};
  /** How high the ground is, for the camera has to stay above it. Under water it may also look up from below. */
  let floor = 0,
    ground: Place['ground'] | undefined;
  const goal = {yaw: 0, pitch: 0, zoom: 1},
    eye = {...goal},
    middle = new Vector3(),
    spot = new Vector3();
  let free = 1;

  /** Puts the camera where it sees this. */
  function put(sight: Sight, zoom: number) {
    const now = stand(sight, zoom, about!, measured!);
    spot.fromArray(now.spot);
    free = now.free;
    let level = floor;
    if (ground?.banks) {
      // Lift gently on approaching either bank. Beyond it, keep even the line of sight to the feet above the highest possible rim as the river passes.
      for (const [from, to] of ground.banks.between) {
        const across = now.eye[2] / (from > 0 ? from : to);
        level = Math.max(level, ground.high * across * MathUtils.smoothstep(across, 0.7, 1));
      }
    }
    camera.position.fromArray(now.eye).setY(Math.max(level + 0.12 + 0.012 * now.distance, now.eye[1]));
    camera.lookAt(spot);
    camera.near = Math.max(0.02, now.distance * 0.02);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  /** What nobody should have to look for behind words: the corners of the boxes around the animal and the robot. */
  let stage: Vector3[][] = [];
  /** How much of it lies behind words, from 0 to 1 for each box. In low windows, where the view moves aside, also how much lies beside the window. */
  function hidden(fields: Field[]) {
    const {clientWidth: width, clientHeight: height} = canvas;
    return stage.reduce((sum, corners) => {
      const seen = corners.map(corner => corner.clone().project(camera)),
        x = seen.map(({x}) => ((1 + x) / 2) * width),
        y = seen.map(({y}) => ((1 - y) / 2) * height);
      const [left, right, top, bottom] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)];
      const covered = fields.reduce(
        (sum, field) =>
          sum +
          Math.max(0, Math.min(right, field.right) - Math.max(left, field.left)) *
            Math.max(0, Math.min(bottom, field.bottom) - Math.max(top, field.top)),
        0,
      );
      const beside = low.matches ? Math.max(0, right - width) / (right - left) : 0;
      return sum + Math.min(1, covered / ((right - left) * (bottom - top)) + beside);
    }, 0);
  }
  /** The first view: the wide one, the tall one or something in between. In a small window it moves out of the way of the words, but only as far as they make it. */
  function setHome() {
    const {aspect} = camera,
      move = (up: number, aside: number) =>
        camera.setViewOffset(aspect, 1, low.matches ? -(ASIDE + aside) * aspect : 0, up, aspect, 1);
    move(0, 0);
    if (!about) return;
    const share = clamp((aspect - UPRIGHT) / (WIDE - UPRIGHT), 0, 1),
      {view, tall} = about,
      closer = Math.max(1, Math.min(aspect, UPRIGHT) / TALL);
    camera.zoom = closer + (1 - closer) * share;
    const wish = Object.fromEntries(
      (Object.keys(view) as (keyof Sight)[]).map(key => [key, tall[key] + (view[key] - tall[key]) * share]),
    ) as unknown as Sight;
    const fields = stage.length ? words() : [];
    let best = {cost: Infinity, up: 0, aside: 0, far: wish.far};
    for (const {farther, up, aside, price} of WAYS_OUT) {
      if (price >= best.cost) break;
      if (up < 0 && aspect > UPRIGHT) continue; // Only upright phones need extra room below the header and description.
      if (aside && !low.matches) continue;
      const far = farther * wish.far;
      move(up, aside);
      put({...wish, far}, 1);
      const cost = price + 3 * hidden(fields);
      if (cost < best.cost) best = {cost, up, aside, far};
    }
    move(best.up, best.aside);
    home = {...wish, far: best.far};
  }
  /** Where somebody comes close or looks from above, anything may lie behind the words. page.css gives them more mist then. */
  function change() {
    document.documentElement.toggleAttribute('data-strays', goal.zoom > 1.2 || Math.abs(goal.pitch) > 8);
    wake();
  }
  const limits = () => ({near: about ? home.far / about.nearest : 4, far: 0.55});
  function turn(yaw: number, pitch = 0) {
    goal.yaw += yaw;
    goal.pitch = clamp(goal.pitch + pitch, (floor < 0 ? -38 : -1) - home.pitch, 62 - home.pitch);
    change();
  }
  /** Looks from above, and the next time from the side again. For people who can't drag. */
  function nod() {
    turn(0, goal.pitch > 15 ? -goal.pitch : 30);
  }
  function zoom(factor: number) {
    const {near, far} = limits();
    goal.zoom = clamp(goal.zoom * factor, far, near);
    change();
  }
  function reset() {
    eye.yaw -= 360 * Math.round(eye.yaw / 360);
    Object.assign(goal, {yaw: 0, pitch: 0, zoom: 1});
    change();
  }

  /** Moves the camera for so many seconds: with 0 it stays where it is, and with Infinity it arrives. Says whether it was still on its way. */
  function aim(seconds: number) {
    const share = calm.matches ? 1 : 1 - Math.exp(-6 * seconds);
    let moves = false;
    for (const key of ['yaw', 'pitch', 'zoom'] as const) {
      const gap = goal[key] - eye[key];
      if (Math.abs(gap) < 0.001) eye[key] = goal[key];
      else {
        eye[key] += gap * share;
        moves = true;
      }
    }
    if (!about || !measured) return moves;
    middle.set(home.ahead, home.up, 0);
    put({...home, yaw: home.yaw + eye.yaw, pitch: home.pitch + eye.pitch}, eye.zoom);
    return moves;
  }

  const fingers = new Map<number, [number, number]>();
  let gap = 0;
  const spread = () => {
    const [[x, y], [u, v]] = [...fingers.values()];
    return Math.hypot(x - u, y - v);
  };
  const listeners = new AbortController(),
    {signal} = listeners;
  canvas.addEventListener(
    'pointerdown',
    event => {
      if (event.button > 0 || event.ctrlKey) return; // Both open the browser's menu, the second one on a Mac.
      canvas.setPointerCapture(event.pointerId);
      fingers.set(event.pointerId, [event.clientX, event.clientY]);
      if (fingers.size === 2) gap = spread();
    },
    {signal},
  );
  canvas.addEventListener(
    'pointermove',
    event => {
      if (event.pointerType === 'mouse' && !event.buttons) fingers.delete(event.pointerId); // The button came up where nobody could see it, as over a menu.
      const before = fingers.get(event.pointerId);
      if (!before) return;
      const share = 1 / fingers.size,
        size = Math.min(canvas.clientWidth, 900);
      turn((((before[0] - event.clientX) * 200) / size) * share, (((event.clientY - before[1]) * 110) / size) * share);
      fingers.set(event.pointerId, [event.clientX, event.clientY]);
      if (fingers.size === 2) {
        const now = spread();
        zoom(now / (gap || now));
        gap = now;
      }
    },
    {signal},
  );
  for (const type of ['pointerup', 'pointercancel'] as const)
    canvas.addEventListener(
      type,
      event => {
        fingers.delete(event.pointerId);
        if (fingers.size === 2) gap = spread();
      },
      {signal},
    );
  const keys: Record<string, () => void> = {
    ArrowLeft: () => turn(-TURN_STEP),
    ArrowRight: () => turn(TURN_STEP),
    ArrowUp: () => turn(0, 8),
    ArrowDown: () => turn(0, -8),
    '+': () => zoom(1.2),
    '=': () => zoom(1.2),
    '-': () => zoom(1 / 1.2),
    Home: () => reset(),
  };
  canvas.addEventListener(
    'keydown',
    event => {
      if (event.ctrlKey || event.metaKey || event.altKey || !keys[event.key]) return;
      event.preventDefault();
      keys[event.key]();
    },
    {signal},
  );
  canvas.addEventListener(
    'wheel',
    event => {
      if (document.documentElement.hasAttribute('data-scrolls') && !event.ctrlKey) return; // Then the wheel moves the page.
      event.preventDefault();
      zoom(Math.exp(-(event.ctrlKey ? 0.01 : 0.0012) * event.deltaY * (event.deltaMode ? 30 : 1)));
    },
    {signal, passive: false},
  );
  // Two fingers on a Mac's trackpad: Safari has events of its own for them, the others turn the wheel with Ctrl. Phones and tablets send the fingers themselves.
  let scale = 1;
  if (!navigator.maxTouchPoints)
    for (const type of ['gesturestart', 'gesturechange'])
      canvas.addEventListener(
        type,
        event => {
          event.preventDefault();
          const before = type === 'gesturestart' ? 1 : scale;
          scale = (event as Event & {scale: number}).scale;
          zoom(scale / before);
        },
        {signal},
      );

  return {
    turn,
    nod,
    zoom,
    reset,
    aim,
    /** The middle of the animal in the first view, and what the camera looks at now. */
    middle,
    spot,
    /** How far it is from the camera to the box around the animal. */
    get free() {
      return free;
    },
    /** Looks at another animal from its best side. */
    show(next: {about: About; measured: Measured}, terrain?: Place['ground']) {
      ({about, measured} = next);
      ground = terrain;
      floor = ground && ground.water > 0 ? ground.high : 0;
      stage = [];
      setHome();
      reset();
      Object.assign(eye, goal);
    },
    /** The window has another shape, or something else has to be seen: these boxes. Then other limits hold. */
    fit(boxes?: Box[]) {
      if (boxes)
        stage = boxes.map(({low, high}) =>
          [low.x, high.x].flatMap(x => [low.y, high.y].flatMap(y => [low.z, high.z].map(z => new Vector3(x, y, z)))),
        );
      setHome();
      zoom(1);
      if (boxes) aim(0);
    },
    dispose() {
      listeners.abort();
    },
  };
}
