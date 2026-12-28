"""Packs the light copies of scan.py: places/de/oelde/shaft/find-<id>.glb for computers, and find-<id>-small.glb with half the picture and fewer triangles for phones.

    python3 small.py PATH_TO_GLTFPACK FOLDER_OF_COPIES places/de/oelde/shaft flint coal ...
"""
import sys, json, struct, io, subprocess, os, tempfile
from PIL import Image
pack, src, out = sys.argv[1:4]; half = os.path.join(tempfile.mkdtemp(), 'half.glb')
for b in sys.argv[4:]:
    raw = open(f'{src}/{b}.glb', 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; j = json.loads(raw[20:20 + n]); data = raw[28 + n:]
    views = [data[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
    for im in j['images']:
        p = Image.open(io.BytesIO(views[im['bufferView']])).convert('RGB'); o = io.BytesIO(); p.resize((p.width // 2, p.height // 2), Image.LANCZOS).save(o, 'WEBP', quality=80, method=5); views[im['bufferView']] = o.getvalue()
    whole = b''
    for v, d in zip(j['bufferViews'], views): v['byteOffset'] = len(whole); v['byteLength'] = len(d); whole += d + b'\0' * (-len(d) % 4)
    j['buffers'][0]['byteLength'] = len(whole); t = json.dumps(j).encode(); t += b' ' * (-len(t) % 4)
    open(half, 'wb').write(struct.pack('<III', 0x46546c67, 2, 28 + len(t) + len(whole)) + struct.pack('<II', len(t), 0x4e4f534a) + t + struct.pack('<II', len(whole), 0x4e4942) + whole)
    subprocess.run([pack, '-i', f'{src}/{b}.glb', '-o', f'{out}/find-{b}.glb', '-c'], stdout=subprocess.DEVNULL, check=True)
    subprocess.run([pack, '-i', half, '-o', f'{out}/find-{b}-small.glb', '-c', '-si', '0.45', '-sv'], stdout=subprocess.DEVNULL, check=True)
    print(b, [os.path.getsize(f'{out}/find-{b}{t}.glb') // 1000 for t in ('', '-small')], flush=True)
