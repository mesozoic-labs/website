"""Makes the folder of a walking robot out of its simulation: its 3D file with one stride of its walk, and what was measured.

    python tools/robot.py WALK ROBOT.xml walkers/triceratops_robot --bare

WALK       where its bodies are while it walks: a folder with one .glb for each moment, equally far apart in time, or an .npz
           with "qpos" and "times" as the animals have it. The last full stride is found and taken.
ROBOT.xml  the MuJoCo model that walked. It says how the bodies hang together and what they weigh.
--look     a .glb that shows the robot, with a node for each body that has the body's name. Without it, the first moment of
           WALK shows it.
--bare     draws the bare robot, as on mesozoiclabs.com: metal, black motors and a dark plain skin instead of its paint.
           Without it, the robot keeps the colors, the roughness and the metal of its file.
--every    how far apart the .glb files of WALK are, in seconds.

A newer robot, walk or look needs nothing but this command. It writes model.glb and measured.json; a person writes about.json.
It stops if the walk doesn't belong to the model. Then "node tools/soles.mjs triceratops_robot" makes the soles for its prints,
and "npm test" checks everything.

Needs numpy, Pillow, mujoco 3, Blender 5.2 as a Python module (bpy), and gltfpack, which "npm ci" installs. GLTFPACK can name another one.
"""

import argparse
import io
import json
import math
import os
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

import bpy  # noqa: F401  It brings mathutils along.
import mujoco
import numpy as np
from mathutils.bvhtree import BVHTree
from PIL import Image

#: What the bare robot is made of: color, roughness and metal, as in the pictures of it on mesozoiclabs.com.
BARE = {
    "skin": ((0.021, 0.022, 0.024), 0.55, 0),
    "metal": ((0.47, 0.48, 0.49), 0.38, 1),
    "black": ((0.008, 0.008, 0.009), 0.36, 0),
    "mouth": ((0.050, 0.051, 0.053), 0.55, 0),
    "spike": ((0.50, 0.485, 0.45), 0.40, 0),
    "eye": ((0.90, 0.30, 0.02), 0.20, 0),
    "sole": ((0.022, 0.022, 0.022), 0.80, 0),
}
#: How many moments one stride gets, and how many triangles the 3D file may have.
MOMENTS, TRIANGLES = 48, 25_000
#: A foot stands while it is nearer to the ground than this, in metres.
DOWN = 0.001
#: Light is looked for in so many moments of the stride and in so many directions each.
POSES, DIRECTIONS = 3, 96
#: So small a part of all that one can see may be missing.
HIDDEN = 0.0002

#: glTF has y up, MuJoCo z.
UPRIGHT = np.array([[1.0, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1]])
NUMBERS = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDTHS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


# ---------- 3D files ----------
def pack(source, target, *options):
    tool = os.environ.get("GLTFPACK", Path(__file__).resolve().parents[1] / "node_modules/.bin/gltfpack")
    subprocess.run([tool, "-i", source, "-o", target, *options], check=True)


def turned(quaternion):
    matrix = np.empty(9)
    mujoco.mju_quat2Mat(matrix, np.asarray(quaternion, float))
    return matrix.reshape(3, 3)


class File:
    """A .glb file: where its nodes are, with z up, and the triangles on them."""

    def __init__(self, path):
        raw = Path(path).read_bytes()
        size = struct.unpack_from("<I", raw, 12)[0]
        self.about, self.data = json.loads(raw[20 : 20 + size]), raw[28 + size :]
        if any("meshopt" in name for name in self.about.get("extensionsUsed", [])):
            with tempfile.TemporaryDirectory() as folder:
                plain = Path(folder) / "plain.glb"
                pack(path, plain, "-noq", "-kn")
                self.__init__(plain)
            return
        self.places, self.above, self.named = {}, {}, {}
        for root in self.about["scenes"][0]["nodes"]:
            self.visit(root, None, UPRIGHT)

    def visit(self, index, above, place):
        node, own = self.about["nodes"][index], np.eye(4)
        if "matrix" in node:
            own = np.reshape(node["matrix"], (4, 4)).T
        else:
            x, y, z, w = node.get("rotation", (0, 0, 0, 1))
            own[:3, :3] = turned([w, x, y, z]) * node.get("scale", (1, 1, 1))
            own[:3, 3] = node.get("translation", (0, 0, 0))
        self.places[index], self.above[index] = place @ own, above
        self.named.setdefault(node.get("name"), index)
        for child in node.get("children", []):
            self.visit(child, index, place @ own)

    def numbers(self, index):
        entry = self.about["accessors"][index]
        view, kind, width = (
            self.about["bufferViews"][entry["bufferView"]],
            np.dtype(NUMBERS[entry["componentType"]]),
            WIDTHS[entry["type"]],
        )
        start, size = view.get("byteOffset", 0) + entry.get("byteOffset", 0), kind.itemsize * width
        step = view.get("byteStride", size)
        raw = np.frombuffer(self.data, np.uint8, step * (entry["count"] - 1) + size, start)
        rows = np.lib.stride_tricks.as_strided(raw, (entry["count"], size), (step, 1))
        values = np.ascontiguousarray(rows).view(kind).reshape(entry["count"], width).astype(float)
        return np.maximum(values / np.iinfo(kind).max, -1) if entry.get("normalized") else values

    def meshes(self):
        """Every mesh: its node, what stands at the three corners of each triangle, and its material."""
        for index in self.places:
            mesh = self.about["nodes"][index].get("mesh")
            for part in [] if mesh is None else self.about["meshes"][mesh]["primitives"]:
                values = {name: self.numbers(k) for name, k in part["attributes"].items()}
                order = (
                    self.numbers(part["indices"]).astype(int).ravel()
                    if "indices" in part
                    else np.arange(len(values["POSITION"]))
                )
                material = self.about["materials"][part["material"]] if "material" in part else {}
                yield (
                    index,
                    {name: value[order].reshape(-1, 3, value.shape[1]) for name, value in values.items()},
                    material.get("pbrMetallicRoughness", {}),
                )

    def color(self, corners, surface):
        """The color at every corner. A picture is read a little inside of the triangle, where it surely shows this part."""
        color = np.ones_like(corners["POSITION"]) * surface.get("baseColorFactor", (1, 1, 1))[:3]
        if "COLOR_0" in corners:
            color *= corners["COLOR_0"][..., :3]
        if "baseColorTexture" in surface:
            seen = surface["baseColorTexture"]
            change, texture = (
                seen.get("extensions", {}).get("KHR_texture_transform", {}),
                self.about["textures"][seen["index"]],
            )
            image = self.about["images"][
                texture["source"] if "source" in texture else texture["extensions"]["EXT_texture_webp"]["source"]
            ]
            view = self.about["bufferViews"][image["bufferView"]]
            start = view.get("byteOffset", 0)
            picture = (
                np.asarray(Image.open(io.BytesIO(self.data[start : start + view["byteLength"]])).convert("RGB")) / 255
            )
            picture = (
                picture * 32
            ).round() / 32  # Such small steps hardly show, and more triangles share their corners.
            picture = np.where(picture < 0.04045, picture / 12.92, ((picture + 0.055) / 1.055) ** 2.4)
            spot = corners["TEXCOORD_0"] * change.get("scale", (1, 1)) + change.get("offset", (0, 0))
            spot = (0.8 * spot + 0.2 * spot.mean(1, keepdims=True)) % 1
            color *= picture[
                (spot[..., 1] * picture.shape[0]).astype(int), (spot[..., 0] * picture.shape[1]).astype(int)
            ]
        return color


# ---------- the walk ----------
class Robot:
    """The model in any pose."""

    def __init__(self, path):
        self.model = mujoco.MjModel.from_xml_path(str(path))
        self.data = mujoco.MjData(self.model)
        #: The body that carries each one: itself if a joint moves it, else the one that it is fixed to.
        self.carrier = {}
        for b in range(1, self.model.nbody):
            self.carrier[b] = b if self.model.body_jntnum[b] else self.carrier[self.model.body_parentid[b]]
        self.moving = [b for b, carrier in self.carrier.items() if b == carrier]
        self.trunk = self.moving[0]

    def name(self, body):
        return self.model.body(body).name

    def number(self, name):
        """The body with this name, or 0."""
        return max(0, mujoco.mj_name2id(self.model, mujoco.mjtObj.mjOBJ_BODY, name or ""))

    def pose(self, qpos):
        """Gives how every body is turned and where it is."""
        self.data.qpos[:] = qpos
        mujoco.mj_kinematics(self.model, self.data)
        mujoco.mj_comPos(self.model, self.data)
        return self.data.xmat.reshape(-1, 3, 3).copy(), self.data.xpos.copy()

    def leg(self, foot):
        """The bodies from this one up to the trunk, which isn't among them."""
        while foot != self.trunk:
            yield foot
            foot = self.model.body_parentid[foot]

    def fit(self, places, qpos):
        """Finds the joint angles that put these bodies there, beginning with a guess. Says how far they stay away at most."""
        qpos, gaps = qpos.copy(), []
        for _ in range(30):
            turns, spots = self.pose(qpos)
            gaps, ways = [], []
            for b, (turn, spot) in places.items():
                moves, spins, off = np.zeros((3, self.model.nv)), np.zeros((3, self.model.nv)), turn @ turns[b].T
                mujoco.mj_jacBody(self.model, self.data, moves, spins, b)
                gaps += [
                    spot - spots[b],
                    0.05 * np.array([off[2, 1] - off[1, 2], off[0, 2] - off[2, 0], off[1, 0] - off[0, 1]]),
                ]
                ways += [moves, 0.1 * spins]
            step = np.linalg.lstsq(np.vstack(ways), np.concatenate(gaps), rcond=None)[0]
            mujoco.mj_integratePos(self.model, qpos, step, 1)
            if np.abs(step).max() < 1e-9:
                break
        return qpos, max(np.linalg.norm(gap) for gap in gaps[::2])


def read_walk(robot, walk, every):
    """The joint angles in every moment, and how many seconds lie between two."""
    if walk.suffix == ".npz":
        saved = np.load(walk)
        return saved["qpos"], float(np.diff(saved["times"]).mean())
    found, worst = [], 0
    for path in sorted(walk.glob("*.glb")):
        file, places = File(path), {}
        for b in robot.moving:
            place = file.places.get(file.named.get(robot.name(b)))
            if place is not None:
                places[b] = place[:3, :3], place[:3, 3]
        guess = found[-1] if found else np.concatenate([places[robot.trunk][1], robot.model.qpos0[3:]])
        qpos, gap = robot.fit(places, guess)
        found.append(qpos)
        worst = max(worst, gap)
    print(f"{len(found)} moments. The model can put its bodies where they are, up to {worst * 1000:.2f} mm")
    if worst > 0.001:
        sys.exit("This walk doesn't belong to this model.")
    return np.array(found), every


def one_stride(qpos, every):
    """The last full stride, turned so that it leads straight ahead, and closed: its end runs into its beginning."""
    apart = np.array([np.inf] + [np.abs(qpos[n:, 7:] - qpos[:-n, 7:]).mean() for n in range(1, len(qpos) - 1)])
    count = int(np.argmax(apart[1 : len(apart) // 2 + 2])) + 1
    count += int(np.argmax(apart[count:] < 1.3 * apart[count:].min()))
    while count + 1 < len(apart) and apart[count + 1] < apart[count]:
        count += 1
    more = len(qpos) - count
    print(
        f"A stride takes {count} moments or {count * every:.3f} s. After it, a joint is {np.degrees(apart[count]):.2f} degrees off in the mean"
    )
    way = (qpos[count:] - qpos[:more])[:, :2].mean(0)
    turn, qpos = -math.atan2(way[1], way[0]), qpos.copy()
    qpos[:, :2] = qpos[:, :2] @ np.array([[math.cos(turn), math.sin(turn)], [-math.sin(turn), math.cos(turn)]])
    for one in qpos:
        mujoco.mju_mulQuat(one[3:7], np.array([math.cos(turn / 2), 0, 0, math.sin(turn / 2)]), one[3:7].copy())
    # The way ahead, and what else has changed after a stride, is spread evenly over it. Then the last moments fade into those before the first.
    gain = (qpos[count:] - qpos[:more]).mean(0)
    qpos -= np.arange(len(qpos))[:, None] * gain / count
    stride, fade = qpos[more:].copy(), min(more, count // 6)
    for k in range(fade):
        share = (k + 1) / (fade + 1)
        stride[count - fade + k] = (1 - share) * stride[count - fade + k] + share * qpos[more - fade + k]
    stride[:, :2] -= stride[:, :2].mean(0)
    # A smooth curve through these moments gives those in between.
    stride = np.fft.irfft(np.fft.rfft(stride, axis=0), MOMENTS, axis=0) * MOMENTS / count
    stride[:, 3:7] /= np.linalg.norm(stride[:, 3:7], axis=1, keepdims=True)
    return stride, float(gain[0]), count * every


def stand(robot, stride, length, points):
    """Keeps every foot in one place for as long as it stands, with its lowest point on the ground at height 0. Gives the feet."""
    poses = [robot.pose(qpos) for qpos in stride]
    low = {
        b: np.array([(own @ turns[b][2]).min() + spots[b, 2] for turns, spots in poses]) for b, own in points.items()
    }
    floor = min(heights.min() for heights in low.values())
    feet = [b for b, heights in low.items() if heights.min() < floor + 0.003]
    floor = np.median([low[b].min() for b in feet])
    goals, most = [{} for _ in stride], 0
    for b in feet:
        # Its walk is looked at from the moment when it is highest, so that it stands somewhere in the middle.
        order = (np.arange(MOMENTS) + np.argmax(low[b])) % MOMENTS
        heights, turns, spots = (
            low[b][order],
            np.array([poses[k][0][b] for k in order]),
            np.array([poses[k][1][b] for k in order]),
        )
        sole = points[b][points[b][:, 2] < points[b][:, 2].min() + 0.002].mean(0)
        on_ground = (turns @ sole + spots)[:, :2] + np.outer(np.arange(MOMENTS) / MOMENTS * length, [1, 0])
        down = np.flatnonzero(heights < heights.min() + DOWN)
        lands, leaves = down[0], down[-1]
        shift, stands = np.zeros((MOMENTS, 3)), slice(lands, leaves + 1)
        shift[stands, :2] = on_ground[stands].mean(0) - on_ground[stands]
        shift[stands, 2] = -heights[stands]
        most = max(most, np.abs(shift[stands] + [0, 0, floor]).max())
        for step in [
            *range(lands),
            *range(leaves + 1, MOMENTS),
        ]:  # In the air it goes over from one correction to the other.
            share = ((step - leaves) % MOMENTS) / (MOMENTS - (leaves - lands))
            share = share * share * (3 - 2 * share)
            shift[step] = (1 - share) * shift[leaves] + share * shift[lands]
        for step, k in enumerate(order):
            goals[k][b] = turns[step], spots[step] + shift[step]
    worst = 0
    for k, (turns, spots) in enumerate(poses):
        stride[k], gap = robot.fit(
            {robot.trunk: (turns[robot.trunk], spots[robot.trunk] - [0, 0, floor]), **goals[k]}, stride[k]
        )
        worst = max(worst, gap)
    print(
        f"{len(feet)} feet. They move by up to {most * 1000:.1f} mm to stand still, and get there up to {worst * 1000:.2f} mm"
    )
    return feet


# ---------- the look ----------
def read_look(robot, file):
    """All triangles, each in the frame of the moving body that carries it: corners, what they face, body, color, and roughness, metal and whether a picture paints it."""
    parts = []
    for index, corners, surface in file.meshes():
        above = index
        while above is not None and not robot.number(file.about["nodes"][above].get("name")):
            above = file.above[above]
        if above is None:
            continue
        body = robot.carrier[robot.number(file.about["nodes"][above]["name"])]
        place = np.linalg.inv(file.places[file.named[robot.name(body)]]) @ file.places[index]
        spots = corners["POSITION"] @ place[:3, :3].T + place[:3, 3]
        flat = np.cross(spots[:, 1] - spots[:, 0], spots[:, 2] - spots[:, 0])
        facing = (
            corners["NORMAL"] @ np.linalg.inv(place[:3, :3]) if "NORMAL" in corners else np.repeat(flat[:, None], 3, 1)
        )
        kind = [surface.get("roughnessFactor", 1), surface.get("metallicFactor", 1), "baseColorTexture" in surface]
        whole = np.linalg.norm(flat, axis=1) > 1e-9
        values = (
            spots,
            facing,
            np.full(len(spots), body),
            file.color(corners, surface),
            np.tile(np.array(kind, float), (len(spots), 1)),
        )
        parts.append([value[whole] for value in values])
    spots, facing, body, color, kind = (np.concatenate(values) for values in zip(*parts))
    return spots, facing / (np.linalg.norm(facing, axis=2, keepdims=True) + 1e-12), body, color, kind


def bare(color, kind, leg, foot):
    """The materials of the bare robot. This rule reads the paint of the robot of December 2026: only here the tool knows a certain robot."""
    mean = color.mean(1)
    dark, warm, glossy, painted = mean.max(1) < 0.09, mean[:, 0] - mean[:, 2], kind[:, 0] < 0.4, kind[:, 2] > 0
    part = np.select(
        [painted, dark & foot, dark, glossy, leg, warm > 0.17, mean.max(1) > 0.6, warm > 0.09],
        ["skin", "sole", "black", "eye", "metal", "metal", "spike", "mouth"],
        "skin",
    )
    number = np.array([list(BARE).index(name) for name in part.tolist()])
    for k, name in enumerate(BARE):
        print(f"{(number == k).sum():9,} triangles of {name}")
        if not (number == k).any():
            sys.exit(f"This robot has no {name}? Then bare() must learn to read its paint.")
    return np.repeat(np.array([paint for paint, _, _ in BARE.values()])[number][:, None], 3, 1), np.array(
        [kind for _, *kind in BARE.values()]
    )[number]


class Sky:
    """Tells how much light reaches a spot on the robot while it walks, if light comes from everywhere."""

    def __init__(self, robot, stride, spots, body):
        self.poses = []
        for qpos in stride[:: MOMENTS // POSES]:
            turns, moves = robot.pose(qpos)
            corners = (spots @ turns[body].transpose(0, 2, 1) + moves[body][:, None]).reshape(-1, 3)
            triangles = np.arange(len(corners)).reshape(-1, 3)
            self.poses.append(
                (BVHTree.FromPolygons(corners.tolist(), triangles.tolist(), all_triangles=True), turns, moves)
            )
        # Spread evenly over a ball. All spots look in the same directions, so neighbors get nearly the same light.
        k = np.arange(POSES * DIRECTIONS) + 0.5
        up, turn = 1 - 2 * k / len(k), k * math.pi * (3 - math.sqrt(5))
        self.ways = np.column_stack([np.sqrt(1 - up**2) * np.cos(turn), np.sqrt(1 - up**2) * np.sin(turn), up])

    def reaches(self, spots, facing, body):
        """How much gets to each surface, from 0 to 1. `spots` holds one or more places on it, which look around in turn."""
        free, most = np.zeros(len(spots)), np.zeros(len(spots))
        for p, (tree, turns, moves) in enumerate(self.poses):
            up = (turns[body] @ facing[..., None])[..., 0]
            for k, way in enumerate(self.ways[p::POSES]):
                slope = up @ way
                ask = np.flatnonzero(slope > 0)
                start = (
                    (turns[body[ask]] @ spots[ask, k % spots.shape[1], :, None])[..., 0]
                    + moves[body[ask]]
                    + 2e-4 * up[ask]
                )
                free[ask] += slope[ask] * [tree.ray_cast(place, way)[0] is None for place in start.tolist()]
                most[ask] += slope[ask]
        return free / most


def seen_sides(sky, spots, facing, body):
    """The sides of triangles that somebody can see, each as a triangle of its own. Where both sides show, there are two."""
    flat = np.cross(spots[:, 1] - spots[:, 0], spots[:, 2] - spots[:, 0])
    area = np.linalg.norm(flat, axis=1, keepdims=True)
    flat /= area
    # What gets light shows. The least visible ones are left out as long as all of them together are less than HIDDEN of what shows.
    inside = np.random.default_rng(1).dirichlet((1, 1, 1), (len(spots), DIRECTIONS)) @ spots
    shows = np.array([sky.reaches(inside, way * flat, body) for way in (1, -1)]) * area[:, 0]
    least = np.sort(shows, axis=None)
    limit = least[np.searchsorted(np.cumsum(least), HIDDEN * least.sum())]
    sides = []
    for seen, way, order in zip(shows >= limit, (1, -1), ([0, 1, 2], [0, 2, 1])):
        inside_out = (facing[seen] * way * flat[seen, None]).sum((1, 2)) < 0  # Some triangles of the file are.
        sides.append(
            (
                np.flatnonzero(seen),
                spots[seen][:, order],
                facing[seen][:, order] * np.where(inside_out, -1, 1)[:, None, None],
            )
        )
    print(f"{len(sides[0][0]):,} of {len(spots):,} triangles can be seen, and {len(sides[1][0]):,} from behind")
    return [np.concatenate(values) for values in zip(*sides)]


# ---------- the finished files ----------
class Glb:
    """Collects what goes into a .glb file."""

    def __init__(self):
        self.about, self.data = (
            {"asset": {"version": "2.0", "generator": "tools/robot.py"}, "accessors": [], "bufferViews": []},
            b"",
        )

    def view(self, data):
        self.about["bufferViews"].append({"buffer": 0, "byteOffset": len(self.data), "byteLength": len(data)})
        self.data += data + bytes(-len(data) % 4)
        return len(self.about["bufferViews"]) - 1

    def add(self, values, kind=np.float32):
        values = np.asarray(values, kind)
        entry = {
            "bufferView": self.view(values.tobytes()),
            "count": len(values),
            "min": values.min(0).tolist(),
            "max": values.max(0).tolist(),
        }
        entry["componentType"] = next(number for number, one in NUMBERS.items() if one == kind)
        entry["type"] = next(name for name, width in WIDTHS.items() if width == values.shape[1])
        self.about["accessors"].append(entry)
        return len(self.about["accessors"]) - 1

    def save(self, path):
        text = json.dumps({**self.about, "buffers": [{"byteLength": len(self.data)}]}).encode()
        text += b" " * (-len(text) % 4)
        head = struct.pack("<4sIIII", b"glTF", 2, 28 + len(text) + len(self.data), len(text), 0x4E4F534A)
        path.write_bytes(head + text + struct.pack("<II", len(self.data), 0x004E4942) + self.data)


def add_skin(glb, robot, qpos, spots, facing, body, color, kind, light):
    """One mesh that hangs on the bodies as they are in this pose. A small picture tells about its surface: every column is
    one kind of roughness and metal, and from top to bottom more and more light gets there."""
    kinds, kind = np.unique(kind[:, :2], axis=0, return_inverse=True)
    body, kind, facing = np.repeat(body, 3), np.repeat(kind.ravel(), 3), facing.reshape(-1, 3, 1)
    turns, moves = robot.pose(qpos)
    corners = [
        (turns[body] @ spots.reshape(-1, 3, 1))[..., 0] + moves[body],
        (turns[body] @ facing)[..., 0],
        color.reshape(-1, 3),
    ]
    corners += [(kind + 0.5) / len(kinds), (light * 63 + 0.5) / 64, np.searchsorted(robot.moving, body)]
    corners, order = np.unique(np.column_stack(corners).round(5), axis=0, return_inverse=True)
    attributes = {
        "POSITION": glb.add(corners[:, :3]),
        "NORMAL": glb.add(corners[:, 3:6] / np.linalg.norm(corners[:, 3:6], axis=1, keepdims=True)),
        "COLOR_0": glb.add(corners[:, 6:9]),
        "TEXCOORD_0": glb.add(corners[:, 9:11]),
        "JOINTS_0": glb.add(np.pad(corners[:, 11:], ((0, 0), (0, 3))), np.uint8),
        "WEIGHTS_0": glb.add(np.tile([1, 0, 0, 0], (len(corners), 1))),
    }
    picture = np.empty((64, len(kinds), 3))
    picture[..., 0], picture[..., 1:] = np.linspace(0, 1, 64)[:, None], kinds
    stored = io.BytesIO()
    Image.fromarray((picture * 255).round().astype(np.uint8)).save(stored, "PNG")
    back = np.tile(np.eye(4), (len(robot.moving), 1, 1))
    for matrix, b in zip(back, robot.moving):
        matrix[:3, :3], matrix[:3, 3] = turns[b].T, -turns[b].T @ moves[b]
    glb.about.update(
        images=[{"bufferView": glb.view(stored.getvalue()), "mimeType": "image/png"}],
        samplers=[
            {"magFilter": 9729, "minFilter": 9729, "wrapS": 33071, "wrapT": 33071}
        ],  # No smaller copies: they would mix the kinds.
        textures=[{"source": 0, "sampler": 0}],
        materials=[
            {
                "name": "robot",
                "pbrMetallicRoughness": {"metallicRoughnessTexture": {"index": 0}},
                "occlusionTexture": {"index": 0},
            }
        ],
        meshes=[
            {
                "primitives": [
                    {"attributes": attributes, "indices": glb.add(order.reshape(-1, 1), np.uint32), "material": 0}
                ]
            }
        ],
        skins=[
            {
                "joints": [2 + j for j in range(len(robot.moving))],
                "inverseBindMatrices": glb.add(back.transpose(0, 2, 1).reshape(-1, 16)),
            }
        ],
    )


def add_walk(glb, robot, stride, seconds):
    """The bodies, hanging on each other as in the model, and how they move. The last moment is the first one again."""
    nodes = [
        {"name": "skin", "mesh": 0, "skin": 0},
        {"name": "model", "rotation": [-math.sqrt(0.5), 0, 0, math.sqrt(0.5)]},
    ]
    clip, times = (
        {"name": "walk", "samplers": [], "channels": []},
        glb.add(np.linspace(0, seconds, MOMENTS + 1)[:, None]),
    )
    poses = [robot.pose(stride[k % MOMENTS]) for k in range(MOMENTS + 1)]
    for j, b in enumerate(robot.moving):
        above = robot.carrier.get(robot.model.body_parentid[b])
        moves, spins = np.empty((MOMENTS + 1, 3)), np.empty((MOMENTS + 1, 4))
        for k, (turns, spots) in enumerate(poses):
            moves[k], turn = (
                (spots[b], turns[b])
                if above is None
                else (turns[above].T @ (spots[b] - spots[above]), turns[above].T @ turns[b])
            )
            mujoco.mju_mat2Quat(spins[k], turn.ravel())
            spins[k] *= -1 if k and spins[k] @ spins[k - 1] < 0 else 1
        spins = spins[:, [1, 2, 3, 0]]
        nodes[1 if above is None else 2 + robot.moving.index(above)].setdefault("children", []).append(2 + j)
        nodes.append({"name": robot.name(b), "translation": moves[0].tolist(), "rotation": spins[0].tolist()})
        for part, values in (("translation", moves), ("rotation", spins)):
            if np.ptp(values, axis=0).max() > 1e-6:
                clip["channels"].append({"sampler": len(clip["samplers"]), "target": {"node": 2 + j, "path": part}})
                clip["samplers"].append({"input": times, "output": glb.add(values)})
    glb.about.update(nodes=nodes, animations=[clip], scenes=[{"nodes": [0, 1]}], scene=0)


def write_model(path, glb, triangles):
    fewer = ["-si", f"{TRIANGLES / triangles:.4f}"] if triangles > TRIANGLES else []
    with tempfile.TemporaryDirectory() as folder:
        plain = Path(folder) / "plain.glb"
        glb.save(plain)
        pack(
            plain,
            path,
            "-cc",
            "-ce",
            "ext",
            "-kn",
            "-vp",
            "16",
            "-vn",
            "10",
            "-vc",
            "12",
            "-vt",
            "12",
            "-af",
            "0",
            "-ar",
            "16",
            *fewer,
        )
    raw = path.read_bytes()
    about = json.loads(raw[20 : 20 + struct.unpack_from("<I", raw, 12)[0]])
    count = sum(about["accessors"][part["indices"]]["count"] for part in about["meshes"][0]["primitives"]) // 3
    print(f"{path}: {count:,} triangles, {len(about['skins'][0]['joints'])} joints, {len(raw) / 1000:.0f} kB")


def write_measured(path, robot, stride, length, seconds, points):
    """How far it reaches while it walks, and what its moving bodies weigh together with all that is fixed to them."""
    reach = []
    for turns, moves in map(robot.pose, stride):
        for b, own in points.items():
            here = own @ turns[b].T + moves[b]
            reach.append([here.min(0), here.max(0)])
    low, high = np.min(reach, 0)[0], np.max(reach, 0)[1]
    turns, moves = robot.pose(robot.model.qpos0)
    entries = [
        {"back": low[0], "front": high[0], "height": high[2], "side": max(-low[1], high[1])},
        {"length": length, "seconds": seconds},
    ]
    for b in robot.moving:
        own = [part for part, carrier in robot.carrier.items() if carrier == b]
        mass = robot.model.body_mass[own]
        entries.append(
            {
                "name": robot.name(b),
                "mass": mass.sum(),
                "centre": (mass @ robot.data.xipos[own] / mass.sum() - moves[b]) @ turns[b],
            }
        )
    size, walk, *bodies = (
        json.dumps(
            {
                key: value if key == "name" else (np.round(value, 5 if key == "length" else 4) + 0.0).tolist()
                for key, value in entry.items()
            },
            separators=(",", ":"),
        )
        for entry in entries
    )
    path.write_text(f'{{\n "size": {size},\n "walk": {walk},\n "bodies": [\n  ' + ",\n  ".join(bodies) + "\n ]\n}\n")


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("walk", type=Path)
    ask.add_argument("model", type=Path)
    ask.add_argument("folder", type=Path)
    ask.add_argument("--look", type=Path)
    ask.add_argument("--bare", action="store_true")
    ask.add_argument("--every", type=float, default=0.0375)
    told = ask.parse_args()

    robot = Robot(told.model)
    stride, length, seconds = one_stride(*read_walk(robot, told.walk, told.every))
    spots, facing, body, color, kind = read_look(robot, File(told.look or min(told.walk.glob("*.glb"))))
    points = {b: np.unique(spots[body == b].reshape(-1, 3), axis=0) for b in np.unique(body)}
    feet = stand(robot, stride, length, points)
    if told.bare:
        color, kind = bare(
            color, kind, np.isin(body, [b for foot in feet for b in robot.leg(foot)]), np.isin(body, feet)
        )

    sky = Sky(robot, stride, spots, body)
    seen, spots, facing = seen_sides(sky, spots, facing, body)
    body, color, kind = body[seen], color[seen], kind[seen]
    # A corner that several triangles share is looked at only once.
    corners = np.column_stack([np.repeat(body, 3), spots.reshape(-1, 3).round(5), facing.reshape(-1, 3).round(2)])
    _, first, order = np.unique(corners, axis=0, return_index=True, return_inverse=True)
    light = sky.reaches(spots.reshape(-1, 1, 3)[first], facing.reshape(-1, 3)[first], np.repeat(body, 3)[first])[
        order.ravel()
    ]

    told.folder.mkdir(parents=True, exist_ok=True)
    glb = Glb()
    add_skin(glb, robot, stride[0], spots, facing, body, color, kind, light)
    add_walk(glb, robot, stride, seconds)
    write_model(told.folder / "model.glb", glb, len(body))
    write_measured(told.folder / "measured.json", robot, stride, length, seconds, points)
    print(f"It walks {length:.4f} m in {seconds:.3f} s, that is {length / seconds:.3f} m/s")


if __name__ == "__main__":
    main()
