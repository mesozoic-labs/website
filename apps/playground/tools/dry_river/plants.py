"""The plants and the dead wood of the dry river: their forms, their pictures and where they stand.

    python tools/dry_river/plants.py [PICTURES.npz]        writes places/dry_river/plants.bin, leaves.webp and shade.webp

Run it again after every change of the land or of the sun. It takes about a minute, and less if it may keep the painted leaves in a file for
the next time. Delete that file after a change of leaves.py.

Horsetails (Equisetum) and conifers with scale leaves (Cheirolepidiaceae) are known from the area of Felch Quarry 1. Relatives of the ginkgo,
ferns, cycads and bennettites are known from the same rocks elsewhere in the region. Neither grass nor broad-leaved plants grew there yet.
Which of them stood on these banks, how large they were and their colors are chosen, for the end of a dry season.
"""

import sys
from pathlib import Path

import numpy as np
from scipy.interpolate import PchipInterpolator

import leaves
from land import FOLDER, SIZE, WATER, banks, edge, heights, mud, noise, pebbles, shore, step

sys.path.insert(1, str(Path(__file__).resolve().parents[1]))
from plantkit import place
from plantkit.forms import CARD, FAR, LEAF, WOOD, Dense, Plant, arch, fern, fork, frond, log, rolled, stick
from plantkit.paint import unit
from plantkit.place import Stand, sample


# ---------- forms ----------
def tree(seed, sheet, name, high, thick, bare, limbs, reach, rise, shape, twig=None, bough=None, bark="bark", spread=0.45, bend=0.09, crook=0.05,
         each=(3, 1.4, 0.7), top=0.93, levels=2, dead=0.0, habit=(0, 1)):  # fmt: skip
    """A tree with sky between its limbs. They begin at the height `bare`, are up to `reach` long, and rise by an angle from the first of `rise` to the last.

    shape says how long the limbs are from the lowest to the highest one. twig and bough are the pictures of its leaves and how long they are, for near and for far.
    each says how many of them a twig carries: near, farther away, and from about 80 m on. Limbs fork so many times, a share of them is dead, and habit says
    which variants of the pictures the tree has.
    """
    rng, plant, found = np.random.default_rng(seed), Plant(name, sheet), []
    z = np.array([-0.04, 0, 0.022, 0.06, 0.14, 0.27, 0.42, 0.58, 0.75, 0.9]) * top / 0.9 * high
    bent = np.cumsum(rng.normal(0, crook, (len(z), 2)) * np.diff(z, prepend=z[0])[:, None], axis=0)
    path, girth = (
        np.column_stack([bent, z]),
        thick * (1 - 0.88 * z.clip(0) / high) ** 0.9 + 0.55 * thick * np.exp(-z.clip(0) / (1.6 * thick)),
    )
    turns = rng.uniform(0, 6.3, 2)

    def wavy(i, a):
        return 1 + 0.15 * np.exp(-z[i].clip(0) / (3 * thick)) * (
            np.cos(3 * a + turns[0]) + 0.6 * np.cos(5 * a + turns[1])
        )

    def sway(p):
        return (
            0.045
            * step(p[..., 2], 0.25 * high, 1.1 * high)
            * (0.5 + 0.5 * step(np.linalg.norm(p[..., :2], axis=-1), 0.5, 0.4 * high))
        )

    plant.tube(path, girth, 9, bark, wavy=wavy, far=42, sway=sway(path), long=13)
    some = [1, 3, 5, 7, 9]
    plant.tube(path[some], girth[some], 5, bark, near=40, sway=sway(path[some]), long=13)
    trunk = lambda h: np.array([np.interp(h, z, path[:, k]) for k in range(3)])  # noqa: E731
    for k in range(limbs):
        u = (k + rng.uniform(0.15, 0.85)) / limbs
        h, turn, up = (
            bare + (top * high - bare) * u,
            2.4 * k + rng.normal(0, 0.35),
            np.interp(u, np.linspace(0, 1, len(rise)), rise) + rng.normal(0, 0.10),
        )
        long = reach * np.interp(u, np.linspace(0, 1, len(shape)), shape) * rng.uniform(0.78, 1.12)
        way = np.array([np.cos(turn) * np.cos(up), np.sin(turn) * np.cos(up), np.sin(up)])
        fork(rng, trunk(h), way, 0.50 * long, 0.10 * thick + 0.018 * long, levels, spread, found, bend)
    if twig and not dead:  # The trunk ends among leaves.
        fork(rng, path[-2], (0, 0, 1), 0.5 * reach * shape[-1], 0.10 * thick, levels, spread, found, bend)
    for level, stem, wide in found:
        begin, near, far = rng.uniform(), [0, 2, 3, 5], [0, 3, 5]
        if level == 2:
            plant.tube(stem[near], wide[near], 5, bark, far=30, sway=sway(stem[near]), start=begin)
            plant.tube(stem[far], wide[far], 3, bark, near=28, sway=sway(stem[far]), start=begin)
        elif level == 1:
            plant.tube(stem[far], wide[far], 3, bark, far=rng.uniform(24, 34), sway=sway(stem[far]), start=begin)
    level, limb = np.array([row[0] for row in found]), np.cumsum([row[0] == levels for row in found]) - 1
    bald = (rng.random(limb[-1] + 1) < (dead if twig else 1))[limb]
    for one, wide, near, far in ((1, 1.7, (23, 33), (90, FAR)), (0, 1.5, (0, 0), (15, 22))):
        stems, girths = (np.array([row[k] for row in found if row[0] == one]) for k in (1, 2))
        n = len(stems)
        last = np.where(
            bald[level == one], 90, rng.uniform(*far, n)
        )  # Twigs without leaves are seen from farther away.
        plant.ribbon(
            stems[:, 0],
            stems[:, 5],
            wide * girths[:, 1],
            bark,
            rng.uniform(*near, n),
            last,
            sway(stems[:, 5]),
            (0.1, 0.4),
            WOOD,
        )
    if not twig:
        return plant
    # Each limb carries its own cloud of leaves. The cards are lit like that cloud and like the whole crown.
    last = (level == 0) & ~bald
    twigs, own = np.array([row[1] for row, leafs in zip(found, last) if leafs]), limb[last]
    ends = twigs[:, 2:].reshape(-1, 3)
    middle, size = np.append(np.median(ends[:, :2], 0), np.percentile(ends[:, 2], 30)), ends.std(0) * 2 + 0.6
    clouds = np.array(
        [twigs[own == k, 2:].reshape(-1, 3).mean(0) if (own == k).any() else (0, 0, 0) for k in range(limb[-1] + 1)]
    ) - (0, 0, 0.35)

    def leafy(picture, base, along, whose, near, far, slim=0.72):
        n, long = len(base), np.linalg.norm(along, axis=1)
        names = [f"{picture} {k}" for k in rng.choice(habit, n)]
        across = rolled(rng, along, long * slim * rng.uniform(0.9, 1.1, n))
        plant.cards(names, base, along, across, np.zeros((n, 3)), near, far)
        part = plant.parts[-1]
        p = part[1]
        out = 0.55 * unit((p - middle) / size**2) + 0.75 * unit(p - clouds[whose][:, None])
        plant.parts[-1] = (
            *part[:2],
            unit(out + rng.normal(0, 0.22, (n, 1, 3)) + (0, 0, 0.15)),
            *part[3:6],
            sway(p),
            part[7],
        )

    picture, long = twig
    stems, whose = np.repeat(twigs, each[0], 0), np.repeat(own, each[0])
    n = len(stems)
    along = unit(unit(stems[:, 5] - stems[:, 0]) + rng.normal(0, 0.30, (n, 3))) * long * rng.uniform(0.82, 1.15, (n, 1))
    base = stems[:, 0] + (stems[:, 5] - stems[:, 0]) * rng.uniform(0.05, 0.6, (n, 1))
    base[:: each[0]] = (stems[:, 5] - 0.4 * along)[:: each[0]]  # One of them hides the end of the twig.
    leafy(picture, base, along, whose, 0, rng.uniform(15, 23, n))
    picture, long = bough
    for share, more, near, far in ((each[1], 1.0, (13, 21), (74, 92)), (each[2], 1.3, (72, 90), (FAR, FAR))):
        some = np.arange(0, len(twigs), 1 / share).astype(int)
        stems, whose, n = twigs[some], own[some], len(some)
        # It begins where the twig does and stands out over its end. The highest twigs are short, and so are the boughs there.
        reaches = (
            (1.8 * np.linalg.norm(stems[:, 5] - stems[:, 0], axis=1)).clip(0.72 * long, 1.25 * long)
            * more
            * rng.uniform(0.88, 1.12, n)
        )
        along = unit(unit(stems[:, 5] - stems[:, 0]) + rng.normal(0, 0.18, (n, 3))) * reaches[:, None]
        leafy(picture, stems[:, 0], along, whose, rng.uniform(*near, n), rng.uniform(*far, n), 0.64)
    area = len(twigs) * each[0] * 0.72 * twig[1] ** 2 * 0.25
    cloud = ends[rng.integers(0, len(ends), 7000)] + rng.normal(0, 0.35, (7000, 3))
    plant.shaded(Dense(cloud, area / 7000, 0.4, 0.9), 0.9, 0.06)
    return plant


def conifer(seed, sheet, high, thick, bare, limbs, reach, rise, shape, leafy=1.0, **more):
    """A conifer whose leaves lie on its shoots like scales. leafy says how large the ends of its branches are."""
    return tree(
        seed,
        sheet,
        "conifer",
        high,
        thick,
        bare,
        limbs,
        reach,
        rise,
        shape,
        ("spray", 1.10 * leafy),
        ("bough", 2.0 * leafy),
        **more,
    )


def ginkgo(seed, sheet, high, thick, bare, limbs, reach, rise, shape, **more):
    """A ginkgo that turns yellow. Its limbs rise steeply, and each carries its leaves in clusters all along it."""
    more = {"spread": 0.36, "bend": 0.06, "each": (2, 1.0, 0.5)} | more
    return tree(
        seed,
        sheet,
        "ginkgo",
        high,
        thick,
        bare,
        limbs,
        reach,
        rise,
        shape,
        ("ginkgo twig", 1.35),
        ("ginkgo bough", 2.6),
        **more,
    )


def horsetails(seed, sheet, count, wide, tall, skins, card, broken=0.0, cones=0.0, thin=1.0):
    """A clump of horsetails: thin upright stems without leaves. broken says how many of them are bent at a joint or lie on the ground."""
    rng, plant = np.random.default_rng(seed), Plant("horsetails", sheet)
    for k in range(count):
        turn, r, thick = rng.uniform(0, 6.3), wide * rng.random() ** 0.6, thin * rng.uniform(0.0056, 0.0088)
        long, tilt = (
            tall[0] + (tall[1] - tall[0]) * rng.random() * (1 - 0.4 * r / wide),
            0.11 * r / wide + abs(rng.normal(0, 0.04)),
        )
        foot, (away, bow) = np.array([r * np.cos(turn), r * np.sin(turn), -0.02]), turn + rng.normal(0, 0.7, 2)
        out, side = (np.array([np.cos(a), np.sin(a), 0]) for a in (away, bow))
        t, skin = np.array([[0], [0.5], [1]]), skins[k % len(skins)]
        path = foot + long * (
            (np.array([0, 0, np.cos(tilt)]) + out * np.sin(tilt)) * t + side * rng.uniform(0, 0.10) * t**2
        )
        path[0, 2] -= 0.06  # The net that draws the ground does not follow every hollow. Nothing may float above it.
        parts, swap, gone = [path], rng.uniform(5, 8), rng.uniform(13, 19)
        if rng.random() < broken:
            snap = rng.uniform(0.10, 0.65) * long
            knee = foot + (path[2] - foot) * snap / long
            # The broken end hangs until it lies on the ground.
            tip = (
                knee + out * (long - snap) * 0.93 + (0, 0, max(-knee[2] + 0.008, -(long - snap) * rng.uniform(0.3, 1)))
            )
            parts = [np.array([path[0], knee]), np.array([knee, tip])]
        for path in parts:
            begin, sway = rng.uniform(), 0.018 * (path[:, 2].clip(0) / 0.8) ** 1.5
            plant.tube(
                path, thick * np.linspace(1, 0.72, len(path)), 3, skin, far=swap, sway=sway, long=2.2, start=begin
            )
            plant.parts[-1] = (
                np.full(len(plant.parts[-1][0]), LEAF),
                *plant.parts[-1][1:],
            )  # Light shines through them, as through a leaf.
            much = 0.8 * np.linalg.norm(path[-1] - path[0]) / 2.2
            plant.ribbon(
                path[:1], path[-1:], 2.1 * thick, skin, swap - 0.5, gone, sway[-1:], (0.6 * begin, 0.6 * begin + much)
            )
        if len(parts) == 1 and rng.random() < cones:
            way = unit(path[2] - path[1])
            plant.tube(
                path[2] + way * np.array([[0], [0.008], [0.022], [0.032]]),
                thick * np.array([0.9, 1.7, 1.5, 0.2]),
                4,
                "bark",
                far=9,
                sway=sway[-1],
                long=0.5,
            )
    # Farther away, the whole clump is a picture that stands there three times, each turned another way.
    turn = np.arange(3) * np.pi / 3 + rng.uniform(0, 1)
    across, base = np.column_stack([np.cos(turn), np.sin(turn), 0 * turn]) * 3.0 * wide, np.tile((0, 0, -0.08), (3, 1))
    along = np.tile((0, 0, 1.06 * tall[1] + 0.06), (3, 1))
    corners = np.stack([base - across / 2, base + across / 2, base + along - across / 2, base + along + across / 2], 1)
    spots, near = np.tile(sheet.corners(card), (3, 1, 1)), rng.uniform(12, 17, 3)
    plant.add(CARD, corners, np.tile((0, 0, 1.0), (3, 1)), spots, near, (45, 90, 90), np.array([0, 0, 1, 1]) * 0.018)
    plant.shaded(
        lambda p: 0.40 + 0.60 * step(p[:, 2], 0, 0.5 * tall[1])
    )  # Between the stems it gets darker toward the ground.
    return plant


def cycad(seed, sheet, tall, thick, count, long, rise=(82, 2), dead=6):
    """A cycad or a bennettite: a short thick trunk that is covered with the feet of its old leaves, and stiff straight leaves that stand out from it.

    A few dead ones hang below.
    """
    rng, plant = np.random.default_rng(seed), Plant("cycad", sheet)
    z, r = (
        np.array([-0.15, 0.0, 0.25, 0.5, 0.75, 0.92, 1.0]) * tall,
        thick * np.array([0.86, 0.92, 1.0, 1.0, 0.94, 0.74, 0.30]),
    )
    plant.tube(np.column_stack([0 * z, 0 * z, z]), 0.9 * r, 9, "bark", long=3.0, far=70)
    n = int(
        1300 * tall * thick
    )  # The feet of old leaves point up and out all around the trunk, each in the gap between two others.
    k = np.arange(n)
    high, turn = tall * (0.01 + 0.95 * (k + 0.5) / n), 2.39996 * k + rng.normal(0, 0.10, n)
    out = np.column_stack([np.cos(turn), np.sin(turn), 0 * turn])
    base = out * np.interp(high, z, 0.80 * r)[:, None] + (0, 0, 1.0) * high[:, None]
    along = unit(out + (0, 0, 1.0) * rng.uniform(0.7, 1.7, (n, 1))) * rng.uniform(0.09, 0.15, (n, 1))
    across = np.column_stack([-out[:, 1], out[:, 0], 0 * turn]) * rng.uniform(0.07, 0.10, (n, 1))
    plant.folded(
        ["leaf foot"] * n,
        base,
        along,
        across,
        out * 0.012,
        far=np.where(k % 2, 26, 62),
        shade=rng.uniform(0.55, 1.0, (n, 1)),
    )
    plant.parts[-1] = (np.full(n, WOOD), *plant.parts[-1][1:])
    for k in range(count + dead):
        u, brown = (
            min(k / count, 1),
            k >= count,
        )  # The youngest leaves stand upright in the middle, the oldest lie flat.
        turn, reach = (
            2.4 * k + rng.normal(0, 0.15),
            rng.uniform(*long) * (0.72 + 0.28 * np.sin(np.pi * min(0.25 + 0.6 * u, 1))),
        )
        up = -rng.uniform(20, 55) if brown else rise[0] + (rise[1] - rise[0]) * u**0.8 + rng.normal(0, 5)
        spine, along, out = arch(turn, reach, up, rng.uniform(14, 40) if brown else rng.uniform(2, 12))
        across = unit(np.array([-out[1], out[0], 0]) + rng.normal(0, 0.14, 3))
        spine = spine + out * thick * (0.15 + 0.60 * u) + (0, 0, tall * (0.99 - 0.12 * u))
        spine[:, 2] = spine[:, 2].clip(0.02)
        swap, last = rng.uniform(14, 20), rng.uniform(32, 44)
        seen = [([0, 30], 1.0, last - 1, rng.uniform(62, 74) if k % 2 else 95, False)]
        seen += [([0, 10, 20, 30], 1.0, 0, swap + 1, True), ([0, 15, 30], 1.0, swap - 1, last + 1, True)]
        look, half, hang = ("dead leaf", 0.108, 0.5) if brown else ("stiff leaf", 0.135, -0.42)
        frond(plant, look, spine, along, across, half * reach, seen, hang, 0.010, 0.45)
    at = np.concatenate([part[1].reshape(-1, 3) for part in plant.parts if part[4][0] == 0])
    plant.shaded(Dense(at, 0.0016, 0.10, 0.8), 0.7, 0.30)
    return plant


def drift(seed, sheet, long):
    """A forked trunk that the river has left behind, bleached and worn round. Its foot lies in the sand. It lies along x."""
    rng, plant = np.random.default_rng(seed), log(seed, sheet, long, "bleached", 38, True, 0.30, 0.95)
    thick, t = 0.052 * long, np.linspace(0, 1, 9)
    limb = np.column_stack(
        [(0.02 + 0.33 * t) * long, 0.20 * long * t**0.85, (0.62 - 0.30 * t + 0.10 * np.sin(5 * t)) * thick]
    )
    plant.tube(
        limb,
        thick * np.array([0.66, 0.60, 0.54, 0.50, 0.46, 0.43, 0.38, 0.24, 0.01]),
        10,
        "bleached",
        far=80,
        long=4.0,
        blunt=True,
    )
    for k in (2, 4, 5):
        way = unit(np.array([0.7, 0.7, 0.3]) + rng.normal(0, 0.6, 3)) * (1, 1, 0.7)
        stub = limb[k] + way * thick * rng.uniform(0.8, 1.7) * np.array([[0.25], [0.6], [0.95], [1]])
        plant.tube(stub, thick * np.array([0.20, 0.15, 0.12, 0.01]), 5, "bleached", far=45, long=3.0, blunt=True)
    return plant


def bones(seed, sheet):
    """What is left of a sauropod: a thigh bone 1.6 long and a few broken ribs, half buried in the sand."""
    rng, plant = np.random.default_rng(seed), Plant("bones", sheet)
    # One end carries the head on its side, the other one two round knuckles. Both are wider than they are thick.
    known = np.array([(-0.82, 0.0005), (-0.80, 0.055), (-0.755, 0.105), (-0.68, 0.130), (-0.52, 0.105), (-0.25, 0.080), (0.05, 0.072), (0.35, 0.080), (0.55, 0.112),
                      (0.67, 0.140), (0.745, 0.120), (0.79, 0.070), (0.81, 0.0005)])  # fmt: skip
    x = np.interp(np.linspace(0, 12, 28), np.arange(13), known[:, 0])
    aside, wide = np.interp(x, (-0.8, -0.6, 0.6, 0.8), (0.07, 0, 0, 0)), PchipInterpolator(*known.T)(x)
    ends = lambda i, a: np.hypot(np.cos(a), 0.62 * np.sin(a)) * (1.18 + 0.16 * step(x[i], 0.5, 0.72) * np.cos(2 * a))  # noqa: E731
    plant.tube(np.column_stack([x, aside, 0.045 + 0.05 * x]), 1.25 * wide, 14, "bone", wavy=ends, long=6.0, blunt=True)
    for k in range(6):
        big, stop = (
            rng.uniform(0.66, 0.90) * (1 - 0.05 * k),
            rng.uniform(1.0, 2.0) if k % 3 else rng.uniform(0.35, 0.65),
        )
        a = np.r_[np.linspace(-0.25, stop, 7), stop + 0.01]
        rib = np.column_stack(
            [0.75 + 0.25 * k + 0.12 * a + rng.normal(0, 0.03), 0.85 + big * (1 - np.cos(a)), big * np.sin(a)]
        )
        flat = lambda i, a: 1 + 0.35 * np.cos(2 * a)  # noqa: E731
        plant.tube(
            rib, 0.032 * np.r_[np.linspace(1, 0.55, 7), 0.05], 6, "bone", wavy=flat, long=6.0, start=rng.uniform()
        )
    return plant


def carpet(name, sheet):
    """Fallen leaves of a ginkgo, 1.3 across. They lie flat, just above the highest place of the ground there."""
    plant = Plant("fallen leaves", sheet)
    corners = np.array([[(-0.65, -0.65, 0.07), (0.65, -0.65, 0.07), (-0.65, 0.65, 0.07), (0.65, 0.65, 0.07)]])
    plant.add(LEAF, corners, np.array([(0, 0, 1.0)]), sheet.corners(name)[None], far=60)
    return plant


def kinds(sheet):
    """Every plant that is used, with the sort it belongs to."""
    green, straw = ("green cane",), ("straw cane",)
    return [
        (
            "conifer",
            conifer(3, sheet, 14.0, 0.29, 4.6, 13, 5.2, (0.05, 0.35, 0.95), (0.75, 1.0, 0.95, 0.6), crook=0.07),
        ),
        ("conifer", conifer(4, sheet, 15.5, 0.31, 3.4, 16, 4.8, (-0.10, 0.25, 0.9), (0.95, 1.0, 0.7, 0.35))),
        (
            "conifer",
            conifer(
                6,
                sheet,
                12.0,
                0.28,
                4.4,
                12,
                6.0,
                (0.05, 0.25, 0.60),
                (0.6, 0.9, 1.05, 0.9),
                crook=0.10,
                top=0.82,
                habit=(0,),
            ),
        ),
        (
            "conifer",
            conifer(
                11,
                sheet,
                17.5,
                0.25,
                5.5,
                26,
                2.6,
                (-0.30, 0.0, 0.75),
                (0.75, 1.0, 0.85, 0.4),
                crook=0.03,
                levels=1,
                habit=(1,),
            ),
        ),
        (
            "conifer",
            conifer(
                13,
                sheet,
                12.5,
                0.31,
                3.6,
                11,
                4.4,
                (0.0, 0.35, 0.9),
                (0.8, 1.0, 0.8, 0.5),
                crook=0.09,
                top=0.84,
                dead=0.55,
                habit=(0,),
            ),
        ),
        (
            "young conifer",
            conifer(
                15,
                sheet,
                6.0,
                0.09,
                0.45,
                30,
                2.0,
                (-0.10, 0.12, 0.65),
                (1.0, 0.74, 0.44, 0.12),
                0.55,
                crook=0.02,
                levels=1,
                each=(2, 1.3, 0.6),
            ),
        ),
        ("ginkgo", ginkgo(5, sheet, 9.5, 0.21, 2.0, 12, 4.4, (0.55, 0.85, 1.25), (0.8, 1.0, 0.75, 0.45))),
        ("ginkgo", ginkgo(7, sheet, 8.0, 0.17, 1.4, 10, 3.9, (0.70, 1.0, 1.30), (0.9, 1.0, 0.8, 0.5))),
        (
            "snag",
            tree(
                9,
                sheet,
                "dead tree",
                10.5,
                0.27,
                2.6,
                9,
                3.0,
                (0.1, 0.4, 0.9),
                (0.7, 1.0, 0.7, 0.4),
                bark="bleached",
                crook=0.08,
                top=0.80,
            ),
        ),
        ("green horsetails", horsetails(1, sheet, 36, 0.30, (0.45, 0.90), green, "green reeds", 0.03, 0.25)),
        ("green horsetails", horsetails(2, sheet, 24, 0.24, (0.35, 0.74), green, "green reeds", 0.05, 0.15)),
        ("low horsetails", horsetails(3, sheet, 28, 0.30, (0.12, 0.36), green, "green reeds", 0.05, thin=0.8)),
        ("mixed horsetails", horsetails(4, sheet, 26, 0.30, (0.30, 0.78), green + straw + green, "mixed reeds", 0.25)),
        ("dry horsetails", horsetails(5, sheet, 24, 0.32, (0.30, 0.80), straw, "straw reeds", 0.50)),
        ("dry low horsetails", horsetails(6, sheet, 22, 0.32, (0.12, 0.36), straw, "straw reeds", 0.60, thin=0.8)),
        (
            "fern",
            fern(
                1,
                sheet,
                (12, 16),
                (0.42, 0.62),
                (35, 72),
                (50, 100),
                ("dry frond 0", "dry frond 1"),
                0.44,
                0.0003,
                (100, 120),
            ),
        ),
        (
            "fern",
            fern(
                2,
                sheet,
                (10, 14),
                (0.32, 0.54),
                (15, 60),
                (35, 95),
                ("dry frond 1", "dry frond 0"),
                0.40,
                0.0003,
                (100, 120),
            ),
        ),
        ("cycad", cycad(1, sheet, 0.40, 0.25, 32, (0.85, 1.10), dead=4)),
        ("cycad", cycad(2, sheet, 0.75, 0.22, 27, (0.75, 1.00), (80, 6), 5)),
        ("log", drift(1, sheet, 5.0)),
        ("log", log(2, sheet, 3.6, "bleached", 38, True, 0.15, 0.7)),
        ("stick", stick(1, sheet, "bleached", 0.9)),
        ("stick", stick(2, sheet, "bleached", 0.9)),
        ("carpet", carpet("carpet", sheet)),
        ("bones", bones(1, sheet)),
    ]


# ---------- where they stand ----------
#: The first plants of kinds() are trees. In the tables below each has a letter: conifers with a wide (A), a pointed (B) and a flat crown (C),
#: a slender one (T), a half dead one (H) and a young one (Y), two ginkgos (G, F), and a dead tree (D).
LETTERS = "ABCTHYGFD"
#: The bank behind the animal as visitors see it at first: the tree, then x, z and size. The groups leave the sky free around the head of the animal and between them.
FIRST = (
    ("A", -7.4, 39.8, 1.10),
    ("Y", -24.6, 36.6, 0.85), ("C", -30.0, 41.4, 1.00), ("G", -31.2, 36.2, 1.00),
    ("B", -42.0, 41.6, 0.86), ("F", -46.8, 44.6, 1.00),
    ("T", -57.0, 45.8, 1.05),
    ("Y", -67.0, 42.6, 1.00), ("A", -70.2, 42.4, 0.95), ("H", -74.4, 40.4, 1.00),
    ("B", -86.0, 36.6, 1.00), ("G", -89.8, 36.4, 0.95),
    ("T", -28.5, 74.0, 1.10),
)  # fmt: skip
#: All others: on which bank (1 is the right one), where along it a group begins, how far behind the edge of the bank it stands, and its trees.
GROVES = (
    (1, 4, 4, "BY"), (1, 14, 6, "D"), (1, 25, 4, "AGY"), (1, 40, 5, "T"), (1, 51, 4, "CFY"), (1, 15, 24, "AF"), (1, 45, 27, "C"),
    (-1, -74, 4, "GAY"), (-1, -54, 4, "H"), (-1, -43, 4, "BC"), (-1, -24, 6, "T"), (-1, -12, 4, "FYA"), (-1, 8, 4, "CGYB"), (-1, 23, 7, "D"), (-1, 43, 4, "BF"),
    (-1, 61, 5, "AY"), (-1, -62, 22, "C"), (-1, -8, 24, "GB"), (-1, 50, 21, "T"),
)  # fmt: skip


def standing(land, sorts):
    """A loose line of trees on both banks, horsetails at the last water, and driftwood on the bars."""
    stand = Stand(land, WATER)
    number = lambda *names: [k for k, (sort, _) in enumerate(sorts) if sort in names]  # noqa: E731
    fields = {
        "far": edge(),
        "wet": shore(),
        "mud": mud(),
        "stones": pebbles(),
        "patches": noise(2.2, 103) + 0.7 * noise(8, 104),
    }
    at = lambda name, x, z: sample(fields[name], x, z)  # noqa: E731

    for letter, *spot in FIRST:
        stand.put([LETTERS.index(letter)], [spot], 1.6)
    lines = banks()
    for side, x, beyond, letters in GROVES:
        for k, letter in enumerate(letters):
            x += stand.rng.uniform(3.0, 5.0) if k else 0
            z = lines[0 if side > 0 else 1][int((x + SIZE / 2) / SIZE * len(land)) % len(land)] + side * (
                beyond + stand.rng.uniform(-1.5, 3.0)
            )
            size = stand.rng.uniform(0.72, 1.02) if k else stand.rng.uniform(0.92, 1.12)
            stand.put([LETTERS.index(letter)], [(x, z, size)], 1.6)
    trees = stand.feet.copy()
    stand.feet[:, 2] *= 0.35  # Small plants may stand close to a trunk.
    young = lambda x, z: 0.03 * step(at("far", x, z), 1.2, 3) * (1 - 0.8 * step(at("far", x, z), 12, 22))  # noqa: E731
    stiff = lambda x, z: 0.06 * step(at("far", x, z), 0.8, 1.6) * (1 - 0.92 * step(at("far", x, z), 5, 13))  # noqa: E731
    stand.strew(2500, number("young conifer"), young, lambda x, z, r: 0.35 + 0.45 * r, 9.0, 0.8, 0.02)
    stand.strew(1500, number("cycad"), stiff, lambda x, z, r: 0.75 + 0.45 * r, 9.0, 0.6, 0.02)
    # Under the ginkgos lie their leaves.
    under = [(x + r * np.cos(a), z + r * np.sin(a), s) for sort, x, _, z, _, size, _ in stand.rows if sorts[sort][0] == "ginkgo"
             for r, a, s in zip(stand.rng.uniform(0.4, 3.4, 8), stand.rng.uniform(0, 6.3, 8), stand.rng.uniform(0.7, 1.15, 8))]  # fmt: skip
    stand.put(number("carpet"), [spot for spot in under if at("far", *np.reshape(spot[:2], (2, 1)))[0] > 0.8], 0)

    # What the rain has washed out of the gullies lies in front of them.
    stand.put(number("log")[:1], ((-7.6, 30.6, 0.95), (27.0, -41.6, 1.05)), 1.8)
    stand.put(number("stick"), ((-5.2, 29.4, 1.6), (-9.8, 29.0, 1.9), (30.0, -40.8, 1.8), (25.6, -39.6, 1.5)), 0.25)
    # In the dry channel behind the animal, something large has died long ago.
    stand.put(number("bones"), ((-6.2, 20.4, 1.0),), 1.6)
    stand.rows[-1] = (*stand.rows[-1][:4], 0.005, *stand.rows[-1][5:])  # Visitors look at the thigh bone from its side.
    # Driftwood lies on the bars.
    bar = lambda x, z: step(sample(land, x, z), 0.04, 0.10) * step(-at("far", x, z), 3.5, 5)  # noqa: E731
    stand.strew(
        900, number("log"), lambda x, z: 0.6 * bar(x, z), lambda x, z, r: 0.70 + 0.45 * r, 24, 1.8, 0.09, 0.05, 4.8, 0.6
    )
    stand.strew(
        2600,
        number("stick"),
        lambda x, z: 0.30 * bar(x, z) * (0.3 + at("stones", x, z)),
        lambda x, z, r: 0.7 + 1.6 * r**2,
        1.6,
        0.25,
        0.0,
        0.04,
        4.4,
        0.4,
    )

    # Horsetails. Where visitors look at first, they stay so low that they never hide a foot of the animal, and leave the first pool open, which mirrors it.
    low = lambda x, z: (np.asarray(z) < 0) & (np.abs(z) < 7.4)  # noqa: E731

    def open_pool(x, z):
        return step(x, -3, -1) * (1 - step(x, 8, 10)) * step(-np.asarray(z), 3, 4) * (1 - step(-np.asarray(z), 9, 11))

    def green(x, z):
        away = at("wet", x, z)
        return (
            step(away, -0.32, -0.08)
            * (1 - step(away, 0.5, 1.3))
            * step(at("patches", x, z), -0.2, 0.6)
            * (1 - 0.95 * open_pool(x, z))
        )

    def dry(x, z):
        away = at("wet", x, z)
        near = step(away, 0.5, 1.4) * (1 - step(away, 3.0, 6.5)) * step(at("mud", x, z), 0.15, 0.4)
        return near * step(at("patches", x, z), 0.1, 1.1) * (1 - 0.92 * open_pool(x, z))

    def old(x, z):
        return (
            0.30 * step(at("mud", x, z), 0.12, 0.35) * step(at("wet", x, z), 5, 8) * step(at("patches", x, z), 0.7, 1.6)
        )

    size = lambda x, z, r: 0.75 + 0.40 * r  # noqa: E731
    stand.strew(
        120000,
        number("green horsetails"),
        lambda x, z: green(x, z) * ~low(x, z),
        size,
        0.42,
        0.15,
        0.0,
        -0.07,
        4.4,
        0.3,
    )
    stand.strew(
        60000, number("low horsetails"), lambda x, z: green(x, z) * low(x, z), size, 0.50, 0.15, 0.0, -0.05, 4.4, 0.3
    )
    stand.strew(
        40000,
        number("mixed horsetails"),
        lambda x, z: (0.30 * green(x, z) + 0.15 * dry(x, z)) * ~low(x, z),
        size,
        0.60,
        0.15,
        0.0,
        -0.03,
        4.4,
        0.3,
    )
    stand.strew(
        40000,
        number("dry horsetails"),
        lambda x, z: (0.45 * dry(x, z) + old(x, z)) * ~low(x, z),
        size,
        0.60,
        0.15,
        0.0,
        0.01,
        4.4,
        0.3,
    )
    stand.strew(
        40000,
        number("dry low horsetails"),
        lambda x, z: (0.30 * dry(x, z) + old(x, z)) * np.where(low(x, z), 1.0, 0.4),
        size,
        0.65,
        0.15,
        0.0,
        0.01,
        4.4,
        0.3,
    )

    # Dry ferns: in the shade at the foot of the banks, more of them on the left, under the trees, and some along the edge of the plain.
    def shady(x, z):
        beyond = at("far", x, z)
        dx, dz = (
            np.abs((np.asarray(a)[:, None] - trees[None, :, k] + SIZE / 2) % SIZE - SIZE / 2)
            for a, k in ((x, 0), (z, 1))
        )
        below = 1 - step(np.hypot(dx, dz).min(1), 1.0, 3.6)
        foot = step(beyond, -3.8, -2.6) * (1 - step(beyond, -1.3, -0.9)) * np.where(np.asarray(z) < 0, 0.9, 0.45)
        return foot + step(beyond, 1.0, 1.6) * (0.25 * below + 0.20 * (1 - step(beyond, 2.5, 6)))

    stand.strew(
        20000,
        number("fern"),
        lambda x, z: shady(x, z) * step(at("patches", x, z), -0.3, 0.5),
        lambda x, z, r: 0.60 + 0.60 * r,
        0.44,
        0.15,
        0.02,
    )
    # The river has laid its driftwood along its way.
    lies, half = set(number("log")), lambda turn: np.round(2 * turn) / 2
    return [
        (row[0], *row[1:4], (half(row[4]) + 0.44 * (row[4] - half(row[4]))) % 1, *row[5:]) if row[0] in lies else row
        for row in stand.rows
    ]


if __name__ == "__main__":
    place.write(
        FOLDER,
        leaves.pictures,
        kinds,
        heights(),
        standing,
        ("conifer", "young conifer", "ginkgo", "snag"),
        *sys.argv[1:2],
        lifted=True,
        least=0.4,
    )
