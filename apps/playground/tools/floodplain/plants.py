"""The plants and the dead wood of the floodplain: their forms, their pictures and where they stand.

    python tools/floodplain/plants.py [PICTURES.npz]        writes places/floodplain/plants.bin, leaves.webp and shade.webp

Run it again after every change of the land. It takes a minute or two, and less if it may keep the painted leaves in a
file for the next time. Delete that file after a change of leaves.py.

The forms follow the scene that the front page's picture comes from (mesozoic-skins: tools/sculptkit/plants.py and
triceratops_horridus/sculpt/stage.py). Broad-leaved plants, dawn redwoods and ferns are known from there; no source that
was opened names grass, so there is none. tools/plantkit/ holds what the plants of other places need as well.
"""

import sys
from pathlib import Path

import numpy as np

import leaves
from land import FOLDER, WATER, heights, noise, step

sys.path.insert(1, str(Path(__file__).resolve().parents[1]))
from plantkit import place
from plantkit.forms import CARD, FAR, Dense, Plant, crown, fern, fork, gathered, log, rolled, round_normals, stick
from plantkit.paint import unit
from plantkit.place import Stand, sample


# ---------- forms ----------
def broad_tree(seed, sheet, limbs=(4, 6), rise=(0.75, 1.35), long=(2.8, 4.2), green=0):
    """A broad-leaved tree about 14 high, with roots that spread at its foot."""
    rng, plant, found = np.random.default_rng(seed), Plant("broad tree", sheet), []
    z = np.array([-0.3, 0.0, 0.25, 0.7, 1.5, 3.0, 4.6])
    lean = np.cumsum(rng.normal(0, 0.05, (7, 2)), axis=0)
    trunk = np.column_stack([lean, z])
    turns = rng.uniform(0, 6.3, 3)

    def wavy(i, a):
        return 1 + 0.16 * np.exp(-np.maximum(z[i], 0) / 0.35) * (
            np.cos(3 * a + turns[0]) + 0.7 * np.cos(5 * a + turns[1])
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

    def sway(p):
        return (
            0.10
            * step(p[..., 2], 3.0, 11.0)
            * (0.5 + 0.5 * step(np.linalg.norm((p - middle)[..., :2], axis=-1), 0.5, 5))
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

    def some(picture, n):
        """Pictures by chance. The even ones have lighter leaves, and most cards of a tree have the same green."""
        return [f"{picture} {k}" for k in 2 * rng.integers(0, 2, n) + (rng.random(n) < (0.25, 0.75)[green])]

    leafy = crown(plant, rng, middle, size, sway)
    # Near: two cards for each of the last twigs. They begin where the twig begins.
    paths = np.repeat(np.array(twigs), 2, 0)
    n = len(paths)
    along = unit(unit(paths[:, 5] - paths[:, 0]) + rng.normal(0, 0.24, (n, 3)) - (0, 0, 0.10)) * rng.uniform(
        1.45, 1.95, (n, 1)
    )
    base = paths[:, 0] + (paths[:, 5] - paths[:, 0]) * rng.uniform(0.0, 0.35, (n, 1))
    leafy(some("twig", n), base, along, rolled(rng, along, rng.uniform(1.10, 1.45, n)), 0, rng.uniform(18, 26, n))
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
        leafy(some("bough", n), begin, along, rolled(rng, along, wide), rng.uniform(*near, n), rng.uniform(*far, n))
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

    leafy = crown(plant, rng, middle, size, sway, 0.35, 0.35)
    paths = np.repeat(twigs, 2, 0)
    n = len(paths)
    along = unit(unit(paths[:, 5] - paths[:, 0]) + rng.normal(0, 0.3, (n, 3))) * rng.uniform(0.44, 0.58, (n, 1))
    names = [f"sprig {2 * rng.integers(2) if x < (0.68, 0.30)[green] else 1}" for x in rng.random(n)]
    leafy(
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
    leafy(
        [f"bush {green if x < 0.75 else 1 - green}" for x in rng.random(n)],
        begin,
        along,
        across,
        rng.uniform(15, 23, n),
        92,
    )
    plant.shaded(Dense(base, 5.6 / count, 0.14, 0.8), 1.0, 0.0)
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
        ("stick", stick(1, sheet, tone=0.35)),  # Damp wood is dark.
        ("stick", stick(2, sheet, tone=0.35)),
    ]  # fmt: skip


# ---------- where they stand ----------
def standing(land, sorts):
    """The grove: trees in groups with clearings between them, shrubs at their edges, ferns and herbs in patches."""
    stand = Stand(land, WATER)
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


if __name__ == "__main__":
    place.write(FOLDER, leaves.pictures, kinds, heights(), standing, ("tree", "redwood"), *sys.argv[1:2])
