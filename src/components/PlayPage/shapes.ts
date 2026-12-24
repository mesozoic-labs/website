// What the parts of a MuJoCo model look like. The page draws robots with this, and scripts/export-exhibit.mjs uses it too.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CylinderGeometry, Matrix4, Quaternion, SphereGeometry, Vector3,
} from 'three';
import type {MainModule, MjModel} from '@mujoco/mujoco';

/** A place in a list of positions and turns. MuJoCo writes the turn with w first. */
export function placeAt(positions: ArrayLike<number>, turns: ArrayLike<number>, i = 0) {
  const q = 4 * i;
  return new Matrix4().compose(new Vector3().fromArray(positions, 3 * i),
    new Quaternion(turns[q + 1], turns[q + 2], turns[q + 3], turns[q]), new Vector3(1, 1, 1));
}

/** Whether a part is there to be seen. MuJoCo hides the groups above 2 too: they hold simple shapes for the physics. */
export const isVisible = (model: MjModel, geom: number) =>
  model.geom_bodyid[geom] > 0 && model.geom_group[geom] <= 2 && colorOf(model, geom)[3] > 0;

/** Red, green, blue and opacity, as a screen shows them. */
export function colorOf(model: MjModel, geom: number): number[] {
  return chooseColor(model, model.geom_matid[geom], Array.from(model.geom_rgba.subarray(4 * geom, 4 * geom + 4)));
}

/** As in MuJoCo, a part's own color wins over its material, unless it is the default grey. */
export function chooseColor(model: MjModel, material: number, own: number[]): number[] {
  const set = own.some((value, k) => value !== (k < 3 ? 0.5 : 1));
  return material < 0 || set ? own : Array.from(model.mat_rgba.subarray(4 * material, 4 * material + 4));
}

/** The shape of one part, in the frame of the body it belongs to. */
export function shapeOf(mj: MainModule, model: MjModel, geom: number): BufferGeometry | null {
  const type = model.geom_type[geom], [a, b, c] = model.geom_size.subarray(3 * geom, 3 * geom + 3), {mjtGeom: T} = mj;
  const round = Math.max(a, b, c) > 0.02 ? 24 : 14;
  const shape =
    type === T.mjGEOM_SPHERE.value ? new SphereGeometry(a, round, round * 2 / 3)
    : type === T.mjGEOM_ELLIPSOID.value ? new SphereGeometry(1, round, round * 2 / 3).scale(a, b, c)
    : type === T.mjGEOM_BOX.value ? new BoxGeometry(2 * a, 2 * b, 2 * c)
    : type === T.mjGEOM_CYLINDER.value ? new CylinderGeometry(a, a, 2 * b, round).rotateX(Math.PI / 2)
    : type === T.mjGEOM_CAPSULE.value ? new CapsuleGeometry(a, 2 * b, 6, round).rotateX(Math.PI / 2)
    : type === T.mjGEOM_MESH.value ? meshOf(model, model.geom_dataid[geom]) : null;
  return shape && shape.applyMatrix4(placeAt(model.geom_pos, model.geom_quat, geom));
}

function meshOf(model: MjModel, mesh: number) {
  const first = 3 * model.mesh_faceadr[mesh], count = 3 * model.mesh_facenum[mesh], shape = new BufferGeometry();
  function read(name: string, values: Float32Array, start: number, corners: Int32Array, size: number) {
    const out = new Float32Array(count * size);
    for (let k = 0; k < count; k++) for (let c = 0; c < size; c++) out[size * k + c] = values[size * (start + corners[first + k]) + c];
    shape.setAttribute(name, new BufferAttribute(out, size));
  }
  read('position', model.mesh_vert, model.mesh_vertadr[mesh], model.mesh_face, 3);
  read('normal', model.mesh_normal, model.mesh_normaladr[mesh], model.mesh_facenormal, 3);
  if (model.mesh_texcoordadr[mesh] >= 0) read('uv', model.mesh_texcoord, model.mesh_texcoordadr[mesh], model.mesh_facetexcoord, 2);
  return shape;
}
