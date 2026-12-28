"""Tools for modeling small monuments in Blender: soft clay from distance functions, boards, paint, wood, metal and stone, and the packing into one light file.

A model stands on z = 0, in meters, with x to the right and its front toward -y, so in Blender's own frame it faces south.
Everything is drawn by code. Nothing is traced, and no photo is part of a model.
Written for Blender 5.3. Run a monument's own script inside Blender, as the README beside this file explains.
"""
import math

import bmesh
import bpy
import numpy as np
import openvdb
from mathutils import Matrix, Vector

FAR = 0.05


# ---- Clay: soft shapes from distance functions ----

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def turned(rx=0, ry=0, rz=0):
    """A rotation, in degrees: around x first, then y, then z."""
    return np.array((Matrix.Rotation(math.radians(rz), 3, "Z") @ Matrix.Rotation(math.radians(ry), 3, "Y") @ Matrix.Rotation(math.radians(rx), 3, "X")), np.float32)


def limb(a, b, ra, rb):
    """A rod with round ends from `a` to `b` whose radius goes from `ra` to `rb`."""
    a, b = np.array(a, np.float32), np.array(b, np.float32)
    v, r = b - a, max(ra, rb)
    size = float(v @ v) or 1e-9

    def far(x, y, z):
        px, py, pz = x - a[0], y - a[1], z - a[2]
        t = np.clip((px * v[0] + py * v[1] + pz * v[2]) / size, 0, 1)
        return np.sqrt((px - v[0] * t) ** 2 + (py - v[1] * t) ** 2 + (pz - v[2] * t) ** 2) - (ra + (rb - ra) * t)
    return far, np.minimum(a, b) - r, np.maximum(a, b) + r


def egg(c, r, turn=None):
    """An ellipsoid around `c` with the radii `r`. `turn` is its rotation."""
    c, r = np.array(c, np.float32), np.array(r, np.float32)
    m = np.eye(3, dtype=np.float32) if turn is None else turn
    half = np.sqrt((m ** 2) @ (r ** 2))

    def far(x, y, z):
        d = [x - c[0], y - c[1], z - c[2]]
        q = [d[0] * m[0, i] + d[1] * m[1, i] + d[2] * m[2, i] for i in range(3)]
        k0 = np.sqrt(sum((q[i] / r[i]) ** 2 for i in range(3)))
        k1 = np.sqrt(sum((q[i] / r[i] ** 2) ** 2 for i in range(3)))
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    return far, c - half, c + half


def slab(c, half, turn=None, soft=0.002):
    """A box around `c` with half its size in `half` and edges rounded by `soft`."""
    c, half = np.array(c, np.float32), np.array(half, np.float32)
    m = np.eye(3, dtype=np.float32) if turn is None else turn
    out = np.abs(m) @ half

    def far(x, y, z):
        d = [x - c[0], y - c[1], z - c[2]]
        q = [np.abs(d[0] * m[0, i] + d[1] * m[1, i] + d[2] * m[2, i]) - half[i] + soft for i in range(3)]
        outside = np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q))
        return outside + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - soft
    return far, c - out, c + out


def path(points, radii, n=6):
    """The spots along a smooth curve through `points`, with a radius at each: Catmull-Rom, `n` pieces between two points."""
    p = [np.array(v, float) for v in points]
    p, r = [2 * p[0] - p[1], *p, 2 * p[-1] - p[-2]], [radii[0], *radii, radii[-1]]
    spots = []
    for i in range(1, len(p) - 2):
        for j in range(n):
            t = j / n
            spots.append((0.5 * (2 * p[i] + (p[i + 1] - p[i - 1]) * t + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t ** 2 + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3), r[i] + (r[i + 1] - r[i]) * t))
    return [*spots, (p[-2], r[-2])]


def loose(bm):
    """The separate pieces of a mesh as lists of corners, the largest first."""
    seen, pieces = set(), []
    for v in bm.verts:
        if v in seen:
            continue
        seen.add(v)
        piece = [v]
        for w in piece:
            for e in w.link_edges:
                o = e.other_vert(w)
                if o not in seen:
                    seen.add(o)
                    piece.append(o)
        pieces.append(piece)
    return sorted(pieces, key=len, reverse=True)


class Clay:
    """A lump of clay in a box from `lo` to `hi`, on a grid of `cell` meters. Shapes are added and cut away softly, by `k` meters."""

    def __init__(self, lo, hi, cell):
        self.cell, self.lo = cell, np.array(lo, np.float32)
        self.ax = [np.arange(lo[i], hi[i] + cell, cell, dtype=np.float32) for i in range(3)]
        self.f = np.full([len(a) for a in self.ax], FAR, np.float32)

    def part(self, lo, hi, more):
        cut = tuple(slice(int(max(0, np.searchsorted(self.ax[i], lo[i] - more) - 1)), int(np.searchsorted(self.ax[i], hi[i] + more) + 1)) for i in range(3))
        return cut, (self.ax[0][cut[0]][:, None, None], self.ax[1][cut[1]][None, :, None], self.ax[2][cut[2]][None, None, :])

    def add(self, shape, k=0.0, away=False):
        far, lo, hi = shape
        cut, at = self.part(lo, hi, k + 3 * self.cell)
        if min(s.stop - s.start for s in cut) < 1:
            return self
        old, new = self.f[cut], far(*at).astype(np.float32)
        if away:
            old, new = -old, new
        if k > 0:
            h = np.clip(0.5 + 0.5 * (old - new) / k, 0, 1)
            mixed = old + (new - old) * h - k * h * (1 - h)
        else:
            mixed = np.minimum(old, new)
        self.f[cut] = -mixed if away else mixed
        return self

    def cut(self, shape, k=0.0):
        return self.add(shape, k, True)

    def run(self, points, radii, k=0.0, n=6, away=False):
        """A bent limb through `points`."""
        spots = path(points, radii, n)
        for (a, ra), (b, rb) in zip(spots, spots[1:]):
            self.add(limb(a, b, ra, rb), k if (a is spots[0][0]) else min(k, 0.6 * min(ra, rb)) if not away else k, away)
        return self

    def press(self, lo, hi, field):
        """Moves the skin in or out: `field(x, y, z)` is how far it goes in, in meters."""
        cut, at = self.part(lo, hi, 0)
        self.f[cut] += field(*at).astype(np.float32)
        return self

    def mesh(self, name, soften=1):
        grid = openvdb.FloatGrid(FAR)
        grid.copyFromArray(self.f)
        points, quads = grid.convertToQuads(0.0)
        points = points * self.cell + self.lo
        me = bpy.data.meshes.new(name)
        me.from_pydata(points.tolist(), [], quads[:, ::-1].tolist())
        me.update()
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        bm = bmesh.new()
        bm.from_mesh(me)
        if soften:
            for _ in range(soften):
                bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        pieces = loose(bm)
        for crumb in pieces[1:]:
            if len(crumb) < 0.01 * len(pieces[0]):
                bmesh.ops.delete(bm, geom=crumb, context="VERTS")
        if bm.calc_volume(signed=True) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        me.shade_smooth()
        return ob


def cloud(x, y, z, size, seed=0):
    """Soft noise from -1 to 1 whose lumps are `size` meters wide."""
    x, y, z = np.broadcast_arrays(np.asarray(x, np.float32) / size, np.asarray(y, np.float32) / size, np.asarray(z, np.float32) / size)
    ix, iy, iz = (np.floor(v).astype(np.int64) for v in (x, y, z))
    fx, fy, fz = (v - i for v, i in ((x, ix), (y, iy), (z, iz)))
    fx, fy, fz = (f * f * (3 - 2 * f) for f in (fx, fy, fz))

    def hashed(a, b, c):
        n = (a * 374761393 + b * 668265263 + c * 2147483647 + seed * 1274126177) & 0xFFFFFFFF
        n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
        return ((n ^ (n >> 16)) & 0xFFFF) / 32767.5 - 1
    total = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                total = total + hashed(ix + a, iy + b, iz + c) * (fx if a else 1 - fx) * (fy if b else 1 - fy) * (fz if c else 1 - fz)
    return total.astype(np.float32)


# ---- Boards, bars and rods ----

def link(name, bm, bevel=0.0, soft=False):
    me = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel:
        edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.5]
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=2, profile=0.6, affect="EDGES", clamp_overlap=True)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    me.shade_smooth() if soft else me.shade_auto_smooth(angle=0.6) if hasattr(me, "shade_auto_smooth") else None
    return ob


def board(name, outline, thick, at=None, bevel=0.0015):
    """A flat piece with the outline [[x, z], ...], from y = 0 back to y = `thick`. `at` is a matrix that puts it in its place."""
    bm = bmesh.new()
    front = [bm.verts.new((x, 0, z)) for x, z in outline]
    back = [bm.verts.new((x, thick, z)) for x, z in outline]
    bm.faces.new(front)
    bm.faces.new(back[::-1])
    for i in range(len(front)):
        j = (i + 1) % len(front)
        bm.faces.new((front[j], front[i], back[i], back[j]))
    ob = link(name, bm, bevel)
    ob.matrix_world = at or Matrix()
    return ob


def block(name, x0, x1, y0, y1, z0, z1, bevel=0.0015):
    """A box. Its own origin is its middle, and its own x runs along its longest side, so that wood follows it."""
    size, mid = Vector((x1 - x0, y1 - y0, z1 - z0)), Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    tall = size.z >= max(size.x, size.y)
    own = Vector((size.z, size.y, size.x)) if tall else size
    for v in bm.verts:
        v.co = Vector((v.co.x * own.x, v.co.y * own.y, v.co.z * own.z))
    ob = link(name, bm, bevel)
    ob.matrix_world = Matrix.Translation(mid) @ (Matrix.Rotation(-math.pi / 2, 4, "Y") if tall else Matrix())
    return ob


def rod(name, points, radii, sides=12, n=1):
    """A round bar through `points`. `radii` is one radius, or one for each point."""
    radii = radii if isinstance(radii, (list, tuple)) else [radii] * len(points)
    spots = path(points, radii, n) if n > 1 else [(np.array(p, float), r) for p, r in zip(points, radii)]
    bm, rings, side = bmesh.new(), [], None
    for i, (p, r) in enumerate(spots):
        ahead = Vector(spots[min(i + 1, len(spots) - 1)][0] - spots[max(i - 1, 0)][0]).normalized()
        side = (side - ahead * side.dot(ahead)).normalized() if side else ahead.orthogonal().normalized()
        up = ahead.cross(side)
        rings.append([bm.verts.new(Vector(p) + (side * math.cos(a) + up * math.sin(a)) * r) for a in (2 * math.pi * j / sides for j in range(sides))])
    for a, b in zip(rings, rings[1:]):
        for j in range(sides):
            bm.faces.new((a[j], a[(j + 1) % sides], b[(j + 1) % sides], b[j]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    return link(name, bm, soft=True)


def lathe(name, profile, at=(0, 0, 0), sides=48):
    """A body turned on a lathe: [[radius, height], ...] from the bottom up."""
    bm, rings = bmesh.new(), []
    for r, h in profile:
        rings.append([bm.verts.new((at[0] + max(r, 1e-4) * math.cos(a), at[1] + max(r, 1e-4) * math.sin(a), at[2] + h)) for a in (2 * math.pi * j / sides for j in range(sides))])
    for a, b in zip(rings, rings[1:]):
        for j in range(sides):
            bm.faces.new((a[j], a[(j + 1) % sides], b[(j + 1) % sides], b[j]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    return link(name, bm)


def stack(name, profile, bevel=0.002):
    """A block whose size changes as it rises, such as a plinth or a cornice: [[half of its width, half of its depth, height], ...] from the bottom up."""
    bm, rings = bmesh.new(), []
    for hx, hy, z in profile:
        rings.append([bm.verts.new((sx * max(hx, 1e-4), sy * max(hy, 1e-4), z)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for a, b in zip(rings, rings[1:]):
        for j in range(4):
            bm.faces.new((a[j], a[(j + 1) % 4], b[(j + 1) % 4], b[j]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    return link(name, bm, bevel)


def moved(parts, x=0.0, y=0.0, z=0.0, turn=0.0, size=1.0):
    """Puts pieces somewhere else: first their size, then a turn in degrees around the upright, then the way there."""
    m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Scale(size, 4)
    for p in parts if isinstance(parts, list) else [parts]:
        p.matrix_world = m @ p.matrix_world
    return parts


def joined(name, parts):
    """Several pieces as one. They keep their materials, and lose their own frames."""
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    with bpy.context.temp_override(active_object=parts[0], object=parts[0], selected_objects=parts, selected_editable_objects=parts):
        bpy.ops.object.join()
    parts[0].name = name
    return parts[0]


# ---- Surfaces ----

def linear(color):
    """#rrggbb as Blender wants it."""
    c = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [*[v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c], 1]


class Nodes:
    """A short way to write a material's nodes: every call makes one node and gives back its first output."""

    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.t = self.mat.node_tree
        self.t.nodes.clear()

    def make(self, kind, out=0, set=None, **sockets):
        n = self.t.nodes.new(kind)
        for k, v in (set or {}).items():
            setattr(n, k, v)
        for k, v in sockets.items():
            i = n.inputs[int(k[1:])] if k[0] == "_" and k[1:].isdigit() else n.inputs[k.replace("_", " ")]
            if isinstance(v, bpy.types.NodeSocket):
                self.t.links.new(v, i)
            else:
                i.default_value = v
        return n.outputs[out] if len(n.outputs) else None

    def math(self, op, a, b=0.0, clamp=False):
        return self.make("ShaderNodeMath", set={"operation": op, "use_clamp": clamp}, _0=a, _1=b)

    def noise(self, at, scale, detail=4, rough=0.55, warp=0.0):
        return self.make("ShaderNodeTexNoise", Vector=at, Scale=scale, Detail=detail, Roughness=rough, Distortion=warp)

    def stretch(self, at, scale):
        return self.make("ShaderNodeMapping", Vector=at, Scale=scale)

    def ramp(self, value, *stops):
        """A gradient: stops are (place, "#color")."""
        n = self.t.nodes.new("ShaderNodeValToRGB")
        self.t.links.new(value, n.inputs[0])
        e = n.color_ramp.elements
        while len(e) < len(stops):
            e.new(0.5)
        for s, (place, color) in zip(e, stops):
            s.position, s.color = place, linear(color) if isinstance(color, str) else (color, color, color, 1)
        return n.outputs[0]

    def mix(self, by, a, b, how="MIX"):
        n = self.t.nodes.new("ShaderNodeMix")
        n.data_type, n.blend_type, n.clamp_factor = "RGBA", how, True
        for i, v in ((0, by), (6, a), (7, b)):
            v = linear(v) if isinstance(v, str) else v
            if isinstance(v, bpy.types.NodeSocket):
                self.t.links.new(v, n.inputs[i])
            else:
                n.inputs[i].default_value = v
        return n.outputs[2]

    def own(self):
        return self.make("ShaderNodeTexCoord", out=3)

    def crevice(self, reach):
        """1 in corners and folds, and 0 where a surface lies open."""
        return self.math("SUBTRACT", 1.0, self.make("ShaderNodeAmbientOcclusion", out=1, set={"samples": 8}, Distance=reach))

    def up(self):
        """How much a surface looks up at the sky, from -1 to 1."""
        n = self.t.nodes.new("ShaderNodeSeparateXYZ")
        self.t.links.new(self.make("ShaderNodeNewGeometry", out=1), n.inputs[0])
        return n.outputs[2]

    def done(self, color, rough=0.7, metal=0.0, bumps=()):
        """Ends the material. `bumps` is a list of (height, depth in meters)."""
        normal = None
        for height, deep in bumps:
            n = self.t.nodes.new("ShaderNodeBump")
            n.inputs["Distance"].default_value, n.inputs["Strength"].default_value = deep, 1.0
            self.t.links.new(height, n.inputs["Height"])
            if normal:
                self.t.links.new(normal, n.inputs["Normal"])
            normal = n.outputs[0]
        o = {"Base Color": color, "Roughness": rough, "Metallic": metal}
        n = self.t.nodes.new("ShaderNodeBsdfPrincipled")
        for k, v in o.items():
            if isinstance(v, bpy.types.NodeSocket):
                self.t.links.new(v, n.inputs[k])
            else:
                n.inputs[k].default_value = v
        if normal:
            self.t.links.new(normal, n.inputs["Normal"])
        self.make("ShaderNodeOutputMaterial", Surface=n.outputs[0])
        return self.mat


def wood(name, dark, light, worn="#7d7268", age=0.35, rough=0.72, scale=1.0):
    """Painted or stained wood whose grain follows a piece's own x."""
    n = Nodes(name)
    at = n.own()
    rings = n.noise(n.stretch(at, (1.6 * scale, 26 * scale, 26 * scale)), 3.0, 6, 0.6, 0.6)
    fibers = n.noise(n.stretch(at, (4 * scale, 260 * scale, 260 * scale)), 1.0, 5, 0.65)
    patches = n.noise(at, 5.0, 4)
    cracks = n.ramp(n.noise(n.stretch(at, (2.2 * scale, 70 * scale, 70 * scale)), 1.0, 2, 0.5, 0.3), (0.29, 0.0), (0.335, 1.0))
    color = n.mix(n.ramp(rings, (0.3, 0.0), (0.72, 1.0)), dark, light)
    color = n.mix(n.math("MULTIPLY", n.ramp(patches, (0.45, 0.0), (0.75, 1.0)), n.math("MULTIPLY", n.ramp(fibers, (0.4, 0.0), (0.7, 1.0)), age)), color, worn)
    color = n.mix(n.math("MULTIPLY", n.math("SUBTRACT", 1.0, cracks), 0.7), color, "#0d0a08")
    color = n.mix(n.math("MULTIPLY", n.ramp(n.crevice(0.03), (0.15, 0.0), (0.8, 1.0)), 0.6), color, "#14100d")
    return n.done(color, n.ramp(fibers, (0.3, rough - 0.1), (0.7, min(1.0, rough + 0.12))), 0.0, ((rings, 0.0012), (fibers, 0.0006), (cracks, 0.0016)))


def paint(name, dirt="#4a4034", base=None, rough=0.55, wear=0.5, grain=0.0004):
    """Old paint on a carved figure. Its color comes from the corners of the mesh, or from `base`, and dirt gathers in the folds."""
    n = Nodes(name)
    at = n.own()
    color = n.make("ShaderNodeVertexColor", set={"layer_name": "paint"}) if base is None else n.mix(0.0, base, base)
    lumps, fine, spots = n.noise(at, 22, 5), n.noise(at, 160, 4, 0.7), n.noise(at, 60, 6, 0.7)
    color = n.mix(0.35, color, n.ramp(lumps, (0.3, "#cfc6b4"), (0.7, "#ffffff")), "MULTIPLY")
    deep = n.math("MULTIPLY", n.ramp(n.crevice(0.012), (0.25, 0.0), (0.85, 1.0)), wear)
    color = n.mix(deep, color, dirt)
    color = n.mix(n.math("MULTIPLY", n.ramp(spots, (0.66, 0.0), (0.74, 1.0)), wear * 0.55), color, dirt)
    return n.done(color, n.ramp(lumps, (0.3, rough - 0.08), (0.7, rough + 0.15)), 0.0, ((fine, grain), (lumps, grain * 2)))


def metal(name, base, streak, light, rough=0.6, shine=0.35, down=(9, 9, 1.2)):
    """Old sheet metal with streaks that rain has left."""
    n = Nodes(name)
    at = n.own()
    lumps, streaks, fine = n.noise(at, 7, 5), n.noise(n.stretch(at, down), 6.0, 5, 0.6, 0.4), n.noise(at, 120, 4, 0.7)
    color = n.mix(n.ramp(streaks, (0.35, 0.0), (0.7, 1.0)), base, streak)
    color = n.mix(n.math("MULTIPLY", n.ramp(lumps, (0.5, 0.0), (0.75, 1.0)), 0.6), color, light)
    color = n.mix(n.math("MULTIPLY", n.ramp(n.crevice(0.02), (0.2, 0.0), (0.8, 1.0)), 0.6), color, "#23261f")
    return n.done(color, n.ramp(lumps, (0.3, rough - 0.12), (0.7, rough + 0.15)), shine, ((lumps, 0.002), (fine, 0.0003)))


def stone(name, tones, moss=None, lichen=None, grain=0.0016, rough=0.92, stain="#3c3a33", soot=0.5):
    """Weathered stone or concrete. `moss` grows where it looks up, and `lichen` in spots."""
    n = Nodes(name)
    at = n.own()
    lumps, fine, spots, big = n.noise(at, 9, 6, 0.6), n.noise(at, 210, 5, 0.75), n.noise(at, 26, 7, 0.68), n.noise(at, 2.4, 4)
    color = n.mix(n.ramp(lumps, (0.32, 0.0), (0.68, 1.0)), tones[0], tones[1])
    color = n.mix(n.math("MULTIPLY", n.ramp(fine, (0.35, 0.0), (0.7, 1.0)), 0.35), color, tones[-1])
    color = n.mix(n.math("MULTIPLY", n.ramp(n.crevice(0.05), (0.15, 0.0), (0.75, 1.0)), soot), color, stain)
    color = n.mix(n.math("MULTIPLY", n.ramp(big, (0.5, 0.0), (0.72, 1.0)), soot * 0.6), color, stain)
    if lichen:
        color = n.mix(n.math("MULTIPLY", n.ramp(spots, (0.6, 0.0), (0.64, 1.0)), n.ramp(big, (0.42, 0.0), (0.6, 1.0))), color, lichen)
    if moss:
        color = n.mix(n.math("MULTIPLY", n.ramp(n.up(), (0.35, 0.0), (0.8, 1.0)), n.ramp(spots, (0.42, 0.0), (0.58, 1.0))), color, moss)
    return n.done(color, rough, 0.0, ((lumps, grain * 2), (spots, grain), (fine, grain * 0.5)))


def masonry(name, tones, joint, size=(0.25, 0.083), gap=0.011, deep=0.004, dirt="#3a2f28", soot=0.45, shift=0.5, rough=0.88, on_map=None, burnt=0.22):
    """Bricks, tiles or slates in rows, laid along every wall and every slope by themselves. `size` is one of them with its joint, `burnt` the part that has the third tone, and `on_map` the surface and color that the map draws instead."""
    n = Nodes(name)
    g = n.t.nodes.new("ShaderNodeNewGeometry")
    at, normal = g.outputs["Position"], g.outputs["True Normal"]
    v = lambda op, a, b, out=0: n.make("ShaderNodeVectorMath", out=out, set={"operation": op}, _0=a, _1=b)
    # Along the wall, then up it. On a level surface the first one is east.
    along = n.make("ShaderNodeVectorMath", set={"operation": "NORMALIZE"}, _0=v("ADD", v("CROSS_PRODUCT", (0, 0, 1), normal), (0.0001, 0, 0)))
    up = v("CROSS_PRODUCT", normal, along)
    spot = n.make("ShaderNodeCombineXYZ", X=v("DOT_PRODUCT", at, along, 1), Y=v("DOT_PRODUCT", at, up, 1), Z=0.0)
    t = n.t.nodes.new("ShaderNodeTexBrick")
    n.t.links.new(spot, t.inputs["Vector"])
    t.offset, t.squash = shift, 1.0
    for key, value in (("Color1", (0, 0, 0, 1)), ("Color2", (1, 1, 1, 1)), ("Mortar", (0.5, 0.5, 0.5, 1)), ("Scale", 1.0), ("Mortar Size", gap / 2), ("Mortar Smooth", 0.2), ("Bias", 0.0), ("Brick Width", size[0]), ("Row Height", size[1])):
        t.inputs[key].default_value = value
    own = n.own()
    lumps, fine, big = n.noise(own, 7, 5), n.noise(own, 120, 4, 0.7), n.noise(own, 1.6, 4)
    # Each brick has a number of its own from 0 to 1, and with it a tone.
    each = n.ramp(t.outputs["Color"], (burnt, 0.0), (1.0, 1.0))
    color = n.mix(n.ramp(t.outputs["Color"], (burnt * 0.75, 1.0), (burnt * 1.15, 0.0)), n.mix(each, tones[0], tones[1]), tones[2])
    color = n.mix(n.math("MULTIPLY", n.ramp(lumps, (0.4, 0.0), (0.7, 1.0)), 0.35), color, tones[2])
    color = n.mix(t.outputs["Fac"], color, joint)
    color = n.mix(n.math("MULTIPLY", n.ramp(big, (0.48, 0.0), (0.75, 1.0)), soot * 0.6), color, dirt)
    color = n.mix(n.math("MULTIPLY", n.ramp(n.crevice(0.08), (0.2, 0.0), (0.8, 1.0)), soot), color, dirt)
    mat = n.done(color, rough, 0.0, ((n.math("SUBTRACT", 1.0, t.outputs["Fac"]), deep), (fine, 0.0006)))
    if on_map:
        mat["map"] = on_map
    return mat


def plain(name, base, rough=0.5, metallic=0.0):
    n = Nodes(name)
    lumps = n.noise(n.own(), 40, 4)
    return n.done(n.mix(n.ramp(lumps, (0.3, 0.0), (0.7, 0.3)), base, "#000000"), rough, metallic, ((lumps, 0.0004),))


def dress(ob, mat):
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    return ob


at = lambda x=0.0, y=0.0, z=0.0: Matrix.Translation((x, y, z))
D = lambda look, *parts: [dress(p, look) for p in parts]


def tint(ob, color):
    """Paints the corners of a mesh: `color(x, y, z)` gives an array of [r, g, b] from 0 to 1, as on a screen."""
    n = len(ob.data.vertices)
    co = np.empty(n * 3, np.float32)
    ob.data.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    c = np.clip(color(co[:, 0], co[:, 1], co[:, 2]), 0, 1)
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    a = ob.data.color_attributes.new("paint", "FLOAT_COLOR", "POINT")
    a.data.foreach_set("color", np.concatenate([c, np.ones((n, 1))], 1).astype(np.float32).ravel())


def rgb(color):
    return np.array([int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)


# ---- Shapes that several monuments share ----

def pointed(cx, z0, w, spring, rise, n=9):
    """The outline of a pointed arch, against the clock from its lower right corner."""
    r = (w * w + rise * rise) / (2 * w)
    a = math.asin(min(1, rise / r))
    right = [(cx + w - r + r * math.cos(a * i / n), spring + r * math.sin(a * i / n)) for i in range(n + 1)]
    return [(cx + w, z0), *right, *[(2 * cx - x, z) for x, z in right[::-1][1:]], (cx - w, z0)]


def keyhole(outer, hole):
    """One outline with an opening in it: a way leads from the nearest corner of `outer` to `hole` and back."""
    i, j = min(((a, b) for a in range(len(outer)) for b in range(len(hole))), key=lambda t: math.dist(outer[t[0]], hole[t[1]]))
    around = [*hole[j:], *hole[: j + 1]]
    turns = lambda p: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, [*p[1:], p[0]]))
    if turns(outer) * turns(hole) > 0:
        around = around[::-1]
    return [*outer[: i + 1], *around, *outer[i:]]


def apse(hw, z0, spring, rise, deep, look, y=0.0, n=12, rings=9, name="niche"):
    """The inside of a niche with a round back, seen from the front, whose mouth is an arch."""
    bm, rows, mouth = bmesh.new(), [], pointed(0, z0, hw, spring, rise, n)
    for j in range(rings):
        t = math.pi / 2 * j / (rings - 1)
        s = max(0.02, math.cos(t))
        rows.append([bm.verts.new((x * s, y + deep * math.sin(t), spring + (z - spring) * s if z > spring else z)) for x, z in mouth])
    for a, b in zip(rows, rows[1:]):
        for i in range(len(mouth) - 1):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    return dress(link(name, bm, soft=True), look)


STROKES = {
    "H": [[(0, 0), (0, 1)], [(0.6, 0), (0.6, 1)], [(0, 0.5), (0.6, 0.5)]], "E": [[(0.55, 1), (0, 1), (0, 0), (0.55, 0)], [(0, 0.52), (0.45, 0.52)]], "D": [[(0, 0), (0, 1)], [(0, 1), (0.42, 0.9), (0.6, 0.5), (0.42, 0.1), (0, 0)]],
    "W": [[(0, 1), (0.18, 0)], [(0.18, 0), (0.35, 0.8)], [(0.35, 0.8), (0.52, 0)], [(0.52, 0), (0.7, 1)]], "L": [[(0, 1), (0, 0), (0.5, 0)]], "S": [[(0.55, 0.88), (0.3, 1), (0.03, 0.8), (0.3, 0.52), (0.57, 0.25), (0.3, 0), (0, 0.12)]], "C": [[(0.6, 0.85), (0.3, 1), (0, 0.5), (0.3, 0), (0.6, 0.15)]],
    "G": [[(0.6, 0.85), (0.3, 1), (0, 0.5), (0.3, 0), (0.6, 0.15), (0.6, 0.45), (0.35, 0.45)]], "T": [[(0.3, 0), (0.3, 1)], [(0, 1), (0.6, 1)]], "B": [[(0, 0), (0, 1)], [(0, 1), (0.45, 0.95), (0.45, 0.58), (0, 0.52)], [(0, 0.52), (0.58, 0.45), (0.55, 0.05), (0, 0)]],
    "M": [[(0, 0), (0, 1)], [(0, 1), (0.33, 0.35)], [(0.33, 0.35), (0.66, 1)], [(0.66, 1), (0.66, 0)]], "V": [[(0, 1), (0.3, 0)], [(0.3, 0), (0.6, 1)]], "X": [[(0, 0), (0.6, 1)], [(0, 1), (0.6, 0)]], "A": [[(0, 0), (0.3, 1)], [(0.3, 1), (0.6, 0)], [(0.12, 0.38), (0.48, 0.38)]], "O": [[(0.3, 1), (0, 0.5), (0.3, 0), (0.6, 0.5), (0.3, 1)]], "U": [[(0, 1), (0, 0.3), (0.3, 0), (0.6, 0.3), (0.6, 1)]], "Z": [[(0, 1), (0.6, 1)], [(0.6, 1), (0, 0)], [(0, 0), (0.6, 0)]], "K": [[(0, 0), (0, 1)], [(0.55, 1), (0, 0.45)], [(0.18, 0.6), (0.6, 0)]], "F": [[(0, 0), (0, 1)], [(0, 1), (0.55, 1)], [(0, 0.52), (0.45, 0.52)]], "P": [[(0, 0), (0, 1)], [(0, 1), (0.5, 0.95), (0.5, 0.5), (0, 0.45)]],
    "0": [[(0.3, 1), (0, 0.5), (0.3, 0), (0.6, 0.5), (0.3, 1)]], "1": [[(0.3, 0), (0.3, 1)], [(0.3, 1), (0.12, 0.8)]], "7": [[(0, 1), (0.6, 1)], [(0.6, 1), (0.2, 0)]], "3": [[(0.02, 0.9), (0.3, 1), (0.52, 0.76), (0.25, 0.53), (0.58, 0.26), (0.3, 0), (0, 0.1)]], "8": [[(0.3, 0.53), (0.05, 0.77), (0.3, 1), (0.55, 0.77), (0.3, 0.53), (0, 0.25), (0.3, 0), (0.6, 0.25), (0.3, 0.53)]], "6": [[(0.52, 0.95), (0.1, 0.55), (0.05, 0.2), (0.3, 0), (0.58, 0.25), (0.3, 0.5), (0.07, 0.3)]], "9": [[(0.08, 0.05), (0.5, 0.45), (0.55, 0.8), (0.3, 1), (0.02, 0.75), (0.3, 0.5), (0.53, 0.7)]], "4": [[(0.45, 0), (0.45, 1)], [(0.45, 1), (0, 0.3)], [(0, 0.3), (0.62, 0.3)]],
    "I": [[(0.3, 0), (0.3, 1)]], "N": [[(0, 0), (0, 1)], [(0, 1), (0.62, 0)], [(0.62, 0), (0.62, 1)]],
    "R": [[(0, 0), (0, 1)], [(0, 1), (0.4, 0.96), (0.56, 0.76), (0.4, 0.55), (0, 0.52)], [(0.25, 0.52), (0.6, 0)]], "J": [[(0.45, 1), (0.45, 0.2), (0.2, 0), (0, 0.15)]],
}


def letters(word, x, y, z, high, look, thick=0.0016):
    """A short word from strokes, centered on `x`, with its foot at `z`."""
    parts, wide = [], high * 0.86
    for i, c in enumerate(word):
        for line in STROKES.get(c, []):
            u = x + (i - len(word) / 2) * wide + 0.1 * high
            parts.append(dress(rod("letter", [(u + a * high, y, z + b * high) for a, b in line], thick, 6, 5 if len(line) > 3 else 1), look))
    return parts


def lines(rows, wide, y, top, step, look, high=0.018):
    """Rows of writing that nobody can read: names of private people stay out of the map."""
    parts, rng = [], np.random.default_rng(3)
    for i in range(rows):
        x, end = -wide / 2 * (0.75 + 0.25 * rng.random()), wide / 2 * (0.75 + 0.25 * rng.random())
        while x < end - 0.02:
            w = min(end - x, high * (1.2 + 3 * rng.random()))
            parts.append(dress(block("line", x, x + w, y, y + 0.002, top - i * step - high, top - i * step, 0.0005), look))
            x += w + high * 0.8
    return parts


# ---- The stage ----

def empty():
    """An empty scene of our own, so that nothing of the last model stays."""
    for data in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.curves, bpy.data.lights, bpy.data.cameras):
        for d in list(data):
            if d.users == 0 or data is bpy.data.objects:
                data.remove(d)
    for data in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for d in list(data):
            data.remove(d)


def stage(sun=(-35, 28), power=4.2, sky="#b9cfe8", ground="#6d6656", back="#eef0ef", light=0.95):
    """A low winter sun from the compass direction `sun[0]` off the front, `sun[1]` degrees high, light from a sky and off the ground, and a plain background."""
    s = bpy.context.scene
    lamp = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    s.collection.objects.link(lamp)
    lamp.data.energy, lamp.data.angle, lamp.data.color = power, 0.02, (1.0, 0.92, 0.80)
    lamp.rotation_euler = (math.radians(90 - sun[1]), 0, math.radians(sun[0]))
    w = s.world or bpy.data.worlds.new("sky")
    s.world = w
    w.use_nodes = True
    t = w.node_tree
    t.nodes.clear()
    new = lambda kind: t.nodes.new("ShaderNode" + kind)
    at, parts, ramp, seen, show, there = new("TexCoord"), new("SeparateXYZ"), new("ValToRGB"), new("LightPath"), new("MixShader"), new("OutputWorld")
    around, behind = new("Background"), new("Background")
    around.inputs[1].default_value, behind.inputs[0].default_value = light, linear(back)
    for e, place, color in zip(ramp.color_ramp.elements, (0.42, 0.58), (ground, sky)):
        e.position, e.color = place, linear(color)
    half = new("MapRange")
    half.inputs[1].default_value = -1
    for a, b in ((at.outputs[0], parts.inputs[0]), (parts.outputs[2], half.inputs[0]), (half.outputs[0], ramp.inputs[0]), (ramp.outputs[0], around.inputs[0]), (seen.outputs[0], show.inputs[0]), (around.outputs[0], show.inputs[1]), (behind.outputs[0], show.inputs[2]), (show.outputs[0], there.inputs[0])):
        t.links.new(a, b)


def picture(file, eye, to, wide=1000, high=1250, lens=60, samples=48):
    """Renders a picture into `file`."""
    s = bpy.context.scene
    cam = s.camera or bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    if cam.name not in s.collection.objects:
        s.collection.objects.link(cam)
    s.camera, cam.data.lens, cam.data.clip_start = cam, lens, 0.02
    cam.location = eye
    cam.rotation_euler = (Vector(to) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
    s.render.engine = "CYCLES"
    s.cycles.device, s.cycles.samples, s.cycles.use_denoising = "GPU", samples, True
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = wide, high, 100
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.render.image_settings.file_format = "JPEG"
    s.render.image_settings.quality = 90
    s.render.filepath = file
    bpy.ops.render.render(write_still=True)
