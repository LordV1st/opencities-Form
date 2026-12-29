"""Eoetmopterus supracretaceus as it may have looked: a small lantern shark, 45 cm long. Only teeth of it are known.

The body follows its living relatives, the lantern sharks, above all Etmopterus spinax, from descriptions of their proportions: a spine before each fin on the back, the second fin twice as large as the first, no fin below the tail, large eyes, and a black belly.
That this very kind glowed is an assumption. Nothing is traced, and no scan is part of it.

    python site/scripts/blender/tier_laternenhai.py laternenhai-roh.glb       # about two minutes
"""
import sys

import numpy as np

from tier_hai import Fin, Shark, build, leather, scars, shining, upright
from tier_kit import mix, tones
from denkmal_kit import cloud, smooth

LONG = 0.45
ROWS = [[0.000, 0.004, 0.004, 0.007], [0.004, 0.011, 0.010, 0.021], [0.014, 0.019, 0.016, 0.034], [0.032, 0.0265, 0.0225, 0.0450], [0.060, 0.0335, 0.0290, 0.0520], [0.090, 0.0385, 0.0350, 0.0555], [0.130, 0.0430, 0.0410, 0.0570], [0.180, 0.0470, 0.0490, 0.0565], [0.240, 0.0500, 0.0570, 0.0560],
        [0.320, 0.0520, 0.0620, 0.0545], [0.420, 0.0505, 0.0610, 0.0490], [0.500, 0.0455, 0.0530, 0.0410], [0.580, 0.0395, 0.0410, 0.0325], [0.660, 0.0335, 0.0315, 0.0250], [0.730, 0.0280, 0.0240, 0.0190], [0.790, 0.0235, 0.0185, 0.0150], [0.820, 0.0180, 0.0120, 0.0110]]
TAIL = [[0.74, 0.003, 0.0170], [0.79, 0.008, 0.0140], [0.84, 0.021, 0.0105], [0.89, 0.038, 0.0078], [0.94, 0.055, 0.0052], [0.985, 0.071, 0.0026]]

shark = Shark(LONG, ROWS, TAIL, eye=dict(s=0.082, turn=73, wide=0.043, high=0.52), spiracle=(0.131, 48, 0.0062), gills=(0.170, 0.207, 92, 116), mouth=(0.098, 0.112, 50, 0.0022), nostril=(0.026, 128, 0.0075))
shark.spines = [[(0.5 - 0.330, 0.044, 0.0036), (0.5 - 0.337, 0.058, 0.0030), (0.5 - 0.345, 0.069, 0.0021), (0.5 - 0.354, 0.078, 0.0010)],
                [(0.5 - 0.598, 0.030, 0.0042), (0.5 - 0.605, 0.050, 0.0036), (0.5 - 0.616, 0.070, 0.0026), (0.5 - 0.632, 0.089, 0.0010)]]
breast = ([(0.024, -0.02), (0.020, 0.02), (0.002, 0.066), (-0.012, 0.092)], [(-0.012, 0.092), (-0.024, 0.099), (-0.036, 0.095), (-0.050, 0.074), (-0.056, 0.046), (-0.052, 0.024), (-0.026, 0.010), (-0.016, -0.02)])
belly = ([(0.026, -0.02), (0.018, 0.012), (0.000, 0.040)], [(0.000, 0.040), (-0.012, 0.045), (-0.030, 0.040), (-0.054, 0.024), (-0.060, 0.016), (-0.034, 0.004), (-0.026, -0.02)])
for side in (1, -1):
    shark.fins[f"breast{side}"] = Fin(shark.skin(0.228, 118 * side, 0.004), (-0.10, 0.93 * side, -0.34), *breast, 0.0062)
    shark.fins[f"belly{side}"] = Fin(shark.skin(0.528, 132 * side, 0.004), (-0.10, 0.80 * side, -0.60), *belly, 0.0046)
shark.fins["back1"] = upright([(0.340, 0.030), (0.352, 0.056), (0.372, 0.071), (0.386, 0.075)], [(0.386, 0.075), (0.396, 0.073), (0.402, 0.062), (0.412, 0.054), (0.434, 0.052), (0.436, 0.0485), (0.410, 0.046), (0.400, 0.030)], 0.0046, 0.053)
shark.fins["back2"] = upright([(0.608, 0.020), (0.622, 0.050), (0.646, 0.080), (0.668, 0.090)], [(0.668, 0.090), (0.678, 0.088), (0.680, 0.074), (0.688, 0.056), (0.716, 0.039), (0.720, 0.034), (0.690, 0.031), (0.676, 0.020)], 0.0052, 0.038)
shark.fins["tail"] = upright([(0.765, 0.006), (0.785, 0.028), (0.820, 0.034), (0.880, 0.055), (0.940, 0.076), (0.980, 0.090), (0.997, 0.092)], [(0.997, 0.092), (1.002, 0.086), (0.992, 0.066), (0.972, 0.046), (0.958, 0.044), (0.952, 0.050), (0.938, 0.040), (0.905, 0.016), (0.876, -0.008), (0.862, -0.034), (0.850, -0.050), (0.836, -0.052), (0.812, -0.038), (0.785, -0.016), (0.765, 0.0)], 0.0044)


def dark(p):
    """Where the skin is black: the belly, sharply set off from the flank, with a tongue above the fins of the belly and one along the tail."""
    s, high = shark.round(p)
    wave = 0.05 * cloud(*(p * 1.0).T, 0.03, 5)
    edge = np.interp(s, [0, 0.05, 0.12, 0.22, 0.36, 0.47, 0.52, 0.58, 0.63, 0.70, 0.78], [-0.45, -0.30, -0.35, -0.30, -0.22, -0.12, 0.10, 0.18, -0.05, -0.20, -0.25]) + wave
    trunk = smooth(0.10, -0.06, high - edge) * smooth(0.792, 0.745, s)
    x, z = 0.5 - p[:, 0], p[:, 2]
    stripe = smooth(0.006, 0.002, np.abs(z - np.interp(x, [0.78, 0.84, 0.94], [-0.004, 0.012, 0.046]))) * smooth(0.745, 0.785, x) * smooth(0.95, 0.90, x)
    return np.maximum(trunk, stripe)


def paint(p, n):
    s, high = shark.round(p)
    N, rng = len(p), np.random.default_rng(6)
    back, flank, black = tones("#41372f"), tones("#5c4f44"), tones("#0f0d0e")
    color = mix(flank, back, smooth(0.0, 0.85, high)[:, None] * np.ones((N, 1), np.float32))
    # A pale window on the forehead lets light through to the brain.
    color = mix(color, tones("#7d7166"), 0.45 * smooth(0.016, 0.006, np.hypot(p[:, 0] - (0.5 - 0.105), p[:, 1])) * (p[:, 2] > 0))
    color = mix(color, tones("#75685c"), 0.35 * smooth(0.30, 0.05, s) * smooth(0.55, 0.0, np.abs(high)))
    color = mix(color, black, 0.96 * dark(p))
    for name, fin in shark.fins.items():
        on, out, trail = fin.seen(p)
        lower = name == "tail"
        plate = mix(tones("#4b4038"), tones("#74685d"), smooth(0.2, 1.0, out)) if not lower else mix(color, tones("#4b4038"), 0.6)
        # The edge behind is so thin that light comes through.
        plate = mix(plate, tones("#a89e92"), 0.7 * smooth(0.012, 0.001, trail))
        if lower:
            plate = mix(plate, tones("#1c181a"), 0.8 * smooth(0.965, 0.985, s))
        rays = cloud(fin.into(p)[0] * 1.0, fin.into(p)[1] * 0.08, 0, 0.0035, 8)
        plate = plate * (1 + 0.16 * rays * smooth(0.05, 0.4, out))[:, None]
        grows = smooth(0.05, 0.32, out) if not lower else smooth(0.775, 0.86, s)
        color = mix(color, plate, on * grows)
    color = leather(p, n, color, LONG)
    color = mix(color, tones("#998c7f"), 0.40 * scars(p, LONG, 46, rng))
    return color


def shine(p, n):
    """The organs that give light sit in the black skin, thousands of them, each smaller than a grain of salt."""
    s, high = shark.round(p)
    zone = dark(p)
    q = p * LONG
    dots = smooth(0.10, 0.62, cloud(*q.T, 0.00085, 21)) * (0.65 + 0.35 * cloud(*q.T, 0.006, 22))
    # Brightest along the edges of the belly and in the marks above its fins and below the tail.
    mark = smooth(0.46, 0.52, s) * smooth(0.66, 0.60, s) * smooth(-0.5, 0.0, high) + smooth(0.76, 0.79, s) * smooth(0.95, 0.88, s)
    much = 0.50 + 0.35 * smooth(-0.75, -0.25, high) + 0.55 * np.clip(mark, 0, 1)
    much = much * (1 - 0.6 * smooth(0.13, 0.05, s)) * smooth(0.012, 0.035, s)
    glow = zone * much * (0.16 + 0.84 * dots)
    for name, fin in shark.fins.items():
        if name.startswith("breast"):
            on, out, trail = fin.seen(p)
            glow = np.maximum(glow, on * smooth(0.004, 0.0012, trail) * 0.45 * (0.3 + 0.7 * dots))
    return glow


def fine(p):
    """How finely the light copy follows each spot: the head most, then the edges of the fins."""
    s = 0.5 - p[:, 0]
    fins = np.max([fin.seen(p)[0] for fin in shark.fins.values()], 0)
    return np.maximum(0.9 * smooth(0.24, 0.16, s), 0.75 * fins)


if __name__ == "__main__":
    build(shark, sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 0.0006, paint, shining("#26402f"), shine, fine=fine)
