"""Cretascymnus westfalicus as it may have looked: a sleeper shark, one meter long. Only teeth of it are known.

The body follows its living relatives, above all the little sleeper shark, Somniosus rostratus, from descriptions of their proportions: a heavy body, two low fins without spines on the back, no fin below the tail, a broad tail with a strong lower lobe, and a short round snout.
Nothing is traced, and no scan is part of it.

    python site/scripts/blender/tier_schlafhai.py schlafhai-roh.glb       # about two minutes
"""
import sys

import numpy as np

from tier_hai import Fin, Shark, build, leather, scars, shining, upright
from tier_kit import mix, tones
from denkmal_kit import cloud, smooth

LONG = 1.0
ROWS = [[0.000, 0.004, 0.005, 0.008], [0.005, 0.014, 0.013, 0.024], [0.016, 0.024, 0.021, 0.038], [0.036, 0.0345, 0.0290, 0.0500], [0.066, 0.0445, 0.0375, 0.0590], [0.100, 0.0520, 0.0455, 0.0650], [0.150, 0.0595, 0.0555, 0.0700], [0.220, 0.0660, 0.0660, 0.0715],
        [0.300, 0.0690, 0.0725, 0.0705], [0.400, 0.0670, 0.0725, 0.0650], [0.500, 0.0600, 0.0650, 0.0560], [0.600, 0.0490, 0.0510, 0.0430], [0.680, 0.0395, 0.0390, 0.0320], [0.740, 0.0330, 0.0310, 0.0260], [0.785, 0.0285, 0.0250, 0.0235], [0.830, 0.0200, 0.0150, 0.0150]]
TAIL = [[0.75, 0.003, 0.0220], [0.80, 0.010, 0.0185], [0.85, 0.026, 0.0140], [0.90, 0.046, 0.0100], [0.945, 0.064, 0.0066], [0.985, 0.079, 0.0034]]

shark = Shark(LONG, ROWS, TAIL, eye=dict(s=0.080, turn=74, wide=0.032, high=0.56), spiracle=(0.128, 46, 0.0058), gills=(0.186, 0.226, 88, 118), mouth=(0.100, 0.116, 46, 0.0024), nostril=(0.024, 130, 0.0080))
breast = ([(0.026, -0.02), (0.022, 0.02), (0.008, 0.068), (-0.006, 0.094)], [(-0.006, 0.094), (-0.020, 0.104), (-0.038, 0.101), (-0.056, 0.082), (-0.064, 0.052), (-0.060, 0.028), (-0.034, 0.010), (-0.022, -0.02)])
belly = ([(0.030, -0.02), (0.022, 0.014), (0.004, 0.044)], [(0.004, 0.044), (-0.008, 0.050), (-0.030, 0.046), (-0.054, 0.030), (-0.062, 0.020), (-0.036, 0.006), (-0.028, -0.02)])
for side in (1, -1):
    shark.fins[f"breast{side}"] = Fin(shark.skin(0.248, 120 * side, 0.006), (-0.12, 0.92 * side, -0.38), *breast, 0.0078)
    shark.fins[f"belly{side}"] = Fin(shark.skin(0.612, 134 * side, 0.004), (-0.10, 0.78 * side, -0.62), *belly, 0.0054)
shark.fins["back1"] = upright([(0.385, 0.045), (0.400, 0.074), (0.420, 0.091), (0.438, 0.098)], [(0.438, 0.098), (0.450, 0.096), (0.460, 0.086), (0.476, 0.077), (0.500, 0.071), (0.503, 0.066), (0.472, 0.062), (0.458, 0.045)], 0.0060, 0.068)
shark.fins["back2"] = upright([(0.640, 0.025), (0.652, 0.050), (0.670, 0.066), (0.686, 0.072)], [(0.686, 0.072), (0.698, 0.070), (0.706, 0.060), (0.720, 0.051), (0.744, 0.045), (0.747, 0.040), (0.718, 0.037), (0.704, 0.025)], 0.0054, 0.044)
shark.fins["tail"] = upright([(0.770, 0.006), (0.792, 0.034), (0.824, 0.050), (0.876, 0.076), (0.930, 0.099), (0.970, 0.112), (0.990, 0.114)], [(0.990, 0.114), (1.000, 0.106), (0.998, 0.084), (0.982, 0.058), (0.968, 0.048), (0.960, 0.053), (0.946, 0.040), (0.920, 0.012), (0.900, -0.020), (0.888, -0.052), (0.874, -0.072), (0.856, -0.074), (0.826, -0.054), (0.796, -0.026), (0.770, 0.0)], 0.0056)


def paint(p, n):
    """Dark brown all over, as sharks of the deep are, a little lighter below the fins and worn at their edges."""
    s, high = shark.round(p)
    N, rng = len(p), np.random.default_rng(11)
    color = mix(tones("#4a3f38"), tones("#332b27"), smooth(-0.2, 0.9, high)[:, None] * np.ones((N, 1), np.float32))
    color = mix(color, tones("#2a2321"), 0.6 * smooth(-0.55, -0.95, high))
    color = mix(color, tones("#5b4e45"), 0.45 * smooth(0.16, 0.03, s))
    # Large soft clouds on the flanks.
    q = p * LONG
    color = color * (0.82 + 0.36 * smooth(-0.5, 0.7, cloud(q[:, 0] * 0.5, q[:, 1], q[:, 2], 0.050, 3)))[:, None]
    for name, fin in shark.fins.items():
        on, out, trail = fin.seen(p)
        plate = mix(color, tones("#2b2422"), 0.75 * smooth(0.0, 0.7, out)[:, None] if name != "tail" else 0.45)
        plate = mix(plate, tones("#7c6e63"), 0.55 * smooth(0.009, 0.001, trail) * (0.6 + 0.4 * cloud(*q.T, 0.012, 9)))
        rays = cloud(fin.into(p)[0], fin.into(p)[1] * 0.08, 0, 0.0040, 8)
        color = mix(color, plate * (1 + 0.12 * rays * smooth(0.05, 0.4, out))[:, None], on * (smooth(0.0, 0.25, out) if name != "tail" else smooth(0.78, 0.87, s)))
    color = leather(p, n, color, LONG, 4)
    return mix(color, tones("#9a8b7e"), 0.50 * scars(p, LONG, 90, rng, (0.010, 0.060)))


def fine(p):
    s = 0.5 - p[:, 0]
    return np.maximum(0.9 * smooth(0.25, 0.17, s), 0.75 * np.max([fin.seen(p)[0] for fin in shark.fins.values()], 0))


if __name__ == "__main__":
    build(shark, sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 0.0013, paint, shining("#3d5a3a"), fine=fine)
