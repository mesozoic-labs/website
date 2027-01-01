"""The lie of the land of the dry river: a square of 160 m that repeats without a seam in both directions.

    python tools/dry_river/land.py         writes land.webp and covers.webp into places/dry_river

The place is Felch Quarry 1 in Garden Park, Colorado: Morrison Formation, Late Jurassic, about 150 million years old. Known are the
sand river, the drought and the mud in which animals got stuck. How wide the bed is, where its last pools lie, how high its banks
stand and where its pebbles lie is chosen, at the end of a dry season.

The river ran along x. So does the animal, over z = 0, where the sand is level and lies at height 0. Everything is in metres. Other tools
import heights() to put things on the ground, shore() and edge() to know how far the water and the plain are, mud() and pebbles() to know
what lies there, and noise() for patterns that repeat with the land.
"""

from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy.interpolate import CubicSpline
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree

SIZE, POINTS = 160.0, 1024
#: The level of the water, and the heights that the lowest and the highest step in the picture stand for.
WATER, LOW, HIGH = -0.10, -0.30, 2.50
FOLDER = Path(__file__).resolve().parents[2] / "places" / "dry_river"

#: Channels set by hand: places (x, z) in their middle, then the pools that are left in them (x, half the length), how far the bottom lies below
#: the bars where it is dry, and how wide they are. The first one is the deepest. It runs on the left of the animal, where one looks from at first.
CHANNELS = (
    (((-73, -7.6), (-60, -6.2), (-46, -7.9), (-33, -6.0), (-20, -7.9), (-8, -7.0), (3, -5.6), (15, -6.0), (27, -8.2), (40, -6.0), (54, -7.9), (67, -5.9)),
     ((3.0, 9.5), (31.0, 8.5), (54.0, 5.0), (-67.0, 9.0), (-42.0, 6.5), (-21.5, 3.0)), 0.060, 1.20),
    (((-70, 17.0), (-50, 13.4), (-30, 15.6), (-10, 19.4), (12, 16.2), (35, 12.4), (58, 16.8)),
     ((-28.0, 9.5), (47.0, 7.0)), 0.055, 1.30),
    (((-66, -27.0), (-44, -21.6), (-22, -26.0), (0, -30.4), (24, -25.0), (47, -21.0), (64, -25.0)),
     ((9.0, 10.5), (-53.0, 6.0)), 0.060, 1.35),
    (((-72, 29.0), (-48, 26.0), (-25, 29.6), (0, 26.6), (25, 29.2), (52, 25.6)),
     ((-58.0, 7.0), (21.0, 6.5)), 0.070, 1.25),
    (((-60, -40.0), (-30, -37.5), (0, -40.0), (30, -36.5), (60, -40.5)), ((38.0, 6.5),), 0.070, 1.30),
)  # fmt: skip


#: The banks on the right and on the left, set by hand: x, how far their edge is, and how high the plain stands there. Where the river has come nearest,
#: it has cut into higher ground. Then the places where they have slumped into a ramp: x and half the length.
RIGHT = (
    (-74, 34.5, 1.50),
    (-58, 40.0, 1.10),
    (-41, 37.0, 1.50),
    (-24, 32.0, 1.90),
    (-7, 34.5, 1.70),
    (10, 39.0, 1.25),
    (27, 41.5, 1.00),
    (45, 37.0, 1.45),
    (62, 32.0, 1.85),
)
LEFT = (
    (-70, 50.5, 1.05),
    (-52, 46.0, 1.55),
    (-34, 45.0, 1.85),
    (-15, 48.5, 1.40),
    (4, 51.0, 1.05),
    (22, 47.5, 1.50),
    (40, 45.0, 1.90),
    (59, 48.0, 1.45),
    (75, 51.0, 1.10),
)
SLUMPS = (((-49, 7.0), (36, 5.0)), ((-22, 6.0), (63, 7.5)))
#: Gullies that the rain on the plain has cut into the banks: places from the mouth to the head.
GULLIES = (
    ((-9.0, 31.5), (-9.4, 36.5), (-12.0, 41.5), (-16.5, 45.5), (-19.0, 50.0)),
    ((29.0, -43.5), (29.8, -48.5), (33.0, -53.0), (38.0, -56.5)),
)

#: Tongues of pebbles set by hand: the middle (x, z), half the length and half the width, and the turn in degrees. More of them lie where chance has put them.
TONGUES = (
    (-9.5, 5.6, 4.6, 1.1, -7), (4.5, 9.5, 3.4, 0.8, 6), (22.0, 5.0, 3.8, 0.9, -4), (13.0, -9.2, 3.0, 0.8, 9), (66.0, 7.4, 4.4, 1.2, 5), (-36.0, -10.6, 3.6, 0.9, -8),
    (-10.0, 30.0, 3.4, 1.5, 12), (28.0, -42.0, 3.2, 1.5, -10),
)  # fmt: skip


def noise(long, seed, points=POINTS, size=SIZE, slope=1.6, stretch=1.0):
    """Smooth hills about so many metres long, with finer ones on them, and `stretch` times as long along x. Their mean is 0 and their spread 1."""
    full = max(points, POINTS)  # A coarser grid shows the same hills.
    k = np.fft.fftfreq(full, 1 / full)
    waves = np.hypot(k[:, None], k[None, :] * stretch) * long / size
    waves[0, 0] = 1
    strength = np.where(waves < 1, waves**2, waves**-slope) * np.exp(-((waves / 14) ** 2))
    rough = np.fft.fft2(np.random.default_rng(seed).normal(size=(full, full))) * strength
    rough[0, 0] = 0
    hills = np.fft.ifft2(rough).real
    return (hills / hills.std()).reshape(points, full // points, points, full // points).mean((1, 3))


def winding(long, seed, points=POINTS, slope=3.0):
    """A line that winds along x, with bends about so many metres long. Its mean is 0 and its spread 1."""
    full = max(points, POINTS)
    waves = np.abs(np.fft.fftfreq(full, 1 / full)) * long / SIZE
    waves[0] = 1
    strength = np.where(waves < 1, waves**2, waves**-slope)
    strength[0] = 0
    line = np.fft.ifft(np.fft.fft(np.random.default_rng(seed).normal(size=full)) * strength).real
    return (line / line.std()).reshape(points, -1).mean(1)


def step(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grid(points=POINTS, size=SIZE):
    """x and z of every point: rows go along z, columns along x."""
    at = (np.arange(points) + 0.5) / points * size - size / 2
    return np.meshgrid(at, at)


def lane(z):
    """1 where the animal at 0 and the robot at its left, at about -2, walk. 0 where the land is free to rise."""
    return 1 - step(np.abs(z + 0.5), 2.4, 4.2)


def bites(seed, points):
    """How far the river has bitten into its bank along x: one arc beside the other, with a sharp point between them."""
    rng = np.random.default_rng(seed)
    wide = rng.uniform(7, 19, 12)
    ends = np.r_[0, np.cumsum(wide / wide.sum() * SIZE)]
    x = (np.arange(points) + 0.5) / points * SIZE
    k = np.searchsorted(ends, x, "right") - 1
    t = (x - ends[k]) / (ends[k + 1] - ends[k])
    return 4 * t * (1 - t) * (ends[k + 1] - ends[k]) * rng.uniform(0.07, 0.15, 12)[k]


def along(table, column, points=POINTS):
    """One column of a table that is set by hand, for every x. It goes on smoothly where the land repeats."""
    table = np.array(table, float)
    line = CubicSpline(
        np.r_[table[:, 0], table[0, 0] + SIZE], np.r_[table[:, column], table[0, column]], bc_type="periodic"
    )
    return line((np.arange(points) + 0.5) / points * SIZE - SIZE / 2)


@lru_cache
def banks(points=POINTS):
    """Where the plain begins on the right and on the left of the animal, and over how many metres the land rises there, for every x. The gullies are not in it."""
    x = (np.arange(points) + 0.5) / points * SIZE - SIZE / 2
    lines, rises = [], []
    for side, (table, slumps) in enumerate(zip((RIGHT, LEFT), SLUMPS)):
        slumped = sum(
            step(-np.abs((x - middle + SIZE / 2) % SIZE - SIZE / 2) / half, -1.0, -0.35) for middle, half in slumps
        )
        rough = 0.20 * winding(3.4, 31 + side, points) + 0.05 * winding(1.4, 33 + side, points)
        lines.append(
            (1 - 2 * side) * (along(table, 1, points) + 0.7 * bites(23 + side, points) + rough + 1.6 * slumped)
        )
        rises.append(0.85 + 4.6 * slumped)
    return *lines, *rises


@lru_cache
def gullies(points=POINTS):
    """How far the sides of the nearest gully are, in metres, below 0 in it, and how far up it one stands, from 0 at its mouth to 1 at its head."""
    x, z = grid(points)
    ways = [CubicSpline(np.linspace(0, 1, len(way)), np.array(way, float))(np.linspace(0, 1, 200)) for way in GULLIES]
    away, which = cKDTree(np.concatenate(ways) + SIZE / 2, boxsize=SIZE).query(
        np.column_stack([x.ravel(), z.ravel()]) + SIZE / 2, workers=2
    )
    up = (which % 200 / 199).reshape(points, points)
    return away.reshape(points, points) - (0.5 + 2.1 * (1 - up) ** 0.8) * (
        1 + 0.16 * noise(3, 45, points, slope=2.6)
    ), up


@lru_cache
def edge(points=POINTS):
    """How far the edge of the plain is, in metres: above 0 on the plain, below 0 on the bed of the river and in the gullies."""
    _, z = grid(points)
    right, left, *_ = banks(points)
    beyond = np.where(z > 0, z - right, left - z)
    lean = [np.hypot(1, (np.roll(line, -6) - np.roll(line, 6)) / (12 * SIZE / points)) for line in (right, left)]
    # Where the edge runs aslant, the way across it is shorter.
    return np.minimum(np.where(np.abs(beyond) < 6, beyond / np.where(z > 0, *lean), beyond), gullies(points)[0])


def terraces(x, high):
    """Turns soft slopes into flat steps of this height: falling water has cut its edges into them."""
    k = x / high
    return high * (np.floor(k) + step(k - np.floor(k), 0.32, 0.68))


@lru_cache
def heights(points=POINTS):
    """The height of the land at every point of the grid."""
    x, z = grid(points)
    # Low bars, drawn out along the river, with shallow old channels between them.
    bars = 0.060 * noise(11, 1, points, slope=3.4, stretch=3.6) + 0.018 * noise(4, 2, points, slope=3.4, stretch=2.4)
    bars = 0.035 + (0.45 * bars + 0.55 * terraces(bars, 0.055)) * (0.7 + 0.6 * step(np.abs(z), 4, 16))
    land = np.where(bars < 0, 0.075 * np.tanh(bars / 0.075), bars)  # No water but in the pools.
    for k, (middles, pools, deep, wide) in enumerate(CHANNELS):
        middles = np.array(middles, float)
        line = CubicSpline(
            np.r_[middles[:, 0], middles[0, 0] + SIZE], np.r_[middles[:, 1], middles[0, 1]], bc_type="periodic"
        )
        away = (z - line(x) - 0.32 * winding(13, 71 + k, points)) / np.hypot(1, line(x, 1)) + 0.12 * noise(
            3.5, 11, points, slope=3.0
        )
        bottom = 0.02 - deep + 0.012 * noise(7, 12, points, slope=3.0)
        for middle, half in pools:
            by = np.abs((x - middle + SIZE / 2) % SIZE - SIZE / 2)
            bottom = np.minimum(bottom, WATER - 0.115 + 0.165 * (by / half) ** 2.2)
        sides = bottom + 0.10 * np.abs(away / wide / (1 + 0.16 * winding(8, 81 + k, points))) ** 2.2
        land = -0.02 * np.logaddexp(
            -land / 0.02, -sides / 0.02
        )  # The lower one of both, with a round edge between them.
    land = land * (1 - lane(z))
    # The banks: a steep face, crumbled soil at its foot, and the plain above it, which rises a little farther on.
    beyond, wide = edge(points), np.where(z > 0, *banks(points)[2:])
    foot = step(-wide, -2.5, -0.9) * step(beyond, -2.8, -0.6)
    land += foot * (
        0.14 + 0.09 * noise(1.8, 41, points, slope=2.8).clip(-1, 2) + 0.07 * noise(6, 42, points, stretch=2).clip(-1, 2)
    )
    high, meet = [along(table, 2, points) for table in (RIGHT, LEFT)], 0.5 * step(np.abs(z), 58, 80)
    plain = np.where(z > 0, *high) * (1 - meet) + np.where(z > 0, *high[::-1]) * meet
    plain += (
        0.05 * noise(20, 43, points, slope=3.0)
        + 0.02 * noise(5, 44, points, slope=3.0)
        + 0.40 * step(np.abs(z), 46, 74)
    )
    # A gully climbs from the bed to the plain, and what it has carried away lies in front of its mouth.
    off, up = gullies(points)
    for (mouth, front), *_ in GULLIES:
        land += 0.14 * step(-np.hypot(x - mouth, z - front), -6.0, -1.0) * step(-beyond, 0.2, 1.5)
    land += (plain - land) * up**1.3 * step(-off, -1.0, 0.0)
    return np.clip(land + (plain - land) * step(beyond, -0.8 * wide, 0.2 * wide), LOW, HIGH)


@lru_cache
def shore(points=POINTS):
    """How far the nearest water is, in metres. Below 0 in it."""
    wet, spare = np.pad(heights(points) < WATER, points // 4, "wrap"), np.s_[points // 4 : -points // 4]
    return ((distance_transform_edt(~wet) - distance_transform_edt(wet))[spare, spare] * SIZE / points).clip(
        -SIZE / 4, SIZE / 4
    )


def mud(points=POINTS):
    """How muddy the ground is: 1 at the water, less and less as it dries, and 0 where only sand lies, 4 to 8 m away. Some mud has also dried in old channels."""
    land, away = heights(points), shore(points)
    wet = 1 - away.clip(0) / (5.8 + 1.5 * noise(8, 51, points, slope=2.6, stretch=1.6)).clip(3.6, 8.5)
    wet += (
        0.055 * noise(1.7, 53, points, slope=2.6) * step(away, 0.1, 1.5) * step(-away, -5, -3)
    )  # Its edge is ragged where it is near.
    wet -= 3.0 * (land - 0.03).clip(0)  # The bars rise out of it.
    old = 0.52 * step(noise(6, 52, points, slope=3.2, stretch=2.4), 0.2, 1.3) * step(-land, 0.012, 0.05)
    return np.maximum(wet, old).clip(0, 1) * (1 - step(edge(points), -4, -1.5))


def pebbles(points=POINTS):
    """How thick pebbles lie, from 0 to 1: in tongues 1 to 3 m wide that the last flood has left on the bars. None lie in mud or where one walks."""
    x, z = grid(points)
    rough = noise(2.6, 61, points, slope=2.6, stretch=3.2)
    thick = step(rough + 0.9 * noise(15, 62, points, slope=2.6, stretch=1.8), 1.15, 2.5)
    for a, b, long, wide, turn in TONGUES:
        u, v = (x - a + SIZE / 2) % SIZE - SIZE / 2, z - b
        c, s = np.cos(np.deg2rad(turn)), np.sin(np.deg2rad(turn))
        thick = np.maximum(
            thick, 0.85 * step(-np.hypot((u * c + v * s) / long, (v * c - u * s) / wide) + 0.22 * rough, -1.1, -0.35)
        )
    thick = thick * step(heights(points), -0.04, 0.03)
    return (
        thick * (1 - step(mud(points), 0.05, 0.3)) * (1 - step(edge(points), -3, -1)) * step(np.abs(z + 0.5), 2.6, 4.0)
    )


def soil(points=POINTS):
    """What the ground is made of: 0 where the sand has ripples, 0.5 where it lies smooth, and 1 where it is the brown soil of the banks and of the plain."""
    beyond, land = edge(points), heights(points)
    smooth = 0.5 * step(
        0.8 * noise(7, 71, points, slope=2.6, stretch=2.2) + 0.5 * noise(22, 72, points, slope=2.6, stretch=1.6),
        0.5,
        1.7,
    )
    crumbs = step(beyond, -2.4, -0.8) * step(land, 0.05, 0.30)  # What has fallen from the banks lies at their feet.
    return np.maximum(smooth, np.maximum(crumbs, step(beyond, -0.9, -0.5)))


if __name__ == "__main__":
    from PIL import Image

    FOLDER.mkdir(parents=True, exist_ok=True)
    land = heights()
    # The page rounds off between these dots, 0.31 m apart. One byte is too coarse for slopes this soft: red holds whole steps, green quarters of them.
    steps = np.round((land.reshape(512, 2, 512, 2).mean((1, 3)) - LOW) / (HIGH - LOW) * 1023).astype(int) * 64
    Image.fromarray(np.dstack([steps >> 8, steps & 255, 0 * steps]).astype(np.uint8)).save(
        FOLDER / "land.webp", lossless=True, method=6, exact=True
    )
    covers = np.dstack([mud(), pebbles(), soil()])
    Image.fromarray(np.round(covers * 255).astype(np.uint8)).resize((512, 512), Image.BOX).save(
        FOLDER / "covers.webp", quality=80, method=6
    )
    bed = edge() < 0
    print(f"heights {land.min():.3f} to {land.max():.3f} m, the bed is {bed.mean():.0%} of the land")
    print(
        f"of the bed, {(land < WATER)[bed].mean():.1%} lies under water, {(mud() > 0.2)[bed].mean():.0%} is mud and {(pebbles() > 0.2)[bed].mean():.0%} pebbles"
    )
    for name in ("land.webp", "covers.webp"):
        print(name, (FOLDER / name).stat().st_size)
