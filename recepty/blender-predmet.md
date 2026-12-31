---
id: blender-predmet
about: Předmět v Blenderu skriptem od začátku po GLB: stolní lampa.
when: vymodeluj, model, předmět, nábytek, lampa, blender skript, prop, GLB, tisk
engine: blender
---
# Předmět v Blenderu

## Postup
1. Napiš si rozměry a seznam dílů. 2. Hrubé tvary. 3. Hrany. 4. Materiály. 5. Kontrola a náhled. 6. Export.

```python blender/lampa.py
import math, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import atelier_bl as at

out = at.out_dir(); at.reset(seed=1)
metal = at.material("lak", "#2f5d62", rough=0.35)
brass = at.material("mosaz", "#d0a04f", rough=0.25, metal=1.0)
bulb = at.material("zarovka", "#fff1d0", rough=0.4, emission=4.0)
cord = at.material("kabel", "#222326", rough=0.9)

def finish(o, width=0.002):
    at.clean(o); at.bevel(o, width, 3); at.apply_all(o); at.smooth(o); return o

def rod(name, a, b, r, mat):                         # tyč mezi dvěma body
    from mathutils import Vector
    a, b = Vector(a), Vector(b); o = at.lathe(name, [(0, 0), (r, 0), (r, (b - a).length), (0, (b - a).length)], 24, mat)
    o.location = a; o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler(); return finish(o, 0.0008)

def ball(name, p, r, mat):                           # kloub
    o = at.lathe(name, [(r * math.sin(math.pi * k / 12), -r * math.cos(math.pi * k / 12)) for k in range(13)], 32, mat)
    o.location = p; at.clean(o); at.apply_all(o); at.smooth(o); return o

base = finish(at.lathe("podstavec", [(0, 0), (0.085, 0), (0.085, 0.012), (0.03, 0.022), (0.016, 0.035), (0, 0.035)], 64, metal))
elbow, head = (0, 0.10, 0.25), (0, -0.07, 0.42)      # díly se v kloubech prolínají
parts = [base, rod("rameno1", (0, 0, 0.025), elbow, 0.006, brass), rod("rameno2", elbow, head, 0.006, brass),
         ball("kloub", elbow, 0.014, metal), ball("hlavice", head, 0.016, metal)]

# stínidlo: stěna má tloušťku, proto profil vede ven i dovnitř
shade = at.lathe("stinidlo", [(0.017, 0.0), (0.03, -0.01), (0.085, -0.10), (0.083, -0.1005), (0.028, -0.0125), (0.015, -0.003), (0.017, 0.0)], 64, metal)
light = at.lathe("zarovka", [(0, -0.005), (0.012, -0.01), (0.014, -0.03), (0.026, -0.055), (0.022, -0.075), (0, -0.084)], 32, bulb)
for o in (shade, light):
    o.location = head; o.rotation_euler = (math.radians(-28), 0, 0)
    at.clean(o); at.apply_all(o); at.smooth(o); parts.append(o)

points = [(0, 0.07, 0.008), (0.02, 0.13, 0.004), (0.07, 0.17, 0.004), (0.15, 0.16, 0.004)]  # kabel leží na stole
parts += [rod(f"kabel{i}", a, b, 0.0035, cord) for i, (a, b) in enumerate(zip(points, points[1:]))]
parts += [ball(f"kabel-ohyb{i}", p, 0.0035, cord) for i, p in enumerate(points[1:-1])]

lamp = at.join("lampa", *parts)
at.export_glb([lamp], out / "lampa.glb"); at.save(out / "lampa.blend")
```
Ulož jako `blender/<jméno>.py` a zavolej `run_blender` se `script`. Obrázek i míry přijdou v odpovědi.

## Rady
- Kulaté věci přes `at.lathe`, hranaté přes `at.mesh` a `at.bevel`. Operátory `bpy.ops.mesh.primitive_*` fungují, ale hůř se řídí.
- Stěny (hrnek, stínidlo, krabice) mají mít tloušťku. Jinak je model zevnitř průhledný.
- Díly spojuj s malým přesahem. Mezera 1 mm je na náhledu vidět.
- Když náhled sedí, teprve přidej detail: šrouby, spáry, nápisy.
- Pro 3D tisk musí být tvar uzavřený a z jednoho kusu: `REMESH` nebo boolean sjednocení, stěna aspoň 1,2 mm, export STL v milimetrech.
