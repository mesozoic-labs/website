"""What plants are made of: the sheet with their pictures, pieces, and the forms that more than one place needs.

A plant is a list of pieces with four corners: a side of a stem, a part of a frond, a folded leaf, a card with a picture of a leafy
twig. Each piece knows from which distance to which it is to be seen: near ones are small and many, far ones large and few. They grow
and shrink one after another, so nobody sees the change. Here z is up; the file has y up.
"""

import numpy as np
from PIL import Image
from scipy import ndimage

from .paint import step, unit

WIDE = 2048  # The sheet with all pictures, in dots.
WOOD, CARD, LEAF = 0, 1, 2  # What a piece is: a card is lit like the round crown it belongs to, a leaf like a leaf.
FAR = 127.0  # Pieces that never go away. The air hides everything before that.


# ---------- the sheet with all pictures ----------
class Sheet:
    """All pictures on one sheet, and where each one lies."""

    def __init__(self, made):
        gap, x, y, row, self.at = 4, 0, 0, 0, {}
        for name, (_, cover) in sorted(
            made.items(), key=lambda item: (-item[1][1].shape[1] // WIDE, -item[1][1].shape[0])
        ):
            h, w = cover.shape
            if x + w > WIDE:
                x, y, row = 0, y + row + gap, 0
            self.at[name] = (x, y, w, h)
            x, row = x + w + gap, max(row, h)
        self.high = -(-(y + row) // 64) * 64
        color, cover = np.zeros((self.high, WIDE, 3), np.float32), np.zeros((self.high, WIDE), np.float32)
        for name, (x, y, w, h) in self.at.items():
            color[y : y + h, x : x + w], cover[y : y + h, x : x + w] = made[name]
        self.color, self.cover = color, cover

    def corners(self, name, left=0.0, right=1.0, low=0.0, high=1.0):
        """Where a part of a picture lies on the sheet, for the corners left low, right low, left high and right high."""
        x, y, w, h = self.at[name]
        u, v = (
            np.array([left, right, left, right]) * (w - 1) + x + 0.5,
            (1 - np.array([low, low, high, high])) * (h - 1) + y + 0.5,
        )
        return np.column_stack([u / WIDE, v / self.high])

    def save(self, path, quality=80):
        """Color flows on into what is not covered, so that edges keep their color when the picture gets smaller."""
        rgb, have = self.color * self.cover[..., None], self.cover
        full, known = np.where(have[..., None] > 0.02, self.color, 0), (have > 0.02).astype(np.float32)
        for sigma in (1.5, 6, 24, 96):
            near = ndimage.gaussian_filter(have, sigma, mode="wrap")
            blurred = np.stack([ndimage.gaussian_filter(rgb[..., k], sigma, mode="wrap") for k in range(3)], -1)
            fresh = (known == 0) & (near > 0.004)
            full[fresh], known[fresh] = (blurred / np.maximum(near, 1e-6)[..., None])[fresh], 1
        full[known == 0] = rgb.sum((0, 1)) / have.sum()
        shown = np.where(full <= 0.0031308, 12.92 * full, 1.055 * np.maximum(full, 1e-9) ** (1 / 2.4) - 0.055)
        dots = np.concatenate([shown, have[..., None]], -1)
        image = Image.fromarray((np.clip(dots, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")
        image.save(path, quality=quality, method=6, exact=True)


# ---------- pieces ----------
class Plant:
    """The pieces of one plant. Corners go left low, right low, left high, right high."""

    def __init__(self, name, sheet):
        self.name, self.sheet, self.parts = name, sheet, []

    def add(self, kind, corners, normals, spots, near=0.0, far=FAR, sway=0.0, shade=1.0):
        n = len(corners)
        full = lambda a, shape: np.broadcast_to(np.asarray(a, float), shape)  # noqa: E731
        if np.ndim(normals) == 2:
            normals = np.asarray(normals)[:, None]
        self.parts.append((
            np.full(n, kind), np.asarray(corners, float), full(normals, (n, 4, 3)), full(spots, (n, 4, 2)),
            full(near, n), full(far, n), full(sway, (n, 4)), full(shade, (n, 4)),
        ))  # fmt: skip

    def cards(self, picture, base, along, across, normals, near=0.0, far=FAR, sway=0.0, shade=1.0):
        """Flat cards that begin at base. picture is a name for each."""
        corners = np.stack(
            [base - across / 2, base + along - across / 2, base + across / 2, base + along + across / 2], 1
        )
        spots = np.array([self.sheet.corners(name) for name in picture])
        self.add(CARD, corners, normals, spots, near, far, sway, shade)

    def folded(self, picture, base, along, across, up, near=0.0, far=FAR, sway=0.0, shade=1.0, wide_at=0.42):
        """Single leaves of two triangles, folded along their middle. The picture shows them from corner to corner."""
        sides = base + wide_at * along
        corners = np.stack([base, sides - across / 2 + up, sides + across / 2 + up, base + along], 1)
        mean = unit(np.cross(along, across))
        mean = np.where((mean * up).sum(-1, keepdims=True) < 0, -mean, mean)
        lean = 0.8 * unit(across)
        normals = np.stack([mean, unit(mean + lean), unit(mean - lean), mean], 1)
        spots = np.array([self.sheet.corners(name) for name in picture])
        self.add(LEAF, corners, normals, spots, near, far, sway, shade)

    def tube(
        self,
        path,
        radii,
        around,
        picture="bark",
        near=0.0,
        far=FAR,
        sway=0.0,
        long=6.8,
        start=0.0,
        wavy=None,
        blunt=False,
    ):
        """A round stem. The bark runs along it, and its two sides mirror it, so there is no seam. If it is blunt, the light on its ends shows how round they are."""
        path, radii = np.asarray(path, float), np.asarray(radii, float)
        way = unit(np.gradient(path, axis=0))
        side = unit(np.cross(way[0], (0.31, 0.17, 0.93) if abs(way[0, 2]) < 0.8 else (0.9, 0.3, 0.1)))
        sides = []
        for w in way:  # The rings must not twist against each other.
            side = unit(side - (side @ w) * w)
            sides.append(side)
        sides = np.array(sides)
        other, turn = np.cross(way, sides), np.arange(around + 1) * 2 * np.pi / around
        out = np.cos(turn)[None, :, None] * sides[:, None] + np.sin(turn)[None, :, None] * other[:, None]
        r = radii[:, None] * (1 if wavy is None else wavy(np.arange(len(path))[:, None], turn[None, :]))
        ring = path[:, None] + r[..., None] * out
        x, y, w, h = self.sheet.at[picture]
        run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]) / long + start % 1
        if blunt:
            out = unit(out - way[:, None] * np.gradient(radii, run * long)[:, None, None])
        share = np.clip(np.pi * radii.max() / (long * h / WIDE), 0.12, 1) * (h - 1)
        v = (y + 0.5 + share * (1 - np.abs(2 * np.arange(around + 1) / around - 1))) / self.sheet.high
        i, k = (a.ravel() for a in np.meshgrid(np.arange(len(path) - 1), np.arange(around), indexing="ij"))
        a, b, c, d = (i, k), (i + 1, k), (i, k + 1), (i + 1, k + 1)
        base = np.floor(run[i])
        spots = np.stack([np.column_stack([run[p] - base, v[q]]) for p, q in (a, b, c, d)], 1)
        sway = np.broadcast_to(np.asarray(sway, float), len(path))
        self.add(WOOD, np.stack([ring[q] for q in (a, b, c, d)], 1), np.stack([out[q] for q in (a, b, c, d)], 1), spots, near, far,
                 np.stack([sway[p] for p, _ in (a, b, c, d)], 1))  # fmt: skip

    def ribbon(self, base, tip, wide, picture="stalk", near=0.0, far=FAR, sway=0.0, part=(0.1, 0.9), kind=LEAF):
        """Thin stalks as flat bands, each turned its own way. part says which piece of the picture they show. Light shines through them, but not through WOOD."""
        along = tip - base
        across = unit(np.cross(along, np.roll(along, 1, 1) + (0.1, 0.2, 0.05))) * np.reshape(wide, (-1, 1))
        corners = np.stack([base - across / 2, tip - across / 3, base + across / 2, tip + across / 3], 1)
        spots = np.broadcast_to(self.sheet.corners(picture, *part, 0.2, 0.8), (len(base), 4, 2))
        self.add(
            kind,
            corners,
            unit(np.cross(along, across) * 0.4 + (0, 0, 1)),
            spots,
            near,
            far,
            np.array([0, 1, 0, 1]) * np.reshape(sway, (-1, 1)),
        )

    def done(self):
        """All pieces, the ones that are seen from farthest away first."""
        parts = [np.concatenate(k) for k in zip(*self.parts)]
        order = np.argsort(-parts[5], kind="stable")
        return [k[order] for k in parts]

    def shaded(self, dense, power=1.0, low=0.0):
        """Darkens every corner by how much of the sky the leaves around it hide."""
        for k, part in enumerate(self.parts):
            shade = part[7] * (low + (1 - low) * dense(part[1].reshape(-1, 3)).reshape(-1, 4) ** power)
            self.parts[k] = (*part[:7], shade)


class Dense:
    """How open the sky is at a place among leaves that stand around the points at, each so many square metres large."""

    def __init__(self, at, area, cell, block=0.5):
        self.low, self.cell = at.min(0) - 2 * cell, cell
        count = np.ceil((at.max(0) + 2 * cell - self.low) / cell).astype(int)
        grid = np.histogramdd(
            at, count, [(a, a + n * cell) for a, n in zip(self.low, count)], weights=np.broadcast_to(area, len(at))
        )[0]
        self.grid = ndimage.gaussian_filter(grid / cell**3, 0.7) * block

    def __call__(self, p):
        turn, rise = 2.4 * np.arange(18), np.arcsin(np.linspace(-0.12, 0.98, 18))
        ways = np.column_stack([np.cos(turn) * np.cos(rise), np.sin(turn) * np.cos(rise), np.sin(rise)])
        weight, total = 0.35 + np.clip(ways[:, 2], 0, 1), 0
        steps = self.cell * (0.5 + np.arange(int(np.hypot(*self.grid.shape[:2]) * 0.6) + 2))
        for way, much in zip(ways, weight):
            at = (p[:, None] + way * steps[:, None] - self.low) / self.cell - 0.5
            deep = (
                ndimage.map_coordinates(self.grid, at.reshape(-1, 3).T, order=1, cval=0).reshape(len(p), -1).sum(1)
                * self.cell
            )
            total = total + much * np.exp(-deep)
        return total / weight.sum()


# ---------- forms ----------
def fork(rng, start, way, long, thick, levels, spread, found, bend=0.12, share=(0.55, 0.78)):
    """A stem that forks again and again: its level, 0 for the last twigs, then its path and thickness."""
    points = [np.array(start, float)]
    for _ in range(5):
        way = unit(way + rng.normal(0, bend, 3) + (0, 0, 0.05))
        points.append(points[-1] + way * long / 5)
    found.append((levels, np.array(points), thick * np.linspace(1, 0.55, 6)))
    for k in range(rng.integers(3, 5) if levels else 0):
        at, lean = points[5 if k == 0 else rng.integers(2, 6)], unit(way + rng.normal(0, spread, 3) * (1, 1, 0.6))
        fork(rng, at, lean, long * rng.uniform(*share), 0.55 * thick, levels - 1, spread, found, bend, share)


def gathered(found, level):
    """Where each fork of this level begins, and the middle of the last twigs that grow from it."""
    begin, middle = [], []
    for k, (one, path, _) in enumerate(found):
        if one != level:
            continue
        own = []
        for other, twig, _ in found[k + 1 :]:
            if other >= level:
                break
            if other == 0:
                own.append(twig[2:].mean(0))
        begin.append(path[0])
        middle.append(np.mean(own, 0))
    return np.array(begin), np.array(middle)


def rolled(rng, along, wide, upward=0.6):
    """For each card that points along: the way across it, turned at random, but with its upper edge up."""
    side = unit(np.cross(along, (0.02, 0.03, 1.0)))
    up = np.cross(side, unit(along))
    turn = (
        rng.uniform(0, np.pi, len(along))
        if upward <= 0
        else np.pi / 2 + rng.normal(0, 1 / upward, len(along)).clip(-1.5, 1.5)
    )
    return (np.cos(turn)[:, None] * side + np.sin(turn)[:, None] * up) * np.reshape(wide, (-1, 1))


def round_normals(rng, p, middle, size, jitter=0.35):
    """Which way each place of a round crown looks."""
    out = unit((p - middle) / size**2)
    return unit(
        out + rng.normal(0, jitter, (len(p), *[1] * (p.ndim - 2), 3))
        if p.ndim == 2
        else out + rng.normal(0, jitter, (len(p), 1, 3))
    )


def crown(plant, rng, middle, size, sway, jitter=0.30, lift=0.0):
    """Gives a function that adds cards to the plant. They are lit like the round crown that they are a part of, and lift turns them up a little."""

    def add(picture, base, along, across, near, far):
        plant.cards(picture, base, along, across, np.zeros((len(base), 3)), near, far)
        part = plant.parts[-1]
        normals = round_normals(rng, part[1], middle, size, jitter)
        plant.parts[-1] = (
            *part[:2],
            unit(normals + (0, 0, lift)) if lift else normals,
            *part[3:6],
            sway(part[1]),
            part[7],
        )

    return add


def arch(turn, long, rise, bend):
    """The middle of a frond as 31 points: it begins at 0, rises at this angle and bends down by that many degrees. Then which way it goes and which way it lies."""
    t, out = np.linspace(0, 1, 31), np.array([np.cos(turn), np.sin(turn), 0])
    lift = np.deg2rad(rise - bend * t**1.15)
    along = out * np.cos(lift)[:, None] + (0, 0, 1.0) * np.sin(lift)[:, None]
    return np.vstack([[0, 0, 0], np.cumsum(along, axis=0)[:-1]]) * long / 30, along, out


def frond(plant, name, spine, along, across, half, seen, hang=0.34, sway=0.035, dark=0.10):
    """A frond along its middle, half as wide as `half`. Its two sides hang down a little, or stand up where hang is below 0. Its foot is dark.

    seen says what is there from which distance to which: the points of the middle that count, how much wider it gets, near, far, and whether it is folded.
    """
    up = np.cross(along, across)
    up *= np.sign(up[:, 2:].sum())
    for at, wide, near, far, folded in seen:
        s = np.array(at) / 30
        ends = np.stack([s[:-1], s[1:], s[:-1], s[1:]], 1)
        for sign in (1, -1) if folded else (0,):
            if not folded:
                side, low = across * half * wide, up[at] * (0.7, 0.7, 1)
                corners = np.stack(
                    [spine[at][:-1] - side, spine[at][1:] - side, spine[at][:-1] + side, spine[at][1:] + side], 1
                )
                normals, part, shade = np.stack([low[:-1], low[1:], low[:-1], low[1:]], 1), (0.0, 1.0), 1.0
            else:
                side = across * sign * np.cos(hang) - up[at] * np.sin(hang)
                edge = spine[at] + side * half
                corners = np.stack([spine[at][:-1], spine[at][1:], edge[:-1], edge[1:]], 1)
                normal = unit(up[at] * np.cos(hang) + across * sign * np.sin(hang) * 1.3)
                normals, part = (
                    np.stack([normal[:-1], normal[1:], normal[:-1], normal[1:]], 1),
                    (0.5, 1.0 if sign > 0 else 0.0),
                )
                shade = dark + (1 - dark) * step(ends, 0.0, 0.80)
            spots = np.array([plant.sheet.corners(name, a, b, *part) for a, b in zip(s[:-1], s[1:])])
            plant.add(LEAF, corners, normals, spots, near, far, sway * ends**2, shade)


def fern(
    seed,
    sheet,
    count=(10, 14),
    reach=(0.75, 1.05),
    rise=(36, 62),
    bend=(70, 108),
    pictures=("frond 0",),
    high=0.40,
    area=0.0022,
    until=(42, 55),
):
    """Fronds that rise from one middle and arch over until they touch the ground, about 1.6 across.

    area is that of the leaves at each corner: with less of it the middle gets less dark. The last fronds are seen until so many metres away.
    """
    rng, plant = np.random.default_rng(seed), Plant("fern", sheet)
    for k in range(rng.integers(*count)):
        turn, long = 2.4 * k + rng.normal(0, 0.25), rng.uniform(*reach)
        spine, along, out = arch(turn, long, rng.uniform(*rise), rng.uniform(*bend))
        across = unit(np.array([-out[1], out[0], 0]) + rng.normal(0, 0.10, 3))
        half, name = high * long / 0.80 * 0.5 * 0.98, pictures[rng.integers(len(pictures))]
        swap, last, few = rng.uniform(6, 9.5), rng.uniform(13, 19), rng.uniform(22, 30)
        # Far away, a frond is one flat strip, and in the end only every second one is left.
        seen = [([0, 14, 30], 1.0, last - 0.5, few if k % 2 else 34, False)]
        if k % 2 == 0:
            seen.append(([3, 30], 1.5, 33, rng.uniform(*until), False))
        seen += [
            ([0, 5, 10, 15, 20, 25, 30], 1.0, 0, swap + 0.5, True),
            ([0, 10, 20, 30], 1.0, swap - 0.5, last + 0.5, True),
        ]
        frond(plant, name, spine, along, across, half, seen)
    at = np.concatenate([part[1].reshape(-1, 3) for part in plant.parts if part[4][0] == 0])
    plant.shaded(Dense(at, area, 0.09, 1.1), 1.0, 0.04)
    return plant


def log(seed, sheet, long, picture="bark", simple=FAR, worn=False, flare=0.0, buried=0.0):
    """A fallen trunk with ridges, stubs of branches and broken ends, or round ones if it is worn. It lies along x.

    From `simple` metres on, it is only a plain stem. flare says how much thicker its foot is, and buried how deep that lies in the ground, against its thickness.
    """
    rng, plant = np.random.default_rng(seed), Plant("log", sheet)
    count = int(2.4 * long)
    t = np.linspace(-0.5, 0.5, count)
    thick = 0.052 * long * (1 - 0.40 * (t + 0.5)) * (1 + flare * np.exp(-14 * (t + 0.5)))
    path = np.column_stack(
        [
            long * t,
            0.022 * long * np.sin(3.6 * t + 1),
            0.006 * long * np.sin(7 * t) + thick[0] * 0.82 - buried * thick[0] * (0.5 - t),
        ]
    )
    a, b = rng.normal(0, 1, (2, count, 7)), rng.uniform(0, 6.3, (7,))
    a = ndimage.gaussian_filter1d(a, 1.2, axis=1)
    wavy = lambda i, turn: 1 + sum(0.055 * a[0][i, k] * np.cos((k + 1) * turn + b[k]) for k in range(7))  # noqa: E731
    if worn:
        off, less = np.array([1.05, 0.98, 0.78, 0.45])[:, None] * (1.2, 0, 0.1), np.array([0.01, 0.38, 0.70, 0.92])
        whole, girth = (
            np.vstack([path[0] - thick[0] * off, path, path[-1] + thick[-1] * off[::-1]]),
            np.r_[thick[0] * less, thick, thick[-1] * less[::-1]],
        )
        plant.tube(
            whole,
            girth,
            16,
            picture,
            wavy=lambda i, turn: wavy((i - 4).clip(0, count - 1), turn),
            long=5.0,
            far=simple,
            blunt=True,
        )
    else:
        plant.tube(path, thick, 16, picture, wavy=wavy, long=5.0, far=simple)
    if simple < FAR:
        plant.tube(path[::2], thick[::2], 7, picture, near=simple - 1.5, long=5.0)
    side, up = np.array([0, 1.0, 0]), np.array([0, 0, 1.0])
    for end, sign in () if worn else ((0, -1), (count - 1, 1)):  # Broken ends: a dark hollow with a ragged edge.
        turn = np.arange(17) * 2 * np.pi / 16
        rim = path[end] + (np.cos(turn)[:, None] * side + np.sin(turn)[:, None] * up) * thick[end] * 0.97
        rim[:, 0] += sign * rng.uniform(-0.02, 0.10, 17) * thick[end] * 4 * (np.arange(17) < 16)
        rim[16] = rim[0]
        inner = path[end] + (rim - path[end]) * 0.45 - np.array([sign * 0.35 * thick[end], 0, 0])
        core = np.broadcast_to(inner.mean(0) - np.array([sign * 0.3 * thick[end], 0, 0]), inner.shape)
        for one, two, dark in ((rim, inner, 0.55), (inner, core, 0.25)):
            corners = np.stack([one[:-1], two[:-1], one[1:], two[1:]], 1)
            spots = np.broadcast_to(sheet.corners(picture, 0.10, 0.16, 0.1, 0.35), (16, 4, 2))
            plant.add(WOOD, corners, np.tile((sign * 1.0, 0, 0.15), (16, 1)), spots, far=simple, shade=dark)
    for k in rng.integers(count // 6, count - 3, 4):
        way = unit(np.array([0.5, *rng.normal(0, 1, 2)]) + (0, 0, 0.6))
        steps = np.linspace(0.3, rng.uniform(1.4, 3.2), 4)[:, None] * thick[k]
        plant.tube(
            path[k] + steps * way,
            thick[k] * np.linspace(0.32, 0.12, 4),
            6,
            picture,
            long=3.0,
            far=min(70, simple),
            start=rng.uniform(),
        )
    return plant


def stick(seed, sheet, picture="bark", tone=1.0):
    """A thin dead branch on the ground, about 0.8 long. tone makes its picture darker."""
    rng, plant, found = np.random.default_rng(seed), Plant("stick", sheet), []
    fork(rng, (-0.4, 0, 0.012), np.array([1.0, 0.1, 0.0]), rng.uniform(0.6, 0.9), 0.012, 1, 0.45, found, 0.10)
    for level, path, thick in found:
        path = path * (1, 1, 0.22) + (0, 0, 0.008)
        some = [0, 1, 2, 3, 4, 5] if level else [0, 2, 5]
        plant.tube(
            path[some], thick[some], 4 if level else 3, picture, long=1.6, far=26 if level else 18, start=rng.uniform()
        )
    plant.parts = [(*part[:7], tone * part[7]) for part in plant.parts]
    return plant
