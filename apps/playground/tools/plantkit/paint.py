"""Paints the pictures that plants are made of: leaves, twigs, fronds and bark. Every place has its own leaves.py, which mixes the
colors and says which pictures its plants need.

Every leaf is a small bent surface. It is painted as many points, and the nearest one counts. Colors are linear.
"""

import numpy as np
from PIL import Image
from scipy import ndimage

#: Each picture is painted this many times finer in both directions and then made smaller, for smooth edges.
FINE = 3
#: Dark and light side of the bark that most trees here have.
BARK = ((0.040, 0.030, 0.022), (0.20, 0.155, 0.115))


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

    def fit(self, room=0.98):
        """Makes everything smaller, toward the middle of the left edge, until nothing would be cut off."""
        x, y = (max(np.abs(p[:, k]).max() for p, _ in self.points) * self.scale / FINE for k in (0, 1))
        share = min(1, room * self.width / x, room * self.height / 2 / y)
        self.points = [(p * np.float32(share), color) for p, color in self.points]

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


def frond(
    rng,
    width,
    height,
    wide,
    colors,
    pairs=26,
    lobes=6,
    slim=0.026,
    stalk=((0.05, 0.055, 0.018), (0.16, 0.16, 0.06)),
    withered=0.0,
):
    """A fern's frond from its foot at the left to its tip at the right. The more it has withered, from 0 to 1, the more its leaflets curl up."""
    canvas, high = Canvas(width, height, wide), wide * height / width
    reach = 0.985 * wide
    stem(
        canvas,
        [(0, 0, 0.002), (reach * 0.5, 0, 0.002), (reach, 0, 0.002)],
        np.array([0.0085, 0.006, 0.0018]) * wide / 0.7,
        stalk,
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

        def teeth(t, lobes=lobes):
            return (np.clip(1.05 - t, 0, 1) ** 0.75 * step(t, -0.02, 0.05)) * (
                0.74 + 0.30 * np.abs(np.sin(lobes * np.pi * t)) ** 0.7
            )

        if withered:
            long = long * (1 - 0.8 * withered * rng.random(pairs) ** 1.6)
            way, up = way + rng.normal(0, 0.45 * withered, (pairs, 3)), up + rng.normal(0, 0.7 * withered, (pairs, 3))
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


def show(made, path, width=2048):
    """All pictures on gray in one file, to look at them, and how much of each is covered."""
    x, y, row = 0, 0, 0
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
    print(f"{y + row} rows")
    shown = np.clip(sheet[: y + row], 0, 1)
    shown = np.where(shown <= 0.0031308, 12.92 * shown, 1.055 * shown ** (1 / 2.4) - 0.055)
    Image.fromarray((shown * 255 + 0.5).astype(np.uint8)).save(path)
