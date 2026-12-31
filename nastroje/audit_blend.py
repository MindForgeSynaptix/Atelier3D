# SPDX-License-Identifier: GPL-3.0-or-later
"""Kontrola modelů v Blenderu: měřené údaje a problémy s návodem k opravě. Referenční jádro `check_model`.

Ze skriptu:      from audit_blend import audit; print(audit([objekt, …]))
Nad souborem:    blender -b --factory-startup model.blend --python-exit-code 1 -P audit_blend.py
                 blender -b --factory-startup --python-exit-code 1 -P audit_blend.py -- model.glb
"""
import json
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def lost_in_glb(mat):
    """Které vstupy materiálu do GLB neprojdou: visí na uzlech místo na obrázku nebo čísle."""
    p = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if mat.node_tree else None
    if not p:
        return ["celý materiál (chybí Principled BSDF)"] if mat.node_tree else []
    fine = {"TEX_IMAGE", "NORMAL_MAP", "SEPARATE_COLOR", "SEPRGB", "VERTEX_COLOR", "ATTRIBUTE", "RGB", "VALUE", "MIX", "MATH"}
    names = {"Base Color": "barva", "Roughness": "drsnost", "Metallic": "kov", "Normal": "hrbolky"}
    return [names[k] for k in names if k in p.inputs and p.inputs[k].links and p.inputs[k].links[0].from_node.type not in fine]


def audit(objs=None, game=True, weld=False):
    """weld = nejdřív sloučit body na švech; model načtený z GLB má jinak každou hranu otevřenou."""
    scene = bpy.context.scene
    objs = [o for o in (objs or scene.objects) if o.type == "MESH" and not o.name.startswith("_") and not o.get("helper")]
    issues, rows, total, unbaked = [], [], 0, set()
    dg = bpy.context.evaluated_depsgraph_get()

    def add(level, code, text, hint):
        issues.append({"level": level, "code": code, "text": text, "hint": hint})

    if not objs:
        add("error", "EMPTY_SCENE", "Ve scéně není žádný model.", "Objekt se nevytvořil nebo není připojený ke kolekci.")
    trees = {}
    for o in objs:
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        me.calc_loop_triangles()
        tris, total = len(me.loop_triangles), total + len(me.loop_triangles)
        bm = bmesh.new()
        bm.from_mesh(me)
        size = o.dimensions
        big = max(size) or 1
        if weld:
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=max(v.co.length for v in bm.verts) * 1e-5 if bm.verts else 0)
        open_edges = sum(1 for e in bm.edges if len(e.link_faces) == 1)
        multi = sum(1 for e in bm.edges if len(e.link_faces) > 2)
        loose = sum(1 for v in bm.verts if not v.link_faces)
        zero = sum(1 for f in bm.faces if f.calc_area() < 1e-10)
        ngons = sum(1 for f in bm.faces if len(f.verts) > 4)
        doubles = len(bm.verts) - len({tuple(round(c / big, 5) for c in v.co) for v in bm.verts})
        # normály: u uzavřeného tvaru musí být objem kladný
        flipped = open_edges == 0 and multi == 0 and bm.calc_volume(signed=True) < 0
        smooth_share = sum(f.smooth for f in bm.faces) / max(1, len(bm.faces))
        world = [o.matrix_world @ v.co for v in bm.verts]
        trees[o.name] = (BVHTree.FromPolygons(world, [[v.index for v in f.verts] for f in bm.faces]) if bm.faces else None, world)
        bm.free()
        images = []
        for s in o.material_slots:
            if s.material and s.material.node_tree:
                for n in s.material.node_tree.nodes:
                    if n.type == "TEX_IMAGE" and n.image:
                        images.append(n)
        n = o.name
        if not tris:
            add("error", "EMPTY_MESH", f"{n} nemá žádné plochy.", "Zkontroluj, jestli boolean nebo modifikátor nesmazal celý tvar.")
        if any(s <= 0 for s in o.scale):
            add("error", "NEGATIVE_SCALE", f"{n} má záporné nebo nulové měřítko, normály budou obrácené.", "Zrcadli modifikátorem Mirror, pak apply_all().")
        elif max(o.scale) / min(o.scale) > 1.001 or abs(o.scale[0] - 1) > 0.001:
            add("warning", "SCALE_NOT_APPLIED", f"{n} má měřítko {tuple(round(s, 3) for s in o.scale)}.", "Zavolej apply_all(); bez toho se pokazí zkosení, UV i pečení.")
        if multi:
            add("warning", "NON_MANIFOLD", f"{n}: {multi} hran sdílí víc než dvě plochy.", "Smaž vnitřní plochy, nebo sjednoť tvary (boolean union, remesh).")
        if loose:
            add("warning", "LOOSE_VERTS", f"{n}: {loose} volných bodů.", "clean(o)")
        if doubles > len(me.vertices) * 0.01 + 2 and not o.name.endswith("_low"):
            add("info", "DOUBLE_VERTS", f"{n}: asi {doubles} zdvojených bodů.", "clean(o); u modelu načteného z GLB je to běžné (švy UV a ostré hrany).")
        if zero:
            add("warning", "ZERO_FACES", f"{n}: {zero} ploch s nulovým obsahem.", "clean(o) s větší vzdáleností")
        if flipped:
            add("error", "FLIPPED_NORMALS", f"{n} má normály dovnitř.", "clean(o) je srovná (recalc_face_normals).")
        if not o.material_slots or not any(s.material for s in o.material_slots):
            add("warning", "NO_MATERIAL", f"{n} nemá materiál.", "o.data.materials.append(material(...))")
        for m in {s.material for s in o.material_slots if s.material}:
            lost = lost_in_glb(m)
            if lost and game and m.name not in unbaked:
                unbaked.add(m.name)
                add("warning", "NOT_BAKED", f"{n}: materiál {m.name} má z uzlů {', '.join(lost)}. Do GLB se to nepřenese, na webu bude jednobarevný.", "Upeč ho do obrázků: process_model action='bake', nebo at.bake(low, high) ve skriptu.")
        if images and not me.uv_layers:
            add("error", "NO_UV", f"{n} má texturu, ale nemá UV.", "apply_all(o); unwrap(o)")
        for t in images:
            data = any(l.to_socket.name in ("Roughness", "Metallic", "Normal", "Color") and (l.to_node.type in ("NORMAL_MAP", "BUMP") or l.to_socket.name in ("Roughness", "Metallic")) for l in t.outputs["Color"].links)
            if data and t.image.colorspace_settings.name == "sRGB":
                add("warning", "COLORSPACE", f"{n}: datová textura {t.image.name} je v sRGB.", "image.colorspace_settings.name = 'Non-Color'")
        if smooth_share == 0 and tris > 600:
            add("info", "FLAT_SHADING", f"{n} je celý hranatě stínovaný.", "smooth(o, 40), pokud to není záměr (low-poly styl).")
        if big > 200 or big < 0.005:
            add("warning", "STRANGE_SIZE", f"{n} měří {big:.3g} m.", "Jednotky jsou metry. Zkontroluj, jestli nejde o centimetry.")
        if game and tris > 100_000:
            add("warning", "TOO_MANY_TRIS", f"{n}: {tris} trojúhelníků.", "Udělej jednodušší verzi a detail upeč do normálové mapy: bake(low, high=[...]).")
        rows.append({"name": n, "size_m": [round(s, 3) for s in size], "tris": tris, "ngons": ngons, "open_edges": open_edges, "materials": len(o.material_slots), "images": len({t.image.name for t in images}), "uv": len(me.uv_layers)})
        ev.to_mesh_clear()

    # díly bez kontaktu: nejbližší vzdálenost povrchů
    names = [o.name for o in objs if trees[o.name][0]]
    if 1 < len(names) <= 60:
        spots = {k: trees[k][1][:: max(1, len(trees[k][1]) // 400)] for k in names}
        span = max((max(p[i] for p in sum(spots.values(), [])) - min(p[i] for p in sum(spots.values(), [])) for i in range(3)), default=1)

        def distance(a, b):
            if trees[a][0].overlap(trees[b][0]):
                return 0.0
            ds = [trees[y][0].find_nearest(p)[3] for x, y in ((a, b), (b, a)) for p in spots[x]]
            return min((d for d in ds if d is not None), default=float("inf"))

        ground = min(p.z for k in names for p in trees[k][1])
        for a in names:
            gap = min(distance(a, b) for b in names if b != a)
            above = min(p.z for p in trees[a][1]) - ground
            if gap > span * 0.004 and above > span * 0.004:
                add("warning", "DETACHED_PART", f"{a} se ničeho nedotýká, nejbližší díl je {gap:.3f} m daleko.", "Přisuň ho tak, aby se díly prolínaly o 1–3 % velikosti.")
    order = {"error": 0, "warning": 1, "info": 2}
    issues.sort(key=lambda i: order[i["level"]])
    return {"ok": not any(i["level"] == "error" for i in issues), "blender": bpy.app.version_string, "triangles": total, "objects": rows, "issues": issues}


def show(report):
    print(f"\n{'V POŘÁDKU' if report['ok'] else 'CHYBY'} | trojúhelníků {report['triangles']} | objektů {len(report['objects'])}")
    for r in report["objects"][:20]:
        print(f"  {r['name']}: {' × '.join(map(str, r['size_m']))} m, {r['tris']} troj., materiálů {r['materials']}, textur {r['images']}, UV {r['uv']}")
    for i, x in enumerate(report["issues"][:12], 1):
        print(f"{i}. [{x['level']}] {x['code']}: {x['text']}\n   → {x['hint']}")


if __name__ == "__main__":
    extra = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if extra and extra[0].lower().endswith((".glb", ".gltf")):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=extra[0])
    result = audit()
    print(json.dumps(result, ensure_ascii=False)) if "--json" in extra else show(result)
