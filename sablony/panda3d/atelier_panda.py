"""Pomůcky Atelieru 3D pro Pandu: tvary, které Panda nemá, a zkouška klávesami. Neměň, jen používej.

import atelier_panda as ap
kmen = ap.cylinder(self.render, 0.2, 2, color=(0.4, 0.27, 0.15), pos=(3, 5, 0))
"""
import math

from panda3d.core import ButtonRegistry, Geom, GeomNode, GeomTriangles, GeomVertexData, GeomVertexFormat, GeomVertexWriter, Material


def mesh(parent, points, faces, color=(0.8, 0.8, 0.8), rough=0.8, metal=0.0, pos=(0, 0, 0), name="tvar"):
    """points: [((x, y, z), (nx, ny, nz)), …], faces: [(a, b, c), …] proti směru hodin při pohledu zvenku."""
    data = GeomVertexData(name, GeomVertexFormat.get_v3n3(), Geom.UH_static)
    data.set_num_rows(len(points))
    vertex, normal = GeomVertexWriter(data, "vertex"), GeomVertexWriter(data, "normal")
    for p, n in points:
        vertex.add_data3(*p)
        normal.add_data3(*n)
    tris = GeomTriangles(Geom.UH_static)
    for f in faces:
        tris.add_vertices(*f)
    geom = Geom(data)
    geom.add_primitive(tris)
    node = GeomNode(name)
    node.add_geom(geom)
    np = parent.attach_new_node(node)
    mat = Material(name)
    mat.set_base_color((*(c ** 2.2 for c in color[:3]), 1))  # Panda chce lineární barvu, jinak vyjde vybledlá
    mat.set_roughness(rough)
    mat.set_metallic(metal)
    np.set_material(mat)
    np.set_pos(*pos)
    return np


def _spin(profile, sides):
    """Rotační tvar kolem osy Z. profile: úseky (r0, z0, nr0, nz0, r1, z1, nr1, nz1) zdola nahoru."""
    points, faces = [], []
    for r0, z0, nr0, nz0, r1, z1, nr1, nz1 in profile:
        base = len(points)
        for i in range(sides + 1):
            c, s = math.cos(2 * math.pi * i / sides), math.sin(2 * math.pi * i / sides)
            points += [((c * r0, s * r0, z0), (c * nr0, s * nr0, nz0)), ((c * r1, s * r1, z1), (c * nr1, s * nr1, nz1))]
        for i in range(sides):
            a = base + 2 * i
            if r0 > 1e-9:
                faces.append((a, a + 2, a + 1))
            if r1 > 1e-9:
                faces.append((a + 2, a + 3, a + 1))
    return points, faces


def cylinder(parent, radius=0.5, height=1.0, top=None, sides=24, name="valec", **look):
    """Válec stojící na z = 0. top = poloměr nahoře (komolý kužel)."""
    top = radius if top is None else top
    long = math.hypot(height, radius - top) or 1
    nr, nz = height / long, (radius - top) / long
    profile = [(0, 0, 0, -1, radius, 0, 0, -1), (radius, 0, nr, nz, top, height, nr, nz)]
    if top > 1e-9:
        profile.append((top, height, 0, 1, 0, height, 0, 1))
    return mesh(parent, *_spin(profile, sides), name=name, **look)


def cone(parent, radius=0.5, height=1.0, sides=24, name="kuzel", **look):
    """Kužel stojící na z = 0, špička nahoru."""
    return cylinder(parent, radius, height, 0, sides, name, **look)


def sphere(parent, radius=0.5, sides=24, name="koule", **look):
    """Koule se středem v počátku. Elipsoid: set_scale(x, y, z)."""
    rings, ring = max(4, sides // 2), []
    for i in range(rings + 1):
        a = -math.pi / 2 + math.pi * i / rings
        ring.append((max(0.0, math.cos(a)) if 0 < i < rings else 0.0, math.sin(a)))
    profile = [(r0 * radius, z0 * radius, r0, z0, r1 * radius, z1 * radius, r1, z1) for (r0, z0), (r1, z1) in zip(ring, ring[1:])]
    return mesh(parent, *_spin(profile, sides), name=name, **look)


def box(parent, x=1.0, y=1.0, z=1.0, name="kvadr", **look):
    """Kvádr stojící na z = 0, střed v x a y."""
    points, faces = [], []
    for axis in range(3):
        for sign in (-1, 1):
            n = [0, 0, 0]
            n[axis] = sign
            u, v = (axis + 1) % 3, (axis + 2) % 3
            base = len(points)
            for du, dv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p = [0, 0, 0]
                p[axis], p[u], p[v] = sign, du * sign, dv
                points.append(((p[0] * x / 2, p[1] * y / 2, (p[2] + 1) * z / 2), tuple(n)))
            faces += [(base, base + 1, base + 2), (base, base + 2, base + 3)]
    return mesh(parent, points, faces, name=name, **look)


def press(game, plan, fps=30):
    """Zkouška skutečnými jmény kláves, "arrow_up:60,r:1" = podrž na tolik snímků. Vypíše, co se pohnulo."""
    from panda3d.core import ClockObject

    clock = game.clock
    clock.mode, clock.dt = ClockObject.M_non_real_time, 1 / fps
    places = lambda: {n.get_name(): n.get_pos(game.render) for n in game.render.get_children() if not n.is_hidden()}
    for item in plan.split(","):
        key, _, frames = item.strip().partition(":")
        fixed = key.lower().replace("-", "_").replace("arrowup", "arrow_up").replace("arrowdown", "arrow_down").replace("arrowleft", "arrow_left").replace("arrowright", "arrow_right")
        if ButtonRegistry.ptr().find_button(key).get_name() in ("none", ""):
            raise SystemExit(f"UNKNOWN_KEY: klávesa {key} v Pandě není" + (f", je to {fixed}." if fixed != key else ". Jména: arrow_up, space, enter, a, r."))
        if not game.is_accepting(key):
            heard = ", ".join(sorted(e for e in game.get_all_accepting() if not e.endswith("-up") and len(e) < 14))
            raise SystemExit(f"KEY_DEAD: klávesu {key} hra neposlouchá. Poslouchá: {heard}.")
        before = places()
        game.messenger.send(key)
        for _ in range(int(frames or 30)):
            game.task_mgr.step()
        game.messenger.send(key + "-up")
        game.task_mgr.step()
        after = places()
        moved = [f"{n} {(after[n] - before[n]).length():.2f} m" for n in after if n in before and (after[n] - before[n]).length() > 0.02 and n != "camera"]
        gone, new = [n for n in before if n not in after], [n for n in after if n not in before]
        print(f"klávesa {key}: " + ("; ".join(filter(None, ["pohnulo se " + ", ".join(moved[:8]) if moved else "", "zmizelo " + ", ".join(gone[:8]) if gone else "", "objevilo se " + ", ".join(new[:8]) if new else ""])) or "nic se nepohnulo"))
