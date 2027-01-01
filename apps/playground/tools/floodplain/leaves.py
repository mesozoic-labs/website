"""Paints the pictures that the plants of the floodplain are made of: twigs, fronds, single leaves and bark.

    python tools/floodplain/leaves.py OUT.png        shows the whole sheet on gray

plants.py calls pictures(). Colors are linear, from the scene that the front page's picture comes from (sculpt/stage.py of the Triceratops).
"""

import sys
from pathlib import Path

import numpy as np
from scipy import ndimage

sys.path.insert(1, str(Path(__file__).resolve().parents[1]))
from plantkit.paint import BARK, FULL, LANCE, OVATE, Canvas, bark, frond, kite, leaves, show, stem, step, unit

#: Dark and light side of each color.
GREENS = {
    "broad": ((0.030, 0.052, 0.016), (0.110, 0.156, 0.046)),
    "light": ((0.042, 0.060, 0.018), (0.162, 0.192, 0.058)),
    "deep": ((0.026, 0.044, 0.018), (0.084, 0.122, 0.046)),
    "needles": ((0.016, 0.030, 0.015), (0.056, 0.088, 0.038)),
    "fern": ((0.010, 0.022, 0.007), (0.100, 0.148, 0.034)),
}
RED_BARK = ((0.034, 0.021, 0.014), (0.175, 0.112, 0.075))


def lobed(s):
    """Three lobes on each side, like the leaves of many plane trees and their relatives."""
    return FULL(s) * (0.62 + 0.38 * np.abs(np.sin(2.6 * np.pi * np.clip(s, 0, 1) ** 1.05 + 0.5)) ** 0.7)


# ---------- pictures ----------
def twig(rng, width, height, wide, count, long, slim, colors, shape=OVATE, twigs=6):
    """A leafy twig that grows from the left edge to the right and fills the picture."""
    canvas, high = Canvas(width, height, wide), wide * height / width
    wood = (np.array(BARK[0]) * 0.8, np.array(BARK[1]) * 0.7)
    x = np.linspace(0, 0.80 * wide, 9)
    main = np.column_stack([x, 0.05 * high * np.sin(2.2 * x / wide * 2 + rng.uniform(0, 6)) * x / wide, 0 * x])
    stem(canvas, main, np.linspace(0.020, 0.006, 5) * wide**0.5, wood)
    base, way = [], []
    for k in range(twigs + 1):
        if k < twigs:
            start = np.array([np.interp((0.06 + 0.86 * k / twigs), x / x[-1], main[:, c]) for c in range(3)])
            sign = 1 if k % 2 else -1
            turn = sign * rng.uniform(0.65, 1.05)
            reach = 0.44 * high * rng.uniform(0.75, 1.0) * (1 - 0.35 * abs(k / twigs - 0.45))
            out = np.array([np.cos(turn) * rng.uniform(0.9, 1.4), np.sin(turn), rng.uniform(-0.35, 0.35)])
        else:
            start, reach, out = main[-1], 0.17 * wide, np.array([1.0, rng.normal(0, 0.2), 0.0])
        t = np.linspace(0, 1, 7)[:, None]
        path = start + out * reach * t + np.array([0.15, -0.10, 0.0]) * reach * t**2
        stem(canvas, path, np.linspace(0.010, 0.004, 4) * wide**0.5, wood)
        n = max(2, int(round(count * (reach if k < twigs else 1.2 * reach) / (0.44 * high * twigs))))
        s = (np.arange(n) + rng.uniform(0.2, 0.8, n)) / n
        at = np.column_stack([np.interp(s, t[:, 0], path[:, c]) for c in range(3)])
        along, hand = unit(np.gradient(path, axis=0))[3], np.where(np.arange(n) % 2, 1.0, -1.0)
        turn = hand * rng.uniform(0.35, 1.25, n)
        flat = np.array([-along[1], along[0], 0.0])
        way.append(
            np.cos(turn)[:, None] * along
            + np.sin(turn)[:, None] * flat
            + np.column_stack([0 * s, 0 * s - 0.18, rng.normal(0, 0.45, n)])
        )
        base.append(at + np.column_stack([rng.normal(0, 0.012 * wide, (n, 2)), rng.normal(0, 0.05 * wide, n)]))
    base, way = np.vstack(base), np.vstack(way)
    n = len(base)
    up = rng.normal(0, 0.75, (n, 3)) + (0, 0.35, 0.95)
    size = rng.uniform(0.72, 1.22, n)
    # Nothing may be cut off at the edge of the picture.
    tip = base + unit(way) * (long * size)[:, None]
    room = np.minimum.reduce(
        [
            (wide * 0.985 - base[:, 0]) / np.maximum(tip[:, 0] - base[:, 0], 1e-4),
            (0.485 * high - base[:, 1]) / np.maximum(tip[:, 1] - base[:, 1], 1e-4),
            (-0.485 * high - base[:, 1]) / np.minimum(tip[:, 1] - base[:, 1], -1e-4),
        ]
    )
    keep = room > 0.55
    size = size * np.minimum(1, room)
    leaves(canvas, rng, base[keep], way[keep], up[keep], (long * size)[keep], (slim * long * size)[keep], colors, shape)
    return canvas.picture(0.42)


def feather(rng, width, height, wide, colors, sprays=13):
    """One side of a dawn redwood's branch: the branch lies along the lower edge, and flat sprays of needles grow from it."""
    high = wide * height / width
    canvas = Canvas(width, height, wide, 0, 0)
    stem(
        canvas,
        [(0, 0.004 * wide, 0), (wide * 0.6, 0.004 * wide, 0), (wide * 0.97, 0.003 * wide, 0)],
        np.array([0.034, 0.018, 0.005]) * wide / 3.6,
        RED_BARK,
        0.35,
    )
    at = np.linspace(0.04, 0.90, sprays) + rng.normal(0, 0.012, sprays)
    for k, s in enumerate(at):
        # The nearer to the tip, the shorter they are and the more they point along the branch. The last one is its tip.
        long = high * rng.uniform(0.60, 1.15) * np.interp(s, (0, 0.3, 0.6, 0.95), (0.62, 1.05, 0.90, 0.48))
        lean = np.clip(rng.normal(0.62, 0.22), 0.05, 1.05) + 0.50 * step(s, 0.55, 0.95)
        if k == sprays - 1:
            long, lean = wide, 1.46
        out = np.array([np.sin(lean), np.cos(lean), 0.0])
        long = min(long, 0.95 * high / out[1], (0.97 - s) * wide / out[0])
        needles = int(26 * long / 0.55)
        t = np.linspace(0.05, 0.99, needles)
        spine = (
            np.array([s * wide, 0, 0.02 * (k % 3)])
            + out * long * t[:, None]
            + np.array([0.05, -0.06, 0]) * long * t[:, None] ** 2
        )
        stem(canvas, spine[:: max(1, needles // 6)], np.array([0.017, 0.006]), GREENS["deep"], 0.12)
        side = np.array([-out[1], out[0], 0.0])
        reach = 0.075 * (np.sin(np.pi * np.clip(t, 0, 1) ** 0.50) ** 1.1 + 0.08) * rng.uniform(0.8, 1.15)
        tone = np.clip(rng.normal(0.45, 0.14) + 0.22 * (t - 0.5) + rng.normal(0, 0.08, needles), 0, 1)
        for sign in (1, -1):
            way = sign * side * 1.0 + out * 0.62 + rng.normal(0, 0.06, (needles, 3))
            up = np.tile((rng.normal(0, 0.15), 0.25, 1.0), (needles, 1))
            leaves(
                canvas,
                rng,
                spine - 0.10 * reach[:, None] * unit(way),
                way,
                up,
                reach,
                0.021,
                colors,
                LANCE,
                0.2,
                0.05,
                (0.2, 0.7, 0.65),
                tone,
            )
    return canvas.picture(0.55, 0.03 * wide)


def pictures():
    """All pictures by name: color and cover. The ones that are as wide as the sheet repeat along it."""
    rng = np.random.default_rng
    made = {
        "bark": bark(1, 2048, 160, BARK, 1.0, 0.55),
        "red bark": bark(2, 2048, 128, RED_BARK, 2.4, 0.75),
    }
    for k in range(4):
        made[f"twig {k}"] = twig(rng(10 + k), 400, 288, 1.75, 92, 0.21, 0.56, GREENS["broad" if k % 2 else "light"])
    for k in range(4):
        made[f"bough {k}"] = twig(
            rng(20 + k), 416, 304, 3.2, 330, 0.21, 0.58, GREENS["broad" if k % 2 else "light"], twigs=12
        )
    for k in range(3):
        made[f"feather {k}"] = feather(rng(40 + k), 608, 112, 3.5, GREENS["needles"], 18 + 2 * k)
    for k in range(3):
        made[f"sprig {k}"] = twig(
            rng(50 + k), 224, 176, 0.52, 24, 0.105, 0.50, GREENS["broad" if k % 2 else "light"], twigs=3
        )
    for k in range(2):
        made[f"bush {k}"] = twig(
            rng(60 + k), 256, 208, 1.10, 105, 0.105, 0.52, GREENS["broad" if k % 2 else "light"], twigs=7
        )
    made["frond 0"] = frond(rng(70), 512, 240, 0.80, GREENS["fern"])
    made["frond 1"] = frond(rng(71), 512, 176, 0.80, GREENS["fern"], 30, 4, 0.023)
    for k, (long, slim, green, shape) in enumerate((
        (0.17, 0.60, "light", FULL), (0.17, 0.60, "broad", FULL), (0.18, 0.62, "light", lobed), (0.11, 0.56, "broad", FULL), (0.11, 0.56, "light", FULL),
    )):  # fmt: skip
        made[f"leaf {k}"] = kite(rng(80 + k), 112, long, slim, GREENS[green], shape)
    plain = np.ones((24, 64), np.float32)
    grain = 1 + 0.10 * ndimage.gaussian_filter(rng(90).normal(size=(24, 64)), (0.6, 6)) * 4
    made["stalk"] = (np.array((0.105, 0.125, 0.045)) * grain[..., None]).astype(np.float32), plain
    made["twig bark"] = (np.array((0.085, 0.062, 0.044)) * grain[..., None]).astype(np.float32), plain
    return made


if __name__ == "__main__":
    show(pictures(), sys.argv[1])
