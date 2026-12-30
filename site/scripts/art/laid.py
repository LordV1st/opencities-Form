"""Cuts single bricks and tiles out of pictures and packs them into engine/laid/pictures.ts.
  python3 site/scripts/art/laid.py <folder with brick.png and tile.png> [file that shows what was cut]
Each picture shows a wall or a roof straight from the front, its rows level. The shader lays the stones anew (engine/laid-shader.ts), so the pictures don't have to repeat, and an uneven row doesn't matter.
Only the detail is kept: how much brighter or darker each spot is than all stones of its kind together. The color comes from the wall or the roof. Needs numpy and Pillow."""
import base64, io, re, sys
from pathlib import Path
import numpy as np
from PIL import Image

ENGINE = Path(__file__).resolve().parents[3] / "packages/opencities/src/engine/laid"
KINDS = (ENGINE / "kinds.mjs").read_text()
NAMES = re.findall(r'"(\w+)"', KINDS)
ACROSS, DOWN, SIDE = (int(re.search(rf"{n} = (\d+)", KINDS)[1]) for n in ("ACROSS", "DOWN", "SIDE"))
W, H = SIDE // ACROSS, SIDE // DOWN
# For each kind: whether its joints are lighter than the stones, about how many rows the picture shows, how wide a stone is for each unit of its height, how many pixels in a thousand to cut off at each edge, and how strongly shades of color and light and dark come through.
HOW = {
    "brick": dict(light=True, rows=20, wide=2.9, trim=8, tint=0.35, contrast=1.35),
    "tile": dict(light=False, rows=7, wide=0.7, trim=2, tint=0.3, contrast=0.9),
}


def soft(line, n):
    """The mean over n neighbors."""
    return np.convolve(np.pad(line, n // 2, mode="edge"), np.ones(n) / n, mode="same")[n // 2 : n // 2 + len(line)] if n > 1 else line


def lines(profile, gap):
    """Where joints run: the peaks of a profile that stand out from what is around them and are at least most of a gap apart."""
    fine = soft(profile, max(1, int(gap * 0.05))); over = fine - soft(profile, int(gap) | 1); found = []
    for i in np.argsort(-over):
        if over[i] < 0.35 * np.percentile(over, 99): break
        if all(abs(i - j) > gap * 0.6 for j in found): found.append(int(i))
    return sorted(found)


def stones(picture, light, rows, wide, trim, **_):
    """All whole stones of one picture, each as large as its place in the layer."""
    a = np.asarray(picture, float); gray = a @ [0.3, 0.59, 0.11]; joint = gray if light else -gray; gap = len(a) / rows; cut = max(1, round(trim * len(a) / 1000)); out = []
    level = lines(joint.mean(1), gap)
    for top, bottom in zip(level, level[1:]):
        high = bottom - top
        if not 0.7 * gap < high < 1.4 * gap: continue
        upright = lines(joint[top + cut : bottom - cut].mean(0), high * wide)
        for left, right in zip(upright, upright[1:]):
            if 0.8 < (right - left) / (high * wide) < 1.25: out.append(picture.crop((left + cut, top + cut, right - cut, bottom - cut)).resize((W, H), Image.LANCZOS))
    return out


def layer(picture, tint, contrast, **how):
    """As many stones as a layer has room for, spread over the whole picture. Half is as bright as all of them together."""
    all_ = stones(picture, **how); need = ACROSS * DOWN
    print(f"  {len(all_)} whole stones, {need} wanted")
    if not all_: raise SystemExit("No stones found. Look at HOW.")
    a = np.stack([np.asarray(all_[int(i * len(all_) / need)], float) for i in range(need)])
    a /= a.mean((0, 1, 2)); gray = (a @ [0.3, 0.59, 0.11])[..., None]
    a = 1 + (gray - 1) * contrast + (a - gray) * tint
    return np.clip(a * 127.5, 0, 255).round().astype(np.uint8).reshape(DOWN, ACROSS, H, W, 3).swapaxes(1, 2).reshape(SIDE, SIDE, 3)


def main(folder, shown=None):
    made = []
    for kind in NAMES:
        print(kind)
        made.append(layer(Image.open(next(Path(folder).glob(f"{kind}.*"))).convert("RGB"), **HOW[kind]))
    sheet, file = Image.fromarray(np.concatenate(made)), io.BytesIO()
    sheet.save(file, "WEBP", quality=70, method=6)
    if shown: sheet.save(shown)
    text = f"data:image/webp;base64,{base64.b64encode(file.getvalue()).decode()}"
    (ENGINE / "pictures.ts").write_text(f'// Made by site/scripts/art/laid.py. Never edit it by hand.\n/** The kinds in `kinds.mjs`, one below the other: single stones side by side, where half is as bright as all of them together. */\nexport const DETAIL: string = "{text}";\n')
    print(f"{len(file.getvalue()) / 1024:.0f} KB on the way to a visitor")


if __name__ == "__main__": main(*sys.argv[1:])
