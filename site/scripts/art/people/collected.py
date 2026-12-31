"""Reads movements of Booca All Sports, an open collection of 1,928 of them for 414 sports, as the turns of the joints of people-pose.ts.

    https://github.com/marcohildebrandmh-ops/booca-all-sports (the movements are CC BY 4.0, by Booca, https://booca.org)

Most of them were rebuilt by hand or by a program, and about 170 hold recordings of real people from https://mocap.cs.cmu.edu. "art" in its app/a/daten.json
says which, and FLAGGED.md what may be wrong with one. So look at each before it goes on a map, and name both sources there."""
import json, struct, urllib.request
from types import SimpleNamespace
import numpy as np

VERSION = "bb0e407e7b1bcc782885791b4ced85e6746dad5c"
SOURCE = {"source": "https://github.com/marcohildebrandmh-ops/booca-all-sports", "license": "CC BY 4.0"}
BALL = 0.11
URL = f"https://raw.githubusercontent.com/marcohildebrandmh-ops/booca-all-sports/{VERSION}/app/a/"


def kept(folder, name):
    """A file of the collection, which stays in a folder after the first time."""
    to = folder / f"booca-{VERSION[:7]}" / name.replace("/", "_")
    if not to.exists():
        to.parent.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(URL + name, timeout=90) as f:
            to.write_bytes(f.read())
    return to.read_bytes()


def matrices(q):
    """The turns that belong to rows of x, y, z and w."""
    x, y, z, w = np.moveaxis(q / np.linalg.norm(q, axis=-1, keepdims=True), -1, 0)
    return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1).reshape(*q.shape[:-1], 3, 3)


def bones(folder):
    """The names of its figure's bones, which bone carries each, and where it sits on that one, in meters."""
    b = kept(folder, "muskel/muskel.glb"); nodes = json.loads(b[20:20 + struct.unpack("<I", b[12:16])[0]])["nodes"]; at = {n["name"][2:]: i for i, n in enumerate(nodes) if n.get("name", "").startswith("m_")}
    count = max(at.values()) + 1; carries = [-1] * count
    for i, n in enumerate(nodes[:count]):
        for c in n.get("children", []):
            carries[c] = i
    return at, carries, [n["translation"] for n in nodes[:count]]


def clip(folder, name):
    """One movement at 60 moments a second, in meters: the turn of every joint from how someone stands with the arms down, where the hips are, the ball of each foot and a ball they play with, how far the lowest sole is off the ground, how long the legs are, and how fast someone moves on with a movement that repeats."""
    b = kept(folder, f"clips/{name}.bin"); start = 4 + struct.unpack("<I", b[:4])[0]; head = json.loads(b[4:start]); n, moves, rests = head["n"], head["frei"], head["fest"]
    at, carries, spots = bones(folder); q = np.zeros((n, len(carries), 4)); q[..., 3] = 1; cut = start + n * len(moves) * 8; end = cut + len(rests) * 8
    q[:, moves] = np.frombuffer(b[start:cut], "<i2").reshape(n, -1, 4); q[:, rests] = np.frombuffer(b[cut:end], "<i2").reshape(-1, 4)
    hips = np.frombuffer(b[end:end + n * 12], "<f4").reshape(n, 3).astype(float); turn = matrices(q)
    def of(bone):
        i = at[bone]; all_ = turn[:, i]
        while (i := carries[i]) >= 0:
            all_ = turn[:, i] @ all_
        return all_
    def spot(bone):
        i = at[bone]; all_ = np.zeros((n, 3, 1))
        while (c := carries[i]) >= 0:
            all_ = turn[:, c] @ (all_ + np.reshape(spots[i], (3, 1))); i = c
        return all_[..., 0] + hips
    out = {"pelvis": of("Hips"), "chest": of("Spine2"), "head": of("Head")}
    for s, side, e in (("L", "Left", 1), ("R", "Right", -1)):
        # Its figure stands with the arms out, and ours with the arms down.
        down = np.array([[0, -e, 0], [e, 0, 0], [0, 0, 1]])
        out |= {s + k: of(side + v) @ down for k, v in {"arm": "Arm", "fore": "ForeArm", "wrist": "ForeTw2", "hand": "Hand"}.items()} | {s + k: of(side + v) for k, v in {"collar": "Shoulder", "thigh": "UpLeg", "calf": "Leg", "foot": "Foot"}.items()}
        bow = np.swapaxes(out[s + "foot"], -1, -2) @ of(side + "ToeBase"); out[s + "toes"] = np.clip(np.arctan2(-bow[:, 2, 1], bow[:, 1, 1]), 0, 0.9)
    feet = {s: (spot(side + "Foot"), spot(side + "ToeBase")) for s, side in (("L", "Left"), ("R", "Right"))}
    # How high the ankle and the ball of the foot are over the sole of someone who stands.
    def high(bone):
        i, y = at[bone], 0
        while i >= 0:
            y += spots[i][1]; i = carries[i]
        return y
    ankle, toe = high("LeftFoot"), high("LeftToeBase"); soles = [(spot_ + (out[s + "foot"] @ np.array(under)[:, None])[..., 0])[:, 1] for s, (heel, ball) in feet.items() for spot_, under in ((heel, (0, -ankle, -0.05)), (ball, (0, -toe, 0)))]
    low = np.min(soles, 0); end += n * 12; ball = None
    for i, thing in enumerate(head["ding"]):
        if thing.get("art") == "fussball":
            ball = np.frombuffer(b[end + i * n * 28:end + i * n * 28 + n * 12], "<f4").reshape(n, 3).astype(float)
    return SimpleNamespace(turns=out, hips=hips, balls={s: ball_ for s, (_, ball_) in feet.items()}, ball=ball, low=np.maximum(low - np.quantile(low, 0.1) - 0.01, 0), long=sum(np.linalg.norm(spots[at["Left" + k]]) for k in ("Leg", "Foot")), speed=head.get("kreis"))
