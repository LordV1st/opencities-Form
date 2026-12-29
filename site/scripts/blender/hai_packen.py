"""Packs the sharks of tier_hai.py for the dive: hai-<name>.glb for computers, and hai-<name>-small.glb with smaller pictures and fewer triangles for phones.

    python3 hai_packen.py PATH_TO_GLTFPACK FOLDER_OF_RAW_MODELS FOLDER_FOR_THE_SITE laternenhai schlafhai
"""
import io, json, os, struct, subprocess, sys, tempfile
from PIL import Image

pack, src, out = sys.argv[1:4]
# How wide the pictures are. The glow is a pattern of fine dots, so it stays as sharp as the color.
WIDE = {"": {"color": 2048, "normal": 2048, "glow": 2048}, "-small": {"color": 1024, "normal": 1024, "glow": 1024}}

for name in sys.argv[4:]:
    raw = open(f"{src}/{name}-roh.glb", "rb").read()
    n = struct.unpack("<I", raw[12:16])[0]
    whole = raw[28 + n:]
    for size, most in WIDE.items():
        j = json.loads(raw[20:20 + n])
        views = [whole[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]] for v in j["bufferViews"]]
        for im in j["images"]:
            p = Image.open(io.BytesIO(views[im["bufferView"]])).convert("RGB")
            wide = next((w for kind, w in most.items() if kind in im["name"].lower()), 512)
            if p.width > wide:
                p = p.resize((wide, wide * p.height // p.width), Image.LANCZOS)
            o = io.BytesIO()
            p.save(o, "WEBP", quality=88 if "normal" in im["name"].lower() else 82, method=5)
            views[im["bufferView"]], im["mimeType"] = o.getvalue(), "image/webp"
        data = b""
        for v, d in zip(j["bufferViews"], views):
            v["byteOffset"], v["byteLength"] = len(data), len(d)
            data += d + b"\0" * (-len(d) % 4)
        j["buffers"][0]["byteLength"] = len(data)
        # Pictures in this form need an entry of their own.
        for t in j["textures"]:
            t["extensions"] = {"EXT_texture_webp": {"source": t.pop("source")}}
        for key in ("extensionsUsed", "extensionsRequired"):
            j[key] = sorted({*j.get(key, []), "EXT_texture_webp"})
        text = json.dumps(j).encode()
        text += b" " * (-len(text) % 4)
        mid = os.path.join(tempfile.mkdtemp(), "mid.glb")
        open(mid, "wb").write(struct.pack("<III", 0x46546C67, 2, 28 + len(text) + len(data)) + struct.pack("<II", len(text), 0x4E4F534A) + text + struct.pack("<II", len(data), 0x4E4942) + data)
        # Names of materials say what is skin and what is an eye, and the viewer bends corners in meters.
        subprocess.run([pack, "-i", mid, "-o", f"{out}/hai-{name}{size}.glb", "-c", "-km", "-vpf", "-vt", "14", *(("-si", "0.5") if size else ())], stdout=subprocess.DEVNULL, check=True)
    print(name, [os.path.getsize(f"{out}/hai-{name}{s}.glb") // 1000 for s in WIDE], [im["name"] for im in j["images"]], flush=True)
