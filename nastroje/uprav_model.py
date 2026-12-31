# SPDX-License-Identifier: GPL-3.0-or-later
"""Kontrola a úpravy hotových modelů: načtení, zjednodušení, UV, pečení, zmenšení, převod, vhodnost pro tisk.

Spouští blender_beh.py. Původní soubor se nikdy nepřepíše. ValueError = chyba v zadání, text jde rovnou modelu.
"""
import os
import random

import atelier_bl as at
import bmesh
import bpy
from audit_blend import lost_in_glb
from mathutils.bvhtree import BVHTree


# ---------------------------------------------------------------- načtení
def load(path, fresh=True):
    """Načte soubor a vrátí jeho viditelné objekty se sítí."""
    ext = os.path.splitext(path)[1].lower()
    if fresh and ext != ".blend":
        bpy.ops.wm.read_factory_settings(use_empty=True)
    before = set(bpy.data.objects)
    if ext == ".blend" and fresh:
        bpy.ops.wm.open_mainfile(filepath=path, load_ui=False, use_scripts=False)
        before = set()
    elif ext == ".blend":
        with bpy.data.libraries.load(path) as (src, dst):
            dst.objects = src.objects
        for o in dst.objects:
            if o:
                bpy.context.scene.collection.objects.link(o)
    elif ext in (".glb", ".gltf"):
        bpy.ops.import_scene.gltf(filepath=path)
    elif ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=path)
    elif ext == ".obj":
        bpy.ops.wm.obj_import(filepath=path)
    elif ext == ".stl":
        bpy.ops.wm.stl_import(filepath=path, global_scale=0.001)  # čísla v STL jsou milimetry
    elif ext == ".ply":
        bpy.ops.wm.ply_import(filepath=path)
    bpy.context.view_layer.update()
    objs = [o for o in bpy.data.objects if o not in before and o.type == "MESH" and o.name in bpy.context.view_layer.objects and not o.hide_render and not o.name.startswith("_") and not o.get("helper") and not any(c.name.startswith("glTF_not_exported") for c in o.users_collection)]
    if not objs:
        raise ValueError(f"V souboru {os.path.basename(path)} není žádný viditelný model.")
    return objs


def solo(objs, name):
    """Samostatná kopie všeho v jednom objektu, s použitými modifikátory a otočením."""
    copies = []
    dg = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        me.transform(o.matrix_world)
        if o.matrix_world.determinant() < 0:
            me.flip_normals()
        c = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(c)
        copies.append(c)
    one = at.join(name, *copies) if len(copies) > 1 else copies[0]
    one.name = one.data.name = name
    return one


def triangles(o):
    o.data.calc_loop_triangles()
    return len(o.data.loop_triangles)


def weld(o):
    """Model z GLB má na švech body zdvojené, zjednodušení by ho podél nich roztrhlo."""
    at.clean(o, max((v.co.length for v in o.data.vertices), default=0) * 1e-5)


# ---------------------------------------------------------------- úpravy
def lowpoly(o, target):
    """Zmenší počet trojúhelníků a vrátí největší odchylku od původního povrchu v metrech."""
    weld(o)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    tree, points = BVHTree.FromBMesh(bm), [v.co.copy() for v in bm.verts]
    bm.free()
    for _ in range(4):
        now = triangles(o)
        if now <= target * 1.02:
            break
        at.modifier(o, "DECIMATE", ratio=target / now, use_collapse_triangulate=True)
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        o.modifiers.clear()
        o.data = me
    if o.data.has_custom_normals:
        at.select(o)
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    at.smooth(o, 45)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    after = BVHTree.FromBMesh(bm)
    step = max(1, len(points) // 4000)
    far = max([after.find_nearest(p)[3] or 0 for p in points[::step]] + [tree.find_nearest(v.co)[3] or 0 for v in bm.verts], default=0)
    bm.free()
    return far


def shrink(limit):
    n = 0
    for i in bpy.data.images:
        w, h = i.size
        if max(w, h) > limit and i.has_data or max(w, h) > limit:
            k = limit / max(w, h)
            i.scale(max(1, round(w * k)), max(1, round(h * k)))
            n += 1
    return n


# ---------------------------------------------------------------- 3D tisk
def printing(objs):
    """Měří v milimetrech: uzavřenost, tělesa, stěny, převisy, podstava."""
    issues, one = [], solo(objs, "_tisk")
    weld(one)

    def add(level, code, text, hint):
        issues.append({"level": level, "code": code, "text": text, "hint": hint})

    bm = bmesh.new()
    bm.from_mesh(one.data)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.faces.ensure_lookup_table()
    bm.normal_update()
    opened, multi = sum(len(e.link_faces) < 2 for e in bm.edges), sum(len(e.link_faces) > 2 for e in bm.edges)
    if opened or multi:
        add("error", "PRINT_OPEN", f"Povrch není uzavřený: {opened} volných hran, {multi} hran sdílí víc ploch.", "Zavři díry a dej plochám tloušťku: at.modifier(o, 'SOLIDIFY', thickness=0.002), nebo tvar slož z uzavřených těles.")
    elif bm.calc_volume(signed=True) < 0:
        add("error", "FLIPPED_NORMALS", "Povrch je naruby.", "at.clean(o)")
    # samostatná tělesa
    left, bodies = set(bm.faces), []
    while left:
        todo, body = [left.pop()], []
        while todo:
            f = todo.pop()
            body.append(f)
            for e in f.edges:
                for g in e.link_faces:
                    if g in left:
                        left.discard(g)
                        todo.append(g)
        bodies.append(body)
    if len(bodies) > 1:
        add("warning", "PRINT_PARTS", f"Je to {len(bodies)} samostatných těles, ne jedno.", "Prolínající se díly spoj: at.boolean(a, b, 'UNION'). Když se mají tisknout zvlášť, ulož každý do svého STL.")
    low = min((v.co.z for v in bm.verts), default=0)
    high = [max((v.co[i] for v in bm.verts), default=0) - min((v.co[i] for v in bm.verts), default=0) for i in range(3)]
    area = sum(f.calc_area() for f in bm.faces) or 1
    # tloušťka: z plochy dovnitř k protější stěně
    tree, rng = BVHTree.FromBMesh(bm), random.Random(1)
    faces = rng.choices(bm.faces, weights=[f.calc_area() for f in bm.faces], k=1500) if area > 1e-12 else []
    thin, least, spot = 0, 1e9, None
    for f in faces:
        a, b, c = (v.co for v in f.verts)
        u, w = rng.random(), rng.random()
        u, w = (1 - u, 1 - w) if u + w > 1 else (u, w)
        p = a + (b - a) * u + (c - a) * w
        hit = tree.ray_cast(p - f.normal * 1e-6, -f.normal)
        if hit[0] and hit[1].dot(f.normal) < -0.5:
            t = hit[3] * 1000
            thin += t < 1.2
            if t < least:
                least, spot = t, p.copy()
    if thin > len(faces) * 0.01:
        add("warning", "PRINT_THIN", f"Nejtenčí stěna má {least:.2f} mm u [{', '.join(f'{v * 1000:.0f}' for v in spot)}] mm, tenkých je {100 * thin / len(faces):.0f} % povrchu.", "Pro trysku 0,4 mm aspoň 1,2 mm, namáhané místo 2–3 mm.")
    over = sum(f.calc_area() for f in bm.faces if f.normal.z < -0.72 and f.calc_center_median().z > low + 0.0004)
    if over > area * 0.02:
        add("warning", "PRINT_OVERHANG", f"{100 * over / area:.0f} % povrchu visí ve vzduchu a potřebuje podpěry.", "Otoč model, hranu zespodu sraž na 45°, nebo to uživateli napiš: tisk s podpěrami.")
    base = sum(f.calc_area() for f in bm.faces if f.normal.z < -0.99 and f.calc_center_median().z < low + 0.0002)
    if base < min(high[0] * high[1] * 0.08, 4e-4):
        add("warning", "PRINT_NO_BASE", f"Dole je jen {base * 1e6:.0f} mm² rovné plochy, model se od podložky utrhne.", "Polož ho na největší rovnou stranu, nebo spodek seřízni.")
    if max(high) > 0.22 or max(high) < 0.004:
        add("warning", "PRINT_SIZE", f"Největší rozměr je {max(high) * 1000:.4g} mm.", "Běžná podložka má 220 mm. Jednotky ve skriptu jsou metry: 80 mm = 0.08.")
    volume = abs(bm.calc_volume(signed=True))
    bm.free()
    bpy.data.objects.remove(one)
    return {"size_mm": [round(v * 1000, 1) for v in high], "volume_cm3": round(volume * 1e6, 2), "bodies": len(bodies), "wall_mm": round(least, 2) if spot else None, "issues": issues}


# ---------------------------------------------------------------- úloha
def work(job, result, measure, preview, shown):
    path, action = job["path"], job["mode"]
    objs = load(path)
    imported = not path.lower().endswith(".blend")
    if action == "check":
        measure(objs, result, weld=imported, game=not job.get("print"))
        skip = {"SCALE_NOT_APPLIED"} if imported else set()  # měřítko přidává samo načtení
        if job.get("print") or path.lower().endswith((".stl", ".ply")):
            skip.add("NO_MATERIAL")
        result["audit"]["issues"] = [i for i in result["audit"]["issues"] if i["code"] not in skip]
        if job.get("print"):
            result["printing"] = printing(objs)
        if path.lower().endswith(".glb"):
            result["glb"] = path
        return preview(objs, job, result)

    name, note, target = os.path.splitext(os.path.basename(path))[0], result.setdefault("notes", []), job["target"]
    result["before"] = sum(triangles(o) for o in objs)
    out = objs
    if action == "lowpoly":
        goal = job.get("triangles") or max(12, result["before"] // 4)
        if result["before"] <= goal:
            raise ValueError(f"Model má jen {result['before']} trojúhelníků, na {goal} není co zmenšovat.")
        far = 0
        out = []
        for o in objs:
            label, o.name = o.name, o.name + "_puvodni"
            c = solo([o], label)
            far = max(far, lowpoly(c, max(12, goal * triangles(c) / result["before"])))
            out.append(c)
        size = max(at.bounds(objs)[1] - at.bounds(objs)[0])
        note.append(f"největší odchylka od původního tvaru {far * 100:.2g} cm ({100 * far / size:.1f} % velikosti)")
    elif action == "unwrap":
        out = []
        for o in objs:
            label, o.name = o.name, o.name + "_puvodni"
            out.append(solo([o], label))
        for o in out:
            weld(o)
            at.unwrap(o, margin=job.get("margin") or 0.01)
    elif action == "bake":
        extra = job.get("high")
        sources = load(extra, fresh=False) if extra else objs
        low = solo(objs, name + "_low")
        if not extra:
            goal = job.get("triangles") or max(300, min(5000, result["before"] // 6))
            if triangles(low) > goal:
                lowpoly(low, goal)
            at.unwrap(low, margin=0.012)
        elif not low.data.uv_layers:
            weld(low)
            at.unwrap(low, margin=0.012)
        result["before"] = sum(triangles(o) for o in sources)
        glow = [m.name for o in sources for s in o.material_slots if (m := s.material) and m.node_tree for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED" and (n.inputs["Emission Strength"].default_value > 0 and max(n.inputs["Emission Color"].default_value[:3]) > 0.01 or n.inputs["Alpha"].default_value < 0.99)]
        if glow:
            note.append(f"záře a průhlednost se nepečou, chybí u: {', '.join(sorted(set(glow))[:4])}")
        size = (at.bounds(sources)[1] - at.bounds(sources)[0]).length
        for o in objs if extra else []:  # předloha leží těsně kolem podrobného modelu a zastínila by ho
            o.hide_render = True
        at.bake(low, sources, size=job.get("texture_size") or 1024, ao_samples=16, folder=job["temp"], cage=size * 0.025)
        for o in {*objs, *sources}:
            o.hide_render = True
        out = [low]
    elif action == "compress":
        n = shrink(job.get("texture_size") or 1024)
        note.append(f"zmenšených obrázků: {n}, textury jsou WebP" if bpy.data.images else "model nemá obrázky, zmenšit jde jen přes lowpoly")
    for o in out:  # co se do GLB nevejde, ať zazní hned
        for s in o.material_slots:
            if s.material and target.endswith(".glb") and lost_in_glb(s.material):
                note.append(f"materiál {s.material.name} je z uzlů a do GLB se nepřenese, použij action='bake'")
    if len(out) == 1 and action != "convert":
        out[0].name = out[0].data.name = name

    tmp, ext = os.path.join(job["temp"], "vysledek" + os.path.splitext(target)[1]), os.path.splitext(target)[1]
    if ext == ".stl":
        at.export_stl(out, tmp)
    elif ext == ".obj":
        at.select(*out)
        bpy.ops.wm.obj_export(filepath=tmp, export_selected_objects=True, export_materials=False)
    elif ext == ".fbx":
        at.select(*out)
        bpy.ops.export_scene.fbx(filepath=tmp, use_selection=True, path_mode="COPY", embed_textures=True)
    elif action == "compress":
        at.select(*out)
        bpy.ops.export_scene.gltf(filepath=tmp, export_format="GLB", use_selection=True, export_apply=True, export_yup=True, export_image_format="WEBP", export_image_quality=85)
    else:
        at.export_glb(out, tmp)
    measure(out, result, weld=imported or action != "convert", game=ext != ".stl")
    result["target"] = tmp
    if ext == ".glb":
        result["glb"] = tmp
    else:
        preview(out, job, result)
