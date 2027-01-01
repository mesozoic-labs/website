"""The mud of the floodplain and what has fallen on it: a tile of 4 m that repeats without a seam.

    python tools/floodplain/mud.py         writes places/floodplain/soil.webp, strewn.webp and order.webp

soil.webp    how high the bare mud is, from black to white over RELIEF metres
strewn.webp  how fallen leaves and twigs change its color, light and shadow included. The gray of BARE changes nothing.
order.webp   which of them come first: where leaves lie on 30 % of the places, those darker than 30 % are shown
"""

import json

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree

from land import FOLDER, noise, step

POINTS, WIDE = 2048, 4.0
#: From the lowest to the highest spot of the mud, in metres.
RELIEF = 0.030
#: The brightness in strewn.webp that leaves the mud as it is, and the mean color of the mud itself.
BARE, MUD = 1 / 3, np.array([0.124, 0.092, 0.060])
#: How many leaves and twigs lie on the tile where they lie as thick as they can.
LEAVES, TWIGS = 1500, 16
#: Four browns of fallen leaves, each from its dark to its light spots.
BROWNS = np.array([
    ((0.045, 0.030, 0.018), (0.21, 0.140, 0.078)), ((0.022, 0.016, 0.011), (0.085, 0.056, 0.034)),
    ((0.045, 0.028, 0.017), (0.150, 0.082, 0.045)), ((0.070, 0.052, 0.030), (0.25, 0.185, 0.105)),
])  # fmt: skip
#: How much of the light on level ground comes from the sky and not from the sun.
SKY = 0.45


def hills(long, seed, slope=1.6):
    return noise(long, seed, POINTS, WIDE, slope)


def window(x, z, reach):
    """The points around a place on the tile: where they are in the arrays, and how far from the place, in metres."""
    r = int(np.ceil(reach / WIDE * POINTS)) + 2
    i, j = int(x / WIDE * POINTS), int(z / WIDE * POINTS)
    near = np.arange(-r, r + 1)
    dx, dz = np.meshgrid((i + near + 0.5) * WIDE / POINTS - x, (j + near + 0.5) * WIDE / POINTS - z)
    return np.ix_((j + near) % POINTS, (i + near) % POINTS), dx, dz


def cracks(rng):
    """How far open the mud is torn, from 0 to 1. It tears where it has begun to dry, in patches."""
    at = (np.arange(POINTS) + 0.5) / POINTS * WIDE
    x, z = np.meshgrid(at, at)
    x, z = (x + 0.024 * hills(0.22, 21, 2.2)) % WIDE, (z + 0.024 * hills(0.22, 22, 2.2)) % WIDE
    count = int((WIDE / 0.17) ** 2)
    middles = rng.uniform(0, WIDE, (count, 2))
    tree = cKDTree(middles, boxsize=WIDE)
    far, which = tree.query(np.column_stack([x.ravel(), z.ravel()]), k=2, workers=2)
    gap = middles[which[:, 1]] - middles[which[:, 0]]
    gap = np.linalg.norm((gap + WIDE / 2) % WIDE - WIDE / 2, axis=1)
    edge = ((far[:, 1] ** 2 - far[:, 0] ** 2) / (2 * gap)).reshape(POINTS, POINTS)
    dry = step(hills(1.2, 23, 2.0), 0.4, 2.0)
    return (1 - edge / (0.0012 + 0.0055 * dry)).clip(0) * np.sqrt(dry), edge, dry


def lump(rng, r, high):
    """A rounded crumb or, with a negative height, a dent: about r wide, never quite round."""
    a, b = rng.uniform(0, 2 * np.pi, 2)

    def make(dx, dz):
        way = np.arctan2(dz, dx)
        away = np.hypot(dx, dz) / (r * (1 + 0.20 * np.cos(2 * way + a) + 0.10 * np.cos(3 * way + b)))
        return high * (1 - away.clip(0, 1) ** 2) ** (0.6 if high > 0 else 2)

    return make


def bare(rng):
    """The height of the bare mud: soft waves, dents, crumbs, cracks, marks of rain drops and grain, in metres."""
    high = (
        0.0036 * hills(1.5, 31, 2.2)
        + 0.0023 * hills(0.30, 32, 2.6)
        + 0.0006 * hills(0.09, 34, 2.4)
        + 0.0002 * hills(0.04, 33, 1.8)
    )
    for x, z, r in zip(*rng.uniform(0, WIDE, (2, 150)), rng.uniform(0.015, 0.06, 150)):
        g, dx, dz = window(x, z, 1.3 * r)
        high[g] += lump(rng, r, -0.10 * r)(dx, dz)
    crumbs, where = np.zeros_like(high), step(hills(0.5, 36, 1.6), 0.7, 2.4)
    for x, z, r, u in zip(
        *rng.uniform(0, WIDE, (2, 16000)), 0.0025 + 0.012 * rng.random(16000) ** 4, rng.random(16000)
    ):
        if u < where[int(z / WIDE * POINTS), int(x / WIDE * POINTS)]:
            g, dx, dz = window(x, z, 1.3 * r)
            crumbs[g] = np.maximum(crumbs[g], lump(rng, r, rng.uniform(0.35, 0.65) * r)(dx, dz))
    torn, edge, dry = cracks(rng)
    high += crumbs + 0.0010 * dry * step(edge, 0, 0.03) - 0.0058 * torn
    for x, z, r in zip(*rng.uniform(0, WIDE, (2, 5000)), rng.uniform(0.0028, 0.0055, 5000)):  # Marks of rain drops.
        g, dx, dz = window(x, z, 2 * r)
        away = np.hypot(dx, dz) / r
        high[g] += 0.14 * r * (0.45 * np.exp(-(((away - 1.1) / 0.3) ** 2)) - np.exp(-((away / 0.75) ** 4)))
    return high + 0.00013 * hills(0.016, 37, 0.8)


def to_sun():
    """The way to the sun: x, up and z, as light.ts works it out."""
    light = json.loads((FOLDER / "place.json").read_text())["light"]
    up, side = np.deg2rad(light["height"]), np.deg2rad(90 + light["side"])
    return np.array([np.cos(up) * np.sin(side), np.sin(up), np.cos(up) * np.cos(side)])


class Fallen:
    """The picture of everything that has fallen onto the tile. What is put later lies on top."""

    def __init__(self):
        self.color = np.full((POINTS, POINTS, 3), BARE)
        self.order = np.ones((POINTS, POINTS))
        self.covered = np.zeros((POINTS, POINTS), bool)
        self.sun = to_sun()

    def put(self, x, z, reach, order, make):
        """make(dx, dz) gives for points near the place: how much of them is covered, how high it lies, and its color."""
        g, dx, dz = window(x, z, reach)
        cover, high, color = make(dx, dz)
        shade = np.zeros_like(cover)
        for share in (0.35, 0.7, 1.0):  # The shadow of its edges, which lie at different heights.
            fall = share * high[cover > 0.5].max(initial=0.002) * -self.sun[[0, 2]] / self.sun[1]
            shade = np.maximum(shade, make(dx - fall[0], dz - fall[1])[0])
        shade = np.maximum(gaussian_filter(shade, 0.8), 0.5 * gaussian_filter(cover, 1.6))
        gap = WIDE / POINTS
        slope_z, slope_x = np.gradient(high, gap)
        steep = np.sqrt(1 + slope_x**2 + slope_z**2)
        sunny = (self.sun[1] - slope_x * self.sun[0] - slope_z * self.sun[2]).clip(0) / steep / self.sun[1]
        light = (SKY + (1 - SKY) * sunny)[..., None]
        # Each spot belongs to one of them and comes and goes with it. What lies below may be hidden there, so none of that may show in it.
        mine = np.maximum(cover, shade) > np.where(self.covered[g], 0.3, 0.06)
        under = np.where(mine[..., None], BARE, self.color[g]) * (1 - 0.72 * shade)[..., None]
        self.color[g] = under + (BARE * color / MUD * light - under) * cover[..., None]
        self.order[g] = np.where(mine, order, self.order[g])
        self.covered[g] |= mine


def leaf(rng, blotches):
    """One fallen leaf: what Fallen.put() draws. It is an oval with a tip and a stalk, folded and curled as it dried."""
    long = rng.uniform(0.032, 0.090)
    wide, turn = long * rng.uniform(0.34, 0.58), rng.uniform(0, 2 * np.pi)
    full, bend = rng.uniform(0.62, 0.95), rng.uniform(-0.16, 0.16)
    fold, curl, twist = rng.normal(0.10, 0.20), rng.normal(0.05, 0.12), rng.normal(0, 0.18)
    kind, tone = BROWNS[rng.choice(4, p=(0.34, 0.26, 0.20, 0.20))], rng.uniform(0.25, 0.95)
    torn, stalk = rng.uniform(0.72, 1.6), rng.uniform(0.1, 0.4)
    base, slide = rng.uniform(0.002, 0.008), rng.integers(0, POINTS, 2)

    def make(dx, dz):
        u, v = (dx * np.cos(turn) + dz * np.sin(turn)) / long + 0.5, (dz * np.cos(turn) - dx * np.sin(turn)) / long
        v = v - bend * (4 * (u - 0.5) ** 2 - 0.6)
        rough = blotches[: u.shape[0], : u.shape[1]]
        t = u.clip(0, 1)
        half = 0.5 * wide / long * np.sin(np.pi * t**full) ** 0.85 * (1 + 0.05 * rough) * (t < torn + 0.05 * rough)
        gap = WIDE / POINTS / long
        cover = np.clip((half - np.abs(v)) / gap + 0.5, 0, 1) * (u > 0) * (u < 1)
        along = np.clip((0.0009 / long - np.abs(v)) / gap + 0.5, 0, 1) * (u > -stalk) * (u < 0.1)
        across = np.abs(v) / (0.5 * wide / long)
        high = base + long * (
            fold * 0.5 * (across**1.4) * wide / long + curl * (u - 0.45) ** 2 * 2 + twist * v * (u - 0.4)
        )
        high = np.maximum(high, 0.0012) + 0.0003 * rough
        rib = np.exp(-((v / (0.7 * gap + 0.008)) ** 2))
        veins = 0.07 * np.cos(2 * np.pi * (u * 8 - across * 2.4)) * (1 - rib)
        spots = np.clip(tone + 0.13 * rough + veins + 0.22 * rib - 0.30 * across**4, 0, 1)
        color = kind[0] + (kind[1] - kind[0]) * spots[..., None]
        return np.maximum(cover, 0.8 * along), high, color

    blotches = np.roll(blotches, slide, (0, 1))[:220, :220]
    return long * (1 + stalk), make


def twig(rng):
    """A thin dead twig: a crooked line, often with a side branch."""
    long, thick, turn = rng.uniform(0.07, 0.34), rng.uniform(0.0022, 0.0055), rng.uniform(0, 2 * np.pi)
    parts = []

    def grow(at, way, long, thick):
        for _ in range(4):
            way += rng.normal(0, 0.22)
            to = at + 0.25 * long * np.array([np.cos(way), np.sin(way)])
            parts.append((at, to, thick))
            if len(parts) in (2, 3) and rng.random() < 0.55:
                grow(to, way + rng.choice((-1, 1)) * rng.uniform(0.5, 0.9), 0.45 * long, 0.6 * thick)
            at, thick = to, 0.85 * thick

    grow(-0.5 * long * np.array([np.cos(turn), np.sin(turn)]), turn, long, thick)
    tone = rng.uniform(0.5, 1.2)

    def make(dx, dz):
        gap, away, round_ = WIDE / POINTS, np.full(dx.shape, 1.0), np.zeros(dx.shape)
        for a, b, thick in parts:
            way = b - a
            t = (((dx - a[0]) * way[0] + (dz - a[1]) * way[1]) / (way @ way)).clip(0, 1)
            off = np.hypot(dx - a[0] - t * way[0], dz - a[1] - t * way[1])
            nearer = off - thick / 2 < away
            away = np.where(nearer, off - thick / 2, away)
            round_ = np.where(nearer, np.sqrt((thick**2 / 4 - off**2).clip(0)) + 0.6 * thick, round_)
        return (
            np.clip(0.5 - away / gap, 0, 1),
            round_ + 0.001,
            tone * np.broadcast_to((0.105, 0.078, 0.055), (*dx.shape, 3)),
        )

    return 0.62 * long, make


def fallen(rng):
    """All leaves and twigs. Those that come first are put last: where fewer lie, no hidden one covers a shown one."""
    out, blotches = Fallen(), hills(0.03, 41, 2.0)
    middles = hills(0.55, 42, 1.4)  # They lie in loose heaps.
    count = LEAVES + TWIGS
    kinds = np.r_[
        np.zeros(count // 2, int), rng.permutation(np.r_[np.zeros(LEAVES - count // 2, int), np.ones(TWIGS, int)])
    ]
    for k in range(count):
        for _ in range(4):
            x, z = rng.uniform(0, WIDE, 2)
            if middles[int(z / WIDE * POINTS), int(x / WIDE * POINTS)] > rng.normal(-0.3, 0.8):
                break
        reach, make = twig(rng) if kinds[k] else leaf(rng, blotches)
        out.put(x, z, reach, 1 - (k + 0.5) / count, make)
    # Every other spot belongs to the nearest leaf, so that there is no seam where one of them is hidden.
    edge = 128
    covered = np.pad(out.covered, edge, "wrap")
    _, (j, i) = distance_transform_edt(~covered, return_indices=True)
    inner = np.s_[edge:-edge, edge:-edge]
    return out.color, np.pad(out.order, edge, "wrap")[j, i][inner]


if __name__ == "__main__":

    def save(name, picture, **how):
        Image.fromarray(np.round(np.clip(picture, 0, 1) * 255).astype(np.uint8)).convert("RGB").save(
            FOLDER / name, method=6, **how
        )
        print(name, (FOLDER / name).stat().st_size)

    high = bare(np.random.default_rng(4))
    low, top = np.percentile(high, (0.02, 99.98))
    print(f"the mud reaches from {low:.4f} to {top:.4f} m")
    save("soil.webp", (high - high.mean()) / RELIEF + 0.5, quality=90)
    color, order = fallen(np.random.default_rng(5))
    save(
        "strewn.webp",
        np.where(color <= 0.0031308, color * 12.92, 1.055 * color.clip(0) ** (1 / 2.4) - 0.055),
        quality=80,
    )
    save("order.webp", np.floor(order * 64) / 64, lossless=True)
