"""The dunes of the Djadokhta: a square of 160 m that repeats without a seam in both directions, and a tile of rippled sand.

    python tools/dunes/sand.py        writes land.webp and soil.webp into places/dunes

The animal walks along x, over z = 0, on level sand between the ends of the dunes. Everything is in metres. The shapes follow
the scene of the Velociraptor in mesozoic-skins: long climbs with the wind, crisp crests, and behind them slopes of 31 degrees,
the steepest at which dry sand can lie. The ripples are 9 cm apart and lie across a wind of another day, as they do there.
"""

import json
from pathlib import Path

import numpy as np
from PIL import Image

FOLDER = Path(__file__).resolve().parents[2] / "places" / "dunes"
SIZE, POINTS = 160.0, 512
REST = np.tan(np.deg2rad(31))
#: How often dunes follow each other ahead and to the right, across the whole square: every 39 m, and the wind comes from behind.
DUNES = np.array([4, 1])
#: The same for the ripples on the tile of 4 m. Whole numbers, or it would not repeat.
WIDE, RIPPLES = 4.0, np.array([20, -40])


def noise(points, across, seed, slope=4.0):
    """Smooth hills, so many of them across the picture, with little that is finer. Their mean is 0 and their spread 1."""
    k = np.fft.fftfreq(points, 1 / points)
    waves = np.hypot(k[:, None], k[None, :]) / across
    waves[0, 0] = 1
    strength = np.where(waves < 1, waves**2, waves**-slope)
    strength[0, 0] = 0
    hills = np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).normal(size=(points, points))) * strength).real
    return hills / hills.std()


def step(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grid(points, size):
    """x and z of every point: rows go along z, columns along x. The middle is 0."""
    at = (np.arange(points) + 0.5) / points * size - size / 2
    return np.meshgrid(at, at)


def rows(x, z, count, bend, high, long, size=SIZE):
    """Dunes one behind the other. high says how tall they are at every place, long how far they climb, and bend how their crests wind."""
    phase = (count[0] * x + count[1] * z) / size + bend
    gap = size / len(x)
    ahead = [
        (np.roll(bend, -1, axis) - np.roll(bend, 1, axis)) / (2 * gap) + n / size
        for axis, n in ((1, count[0]), (0, count[1]))
    ]
    along = np.hypot(*ahead)  # How much of a dune one metre is, for they are bent.
    past = ((phase + 0.5) % 1.0 - 0.5) / along  # How far the nearest crest is, in metres. Below 0 it is still ahead.
    before = ((phase % 1.0) - 1.0) / along
    climb = step(1 + before / long, 0, 1.15) / step(1, 0, 1.15)
    fall = high - np.where(past > 0, past, 1e3) * REST
    foot = 0.12  # Where the slope ends, the sand is round.
    return np.maximum(high * climb, foot * np.logaddexp(0, fall / foot) * step(high, 0.2, 1.0))


def heights(points=POINTS):
    x, z = grid(points, SIZE)
    aside = np.abs(z + 0.5) + 1.6 * noise(points, 4, 8)
    free = step(aside, 5.5, 24.0)  # Between their ends lies the way of the animal and the robot.
    tall = 3.4 * np.exp(0.32 * noise(points, 3, 3)) * free
    big = rows(x, z, DUNES, 0.10 * noise(points, 2, 1) + 0.010 * noise(points, 8, 2), tall, 28.0)
    level = 1 - step(np.abs(z + 0.5), 2.4, 7.0)
    return big + (0.022 * noise(points, 20, 9) + 0.05 * noise(points, 7, 10)) * (1 - level)


def rippled(points=2048):
    """The height of the sand on the tile: ripples that climb slowly with the wind and fall quickly."""
    x, z = grid(points, WIDE)
    phase = (
        (RIPPLES[0] * x + RIPPLES[1] * z) / WIDE
        + 0.17 * noise(points, 10, 11, 3.0)
        + 0.34 * noise(points, 2.6, 12, 3.0)
    )
    part = phase % 1.0
    saw = np.where(part < 0.72, part / 0.72, (1 - part) / 0.28) ** 1.35
    strong = np.clip(0.80 + 0.16 * noise(points, 8, 13, 3.0), 0.35, 1.1)
    return 0.0092 * saw * strong + 0.0005 * noise(points, 60, 15, 2.0)


if __name__ == "__main__":
    FOLDER.mkdir(parents=True, exist_ok=True)
    land, sand = heights(), rippled()
    low, high = np.floor(land.min() * 10) / 10, np.ceil(land.max() * 10) / 10
    steps = (
        np.round((land - low) / (high - low) * 4079).astype(int) * 16
    )  # One byte is too coarse for slopes this soft: red holds whole steps, green sixteenths of them.
    Image.fromarray(np.dstack([steps >> 8, steps & 255, 0 * steps]).astype(np.uint8)).save(
        FOLDER / "land.webp", lossless=True, method=6, exact=True
    )
    Image.fromarray(np.round((sand - sand.min()) / np.ptp(sand) * 255).astype(np.uint8)).convert("RGB").save(
        FOLDER / "soil.webp", quality=72, method=6
    )
    slope = np.hypot(*np.gradient(land, SIZE / POINTS))
    print(
        json.dumps({"tile": WIDE, "relief": round(float(np.ptp(sand)), 4), "low": float(low), "high": float(high)}),
        f"steepest {np.degrees(np.arctan(slope.max())):.0f} degrees",
    )
    for name in ("land.webp", "soil.webp"):
        print(name, (FOLDER / name).stat().st_size)
