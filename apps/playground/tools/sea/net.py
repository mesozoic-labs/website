"""The net of light that small waves throw onto everything in shallow water: a square of 1.6 m that repeats without a seam.

    python tools/sea/net.py        writes places/shelf_sea/net.webp

Rays fall through a wavy surface, bend there as they do in water, and are counted where they arrive. Gray is as bright as without
waves, white four times as bright.
"""

from pathlib import Path

import numpy as np
from PIL import Image

WIDE, POINTS, DEEP = 1.6, 384, 1.5
OUT = Path(__file__).resolve().parents[2] / "places" / "shelf_sea" / "net.webp"


def surface(points, seed=3, waves=46, steep=0.115):
    """The slopes of the water: many small waves from all sides, whose lengths fit into the square."""
    rng, at = np.random.default_rng(seed), np.arange(points) / points * 2 * np.pi
    x, y = np.meshgrid(at, at)
    slope_x, slope_y = np.zeros((2, points, points))
    for _ in range(waves):
        many, way = np.exp(rng.uniform(np.log(2.2), np.log(7.5))), rng.uniform(0, 2 * np.pi)
        kx, ky = round(many * np.cos(way)), round(many * np.sin(way))
        if not (kx or ky):
            continue
        long, phase = np.hypot(kx, ky), rng.uniform(0, 2 * np.pi)
        wave = np.cos(kx * x + ky * y + phase) * long**-0.5
        slope_x, slope_y = slope_x + wave * kx / long, slope_y + wave * ky / long
    size = np.sqrt((slope_x**2 + slope_y**2).mean())
    return slope_x * steep / size, slope_y * steep / size


def main():
    fine = POINTS * 6
    slope_x, slope_y = surface(fine)
    # A ray that falls straight onto a slope is bent by about a quarter of it.
    start = np.arange(fine) / fine * WIDE
    x, y = np.meshgrid(start, start)
    x, y = x - slope_x * 0.25 * DEEP, y - slope_y * 0.25 * DEEP
    cells = (np.floor(y / WIDE * POINTS).astype(int) % POINTS) * POINTS + np.floor(x / WIDE * POINTS).astype(
        int
    ) % POINTS
    light = np.bincount(cells.ravel(), minlength=POINTS**2).reshape(POINTS, POINTS) / 36
    k = np.fft.fftfreq(POINTS, 1 / POINTS)
    soft = np.exp(-((np.hypot(k[:, None], k[None, :]) / 70) ** 2))  # The sun is no point, so no line is sharp.
    light = np.fft.ifft2(np.fft.fft2(light) * soft).real
    print(f"mean {light.mean():.2f}, brightest {light.max():.1f}")
    Image.fromarray((np.clip(light / 4, 0, 1) * 255 + 0.5).astype(np.uint8)).save(OUT, quality=82, method=6)
    print(OUT.name, OUT.stat().st_size)


if __name__ == "__main__":
    main()
