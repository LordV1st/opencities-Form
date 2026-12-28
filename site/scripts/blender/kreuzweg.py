"""The fourteen stations of the Way of the Cross around Stromberg (no. 131), built after photos by Ath (CC0) and others on Wikimedia Commons.

The heights of five chapels come from the state's laser scan. All other sizes are read from the photos, with people of about a meter in every group.
"""
import math

import bmesh
import numpy as np
from mathutils import Matrix

import denkmal_figur as figur
import denkmal_kit as kit
from bauen import monument
from bildstoecke import apse
from denkmal_gewand import dead
from denkmal_gruppe import Group, drape, fallen, tree
from kapellen import D, bricks, buttress, chapel, gate, grille, iron_cross, ring, slates, stone_cross, tiles
from kleine_schaetze import at, flowers, lantern, letters
from wegekreuze import pointed


def cream():
    return kit.stone("cream figures", ["#d9ceb6", "#e4dbc7", "#c9bc9f"], grain=0.0004, soot=0.7, stain="#8b7c60")


def silver():
    return kit.metal("silver iron", "#8d9698", "#a0a9ab", "#b5bdbe", 0.45, 0.5)


def dark_iron():
    return kit.metal("dark iron", "#3d4041", "#4b4f50", "#606465", 0.55, 0.5)


def jesus(g, x, y, turn=0.0, nod=10, tilt=0.0, look=0.0, belt=True, **more):
    """Jesus in a long robe. His head with the crown of thorns comes first, because his arms often cross it."""
    p = g.one(x, y, turn, **more).robe(wide=0.135, belt=belt)
    return p.cloth().head(hair="long", beard=True, crown=True, nod=nod, tilt=tilt, turn=look)


# ---- The people of each station ----

def people1():
    """Pilate, who sits at the left, washes his hands, and a soldier holds Jesus."""
    g = Group(0.74, 1.46, back=0.36, rocky=0.006)
    c = g.lump()
    # The step under the seat, and the curtain behind.
    c.add(kit.slab((-0.55, 0.02, 0.10), (0.24, 0.30, 0.055), None, 0.006)).add(kit.slab((-0.72, 0.16, 0.52), (0.05, 0.16, 0.45), None, 0.02))
    for i in range(9):
        x = -0.30 + 0.031 * i
        c.run([(x + 0.02, 0.17, 1.27 - 0.010 * (i % 3)), (x, 0.17 - 0.022 * (i % 2), 0.95), (x - 0.02, 0.17 - 0.026 * (i % 2), 0.5), (x - 0.03, 0.16 - 0.020 * (i % 2), 0.06)], [0.016, 0.021, 0.024, 0.027], 0.008)
    p = g.one(-0.67, 0.02, 58, 1.04, 0.15)
    p.sit(seat=0.34, ahead=0.24, folds=2)
    p.cloth().cloak(1).head(hair="short", beard=True, nod=6, turn=-6).arm(-1, there=(-0.49, -0.16, 0.70), wide=True).arm(1, there=(-0.51, -0.10, 0.72), wide=True)
    w = g.one(-0.42, 0.13, -46, 1.06).robe(belt=True)
    w.cloak(low=0.06).head(hair="long", nod=2, turn=-14).arm(-1, there=(-0.57, -0.02, 0.78), wide=True).arm(1, (0.05, -0.12, 0.62), wide=True)
    b = g.one(-0.235, -0.15, -52, 0.76, 0.10).tunic(hem=0.42, stride=0.06, boots=True)
    b.head(hair="long", nod=4, turn=-10).arm(-1, there=(-0.42, -0.22, 0.55)).arm(1, there=(-0.40, -0.19, 0.66))
    bowl = g.lump()
    bowl.add(kit.egg((-0.475, -0.20, 0.560), (0.085, 0.085, 0.030)), 0.004).cut(kit.egg((-0.475, -0.20, 0.585), (0.072, 0.072, 0.024)), 0.003)
    bowl.run([(-0.44, -0.18, 0.605), (-0.435, -0.18, 0.645), (-0.43, -0.18, 0.69), (-0.43, -0.18, 0.71)], [0.026, 0.032, 0.022, 0.030], 0.006).run([(-0.40, -0.18, 0.70), (-0.375, -0.18, 0.67), (-0.395, -0.18, 0.63)], [0.006] * 3, 0.003)
    j = jesus(g, 0.02, -0.10, -10, nod=10, high=1.12, look=-10, belt=False)
    j.cloak(-1, low=0.02, wide=0.13).arm(-1, (0.012, -0.130, 0.575), wide=True).arm(1, (-0.020, -0.138, 0.590), wide=True)
    s = g.one(0.34, -0.04, -32, 0.99).tunic(hem=0.40, stride=0.07, boots=True)
    s.cloak(low=0.20).head(hair="long", beard=True, nod=8, turn=-26)
    for i in range(3):
        s.run([(math.sin(a) * 0.112, 0.004 - math.cos(a) * 0.082, 0.72 - 0.035 * i) for a in np.linspace(-1.4, 1.4, 9)], [0.004] * 9, 0.004)
    s.arm(-1, there=(0.16, -0.02, 0.72)).arm(1, there=(0.20, -0.19, 0.64), elbow=(0.125, -0.085, 0.605), sleeve=0.034)
    t = g.one(0.35, 0.22, -46, 1.08, 0.24).robe(belt=True)
    t.head(hair="short", beard=True, cap=True, nod=2, turn=-12).arm(-1, there=(0.11, 0.10, 1.28), elbow=(-0.20, -0.04, 0.80)).arm(1, (0.05, -0.12, 0.62))
    k = g.one(0.55, 0.13, -24, 0.95).tunic(hem=0.26, stride=0.05)
    k.cloak(1, low=0.18).head(hair="short", beard=True, nod=18, turn=-10).arm(-1, (-0.05, -0.12, 0.60)).arm(1, (0.07, -0.12, 0.58))
    return g


def people2():
    """Jesus takes up the cross between a soldier and a workman."""
    g = Group(0.60, 1.42, rocky=0.008)
    tree(g.lump(), (0.33, -0.14, 0.62), (0.10, 0.04, 1.36), (-0.06, 0.02, 1.32), (0.16, 0.05, 1.12), 0.095, 0.06)
    s = g.one(-0.36, 0.04, 14, 1.03).tunic(boots=True, hem=0.33)
    s.cloak(low=0.16, wide=0.13).head(helmet=True, beard=True, turn=30).arm(1, there=(-0.13, 0.02, 0.88), bare=True).arm(-1, (-0.115, -0.05, 0.47), bare=True)
    jesus(g, -0.02, -0.06, 6, nod=-6, high=1.12, look=8).cloak(low=0.03).arm(-1, (0.055, -0.135, 0.705), wide=True).arm(1, (0.070, -0.138, 0.715), wide=True)
    w = g.one(0.36, -0.04, -46, 0.98, bow=6).tunic(hem=0.36, stride=0.09, boots=True)
    w.head(hair="short", beard=True, turn=-10, nod=-14).arm(-1, there=(0.25, -0.17, 0.70)).arm(1, there=(0.23, -0.10, 1.00))
    return g


def people3():
    """Jesus falls the first time."""
    g = Group(0.72, 1.40)
    tree(g.lump(), (0.64, 0.06, 0.30), (-0.30, 0.02, 0.80), (-0.40, -0.06, 0.05), (0.04, 0.07, 1.32), 0.105, 0.065)
    g.one(-0.56, 0.02, 30, 1.06).robe(belt=True).cloak(-1, low=0.05).head(hair="short", beard=True, cap=True, nod=6).arm(1, there=(-0.42, -0.16, 0.56), wide=True).arm(-1, there=(-0.47, -0.12, 0.74))
    m = g.one(-0.10, -0.16, -28, 1.04, bow=14).kneel(trail=0.22, back=0.34, wide=0.13)
    m.girdle(0.60).head(hair="long", beard=True, crown=True, nod=-4, turn=14).arm(-1, there=(-0.34, -0.16, 0.42), wide=True).arm(1, there=(-0.33, -0.18, 0.34), wide=True)
    b = g.one(0.16, 0.22, -16, 1.12, bow=22).robe(belt=True)
    b.head(hair="short", beard=True, nod=4, turn=-14).arm(-1, there=(-0.03, 0.02, 1.12), bare=True).arm(1, there=(-0.04, 0.01, 0.98), bare=True)
    r = g.one(0.42, -0.02, -46, 1.10, bow=12, side=-6).tunic(hem=0.24, stride=0.12, wide=0.088)
    r.head(hair="short", nod=4).arm(-1, there=(0.17, -0.10, 0.63), bare=True).arm(1, there=(0.42, 0.02, 1.17), elbow=(0.17, 0.02, 0.92), bare=True)
    g.lump().run([(0.40, 0.02, 1.19), (0.47, 0.05, 1.22), (0.52, 0.06, 1.12), (0.44, 0.08, 1.05)], [0.012, 0.010, 0.010, 0.008], 0.004)
    return g


def people4():
    """Jesus meets his mother."""
    g = Group(0.70, 1.42)
    tree(g.lump(), (0.70, 0.16, 0.42), (-0.02, 0.08, 1.24), (-0.10, 0.02, 0.64), (0.52, 0.12, 1.38), 0.095, 0.06)
    g.one(-0.36, 0.13, 26, 1.03).robe().cloak(low=0.03).head(hair="long", nod=4).arm(1, there=(-0.18, -0.08, 0.62)).arm(-1, there=(-0.42, -0.12, 0.60), wide=True)
    m = g.one(-0.29, -0.13, 52, 0.96, bow=9, reach=0.7).robe(trail=0.10, wide=0.15)
    m.cloak(1, low=0.02, wide=0.15).head(veil=True, nod=-6).arm(1, there=(-0.05, -0.17, 0.60), wide=True).arm(-1, there=(-0.03, -0.24, 0.55), wide=True)
    j = jesus(g, 0.16, -0.02, -48, nod=6, high=1.06, bow=12)
    j.cloak(-1, low=0.03).arm(-1, there=(-0.05, -0.17, 0.64), wide=True).arm(1, there=(0.02, -0.02, 0.86), wide=True)
    r = g.one(0.48, -0.04, -34, 1.02).robe(belt=True, wide=0.145)
    r.cloak(low=0.05).head(hair="short", beard=True, turban=True, nod=6).arm(-1, there=(0.29, -0.20, 0.60), wide=True).arm(1, there=(0.40, -0.25, 0.58), wide=True)
    g.lump().add(kit.slab((0.37, -0.25, 0.52), (0.035, 0.006, 0.075), kit.turned(0, 8, 0), 0.004))
    return g


def people5():
    """Simon of Cyrene helps to carry the cross."""
    g = Group(0.66, 1.42)
    tree(g.lump(), (-0.66, -0.08, 0.66), (0.44, 0.06, 1.05), (0.06, 0.05, 1.26), (0.24, -0.02, 0.62), 0.105, 0.065)
    l = g.one(-0.38, -0.06, 58, 1.0, bow=6).robe(belt=True, wide=0.15)
    l.cloak(low=0.10).head(hair="short", beard=True, turban=True, nod=4).arm(1, there=(-0.20, -0.08, 0.80), wide=True).arm(-1, there=(-0.24, -0.16, 0.76), wide=True)
    b = g.one(-0.10, 0.20, 8, 1.14).robe(belt=True)
    b.cloak(1, low=0.10).head(beard=True, hair="short", turban=True).arm(1, there=(0.10, 0.02, 1.02)).arm(-1, there=(-0.18, 0.04, 0.86))
    j = jesus(g, 0.16, -0.12, -16, nod=0, high=1.06, bow=18, side=-6, look=6)
    j.cloak(low=0.03).arm(1, there=(0.24, -0.20, 0.80), elbow=(0.135, -0.09, 0.62), wide=True).arm(-1, there=(0.17, -0.25, 0.70), wide=True)
    w = g.one(0.46, 0.06, -22, 1.0).tunic(hem=0.34, stride=0.08)
    w.head(hair="short", nod=8, turn=-6).arm(1, (0.105, -0.055, 0.46), bare=True).arm(-1, there=(0.32, -0.02, 0.82), bare=True)
    return g


def people6():
    """Veronica holds out her cloth."""
    g = Group(0.72, 1.50)
    tree(g.lump(), (0.68, 0.10, 0.44), (-0.32, 0.06, 1.38), (-0.48, 0.0, 0.76), (0.30, 0.10, 1.44), 0.105, 0.065)
    j = jesus(g, 0.06, -0.04, -36, nod=14, high=1.12, bow=5)
    j.cloak(-1, low=0.02).arm(-1, there=(-0.17, -0.20, 0.60), wide=True).arm(1, there=(-0.13, -0.24, 0.56), wide=True)
    v = g.one(-0.44, -0.14, 62, 1.05, bow=6, reach=0.75).kneel(trail=0.20, wide=0.15)
    v.cloak(low=0.02, wide=0.15).head(veil=True, nod=-20).arm(1, there=(-0.22, -0.13, 0.55), wide=True).arm(-1, there=(-0.19, -0.24, 0.50), wide=True)
    c = g.lump()
    for i in range(6):
        x = -0.235 + 0.018 * i
        c.run([(x, -0.15 - 0.018 * i, 0.58 - 0.01 * i), (x + 0.012, -0.17 - 0.014 * i, 0.44), (x + 0.004 + 0.01 * (i % 2), -0.16 - 0.014 * i, 0.30 + 0.02 * i)], [0.016, 0.021, 0.014], 0.010)
    h = g.one(0.34, 0.18, -30, 1.06, bow=20).tunic(hem=0.24, boots=True)
    h.cloak(low=0.20).head(hair="short", beard=True, cap=True, nod=2).arm(1, there=(0.47, -0.04, 0.60)).arm(-1, there=(0.20, 0.03, 0.80))
    r = g.one(0.56, -0.10, -36, 1.03).tunic(hem=0.36, stride=0.10)
    r.head(hair="short", beard=True, nod=4, turn=6).arm(-1, there=(0.45, -0.25, 0.73), elbow=(-0.11, -0.02, 0.60), bare=True).arm(1, there=(0.52, 0.10, 0.70), bare=True)
    return g


def people7():
    """Jesus falls the second time."""
    g = Group(0.70, 1.42)
    c = g.lump()
    c.run([(-0.30, 0.20, 0.03), (-0.20, 0.20, 0.16)], [0.24, 0.16], 0.06).run([(0.30, 0.18, 0.03), (0.40, 0.18, 0.10)], [0.18, 0.12], 0.06)
    c.press((-0.6, -0.1, 0.05), (0.6, 0.36, 0.5), lambda x, y, z: 0.03 * kit.cloud(x, y, z, 0.12, 4))
    tree(g.lump(), (0.36, -0.22, 0.02), (0.05, 0.10, 1.32), (-0.36, -0.10, 0.44), (0.56, 0.02, 0.80), 0.110, 0.065)
    s = g.one(-0.44, -0.02, 48, 1.06, bow=26).tunic(boots=True, hem=0.33, stride=0.10)
    s.cloak(low=0.36, wide=0.14).head(helmet=True, beard=True, nod=-14).arm(1, there=(-0.06, -0.20, 0.62), bare=True).arm(-1, there=(-0.40, -0.26, 0.46), bare=True)
    b = g.one(-0.18, 0.20, 6, 1.06, 0.24).robe(wide=0.15)
    b.cloak(1, low=0.08).head(veil=True, beard=True, nod=14).arm(1, (0.012, -0.128, 0.745), wide=True).arm(-1, (-0.012, -0.128, 0.740), wide=True)
    w = g.one(0.44, 0.10, -34, 1.02, 0.10, bow=16).robe(belt=True)
    w.head(hair="short", beard=True, turban=True, nod=8).arm(-1, there=(0.23, -0.03, 0.86)).arm(1, there=(0.42, -0.10, 0.76))
    j = g.one(0.04, -0.17, 10, 1.05, bow=20, side=14, reach=0.8).kneel(trail=0.24, back=0.30, wide=0.13)
    j.cloth().girdle(0.60).head(hair="long", beard=True, crown=True, nod=-10, tilt=12, turn=-6).arm(1, there=(0.33, -0.27, 0.26), wide=True).arm(-1, there=(-0.14, -0.33, 0.10), wide=True)
    return g


def people8():
    """Jesus comforts the women of Jerusalem."""
    g = Group(0.72, 1.44)
    tree(g.lump(), (0.62, -0.04, 0.44), (-0.24, 0.08, 1.24), (-0.14, 0.04, 0.70), (0.34, 0.10, 1.36), 0.100, 0.062)
    j = jesus(g, 0.12, -0.02, -50, nod=8, high=1.08, bow=16)
    j.cloak(-1, low=0.03, wide=0.15).arm(-1, there=(-0.20, -0.15, 0.88), wide=True).arm(1, there=(-0.12, -0.20, 0.74), wide=True)
    g.one(-0.42, 0.10, 22, 1.0).robe(wide=0.145).cloak(1, low=0.04).head(veil=True, nod=2).arm(1, there=(-0.32, -0.08, 0.62), wide=True).arm(-1, there=(-0.48, -0.10, 0.60), wide=True)
    g.lump().run([(-0.64, 0.06, 0.05), (-0.62, 0.08, 0.36)], [0.13, 0.09], 0.05).press((-0.75, -0.2, 0.03), (-0.45, 0.3, 0.5), lambda x, y, z: 0.03 * kit.cloud(x, y, z, 0.10, 4))
    g.one(-0.60, 0.05, 20, 0.52, 0.42, reach=0.4).tunic(hem=0.28).head(hair="short", scale=1.35).arm(1, there=(-0.48, 0.0, 0.76)).arm(-1, (-0.115, -0.04, 0.52))
    k = g.one(-0.27, -0.17, 40, 1.04, bow=8).kneel(trail=0.18, wide=0.14)
    k.cloak(low=0.02, wide=0.13).head(hair="long", nod=16).arm(1, (0.018, -0.125, 0.800), wide=True).arm(-1, (-0.012, -0.128, 0.790), wide=True)
    s = g.one(0.52, -0.02, -40, 1.05, bow=-4).tunic(boots=True, hem=0.33, stride=0.08)
    s.cloak(low=0.10, wide=0.15).head(helmet=True, beard=True, nod=-2).arm(-1, there=(0.27, -0.10, 0.92), bare=True).arm(1, there=(0.52, -0.22, 0.52), bare=True)
    return g


def people9():
    """Jesus falls the third time."""
    g = Group(0.72, 1.32)
    tree(g.lump(), (-0.30, -0.20, 0.10), (0.18, 0.04, 1.06), (-0.40, 0.0, 0.76), (0.40, -0.06, 0.42), 0.105, 0.062)
    s = g.one(-0.52, 0.02, 34, 1.08).tunic(hem=0.24, boots=False)
    s.cloak(low=0.12).head(helmet=True, turn=-4).arm(1, there=(-0.27, -0.10, 0.60), bare=True).arm(-1, there=(-0.60, -0.08, 0.76), bare=True)
    g.lump().add(kit.limb((-0.61, -0.09, 0.05), (-0.59, -0.05, 1.22), 0.010, 0.010)).add(kit.limb((-0.59, -0.05, 1.20), (-0.588, -0.05, 1.29), 0.022, 0.003))
    b = g.one(-0.15, 0.18, 16, 1.12, bow=14).tunic(hem=0.28)
    b.cloak(1, low=0.20).head(helmet=True, beard=True, nod=6).arm(1, there=(0.06, -0.06, 0.78), bare=True).arm(-1, there=(-0.14, -0.06, 0.66), bare=True)
    m = g.one(0.30, 0.10, -46, 1.04, bow=46).robe(belt=True, wide=0.14)
    m.head(hair="short", beard=True, nod=-30).arm(-1, there=(0.10, -0.14, 0.46)).arm(1, there=(0.20, -0.22, 0.44))
    g.one(0.54, 0.10, -30, 1.08).robe(wide=0.145).cloak(-1, low=0.04).head(veil=True, beard=True, nod=10).arm(-1, (0.010, -0.122, 0.800), wide=True).arm(1, (0.030, -0.128, 0.660), wide=True)
    j = fallen(g.lump(), (0.28, -0.16, 0.40), (-0.04, -0.17, 0.42), (-0.21, -0.19, 0.36), ((0.22, -0.24, 0.10), (0.30, -0.10, 0.10)), ((0.56, -0.22, 0.08), (0.60, -0.10, 0.08)), ((-0.16, -0.30, 0.07), (-0.27, -0.10, 0.20)), 1.05)
    j.head(hair="long", beard=True, crown=True, nod=34, turn=22, scale=1.12, at=(0, -0.012, 0.925))
    return g


def people10():
    """Jesus is stripped of his garments."""
    g = Group(0.70, 1.42)
    tree(g.lump(), (-0.62, 0.20, 0.10), (0.64, 0.22, 0.26), (0.26, 0.18, 0.05), (0.20, 0.24, 0.56), 0.105, 0.062)
    m = g.one(0.0, -0.04, 0, 1.10)
    m.draped = True
    for s in (-1, 1):
        m.run([(s * 0.042, 0.005, 0.50), (s * 0.044, 0, 0.60), (s * 0.050, 0, 0.72), (s * 0.058, 0.004, 0.782)], [0.062, 0.052, 0.062, 0.040], 0.018)
        m.run([(s * 0.044, 0.0, 0.50), (s * 0.052, -0.016 - s * 0.012, 0.28), (s * 0.054, 0.010, 0.05)], [0.058, 0.036, 0.021], 0.015).run([(s * 0.054, 0.010, 0.026), (s * 0.066, -0.085, 0.014)], [0.023, 0.014], 0.008)
        m.egg((s * 0.045, -0.052, 0.735), (0.042, 0.018, 0.030), 0.016)
    m.run([(-0.090, 0.008, 0.790), (0, 0.004, 0.812), (0.090, 0.008, 0.790)], [0.030, 0.034, 0.030], 0.02)
    for i in range(7):
        m.run([(-0.098, -0.014, 0.560 - 0.024 * i), (0.01, -0.082, 0.545 - 0.030 * i), (0.100, -0.010, 0.570 - 0.022 * i)], [0.010, 0.014, 0.010], 0.009)
    m.run([(0.095, -0.040, 0.545), (0.122, -0.050, 0.44), (0.116, -0.040, 0.34)], [0.022, 0.022, 0.010], 0.010)
    m.head(hair="long", beard=True, crown=True, nod=14, tilt=8, turn=6).arm(-1, (-0.030, -0.130, 0.600), bare=True).arm(1, (0.030, -0.135, 0.610), bare=True)
    l = g.one(-0.38, -0.04, 54, 1.03, bow=10).tunic(hem=0.33, stride=0.10)
    l.head(hair="short", beard=True, nod=2).arm(1, there=(-0.14, -0.06, 0.84), bare=True).arm(-1, there=(-0.15, -0.16, 0.66), bare=True)
    r = g.one(0.40, -0.02, -50, 1.06, bow=6).tunic(boots=True, stride=0.08)
    r.cloak(low=0.18).head(helmet=True, beard=True, nod=4).arm(-1, there=(0.15, -0.06, 0.82), bare=True).arm(1, there=(0.17, -0.18, 0.66), bare=True)
    # The robe that they pull from him, on both sides.
    c = g.lump()
    for s in (-1, 1):
        for i in range(5):
            x = s * (0.125 + 0.018 * i)
            c.run([(x * 0.9, -0.05 - 0.012 * i, 0.86 - 0.035 * i), (x * 1.05, -0.10 - 0.010 * i, 0.62), (x * 0.95 + 0.01 * (i % 2), -0.09 - 0.012 * i, 0.30 + 0.03 * i)], [0.016, 0.022, 0.013], 0.010)
    g.one(-0.60, 0.20, 26, 1.04).robe().cloak(1).head(veil=True, nod=12).arm(1, (0.012, -0.122, 0.760)).arm(-1, (-0.012, -0.122, 0.755))
    g.one(0.60, 0.20, -24, 1.05).robe(belt=True).head(hair="short", beard=True, turban=True, nod=8).arm(-1, (-0.02, -0.122, 0.660)).arm(1, (0.03, -0.122, 0.640))
    return g


def people11():
    """Jesus is nailed to the cross."""
    g = Group(0.64, 1.18)
    c = g.lump()
    tree(c, (-0.60, -0.20, 0.10), (0.60, -0.20, 0.10), (0.34, -0.32, 0.12), (0.34, 0.06, 0.12), 0.110, 0.07)
    dead(g.lump(), (0.44, -0.21, 0.23), (-0.05, -0.21, 0.19), (-0.54, -0.21, 0.18), 1.05, (0.36, -0.31, 0.17))
    l = g.one(-0.44, 0.04, 14, 1.0, bow=10).kneel(one=1)
    l.cloth().head(hair="short", beard=True, nod=18, turn=-10).arm(-1, there=(-0.50, 0.02, 0.92), elbow=(-0.175, 0.0, 0.86), bare=True).arm(1, there=(-0.30, -0.18, 0.26), bare=True)
    g.lump().add(kit.limb((-0.525, 0.0, 0.93), (-0.40, 0.0, 0.975), 0.010, 0.010), 0.002).add(kit.slab((-0.395, 0.0, 0.978), (0.026, 0.026, 0.044), kit.turned(0, 72, 0), 0.004), 0.002)
    m = g.one(-0.10, 0.16, -4, 1.08).tunic(hem=0.26, wide=0.088)
    m.girdle(0.62).head(hair="short", nod=12).arm(-1, (-0.135, -0.040, 0.500), bare=True).arm(1, (0.150, -0.050, 0.500), bare=True)
    rock = g.lump()
    rock.run([(0.20, 0.16, 0.05), (0.18, 0.16, 0.34)], [0.17, 0.12], 0.05).press((-0.1, -0.1, 0.03), (0.5, 0.36, 0.6), lambda x, y, z: 0.03 * kit.cloud(x, y, z, 0.10, 4))
    r = g.one(0.44, 0.06, -62, 1.05, bow=58, reach=0.8).robe(belt=True, wide=0.15)
    r.cloak(low=0.10).head(hair="short", beard=True, cap=True, nod=-26, turn=14).arm(-1, there=(0.10, -0.02, 0.42), wide=True).arm(1, there=(0.24, -0.14, 0.28), wide=True)
    return g


def people12():
    """Jesus dies on the cross, with Mary, Mary Magdalene and John."""
    g = Group(0.72, 1.12, 0.32, -0.34)
    g.one(-0.48, -0.02, 28, 1.02).robe(wide=0.15).cloak(1, low=0.02, wide=0.14).head(veil=True, nod=-8).arm(1, (0.012, -0.124, 0.735), wide=True).arm(-1, (-0.012, -0.126, 0.730), wide=True)
    m = g.one(0.04, -0.14, 8, 1.05, bow=4, reach=0.8).kneel(trail=0.20, wide=0.15)
    m.cloak(low=0.02, wide=0.15).head(hair="long", nod=-24, turn=10).arm(1, (0.030, -0.120, 0.735), wide=True).arm(-1, (0.005, -0.124, 0.730), wide=True)
    j = g.one(0.50, -0.02, -32, 1.04).robe(wide=0.14)
    j.cloak(-1, low=0.03).head(hair="long", nod=-18).arm(-1, there=(0.27, -0.10, 0.98), wide=True).arm(1, (0.040, -0.120, 0.660), wide=True)
    return g


def people13():
    """Jesus is taken from the cross and lies before his mother."""
    g = Group(0.74, 1.30, plate=0.09, rocky=0.0)
    c = g.lump()
    c.run([(0.22, 0.02, 0.05), (0.40, 0.04, 0.24)], [0.18, 0.15], 0.06).run([(-0.62, -0.16, 0.10), (0.0, -0.16, 0.12), (0.42, -0.14, 0.24)], [0.07, 0.11, 0.13], 0.04)
    # The cloth that he lies on.
    drape(c, (0, 0, 0), np.eye(3), 1.0, 0.016, 0.055, (1, 0, -0.35), 4, top=2)
    dead(g.lump(), (0.44, -0.18, 0.46), (0.02, -0.18, 0.25), (-0.56, -0.18, 0.18), 1.08, (0.10, -0.24, 0.36))
    k = g.one(-0.24, 0.02, 44, 1.02, bow=8).kneel(trail=0.16, wide=0.14)
    k.cloak(low=0.02, wide=0.13).head(veil=True, nod=20).arm(1, (0.016, -0.124, 0.830), wide=True).arm(-1, (-0.010, -0.126, 0.820), wide=True)
    j = g.one(0.02, 0.16, 8, 1.12, 0.09).robe(wide=0.14)
    j.cloak(1, low=0.03).head(hair="long", nod=14, turn=-20).arm(-1, (0.040, -0.122, 0.725), wide=True).arm(1, there=(0.24, 0.04, 0.80), wide=True)
    m = g.one(0.42, 0.10, -14, 1.06, 0.18).kneel(trail=0.10, wide=0.14)
    m.cloak(low=0.06, wide=0.16).head(veil=True, nod=6, tilt=-10).arm(-1, there=(0.26, -0.12, 0.52), wide=True).arm(1, there=(0.48, -0.14, 0.46), wide=True)
    crown = g.lump()
    for i in range(3):
        crown.run([(0.63 + 0.052 * math.cos(a), -0.24 + 0.052 * math.sin(a), 0.105 + 0.010 * math.sin(5 * a + 2 * i)) for a in np.linspace(0, 2 * math.pi, 15)], [0.008] * 15, 0.002, 2)
    return g


def people14():
    """Jesus is laid in the tomb."""
    g = Group(0.66, 1.16, plate=0.05, rocky=0.0)
    c = g.lump()
    c.add(kit.slab((0.04, -0.04, 0.16), (0.44, 0.17, 0.14), None, 0.02), 0.01)
    c.run([(-0.40, -0.12, 0.32), (0.0, -0.21, 0.27), (0.42, -0.14, 0.32)], [0.045, 0.040, 0.040], 0.03).run([(-0.36, -0.20, 0.24), (0.02, -0.225, 0.14), (0.38, -0.20, 0.24)], [0.030, 0.034, 0.030], 0.03)
    drape(c, (0, 0, 0), np.eye(3), 1.0, 0.014, 0.060, (1, 0, 0.1), 5, top=2)
    dead(g.lump(), (-0.36, -0.12, 0.62), (-0.03, -0.12, 0.38), (0.44, -0.12, 0.36), 1.0, (-0.05, -0.26, 0.40))
    l = g.one(-0.48, 0.10, 40, 1.06, bow=30).robe(wide=0.14, belt=True)
    l.cloak(low=0.04).head(hair="short", beard=True, turban=True, nod=-2).arm(1, there=(-0.24, -0.10, 0.52), wide=True).arm(-1, there=(-0.42, -0.24, 0.50), wide=True)
    g.one(0.04, 0.17, -8, 1.05, bow=4).robe().cloak(1, low=0.04).head(veil=True, nod=10).arm(1, (0.018, -0.128, 0.690), wide=True).arm(-1, (-0.014, -0.130, 0.685), wide=True)
    r = g.one(0.44, -0.10, -58, 1.12, bow=22, reach=0.8).kneel(one=-1, trail=0.16, wide=0.15)
    r.cloak(low=0.02, wide=0.15).head(hair="short", beard=True, nod=-4).arm(-1, there=(0.18, -0.16, 0.50), wide=True).arm(1, there=(0.26, -0.27, 0.42), wide=True)
    return g


# ---- The chapels ----

RED, WARM = ("#83443a", "#99574a", "#5a3532"), ("#7c4738", "#9c5f4c", "#453338")
BACK = lambda hw, y0, deep: [(-hw * 0.985, y0 + deep * 0.55), (-hw * 0.5, y0 + deep), (hw * 0.5, y0 + deep), (hw * 0.985, y0 + deep * 0.55)]


def both(points):
    """An outline with two equal halves, from `points` of the right one, from below to the top."""
    return [*[(x, z) for x, z in points], *[(-x, z) for x, z in points[::-1] if x > 1e-6]]


def tracery(stone):
    """The gable of station 1, carved of one stone: an arch, windows with points, and a rim that climbs to a cross of leaves."""
    lo, hi = (-1.12, -0.16, 1.80), (1.12, 0.32, 4.32)
    c = kit.Clay(lo, hi, 0.0075)
    slope = lambda x, z: np.abs(x) * 0.8015 + (z - 3.80) * 0.598
    arch = lambda x, z: np.where(z > 2.10, np.hypot(x, z - 2.10) - 0.68, np.abs(x) - 0.68)
    whole = lambda x, z: np.minimum(np.maximum(slope(x, z), 2.46 - z), np.maximum(np.maximum(np.abs(x) - 0.92, z - 2.75), 1.98 - z))
    lancet = lambda x, z, cx, z0, z1, w: np.maximum(np.maximum(np.where(z > z1, np.maximum(np.hypot(x - cx + w, z - z1), np.hypot(x - cx - w, z - z1)) - 2 * w, np.abs(x - cx) - w), z0 - z), 0 * z - 9)
    windows = lambda x, z: np.minimum.reduce([*[lancet(x, z, s * cx, z0, z1, w) for s in (-1, 1) for cx, z0, z1, w in ((0.098, 2.86, 3.14, 0.056), (0.35, 2.74, 2.96, 0.062), (0.615, 2.50, 2.65, 0.062))], np.hypot(x, z - 3.35) - 0.074])
    flat = lambda d, y, y0, y1: np.maximum(d, np.maximum(y0 - y, y - y1))
    c.add((lambda x, y, z: flat(np.maximum(whole(x, z), -arch(x, z)), y, 0.0, 0.24), lo, hi))
    # The rims: one along the slope, one around the arch and one around every window.
    c.add((lambda x, y, z: flat(np.maximum(np.maximum(slope(x, z), -slope(x, z) - 0.085), 2.46 - z), y, -0.085, 0.27), lo, hi), 0.02)
    c.add((lambda x, y, z: flat(np.maximum(np.maximum(-arch(x, z), arch(x, z) - 0.055), 1.98 - z), y, -0.030, 0.05), lo, hi), 0.008)
    c.add((lambda x, y, z: flat(np.maximum(windows(x, z) - 0.030, slope(x, z) + 0.04), y, -0.018, 0.05), lo, hi), 0.006)
    c.cut((lambda x, y, z: flat(windows(x, z), y, -0.2, 0.4), lo, hi), 0.006)
    # Small rounds that are only pressed into the stone.
    for x, z, r in ((0.0, 3.60, 0.030), (0.235, 3.17, 0.030), (0.475, 2.88, 0.030)):
        for s in (-1, 1) if x else (1,):
            for a in (90, 210, 330):
                c.cut(kit.egg((s * x + r * 0.8 * math.cos(math.radians(a)), -0.004, z + r * 0.8 * math.sin(math.radians(a))), (r * 0.8, 0.022, r * 0.8)), 0.004)
    # What carries the arch at its two ends.
    for s in (-1, 1):
        c.add(kit.slab((s * 0.76, 0.05, 2.02), (0.155, 0.15, 0.060), None, 0.012), 0.01).add(kit.limb((s * 0.785, -0.08, 1.925), (s * 0.785, 0.16, 1.925), 0.070, 0.070), 0.02).add(kit.limb((s * 0.785, -0.150, 1.925), (s * 0.785, -0.10, 1.925), 0.048, 0.052), 0.008)
    # The cross of leaves on top.
    c.run([(0, 0.05, 3.72), (0, 0.05, 3.90), (0, 0.05, 4.05)], [0.085, 0.052, 0.050], 0.03)
    for x, y in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        c.run([(0.02 * x, 0.05 + 0.02 * y, 3.90), (0.085 * x, 0.05 + 0.085 * y, 4.02), (0.150 * x, 0.05 + 0.130 * y, 4.035), (0.175 * x, 0.05 + 0.155 * y, 3.955)], [0.035, 0.050, 0.055, 0.028], 0.02)
        c.run([(0.03 * x, 0.05 + 0.03 * y, 4.06), (0.060 * x, 0.05 + 0.060 * y, 4.13), (0.035 * x, 0.05 + 0.035 * y, 4.16)], [0.030, 0.032, 0.018], 0.02)
    c.run([(0, 0.05, 4.05), (0, 0.05, 4.18), (0, 0.05, 4.27)], [0.050, 0.042, 0.008], 0.02)
    c.press(lo, hi, lambda x, y, z: 0.0025 * kit.cloud(x, y, z, 0.09, 4))
    return D(stone, c.mesh("gable", 1))


def prism(name, points, z0, z1):
    """An upright piece whose plan has the corners `points`: [(x, y), ...]."""
    return kit.board(name, [(x, y) for x, y in points], z1 - z0, Matrix.Translation((0, 0, z1)) @ Matrix.Rotation(-math.pi / 2, 4, "X"), 0.0)


@monument("kreuzweg-1", 2.0, 10.0)
def k1():
    """With slanted piers, a gable of stone, glass in front of the people and an iron fence of 1906."""
    wall, joint = bricks(tones=("#8c3f33", "#a5513f", "#4c3437"), joint="#a79a8a", burnt=0.3), "#a79a8a"
    stone = kit.stone("pale sandstone", ["#c3b99f", "#d0c7af", "#aea48a"], moss="#8a8652", grain=0.0014, soot=0.5, stain="#6d6650")
    cap = kit.stone("weathered caps", ["#8f8a72", "#a19c84", "#7b765f"], moss="#777a48", grain=0.0030, soot=0.6, stain="#4d4a3a")
    foot = kit.stone("gray foot", ["#85836f", "#97957f", "#716f5c"], moss="#6e7348", grain=0.0040, soot=0.6, stain="#4a4a3a")
    dark, glass = kit.metal("gray steel", "#5d5b60", "#6b696e", "#7c7a7f", 0.2, 0.45), kit.plain("dark glass", "#4c5862", 0.12)
    # The house behind: square, with stones at the corners of its eaves and a roof of slates.
    parts = D(wall, *[kit.block("side wall", *sorted((s * 0.86, s * 1.20)), 0.26, 2.36, -0.10, 3.52, 0.0) for s in (-1, 1)], kit.block("back wall", -1.2, 1.2, 2.10, 2.36, -0.10, 3.52, 0.0), kit.block("wall over the arch", -0.90, 0.90, 0.30, 0.50, 2.86, 3.52, 0.0))
    parts += D(wall, kit.block("frieze", -1.23, 1.23, 0.23, 2.39, 3.44, 3.56, 0.0), kit.block("eaves", -1.28, 1.28, 0.18, 2.44, 3.55, 3.63, 0.0))
    for s in (-1, 1):
        for y0, y1 in ((0.12, 0.42), (2.20, 2.50)):
            parts += D(stone, kit.block("corner stone", *sorted((s * 1.02, s * 1.33)), y0, y1, 3.50, 3.64, 0.012), kit.block("corner stone", *sorted((s * 1.05, s * 1.26)), y0 + 0.04, y1 - 0.04, 3.38, 3.51, 0.012))
    bm = bmesh.new()
    low, high = [bm.verts.new(p) for p in ((-1.42, 0.06, 3.62), (1.42, 0.06, 3.62), (1.42, 2.56, 3.62), (-1.42, 2.56, 3.62))], [bm.verts.new(p) for p in ((-0.46, 1.31, 4.50), (0.46, 1.31, 4.50))]
    for f in ((low[0], low[1], high[1], high[0]), (low[1], low[2], high[1]), (low[2], low[3], high[0], high[1]), (low[3], low[0], high[0]), low[::-1]):
        bm.faces.new(f)
    parts += D(slates(), kit.link("roof", bm))
    # The piers stand at 45 degrees in front of the corners, in two steps.
    for s in (-1, 1):
        plan = lambda end, more=0.0: [(s * x, y) for x, y in ((-0.19 - more, -end - more), (0.19 + more, -end - more), (0.19 + more, 0.32), (0.0, 0.32), (-0.19 - more, 0.127 - more))]
        own = D(wall, prism("pier", plan(0.51), 0.0, 1.84), prism("pier", plan(0.33), 1.84, 2.36)) + D(foot, prism("pier foot", plan(0.51, 0.055), -0.12, 0.30))
        own += D(stone, prism("stone of the pier", plan(0.335, 0.004), 2.36, 2.68))
        for y0, y1, z0, z1 in ((-0.55, -0.30, 1.83, 2.14), (-0.38, 0.06, 2.67, 3.10)):
            side = [(y0, z0), (y0, z0 + 0.05), (y1, z1), (0.30, z1), (0.30, z0)]
            # A board faces us, so it is turned to face the side of the pier.
            own += D(cap if z0 < 2 else stone, kit.board("cap", side, 0.43, Matrix.Translation((-0.215, 0, 0)) @ Matrix(((0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1))), 0.004))
        parts += kit.moved(own, s * 1.005, 0.045, 0, s * 45)
    parts += tracery(stone) + D(glass, kit.board("glass of the gable", [(0.86, 2.44), (0.0, 3.62), (-0.86, 2.44), (-0.62, 2.40), *[(0.70 * math.cos(a), 2.10 + 0.70 * math.sin(a)) for a in np.linspace(math.pi - 0.45, 0.45, 13)], (0.62, 2.40)], 0.02, at(0, 0.16), 0.0))
    # The room of the people, and the brick wall under it with a plaque.
    pale = kit.stone("pale room", ["#cfc4ab", "#dbd1ba", "#bdb196"], grain=0.0008, soot=0.45, stain="#8b7c60")
    parts += [apse(0.86, 0.98, 2.02, 0.80, 1.05, pale, 0.10)]
    parts += D(wall, kit.block("wall under the people", -0.86, 0.86, 0.10, 0.40, 0.0, 0.97, 0.0)) + D(bricks("dark ledge", ("#4a3336", "#5a4043", "#392629"), joint, size=(0.13, 0.083)), kit.block("ledge", -0.80, 0.80, 0.045, 0.45, 0.965, 1.025, 0.012))
    parts += D(kit.stone("white plaque", ["#d3cdbb", "#dfdac9", "#c3bca8"], grain=0.0008, soot=0.4), kit.block("plaque", -0.38, 0.38, 0.082, 0.12, 0.49, 0.84, 0.004)) + D(kit.metal("dark bronze", "#4a453d", "#5a5449", "#6f685a", 0.6, 0.4), kit.block("small cross", -0.262, -0.232, 0.070, 0.084, 0.60, 0.82, 0.002), kit.block("small arms", -0.305, -0.170, 0.070, 0.084, 0.745, 0.768, 0.002))
    # The steel frame follows the arch, bends around the stones at its ends and goes down to the ground.
    bend = [(0.765, 0.05), (0.765, 1.70), (0.755, 1.745), (0.700, 1.775), (0.640, 1.83), (0.612, 1.93), (0.612, 2.10), *[(0.612 * math.cos(a), 2.10 + 0.612 * math.sin(a)) for a in np.linspace(0.12, math.pi / 2, 11)]]
    inner = [(x - 0.050 * (0.35 if 0.63 < x < 0.76 else 1.0) if z < 2.1 else x * 0.92, z - (0.045 if 0.63 < x < 0.76 else 0.0) if z < 2.1 else 2.10 + (z - 2.10) * 0.92) for x, z in bend]
    inner[-1], bend[-1] = (0.0, inner[-1][1]), (0.0, bend[-1][1])
    around = [*both(bend), *both(inner)[::-1]]
    parts += D(dark, kit.board("frame", around, 0.045, at(0, 0.075), 0.0), *[kit.block("bar of the frame", -0.75, 0.75, 0.072, 0.115, z, z + 0.055, 0.002) for z in (0.40, 0.90)])
    # The fence: a bay with tips like lilies, bows between its bars and a band with the year.
    iron, corners = silver(), [(-0.86, -0.08), (-0.71, -0.40), (0.71, -0.40), (0.86, -0.08)]
    for (xa, ya), (xb, yb) in zip(corners, corners[1:]):
        long, n = math.hypot(xb - xa, yb - ya), 10 if abs(xb - xa) > 1 else 2
        turn = math.degrees(math.atan2(yb - ya, xb - xa))
        own, h = [], long / 2
        own += D(iron, *[kit.block("rail", -h, h, -0.008, 0.008, z, z + d, 0.0) for z, d in ((0.17, 0.018), (0.345, 0.018), (0.955, 0.016))])
        for i in range(n + 1):
            x, tall = -h + long * i / n, i % 2 == 0
            top = 1.13 if tall else 1.05
            own += D(iron, kit.rod("bar", [(x, 0, 0.02 if i in (0, n) else 0.36), (x, 0, top - 0.09)], 0.0085, 5), kit.rod("tip", [(x, 0, top - 0.09), (x, 0, top - 0.06), (x, 0, top)], [0.006, 0.022, 0.002], 6), *[kit.rod("leaf", [(x, 0, top - 0.075), (x + s * 0.030, 0, top - 0.055), (x + s * 0.036, 0, top - 0.030)], [0.010, 0.010, 0.004], 5) for s in (-1, 1)])
            own += D(iron, *[kit.rod("scroll", [(x, 0, 0.80), (x + s * 0.018, 0, 0.785), (x + s * 0.036, 0, 0.80), (x + s * 0.028, 0, 0.818)], 0.004, 4) for s in (-1, 1)], *[kit.rod("scroll", [(x, 0, 0.47), (x + s * 0.018, 0, 0.485), (x + s * 0.036, 0, 0.47), (x + s * 0.028, 0, 0.452)], 0.004, 4) for s in (-1, 1)])
        gap = long / n
        for i in range(n):
            x = -h + gap * i
            own += D(iron, *[kit.rod("bow", [(x + gap * a, 0.006 * s, 0.83), (x + gap * (0.5 * a + 0.25), 0.006 * s, 0.915), (x + gap * (1 - a), 0.006 * s, 0.955)], 0.0045, 4, 3) for s, a in ((-1, 0), (1, 1))], kit.rod("bow", [(x + gap * t, 0, 0.365 + 0.055 * math.sin(math.pi * t)) for t in (0, 0.25, 0.5, 0.75, 1)], 0.0045, 4))
        # The band: a flower with four leaves in every field, and the year at its ends.
        fields = round(long / 0.105)
        for i in range(fields):
            x = -h + long * (i + 0.5) / fields
            sign = {0: "1", 1: "9", fields - 2: "0", fields - 1: "6"}.get(i) if n > 2 else None
            if sign:
                own += letters(sign, x, -0.006, 0.205, 0.115, iron, 0.010)
            else:
                own += D(iron, *[kit.rod("leaf of the band", [(x + 0.012 * math.cos(a), 0, 0.267 + 0.012 * math.sin(a)), (x + 0.036 * math.cos(a), 0, 0.267 + 0.060 * math.sin(a)), (x + 0.044 * math.cos(a), 0, 0.267 + 0.072 * math.sin(a))], [0.004, 0.013, 0.003], 5) for a in np.radians((45, 135, 225, 315))])
            own += D(iron, kit.block("post of the band", x + long / fields / 2 - 0.004, x + long / fields / 2 + 0.004, -0.004, 0.004, 0.18, 0.35, 0.0))
        parts += kit.moved(own, (xa + xb) / 2, (ya + yb) / 2, 0, turn)
    parts += D(foot, kit.block("floor", -0.86, 0.86, -0.30, 0.40, -0.10, 0.03, 0.01)) + flowers(0.08, 0.40, -0.20, 0.02, 0.04, 0.22, ("#c43b96", "#d65fae"), 60, 12)
    return parts + people1().done(cream(), 1.02, 0.52, 1.03)


@monument("kreuzweg-2", 1.4, 6.6)
def k2():
    wood = kit.wood("gray-brown boards", "#5a4a3d", "#776557", worn="#9b8f80", age=0.6, rough=0.85)
    ledge = kit.stone("mossy ledge", ["#8f8a78", "#a19c89", "#787361"], moss="#7d8450", grain=0.003, soot=0.6)
    parts = chapel(1.12, 1.54, 2.62, (0.65, 0.03, 1.10, 0.65), 1.35, bricks(tones=WARM, joint="#b5a994", burnt=0.32), None, gable="roof", table=0.36, table_look=ledge, table_top=ledge, bar=0.22, foot=0, roof=tiles())
    k = (2.62 - 1.54) / 1.12
    for s in (-1, 1):
        a, b = (0, 2.62), (s * 1.38, 1.54 - 0.26 * k)
        parts += D(wood, kit.board("bargeboard", [(a[0], a[1] - 0.13), (b[0], b[1] - 0.07), (b[0], b[1] + 0.05), (a[0], a[1] + 0.05)], 0.035, at(0, -0.31), 0.003))
        parts += D(wood, kit.board("rafter", [(a[0], a[1] - 0.12), (b[0] * 0.99, b[1] - 0.08), (b[0] * 0.99, b[1] + 0.0), (a[0], a[1])], 0.09, at(0, -0.12), 0.003))
    parts += D(tiles("ridge tiles"), *[kit.rod("ridge tile", [(0, -0.30 + 0.31 * i, 2.715), (0, 0.02 + 0.31 * i, 2.725)], 0.075, 10) for i in range(7)])
    return parts + people2().done(cream(), 0.36, 0.52, 1.02)


@monument("kreuzweg-3", 1.9, 9.5)
def k3():
    stone = kit.stone("gray sandstone", ["#9c988b", "#aca89b", "#878375"], moss="#747851", grain=0.0018, soot=0.6, stain="#54524a")
    w, spring, rise = 0.86, 2.35, 0.94
    parts = chapel(1.22, 2.98, 4.30, (w, 0.36, spring, rise), 2.3, bricks(tones=("#8d3d2c", "#a34a35", "#6d3126"), joint="#7d6a5b"), stone, table=1.18, table_look=kit.stone("smooth front", ["#a59d8b", "#b5ad9b", "#948c7a"], grain=0.0012, soot=0.4), coping=0.10, kneelers=True, bar=0.20, base=BACK(1.22, 0.34, 2.2), piers=[(0.26, 1.10), (0.13, 1.90)], roof=slates(), columns=(0.97, -0.02, 0.36, 2.35, 0.095), front_step=[(1.50, -0.75, 0.16), (1.24, -0.42, 0.34)], foot=0)
    # The arch of stone with its hanging points, and the finial that rises from it.
    arch = lambda q, a: pointed(0, spring, q, spring, a, 16)[1:-1]
    parts += D(stone, kit.board("stone arch", [*arch(w + 0.13, rise + 0.13), *arch(w + 0.0, rise)[::-1]], 0.14, at(0, -0.10), 0.006))
    line = arch(w - 0.012, rise - 0.012)
    for i in range(2, len(line) - 3, 4):
        a, b = np.array(line[i]), np.array(line[min(len(line) - 1, i + 4)])
        mid, r = (a + b) / 2, np.linalg.norm(b - a) / 2
        n = np.array((0, spring + 0.25)) - mid
        n = n / np.linalg.norm(n)
        t = (b - a) / (2 * r)
        bow = [mid + t * r * math.cos(u) + n * r * 0.75 * math.sin(u) for u in np.linspace(0, math.pi, 9)]
        parts += D(stone, kit.rod("cusp", [(p[0], -0.03, p[1]) for p in bow], 0.022, 6), kit.rod("point", [(b[0], -0.03, b[1]), tuple(np.array((b[0] + n[0] * 0.07, -0.03, b[1] + n[1] * 0.07)))], [0.035, 0.030], 8))
    top = spring + rise + 0.12
    parts += D(stone, *[kit.rod("finial", [(0, -0.10, top - 0.06), (0, -0.11, top + 0.32), (0, -0.11, top + 0.42)], [0.045, 0.032, 0.02], 8), kit.lathe("bud", [[0.03, 0], [0.085, 0.04], [0.05, 0.09], [0.075, 0.13], [0.01, 0.20]], (0, -0.11, top + 0.30), 10)])
    parts += D(stone, kit.stack("top stone", [(0.10, 0.10, 4.28), (0.10, 0.10, 4.34), (0.055, 0.055, 4.40), (0.05, 0.05, 4.52)], 0.006))
    kit.moved([parts[-1]], 0, 0.14)
    parts += D(dark_iron(), kit.rod("tie", [(-1.02, 0.02, spring + 0.02), (1.02, 0.02, spring + 0.02)], 0.010, 5))
    return parts + people3().done(cream(), 1.185, 0.62, 1.08) + lantern(0.02, 0.05, 0.36, 1.0)


@monument("kreuzweg-4", 1.9, 9.0)
def k4():
    stone = kit.stone("pale coping", ["#bdb8aa", "#cbc6b9", "#a8a395"], moss="#7d8158", grain=0.0014, soot=0.5, stain="#6a675b")
    parts = chapel(1.25, 2.85, 4.24, (0.73, 0.32, 1.95, 1.20), 1.7, bricks(tones=("#8b3f2f", "#a04c39", "#5f2f29"), joint="#c0b29c"), stone, table=1.32, coping=0.10, bar=0.25, table_top=bricks("dark brick", ("#4d3530", "#5d413a", "#3d2b28"), "#8d8072"), foot=0.44, piers=[(0.24, 1.18), (0.11, 2.00)], roof=slates())
    # The brick step in front, and the plaque of pale marble under the people.
    step = bricks("step brick", ("#8d4433", "#a35641", "#713629"), "#b5a893")
    parts += D(step, kit.block("step", -0.72, 0.72, -0.30, 0.04, 0.10, 0.33, 0.004)) + D(stone, kit.block("under step", -0.72, 0.72, -0.30, 0.04, -0.10, 0.10, 0.004))
    o = [(-0.36, 0.05), (-0.31, 0.0), (0.31, 0.0), (0.36, 0.05), (0.36, 0.22), (0.31, 0.27), (-0.31, 0.27), (-0.36, 0.22)]
    parts += D(kit.stone("yellow frame", ["#b49a68", "#c4aa78", "#a08753"], grain=0.001), kit.board("frame", o, 0.02, at(0, 0.150, 0.83), 0.002)) + D(kit.stone("marble", ["#c3c2c0", "#d0cfcd", "#b5b4b3"], grain=0.0004), kit.board("marble", [(x * 0.94, 0.012 + z * 0.91) for x, z in o], 0.02, at(0, 0.143, 0.83), 0.001))
    parts += letters("IV", 0, -0.002, 3.72, 0.10, kit.plain("numeral", "#3a2520", 0.8), 0.006)
    pot = D(kit.plain("dark pot", "#3b3f44", 0.6), kit.lathe("pot", [[0.10, 0], [0.13, 0.13], [0.14, 0.14], [0.14, 0.16], [0.10, 0.16]], (0.05, -0.08, 0.33), 18))
    return parts + people4().done(cream(), 1.325, 0.56, 1.0) + pot + flowers(-0.05, 0.15, -0.17, 0.01, 0.50, 0.17, ("#d84fa8", "#e27cc0"), 40, 3)


@monument("kreuzweg-5", 1.8, 8.6)
def k5():
    stone = kit.stone("gray stone", ["#a8a498", "#b8b4a8", "#949084"], moss="#7a7d5c", grain=0.0014, soot=0.5, stain="#5f5c52")
    front = kit.stone("pale shelf", ["#cfcabd", "#dbd6ca", "#beb9ab"], grain=0.0012, soot=0.35, stain="#8b8778")
    parts = chapel(1.12, 2.62, 3.62, (0.745, 0.12, 1.72, 0.92), 1.6, bricks(tones=("#8d4535", "#a35846", "#68362f"), joint="#a39785"), stone, gable="steps", steps=3, coping=0.045, table=0.98, table_look=front, table_top=front, bar=0.24, key="V", foot=0.26, piers=[(0.31, 1.13), (0.20, 1.80)], roof=tiles())
    parts += letters("SIMON HILFT", 0, 0.158, 0.60, 0.085, kit.plain("writing", "#8d887c", 0.9), 0.0035) + letters("DAS KREUZ TRAGEN", 0, 0.158, 0.46, 0.070, kit.plain("writing", "#8d887c", 0.9), 0.0035)
    parts += iron_cross(3.66, 0.82, 0.25, silver()) + grille(0.745, 0.12, 1.02, 0.03, silver(), 17, row=False)
    clay = kit.stone("clay box", ["#8b4a33", "#9b5a42", "#743c29"], grain=0.001)
    return parts + people5().done(cream(), 0.98, 0.58, 1.08) + D(clay, kit.block("box", -0.18, 0.20, -0.10, 0.08, 0.05, 0.21, 0.006)) + flowers(-0.19, 0.21, -0.11, 0.09, 0.20, 0.17, ("#c02233", "#d23a47"), 60, 4)


@monument("kreuzweg-6", 2.1, 10.0)
def k6():
    stone = kit.stone("gray stone", ["#a19d91", "#b1ada1", "#8d897d"], moss="#747851", grain=0.0014, soot=0.5, stain="#5a574d")
    front, brick = kit.stone("pale shelf", ["#d3d2cb", "#dfded8", "#c4c3bb"], grain=0.001, soot=0.35, stain="#8f8d82"), bricks(tones=("#87503f", "#9f6a55", "#4d3a3a"), joint="#a8a093", burnt=0.3)
    parts = chapel(1.20, 2.95, 4.15, (0.76, 0.16, 1.85, 1.02), 1.6, brick, stone, gable="steps", steps=4, coping=0.045, table=1.12, table_look=front, table_top=front, bar=0.24, foot=0.24, piers=[(0.28, 1.35), (0.16, 2.05)], roof=tiles())
    step = bricks("step brick", ("#8d4a39", "#a35c47", "#713a2c"), "#b0a28d")
    parts += D(step, kit.block("brick step", -0.78, 0.78, -0.16, 0.04, -0.08, 0.17, 0.004)) + grille(0.76, 0.16, 1.20, 0.03, silver(), 15)
    clay = kit.stone("pale pot", ["#8f867a", "#9f968a", "#7d7468"], grain=0.001)
    parts += D(clay, kit.lathe("pot", [[0.10, 0], [0.14, 0.15], [0.15, 0.16], [0.10, 0.16]], (-0.05, -0.05, 0.17), 18)) + flowers(-0.17, 0.07, -0.16, 0.05, 0.33, 0.20, ("#eef0ea", "#dfe6d6"), 60, 5)
    return parts + people6().done(cream(), 1.125, 0.58, 1.02)


@monument("kreuzweg-7", 1.9, 9.0)
def k7():
    stone = kit.stone("gray stone", ["#a5a196", "#b5b1a6", "#8f8b80"], moss="#747851", grain=0.0018, soot=0.6, stain="#54524a")
    step = kit.stone("dark steps", ["#6d6759", "#7d7768", "#595447"], moss="#5f653f", grain=0.003, soot=0.5)
    parts = chapel(1.24, 3.02, 4.25, (0.82, 0.34, 1.96, 1.02), 1.8, bricks(tones=("#8c4030", "#a24f3a", "#6b3329"), joint="#8d7a69"), stone, coping=0.10, kneelers=True, table=1.10, table_look=kit.stone("white front", ["#dfe0de", "#d2d3d1", "#eaebe9"], grain=0.0008, soot=0.25), table_top=kit.stone("white top", ["#dfe0de", "#d2d3d1", "#eaebe9"], grain=0.0008), bar=0.24, key="VII", foot=0, columns=(0.98, -0.03, 0.34, 1.98, 0.10), piers=[(0.18, 1.35)], roof=slates(), front_step=[(1.55, -0.80, 0.15), (1.26, -0.45, 0.33)])
    kit.dress(parts[-1], step), kit.dress(parts[-2], step)
    parts += D(dark_iron(), kit.rod("tie", [(-0.86, 0.02, 2.02), (0.86, 0.02, 2.02)], 0.011, 5)) + grille(0.72, 0.36, 0.86, 0.05, dark_iron(), 13)
    box = kit.stone("white box", ["#dcdcd6", "#cfcfc8", "#e8e8e3"], grain=0.0005)
    return parts + people7().done(cream(), 1.105, 0.60, 1.08) + D(box, kit.moved(kit.stack("box", [(0.09, 0.08, 0.34), (0.105, 0.09, 0.50)], 0.004), 0.03, -0.12)) + flowers(-0.06, 0.12, -0.20, -0.04, 0.49, 0.13, ("#d9622b", "#c93a2a"), 36, 6)


@monument("kreuzweg-8", 2.2, 10.5)
def k8():
    stone = kit.stone("gray stone", ["#97938a", "#a8a49b", "#827e74"], moss="#6c6f4d", grain=0.0018, soot=0.55, stain="#4c4a43")
    pale = kit.stone("pale medallion", ["#b9b4a6", "#c8c3b5", "#a5a092"], grain=0.0010, soot=0.6, stain="#6d695c")
    parts = chapel(1.22, 3.62, 4.72, (0.78, 0.36, 2.18, 1.02), 1.8, bricks(tones=("#7d3832", "#934740", "#5d2f2b"), joint="#a19584"), stone, gable="steps", steps=4, coping=0.045, table=1.36, table_look=kit.stone("white front", ["#d8d9d8", "#cbcccc", "#e3e4e3"], grain=0.0008, soot=0.3), table_top=kit.stone("white top", ["#d8d9d8", "#cbcccc", "#e3e4e3"], grain=0.0008), bar=0.25, key="VIII", foot=0.40, piers=[(0.24, 1.75), (0.12, 2.40)], roof=slates(), front_step=[(0.80, -0.35, 0.18)])
    for s in (-1, 1):
        a, b = sorted((s * 1.13, s * 1.28))
        parts += D(stone, kit.block("bracket", a, b, -0.05, 0.30, 3.00, 3.12, 0.02))
        for d in (-0.055, 0.055):
            x = s * 0.985 + d
            parts += D(pale, kit.lathe("column", [[0.085, 0.80], [0.085, 0.83], [0.062, 0.86], [0.066, 0.89], [0.053, 0.92], [0.052, 2.00], [0.062, 2.01], [0.050, 2.03], [0.058, 2.10], [0.085, 2.16]], (x, 0.02, 0), 18))
        a, b = sorted((s * 0.87, s * 1.12))
        parts += D(pale, kit.block("column foot", a, b, -0.09, 0.14, 0.72, 0.82, 0.008), kit.block("capital plate", a, b, -0.09, 0.14, 2.15, 2.21, 0.008))
    o = [(math.cos(a) * 0.21 * (1 if abs(math.cos(a)) > 0.3 else 0.9), 0.20 + math.sin(a) * 0.20) for a in np.linspace(0.39, 2 * math.pi + 0.39, 9)[:-1]]
    parts += D(pale, kit.board("medallion", o, 0.05, at(0, -0.035, 3.62), 0.006)) + kit.moved(D(stone, *[kit.rod("trefoil", [(cx + 0.058 * math.cos(a), -0.036, cz + 0.058 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 15)], 0.009, 5) for cx, cz in ((-0.055, 0.17), (0.055, 0.17), (0.0, 0.265))]), 0, 0, 3.62)
    parts += stone_cross(4.77, 0.42, 0.115, stone, wide=0.030) + grille(0.78, 0.36, 0.90, 0.05, dark_iron(), 14)
    pot = D(kit.plain("dark pot", "#2f3236", 0.6), kit.lathe("pot", [[0.08, 0], [0.10, 0.15], [0.11, 0.16], [0.08, 0.16]], (0.03, -0.12, 0.18), 16))
    return parts + people8().done(cream(), 1.365, 0.60, 1.03) + pot + flowers(-0.08, 0.14, -0.22, -0.02, 0.33, 0.17, ("#3f6a2f",), 40, 7)


@monument("kreuzweg-9", 2.0, 10.5)
def k9():
    cap = bricks("cap brick", ("#8d4a3a", "#a05b49", "#743d30"), "#a59683")
    parts = chapel(1.34, 2.95, 4.05, (0.80, 0.18, 1.90, 1.05), 1.8, bricks(tones=("#8f4b3a", "#a45c49", "#6f3a30"), joint="#b6a992"), None, gable="steps", steps=4, coping=0.05, table=0.86, table_top=bricks("dark brick", ("#4d3530", "#5d413a", "#3d2b28"), "#8d8072"), bar=0.24, foot=0, piers=[(0.30, 1.30), (0.12, 2.10)], roof=tiles(), sill=cap)
    parts += D(cap, kit.block("brick step", -1.45, 1.45, -0.12, 0.06, -0.10, 0.18, 0.004)) + letters("IX", 0, -0.002, 3.42, 0.10, kit.plain("numeral", "#4a2f28", 0.8), 0.006)
    parts += iron_cross(4.10, 0.95, 0.33, silver(), scrolls=False) + gate(0.79, 0.20, 1.90, 1.04, 0.05, silver(), 11)
    return parts + people9().done(cream(), 0.865, 0.62, 1.04)


@monument("kreuzweg-10", 2.2, 10.8)
def k10():
    stone = kit.stone("gray stone", ["#9b978b", "#aba79b", "#868276"], moss="#6c6f4d", grain=0.0016, soot=0.55, stain="#54524a")
    parts = chapel(1.30, 3.05, 5.30, (0.80, 0.18, 2.05, 1.20), 2.0, bricks(tones=("#8b3f2f", "#a04e3b", "#6c3328"), joint="#a59683"), stone, coping=0.08, kneelers=True, table=0.95, bar=0.25, foot=0.20, piers=[(0.28, 1.35), (0.13, 2.20)], roof=slates())
    parts += letters("X", 0, -0.002, 4.10, 0.13, kit.plain("numeral", "#cbbfa8", 0.8), 0.006) + gate(0.79, 0.20, 2.05, 1.19, 0.05, silver(), 11, circles=1.35)
    return parts + people10().done(cream(), 0.955, 0.66, 1.06)


@monument("kreuzweg-11", 1.8, 8.8)
def k11():
    stone = kit.stone("pale stone", ["#aaa698", "#bab6a8", "#959183"], moss="#7d8158", grain=0.0016, soot=0.5, stain="#625f53")
    pale = kit.stone("pale field", ["#b9b7aa", "#c8c6b9", "#a5a396"], moss="#8b9070", grain=0.0012, soot=0.5, stain="#74745e")
    white = kit.stone("white front", ["#dcdddb", "#cfd0ce", "#e7e8e6"], grain=0.0008, soot=0.25)
    w = 0.62
    parts = chapel(1.18, 3.02, 4.08, (w, 0.24, 1.86, 0.62), 1.6, bricks(tones=("#8b4030", "#a0503c", "#6c342a"), joint="#94836f"), stone, coping=0.085, kneelers=False, table=0.92, table_look=white, table_top=bricks("dark brick", ("#6d3630", "#7d423a", "#5d2f2a"), "#8d8072"), bar=0.10, foot=0, piers=[(0.02, 1.70)], roof=tiles(), front_step=[(0.62, -0.10, 0.22)])
    big = pointed(0, 1.86, 0.80, 1.86, 1.12, 16)[1:-1]
    small = pointed(0, 1.86, w + 0.10, 1.86, w + 0.10, 16)[1:-1]
    parts += D(pale, kit.board("field", [*big, *small[::-1]], 0.03, at(0, -0.020), 0.0))
    parts += ring(0.80, 1.86, 1.12, 0.16, -0.050, 0.07, kit.stone("arch brick", ["#7d3c30", "#93493a", "#613028"], grain=0.0016, soot=0.4), kit.stone("mortar", ["#94836f", "#a4937f", "#83735f"], grain=0.001))
    parts += D(kit.stone("arch brick", ["#8b4030", "#a0503c", "#6c342a"], grain=0.0016), *[kit.board("round brick", [(q * math.cos(a), 2.76 + q * math.sin(a)) for q, a in ((0.115, t), (0.19, t), (0.19, t + 0.34), (0.115, t + 0.34))], 0.04, at(0, -0.040), 0.0) for t in np.linspace(0, 2 * math.pi, 17)[:-1]]) + D(pale, kit.board("disc", [(0.112 * math.cos(a), 2.76 + 0.112 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 25)[:-1]], 0.03, at(0, -0.030), 0.0))
    parts += D(stone, kit.board("keystone", [(-0.06, 2.95), (0.06, 2.95), (0.105, 3.17), (-0.105, 3.17)], 0.08, at(0, -0.075), 0.004)) + letters("XI", 0, -0.0765, 3.02, 0.085, kit.plain("numeral", "#6e675a", 0.8), 0.004)
    wall = bricks(tones=("#8b4030", "#a0503c", "#6c342a"), joint="#94836f")
    for s in (-1, 1):
        a, b = sorted((s * 0.86, s * 1.36))
        parts += D(wall, kit.block("pier", a, b, -0.16, 0.30, 0.0, 1.80, 0.0)) + D(stone, kit.block("pier foot", a - 0.05, b + 0.05, -0.21, 0.34, -0.12, 0.38, 0.010), kit.stack("pier cap", [(0.29, 0.27, 1.79), (0.29, 0.27, 1.86), (0.16, 0.10, 2.06)], 0.006))
        kit.moved([parts[-1]], s * 1.11, 0.07)
        a, b = sorted((s * 0.90, s * 1.19))
        parts += D(stone, kit.block("band", a, b, -0.02, 0.10, 2.48, 2.60, 0.004), kit.block("band end", *sorted((s * 1.10, s * 1.27)), -0.06, 0.37, 3.02, 3.09, 0.006), kit.block("foot stone", *sorted((s * 0.64, s * 0.88)), -0.05, 0.2, -0.1, 0.36, 0.008))
    parts += grille(0.60, 0.26, 0.98, 0.0, kit.metal("gray iron", "#5f6769", "#6f7779", "#838b8d", 0.5, 0.5), 13)
    return parts + people11().done(cream(), 0.925, 0.54, 0.98)


@monument("kreuzweg-12", 2.1, 10.5)
def k12():
    stone = kit.stone("pale stone", ["#b2ad9e", "#c2bdae", "#9d9889"], moss="#7d8158", grain=0.0016, soot=0.5, stain="#625f53")
    parts = chapel(1.40, 3.20, 4.86, (0.86, 0.28, 1.95, 1.15), 1.9, bricks(tones=("#8f4632", "#a55640", "#71372a"), joint="#c0ab82"), stone, coping=0.07, kneelers=True, table=0.70, bar=0.36, foot=0, piers=[(0.28, 1.75)], roof=tiles())
    step = bricks("step brick", ("#96503a", "#aa6048", "#783f2e"), "#b7a27c")
    parts += D(step, kit.block("brick step", -1.45, 1.45, -0.18, 0.05, -0.10, 0.12, 0.004), kit.block("sill", -0.88, 0.88, -0.05, 0.10, 0.10, 0.29, 0.004))
    parts += D(kit.plain("cross in the gable", "#4a3028", 0.8), kit.rod("cross", [(0, -0.004, 3.62), (0, -0.004, 4.10)], 0.012, 4), kit.rod("cross", [(-0.12, -0.004, 3.94), (0.12, -0.004, 3.94)], 0.012, 4)) + D(kit.stone("small round", ["#cbbd9d", "#d9ccae", "#b9ab8b"], grain=0.001), kit.lathe("round", [[0.055, 0], [0.055, 0.03], [0.02, 0.05]], (0, 0, 0), 16))
    parts[-1].matrix_world = at(0, 0.01, 3.55) @ Matrix.Rotation(math.pi / 2, 4, "X")
    parts += gate(0.85, 0.30, 1.95, 1.14, 0.05, silver(), 13, circles=1.02)
    look = cream()
    cross = D(look, kit.block("cross", -0.055, 0.055, 0.62, 0.70, 0.74, 2.62, 0.004), kit.block("arms", -0.50, 0.50, 0.615, 0.695, 2.24, 2.36, 0.004)) + D(look, kit.block("title", -0.07, 0.07, 0.60, 0.62, 2.44, 2.54, 0.003))
    christ = figur.corpus(figur.in_one("cream figure", "#e0d6c0", "#8b7c60", 0.5, 0.6), ribs=0.6)
    return parts + cross + kit.moved(christ, 0, 0.615, 1.40, 0, 1.18) + people12().done(cream(), 0.705, 0.52, 1.07)


@monument("kreuzweg-13", 1.9, 9.6)
def k13():
    dark = kit.metal("dark sheet", "#33383c", "#3f454a", "#50565b", 0.5, 0.5)
    gray = kit.stone("gray stone", ["#a19d91", "#b1ada1", "#8d897d"], moss="#747851", grain=0.0014, soot=0.5)
    parts = chapel(1.32, 2.95, 4.10, (0.80, 0.20, 1.72, 1.20), 1.7, bricks(tones=("#8a4a3d", "#9f5b4c", "#6d3c34"), joint="#a89a88"), dark, gable="steps", steps=4, coping=0.05, table=0.66, bar=0.36, foot=0, roof=tiles())
    parts += buttress(1.32, [(0.28, 1.70)], 0.10, 0.45, bricks(tones=("#8a4a3d", "#9f5b4c", "#6d3c34"), joint="#a89a88"), gray)
    step = bricks("step brick", ("#96503a", "#aa6048", "#783f2e"), "#b7a27c")
    parts += D(step, kit.block("brick step", -0.95, 0.95, -0.12, 0.06, -0.10, 0.21, 0.004))
    parts += letters("XIII", 0, -0.002, 3.42, 0.12, kit.plain("numeral", "#33251f", 0.8), 0.006)
    parts += gate(0.79, 0.22, 1.72, 1.19, 0.05, silver(), 11, circles=1.18)
    look, wood = cream(), kit.stone("pale wood of the cross", ["#d3c29a", "#ddcda8", "#c3b188"], grain=0.0004, soot=0.4)
    cross = D(wood, kit.block("cross", -0.045, 0.045, 0.94, 1.0, 0.70, 2.06, 0.004), kit.block("arms", -0.45, 0.45, 0.935, 0.995, 1.74, 1.83, 0.004)) + D(look, kit.block("title", -0.065, 0.065, 0.92, 0.94, 1.91, 1.98, 0.003))
    pot = D(kit.stone("clay pot", ["#7d6a58", "#8d7a68", "#6d5b4a"], grain=0.002), kit.lathe("pot", [[0.13, 0], [0.17, 0.14], [0.18, 0.15], [0.12, 0.15]], (0.02, 0.10, 0.20), 18))
    return parts + kit.moved(cross, 0.02) + people13().done(cream(), 0.665, 0.56, 1.05) + pot + lantern(0.02, 0.24, 0.66, 0.7, "#d8d6cc")


@monument("kreuzweg-14", 1.9, 9.6)
def k14():
    stone = kit.stone("pale stone", ["#b2ad9e", "#c2bdae", "#9d9889"], moss="#7d8158", grain=0.0016, soot=0.5, stain="#625f53")
    parts = chapel(1.38, 2.95, 4.35, (0.66, 0.28, 1.70, 1.05), 1.8, bricks(tones=("#8c4434", "#a25541", "#6e372b"), joint="#b7a78d"), stone, coping=0.07, kneelers=True, table=0.90, bar=0.36, foot=0, roof=tiles())
    wall = bricks(tones=("#8c4434", "#a25541", "#6e372b"), joint="#b7a78d")
    parts += buttress(1.38, [(0.10, 1.95)], 0.05, 0.45, wall, stone)
    step = bricks("step brick", ("#96503a", "#aa6048", "#783f2e"), "#b7a27c")
    parts += D(step, kit.block("brick foot", -1.52, 1.52, -0.12, 0.06, -0.10, 0.27, 0.004))
    parts += D(stone, kit.block("plate", -0.13, 0.13, -0.02, 0.02, 3.42, 3.62, 0.004)) + letters("XIV", 0, -0.0215, 3.47, 0.095, kit.plain("numeral", "#6e675a", 0.8), 0.004)
    parts += D(stone, kit.block("small plate", -0.13, 0.13, 0.135, 0.17, 0.50, 0.63, 0.003)) + letters("2007", 0, 0.133, 0.525, 0.075, kit.plain("numeral", "#6e675a", 0.8), 0.004)
    parts += gate(0.65, 0.30, 1.70, 1.04, 0.05, silver(), 9, circles=1.10)
    pot = D(kit.stone("clay pot", ["#8b5a42", "#9b6a50", "#744a35"], grain=0.001), kit.lathe("pot", [[0.10, 0], [0.16, 0.12], [0.17, 0.13], [0.17, 0.16], [0.10, 0.16]], (0.02, -0.38, 0.0), 18))
    return parts + people14().done(cream(), 0.905, 0.56, 0.90) + pot + flowers(-0.13, 0.17, -0.52, -0.24, 0.15, 0.13, ("#7d3fa0", "#c23f8d"), 50, 8)
