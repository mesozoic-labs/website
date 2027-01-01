"""The floors of the two seas: mud with the mounds and holes of whatever lives in it, and pale lime sand with ripples.

    python tools/sea/floor.py open_sea        writes land.webp and soil.webp into places/open_sea
    python tools/sea/floor.py shelf_sea       the same for the other one

land.webp holds the heights of a square of 160 m, and soil.webp those of a small tile that lies all over it. Both repeat
without a seam. Nothing here follows a fossil: it is how such floors look today.
"""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

PLACES = Path(__file__).resolve().parents[2] / "places"


def noise(points, low, high, slope, seed):
    """A pattern of waves, between so many and so many of them across the picture. Its mean is 0 and its spread 1."""
    k = np.fft.fftfreq(points, 1 / points)
    waves = np.hypot(k[:, None], k[None, :])
    waves[0, 0] = 1
    strength = waves**-slope * (1 - np.exp(-((waves / low) ** 4))) * np.exp(-((waves / high) ** 2))
    strength[0, 0] = 0
    out = np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).normal(size=(points, points))) * strength).real
    return out / out.std()


def step(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def spots(points, wide, many, sizes, seed):
    """Round spots that repeat with the tile: for every point how far the nearest middle is, counted in its radius, and which spot that is."""
    rng, near, which = np.random.default_rng(seed), np.full((points, points), 9.0), np.zeros((points, points), int)
    for n in range(many):
        x, y, r = *rng.uniform(0, points, 2), np.exp(rng.uniform(*np.log(sizes))) * points / wide
        reach = int(3 * r) + 2
        iy, ix = np.arange(int(y) - reach, int(y) + reach + 1), np.arange(int(x) - reach, int(x) + reach + 1)
        away = np.hypot((ix - x)[None, :], (iy - y)[:, None]) / r
        at = np.ix_(iy % points, ix % points)
        closer = away < near[at]
        near[at], which[at] = np.where(closer, away, near[at]), np.where(closer, n, which[at])
    return near, which


def mud(points, wide):
    """Soft gray mud. Animals that live in it throw up small mounds and leave holes."""
    big, mid, fine = noise(points, 1, 6, 1.2, 1), noise(points, 6, 60, 1.6, 2), noise(points, 40, 420, 1.1, 3)
    high = 0.022 * big + 0.008 * mid + 0.0015 * fine
    away, which = spots(points, wide, 64, (0.09, 0.34), 4)
    tall = np.random.default_rng(5).uniform(0.03, 0.12, 64)[which]
    high += tall * np.exp(-((away / 0.8) ** 2)) - 1.2 * tall * np.exp(-((away / 0.2) ** 2))
    holes, _ = spots(points, wide, 240, (0.014, 0.045), 6)
    high -= 0.035 * np.exp(-((holes / 0.8) ** 2))
    return high


def lime(points, wide):
    """Pale lime sand in low ripples, with a few crumbs of shell."""
    across = np.arange(points) / points
    x, y = np.meshgrid(across, across)
    bend = 0.22 * noise(points, 1, 5, 1.6, 1) + 0.05 * noise(points, 6, 26, 1.6, 2)
    way = 13 * x + 9 * y + bend  # Whole numbers of ripples in both directions, or the tile would not repeat.
    ripple = 0.5 - np.abs(np.sin(np.pi * way)) ** 0.8  # Their crests are narrower than the troughs.
    strong = np.clip(0.78 + 0.25 * noise(points, 1, 4, 1.4, 3), 0.25, 1.2)
    fine, grain = noise(points, 30, 160, 1.2, 4), noise(points, 200, 500, 0.4, 5)
    high = 0.0075 * strong * ripple + 0.0006 * fine + 0.00022 * grain
    crumbs, _ = spots(points, wide, 420, (0.0009, 0.0034), 7)
    return high + 0.0012 * np.clip(1 - crumbs, 0, 1)


#: For each floor: how large its tile is in metres, which has to fit into 160 m without a rest, and the hills of the land as pairs of how many there are across 160 m and how high they are.
FLOORS = {
    "open_sea": (mud, 8.0, ((5, 0.40), (16, 0.22), (40, 0.07))),
    "shelf_sea": (lime, 1.6, ((9, 0.05), (34, 0.03))),
}


def main(name, points=1024, land_points=512):
    make, wide, hills = FLOORS[name]
    folder = PLACES / name
    folder.mkdir(parents=True, exist_ok=True)

    land = sum(high * noise(land_points, many * 0.6, many * 1.6, 1.0, 20 + k) for k, (many, high) in enumerate(hills))
    span = np.abs(land).max()
    Image.fromarray(np.round((land / span * 0.5 + 0.5) * 255).astype(np.uint8)).convert("RGB").save(
        folder / "land.webp", quality=92, method=6
    )

    high = make(points, wide)
    Image.fromarray(np.round((high - high.min()) / np.ptp(high) * 255).astype(np.uint8)).convert("RGB").save(
        folder / "soil.webp", quality=88, method=6
    )

    print(
        json.dumps({"tile": wide, "relief": round(float(np.ptp(high)), 4), "hills up and down": round(float(span), 3)})
    )
    for file in ("land.webp", "soil.webp"):
        print(file, (folder / file).stat().st_size)


if __name__ == "__main__":
    main(sys.argv[1])
