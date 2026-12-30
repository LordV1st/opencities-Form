"""Reads how real people walk and run, and writes it to recorded.json for moves.mjs.

    pip install numpy && python record.py          all of it
    pip install numpy && python record.py dash     only this one

The recordings are Riglet and others, "3D motion analysis dataset of healthy young adult volunteers walking and running on
overground and treadmill", Scientific Data 2024, https://doi.org/10.6084/m9.figshare.25592865 (CC0). All of it is one archive of 30 GB, so this
takes only the few files it needs, and only their beginning. They stay in the folder that RECORDED names, or in /tmp/people-recorded.
Nobody there runs as fast as someone who roams, so the fastest steps are those of a sprinter from another collection. See collected.py.

Each movement is one round of two steps, from one touch of the left foot to the next, as the mean of several rounds. It holds the turn of every
joint of people-pose.ts from how someone stands with the arms down, and nothing else about the person."""
import io, json, os, re, struct, sys, time, urllib.error, urllib.request, zipfile, zlib
from pathlib import Path
import numpy as np
import collected

URL, SIZE = "https://ndownloader.figshare.com/files/45621447", 30376071035
KEPT = Path(os.environ.get("RECORDED", "/tmp/people-recorded"))
# Which person, which of their recordings, how much of each file is enough, in bytes, and how much of the swaying from side to side stays. A run at full
# speed is a single round of steps in each file, and whoever ran it swayed far more than people usually do.
WALK, FAST = "PQ006/Session1/Treadmill_{0}/Treadmill_{0}_Fast/Post_Process/Treadmill_{0}_Fast.csv", "LF003/Session1/Overground_Run/Run_Fast/Post_Process/Run_Fast{}.csv"
MOVES = {"walk": ([WALK.format("Walk")], 1_900_000, 1), "run": ([WALK.format("Run")], 1_900_000, 1), "sprint": ([FAST.format(n) for n in (1, 2, 3)], 0, 0.4)}
# The same for what comes from collected.py: only its name there.
DASH = {"dash": "sprint"}
KEYS = 32
# How far down they look, in degrees.
GAZE = 4


def part(start, end):
    """Some bytes of the archive. The host is often busy, and then this waits."""
    for wait in (0, 10, 20, 40, 60):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(URL, headers={"Range": f"bytes={start}-{end - 1}"}), timeout=90) as f:
                if f.status == 206:
                    return f.read()
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
    sys.exit("The host of the recordings is busy. Try again later.")


class Tail(io.RawIOBase):
    """The end of the archive, which says where each file is, as if it were all of it."""
    def __init__(self, long=6 << 20): self.start, self.at = SIZE - long, 0; self.data = part(self.start, SIZE)
    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.at
    def seek(self, to, whence=0): self.at = to + (0, self.at, SIZE)[whence]; return self.at
    def read(self, n=-1): a = self.at - self.start; d = self.data[a:] if n < 0 else self.data[a:a + n]; self.at += len(d); return d


places = {}
def text(name, most=0):
    """The beginning of a file in the archive, unpacked, or all of it."""
    kept = KEPT / name.replace("/", "_")
    if not kept.exists():
        if not places:
            places.update({i.filename: i for i in zipfile.ZipFile(Tail()).infolist()})
        i = places["Data_Run_Walk/" + name]; n = min(i.compress_size, most or i.compress_size); b = part(i.header_offset, i.header_offset + 1000 + n)
        a, c = struct.unpack("<HH", b[26:30]); body = b[30 + a + c:][:n]
        KEPT.mkdir(parents=True, exist_ok=True); kept.write_bytes(zlib.decompressobj(-15).decompress(body) if i.compress_type == 8 else body)
    return kept.read_text(errors="ignore").split("\n")


def recording(name, most=0):
    """When each foot lands, the times, and a way to get where something was at each of them, in meters: to the person's left, up and ahead."""
    lines = text(name, most); lands = {l.split(",")[0]: [float(x) for x in l.split(",")[1:] if x.strip()] for l in lines[:14] if "_Foot_Strike" in l}
    top = next(i for i, l in enumerate(lines) if l.startswith("Time,")); names = lines[top].split(","); rows = []
    for l in lines[top + 3:-1]:
        if not re.match(r"[\d.-]+,", l) or l.count(",") < len(names) - 1:
            break
        rows.append([float(x or 0) for x in l.split(",")[:len(names)]])
    all_ = np.array(rows); raw = lambda n: all_[:, names.index(n):names.index(n) + 3] / 1000
    seen = np.abs(raw("PELVISO")).sum(1) > 0; all_ = all_[seen]
    x, y, _ = (raw("PELVISA") - raw("PELVISO")).mean(0); long = np.hypot(x, y); turn = np.array([[-y / long, x / long, 0], [0, 0, 1], [x / long, y / long, 0]])
    return lands, all_[:, 0], lambda n: raw(n) @ turn.T


unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
across = lambda v, d: unit(v - (v * d).sum(-1, keepdims=True) * d)
# A turn, from where its up and another of its sides point.
up_ahead = lambda up, ahead: (lambda u: (lambda a: np.stack([np.cross(u, a), u, a], -1))(across(ahead, u)))(unit(up))
up_left = lambda up, left: (lambda u: (lambda l: np.stack([l, u, np.cross(l, u)], -1))(across(left, u)))(unit(up))
ahead_left = lambda ahead, left: (lambda a: (lambda l: np.stack([l, np.cross(a, l), a], -1))(across(left, a)))(unit(ahead))
back = lambda m: np.swapaxes(m, -1, -2)


def around(axis, by):
    """A turn around the way to the left, up or ahead, in radians, or one for each key."""
    c, s, m = np.cos(by), np.sin(by), np.zeros(np.shape(by) + (3, 3)); i, j = (axis + 1) % 3, (axis + 2) % 3
    m[..., axis, axis], m[..., i, i], m[..., j, j], m[..., i, j], m[..., j, i] = 1, c, c, -s, s
    return m


def parts(at):
    """What the turns come from: directions between spots on the body, so that several rounds of steps can be averaged."""
    out = {"pelvis up": at("PELVISP") - at("PELVISO"), "pelvis ahead": at("PELVISA") - at("PELVISO"), "chest up": at("THORAXO") - at("THORAXP"), "chest ahead": at("THORAXA") - at("THORAXO"),
           "head ahead": at("LFHD") + at("RFHD") - at("LBHD") - at("RBHD"), "head left": at("LFHD") + at("LBHD") - at("RFHD") - at("RBHD"), "hips": (at("LHJC") + at("RHJC")) / 2}
    neck = (at("C7") + at("CLAV")) / 2
    for s in "LR":
        g = lambda n: at(s + n); wrist, balls = (g("WRA") + g("WRB")) / 2, (g("FMH") + g("VMH")) / 2
        out |= {s + k: v for k, v in {"collar": g("SJC") - neck, "arm": g("EJC") - g("SJC"), "fore": wrist - g("EJC"), "thumb": g("WRA") - g("WRB"), "hand": g("HANDO") - g("HANDP"),
                                      "thigh": g("KJC") - g("HJC"), "knee ahead": g("FEMURA") - g("FEMURO"), "calf": g("AJC") - g("KJC"), "foot": g("TOE") - g("HEE"),
                                      "foot left": (g("VMH") - g("FMH")) * (1 if s == "L" else -1), "toes": g("FootOff") - balls}.items()}
    return out


def even(p):
    """The same on both sides, half a round apart. Everybody swings one arm more than the other, and in a loop that looks like a limp."""
    side = lambda k: {"L": "R", "R": "L"}.get(k[0], k[0]) + k[1:]
    return {k: (v + np.roll(p[side(k)], len(v) // 2, 0) * ([1, -1, -1] if k.endswith("left") else [-1, 1, 1])) / 2 for k, v in p.items()}


def frames(p):
    """The turn of the trunk, the head, and what of the feet is compared with how the person stands."""
    return {"pelvis": up_ahead(p["pelvis up"], p["pelvis ahead"]), "chest": up_ahead(p["chest up"], p["chest ahead"]), "head": ahead_left(p["head ahead"], p["head left"]), **{s + "foot": ahead_left(p[s + "foot"], p[s + "foot left"]) for s in "LR"}}


def quaternion(m):
    """x, y, z and w of a turn, without a jump from one key to the next."""
    q = np.empty((len(m), 4))
    for i, r in enumerate(m):
        k = np.array([[r[0, 0] - r[1, 1] - r[2, 2], 0, 0, 0], [r[0, 1] + r[1, 0], r[1, 1] - r[0, 0] - r[2, 2], 0, 0], [r[0, 2] + r[2, 0], r[1, 2] + r[2, 1], r[2, 2] - r[0, 0] - r[1, 1], 0], [r[2, 1] - r[1, 2], r[0, 2] - r[2, 0], r[1, 0] - r[0, 1], np.trace(r)]]) / 3
        q[i] = np.linalg.eigh(k)[1][:, -1]
        if q[i] @ (q[i - 1] if i else [0, 0, 0, 1]) < 0:
            q[i] *= -1
    return q


def packed(seconds, sway, height, turns):
    """What recorded.json holds of a movement. How the hips move is in lengths of a leg."""
    # On a treadmill people watch the belt, and on the map they look where they go: a little way down the street.
    bows = lambda part: np.degrees(np.arcsin(-turns[part][:, 1, 2])).mean(); print(f"  chest {bows('chest'):.0f} and head {bows('head'):.0f} degrees ahead")
    turns = turns | {"head": around(0, np.radians(GAZE - bows("head"))) @ turns["head"]}
    return {"seconds": round(seconds, 3), "sway": [round(float(x), 4) for x in sway], "height": [round(float(y), 4) for y in height - height.mean()],
            "turns": {k: ([round(float(x), 3) for x in v] if v.ndim == 1 else [[round(float(x), 4) for x in q] for q in quaternion(v)]) for k, v in turns.items()}}


def move(files, most, sways):
    rounds, seconds, stands = [], [], parts(recording(files[0].split("/")[0] + "/Session1/Calibration/Calibration.csv")[2])
    for name in files:
        lands, times, at = recording(name, most); p = parts(at); starts = [t for t in lands["Left_Foot_Strike"] if times[0] <= t <= times[-1]]
        for a, b in zip(starts, starts[1:]):
            now = a + (b - a) * np.arange(KEYS) / KEYS; seconds.append(b - a)
            one = {k: np.stack([np.interp(now, times, v[:, i]) for i in range(3)], -1) for k, v in p.items()}
            # Nobody keeps to a line, and without this the hips would jump back to it with every round.
            strays = np.array([np.interp([a, b], times, v) @ [-1, 1] for v in p["hips"].T]); one["hips"] -= (one["hips"].mean(0) + (np.arange(KEYS)[:, None] / KEYS - 0.5) * strays) * [1, 0, 1]
            rounds.append(one)
    print(f"  {len(rounds)} rounds, {np.mean(seconds):.3f} s each, give or take {np.std(seconds):.3f}")
    p = {k: np.mean([r[k] for r in rounds], 0) for k in rounds[0]}
    # Whatever is faster than a seventh of a round shakes the markers on the skin and not the bones.
    for k, v in p.items():
        f = np.fft.rfft(v, axis=0); f[8:] = 0; p[k] = np.fft.irfft(f, KEYS, axis=0)
    p, still = even(p), even({k: v.mean(0, keepdims=True) for k, v in stands.items()}); now, was = frames(p), frames(still)
    trunk = {k: now[k] @ back(was[k]) for k in now}; long = np.mean([np.linalg.norm(still[s + b]) for s in "LR" for b in ("thigh", "calf")]) * 2
    a = (1 - sways) * np.arctan2(trunk["chest"][:, 0, 1], trunk["chest"][:, 1, 1]); trunk["chest"] = around(2, a) @ trunk["chest"]; turns = {k: trunk[k] for k in ("pelvis", "chest", "head")}
    for s in "LR":
        turns[s + "collar"] = trunk["chest"] @ (lambda a, b: up_ahead(a, np.cross(b, a)) @ back(up_ahead(b, np.cross(b, a))))(unit((back(trunk["chest"]) @ p[s + "collar"][..., None])[..., 0]), unit(np.repeat(still[s + "collar"], KEYS, 0)))
        # An elbow is a hinge, and the wrist turns the rest of the way to where the thumb is.
        hinge = np.cross(-p[s + "arm"], p[s + "fore"]); turns[s + "arm"] = up_left(-p[s + "arm"], hinge); turns[s + "fore"] = up_left(-p[s + "fore"], hinge)
        turns[s + "wrist"] = up_ahead(-p[s + "fore"], p[s + "thumb"]); turns[s + "hand"] = up_ahead(-p[s + "hand"], p[s + "thumb"])
        # So is a knee. The markers of someone who stands don't look straight ahead, and that isn't a turn.
        off = up_ahead(-still[s + "thigh"], still[s + "knee ahead"]); a = np.arctan2(off[0, 0, 2], off[0, 2, 2]); thigh = up_ahead(-p[s + "thigh"], p[s + "knee ahead"]) @ around(1, -a)
        turns[s + "thigh"] = thigh; turns[s + "calf"] = up_left(-p[s + "calf"], thigh[..., 0]); turns[s + "foot"] = trunk[s + "foot"]
        bow = lambda v, m: np.arctan2((v * m[..., 1]).sum(-1), (v * m[..., 2]).sum(-1)); rise = bow(p[s + "toes"], now[s + "foot"]) - bow(still[s + "toes"], was[s + "foot"]); turns[s + "toes"] = np.clip(rise, 0, 0.9)
    return packed(float(np.mean(seconds)), p["hips"][:, 0] / long, p["hips"][:, 1] / long, turns)


def dash(name):
    """The same for a run from collected.py that repeats, whose last moment is the first one again."""
    turns, hips, long, _ = collected.clip(KEPT, name); count = len(hips) - 1; flip = np.diag([-1, 1, 1]); other = lambda k: {"L": "R", "R": "L"}.get(k[0], k[0]) + k[1:]
    every = lambda v, by=0: np.stack([np.interp((np.arange(KEYS) / KEYS + by) % 1 * count, np.arange(count + 1), x) for x in v.reshape(count + 1, -1).T], -1).reshape(KEYS, *v.shape[1:])
    # The left foot lands where it is furthest ahead of the hips.
    way = [-turns["L" + k][:-1, 2, 1] for k in ("thigh", "calf")]; start = np.argmax(sum(way)) / count
    both = lambda k: (every(turns[k], start) + (every(turns[other(k)], start + 0.5) if turns[k].ndim == 1 else flip @ every(turns[other(k)], start + 0.5) @ flip)) / 2
    sway, height = [(every(hips[:, i], start) + e * every(hips[:, i], start + 0.5)) / 2 / long for i, e in ((0, -1), (1, 1))]
    return packed(count / 60, sway, height, {k: both(k) for k in turns})


if __name__ == "__main__":
    to = Path(__file__).with_name("recorded.json"); out = json.loads(to.read_text()); wanted = sys.argv[1:] or [*MOVES, *DASH]
    for name in wanted:
        print(name); out[name] = move(*MOVES[name]) if name in MOVES else dash(DASH[name])
    to.write_text(json.dumps(out, separators=(",", ":")) + "\n"); print(f"{to.name}: {to.stat().st_size // 1024} KB")
