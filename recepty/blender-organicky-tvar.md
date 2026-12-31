---
id: blender-organicky-tvar
about: Organický tvar skriptem: hrubé koule, sloučení, tři vrstvy detailu, zjednodušení.
when: skála, socha, zvíře, příšera, houba, organické, sculpt skriptem, remesh, displace, decimate
engine: blender
---
# Organický tvar

Koule přes sebe → jeden povrch → velké, střední a drobné tvary → jednoduchý model → pečení detailu.

```python blender/houba.py
import math, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy, atelier_bl as at

out = at.out_dir(); at.reset(seed=3)
red = at.material("klobouk", "#b3372a", rough=0.45)
cream = at.material("noha", "#e2d6bd", rough=0.85)
white = at.material("tecky", "#f1ece0", rough=0.8)

def layers(o, size, steps):                          # vrstvy šumu: (měřítko, síla)
    for i, (scale, power) in enumerate(steps):
        tex = bpy.data.textures.new(f"{o.name}{i}", "CLOUDS"); tex.noise_scale = scale * size
        at.modifier(o, "DISPLACE", texture=tex, strength=power * size, mid_level=0.5, texture_coords="GLOBAL")

def sculpt(o, voxel, size, steps):
    at.modifier(o, "REMESH", mode="VOXEL", voxel_size=voxel)   # jeden souvislý povrch
    layers(o, size, steps)
    at.modifier(o, "SMOOTH", factor=0.5, iterations=2)
    at.apply_all(o); at.clean(o); at.smooth(o, 60)
    return o

stem = at.lathe("noha", [(0, 0), (0.055, 0), (0.06, 0.02), (0.04, 0.07), (0.033, 0.14), (0.038, 0.2), (0, 0.21)], 48, cream)
cap = at.lathe("klobouk", [(0, 0.165), (0.05, 0.17), (0.115, 0.155), (0.128, 0.165), (0.12, 0.2), (0.09, 0.24), (0.045, 0.262), (0, 0.268)], 64, red)
stem = sculpt(stem, 0.004, 0.1, ((0.9, 0.09), (0.3, 0.04), (0.08, 0.015)))
cap = sculpt(cap, 0.004, 0.25, ((0.8, 0.06), (0.25, 0.02), (0.06, 0.004)))

# tečky dosedají na povrch: paprsek shora najde výšku i sklon
dots, tree = [], bpy.context.evaluated_depsgraph_get()
from mathutils import Vector
for i in range(16):
    a, r = i * 2.4, 0.026 * math.sqrt(i + 0.4)       # sluneční spirála, rovnoměrné rozložení
    hit, point, normal, *_ = cap.ray_cast(Vector((r * math.cos(a), r * math.sin(a), 1)), Vector((0, 0, -1)), depsgraph=tree)
    if not hit:
        continue
    s = 0.013 - 0.0004 * i
    dot = at.lathe(f"tecka{i}", [(0, -0.003), (s, -0.002), (s * 0.8, 0.003), (0, 0.0045)], 16, white)
    dot.location = point; dot.rotation_euler = normal.to_track_quat("Z", "Y").to_euler()
    at.apply_all(dot); at.clean(dot); at.smooth(dot); dots.append(dot)

high = at.join("houba", stem, cap, *dots)
print("podrobný:", len(high.data.polygons))
at.modifier(high, "DECIMATE", ratio=0.12); at.apply_all(high); at.smooth(high, 60)
print("jednoduchý:", len(high.data.polygons))
at.export_glb([high], out / "houba.glb")
```

## Rady
- `voxel_size` = asi 1/60 velikosti tvaru. Poloviční hodnota znamená osmkrát víc práce.
- Síla šumu: velké tvary 5–10 %, střední 2–4 %, drobné do 1,5 %.
- **Skála:** krychle místo koule, velký šum typu `VORONOI`, bez vyhlazení, `at.smooth(o, 25)`.
- **Zvíře:** nejdřív koule pro tělo, hlavu a klouby, spojené kuželi. Nech uživatele potvrdit siluetu, než přidáš detail.
- `DECIMATE` stačí nehybným věcem. Postavu na animaci čeká retopologie (karta `sculpting`).
- Detail, který zjednodušením zmizí, upeč do normálové mapy (karta `uv-a-peceni`).
