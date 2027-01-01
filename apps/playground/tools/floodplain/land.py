"""The lie of the land on the floodplain: a square of 160 m that repeats without a seam in both directions.

    python tools/floodplain/land.py        writes places/floodplain/land.webp and patches.webp

The animal walks along x, over z = 0. There the ground is level and lies at height 0. Everything is in metres.
Other tools import heights() to put things on the ground, fallen() to know where leaves gather, and noise() for
patterns that repeat with the land.
"""

from pathlib import Path

import numpy as np

SIZE, POINTS = 160.0, 1024
#: The level of the water, and the heights that black and white in the picture stand for.
WATER, LOW, HIGH = -0.050, -0.160, 0.160
FOLDER = Path(__file__).resolve().parents[2] / "places" / "floodplain"

#: Puddles set by hand: the middle (x, z), half the length and half the width, and the turn in degrees.
#: The first ones lie on the left of the animal, where one looks from at first: there it mirrors while it walks by.
PUDDLES = (
    (4.4, -4.85, 3.2, 1.10, 3), (17.5, -7.0, 1.1, 0.45, -14), (31.0, -5.7, 4.7, 1.25, -4), (43.5, -4.4, 0.6, 0.30, 25),
    (58.0, -6.6, 3.3, 1.50, 9), (-71.0, -5.3, 3.9, 0.95, -3), (-55.0, -7.8, 1.5, 0.80, 16), (-38.0, -5.5, 4.3, 1.20, 5),
    (-22.0, -4.7, 0.8, 0.35, -12), (-11.0, -7.9, 2.0, 0.75, -6),
    (-5.0, 6.9, 3.7, 1.05, -7), (9.5, 11.0, 2.2, 0.95, 12), (24.0, 5.2, 0.9, 0.40, -15), (38.0, 8.6, 4.5, 1.45, 6),
    (55.0, 5.6, 2.5, 0.75, -4), (71.0, 11.5, 3.2, 1.30, 12), (-64.0, 5.9, 3.7, 1.00, 4), (-45.0, 10.0, 2.0, 0.95, -17),
    (-27.0, 5.3, 2.9, 0.85, -2),
    (-17.0, 21.0, 8.0, 2.90, 8), (45.0, 27.0, 10.0, 4.20, -12), (-60.0, 31.0, 7.0, 3.00, 14),
    (20.0, -25.0, 8.5, 3.40, -8), (-43.0, -28.0, 10.0, 3.80, 10), (71.0, -34.0, 6.5, 2.80, 0),
)  # fmt: skip


def noise(long, seed, points=POINTS, size=SIZE, slope=1.6):
    """Smooth hills about so many metres long, with finer ones on them. Its mean is 0 and its spread 1."""
    full = max(points, POINTS)  # A coarser grid shows the same hills.
    k = np.fft.fftfreq(full, 1 / full)
    waves = np.hypot(k[:, None], k[None, :]) * long / size
    waves[0, 0] = 1
    strength = np.where(waves < 1, waves**2, waves**-slope) * np.exp(-((waves / 14) ** 2))
    rough = np.fft.fft2(np.random.default_rng(seed).normal(size=(full, full))) * strength
    rough[0, 0] = 0
    hills = np.fft.ifft2(rough).real
    return (hills / hills.std()).reshape(points, full // points, points, full // points).mean((1, 3))


def step(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grid(points=POINTS, size=SIZE):
    """x and z of every point: rows go along z, columns along x."""
    at = (np.arange(points) + 0.5) / points * size - size / 2
    return np.meshgrid(at, at)


def lane(z):
    """1 where the animal at 0 and the robot at its left, at about -2.3, walk. 0 where the land is free to rise."""
    return 1 - step(np.abs(z + 0.5), 2.3, 4.4)


def strewn(seed=8, count=34):
    """More puddles, set by chance: away from the lane, most of them small, and with dry stretches between them."""
    rng, out, wet = np.random.default_rng(seed), [], noise(46, 5, 128)
    while len(out) < count:
        x, z = rng.uniform(-SIZE / 2, SIZE / 2, 2)
        near = min(
            np.hypot((x - a + 80) % 160 - 80, (z - b + 80) % 160 - 80) - long for a, b, long, *_ in [*PUDDLES, *out]
        )
        if abs(z) < 13 or near < 5 or wet[int((z / SIZE + 0.5) * 128), int((x / SIZE + 0.5) * 128)] < 0.1:
            continue
        long = 0.7 + 4.5 * rng.random() ** 2.2
        out.append((x, z, long, long * rng.uniform(0.3, 0.6), rng.normal(0, 14)))
    return out


def shore(points=POINTS):
    """How far the nearest water is, in metres. Below 0 in it."""
    x, z = grid(points)
    near = np.zeros((points, points))
    for a, b, long, wide, turn in [*PUDDLES, *strewn()]:
        u, v = (x - a + SIZE / 2) % SIZE - SIZE / 2, (z - b + SIZE / 2) % SIZE - SIZE / 2
        c, s = np.cos(np.deg2rad(turn)), np.sin(np.deg2rad(turn))
        u, v = (u * c + v * s) / long, (v * c - u * s) / wide
        away = np.hypot(u, v)
        # An oval of this shape, measured across its shore.
        away = (away - 1) * away / np.hypot(u / long, v / wide).clip(1e-6)
        near += np.exp(-away.clip(-6, 60) / 0.4)
    near = -0.4 * np.log(near.clip(1e-30))
    size = step(-near, -1, 1.5)  # Small puddles have smaller bays.
    bays = (0.20 + 0.26 * size) * noise(4.6, 3, points, slope=3.2) + 0.07 * noise(1.5, 4, points, slope=3.2)
    return np.maximum(near + bays, 3.0 + 0.12 * noise(2.5, 6, points) - np.abs(z + 0.5))


def heights(points=POINTS):
    """The height of the land at every point of the grid."""
    x, z = grid(points)
    mounds = (
        0.034 * noise(6.5, 1, points, slope=3.4)
        + 0.028 * noise(20, 2, points, slope=3.4)
        + 0.005 * noise(2.2, 7, points, slope=3.4)
    )
    mounds = 0.012 + mounds * (0.75 + 0.5 * step(np.abs(z), 5, 30))
    mounds = np.where(mounds < 0, 0.018 * np.tanh(mounds / 0.018), mounds)  # No water but in the puddles.
    away = shore(points)
    bank = WATER + 0.062 * np.tanh(away / (0.50 + 0.12 * noise(5, 9, points)).clip(0.25))
    by = 1 - step(away, 0.2, 2.4)
    return np.clip((mounds * (1 - by) + bank * by) * (1 - lane(z)), LOW, HIGH)


def fallen(points=POINTS):
    """How thick the fallen leaves lie, from 0 to 1. They gather in patches, and few stay where one walks."""
    _, z = grid(points)
    patches = (
        0.8 * noise(5.5, 77, points, slope=2.2) + 0.7 * noise(21, 78, points, slope=2.2) + 0.25 * noise(1.8, 79, points)
    )
    return (0.10 + 0.90 * step(patches, -0.9, 1.6)) * (1 - 0.5 * (1 - step(np.abs(z + 0.5), 1.3, 3.4)))


if __name__ == "__main__":
    from PIL import Image

    def save(name, picture, points, **how):
        gray = Image.fromarray(np.round(np.clip(picture, 0, 1) * 255).astype(np.uint8))
        if points != POINTS:
            gray = gray.resize((points, points), Image.BOX)
        gray.convert("RGB").save(FOLDER / name, method=6, **how)
        print(name, (FOLDER / name).stat().st_size)

    FOLDER.mkdir(parents=True, exist_ok=True)
    land, leaves = heights(), fallen()
    print(f"{(land < WATER).mean():.1%} of the land lies under water, heights {land.min():.3f} to {land.max():.3f} m")
    print(f"leaves lie on {leaves.mean():.0%} of the places where they can")
    save("land.webp", (land - LOW) / (HIGH - LOW), POINTS, lossless=True)
    save("patches.webp", leaves, 256, quality=70)
