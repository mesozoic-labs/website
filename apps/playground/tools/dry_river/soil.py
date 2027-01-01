"""What the bed of the dry river is made of: tiles that repeat without a seam, two of 4 m and one of 2 m.

    python tools/dry_river/soil.py         writes soil.webp, mud.webp, strewn.webp and order.webp into places/dry_river
    python tools/dry_river/soil.py sand    only the first one. The others are called mud and pebbles.

soil.webp    how high the sand is, from black to white: the ripples that the last slow water has left, 50 to 90 mm apart and 8 to 14 mm high
mud.webp     how high dry mud is: plates 80 to 180 mm wide with curled edges, and cracks 8 to 20 mm wide between them
strewn.webp  how pebbles of 10 to 45 mm change the color of the sand, light and shadow included. The gray of BARE changes nothing.
order.webp   which of them come first: where pebbles lie on 30 % of the places, those darker than 30 % are shown

Rippled sand, cracked mud and pebbles are what such a river leaves behind. Their sizes and colors are chosen. The pebbles are painted
in the light of place.json: after you move its sun, make them again.
"""

import json
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree

from land import FOLDER, noise, step

POINTS, WIDE = 2048, 4.0
#: The way the water flowed, for its ripples: x and z. They lie across it. Seen from the first view their steep sides are the shaded ones.
FLOW = np.array([-0.90, 0.44])
#: The tile of the pebbles is smaller, for they lie in tongues that are hardly wider. So many of them are put on it.
DOTS, REACH, PEBBLES = 1024, 2.0, 11000
#: The brightness in strewn.webp that leaves the sand as it is, and the mean color of the sand itself.
BARE, SAND = 1 / 3, np.array([0.400, 0.302, 0.180])
#: What pebbles are made of, and how often: gray, tan, brown, dull red, dark, and white quartz.
STONES = np.array(
    [
        (0.23, 0.205, 0.175),
        (0.34, 0.255, 0.165),
        (0.175, 0.125, 0.085),
        (0.235, 0.115, 0.075),
        (0.085, 0.078, 0.070),
        (0.47, 0.42, 0.35),
    ]
)
OFTEN = (0.32, 0.27, 0.17, 0.12, 0.07, 0.05)
#: How much of the light on level ground comes from the sky and not from the sun.
SKY = 0.30


def hills(long, seed, slope=1.6, stretch=1.0):
    return noise(long, seed, POINTS, WIDE, slope, stretch)


def rippled(seed=1, points=512):
    """The phase of every place in its ripple, from 0 to 1, how far it is from crest to crest there, and how strong the ripple is. Crests wind, split and end."""
    k = np.fft.fftfreq(points, 1 / points)
    ahead, aside = k[None, :] * FLOW[0] + k[:, None] * FLOW[1], k[:, None] * FLOW[0] - k[None, :] * FLOW[1]
    with np.errstate(divide="ignore"):
        long = np.log(np.hypot(ahead, aside) * 0.070 / WIDE)
    band = np.exp(
        -0.5 * (long / 0.18) ** 2 - 0.5 * (np.arctan2(aside, ahead) / 0.60) ** 2
    )  # Only waves of about 7 cm that run about this way.
    rng = np.random.default_rng(seed)
    waves = np.fft.fft2(rng.normal(size=(points, points)) + 1j * rng.normal(size=(points, points))) * band
    for _ in range(
        6
    ):  # All of them get equally strong, as far as they fit together. What does not fit stays: there crests split.
        field = np.fft.ifft2(waves)
        waves = np.fft.fft2(field / np.abs(field)) * band
    full, half = np.zeros((POINTS, POINTS), complex), points // 2
    full[:half, :half], full[:half, -half:], full[-half:, :half], full[-half:, -half:] = (
        waves[:half, :half],
        waves[:half, -half:],
        waves[-half:, :half],
        waves[-half:, -half:],
    )
    field = np.fft.ifft2(full) * (POINTS / points) ** 2
    turn = [
        np.angle(np.roll(field, -1, axis) * np.conj(np.roll(field, 1, axis))) / (4 * np.pi * WIDE / POINTS)
        for axis in (0, 1)
    ]
    return (
        np.angle(field) / (2 * np.pi) % 1,
        1 / np.hypot(*turn).clip(1 / 0.2, 1 / 0.03),
        np.abs(field) / np.median(np.abs(field)),
    )


def sand():
    """The height of the sand in metres."""
    part, long, strong = rippled()
    crest = 0.70
    climbs = np.where(part < crest, (part / crest) ** 1.3, ((1 - part) / (1 - crest)) ** 0.9)
    long = gaussian_filter(long, 24, mode="wrap")
    high = (
        climbs
        * (0.150 * long).clip(0.007, 0.0135)
        * strong.clip(0, 1.1)
        * (1 + 0.30 * hills(0.7, 3, 2.4)).clip(0.25, 1.5)
    )
    high = gaussian_filter(high, 1.1, mode="wrap")
    high += 0.0018 * hills(0.8, 4, 2.6) + 0.0005 * hills(0.12, 5, 2.4) + 0.00022 * hills(0.02, 6, 1.2)
    return high


def even(rng, count, rounds):
    """So many places on the tile, by chance but evenly spread: each one moves to the middle of what is nearest to it."""
    at = rng.uniform(0, WIDE, (count, 2))
    for _ in range(rounds):
        tries = rng.uniform(0, WIDE, (count * 60, 2))
        mine = cKDTree(at, boxsize=WIDE).query(tries)[1]
        off = (tries - at[mine] + WIDE / 2) % WIDE - WIDE / 2
        at = (
            at
            + np.column_stack([np.bincount(mine, off[:, k], count) for k in (0, 1)])
            / np.bincount(mine, minlength=count).clip(1)[:, None]
        ) % WIDE
    return at


def cracked():
    """The height of dry mud in metres. It shrinks and tears: first into large pieces, with wide cracks between them, and then each piece into plates."""
    rng = np.random.default_rng(7)
    places = (np.arange(POINTS) + 0.5) / POINTS * WIDE
    x, z = np.meshgrid(places, places)
    x, z = (
        (at + 0.013 * hills(0.20, seed, 3.4) + 0.0011 * hills(0.040, seed + 2, 2.8)) % WIDE
        for at, seed in ((x, 21), (z, 22))
    )
    plates = even(rng, int((WIDE / 0.128) ** 2), 2)
    pieces = cKDTree(even(rng, int((WIDE / 0.40) ** 2), 2), boxsize=WIDE).query(plates)[1]
    far, which = cKDTree(plates, boxsize=WIDE).query(np.column_stack([x.ravel(), z.ravel()]), k=5, workers=2)
    own, inside = which[:, 0], np.full(POINTS**2, 1.0)
    for k in range(
        1, 5
    ):  # How far it is to the nearest crack, whose sides stand half its width away from the middle between two plates.
        other = which[:, k]
        apart = np.linalg.norm((plates[other] - plates[own] + WIDE / 2) % WIDE - WIDE / 2, axis=1)
        wide = np.where(pieces[own] == pieces[other], 0.0035, 0.0080) * (1 + 0.45 * np.sin(own * other * 1.7))
        inside = np.minimum(inside, (far[:, k] ** 2 - far[:, 0] ** 2) / (2 * apart) - wide)
    inside = inside.reshape(POINTS, POINTS) + 0.0004 * hills(0.03, 25, 2.4)
    lean, up = rng.normal(0, 0.020, (len(plates), 2)), rng.normal(0, 0.0016, len(plates))
    off = [((at.ravel() - plates[own, k] + WIDE / 2) % WIDE - WIDE / 2) * lean[own, k] for k, at in enumerate((x, z))]
    curl = rng.uniform(0.004, 0.011, len(plates))[own].reshape(POINTS, POINTS)
    high = 0.026 + (off[0] + off[1] + up[own]).reshape(POINTS, POINTS) + curl * np.exp(-inside.clip(0) / 0.020)
    high += 0.0010 * hills(0.09, 26, 2.8) + 0.0003 * hills(0.022, 27, 2.0)
    high -= (
        0.0024 * (1 - np.abs(hills(0.16, 29, 2.6)) / 0.030).clip(0) * step(hills(0.25, 30, 2.4), 0.3, 1.3)
    )  # Hair cracks that end inside of a plate.
    return high * step(inside, -0.0034, 0.0016), inside


def to_sun():
    """The way to the sun: x, up and z, as light.ts works it out."""
    light = json.loads((FOLDER / "place.json").read_text())["light"]
    up, side = np.deg2rad(light["height"]), np.deg2rad(90 + light["side"])
    return np.array([np.cos(up) * np.sin(side), np.sin(up), np.cos(up) * np.cos(side)])


def strewn():
    """The picture of the pebbles, and which of them come first. What is put later lies on top."""
    rng, sun, gap = np.random.default_rng(12), to_sun(), REACH / DOTS
    color, order = np.full((DOTS, DOTS, 3), BARE), np.ones((DOTS, DOTS))
    covered, grain = np.zeros((DOTS, DOTS), bool), noise(0.012, 13, DOTS, REACH, 1.2)
    fall = -sun[[0, 2]] / sun[1]  # How far a shadow falls for each metre of height.
    for k in range(PEBBLES):
        wide = 0.5 * (0.009 + 0.036 * rng.random() ** 3.2)
        long, turn, a, b = wide * rng.uniform(1.0, 1.55), *rng.uniform(0, 2 * np.pi, 3)
        tall = wide * rng.uniform(0.45, 0.95)
        spot, reach = rng.uniform(0, REACH, 2), int((long * 1.15 + 2.2 * tall) / gap) + 2
        near = np.arange(-reach, reach + 1)
        i, j = (spot / gap).astype(int)
        g = np.ix_((j + near) % DOTS, (i + near) % DOTS)
        dx, dz = np.meshgrid((i + near + 0.5) * gap - spot[0], (j + near + 0.5) * gap - spot[1])

        def out(dx, dz):
            """How far out a place lies: 0 in the middle of the pebble, 1 at its edge."""
            u, v = (dx * np.cos(turn) + dz * np.sin(turn)) / long, (dz * np.cos(turn) - dx * np.sin(turn)) / wide
            way = np.arctan2(v, u)
            return np.hypot(u, v) * (1 + 0.07 * np.cos(2 * way + a) + 0.05 * np.cos(3 * way + b))

        far = out(dx, dz)
        cover = np.clip((1 - far) * wide / gap + 0.5, 0, 1)
        high = tall * (1 - far.clip(0, 1) ** 2.4) ** 0.55
        shade = np.zeros_like(cover)
        for share in (
            0.2,
            0.4,
            0.6,
            0.8,
            0.95,
        ):  # Its shadow, slice by slice: the higher a slice, the smaller it is and the farther its shadow falls.
            slice_ = (1 - share ** (1 / 0.55)) ** (1 / 2.4)
            shade = np.maximum(
                shade,
                np.clip(
                    (slice_ - out(dx - fall[0] * share * tall, dz - fall[1] * share * tall)) * wide / gap + 0.5, 0, 1
                ),
            )
        shade = np.maximum(gaussian_filter(shade, 0.7), 0.45 * gaussian_filter(cover, 1.5))
        slope_z, slope_x = np.gradient(high, gap)
        steep = np.sqrt(1 + slope_x**2 + slope_z**2)
        sunny = (sun[1] - slope_x * sun[0] - slope_z * sun[2]).clip(0) / steep / sun[1]
        light = SKY * (0.45 + 0.55 / steep) + (1 - SKY) * sunny
        stone = (
            STONES[rng.choice(6, p=OFTEN)]
            * rng.uniform(0.75, 1.3)
            * (1 + 0.13 * grain[: len(near), : len(near)])[..., None]
        )
        mine = np.maximum(cover, shade) > np.where(covered[g], 0.3, 0.06)
        # Between two pebbles it is dark. Where only one lies, its shadow falls on the sand.
        under = (
            np.where(mine[..., None], np.where(covered[g], 0.4, 1)[..., None] * BARE, color[g])
            * (1 - (1 - SKY) * shade)[..., None]
        )
        color[g] = under + (BARE * stone / SAND * light[..., None] - under) * cover[..., None]
        order[g] = np.where(mine, 1 - (k + 0.5) / PEBBLES, order[g])
        covered[g] |= mine
    edge = 64  # Every other spot belongs to the nearest pebble, so that there is no seam where one of them is hidden.
    _, (j, i) = distance_transform_edt(~np.pad(covered, edge, "wrap"), return_indices=True)
    return color, np.pad(order, edge, "wrap")[j, i][edge:-edge, edge:-edge]


def save(name, picture, points=None, **how):
    image = Image.fromarray(np.round(np.clip(picture, 0, 1) * 255).astype(np.uint8)).convert("RGB")
    (image.resize((points, points), Image.LANCZOS) if points else image).save(FOLDER / name, method=6, **how)
    print(name, (FOLDER / name).stat().st_size)


if __name__ == "__main__":
    wanted = sys.argv[1:] or ["sand", "mud", "pebbles"]
    if "sand" in wanted:
        high = sand()
        print(f"the sand reaches over {np.ptp(high):.4f} m")
        save("soil.webp", (high - high.min()) / np.ptp(high), quality=78)
    if "mud" in wanted:
        high, inside = cracked()
        low, top = np.percentile(high, (0.05, 99.95))
        print(f"the mud reaches over {top - low:.4f} m, cracks take {(inside < 0).mean():.0%} of it")
        save("mud.webp", (high - low) / (top - low), 1536, quality=58)
    if "pebbles" in wanted:
        color, order = strewn()
        print(
            f"pebbles hide {(np.abs(color - BARE).max(-1) > 0.02).mean():.0%} of the sand where they lie as thick as they can"
        )
        save(
            "strewn.webp",
            np.where(color <= 0.0031308, color * 12.92, 1.055 * color.clip(0) ** (1 / 2.4) - 0.055),
            quality=50,
        )
        save("order.webp", np.floor(order * 24) / 24, lossless=True)
