"""Paints the pictures that the plants of the floodplain are made of: twigs, fronds, single leaves and bark.

    python tools/floodplain/leaves.py OUT.png        shows the whole sheet on gray

plants.py calls sheet(). Every leaf is a small bent surface. It is painted as many points, and the nearest one counts.
Colors are linear, from the scene that the front page's picture comes from (sculpt/stage.py of the Triceratops).
"""

import sys

import numpy as np
from scipy import ndimage

#: Each picture is painted this many times finer in both directions and then made smaller, for smooth edges.
FINE = 3
#: Dark and light side of each color.
GREENS = {
    "broad": ((0.030, 0.052, 0.016), (0.110, 0.156, 0.046)),
    "light": ((0.042, 0.060, 0.018), (0.162, 0.192, 0.058)),
    "deep": ((0.026, 0.044, 0.018), (0.084, 0.122, 0.046)),
    "needles": ((0.016, 0.030, 0.015), (0.056, 0.088, 0.038)),
    "fern": ((0.010, 0.022, 0.007), (0.100, 0.148, 0.034)),
}
BARK = ((0.040, 0.030, 0.022), (0.20, 0.155, 0.115))
RED_BARK = ((0.034, 0.021, 0.014), (0.175, 0.112, 0.075))


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def step(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Canvas:
    """A picture of wide x high metres seen from the front: x to the right, y up, z to the viewer. x begins at left."""

    def __init__(self, width, height, wide, left=0.0, low=None):
        self.width, self.height, self.scale = width, height, width * FINE / wide
        self.left, self.low = left, -0.5 * height / width * wide if low is None else low
        self.points = []

    def put(self, p, color):
        self.points.append((np.asarray(p, np.float32).reshape(-1, 3), np.asarray(color, np.float32).reshape(-1, 3)))

    def picture(self, deep=0.5, reach=None):
        """Color and cover, 0 to 1. What lies deeper than its surroundings gets darker, down to deep."""
        p, color = (np.concatenate(k) for k in zip(*self.points))
        w, h = self.width * FINE, self.height * FINE
        x, y = ((p[:, 0] - self.left) * self.scale).astype(int), ((p[:, 1] - self.low) * self.scale).astype(int)
        inside = (x >= 0) & (x < w) & (y >= 0) & (y < h)
        p, color, at = p[inside], color[inside], ((h - 1 - y) * w + x)[inside]
        order = np.argsort(p[:, 2], kind="stable")
        first = np.full(w * h, -1)
        first[at[order]] = order  # The last one written stays, and that is the nearest.
        hit = first >= 0
        rgb, z = np.zeros((w * h, 3), np.float32), np.full(w * h, p[:, 2].min(), np.float32)
        rgb[hit], z[hit] = color[first[hit]], p[first[hit], 2]
        cover = hit.reshape(h, w).astype(np.float32)
        z = z.reshape(h, w)
        # Around each place, how much of the neighborhood lies in front of it?
        reach = reach or 0.05 * self.width / self.scale * FINE
        shade = np.ones((h, w), np.float32)
        for size in (0.35, 1.0):
            sigma = reach * size * self.scale
            near = ndimage.gaussian_filter(cover, sigma) + 1e-4
            mean = ndimage.gaussian_filter(np.where(cover > 0, z, 0), sigma) / near
            shade *= 1 - (1 - deep) * 0.75 * np.clip((mean - z) / (reach * size * 1.1), 0, 1) * np.clip(
                near * 1.6, 0, 1
            )
        rgb = rgb.reshape(h, w, 3) * shade[..., None]

        def small(a):
            return a.reshape(self.height, FINE, self.width, FINE, -1).mean((1, 3))

        cover = small(cover)[..., 0]
        return small(rgb) / np.maximum(cover, 1e-4)[..., None], cover


#: How wide a leaf is along its length, against its widest place.
OVATE = lambda s: np.sin(np.pi * np.clip(s, 0, 1) ** 0.72) ** 0.85  # noqa: E731
#: As wide as a square on its corner allows. What a single leaf looks like in the end, its piece decides.
FULL = lambda s: np.minimum(np.sin(np.pi * np.clip(s, 0, 1) ** 0.80) ** 0.80, 3.1 * np.minimum(s, 1.02 - s))  # noqa: E731
LANCE = lambda s: np.sin(np.pi * np.clip(s, 0, 1) ** 0.85) ** 1.15  # noqa: E731


def lobed(s):
    """Three lobes on each side, like the leaves of many plane trees and their relatives."""
    return FULL(s) * (0.62 + 0.38 * np.abs(np.sin(2.6 * np.pi * np.clip(s, 0, 1) ** 1.05 + 0.5)) ** 0.7)


def leaves(
    canvas,
    rng,
    base,
    way,
    up,
    long,
    wide,
    colors,
    shape=OVATE,
    fold=0.35,
    droop=0.18,
    light=(0.25, 0.75, 0.6),
    tone=None,
):
    """Leaves that begin at base, point along way and show their upper side to up, painted in a color of their own each."""
    n = len(base)
    way = unit(way)
    side = unit(np.cross(up, way))
    up = np.cross(way, side)
    long, wide = np.broadcast_to(long, n).astype(float), np.broadcast_to(wide, n).astype(float)
    rows, columns = (
        int(np.ceil(long.max() * canvas.scale * 1.25)) + 2,
        int(np.ceil(wide.max() * canvas.scale * 1.35)) + 2,
    )
    s, t = np.linspace(0, 1, rows)[:, None], np.linspace(-1, 1, columns)[None, :]
    half = shape(s)
    across, bent = half * t, fold * np.abs(half * t)
    tone = rng.normal(0.46, 0.20, n) if tone is None else tone
    dark, bright = (np.array(c) for c in colors)
    veins = 0.5 + 0.5 * np.cos(2 * np.pi * (7.5 * s - 2.6 * np.abs(t) * half))
    rib = np.exp(-((half * t * wide.mean() / 0.0016 / max(1, wide.mean() / 0.05)) ** 2))
    pattern = 0.10 * veins**3 * (np.abs(t) < 0.9) + 0.16 * rib - 0.10 * (np.abs(t) > 0.93) + 0.06 * (s - 0.5)
    lamp = unit(np.array(light, float))
    for k in range(n):
        p = base[k] + way[k] * (long[k] * s)[..., None] + side[k] * (0.5 * wide[k] * across)[..., None]
        p = p + up[k] * (0.5 * wide[k] * bent - droop * long[k] * s**2)[..., None]
        facing = up[k] - np.sign(t)[..., None] * fold * side[k] + way[k] * (2 * droop * s)[..., None]
        lit = unit(facing) @ lamp
        lit = np.where(facing[..., 2] < 0, 0.30 - 0.25 * lit, lit)  # Its lower side is seen: light comes through.
        color = dark + (bright - dark) * np.clip(tone[k] + pattern, 0, 1.15)[..., None]
        lit = np.clip(lit, -0.25, 1)
        canvas.put(p, color * (0.50 + 0.70 * lit)[..., None] + 0.022 * np.maximum(lit, 0)[..., None] ** 5)


def stem(canvas, path, thick, colors, tone=0.45):
    """A thin round stem through the points of path."""
    path, count = (
        np.asarray(path, float),
        1 + int(canvas.scale * 1.4 * np.linalg.norm(np.diff(path, axis=0), axis=1).sum()),
    )
    t, at = np.linspace(0, 1, count), np.linspace(0, 1, len(path))
    middle = np.column_stack([np.interp(t, at, path[:, k]) for k in range(3)])
    way = unit(np.gradient(middle, axis=0))
    side = unit(np.cross(way, (0, 0, 1.0)))
    r = np.interp(t, np.linspace(0, 1, len(np.atleast_1d(thick))), np.atleast_1d(thick)) / 2
    a = np.linspace(-1, 1, 3 + int(2 * r.max() * canvas.scale * 1.4))
    p = (
        middle[:, None]
        + side[:, None] * (r[:, None] * a)[..., None]
        + np.array([0, 0, 1.0]) * (r[:, None] * np.sqrt(1 - a**2))[..., None]
    )
    dark, bright = (np.array(c) for c in colors)
    canvas.put(p, np.broadcast_to(dark + (bright - dark) * (tone + 0.35 * a)[None, :, None].clip(0, 1), p.shape))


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


def frond(rng, width, height, wide, colors, pairs=26, lobes=6, slim=0.026):
    """A fern's frond from its foot at the left to its tip at the right."""
    canvas, high = Canvas(width, height, wide), wide * height / width
    reach = 0.985 * wide
    stem(
        canvas,
        [(0, 0, 0.002), (reach * 0.5, 0, 0.002), (reach, 0, 0.002)],
        np.array([0.0085, 0.006, 0.0018]) * wide / 0.7,
        ((0.05, 0.055, 0.018), (0.16, 0.16, 0.06)),
    )
    s = np.linspace(0.13, 0.985, pairs)
    for sign in (1, -1):
        long = (
            0.485 * high * (np.sin(np.pi * s.clip(0.08) ** 0.62) ** 0.8) * rng.uniform(0.93, 1.05, pairs)
            + 0.012 * reach
        )
        long = np.minimum(long, 0.47 * high)
        base = np.column_stack([s * reach, 0 * s, 0 * s])
        lean = 0.30 + 0.35 * s + rng.normal(0, 0.03, pairs)
        way = np.column_stack([np.sin(lean), sign * np.cos(lean), rng.normal(-0.05, 0.05, pairs)])
        up = np.column_stack([rng.normal(0, 0.12, pairs), rng.normal(0, 0.12, pairs), np.ones(pairs)])
        tone = np.clip(0.16 + 0.30 * s + rng.normal(0, 0.13, pairs), 0, 1)
        teeth = lambda t, lobes=lobes: (  # noqa: E731
            (np.clip(1.05 - t, 0, 1) ** 0.75 * step(t, -0.02, 0.05))
            * (0.74 + 0.30 * np.abs(np.sin(lobes * np.pi * t)) ** 0.7)
        )
        leaves(
            canvas,
            rng,
            base,
            way,
            up,
            long,
            slim * reach * (0.70 + 0.45 * np.sin(np.pi * s)),
            colors,
            teeth,
            0.65,
            0.05,
            (0.62, 0.30, 0.70),
            tone,
        )
    return canvas.picture(0.40, 0.022 * wide)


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


def kite(rng, size, long, slim, colors, shape=OVATE, tone=0.5):
    """A single leaf from the lower left corner to the upper right one. Its piece folds along that line."""
    wide = long / np.sqrt(2) * 1.03
    canvas = Canvas(size, size, wide, -0.011 * long, -0.011 * long)
    base, way = np.array([[0.0, 0.0, 0.0]]), np.array([[1.0, 1.0, 0.0]])
    leaves(
        canvas,
        rng,
        base,
        way,
        np.array([[0.0, 0.0, 1.0]]),
        long,
        slim * long,
        colors,
        shape,
        0.10,
        0.0,
        (0.1, 0.35, 0.93),
        np.array([tone]),
    )
    return canvas.picture(1.0)


def bark(seed, width, height, colors, slender, plates):
    """Bark that repeats along the trunk, which runs along the picture. The trunk's two sides mirror it."""
    rng = np.random.default_rng(seed)
    fx, fy = np.fft.fftfreq(width, 1 / width)[None, :], np.fft.fftfreq(2 * height, 1 / height)[:, None]

    def noise(long, short, slope=1.4):
        far = np.hypot(fx * long / width, fy * short / height)
        weight = np.where(far < 1, far**2, np.maximum(far, 1e-6) ** -slope) * np.exp(-((far / 30) ** 2))
        v = np.fft.ifft2(np.fft.fft2(rng.normal(size=(2 * height, width))) * weight).real[:height]
        return v / v.std()

    broad, fine, dust = noise(500 * slender, 60), noise(90 * slender, 12), noise(16, 6, 1.0)
    cracks = np.abs(noise(150 * slender, 17, 1.6) + 0.25 * fine)
    cracks = np.clip(cracks / plates, 0, 1) ** 0.7
    rise = ndimage.gaussian_filter(cracks + 0.12 * fine + 0.05 * dust, 0.8, mode="wrap")
    slope = np.gradient(rise, axis=0)
    tone = np.clip(0.50 + 0.13 * broad + 0.12 * fine + 0.07 * dust, 0, 1)
    dark, bright = (np.array(c) for c in colors)
    shade = (0.58 + 0.42 * cracks) * (1 - 0.6 * np.clip(slope, -0.3, 0.3))
    return (dark + (bright - dark) * tone[..., None]) * shade[..., None], np.ones((height, width), np.float32)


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
    import time

    from PIL import Image

    start, made = time.time(), pictures()
    width, x, y, row = 2048, 0, 0, 0
    sheet = np.full((1600, width, 3), 0.18, np.float32)
    for name, (color, cover) in sorted(made.items(), key=lambda item: -item[1][1].shape[0]):
        h, w = cover.shape
        if x + w > width:
            x, y, row = 0, y + row, 0
        sheet[y : y + h, x : x + w] = color * cover[..., None] + 0.18 * (1 - cover[..., None])
        print(
            f"{name:12} {w} x {h}, {cover.mean():.0%} covered, mean color {(color * cover[..., None]).sum((0, 1)) / cover.sum()}"
        )
        x, row = x + w, max(row, h)
    print(f"{time.time() - start:.1f} s, {y + row} rows")
    shown = np.clip(sheet[: y + row], 0, 1)
    shown = np.where(shown <= 0.0031308, 12.92 * shown, 1.055 * shown ** (1 / 2.4) - 0.055)
    Image.fromarray((shown * 255 + 0.5).astype(np.uint8)).save(sys.argv[1])
