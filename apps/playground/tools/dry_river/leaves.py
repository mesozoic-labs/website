"""Paints the pictures that the plants of the dry river are made of: ropy shoots with scale leaves, ginkgo fans, horsetails, dry fronds and wood.

    python tools/dry_river/leaves.py OUT.png        shows the whole sheet on gray

plants.py calls pictures(). The groups are known from the area or the region (see plants.py). Their colors are chosen, for the end of a dry
season. Colors are linear.
"""

import sys
from pathlib import Path

import numpy as np
from scipy import ndimage

sys.path.insert(1, str(Path(__file__).resolve().parents[1]))
from plantkit.paint import FULL, Canvas, bark, frond, kite, show, stem, step, unit

#: Dark and light side of each color.
SCALES = ((0.020, 0.028, 0.012), (0.145, 0.172, 0.084))  # The thick skin of these leaves makes their green gray.
BROWN_TIPS = ((0.050, 0.032, 0.016), (0.21, 0.135, 0.070))
YELLOWS = (
    ((0.150, 0.112, 0.014), (0.60, 0.470, 0.070)),
    ((0.115, 0.112, 0.016), (0.47, 0.450, 0.080)),
    ((0.135, 0.082, 0.014), (0.52, 0.330, 0.055)),
)
WOOD = ((0.034, 0.026, 0.020), (0.150, 0.120, 0.092))
GRAY_BARK = ((0.036, 0.029, 0.023), (0.205, 0.168, 0.132))
BLEACHED = ((0.215, 0.172, 0.122), (0.600, 0.505, 0.370))
GREEN_STEM = ((0.032, 0.046, 0.019), (0.160, 0.196, 0.080))
STRAW_STEM = ((0.110, 0.080, 0.034), (0.460, 0.365, 0.170))
DRY_FERN = ((0.105, 0.064, 0.030), (0.500, 0.325, 0.155))
STIFF = ((0.020, 0.036, 0.014), (0.125, 0.172, 0.066))


# ---------- conifers with scale leaves ----------
def rope(canvas, rng, path, thick, colors=SCALES, tone=0.45, scale=0.75):
    """A shoot covered with small thick leaves, `scale` times as long as it is thick. They lie on it like the scales of a fish, so it looks like a rope."""
    path = np.asarray(path, float)
    long = np.linalg.norm(np.diff(path, axis=0), axis=1).sum()
    count = 2 + int(canvas.scale * 1.4 * long)
    t, at = np.linspace(0, 1, count), np.linspace(0, 1, len(path))
    middle = np.column_stack([np.interp(t, at, path[:, k]) for k in range(3)])
    way = unit(np.gradient(middle, axis=0))
    side = unit(np.cross(way, (0, 0, 1.0)) + (1e-6, 0, 0))
    r = (
        0.5
        * thick
        * (1 - 0.35 * t)
        * np.sqrt((1 - ((t * long - long + 0.6 * thick) / (0.6 * thick)).clip(0, 1) ** 2).clip(0.05))
    )  # Its tip is round.
    a = np.linspace(-1, 1, 3 + int(thick * canvas.scale * 1.5))
    # Each row of leaves stands in the gaps of the one before. Across is the angle around the shoot: about three of them are seen side by side.
    row, column = t * long / (scale * thick) + rng.uniform(), np.arcsin(a) / 1.05
    across = column[None, :] + 0.5 * (np.floor(row) % 2)[:, None] + rng.uniform()
    along, beside = (row % 1.0)[:, None], np.abs(across % 1.0 - 0.5) * 2
    bump = along * (1 - 0.8 * beside**2)  # Each leaf rises toward its free tip.
    p = (
        middle[:, None]
        + (side[:, None] * a[None, :, None] + np.array([0, 0, 1.0]) * np.sqrt(1 - a**2)[None, :, None])
        * (r[:, None] * (0.86 + 0.26 * bump))[..., None]
    )
    lit = (
        0.55 + 0.30 * (side[:, None, 1] * a[None, :]) + 0.20 * np.sqrt(1 - a**2)[None, :]
    )  # The light comes from above.
    dark, bright = (np.array(c) for c in colors)
    shade = (tone + 0.16 * t[:, None] + 0.42 * (bump - 0.45) - 0.30 * (beside > 0.80) - 0.22 * (along < 0.16)).clip(
        0, 1.1
    )
    canvas.put(p, (dark + (bright - dark) * shade[..., None]) * (0.45 + 0.75 * lit)[..., None])


def curved(start, way, long, rise, side=0.0, points=8):
    """A path that bends up by `rise` and to its side while it goes on."""
    way, t = unit(np.asarray(way, float)), np.linspace(0, 1, points)[:, None]
    flat = np.array([-way[1], way[0], 0.0])
    return np.asarray(start) + long * (way * t + (np.array([0, 1.0, 0]) * rise + flat * side) * t**2)


def plume(canvas, rng, start, way, long, thick, slim=0.34, apart=0.030, rise=0.12, levels=2, tone=0.45, dry=0.05):
    """A shoot with side shoots that get shorter toward its tip, so that it ends in a point. They bend up by `rise`, or hang if that is below 0."""
    path = curved(start, way, long, rng.normal(rise, 0.07), rng.normal(0, 0.12))
    rope(
        canvas,
        rng,
        path,
        thick,
        BROWN_TIPS if rng.random() < dry else SCALES,
        np.clip(rng.normal(tone, 0.08), 0.1, 0.95),
    )
    count = max(2, int(long / apart)) if levels else 0
    for k, s in enumerate(np.linspace(0.10, 0.96, count) + rng.uniform(-0.02, 0.02, count)):
        at = np.array([np.interp(s, np.linspace(0, 1, len(path)), path[:, c]) for c in range(3)])
        along, turn = (
            unit(path[min(int(s * 7) + 1, 7)] - path[min(int(s * 7), 6)]),
            (1 if k % 2 else -1) * rng.uniform(0.40, 0.85),
        )
        out = np.array(
            [
                along[0] * np.cos(turn) - along[1] * np.sin(turn),
                along[0] * np.sin(turn) + along[1] * np.cos(turn),
                along[2] + rng.normal(0.05, 0.38),
            ]
        )
        plume(
            canvas,
            rng,
            at,
            out,
            slim * long * (1.05 - s) ** 0.6 * rng.uniform(0.65, 1.15),
            0.88 * thick,
            slim,
            apart,
            rise,
            levels - 1,
            tone + 0.05,
            dry,
        )


def spray(rng, width, height, wide, plumes, thick, apart, rise, levels, inner=0.12):
    """The leafy end of a branch: it grows from the left edge to the right and carries plumes of ropy shoots on both sides. The last one goes on where it ends."""
    canvas, high = Canvas(width, height, wide), wide * height / width
    x = np.linspace(0, 0.72 * wide, 9)
    main = np.column_stack([x, 0.10 * high * np.sin(4.0 * x / wide + rng.uniform(0, 6)) * x / wide, 0 * x - 0.02])
    stem(canvas, main, np.array([0.016, 0.011, 0.007]) * wide, WOOD, 0.30)
    for k in range(plumes):
        s = inner + (1 - inner) * k / (plumes - 1)
        at = np.array([np.interp(s, np.linspace(0, 1, 9), main[:, c]) for c in range(3)])
        turn = (1 if k % 2 else -1) * rng.uniform(0.45, 0.95) * (1 - 0.9 * s**4)
        long = min(0.50 * high / max(abs(np.sin(turn)), 0.35), 0.97 * (wide - at[0]) / np.cos(turn)) * rng.uniform(
            0.70, 1.0
        )
        plume(
            canvas,
            rng,
            at,
            (np.cos(turn), np.sin(turn), rng.uniform(-0.3, 0.5)),
            long,
            thick,
            0.34,
            apart,
            rise,
            levels,
            rng.uniform(0.30, 0.55),
        )
    canvas.fit()
    return canvas.picture(0.30)


# ---------- ginkgos ----------
def fans(canvas, rng, base, way, up, size, colors, slit=0.55, light=(0.25, 0.75, 0.6)):
    """Leaves like fans: they begin at base, open along way and show their upper side to up. A slit parts each in the middle."""
    way = unit(way)
    side = unit(np.cross(up, way))
    up, lamp = np.cross(way, side), unit(np.array(light, float))
    size = np.broadcast_to(size, len(base))
    for k in range(len(base)):
        r = np.linspace(0.02, 1, 3 + int(size[k] * canvas.scale * 1.35))[:, None]
        wide, bend, phase = rng.uniform(0.80, 1.12), rng.uniform(-0.25, 0.45), rng.uniform(0, 6.3)
        turn = np.linspace(-wide, wide, 5 + int(2.6 * size[k] * canvas.scale))[None, :]
        # Its outer edge is wavy. It is cut in the middle, and a little on both sides of that.
        edge = 1 + 0.045 * np.sin(9 * turn + phase) - 0.10 * (turn / wide) ** 6
        for middle, deep, narrow in (
            (0, slit * rng.uniform(0.7, 1.1), 0.085),
            (0.5 * wide, 0.22 * rng.random(), 0.05),
            (-0.5 * wide, 0.22 * rng.random(), 0.05),
        ):
            edge = edge * (1 - deep * (1 - np.abs(turn - middle) / narrow).clip(0, 1) ** 0.45)
        far = r * edge
        wave = 0.10 * np.sin(3.2 * turn + phase) * far + bend * 0.35 * far**2
        p = base[k] + size[k] * (
            way[k] * (far * np.cos(turn))[..., None]
            + side[k] * (far * np.sin(turn))[..., None]
            + up[k] * wave[..., None]
        )
        facing = unit(
            up[k]
            - side[k] * (0.32 * np.cos(3.2 * turn + phase))[..., None] * far[..., None]
            - way[k] * (0.7 * bend * far)[..., None]
        )
        lit = facing @ lamp
        lit = np.where(facing[..., 2] < 0, 0.45 - 0.25 * lit, lit)  # Its lower side is seen: light comes through.
        dark, bright = (np.array(c) for c in colors[rng.choice(len(colors), p=(0.60, 0.22, 0.18))])
        veins = 0.05 * np.cos(46 * turn) * step(far, 0.2, 0.5)
        tone = np.clip(rng.normal(0.55, 0.17) + veins + 0.10 * (far - 0.5) - 0.16 * (r > 0.93), 0, 1.1)
        canvas.put(p, (dark + (bright - dark) * tone[..., None]) * (0.50 + 0.62 * np.clip(lit, -0.25, 1))[..., None])


def ginkgo(rng, width, height, wide, shoots, size, apart, thick=1.0):
    """A long shoot of a ginkgo with side shoots. All along them sit short spurs, and from each hang a few fans on thin stalks."""
    canvas, high = Canvas(width, height, wide), wide * height / width
    x = np.linspace(0, 0.90 * wide, 11)
    paths = [np.column_stack([x, 0.05 * high * np.sin(3.5 * x / wide + rng.uniform(0, 6)) * x / wide, 0 * x])]
    for k in range(shoots):
        s, turn = 0.08 + 0.80 * k / shoots, (1 if k % 2 else -1) * rng.uniform(0.40, 0.80)
        at = np.array([np.interp(s, np.linspace(0, 1, 11), paths[0][:, c]) for c in range(3)])
        long = min(0.40 * high / np.sin(abs(turn)), 0.86 * (wide - at[0]) / np.cos(turn)) * rng.uniform(0.62, 1.0)
        paths.append(curved(at, (np.cos(turn), np.sin(turn), rng.uniform(-0.35, 0.35)), long, 0.12))
    for k, path in enumerate(paths):
        stem(
            canvas, path, np.array([0.015, 0.009, 0.005] if k == 0 else [0.008, 0.004]) * thick * wide**0.5, WOOD, 0.42
        )
        long = np.linalg.norm(np.diff(path, axis=0), axis=1).sum()
        for s in np.linspace(0.05, 1, max(2, int(long / apart))) + rng.normal(0, 0.012, max(2, int(long / apart))):
            if rng.random() < 0.10:
                continue  # This spur has already lost its leaves.
            at = np.array([np.interp(s, np.linspace(0, 1, len(path)), path[:, c]) for c in range(3)])
            n = rng.integers(3, 6)
            turn = rng.uniform(0, 2 * np.pi, n)
            hang = np.column_stack([np.cos(turn) * 0.8, np.sin(turn) * 0.75 - 0.35, rng.uniform(-0.2, 0.9, n)])
            begin = at + unit(hang) * size * rng.uniform(0.35, 0.8, n)[:, None]
            for b in begin:
                stem(canvas, [at, 0.5 * (at + b) + (0, 0.08 * size, 0), b], 0.0016 * wide**0.5, YELLOWS[1], 0.5)
            far = size * rng.uniform(0.75, 1.15, n)
            tip = begin + unit(hang + (0, -0.35, 0)) * far[:, None]
            keep = (np.abs(tip[:, 1]) < 0.49 * high) & (tip[:, 0] < 0.99 * wide) & (tip[:, 0] > 0.01 * wide)
            if keep.any():
                fans(
                    canvas,
                    rng,
                    begin[keep],
                    (hang + (0, -0.35, 0))[keep],
                    (rng.normal(0, 0.55, (n, 3)) + (0, 0.25, 0.9))[keep],
                    far[keep],
                    YELLOWS,
                )
    return canvas.picture(0.45)


def carpet(rng, size, wide, count):
    """Fans that lie on the ground, seen from above, fewer toward the edges."""
    canvas = Canvas(size, size, wide, -0.5 * wide)
    at = rng.normal(0, 0.21 * wide, (count, 2))
    at = at[np.hypot(*at.T) < 0.45 * wide]
    turn, n = rng.uniform(0, 2 * np.pi, len(at)), len(at)
    base = np.column_stack([at, rng.uniform(0, 0.012, n)])
    way, up = np.column_stack([np.cos(turn), np.sin(turn), 0 * turn]), rng.normal(0, 0.22, (n, 3)) + (0, 0, 1)
    fans(canvas, rng, base, way, up, rng.uniform(0.045, 0.072, n), YELLOWS, light=(0.3, 0.5, 0.8))
    return canvas.picture(0.7)


# ---------- horsetails ----------
def jointed(canvas, rng, path, thick, colors, apart=0.055, tone=0.5):
    """A stem with ribs and joints. Around each joint lies a small sheath with a pale ring and a dark one."""
    path, long = np.asarray(path, float), np.linalg.norm(np.diff(path, axis=0), axis=1).sum()
    count = 2 + int(canvas.scale * 1.4 * long)
    t = np.linspace(0, 1, count)
    middle = np.column_stack([np.interp(t, np.linspace(0, 1, len(path)), path[:, k]) for k in range(3)])
    side = unit(np.cross(unit(np.gradient(middle, axis=0)), (0, 0, 1.0)))
    a = np.linspace(-1, 1, 3 + int(thick * canvas.scale * 1.5))
    color, wide = segments(t * long / apart + rng.uniform(), np.arcsin(a) / np.pi + 0.5, colors, tone)
    r = 0.5 * thick * (1 - 0.45 * t) * wide
    p = (
        middle[:, None]
        + side[:, None] * (r[:, None] * a)[..., None]
        + np.array([0, 0, 1.0]) * (r[:, None] * np.sqrt(1 - a**2))[..., None]
    )
    canvas.put(p, color * (0.62 + 0.45 * np.sqrt(1 - a**2) + 0.18 * a)[None, :, None])


def segments(joint, around, colors, tone=0.5):
    """The color of a horsetail's stem and how much wider it is there: joint counts the joints along it, around goes from 0 to 1 over its visible half."""
    dark, bright = (np.array(c) for c in colors)
    along = joint % 1.0
    ribs = 0.5 + 0.5 * np.cos(2 * np.pi * 7 * around)
    shade = tone + 0.20 * (ribs[None, :] - 0.5) + 0.10 * np.sin(1.7 * np.floor(joint))[:, None] + 0.12 * along[:, None]
    color = dark + (bright - dark) * shade.clip(0, 1)[..., None]
    ring = (step(along, 0.80, 0.83) - step(along, 0.93, 0.95))[:, None, None]  # The sheath of the joint above.
    teeth = (step(along, 0.92, 0.95) * (1 - step(along, 0.985, 1.0)))[:, None, None]
    color = color + (0.55 * bright + (0.10, 0.075, 0.04) - color) * 0.75 * ring
    color = color + (np.array((0.018, 0.013, 0.008)) - color) * 0.85 * teeth
    return color, 1 + 0.16 * (step(along, 0.80, 0.86) - step(along, 0.95, 1.0))


def cane(seed, width, height, colors, joints=40):
    """The skin of a horsetail as a band that repeats along its stem."""
    rng = np.random.default_rng(seed)
    x = (np.arange(width) + 0.5) / width
    bent = (
        joints * x + 0.22 * np.sin(2 * np.pi * 3 * x + rng.uniform(0, 6)) + 0.15 * np.sin(2 * np.pi * 7 * x)
    )  # Not all joints are as far apart.
    color, _ = segments(bent, (np.arange(height) + 0.5) / height * 0.5, colors)
    spots = ndimage.gaussian_filter(rng.normal(size=(height, width)), (0.6, 5), mode="wrap")
    return (color.transpose(1, 0, 2) * (1 + 0.8 * spots)[..., None]).clip(0).astype(np.float32), np.ones(
        (height, width), np.float32
    )


def reeds(rng, size, wide, count, colors, high, broken=0.0):
    """A stand of horsetails, seen from its side. Some of the dry ones are bent at a joint, or only a stump is left."""
    canvas = Canvas(size, size, wide, -0.5 * wide, 0)
    for k in range(count):
        x, tall = rng.normal(0, 0.17 * wide), wide * rng.uniform(*high)
        foot, lean = (
            np.array([np.clip(x, -0.42 * wide, 0.42 * wide), 0, rng.uniform(-0.2, 0.2) * wide]),
            rng.normal(0.18 * x / wide, 0.07),
        )
        way, thick = np.array([np.sin(lean), np.cos(lean), rng.normal(0, 0.1)]), rng.uniform(0.0110, 0.0170)
        tone = rng.normal(0.5, 0.14)
        if rng.random() > broken:
            jointed(
                canvas, rng, curved(foot, way, tall, 0, rng.normal(0, 0.05)), thick, colors[k % len(colors)], tone=tone
            )
            continue
        snap = rng.uniform(0.15, 0.7) * tall
        knee = foot + way * snap
        jointed(canvas, rng, [foot, knee], 0.9 * thick, colors[k % len(colors)], tone=tone)
        fall, rest = rng.choice((-1, 1)) * rng.uniform(1.2, 2.5), tall - snap
        if rng.random() < 0.75:
            tip = knee + rest * np.array([np.sin(fall), np.cos(fall), rng.uniform(-0.3, 0.3)])
            tip[1] = max(tip[1], 0.01)
            tip[0] = np.clip(tip[0], -0.47 * wide, 0.47 * wide)
            jointed(canvas, rng, [knee, tip], 0.8 * thick, colors[k % len(colors)], tone=tone)
    return canvas.picture(0.6, 0.06 * wide)


# ---------- all pictures ----------
def bone(seed, width, height):
    """Old bone that lay in the sun: pale and smooth, with soft stains and fine cracks along it. The band repeats."""
    rng = np.random.default_rng(seed)

    def soft(across, along):
        return (lambda a: a / a.std())(
            ndimage.gaussian_filter(rng.normal(size=(height, width)), (across, along), mode="wrap")
        )

    tone = 0.62 + 0.13 * soft(5, 60) + 0.05 * soft(1.2, 9) - 0.40 * (1 - np.abs(soft(1.0, 34)) / 0.10).clip(0)
    dark, bright = np.array((0.230, 0.185, 0.135)), np.array((0.660, 0.600, 0.500))
    return (dark + (bright - dark) * tone.clip(0, 1)[..., None]).astype(np.float32), np.ones(
        (height, width), np.float32
    )


def recipes():
    """Every picture by name, and how it is painted. The ones that are as wide as the sheet repeat along it."""
    rng = np.random.default_rng
    fern, dead = dict(colors=DRY_FERN, stalk=DRY_FERN), ((0.055, 0.034, 0.016), (0.270, 0.180, 0.090))
    return {
        "bark": lambda: bark(1, 2048, 112, GRAY_BARK, 2.2, 0.62),
        "bleached": lambda: bark(3, 2048, 112, BLEACHED, 3.4, 0.42),
        "bone": lambda: bone(4, 2048, 40),
        "green cane": lambda: cane(5, 2048, 14, GREEN_STEM),
        "straw cane": lambda: cane(6, 2048, 14, STRAW_STEM),
        # The shoots of one kind of conifer turn up, those of the other one hang.
        **{
            f"spray {k}": lambda k=k: spray(rng((17, 14)[k]), 384, 272, 1.10, 9, 0.0125, 0.030, (0.16, -0.14)[k], 2)
            for k in range(2)
        },
        **{
            f"bough {k}": lambda k=k: spray(
                rng((21, 13)[k]), 416, 256, 2.0, 13, 0.025, 0.048, (0.18, -0.16)[k], 1, 0.10
            )
            for k in range(2)
        },
        **{f"ginkgo twig {k}": lambda k=k: ginkgo(rng(30 + k), 400, 288, 1.45, 4, 0.066, 0.062) for k in range(2)},
        **{
            f"ginkgo bough {k}": lambda k=k: ginkgo(rng(40 + k), 384, 280, 3.0, 9, 0.080, 0.105, 1.15) for k in range(2)
        },
        "carpet": lambda: carpet(rng(50), 256, 1.3, 170),
        "dry frond 0": lambda: frond(rng(60), 448, 208, 0.80, pairs=21, lobes=5, slim=0.030, withered=0.50, **fern),
        "dry frond 1": lambda: frond(rng(61), 448, 160, 0.80, pairs=24, lobes=4, slim=0.026, withered=0.70, **fern),
        "stiff leaf": lambda: frond(
            rng(62), 512, 128, 1.00, STIFF, 32, 0, 0.0215, ((0.06, 0.05, 0.02), (0.24, 0.20, 0.09))
        ),
        "dead leaf": lambda: frond(rng(63), 448, 104, 1.00, dead, 28, 0, 0.0165, DRY_FERN, 0.6),
        "leaf foot": lambda: kite(rng(64), 48, 0.11, 0.95, WOOD, FULL, 0.75),
        "green reeds": lambda: reeds(rng(70), 256, 0.95, 38, (GREEN_STEM,), (0.42, 0.94)),
        "straw reeds": lambda: reeds(rng(71), 256, 0.95, 32, (STRAW_STEM,), (0.35, 0.92), 0.5),
        "mixed reeds": lambda: reeds(rng(72), 256, 0.95, 35, (GREEN_STEM, STRAW_STEM, GREEN_STEM), (0.35, 0.88), 0.2),
    }


def pictures():
    return {name: paint() for name, paint in recipes().items()}


if __name__ == "__main__":
    show(pictures(), sys.argv[1])
