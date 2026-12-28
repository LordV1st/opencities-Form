"""Makes the scans of rock ready for the shaft: color, bumps, and a picture with occlusion, roughness and height. It prints the mean brightness of each, which belongs in SCANS in engine/inside/bore.ts.

    python3 rock.py FOLDER_OF_SCANS places/de/oelde/shaft
"""
import os, sys
from PIL import Image
KINDS = {'soil': 'excavated_soil_wall', 'marl': 'quarry_wall_02', 'beds': 'cliff_side', 'shale': 'dark_rock_02', 'massive': 'rock_face_03'}
src, out = sys.argv[1], sys.argv[2]
for kind, n in KINDS.items():
    a = [Image.open(f'{src}/{n}_{m}.jpg').convert('RGB') for m in ('diff', 'nor', 'arm')]; d = Image.open(f'{src}/{n}_disp.jpg').convert('L')
    h = d.histogram(); t = sum(h); lo = hi = 0; c = 0
    for i, v in enumerate(h):
        c += v
        if c <= t * .005: lo = i
        if c <= t * .995: hi = i
    d = d.point(lambda v: max(0, min(255, round((v - lo) * 255 / (hi - lo))))).resize(a[2].size)
    o, r, _ = a[2].split(); more = Image.merge('RGB', (o, r, d))
    g = a[0].resize((64, 64), Image.BOX); m = sum(.2126 * (p[0] / 255) ** 2.2 + .7152 * (p[1] / 255) ** 2.2 + .0722 * (p[2] / 255) ** 2.2 for p in g.getdata()) / 4096
    size = []
    for side, tail in ((2048, ''), (1024, '-small')):
        for name, im, q in (('color', a[0], 76), ('normal', a[1], 84), ('more', more, 74)):
            f = f'{out}/rock-{kind}-{name}{tail}.webp'; im.resize((side, side), Image.LANCZOS).save(f, quality=q, method=5); size.append(round(os.path.getsize(f) / 1000))
    print(kind, 'mean', round(m, 3), size, flush=True)
