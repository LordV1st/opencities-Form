"""The mud at the bottom of the Cretaceous sea, as a picture that repeats every two meters: color and shape.

Soft marl with what animals of the bottom leave behind: trails, burrows with a heap beside them, droppings, and crumbs of shell. All of it is made up by this script.

    python3 site/scripts/art/oelde-meeresgrund.py places/de/oelde/dive        # needs numpy, scipy and Pillow
"""
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

N, WIDE = 1024, 2.0
CELL = WIDE / N
rng = np.random.default_rng(80)


def lumps(power, low=1, high=N):
    """Noise that repeats, whose waves get weaker by `power` as they get shorter."""
    fy, fx = np.meshgrid(np.fft.fftfreq(N, 1 / N), np.fft.fftfreq(N, 1 / N), indexing="ij")
    f = np.hypot(fx, fy)
    gain = np.where((f >= low) & (f <= high), np.maximum(f, 1) ** -power, 0)
    h = np.fft.ifft2(np.fft.fft2(rng.normal(size=(N, N))) * gain).real
    return h / h.std()


def stamp(at, size, make):
    """Hands `make` the distances around a spot, in meters, and adds what it gives back. It wraps around the edges."""
    r = int(size / CELL) + 2
    i, j = int(at[1] / CELL), int(at[0] / CELL)
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1]
    return np.ix_((yy[:, 0] + i) % N, (xx[0] + j) % N), make(xx * CELL, yy * CELL)


high = 0.0030 * lumps(1.6, 3) + 0.0011 * lumps(1.2, 14, 160) + 0.00030 * lumps(0.6, 60)
fresh, worn = np.zeros((N, N)), np.zeros((N, N))


def add(at, size, make, onto=None, much=1.0):
    spot, h = stamp(at, size, make)
    high[spot] += h
    if onto is not None:
        onto[spot] = np.maximum(onto[spot], much * np.clip(np.abs(h) / max(np.abs(h).max(), 1e-9), 0, 1))


# Trails: something small has plowed through the mud, and turned again and again.
for _ in range(15):
    p, a, turn, wide = rng.random(2) * WIDE, rng.random() * 6.28, 0.0, rng.uniform(0.0045, 0.0105)
    line = np.zeros((N, N))
    for _ in range(int(rng.uniform(250, 800))):
        turn = turn * 0.975 + rng.normal() * 0.0055
        a += turn
        p = (p + 0.0016 * np.array([np.cos(a), np.sin(a)])) % WIDE
        line[int(p[1] / CELL) % N, int(p[0] / CELL) % N] = 1
    s = wide / CELL
    core, rim = (gaussian_filter(line, k * s, mode="wrap") for k in (0.55, 1.25))
    core, rim = core / core.max(), rim / rim.max()
    high -= 0.42 * wide * np.minimum(1, 1.5 * core)
    high += 0.26 * wide * np.maximum(rim - 0.8 * core, 0)
    worn = np.maximum(worn, 0.38 * np.minimum(1, 1.4 * core))
# Burrows: a hole, and the mud that came out of it.
for _ in range(16):
    p, r = rng.random(2) * WIDE, rng.uniform(0.0035, 0.0085)
    q = p + rng.normal(size=2) * r * 1.6
    add(q, 7 * r, lambda x, y: 0.75 * r * np.exp(-(np.hypot(x, y) / (3.2 * r)) ** 2), fresh, 0.9)
    add(p, 3 * r, lambda x, y: -2.2 * r * np.exp(-(np.hypot(x, y) / r) ** 4), worn, 1.0)
# Low heaps, as from something large below.
for _ in range(5):
    p, r = rng.random(2) * WIDE, rng.uniform(0.035, 0.07)
    add(p, 2.6 * r, lambda x, y: 0.20 * r * np.exp(-(np.hypot(x, y) / r) ** 2) - 0.10 * r * np.exp(-(np.hypot(x, y) / (0.22 * r)) ** 2), fresh, 0.7)
# Droppings and crumbs of shell.
white = np.zeros((N, N))
for _ in range(900):
    p, r, a, thin = rng.random(2) * WIDE, rng.uniform(0.0012, 0.0036), rng.random() * 3.14, rng.uniform(0.4, 1)
    shape = lambda x, y: 0.5 * r * np.exp(-(((x * np.cos(a) + y * np.sin(a)) / r) ** 2 + ((y * np.cos(a) - x * np.sin(a)) / (r * thin)) ** 2) ** 2)
    add(p, 2.2 * r, shape, white if rng.random() < 0.3 else None, rng.uniform(0.3, 1))

tone = lambda c: np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)])
mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[..., None]
color = mix(tone("#8f897b") * np.ones((N, N, 3)), tone("#777264"), 0.5 + 0.35 * lumps(1.3, 2, 60))
color = mix(color, tone("#a8a294"), 0.75 * fresh)
color = mix(color, tone("#5d5a50"), 0.80 * worn)
color = color * (1 + 0.035 * lumps(0.3, 40))[..., None]
hollow = gaussian_filter(high, 6, mode="wrap") - high
color = color * (1 - np.clip(hollow / 0.007, 0, 0.24))[..., None]
color = mix(color, tone("#e4dfd2"), 0.85 * white)
gy, gx = ((np.roll(high, -1, k) - np.roll(high, 1, k)) / (2 * CELL) for k in (0, 1))
# The first row of the picture is at its top, and green points up in it.
n = np.stack([-gx, gy, np.ones_like(gx)], 2) / np.sqrt(gx ** 2 + gy ** 2 + 1)[..., None]
for name, data, quality in (("grund-color", color, 84), ("grund-normal", n * 0.5 + 0.5, 88)):
    im = Image.fromarray((np.clip(data, 0, 1) * 255 + 0.5).astype(np.uint8))
    im.save(f"{sys.argv[1]}/{name}.webp", quality=quality, method=6)
    im.resize((N // 2, N // 2), Image.LANCZOS).save(f"{sys.argv[1]}/{name}-small.webp", quality=quality - 4, method=6)
