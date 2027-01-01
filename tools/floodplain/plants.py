"""The plants and the dead wood of the floodplain: their forms, their pictures and where they stand.

    python tools/floodplain/plants.py [PICTURES.npz]        writes places/floodplain/plants.bin, leaves.webp and shade.webp

Run it again after every change of the land. It takes a minute or two, and less if it may keep the painted leaves in a
file for the next time. Delete that file after a change of leaves.py.

The forms follow the scene that the front page's picture comes from (mesozoic-skins: tools/sculptkit/plants.py and
triceratops_horridus/sculpt/stage.py). Broad-leaved plants, dawn redwoods and ferns are known from there; no source that
was opened names grass, so there is none.

A plant is a list of pieces with four corners: a side of a stem, a part of a frond, a folded leaf, a card with a picture
of a leafy twig. Each piece knows from which distance to which it is to be seen: near ones are small and many, far ones
large and few. They grow and shrink one after another, so nobody sees the change. Here z is up; the file has y up.
"""

import json
import zlib
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

import leaves
from land import FOLDER, SIZE, WATER, heights, noise, step

WIDE = 2048  # The sheet with all pictures, in dots.
WOOD, CARD, LEAF = 0, 1, 2  # What a piece is: a card is lit like the round crown it belongs to, a leaf like a leaf.
LIGHT = json.loads((FOLDER / "place.json").read_text())["light"]
UP, ROUND = np.deg2rad(LIGHT["height"]), np.deg2rad(LIGHT["side"])
SUN_FROM = np.array([np.cos(UP) * np.cos(ROUND), np.cos(UP) * np.sin(ROUND), np.sin(UP)])  # Toward the sun, z up.
FAR = 127.0  # Pieces that never go away. The mist hides everything before that.
UNIT = 1 / 1600  # The finest step of a length in the file, in metres.


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


# ---------- the sheet with all pictures ----------
class Sheet:
    """All pictures on one sheet, and where each one lies."""

    def __init__(self, made):
        gap, x, y, row, self.at = 4, 0, 0, 0, {}
        for name, (_, cover) in sorted(
            made.items(), key=lambda item: (-item[1][1].shape[1] // WIDE, -item[1][1].shape[0])
        ):
            h, w = cover.shape
            if x + w > WIDE:
                x, y, row = 0, y + row + gap, 0
            self.at[name] = (x, y, w, h)
            x, row = x + w + gap, max(row, h)
        self.high = -(-(y + row) // 64) * 64
        color, cover = np.zeros((self.high, WIDE, 3), np.float32), np.zeros((self.high, WIDE), np.float32)
        for name, (x, y, w, h) in self.at.items():
            color[y : y + h, x : x + w], cover[y : y + h, x : x + w] = made[name]
        self.color, self.cover = color, cover

    def corners(self, name, left=0.0, right=1.0, low=0.0, high=1.0):
        """Where a part of a picture lies on the sheet, for the corners left low, right low, left high and right high."""
        x, y, w, h = self.at[name]
        u, v = (
            np.array([left, right, left, right]) * (w - 1) + x + 0.5,
            (1 - np.array([low, low, high, high])) * (h - 1) + y + 0.5,
        )
        return np.column_stack([u / WIDE, v / self.high])

    def save(self, path, quality=80):
        """Color flows on into what is not covered, so that edges keep their color when the picture gets smaller."""
        rgb, have = self.color * self.cover[..., None], self.cover
        full, known = np.where(have[..., None] > 0.02, self.color, 0), (have > 0.02).astype(np.float32)
        for sigma in (1.5, 6, 24, 96):
            near = ndimage.gaussian_filter(have, sigma, mode="wrap")
            blurred = np.stack([ndimage.gaussian_filter(rgb[..., k], sigma, mode="wrap") for k in range(3)], -1)
            fresh = (known == 0) & (near > 0.004)
            full[fresh], known[fresh] = (blurred / np.maximum(near, 1e-6)[..., None])[fresh], 1
        full[known == 0] = rgb.sum((0, 1)) / have.sum()
        shown = np.where(full <= 0.0031308, 12.92 * full, 1.055 * np.maximum(full, 1e-9) ** (1 / 2.4) - 0.055)
        dots = np.concatenate([shown, have[..., None]], -1)
        image = Image.fromarray((np.clip(dots, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")
        image.save(path, quality=quality, method=6, exact=True)


# ---------- pieces ----------
class Plant:
    """The pieces of one plant. Corners go left low, right low, left high, right high."""

    def __init__(self, name, sheet):
        self.name, self.sheet, self.parts = name, sheet, []

    def add(self, kind, corners, normals, spots, near=0.0, far=FAR, sway=0.0, shade=1.0):
        n = len(corners)
        full = lambda a, shape: np.broadcast_to(np.asarray(a, float), shape)  # noqa: E731
        if np.ndim(normals) == 2:
            normals = np.asarray(normals)[:, None]
        self.parts.append((
            np.full(n, kind), np.asarray(corners, float), full(normals, (n, 4, 3)), full(spots, (n, 4, 2)),
            full(near, n), full(far, n), full(sway, (n, 4)), full(shade, (n, 4)),
        ))  # fmt: skip

    def cards(self, picture, base, along, across, normals, near=0.0, far=FAR, sway=0.0, shade=1.0):
        """Flat cards that begin at base. picture is a name for each."""
        corners = np.stack(
            [base - across / 2, base + along - across / 2, base + across / 2, base + along + across / 2], 1
        )
        spots = np.array([self.sheet.corners(name) for name in picture])
        self.add(CARD, corners, normals, spots, near, far, sway, shade)

    def folded(self, picture, base, along, across, up, near=0.0, far=FAR, sway=0.0, shade=1.0, wide_at=0.42):
        """Single leaves of two triangles, folded along their middle. The picture shows them from corner to corner."""
        sides = base + wide_at * along
        corners = np.stack([base, sides - across / 2 + up, sides + across / 2 + up, base + along], 1)
        mean = unit(np.cross(along, across))
        mean = np.where((mean * up).sum(-1, keepdims=True) < 0, -mean, mean)
        lean = 0.8 * unit(across)
        normals = np.stack([mean, unit(mean + lean), unit(mean - lean), mean], 1)
        spots = np.array([self.sheet.corners(name) for name in picture])
        self.add(LEAF, corners, normals, spots, near, far, sway, shade)

    def tube(self, path, radii, around, picture="bark", near=0.0, far=FAR, sway=0.0, long=6.8, start=0.0, wavy=None):
        """A round stem. The bark runs along it, and its two sides mirror it, so there is no seam."""
        path, radii = np.asarray(path, float), np.asarray(radii, float)
        way = unit(np.gradient(path, axis=0))
        side = unit(np.cross(way[0], (0.31, 0.17, 0.93) if abs(way[0, 2]) < 0.8 else (0.9, 0.3, 0.1)))
        sides = []
        for w in way:  # The rings must not twist against each other.
            side = unit(side - (side @ w) * w)
            sides.append(side)
        sides = np.array(sides)
        other, turn = np.cross(way, sides), np.arange(around + 1) * 2 * np.pi / around
        out = np.cos(turn)[None, :, None] * sides[:, None] + np.sin(turn)[None, :, None] * other[:, None]
        r = radii[:, None] * (1 if wavy is None else wavy(np.arange(len(path))[:, None], turn[None, :]))
        ring = path[:, None] + r[..., None] * out
        x, y, w, h = self.sheet.at[picture]
        run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]) / long + start % 1
        share = np.clip(np.pi * radii.max() / (long * h / WIDE), 0.12, 1) * (h - 1)
        v = (y + 0.5 + share * (1 - np.abs(2 * np.arange(around + 1) / around - 1))) / self.sheet.high
        i, k = (a.ravel() for a in np.meshgrid(np.arange(len(path) - 1), np.arange(around), indexing="ij"))
        a, b, c, d = (i, k), (i + 1, k), (i, k + 1), (i + 1, k + 1)
        base = np.floor(run[i])
        spots = np.stack([np.column_stack([run[p] - base, v[q]]) for p, q in (a, b, c, d)], 1)
        sway = np.broadcast_to(np.asarray(sway, float), len(path))
        self.add(WOOD, np.stack([ring[q] for q in (a, b, c, d)], 1), np.stack([out[q] for q in (a, b, c, d)], 1), spots, near, far,
                 np.stack([sway[p] for p, _ in (a, b, c, d)], 1))  # fmt: skip

    def ribbon(self, base, tip, wide, picture="stalk", near=0.0, far=FAR, sway=0.0):
        """Thin stalks as flat bands, each turned its own way."""
        along = tip - base
        across = unit(np.cross(along, np.roll(along, 1, 1) + (0.1, 0.2, 0.05))) * np.reshape(wide, (-1, 1))
        corners = np.stack([base - across / 2, tip - across / 3, base + across / 2, tip + across / 3], 1)
        spots = np.broadcast_to(self.sheet.corners(picture, 0.1, 0.9, 0.2, 0.8), (len(base), 4, 2))
        self.add(
            LEAF,
            corners,
            unit(np.cross(along, across) * 0.4 + (0, 0, 1)),
            spots,
            near,
            far,
            np.array([0, 1, 0, 1]) * np.reshape(sway, (-1, 1)),
        )

    def done(self):
        """All pieces, the ones that are seen from farthest away first."""
        parts = [np.concatenate(k) for k in zip(*self.parts)]
        order = np.argsort(-parts[5], kind="stable")
        return [k[order] for k in parts]

    def shaded(self, dense, power=1.0, low=0.0):
        """Darkens every corner by how much of the sky the leaves around it hide."""
        for k, part in enumerate(self.parts):
            shade = part[7] * (low + (1 - low) * dense(part[1].reshape(-1, 3)).reshape(-1, 4) ** power)
            self.parts[k] = (*part[:7], shade)


class Dense:
    """How open the sky is at a place among leaves that stand around the points at, each so many square metres large."""

    def __init__(self, at, area, cell, block=0.5):
        self.low, self.cell = at.min(0) - 2 * cell, cell
        count = np.ceil((at.max(0) + 2 * cell - self.low) / cell).astype(int)
        grid = np.histogramdd(
            at, count, [(a, a + n * cell) for a, n in zip(self.low, count)], weights=np.broadcast_to(area, len(at))
        )[0]
        self.grid = ndimage.gaussian_filter(grid / cell**3, 0.7) * block

    def __call__(self, p):
        turn, rise = 2.4 * np.arange(18), np.arcsin(np.linspace(-0.12, 0.98, 18))
        ways = np.column_stack([np.cos(turn) * np.cos(rise), np.sin(turn) * np.cos(rise), np.sin(rise)])
        weight, total = 0.35 + np.clip(ways[:, 2], 0, 1), 0
        steps = self.cell * (0.5 + np.arange(int(np.hypot(*self.grid.shape[:2]) * 0.6) + 2))
        for way, much in zip(ways, weight):
            at = (p[:, None] + way * steps[:, None] - self.low) / self.cell - 0.5
            deep = (
                ndimage.map_coordinates(self.grid, at.reshape(-1, 3).T, order=1, cval=0).reshape(len(p), -1).sum(1)
                * self.cell
            )
            total = total + much * np.exp(-deep)
        return total / weight.sum()


# ---------- forms ----------
def fork(rng, start, way, long, thick, levels, spread, found, bend=0.12, share=(0.55, 0.78)):
    """A stem that forks again and again: its level, 0 for the last twigs, then its path and thickness."""
    points = [np.array(start, float)]
    for _ in range(5):
        way = unit(way + rng.normal(0, bend, 3) + (0, 0, 0.05))
        points.append(points[-1] + way * long / 5)
    found.append((levels, np.array(points), thick * np.linspace(1, 0.55, 6)))
    for k in range(rng.integers(3, 5) if levels else 0):
        at, lean = points[5 if k == 0 else rng.integers(2, 6)], unit(way + rng.normal(0, spread, 3) * (1, 1, 0.6))
        fork(rng, at, lean, long * rng.uniform(*share), 0.55 * thick, levels - 1, spread, found, bend, share)


def gathered(found, level):
    """Where each fork of this level begins, and the middle of the last twigs that grow from it."""
    begin, middle = [], []
    for k, (one, path, _) in enumerate(found):
        if one != level:
            continue
        own = []
        for other, twig, _ in found[k + 1 :]:
            if other >= level:
                break
            if other == 0:
                own.append(twig[2:].mean(0))
        begin.append(path[0])
        middle.append(np.mean(own, 0))
    return np.array(begin), np.array(middle)


def rolled(rng, along, wide, upward=0.6):
    """For each card that points along: the way across it, turned at random, but with its upper edge up."""
    side = unit(np.cross(along, (0.02, 0.03, 1.0)))
    up = np.cross(side, unit(along))
    turn = (
        rng.uniform(0, np.pi, len(along))
        if upward <= 0
        else np.pi / 2 + rng.normal(0, 1 / upward, len(along)).clip(-1.5, 1.5)
    )
    return (np.cos(turn)[:, None] * side + np.sin(turn)[:, None] * up) * np.reshape(wide, (-1, 1))


def round_normals(rng, p, middle, size, jitter=0.35):
    """Which way each place of a round crown looks."""
    out = unit((p - middle) / size**2)
    return unit(
        out + rng.normal(0, jitter, (len(p), *[1] * (p.ndim - 2), 3))
        if p.ndim == 2
        else out + rng.normal(0, jitter, (len(p), 1, 3))
    )


def broad_tree(seed, sheet, limbs=(4, 6), rise=(0.75, 1.35), long=(2.8, 4.2), green=0):
    """A broad-leaved tree about 14 high, with roots that spread at its foot."""
    rng, plant, found = np.random.default_rng(seed), Plant("broad tree", sheet), []
    z = np.array([-0.3, 0.0, 0.25, 0.7, 1.5, 3.0, 4.6])
    lean = np.cumsum(rng.normal(0, 0.05, (7, 2)), axis=0)
    trunk = np.column_stack([lean, z])
    turns = rng.uniform(0, 6.3, 3)
    wavy = lambda i, a: (  # noqa: E731
        1 + 0.16 * np.exp(-np.maximum(z[i], 0) / 0.35) * (np.cos(3 * a + turns[0]) + 0.7 * np.cos(5 * a + turns[1]))
    )
    plant.tube(trunk, (0.62, 0.50, 0.37, 0.30, 0.27, 0.24, 0.21), 10, wavy=wavy, sway=np.zeros(7))
    for k in range(rng.integers(*limbs)):
        turn, up = 2.1 * k + rng.normal(0, 0.4), rng.uniform(*rise)
        way = np.array([np.cos(turn) * np.cos(up), np.sin(turn) * np.cos(up), np.sin(up)])
        fork(
            rng,
            trunk[-1] - (0, 0, rng.uniform(0, 1.6) if k else 0),
            way,
            rng.uniform(*long),
            0.13,
            3,
            0.55,
            found,
            0.10,
        )
    twigs = [path for level, path, _ in found if level == 0]
    ends = np.vstack([path[2:] for path in twigs])
    middle, size = np.append(np.median(ends[:, :2], 0), np.percentile(ends[:, 2], 35)), ends.std(0) * 2 + 0.6
    sway = (  # noqa: E731
        lambda p: (
            0.10
            * step(p[..., 2], 3.0, 11.0)
            * (0.5 + 0.5 * step(np.linalg.norm((p - middle)[..., :2], axis=-1), 0.5, 5))
        )
    )
    for level, path, thick in found:
        begin = rng.uniform()
        if level == 3:
            plant.tube(path, thick, 6, far=40, sway=sway(path), start=begin)
            plant.tube(path[[0, 3, 5]], thick[[0, 3, 5]], 3, near=37, sway=sway(path[[0, 3, 5]]), start=begin)
        elif level == 2:
            plant.tube(
                path[[0, 2, 4, 5]],
                thick[[0, 2, 4, 5]],
                4,
                far=rng.uniform(26, 36),
                sway=sway(path[[0, 2, 4, 5]]),
                start=begin,
            )
        elif level == 1:
            plant.tube(
                path[[0, 3, 5]], thick[[0, 3, 5]], 3, far=rng.uniform(15, 21), sway=sway(path[[0, 3, 5]]), start=begin
            )

    def crown(picture, base, along, across, near, far):
        """Cards that are lit like the round crown that they are a part of."""
        plant.cards(picture, base, along, across, np.zeros((len(base), 3)), near, far)
        part = plant.parts[-1]
        plant.parts[-1] = (
            *part[:2],
            round_normals(rng, part[1], middle, size, 0.30),
            *part[3:6],
            sway(part[1]),
            part[7],
        )

    def some(picture, n):
        """Pictures by chance. The even ones have lighter leaves, and most cards of a tree have the same green."""
        return [f"{picture} {k}" for k in 2 * rng.integers(0, 2, n) + (rng.random(n) < (0.25, 0.75)[green])]

    # Near: two cards for each of the last twigs. They begin where the twig begins.
    paths = np.repeat(np.array(twigs), 2, 0)
    n = len(paths)
    along = unit(unit(paths[:, 5] - paths[:, 0]) + rng.normal(0, 0.24, (n, 3)) - (0, 0, 0.10)) * rng.uniform(
        1.45, 1.95, (n, 1)
    )
    base = paths[:, 0] + (paths[:, 5] - paths[:, 0]) * rng.uniform(0.0, 0.35, (n, 1))
    crown(some("twig", n), base, along, rolled(rng, along, rng.uniform(1.10, 1.45, n)), 0, rng.uniform(18, 26, n))
    # Farther away: a few boughs for each of the last forks, and in the end for the forks before them.
    for level, count, inner, more, near, far in (
        (1, 2, 0.0, 1.05, (16, 23), (42, 55)),
        (2, 3, 0.35, 1.7, (40, 52), (FAR, FAR)),
    ):
        begin, tips = (np.repeat(k, count, 0) for k in gathered(found, level))
        begin = begin + inner * (tips - begin)
        n, long = len(begin), np.linalg.norm(tips - begin, axis=1)[:, None]
        along = unit(tips - begin + rng.normal(0, 0.16, (n, 3)) * long) * (
            long + more * rng.uniform(0.85, 1.15, (n, 1))
        )
        wide = np.linalg.norm(along, axis=1) * 0.72 * rng.uniform(0.9, 1.15, n)
        crown(some("bough", n), begin, along, rolled(rng, along, wide), rng.uniform(*near, n), rng.uniform(*far, n))
    cloud = ends[rng.integers(0, len(ends), 9000)] + rng.normal(0, 0.45, (9000, 3))
    plant.shaded(Dense(cloud, 327 / 9000, 0.45), 0.9, 0.05)
    return plant


def redwood(seed, sheet, high=18.0, thick=0.36, bare=3.6, wide=0.235):
    """A dawn redwood: a straight trunk, wider at its foot, with feathery branches all round it."""
    rng, plant = np.random.default_rng(seed), Plant("dawn redwood", sheet)
    z = np.array([-0.4, 0, 0.3, 0.8, 1.6, 3.5, 6.5, 10, 14, high])
    radius = thick * (1 - z.clip(0) / (high + 0.4)) + 0.34 * np.exp(-(z + 0.4) / 0.7)
    turn = rng.uniform(0, 6.3)
    wavy = lambda i, a: 1 + 0.10 * np.exp(-np.maximum(z[i], 0) / 1.2) * np.cos(7 * a + turn)  # noqa: E731
    trunk = lambda h: np.stack([0.004 * np.maximum(h, 0) ** 1.5, 0 * h, h], -1)  # noqa: E731
    plant.tube(trunk(z), radius, 10, "red bark", wavy=wavy, sway=0.06 * (z.clip(0) / high) ** 2)
    levels = np.arange(bare, high - 0.15, 0.19)
    n = len(levels)
    levels, turn = levels + rng.uniform(-0.09, 0.09, n), rng.uniform(0, 2 * np.pi, n)
    long, bent = (0.42 + wide * (high + 0.2 - levels)) * rng.uniform(0.66, 1.14, n), rng.uniform(0.5, 1.15, n)
    sway = lambda p: 0.06 * (p[..., 2].clip(0) / high) ** 2 + 0.05 * np.linalg.norm(p[..., :2], axis=-1) / 4  # noqa: E731

    def wings(chosen, stretch, broad, joints, folds, near, far):
        """Each branch rises a little and then hangs down, and so do both of its sides. So it is also seen from its side."""
        for k in chosen:
            out, reach = np.array([np.cos(turn[k]), np.sin(turn[k]), 0]), long[k] * stretch
            t = np.linspace(0, 1, joints + 1) ** 0.85
            path = (
                trunk(levels[k])
                + out * (reach * (t - 0.10 * t**3))[:, None]
                + (0, 0, 1.0) * (reach * (0.30 * t - bent[k] * (0.28 * t**2 + 0.32 * t**3)))[:, None]
            )
            name, first = f"feather {rng.integers(3)}", 1 - min(1.0, reach / 3.5)
            when, size = (rng.uniform(*near), rng.uniform(*far)), broad * min(1, 0.45 + reach / 3) / folds
            for sign in (1, -1):
                hang, inner = rng.uniform(0.60, 1.05) + (0.25 if folds == 1 else 0), path
                for fold in range(folds):
                    side = np.array([-out[1] * sign, out[0] * sign, 0]) * np.cos(hang) - np.array([0, 0, 1.0]) * np.sin(
                        hang
                    )
                    edge = inner + side * size
                    corners = np.stack([inner[:-1], inner[1:], edge[:-1], edge[1:]], 1)
                    at = first + (1 - first) * t
                    spots = np.array(
                        [sheet.corners(name, a, b, fold / folds, (fold + 1) / folds) for a, b in zip(at[:-1], at[1:])]
                    )
                    normal = unit(0.35 * side + 0.9 * out + (0, 0, 0.55) + rng.normal(0, 0.32, 3))
                    plant.add(CARD, corners, np.tile(normal, (joints, 1)), spots, *when, sway(corners))
                    inner, hang = edge, hang + rng.uniform(0.35, 0.65)

    wings(range(n), 1.0, 0.82, 3, 2, (0, 0), (20, 29))
    wings(range(n), 1.03, 0.86, 3, 1, (18, 26), (40, 52))
    wings(range(0, n, 2), 1.10, 1.12, 2, 1, (38, 49), (64, 78))
    wings(range(0, n, 4), 1.2, 1.4, 1, 1, (61, 74), (FAR, FAR))
    at = np.vstack(
        [
            trunk(levels) + np.column_stack([np.cos(turn), np.sin(turn), 0 * turn]) * (long * t)[:, None]
            for t in np.linspace(0.15, 1, 8)
        ]
    )
    plant.shaded(Dense(at, 0.36, 0.5), 0.9, 0.06)
    return plant


def shrub(seed, sheet, stems=(4, 7), rise=(0.8, 1.4), long=(0.5, 0.8), count=800, green=0):
    """A young broad-leaved tree or shrub, about 1.6 high."""
    rng, plant, found = np.random.default_rng(seed), Plant("shrub", sheet), []
    for k in range(rng.integers(*stems)):
        turn, up = 2.4 * k + rng.normal(0, 0.5), rng.uniform(*rise)
        way = np.array([np.cos(turn) * np.cos(up), np.sin(turn) * np.cos(up), np.sin(up)])
        fork(rng, (0.05 * np.cos(turn), 0.05 * np.sin(turn), -0.03), way, rng.uniform(*long), 0.014, 2, 0.5, found)
    twigs = np.array([path for level, path, _ in found if level == 0])
    ends = twigs[:, 2:].reshape(-1, 3)
    middle, size = np.append(ends[:, :2].mean(0), np.percentile(ends[:, 2], 30)), ends.std(0) * 2 + 0.1
    sway = lambda p: 0.022 * step(p[..., 2], 0.1, 1.5)  # noqa: E731
    for level, path, thick in found:
        if level == 2:
            plant.tube(
                path[[0, 2, 4, 5]],
                thick[[0, 2, 4, 5]],
                4,
                far=rng.uniform(24, 34),
                sway=sway(path[[0, 2, 4, 5]]),
                long=2.2,
                start=rng.uniform(),
            )
        elif level == 1:
            plant.tube(
                path[[0, 3, 5]],
                thick[[0, 3, 5]],
                3,
                far=rng.uniform(13, 20),
                sway=sway(path[[0, 3, 5]]),
                long=2.2,
                start=rng.uniform(),
            )
    plant.ribbon(twigs[:, 0], twigs[:, 5], 0.007, "twig bark", far=rng.uniform(7, 11, len(twigs)), sway=0.02)
    stems = np.array([path for level, path, _ in found if level == 2])
    plant.ribbon(stems[:, 0], stems[:, 5], 0.018, "twig bark", near=rng.uniform(23, 33, len(stems)), far=92, sway=0.01)
    # Near: single folded leaves.
    k = rng.integers(0, len(twigs), count)
    s = rng.uniform(0.25, 1.02, count)
    base = twigs[k, 0] + (twigs[k, 5] - twigs[k, 0]) * s[:, None]
    way = unit(unit(twigs[k, 5] - twigs[k, 0]) + rng.normal(0, 0.75, (count, 3)) - (0, 0, 0.18))
    size_of = rng.uniform(0.75, 1.25, count)[:, None]
    along = way * 0.124 * size_of
    out = round_normals(rng, base, middle, size, 0.0)
    up = unit(out * 0.7 + (0, 0, 0.75) + rng.normal(0, 0.55, (count, 3)))
    across = unit(np.cross(up, way)) * 0.072 * size_of
    up = unit(np.cross(way, across)) * 0.012 * size_of
    names = [f"leaf {4 if x < (0.68, 0.30)[green] else 3}" for x in rng.random(count)]
    plant.folded(names, base, along, across, up, far=rng.uniform(7, 11, count), sway=sway(base)[:, None])

    def crown(picture, base, along, across, near, far):
        plant.cards(picture, base, along, across, np.zeros((len(base), 3)), near, far)
        part = plant.parts[-1]
        plant.parts[-1] = (
            *part[:2],
            unit(round_normals(rng, part[1], middle, size, 0.35) + (0, 0, 0.35)),
            *part[3:6],
            sway(part[1]),
            part[7],
        )

    paths = np.repeat(twigs, 2, 0)
    n = len(paths)
    along = unit(unit(paths[:, 5] - paths[:, 0]) + rng.normal(0, 0.3, (n, 3))) * rng.uniform(0.44, 0.58, (n, 1))
    names = [f"sprig {2 * rng.integers(2) if x < (0.68, 0.30)[green] else 1}" for x in rng.random(n)]
    crown(
        names,
        paths[:, 1],
        along,
        rolled(rng, along, rng.uniform(0.34, 0.46, n)),
        rng.uniform(6.2, 10, n),
        rng.uniform(17, 25, n),
    )
    # Farther away: two crossed fans of shoots for each fork.
    begin, tips = (np.repeat(k, 2, 0) for k in gathered(found, 1))
    n = len(begin)
    along = (tips - begin) * rng.uniform(1.45, 1.75, (n, 1)) + rng.normal(0, 0.05, (n, 3))
    long = np.linalg.norm(along, axis=1)
    across = (
        unit(np.cross(along, np.where(np.arange(n)[:, None] % 2, (0.1, 0.2, 1.0), np.roll(along, 1, 1) + 0.1)))
        * (0.92 * long + 0.10)[:, None]
    )
    crown(
        [f"bush {green if x < 0.75 else 1 - green}" for x in rng.random(n)],
        begin,
        along,
        across,
        rng.uniform(15, 23, n),
        92,
    )
    plant.shaded(Dense(base, 5.6 / count, 0.14, 0.8), 1.0, 0.0)
    return plant


def fern(
    seed, sheet, count=(10, 14), reach=(0.75, 1.05), rise=(36, 62), bend=(70, 108), pictures=("frond 0",), high=0.40
):
    """Fronds that rise from one middle and arch over until they touch the ground, about 1.6 across."""
    rng, plant = np.random.default_rng(seed), Plant("fern", sheet)
    for k in range(rng.integers(*count)):
        turn, long = 2.4 * k + rng.normal(0, 0.25), rng.uniform(*reach)
        t = np.linspace(0, 1, 31)
        lift = np.deg2rad(rng.uniform(*rise) - rng.uniform(*bend) * t**1.15)
        out = np.array([np.cos(turn), np.sin(turn), 0])
        along = out * np.cos(lift)[:, None] + (0, 0, 1.0) * np.sin(lift)[:, None]
        spine = np.vstack([[0, 0, 0], np.cumsum(along, axis=0)[:-1]]) * long / 30
        across = unit(np.array([-out[1], out[0], 0]) + rng.normal(0, 0.10, 3))
        up = np.cross(along, across)
        up *= np.sign(up[:, 2:].sum())
        half, name = high * long / 0.80 * 0.5 * 0.98, pictures[rng.integers(len(pictures))]
        swap, last, few = rng.uniform(6, 9.5), rng.uniform(13, 19), rng.uniform(22, 30)
        # Far away, a frond is one flat strip, and in the end only every second one is left.
        for at, wide, near, far in (
            ([0, 14, 30], 1.0, last - 0.5, few if k % 2 else 34),
            *([] if k % 2 else [([3, 30], 1.5, 33, rng.uniform(42, 55))]),
        ):
            s, side = np.array(at) / 30, across * half * wide
            flat, low = (
                np.stack([spine[at][:-1] - side, spine[at][1:] - side, spine[at][:-1] + side, spine[at][1:] + side], 1),
                up[at] * (0.7, 0.7, 1),
            )
            sway = 0.035 * np.stack([s[:-1], s[1:], s[:-1], s[1:]], 1) ** 2
            plant.add(
                LEAF,
                flat,
                np.stack([low[:-1], low[1:], low[:-1], low[1:]], 1),
                np.array([sheet.corners(name, a, b) for a, b in zip(s[:-1], s[1:])]),
                near,
                far,
                sway,
            )
        for joints, near, far in ((6, 0, swap + 0.5), (3, swap - 0.5, last + 0.5)):
            at = np.linspace(0, 30, joints + 1).astype(int)
            for sign in (1, -1):
                hang = 0.34
                side = across * sign * np.cos(hang) - up[at] * np.sin(hang)
                edge = spine[at] + side * half
                corners = np.stack([spine[at][:-1], spine[at][1:], edge[:-1], edge[1:]], 1)
                normal = unit(up[at] * np.cos(hang) + across * sign * np.sin(hang) * 1.3)
                normals = np.stack([normal[:-1], normal[1:], normal[:-1], normal[1:]], 1)
                s = at / 30
                spots = np.array(
                    [sheet.corners(name, a, b, 0.5, 1.0 if sign > 0 else 0.0) for a, b in zip(s[:-1], s[1:])]
                )
                sway = 0.035 * np.stack([s[:-1], s[1:], s[:-1], s[1:]], 1) ** 2
                # The foot of the fern lies in its own shade.
                shade = 0.10 + 0.90 * step(np.stack([s[:-1], s[1:], s[:-1], s[1:]], 1), 0.0, 0.80)
                plant.add(LEAF, corners, normals, spots, near, far, sway, shade)
    at = np.concatenate([part[1].reshape(-1, 3) for part in plant.parts if part[4][0] == 0])
    plant.shaded(Dense(at, 0.0022, 0.09, 1.1), 1.0, 0.04)
    return plant


def herb(seed, sheet, count, rise, stalk, long, wide, pictures, lean=0.25, fold=0.12, droop=0.15):
    """A low plant with leaves on stalks that all begin in one place."""
    rng, plant = np.random.default_rng(seed), Plant("herb", sheet)
    n = rng.integers(*count)
    turn, up = 2.4 * np.arange(n) + rng.normal(0, 0.3, n), rng.uniform(*rise, n)
    way = np.column_stack([np.cos(turn) * np.cos(up), np.sin(turn) * np.cos(up), np.sin(up)])
    ends = way * rng.uniform(*stalk, n)[:, None]
    size = rng.uniform(*long, n)[:, None]
    along = unit(way * (1, 1, lean) - (0, 0, droop)) * size
    across = unit(np.cross((0, 0, 1.0), along) + rng.normal(0, 0.12, (n, 3))) * rng.uniform(*wide, n)[:, None]
    lift = unit(np.cross(along, across)) * fold * np.linalg.norm(across, axis=1, keepdims=True)
    lift *= np.sign(lift[:, 2:])
    gone = rng.uniform(26, 36, n)
    plant.folded(
        [pictures[k] for k in rng.integers(0, len(pictures), n)],
        ends,
        along,
        across,
        lift,
        far=gone,
        sway=0.016,
        shade=0.55 + 0.45 * step(ends[:, 2:], 0.0, 0.22),
    )
    plant.ribbon(np.tile((0, 0, -0.01), (n, 1)), ends, 0.007, far=rng.uniform(10, 15, n), sway=0.016)
    return plant


def log(seed, sheet, long):
    """A fallen trunk with ridges, stubs of branches and broken ends. It lies along x."""
    rng, plant = np.random.default_rng(seed), Plant("log", sheet)
    count = int(2.4 * long)
    t = np.linspace(-0.5, 0.5, count)
    thick = 0.052 * long * (1 - 0.40 * (t + 0.5))
    path = np.column_stack(
        [long * t, 0.022 * long * np.sin(3.6 * t + 1), 0.006 * long * np.sin(7 * t) + thick[0] * 0.82]
    )
    a, b = rng.normal(0, 1, (2, count, 7)), rng.uniform(0, 6.3, (7,))
    a = ndimage.gaussian_filter1d(a, 1.2, axis=1)
    wavy = lambda i, turn: 1 + sum(0.055 * a[0][i, k] * np.cos((k + 1) * turn + b[k]) for k in range(7))  # noqa: E731
    plant.tube(path, thick, 16, wavy=wavy, long=5.0, far=FAR)
    side, up = np.array([0, 1.0, 0]), np.array([0, 0, 1.0])
    for end, sign in ((0, -1), (count - 1, 1)):  # Broken ends: a dark hollow with a ragged edge.
        turn = np.arange(17) * 2 * np.pi / 16
        rim = path[end] + (np.cos(turn)[:, None] * side + np.sin(turn)[:, None] * up) * thick[end] * 0.97
        rim[:, 0] += sign * rng.uniform(-0.02, 0.10, 17) * thick[end] * 4 * (np.arange(17) < 16)
        rim[16] = rim[0]
        inner = path[end] + (rim - path[end]) * 0.45 - np.array([sign * 0.35 * thick[end], 0, 0])
        core = np.broadcast_to(inner.mean(0) - np.array([sign * 0.3 * thick[end], 0, 0]), inner.shape)
        for one, two, dark, name in ((rim, inner, 0.55, "bark"), (inner, core, 0.25, "bark")):
            corners = np.stack([one[:-1], two[:-1], one[1:], two[1:]], 1)
            spots = np.broadcast_to(sheet.corners(name, 0.10, 0.16, 0.1, 0.35), (16, 4, 2))
            plant.add(WOOD, corners, np.tile((sign * 1.0, 0, 0.15), (16, 1)), spots, shade=dark)
    for k in rng.integers(count // 6, count - 3, 4):
        way = unit(np.array([0.5, *rng.normal(0, 1, 2)]) + (0, 0, 0.6))
        steps = np.linspace(0.3, rng.uniform(1.4, 3.2), 4)[:, None] * thick[k]
        plant.tube(
            path[k] + steps * way, thick[k] * np.linspace(0.32, 0.12, 4), 6, long=3.0, far=70, start=rng.uniform()
        )
    return plant


def stick(seed, sheet):
    """A thin dead branch on the ground, about 0.8 long."""
    rng, plant, found = np.random.default_rng(seed), Plant("stick", sheet), []
    fork(rng, (-0.4, 0, 0.012), np.array([1.0, 0.1, 0.0]), rng.uniform(0.6, 0.9), 0.012, 1, 0.45, found, 0.10)
    for level, path, thick in found:
        path = path * (1, 1, 0.22) + (0, 0, 0.008)
        some = [0, 1, 2, 3, 4, 5] if level else [0, 2, 5]
        plant.tube(path[some], thick[some], 4 if level else 3, long=1.6, far=26 if level else 18, start=rng.uniform())
    plant.parts = [(*part[:7], 0.35 * part[7]) for part in plant.parts]  # Damp wood is dark.
    return plant


def kinds(sheet):
    """Every plant that is used, with the sort it belongs to."""
    old = dict(count=(9, 16), rise=(0.35, 1.25), stalk=(0.10, 0.26), long=(0.12, 0.20), wide=(0.10, 0.15))
    return [
        ("tree", broad_tree(5, sheet, green=1)),
        ("tree", broad_tree(12, sheet, green=0)),
        ("tree", broad_tree(23, sheet, limbs=(5, 6), rise=(0.65, 1.15), green=1)),
        ("redwood", redwood(3, sheet)),
        ("redwood", redwood(4, sheet, 18.0, 0.33, 4.8, 0.20)),
        ("shrub", shrub(7, sheet, green=1)),
        ("shrub", shrub(8, sheet, stems=(5, 8), rise=(0.95, 1.45), green=0)),
        ("shrub", shrub(11, sheet, stems=(3, 5), rise=(0.6, 1.2), long=(0.55, 0.9), count=600, green=1)),
        ("fern", fern(1, sheet)),
        ("fern", fern(2, sheet, (11, 15), (0.60, 0.92), (28, 52), (55, 92), ("frond 0",))),
        ("fern", fern(3, sheet, (9, 12), (0.80, 1.15), (45, 70), (80, 115), ("frond 1",), 0.34)),
        ("herb", herb(1, sheet, **old, pictures=("leaf 1", "leaf 0", "leaf 1"))),
        ("herb", herb(3, sheet, (6, 10), (0.5, 1.2), (0.08, 0.20), (0.13, 0.20), (0.14, 0.20), ("leaf 2", "leaf 0"))),
        ("herb", herb(4, sheet, (12, 17), (0.45, 1.35), (0.14, 0.32), (0.10, 0.17), (0.045, 0.075), ("leaf 3", "leaf 4", "leaf 3"), 0.45, droop=0.25)),
        ("log", log(1, sheet, 7.0)),
        ("log", log(2, sheet, 5.6)),
        ("stick", stick(1, sheet)),
        ("stick", stick(2, sheet)),
    ]  # fmt: skip


# ---------- where they stand ----------
def sample(field, x, z):
    """A picture of the land at some places. It repeats."""
    n = len(field)
    at = np.stack([(np.asarray(z) / SIZE + 0.5) * n - 0.5, (np.asarray(x) / SIZE + 0.5) * n - 0.5])
    return ndimage.map_coordinates(field, at, order=1, mode="grid-wrap")


class Stand:
    """Where everything stands. Nothing stands in the water, on the lane or in something else."""

    def __init__(self, land, seed=8):
        self.land, self.rng, self.rows = land, np.random.default_rng(seed), []
        self.feet = np.zeros((0, 3))  # x, z and how much room the foot of a thing takes.

    def put(self, sorts, spots, foot):
        """Plants at chosen places: x, z and size of each. Where water stands, there is none."""
        spots = np.array(spots)
        high = sample(self.land, spots[:, 0], spots[:, 1])
        dry = high > WATER + 0.01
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
            (rng.random(tries) < chance(x, z)) & (high > WATER + dry) & (np.abs(z) - half * big > lane)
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


def standing(land, sorts):
    """The grove: trees in groups with clearings between them, shrubs at their edges, ferns and herbs in patches."""
    stand = Stand(land)
    number = lambda name: [k for k, (sort, _) in enumerate(sorts) if sort == name]  # noqa: E731
    groves, edge = noise(34, 21) + 0.5 * noise(15, 22), noise(20, 23)
    red, bushes, ferns, herbs = (
        noise(26, 24),
        noise(9, 25),
        noise(4.2, 26) + 0.55 * noise(17, 27),
        noise(3.2, 28) + 0.6 * noise(11, 29),
    )

    def back(x, z):
        """Metres behind the line where trees may begin. The sun stands at -z, so they keep farther away there."""
        line = np.where(np.asarray(z) > 0, 15.0, 22.0) + 3.5 * np.clip(sample(edge, x, 0 * x), 0, 2)
        return np.abs(z) - line

    def grove(x, z):
        return step(sample(groves, x, z), -0.55, 0.65) * (back(x, z) > 0)

    def sunny(x, z, size, high):
        """Trees on the sun's side stay so low that the animal walks in the sun."""
        return np.where(np.asarray(z) < 0, np.minimum(size, 0.52 * np.abs(z) / high), size)

    # Redwoods first: they stand in small groups and need room for their crowns.
    stand.strew(700, number("redwood"), lambda x, z: 0.7 * grove(x, z) * step(sample(red, x, z), 0.0, 0.9),
                lambda x, z, r: sunny(x, z, 0.95 + 0.42 * r, 16), 3.6, 1.6, 0.05)  # fmt: skip
    stand.strew(2600, number("tree"), grove, lambda x, z, r: sunny(x, z, 0.78 + 0.50 * r**1.3, 13.5), 4.3, 2.0, 0.04)
    stand.feet[:, 2] *= 0.26  # Small plants may stand close to a trunk.
    # What visitors see first is like the front page's picture: shrubs and a mat of ferns beside the animal's head.
    stand.put(number("shrub")[:2], ((4.7, 7.0, 1.45), (6.3, 6.2, 1.30), (3.1, 7.9, 1.10)), 0.5)
    stand.put(
        number("fern"),
        (
            (1.7, 5.0, 0.80),
            (2.4, 4.4, 0.90),
            (2.9, 5.3, 0.95),
            (3.5, 4.5, 0.85),
            (4.1, 5.4, 1.00),
            (4.7, 4.6, 0.90),
            (5.4, 5.2, 0.95),
            (6.1, 4.5, 0.85),
            (6.7, 5.3, 0.90),
        ),
        0.3,
    )
    stand.strew(
        500,
        number("log"),
        lambda x, z: 0.4 * (np.abs(z) < 42),
        lambda x, z, r: 0.85 + 0.35 * r,
        22.0,
        2.6,
        0.10,
        -0.03,
        4.2,
        2.2,
    )

    def bushy(x, z):
        near = np.abs(z)
        wild = step(sample(bushes, x, z) + 0.5 * sample(groves, x, z), 0.15, 1.3)
        return (
            wild
            * step(near, np.where(np.asarray(z) > 0, 3.6, 8), np.where(np.asarray(z) > 0, 6.5, 14))
            * (1 - 0.6 * step(near, 34, 60))
        )

    stand.strew(3600, number("shrub"), bushy, lambda x, z, r: 0.55 + 0.95 * r**1.3, 0.85, 0.35, 0.02, half=0.7)
    # On the side where visitors look from at first, a few young ones that stay lower than a knee.
    stand.strew(
        900,
        number("shrub")[2:],
        lambda x, z: 0.22 * (np.asarray(z) < 0) * (np.abs(z) < 12),
        lambda x, z, r: 0.30 + 0.16 * r,
        3.0,
        0.3,
        0.02,
        half=0.7,
    )
    lower = lambda x, z, field, a, b: step(sample(field, x, z), a, b) * (1 - 0.88 * step(np.abs(z), 13, 30))  # noqa: E731
    stand.strew(
        80000,
        number("fern"),
        lambda x, z: 0.012 * lower(x, z, ferns, -1, 0) + 0.95 * lower(x, z, ferns, 0.72, 0.95),
        lambda x, z, r: 0.50 + 0.48 * r,
        0.58,
        0.10,
        0.02,
        0.008,
    )
    stand.strew(
        42000,
        number("herb"),
        lambda x, z: 0.75 * lower(x, z, herbs, 0.0, 1.2),
        lambda x, z, r: 0.50 + 0.55 * r,
        0.38,
        0.12,
        0.0,
        0.006,
        half=0.25,
    )
    stand.strew(
        700, number("stick"), lambda x, z: 0.4 * (np.abs(z) < 26), lambda x, z, r: 0.6 + 0.9 * r, 2.0, 0.2, half=0.5
    )
    # Between the animal and the place where visitors stand at first, no shrub is higher than their line of sight. It would hide the robot.
    ahead = lambda sort, z: sorts[sort][0] == "shrub" and -16.5 < z < 0  # noqa: E731
    return [
        (sort, x, y, z, turn, min(size, 1.0) if ahead(sort, z) else size, tone)
        for sort, x, y, z, turn, size, tone in stand.rows
    ]


# ---------- the shade on the land ----------
def specks(sheet, plant, gap):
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
        mixed = lambda c: (  # noqa: E731
            (1 - t) * ((1 - s) * c[:, None, 0] + s * c[:, None, 1]) + t * ((1 - s) * c[:, None, 2] + s * c[:, None, 3])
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
        sun.append((hidden * np.abs(area @ SUN_FROM)[:, None] / SUN_FROM[2]).ravel())
        sky.append((hidden * np.abs(area[:, 2])[:, None]).ravel())
    return np.concatenate(at), np.concatenate(sun), np.concatenate(sky)


def shade(sheet, plants, rows, points=1024):
    """What the plants keep from the land. Red: the sun behind trees. Green: the sun behind low plants. Blue: the sky. White is open.

    It is stored where the light would reach level ground, so the program finds the shade of a high place along its ray.
    """
    cell, soft = SIZE / points, {}

    def drop(layer, x, z, much):
        i, k = (np.floor((a / SIZE + 0.5) * points).astype(int) % points for a in (x, z))
        soft[layer] = soft.get(layer, 0) + np.bincount(k * points + i, much, points**2)

    for number, (sort, plant) in enumerate(plants):
        here = [row for row in rows if row[0] == number]
        tree = sort in ("tree", "redwood")
        at, sun, sky = specks(sheet, plant, 0.16 if tree else 0.05)
        for _, x, y, z, turn, size, _ in here:
            a = 2 * np.pi * np.floor(turn * 256) / 256
            px, pz = at[:, 0] * (-1 if int(np.floor(turn * 256)) & 1 else 1), -at[:, 1]
            # The same turn as in src/plants.ts.
            px, pz, py = np.cos(a) * px + np.sin(a) * pz, np.cos(a) * pz - np.sin(a) * px, at[:, 2] * size
            px, pz = x + size * px, z + size * pz
            fx, fz = px - py * SUN_FROM[0] / SUN_FROM[2], pz + py * SUN_FROM[1] / SUN_FROM[2]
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
    return np.stack([red, green, blue], -1)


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


if __name__ == "__main__":
    import sys
    import time

    start, cache = time.time(), Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if cache and cache.exists():
        store = np.load(cache)
        made = {k[2:]: (store[k], store["a " + k[2:]]) for k in store.files if k.startswith("c ")}
    else:
        made = leaves.pictures()
        if cache:
            np.savez(cache, **{"c " + k: v[0] for k, v in made.items()}, **{"a " + k: v[1] for k, v in made.items()})
    sheet = Sheet(made)
    print(f"{time.time() - start:5.1f} s: pictures, {WIDE} x {sheet.high}")
    plants = kinds(sheet)
    land = heights()
    rows = standing(land, plants)
    data, dots, about = packed(plants, rows)
    print(f"{time.time() - start:5.1f} s: {len(dots) // 4} pieces, {len(rows)} plants")
    count = np.bincount([row[0] for row in rows], minlength=len(plants))
    for (sort, plant), n in zip(plants, count):
        far = np.concatenate([part[5] for part in plant.parts])
        near = np.concatenate([part[4] for part in plant.parts])
        seen = [int(((near - 1 < d) & (far > d)).sum()) for d in (4, 12, 20, 30, 45, 60, 80)]
        print(f"  {sort:8} {n:5} times, pieces seen from 4, 12, 20, 30, 45, 60, 80 m: {seen}")
    FOLDER.mkdir(parents=True, exist_ok=True)
    (FOLDER / "plants.bin").write_bytes(data)
    sheet.save(FOLDER / "leaves.webp")
    dark = shade(sheet, plants, rows)
    Image.fromarray((np.clip(dark, 0, 1) * 255 + 0.5).astype(np.uint8)).save(
        FOLDER / "shade.webp", quality=72, method=6
    )
    print(f"{time.time() - start:5.1f} s: shade, open on average {dark.mean((0, 1)).round(2)}")
    for name in ("plants.bin", "leaves.webp", "shade.webp"):
        print(f"{name}: {(FOLDER / name).stat().st_size / 1000:.0f} kB")
    print(f"{time.time() - start:5.1f} s")
