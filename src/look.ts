// Looking around: dragging, pinching, the wheel, the keys and the buttons turn the view and bring it closer.
import {Vector3, type PerspectiveCamera} from 'three';
import type {About, Sight} from './walkers';

const DEGREE = Math.PI / 180, clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
/** A window this wide against its height gets the wide view, and one this tall the tall one. In between, both mix. */
const WIDE = 1.55, TALL = .62;
/** In a low window, as on a phone held sideways, the words stand on the left. Then the animal walks to the right of them. page.css does the same with the first picture. */
const LOW = '(max-height: 30em) and (min-aspect-ratio: 8/5)', ASIDE = .24;

/** `wake` is called whenever the view has to be drawn again. */
export function makeLook(canvas: HTMLElement, camera: PerspectiveCamera, wake: () => void) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), low = matchMedia(LOW);
  let about: About | null = null, home: Sight = {yaw: 0, pitch: 0, far: 10, up: 1, ahead: 0};
  /** How high the ground is, for the camera has to stay above it. Under water it may also look up from below. */
  let floor = 0;
  const goal = {yaw: 0, pitch: 0, zoom: 1}, eye = {...goal}, middle = new Vector3();

  function setHome() {
    const {aspect} = camera;
    camera.setViewOffset(aspect, 1, low.matches ? -ASIDE * aspect : 0, 0, aspect, 1);
    if (!about) return;
    const share = clamp((aspect - TALL) / (WIDE - TALL), 0, 1), {view, tall} = about;
    home = Object.fromEntries((Object.keys(view) as (keyof Sight)[]).map(key => [key, tall[key] + (view[key] - tall[key]) * share])) as unknown as Sight;
  }
  const limits = () => ({near: about ? home.far / about.nearest : 4, far: .55});
  function turn(yaw: number, pitch = 0) { goal.yaw += yaw; goal.pitch = clamp(goal.pitch + pitch, (floor < 0 ? -38 : -1) - home.pitch, 62 - home.pitch); wake(); }
  function zoom(factor: number) { const {near, far} = limits(); goal.zoom = clamp(goal.zoom * factor, far, near); wake(); }
  function reset() { eye.yaw -= 360 * Math.round(eye.yaw / 360); Object.assign(goal, {yaw: 0, pitch: 0, zoom: 1}); wake(); }

  /** Moves the camera. Says whether it is still on its way. */
  function aim(seconds: number) {
    const share = calm.matches || !seconds ? 1 : 1 - Math.exp(-6 * seconds);
    let moves = false;
    for (const key of ['yaw', 'pitch', 'zoom'] as const) {
      const gap = goal[key] - eye[key];
      if (Math.abs(gap) < .001) eye[key] = goal[key]; else { eye[key] += gap * share; moves = true; }
    }
    const yaw = (home.yaw + eye.yaw) * DEGREE, pitch = (home.pitch + eye.pitch) * DEGREE, far = home.far / eye.zoom;
    middle.set(home.ahead, home.up, 0);
    camera.position.set(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), -Math.cos(pitch) * Math.sin(yaw)).multiplyScalar(far).add(middle);
    camera.position.y = Math.max(floor + .12 + .012 * far, camera.position.y);
    camera.lookAt(middle);
    camera.near = Math.max(.02, far * .02); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    return moves;
  }

  const fingers = new Map<number, [number, number]>();
  let gap = 0;
  const spread = () => { const [[x, y], [u, v]] = [...fingers.values()]; return Math.hypot(x - u, y - v); };
  const listeners = new AbortController(), {signal} = listeners;
  canvas.addEventListener('pointerdown', event => {
    if (event.button > 0 || event.ctrlKey) return; // Both open the browser's menu, the second one on a Mac.
    canvas.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, [event.clientX, event.clientY]);
    if (fingers.size === 2) gap = spread();
  }, {signal});
  canvas.addEventListener('pointermove', event => {
    const before = fingers.get(event.pointerId);
    if (!before) return;
    const share = 1 / fingers.size, size = Math.min(canvas.clientWidth, 900);
    turn((before[0] - event.clientX) * 200 / size * share, (event.clientY - before[1]) * 110 / size * share);
    fingers.set(event.pointerId, [event.clientX, event.clientY]);
    if (fingers.size === 2) { const now = spread(); zoom(now / (gap || now)); gap = now; }
  }, {signal});
  for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, event => { fingers.delete(event.pointerId); if (fingers.size === 2) gap = spread(); }, {signal});
  const keys: Record<string, () => void> = {
    ArrowLeft: () => turn(-15), ArrowRight: () => turn(15), ArrowUp: () => turn(0, 8), ArrowDown: () => turn(0, -8),
    '+': () => zoom(1.2), '=': () => zoom(1.2), '-': () => zoom(1 / 1.2), Home: () => reset(),
  };
  canvas.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || !keys[event.key]) return;
    event.preventDefault(); keys[event.key]();
  }, {signal});
  canvas.addEventListener('wheel', event => {
    if (canvas.classList.contains('scrolls') && !event.ctrlKey) return; // Then the wheel moves the page.
    event.preventDefault();
    zoom(Math.exp(-(event.ctrlKey ? .01 : .0012) * event.deltaY * (event.deltaMode ? 30 : 1)));
  }, {signal, passive: false});

  return {
    turn, zoom, reset, aim, middle,
    /** Looks at another animal from its best side. The ground lies at `level`. */
    show(next: About, level = 0) { about = next; floor = level; setHome(); Object.assign(goal, {yaw: 0, pitch: 0, zoom: 1}); Object.assign(eye, goal); },
    /** The window has another shape. */
    fit() { setHome(); },
    dispose() { listeners.abort(); },
  };
}
