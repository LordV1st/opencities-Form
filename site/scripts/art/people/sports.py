"""Picks movements of athletes out of Booca All Sports (collected.py) and packs them for the viewer, which lays them on any of the people in engine/people.

    python site/scripts/art/people/sports.py

It writes engine/people/sports.ts, and next to itself sports-balls.json: where the ball is in each movement. A script that plans who plays where reads that one,
such as ../oelde-sport.mjs, because on the map a ball flies from one player to another."""
import base64, json
from pathlib import Path
import numpy as np
import collected
from record import KEPT, quaternion

HERE = Path(__file__).parent
TO = HERE / "../../../../packages/opencities/src/engine/people/sports.ts"
# What we call each movement, its name in the collection, how many moments of each second are kept, and until when it is worth keeping.
MOVES = {"shot": ("torschuss", 30, None), "pass": ("fp_direkt", 30, None), "save": ("ft_fussabwehr", 30, None), "ready": ("tw_bereit", 12, None), "juggle": ("bg_jonglieren", 24, None),
         "thighs": ("bg_oberschenkel", 24, None), "dribble": ("la_dribbeln", 24, None), "jog": ("la_traben", 24, None)}
# The turns that are kept, in this order, as `heldAt` in sports-plan.ts reads them. The bends of the toes, where the hips are and how far the lowest sole is off the ground follow.
TURNS = ["pelvis", "chest", "head"] + [s + k for s in "LR" for k in ("collar", "arm", "fore", "hand", "thigh", "calf", "foot")]
BALLS = 30


def at(v, n, loops, rate):
    """Moments of a movement at `rate` a second instead of 60. One that repeats goes on with its first moment."""
    count = round(n / 60 * rate) if loops else round((n - 1) / 60 * rate) + 1; now = np.arange(count) * (n / count if loops else (n - 1) / (count - 1)); flat = v[:n].reshape(n, -1).T
    return np.stack([np.interp(now, np.arange(n), x, **({"period": n} if loops else {})) for x in flat], -1).reshape(count, *v.shape[1:])


if __name__ == "__main__":
    moves, rows, balls = {}, [], {}
    for name, (theirs, rate, most) in MOVES.items():
        c = collected.clip(KEPT, theirs); n = round(most * 60) if most else len(c.hips); loops = c.speed is not None; keep = lambda v: at(v, n, loops, rate)
        # Half of the twist of a wrist is in the forearm.
        turns = c.turns | {s + "fore": (c.turns[s + "fore"] + c.turns[s + "wrist"]) / 2 for s in "LR"}
        row = np.concatenate([np.concatenate([quaternion(keep(turns[k])) for k in TURNS], 1) * 32767, np.stack([keep(turns[s + "toes"]) for s in "LR"], 1) * 1e4, keep(np.stack([c.hips[:, 0], c.hips[:, 2], c.low], 1) / c.long) * 1e4], 1)
        moves[name] = {"keys": len(row), "long": round((n if loops else n - 1) / 60, 4), "loops": loops, "speed": round(float(np.hypot(c.speed[0], c.speed[2])) / c.long, 4) if loops else 0}; rows.append(np.round(row).astype("<i2"))
        if c.ball is not None:
            # A ball is as large for everybody, so its height counts from where it lies.
            balls[name] = np.round(at((c.ball - [0, collected.BALL, 0]) / c.long, n, loops, BALLS), 3).tolist()
        print(f"{name}: {theirs}, {moves[name]}")
    text = f"""// Made by site/scripts/art/people/sports.py. Never edit it by hand.
// Motions: Booca All Sports, booca.org, CC BY 4.0. Some hold recordings of mocap.cs.cmu.edu, a database created with funding from NSF EIA-0196217.
/** Movements of athletes, as sports-plan.ts reads them: how many moments of each are kept, how long it takes, whether it repeats, and how fast someone moves on with it, in lengths of a leg each second. */
export const MOVES = {json.dumps(moves)} as const;
export const BYTES: string = "{base64.b64encode(np.concatenate(rows).tobytes()).decode()}";
"""
    TO.write_text(text); (HERE / "sports-balls.json").write_text(json.dumps({"rate": BALLS, **balls}, separators=(",", ":")) + "\n")
    print(f"{TO.name}: {len(text) // 1024} KB")
