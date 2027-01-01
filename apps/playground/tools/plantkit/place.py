"""How plants get into a place: where they stand, the shade that they throw on the land, and the files.

The land is a picture of heights, rows along z and columns along x. It repeats after SIZE metres in both directions. Everything is in metres.
"""

import json
import time
import zlib
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

from .forms import WIDE, WOOD, Sheet
from .paint import unit

SIZE = 160.0  # As in src/ground.ts.
UNIT = 1 / 1600  # The finest step of a length in the file, in metres.


def toward_sun(light):
    """The way to the sun, z up, from the "light" in place.json."""
    up, around = np.deg2rad(light["height"]), np.deg2rad(light["side"])
    return np.array([np.cos(up) * np.cos(around), np.cos(up) * np.sin(around), np.sin(up)])


# ---------- where they stand ----------
def sample(field, x, z):
    """A picture of the land at some places. It repeats."""
    n = len(field)
    at = np.stack([(np.asarray(z) / SIZE + 0.5) * n - 0.5, (np.asarray(x) / SIZE + 0.5) * n - 0.5])
    return ndimage.map_coordinates(field, at, order=1, mode="grid-wrap")


class Stand:
    """Where everything stands. Nothing stands in the water, on the lane or in something else."""

    def __init__(self, land, water, seed=8):
        self.land, self.water, self.rng, self.rows = land, water, np.random.default_rng(seed), []
        self.feet = np.zeros((0, 3))  # x, z and how much room the foot of a thing takes.

    def put(self, sorts, spots, foot):
        """Plants at chosen places: x, z and size of each. Where water stands, there is none."""
        spots = np.array(spots)
        high = sample(self.land, spots[:, 0], spots[:, 1])
        dry = high > self.water + 0.01
        (x, z, big), high = spots[dry].T, high[dry]
        for k in range(len(x)):
            self.rows.append(
                (
                    sorts[self.rng.integers(len(sorts))],
                    x[k],
                    high[k] - 0.02 * big[k],
                    z[k],
                    self.rng.random(),
                    big[k],
                    self.rng.random(),
                )
            )
        self.feet = np.vstack([self.feet, np.column_stack([x, z, foot * big])])

    def strew(self, tries, sorts, chance, size, apart, foot, sink=0.0, dry=0.010, lane=3.25, half=0.4):
        """Tries so many places. chance(x, z) says how likely a plant is there, size(x, z, r) how large it gets.

        Two of a kind stand apart from each other, from other things by their feet, all in metres for a plant of size 1.
        """
        rng = self.rng
        x, z = rng.uniform(-SIZE / 2, SIZE / 2, (2, tries))
        big, high = size(x, z, rng.random(tries)), sample(self.land, x, z)
        good = np.flatnonzero(
            (rng.random(tries) < chance(x, z)) & (high > self.water + dry) & (np.abs(z) - half * big > lane)
        )
        own, count = np.zeros((len(good), 3)), 0
        for k in good:
            free = True
            for others, mine in ((own[:count], 0.5 * apart * big[k]), (self.feet, foot * big[k])):
                dx, dz = (np.abs(d - SIZE * np.round(d / SIZE)) for d in (others[:, 0] - x[k], others[:, 1] - z[k]))
                free = free and not (np.hypot(dx, dz) < mine + others[:, 2]).any()
            if free:
                own[count], count = (x[k], z[k], 0.5 * apart * big[k]), count + 1
                self.rows.append(
                    (
                        sorts[rng.integers(len(sorts))],
                        x[k],
                        high[k] - sink * big[k],
                        z[k],
                        rng.uniform(0, 1),
                        big[k],
                        rng.random(),
                    )
                )
        own = own[:count]
        self.feet = np.vstack([self.feet, own * (1, 1, 2 * foot / apart)])
        return own


# ---------- the shade on the land ----------
def specks(sheet, plant, gap, sun_from):
    """A plant as many small spots: where they are, and their area seen from the sun and from above.

    The areas are those of the shadows on level ground.
    """
    kind, corners, _, spots, near, *_ = plant.done()
    kind, corners, spots = (k[near <= 0] for k in (kind, corners, spots))  # The finest pieces only.
    at, sun, sky = [], [], []
    cover = ndimage.gaussian_filter(sheet.cover, 1.0)
    wide = np.linalg.norm(corners[:, 1] - corners[:, 0], axis=1).clip(
        np.linalg.norm(corners[:, 3] - corners[:, 2], axis=1)
    )
    high = np.linalg.norm(corners[:, 2] - corners[:, 0], axis=1).clip(
        np.linalg.norm(corners[:, 3] - corners[:, 1], axis=1)
    )
    count = np.stack([np.ceil(wide / gap), np.ceil(high / gap)], 1).clip(1, 60).astype(int)
    for a, b in np.unique(count, axis=0):
        some = (count == (a, b)).all(1)
        s, t = (k.ravel()[None, :, None] for k in np.meshgrid((np.arange(a) + 0.5) / a, (np.arange(b) + 0.5) / b))

        def mixed(c):
            return (1 - t) * ((1 - s) * c[:, None, 0] + s * c[:, None, 1]) + t * (
                (1 - s) * c[:, None, 2] + s * c[:, None, 3]
            )

        c = corners[some]
        area = (
            0.5
            * (np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]) + np.cross(c[:, 2] - c[:, 3], c[:, 1] - c[:, 3]))
            / (a * b)
        )
        uv = mixed(spots[some]) * (WIDE, sheet.high)
        hidden = cover[uv[..., 1].astype(int).clip(0, sheet.high - 1), uv[..., 0].astype(int) % WIDE]
        # A stem has a front and a back, and nothing shines through it.
        hidden = np.where(kind[some, None] == WOOD, 4.0, hidden)
        at.append(mixed(c).reshape(-1, 3))
        sun.append((hidden * np.abs(area @ sun_from)[:, None] / sun_from[2]).ravel())
        sky.append((hidden * np.abs(area[:, 2])[:, None]).ravel())
    return np.concatenate(at), np.concatenate(sun), np.concatenate(sky)


def shade(sheet, plants, rows, sun_from, trees, points=1024, lifted=False, least=0.0):
    """What the plants keep from the land. Red: the sun behind trees. Green: the sun behind low plants. Blue: the sky. White is open.

    It is stored where the light would reach level ground, so the program finds the shade of a high place along its ray. trees are the sorts
    that count as such. lifted says that the plants themselves stand on high ground: then their height counts as well. On land that is almost
    level, it makes no difference. least is the share of the sky that reaches even the darkest place: bright sand throws light under everything,
    and wet mud does not.
    """
    cell, soft = SIZE / points, {}

    def drop(layer, x, z, much):
        i, k = (np.floor((a / SIZE + 0.5) * points).astype(int) % points for a in (x, z))
        soft[layer] = soft.get(layer, 0) + np.bincount(k * points + i, much, points**2)

    for number, (sort, plant) in enumerate(plants):
        here = [row for row in rows if row[0] == number]
        tree = sort in trees
        at, sun, sky = specks(sheet, plant, 0.16 if tree else 0.05, sun_from)
        if lifted:
            at, sun, sky = (part[at[:, 2] > 0] for part in (at, sun, sky))  # Roots and buried wood throw no shade.
        for _, x, y, z, turn, size, _ in here:
            a = 2 * np.pi * np.floor(turn * 256) / 256
            px, pz = at[:, 0] * (-1 if int(np.floor(turn * 256)) & 1 else 1), -at[:, 1]
            # The same turn as in src/plants.ts.
            px, pz, py = np.cos(a) * px + np.sin(a) * pz, np.cos(a) * pz - np.sin(a) * px, at[:, 2] * size
            px, pz = x + size * px, z + size * pz
            fx, fz = px - py * sun_from[0] / sun_from[2], pz + py * sun_from[1] / sun_from[2]
            if lifted:
                along, aside = -y * sun_from[0] / sun_from[2], y * sun_from[1] / sun_from[2]
                px, pz, fx, fz = px + along, pz + aside, fx + along, fz + aside
            level = np.digitize(py, (0.25, 0.9, 2.5, 5, 9)) if tree or size > 0.3 else np.zeros(len(py), int)
            for k in np.unique(level):
                some = level == k
                drop(("r" if tree else "g", k), fx[some], fz[some], sun[some] * size**2)
                drop(("sky tree" if tree else "sky", k), px[some], pz[some], sky[some] * size**2)

    def blurred(name, widths):
        total = 0
        for k, metres in enumerate(widths):
            if (name, k) in soft:
                total = (
                    total
                    + ndimage.gaussian_filter(soft[name, k].reshape(points, points), metres / cell, mode="wrap")
                    / cell**2
                )
        return total

    red = np.exp(-0.50 * blurred("r", (0.05, 0.05, 0.08, 0.13, 0.20, 0.30)))
    green = np.exp(-1.6 * blurred("g", (0.05, 0.06, 0.09, 0.12, 0.2, 0.3)))
    blue = np.exp(-0.75 * blurred("sky", (0.10, 0.22, 0.45, 0.8, 1, 1)) - 0.9 * blurred("sky tree", (0.35, 0.5)))
    blue *= np.exp(-0.09 * blurred("sky tree", (2.0, 2.0, 2.0, 2.0, 2.5, 3.0)))
    return np.stack([red, green, least + (1 - least) * blue], -1)


# ---------- the file ----------
def packed(plants, rows):
    """Everything in one file: a text of names and numbers, then all corners, then all places. See src/plants.ts."""
    kind, corners, normals, spots, near, far, sway, shade = (
        np.concatenate(k) for k in zip(*(plant.done() for _, plant in plants))
    )
    up = lambda v: np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)  # noqa: E731  z up becomes y up.
    p = np.clip(np.round(up(corners) / UNIT), -32767, 32767).astype("<i2")
    n = unit(up(normals))
    n = n / np.abs(n).sum(-1, keepdims=True)  # A direction as a place on an unfolded octahedron.
    fold = (1 - np.abs(n[..., [2, 0]])) * np.where(n[..., [0, 2]] >= 0, 1, -1)
    n = np.where(n[..., 1:2] < 0, fold, n[..., [0, 2]])
    n = np.round((n * 0.5 + 0.5) * 255).astype(np.uint8)
    uv = np.round(np.clip(spots / 2, 0, 1) * 65535).astype("<u2")
    looks = np.stack([
        np.round(np.clip(shade, 0, 1) * 63).astype(np.uint8) * 4 + kind[:, None].astype(np.uint8),
        np.round(np.clip(sway / 0.12, 0, 1) * 255).astype(np.uint8),
        np.broadcast_to(np.round(near * 2)[:, None], shade.shape).astype(np.uint8), np.broadcast_to(np.round(far * 2)[:, None], shade.shape).astype(np.uint8),
    ], -1)  # fmt: skip
    dots = np.concatenate(
        [p.view(np.uint8).reshape(*shade.shape, 6), n, uv.view(np.uint8).reshape(*shade.shape, 4), looks], -1
    )
    dots = dots.reshape(-1, 16)
    number, x, y, z, turn, size, tone = (np.array(k) for k in zip(*rows))
    order = np.argsort(number, kind="stable")
    places = np.stack([np.round(x / SIZE * 65535), np.round(y / UNIT), np.round(z / SIZE * 65535)], 1)[order].astype(
        "<i2"
    )
    more = np.stack([np.floor(turn * 256), np.round(size * 100), number, np.floor(tone * 256)], 1)[order].astype(
        np.uint8
    )
    about = {
        "kinds": [{"name": plant.name, "pieces": sum(len(part[0]) for part in plant.parts)} for _, plant in plants],
        "plants": len(rows),
    }
    text = json.dumps(about, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    # The same byte of all corners lies together: that packs much better.
    body = [
        np.diff(dots.astype(np.int16), axis=0, prepend=0).astype(np.uint8).T.tobytes(),
        places.tobytes(),
        more.tobytes(),
    ]
    return zlib.compress(len(text).to_bytes(4, "little") + text + b"".join(body), 9), dots, about


def write(folder, pictures, kinds, land, standing, trees, cache=None, lifted=False, least=0.0):
    """Writes plants.bin, leaves.webp and shade.webp into the folder of a place, whose place.json says where the sun stands.

    pictures() paints all pictures, kinds(sheet) makes every plant with the sort it belongs to, and standing(land, kinds) says where they stand.
    cache is a file that keeps the pictures for the next time.
    """
    start, light = time.time(), json.loads((folder / "place.json").read_text())["light"]
    if cache and Path(cache).exists():
        store = np.load(cache)
        made = {k[2:]: (store[k], store["a " + k[2:]]) for k in store.files if k.startswith("c ")}
    else:
        made = pictures()
        if cache:
            np.savez(cache, **{"c " + k: v[0] for k, v in made.items()}, **{"a " + k: v[1] for k, v in made.items()})
    sheet = Sheet(made)
    print(f"{time.time() - start:5.1f} s: pictures, {WIDE} x {sheet.high}")
    plants = kinds(sheet)
    rows = standing(land, plants)
    data, dots, _ = packed(plants, rows)
    print(f"{time.time() - start:5.1f} s: {len(dots) // 4} pieces, {len(rows)} plants")
    count = np.bincount([row[0] for row in rows], minlength=len(plants))
    for (sort, plant), n in zip(plants, count):
        far = np.concatenate([part[5] for part in plant.parts])
        near = np.concatenate([part[4] for part in plant.parts])
        seen = [int(((near - 1 < d) & (far > d)).sum()) for d in (4, 12, 20, 30, 45, 60, 80)]
        print(f"  {sort:8} {n:5} times, pieces seen from 4, 12, 20, 30, 45, 60, 80 m: {seen}")
    (folder / "plants.bin").write_bytes(data)
    sheet.save(folder / "leaves.webp")
    dark = shade(sheet, plants, rows, toward_sun(light), trees, lifted=lifted, least=least)
    Image.fromarray((np.clip(dark, 0, 1) * 255 + 0.5).astype(np.uint8)).save(
        folder / "shade.webp", quality=72, method=6
    )
    print(f"{time.time() - start:5.1f} s: shade, open on average {dark.mean((0, 1)).round(2)}")
    for name in ("plants.bin", "leaves.webp", "shade.webp"):
        print(f"{name}: {(folder / name).stat().st_size / 1000:.0f} kB")
    print(f"{time.time() - start:5.1f} s")
