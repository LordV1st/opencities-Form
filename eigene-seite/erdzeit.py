"""Makes the globe that shows where Oelde was in the ages of the rock below it: the heights of the earth every five million years, as one picture, and Oelde's way.

    python3 -I eigene-seite/erdzeit.py FOLDER_WITH_THE_NC_FILES way.json

Heights: Scotese and Wright (2018), PALEOMAP Paleodigital Elevation Models, CC BY 4.0, https://doi.org/10.5281/zenodo.5460860, the archive "6minX6min_PaleoDEMS_nc".
way.json is a list of [million years, [longitude, latitude]] for Oelde from the same model, asked from https://gws.gplates.org/reconstruct/reconstruct_points/ with model=PALEOMAP.
It needs h5py, numpy and Pillow, and writes eigene-seite/seite/erdzeit.webp and eigene-seite/erdzeit.json.
"""
import glob, json, os, re, sys
import h5py, numpy as np
from PIL import Image

WIDE, HIGH, ACROSS, MOST = 480, 240, 8, 6000
nc, way = sys.argv[1:3]
here = os.path.dirname(os.path.abspath(__file__))
files = {int(re.search(r'_(\d+)Ma', f).group(1)): f for f in glob.glob(f'{nc}/*.nc')}
way = json.load(open(way))
rows = -(-len(way) // ACROSS)
sheet = np.full((rows * HIGH, ACROSS * WIDE), 128, np.uint8)
for i, (age, _) in enumerate(way):
    with h5py.File(files[age]) as f:
        z = np.asarray(f['z'], np.float32); north = float(f['latitude'][0]) < 0
    if north: z = z[::-1]
    # The last column repeats the first. Each picture runs from 180° west to 180° east, and from north to south.
    z = np.nan_to_num(z[:1800, :3600]).reshape(1800, 3600)
    ys = (np.arange(1800) * HIGH // 1800); xs = (np.arange(3600) * WIDE // 3600)
    sums = np.zeros((HIGH, WIDE)); np.add.at(sums, (ys[:, None], xs[None]), z); many = np.bincount(ys)[:, None] * np.bincount(xs)[None]
    z = sums / many
    # The root keeps the shore exact, where a few meters decide between land and sea.
    v = 128 + np.sign(z) * np.sqrt(np.clip(np.abs(z) / MOST, 0, 1)) * 127
    r, c = divmod(i, ACROSS); sheet[r * HIGH:(r + 1) * HIGH, c * WIDE:(c + 1) * WIDE] = np.clip(np.round(v), 1, 255)
out = f'{here}/seite/erdzeit.webp'
Image.fromarray(sheet).convert('RGB').save(out, 'WEBP', quality=62, method=6)
json.dump({'step': 5, 'wide': WIDE, 'high': HIGH, 'across': ACROSS, 'most': MOST, 'way': [[round(lat, 1), round(lon, 1)] for _, (lon, lat) in way]}, open(f'{here}/erdzeit.json', 'w'))
print(len(way), 'ages,', os.path.getsize(out) // 1000, 'KB')
