# SPDX-License-Identifier: GPL-3.0-or-later
"""Pomocná knihovna pro skripty v Blenderu. Model ji jen importuje, nemění ji.

Vyzkoušeno v Blenderu 4.2 bez okna. Rozdíly verzí 4.2 až 5.x řeší na jednom místě (sekce VERZE).
Osa Z je nahoru, jednotky jsou metry, předek modelu míří na -Y (v glTF pak na +Z, tedy ke kameře).
"""
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

V = bpy.app.version

# ---------------------------------------------------------------- VERZE
EEVEE = "BLENDER_EEVEE" if V >= (5, 0, 0) else "BLENDER_EEVEE_NEXT"  # od 5.0 zase starý název
BOOL_FAST = "FLOAT" if V >= (5, 0, 0) else "FAST"


def _use_nodes(datablock):
    """Od 5.0 jsou uzly zapnuté vždy a use_nodes je zastaralé."""
    if V < (5, 0, 0):
        datablock.use_nodes = True
    return datablock.node_tree


# ---------------------------------------------------------------- ZÁKLAD
def out_dir():
    """Výstupní složka je první argument za `--`."""
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["."]
    path = Path(args[0]).resolve()
    path.mkdir(parents=True, exist_ok=True)
    return path


def reset(seed=1):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    random.seed(seed)
    return scene


def select(*objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]


def material(name, color=(0.8, 0.8, 0.8), rough=0.6, metal=0.0, emission=0.0, alpha=1.0):
    """color je lineární RGB 0–1, nebo hex '#rrggbb' (sRGB, převede se)."""
    if isinstance(color, str):
        c = [int(color.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        color = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    m = bpy.data.materials.new(name)
    p = _use_nodes(m).nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    p.inputs["Alpha"].default_value = alpha
    if emission:
        p.inputs["Emission Color"].default_value = (*color, 1)
        p.inputs["Emission Strength"].default_value = emission
    m.diffuse_color = (*color, 1)
    return m


def mesh(name, verts, faces, mat=None):
    """Objekt přímo z bodů a ploch, bez operátorů (spolehlivé i bez okna)."""
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if mat:
        me.materials.append(mat)
    return o


def lathe(name, profile, segments=32, mat=None):
    """Rotační těleso. profile = [(poloměr, výška), …] odspodu nahoru; poloměr 0 tvar uzavře."""
    verts, faces, rings = [], [], []
    for r, z in profile:
        if r <= 1e-6:
            rings.append([len(verts)])
            verts.append((0, 0, z))
        else:
            rings.append(list(range(len(verts), len(verts) + segments)))
            verts += [(r * math.cos(2 * math.pi * i / segments), r * math.sin(2 * math.pi * i / segments), z) for i in range(segments)]
    for a, b in zip(rings, rings[1:]):
        for i in range(segments):
            j = (i + 1) % segments
            quad = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            faces.append(list(dict.fromkeys(quad)))
    return mesh(name, verts, faces, mat)


def box(name, size, pos=(0, 0, 0), mat=None):
    """Kvádr. size = (šířka x, hloubka y, výška z), pos = střed spodní plochy."""
    x, y, z = size[0] / 2, size[1] / 2, size[2]
    v = [(a * x + pos[0], b * y + pos[1], c * z + pos[2]) for c in (0, 1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    return mesh(name, v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat)


def tube(name, points, radius, mat=None, segments=12, bend=True):
    """Trubka, drát, kabel nebo madlo podél bodů. bend = zakulacené ohyby."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps, cu.resolution_u = "3D", radius, max(1, segments // 4 - 1), True, 8 if bend else 1
    s = cu.splines.new("NURBS" if bend and len(points) > 2 else "POLY")
    s.points.add(len(points) - 1)
    for p, q in zip(s.points, points):
        p.co = (*q, 1)
    if s.type == "NURBS":
        s.use_endpoint_u, s.order_u = True, 3
    t = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(t)
    dg = bpy.context.evaluated_depsgraph_get()
    o = bpy.data.objects.new(name, bpy.data.meshes.new_from_object(t.evaluated_get(dg)))
    bpy.data.objects.remove(t)
    bpy.data.curves.remove(cu)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.clear()
    if mat:
        o.data.materials.append(mat)
    clean(o)
    smooth(o)
    return o


def boolean(o, tool, how="DIFFERENCE"):
    """Řez (DIFFERENCE), spojení do jednoho tělesa (UNION), průnik (INTERSECT). Nástroj zmizí, má přesahovat přes povrch."""
    modifier(o, "BOOLEAN", object=tool, operation=how, solver="EXACT")
    apply_all(o)
    bpy.data.objects.remove(tool)
    clean(o)
    return o


def modifier(o, kind, **values):
    m = o.modifiers.new(kind.title(), kind)
    for k, v in values.items():
        setattr(m, k, v)
    return m


def apply_all(o):
    """Použije modifikátory a měřítko. Dělej to před UV, pečením a exportem."""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    o.modifiers.clear()
    o.data = me
    select(o)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return o


def bevel(o, width=0.02, segments=3, angle=35):
    """Sražené hrany: žádná skutečná hrana není dokonale ostrá, bez lesku na hraně vypadá model jako z počítače."""
    return modifier(o, "BEVEL", width=width, segments=segments, limit_method="ANGLE", angle_limit=math.radians(angle), harden_normals=False)


def smooth(o, angle=40):
    """Hladké stínování, hrany ostřejší než angle zůstanou ostré."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < math.radians(angle)
    bm.to_mesh(o.data)
    bm.free()


def clean(o, dist=0.0001):
    """Sloučí zdvojené body, smaže volné zbytky a srovná normály ven."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=dist)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()


def join(name, *objs):
    select(*objs)
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = o.data.name = name
    return o


def unwrap(o, margin=0.01, angle=60):
    """Automatické UV. Nejdřív apply_all, jinak se ostrůvky roztáhnou."""
    select(o)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=margin, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")


def bounds(objs):
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    return Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)])


# ---------------------------------------------------------------- PEČENÍ TEXTUR
def bake(low, high=(), size=1024, ao_samples=16, folder=None, maps=("color", "rough", "metal", "normal", "ao"), cage=0.03):
    """Upeče PBR mapy na UV objektu low a vrátí nový materiál připravený pro glTF.

    high = podrobné objekty na stejném místě (detail se přenese do normálové mapy). Prázdné = peče se low sám.
    """
    scene = bpy.context.scene
    folder = Path(folder or out_dir())
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"  # grafickou kartu drží jazykový model
    sources = [o for o in high] or [low]
    source_mats = {s.material for o in sources for s in o.material_slots if s.material}
    if not low.material_slots:
        low.data.materials.append(bpy.data.materials.new("docasny"))
    images = {}

    def run(kind, bake_type, colorspace, **kw):
        img = bpy.data.images.new(f"{low.name}_{kind}", size, size, alpha=False)
        img.colorspace_settings.name = colorspace
        temp = []
        for m in {s.material for s in low.material_slots if s.material}:
            tree = _use_nodes(m)
            n = tree.nodes.new("ShaderNodeTexImage")
            n.image = img
            tree.nodes.active = n  # Blender peče do AKTIVNÍHO obrázkového uzlu
            temp.append((tree, n))
        select(low, *(sources if high else ()))
        scene.render.bake.use_selected_to_active = bool(high)
        scene.render.bake.cage_extrusion = cage
        scene.cycles.samples = ao_samples if bake_type == "AO" else 2  # barva a normály šum nemají, stačí vyhladit hrany
        bpy.ops.object.bake(type=bake_type, margin=max(8, size // 128), **kw)
        for tree, n in temp:
            tree.nodes.remove(n)
        img.filepath_raw = str(folder / f"{img.name}.png")
        img.file_format = "PNG"
        img.save()
        images[kind] = img

    def as_emission(socket_name):
        """Kov ani základní barva kovu nemají vlastní pečení: hodnota se dočasně pošle do vyzařování."""
        undo = []
        for m in source_mats:
            tree = _use_nodes(m)
            p = next((n for n in tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            out = next((n for n in tree.nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output), None)
            if not p or not out:
                continue
            em, src = tree.nodes.new("ShaderNodeEmission"), p.inputs[socket_name]
            if src.links:
                tree.links.new(src.links[0].from_socket, em.inputs["Color"])
            else:
                v = src.default_value
                em.inputs["Color"].default_value = tuple(v) if hasattr(v, "__len__") else (v, v, v, 1)
            old = out.inputs["Surface"].links[0].from_socket
            tree.links.new(em.outputs[0], out.inputs["Surface"])
            undo.append((tree, em, old, out))
        return undo

    def restore(undo):
        for tree, em, old, out in undo:
            tree.links.new(old, out.inputs["Surface"])
            tree.nodes.remove(em)

    if "normal" in maps:
        run("normal", "NORMAL", "Non-Color")
    if "ao" in maps:
        run("ao", "AO", "Non-Color")
    for kind, socket, space in (("color", "Base Color", "sRGB"), ("rough", "Roughness", "Non-Color"), ("metal", "Metallic", "Non-Color")):
        if kind in maps:
            undo = as_emission(socket)
            run(kind, "EMIT", space)
            restore(undo)

    m = bpy.data.materials.new(f"{low.name}_pbr")
    tree = _use_nodes(m)
    p = tree.nodes["Principled BSDF"]
    for kind, socket in (("color", "Base Color"), ("rough", "Roughness"), ("metal", "Metallic")):
        if kind in images:
            n = tree.nodes.new("ShaderNodeTexImage")
            n.image = images[kind]
            tree.links.new(n.outputs["Color"], p.inputs[socket])
    if "normal" in images:
        n, nm = tree.nodes.new("ShaderNodeTexImage"), tree.nodes.new("ShaderNodeNormalMap")
        n.image = images["normal"]
        tree.links.new(n.outputs["Color"], nm.inputs["Color"])
        tree.links.new(nm.outputs["Normal"], p.inputs["Normal"])
    if "ao" in images:  # exportér glTF hledá AO ve skupině tohoto jména
        group = bpy.data.node_groups.get("glTF Material Output") or bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
        if not any(i.name == "Occlusion" for i in group.interface.items_tree):
            group.interface.new_socket("Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
        g, n = tree.nodes.new("ShaderNodeGroup"), tree.nodes.new("ShaderNodeTexImage")
        g.node_tree, n.image = group, images["ao"]
        tree.links.new(n.outputs["Color"], g.inputs["Occlusion"])
    low.data.materials.clear()
    low.data.materials.append(m)
    return m


# ---------------------------------------------------------------- NÁHLED A VÝSTUP
def studio(objs, floor=True):
    """Tříbodové světlo a kamera, která sama zarámuje objekty."""
    scene = bpy.context.scene
    low, high = bounds(objs)
    center, radius = (low + high) / 2, max(0.01, (high - low).length / 2)
    if floor:
        f = mesh("_podlaha", [(x * radius * 30 + center.x, y * radius * 30 + center.y, low.z) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], material("_podlaha", (0.32, 0.32, 0.33), 0.9))
        f["helper"] = True
    for name, pos, power, size, col in (("_hlavni", (-1.6, -2.0, 2.4), 260, 1.2, (1, 0.95, 0.88)), ("_vyplnove", (2.4, -1.4, 1.0), 70, 2.5, (0.85, 0.92, 1)), ("_obrysove", (0.8, 2.4, 2.2), 220, 1.0, (1, 1, 1))):
        data = bpy.data.lights.new(name, "AREA")
        data.energy, data.size, data.color = power * radius ** 2, size * radius, col
        o = bpy.data.objects.new(name, data)
        o.location = center + Vector(pos) * radius
        o.rotation_euler = (center - o.location).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(o)
    world = bpy.data.worlds.new("_obloha")
    _use_nodes(world).nodes["Background"].inputs[0].default_value = (0.55, 0.6, 0.68, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.35
    scene.world = world
    cam = bpy.data.objects.new("_kamera", bpy.data.cameras.new("_kamera"))
    cam.data.lens = 60
    cam.data.clip_end = radius * 100
    scene.collection.objects.link(cam)
    scene.camera = cam
    return center, radius


def render_views(objs, folder=None, size=(640, 480), samples=24, views=("predek", "bok", "shora")):
    """Uloží náhledy náhled_<pohled>.png a vrátí jejich cesty."""
    scene, folder = bpy.context.scene, Path(folder or out_dir())
    if "_kamera" not in bpy.data.objects:
        studio(objs)
    low, high = bounds(objs)
    center, radius, cam = (low + high) / 2, (high - low).length / 2, bpy.data.objects["_kamera"]
    scene.render.engine = "CYCLES"
    scene.cycles.device, scene.cycles.samples, scene.cycles.use_denoising = "CPU", samples, True
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.view_settings.view_transform = "AgX"
    dirs = {"predek": (0.45, -1, 0.42), "bok": (1, -0.15, 0.3), "shora": (0.2, -0.45, 1.2), "zezadu": (-0.5, 1, 0.45), "detail": (0.6, -0.8, 0.25)}
    half = math.atan(math.tan(cam.data.angle / 2) * min(1, size[1] / size[0]))
    paths = []
    for v in views:
        side = Vector(dirs[v]).normalized()
        cam.location = center + side * radius / math.sin(half) * (0.5 if v == "detail" else 1.0)
        cam.rotation_euler = (-side).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(folder / f"nahled_{v}.png")
        bpy.ops.render.render(write_still=True)
        paths.append(scene.render.filepath)
    return paths


def export_glb(objs, path):
    """Vyexportuje jen dané objekty: použité modifikátory, osa Y nahoru, textury uvnitř."""
    select(*objs)
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True, export_apply=True, export_yup=True)
    return path


def export_stl(objs, path):
    """Pro 3D tisk: metry se převedou na milimetry, osa Z zůstane nahoru."""
    select(*objs)
    bpy.ops.wm.stl_export(filepath=str(path), export_selected_objects=True, global_scale=1000, apply_modifiers=True)
    return path


def save(path=None):
    """Uloží .blend. Bez cesty do výstupní složky jako scena.blend."""
    p = Path(path) if path else out_dir() / "scena.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(p.with_suffix(".blend")), compress=True)
    return p
