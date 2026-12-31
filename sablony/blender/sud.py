# SPDX-License-Identifier: GPL-3.0-or-later
"""Ukázka celého postupu: podrobný sud → jednoduchý model → pečené textury → GLB pro web a hry.

blender -b --factory-startup --python-exit-code 1 -P sud.py -- vystup
"""
import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parents[1] / "nastroje")]
import atelier_bl as at  # noqa: E402
from audit_blend import audit, show  # noqa: E402

out = at.out_dir()
scene = at.reset(seed=4)

# ---------- 1. materiály: každá látka jednou ----------
iron = at.material("zelezo", "#3a3c40", rough=0.45, metal=1.0)
woods = [at.material(f"drevo{i}", c, rough=0.75) for i, c in enumerate(("#7a4f2c", "#6b4325", "#86592f", "#5f3b20"))]
for w in woods:  # kresba dřeva: šum natažený podél prken
    t = w.node_tree
    p = t.nodes["Principled BSDF"]
    base = tuple(p.inputs["Base Color"].default_value)
    co, mp, nz, rp, bp = (t.nodes.new(n) for n in ("ShaderNodeTexCoord", "ShaderNodeMapping", "ShaderNodeTexNoise", "ShaderNodeValToRGB", "ShaderNodeBump"))
    mp.inputs["Scale"].default_value = (28, 28, 2.2)
    nz.inputs["Scale"].default_value, nz.inputs["Detail"].default_value = 3, 8
    rp.color_ramp.elements[0].color = tuple(c * 0.45 for c in base[:3]) + (1,)
    rp.color_ramp.elements[1].color = tuple(min(1, c * 1.35) for c in base[:3]) + (1,)
    bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = 0.5, 0.004
    for a, b in ((co.outputs["Object"], mp.inputs[0]), (mp.outputs[0], nz.inputs["Vector"]), (nz.outputs[0], rp.inputs[0]), (rp.outputs[0], p.inputs["Base Color"]), (nz.outputs[0], bp.inputs["Height"]), (bp.outputs[0], p.inputs["Normal"])):
        t.links.new(a, b)

# ---------- 2. podrobný model: prkna, obruče, nýty ----------
H, R, BULGE, STAVES = 0.95, 0.27, 0.06, 18


def radius(z):  # soudek je uprostřed širší
    return R + BULGE * math.sin(math.pi * z / H)


high = []
for i in range(STAVES):
    a0, a1 = 2 * math.pi * i / STAVES + 0.005, 2 * math.pi * (i + 1) / STAVES - 0.005
    verts, faces, n = [], [], 12
    dr = random.uniform(-0.003, 0.004)
    for k in range(n + 1):
        z = H * k / n
        for a, r in ((a0, radius(z) + dr), (a1, radius(z) + dr), (a1, radius(z) - 0.028), (a0, radius(z) - 0.028)):
            verts.append((r * math.cos(a), r * math.sin(a), z))
    for k in range(n):
        for j in range(4):
            faces.append((k * 4 + j, k * 4 + (j + 1) % 4, (k + 1) * 4 + (j + 1) % 4, (k + 1) * 4 + j))
    faces += [(3, 2, 1, 0), tuple(n * 4 + j for j in range(4))]
    s = at.mesh(f"prkno{i}", verts, faces, random.choice(woods))
    at.clean(s)
    at.bevel(s, 0.005, 2)
    at.apply_all(s)
    at.smooth(s)
    high.append(s)
for z in (0.05, H - 0.05):  # dna
    lid = at.lathe("dno", [(0, z - 0.012), (R - 0.004, z - 0.012), (R - 0.004, z + 0.012), (0, z + 0.012)], 48, woods[1])
    at.clean(lid)
    high.append(lid)
for z in (0.09, 0.3, H - 0.3, H - 0.09):  # obruče kopírují vyklenutí
    w, prof = 0.024, []
    for dz in (-w, 0, w):
        prof.append((radius(z + dz) + 0.0105, z + dz))
    hoop = at.lathe("obruc", [(radius(z - w) - 0.004, z - w)] + prof + [(radius(z + w) - 0.004, z + w)], 64, iron)
    at.clean(hoop)
    at.bevel(hoop, 0.002, 2)
    at.apply_all(hoop)
    at.smooth(hoop)
    high.append(hoop)
    r = radius(z) + 0.0105
    rivet = at.lathe("nyt", [(0.0095, -0.004), (0.0085, 0.003), (0.005, 0.006), (0, 0.007)], 16, iron)
    a = z * 9
    rivet.location = (r * math.cos(a), r * math.sin(a), z)
    rivet.rotation_euler = (0, math.pi / 2, a)
    at.apply_all(rivet)
    at.smooth(rivet)
    high.append(rivet)

# ---------- 3. jednoduchý model pro hru ----------
steps = 8
profile = [(0, 0.062), (R - 0.02, 0.062), (R - 0.02, 0.0), (radius(0) + 0.004, 0.0)]
profile += [(radius(H * k / steps) + 0.006, H * k / steps) for k in range(1, steps)]
profile += [(radius(H) + 0.004, H), (R - 0.02, H), (R - 0.02, H - 0.062), (0, H - 0.062)]
low = at.lathe("sud_low", profile, 28)
at.clean(low)
at.smooth(low, 50)
at.unwrap(low, margin=0.012)

# ---------- 4. detail se upeče do textur ----------
at.bake(low, high, size=1024, ao_samples=12, folder=out, cage=0.03)
report_high = audit(high)
for o in high:
    o.hide_render = True
    o.hide_set(True)

# ---------- 5. kontrola, náhledy, výstup ----------
report = audit([low])
show(report)
print("podrobný model:", report_high["triangles"], "trojúhelníků,", [i["code"] for i in report_high["issues"]])
at.render_views([low], out, size=(560, 420), samples=12, views=("predek", "shora"))
low.name = low.data.name = "sud"
at.export_glb([low], out / "sud.glb")
print("GLB:", round((out / "sud.glb").stat().st_size / 1e6, 2), "MB")
