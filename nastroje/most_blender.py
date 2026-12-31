# SPDX-License-Identifier: GPL-3.0-or-later
"""Most do otevřeného Blenderu: Golem i uživatel pracují nad stejnou scénou. Spouští ho src/live.ts.

S oknem:   blender --disable-autoexec -P most_blender.py -- <složka projektu> [soubor]
Bez okna:  blender -b --factory-startup -P most_blender.py -- <složka projektu> [soubor]     (testy)

Poslouchá jen na 127.0.0.1, port i jednorázový klíč zapíše do <projekt>/.atelier/most.json.
POST /run  {"code", "label"}   spustí skript v hlavním vlákně, celý jde vrátit jedním Ctrl+Z
POST /look                     co ve scéně je, co uživatel od minula změnil, a tvary jako GLB
POST /stop                     ukončí most, Blender nechá běžet
"""
import contextlib
import hmac
import io
import json
import os
import queue
import secrets
import sys
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

sys.dont_write_bytecode = True
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

sys.path.insert(0, os.path.dirname(os.path.realpath(__file__)))
from blender_hlidka import Blocked, Guard, at, explain, look_over  # noqa: E402

ARGS = sys.argv[sys.argv.index("--") + 1:]
PROJECT, WINDOW = os.path.realpath(ARGS[0]), not bpy.app.background
KEEP = os.path.join(PROJECT, ".atelier", "zive")
OUT = os.path.join(PROJECT, "assets" if os.path.exists(os.path.join(PROJECT, "index.html")) else "out")
TOKEN, JOBS = secrets.token_urlsafe(24), queue.Queue()
STATE = {"run": True, "step": 0, "seen": {}}
SPACE = {"__name__": "atelier", "bpy": bpy, "at": at}  # proměnné přežijí mezi kroky
os.makedirs(KEEP, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
SPLASH = bpy.context.preferences.view.show_splash  # uvítací okno by zakrylo model
bpy.context.preferences.view.show_splash = False
GUARD = Guard({"project": PROJECT, "temp": KEEP, "out": OUT})


@contextlib.contextmanager
def view():
    """Skript z časovače nemá okno ani pohled a většina operátorů by odmítla běžet."""
    win = next((w for w in bpy.context.window_manager.windows if any(a.type == "VIEW_3D" for a in w.screen.areas)), None) if WINDOW else None
    if not win:
        yield None
        return
    area = max((a for a in win.screen.areas if a.type == "VIEW_3D"), key=lambda a: a.width * a.height)
    with bpy.context.temp_override(window=win, area=area, region=next(r for r in area.regions if r.type == "WINDOW")):
        yield area


def record():
    """Otisk scény: podle rozdílu dvou otisků se pozná, co kdo změnil."""
    bpy.context.view_layer.update()
    out = {}
    for o in bpy.context.scene.objects:
        m = o.matrix_world
        out[o.name] = {"type": o.type, "at": [round(v, 3) for v in m.translation], "turn": [round(v, 3) for v in m.to_euler()], "size": [round(v, 3) for v in o.dimensions],
                       "points": len(o.data.vertices) if o.type == "MESH" else 0, "shape": round(sum(sum(v.co) * (i % 7 + 1) for i, v in enumerate(o.data.vertices[:4000])), 3) if o.type == "MESH" else 0,
                       "look": [s.material.name + str([round(c, 2) for c in s.material.diffuse_color]) if s.material else "" for s in o.material_slots], "hidden": o.hide_get()}
    return out


def difference(a, b):
    say, names = [], {"at": "poloha", "turn": "otočení", "size": "velikost", "points": "tvar", "shape": "tvar", "look": "materiál", "hidden": "viditelnost"}
    say += [f"přibylo {n}" for n in b if n not in a] + [f"zmizelo {n}" for n in a if n not in b]
    for n in b:
        what = list(dict.fromkeys(names[k] for k in names if n in a and a[n][k] != b[n][k]))
        if what:
            say.append(f"{n}: {', '.join(what)}")
    return say[:30]


def listing():
    out = []
    for o in list(bpy.context.scene.objects)[:60]:  # střed, ne počátek: díly z at.* mají počátek v nule
        c = [sum((o.matrix_world @ Vector(p))[i] for p in o.bound_box) / 8 for i in range(3)]
        out.append({"name": o.name, "type": o.type, "at": [round(v, 3) + 0.0 for v in c], "size": [round(v, 3) for v in o.dimensions], "points": len(o.data.vertices) if o.type == "MESH" else 0})
    return out


@contextlib.contextmanager
def object_mode():
    """Uživatel může být v úpravě sítě. Na chvíli se z ní vystoupí a zase se vrátí."""
    o = bpy.context.view_layer.objects.active
    mode, name = (o.mode, o.name) if o else ("OBJECT", "")
    if mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    try:
        yield
    finally:
        o = bpy.context.scene.objects.get(name)
        if mode != "OBJECT" and o and o.mode == "OBJECT":
            with contextlib.suppress(RuntimeError):
                bpy.context.view_layer.objects.active = o
                bpy.ops.object.mode_set(mode=mode)


@contextlib.contextmanager
def selection():
    chosen, active = [o.name for o in bpy.context.view_layer.objects if o.select_get()], bpy.context.view_layer.objects.active
    name = active.name if active else ""
    try:
        yield
    finally:
        for o in bpy.context.view_layer.objects:
            o.select_set(o.name in chosen)
        bpy.context.view_layer.objects.active = bpy.context.view_layer.objects.get(name)


def backup(name):
    """Kopie scény vedle, na uživatelův soubor se nesahá. Velkou scénu by ukládání zdržovalo."""
    if sum(len(m.vertices) for m in bpy.data.meshes) < 1_500_000:
        with contextlib.suppress(RuntimeError):
            bpy.ops.wm.save_as_mainfile(filepath=os.path.join(KEEP, name), copy=True, compress=True, check_existing=False)


def run(code, label="skript"):
    STATE["step"] += 1
    n, path = STATE["step"], os.path.join(KEEP, f"krok-{STATE['step']:03d}.py")
    with open(path, "w", encoding="utf-8") as f:
        f.write(code)
    bad = look_over(path)
    if bad:
        raise Blocked(f"řádek {bad[0]}: {bad[2]}")
    said, old = io.StringIO(), os.getcwd()
    with view(), object_mode():
        before = record()
        user = difference(STATE["seen"], before) if STATE["seen"] else []
        backup("pred-krokem.blend")
        os.chdir(PROJECT)
        GUARD.on = True
        try:
            with contextlib.redirect_stdout(said):
                exec(compile(code, path, "exec"), SPACE)
        except SystemExit:
            pass
        finally:
            GUARD.on = False
            os.chdir(old)
            now = STATE["seen"] = record()
            if WINDOW and not any(v["type"] == "MESH" for v in before.values()):
                with selection():  # první věc ve scéně: ať je vidět
                    at.select(*[o for o in bpy.context.scene.objects if o.type == "MESH"])
                    bpy.ops.view3d.view_selected()
            if WINDOW:
                bpy.ops.ed.undo_push(message=f"Golem {n}: {label}"[:60])  # i nepovedený krok jde vrátit
    backup("posledni.blend")
    return {"step": n, "output": said.getvalue().strip()[-1500:], "user": user, "changed": difference(before, now), "objects": listing()}


def look():
    now = record()
    user = difference(STATE["seen"], now) if STATE["seen"] else []
    STATE["seen"] = now
    out = {"user": user, "objects": listing(), "mode": bpy.context.mode, "selected": [o.name for o in bpy.context.view_layer.objects if o.select_get()][:20], "file": os.path.basename(bpy.data.filepath)}
    # Snímek okna by ukázal i to, co modelu nepatří. Obrázek se dělá z tvarů, ze čtyř stran a s měřítkem.
    solid = [o for o in bpy.context.scene.objects if o.type in ("MESH", "CURVE", "FONT", "SURFACE", "META") and o.visible_get()]
    if solid:
        with view(), object_mode(), selection():
            at.export_glb(solid, os.path.join(KEEP, "pohled.glb"))
        out["glb"] = os.path.join(KEEP, "pohled.glb")
    return out


ACTIONS = {"/run": run, "/look": look}


def busy():
    """Uživatel zrovna něco táhne, vybírá nebo má otevřený dialog: skript by mu to rozbil."""
    return WINDOW and any(len(getattr(w, "modal_operators", [])) for w in bpy.context.window_manager.windows)


def pump(wait=0.0):
    """Zpracuje čekající požadavky v hlavním vlákně; jinde se na bpy sahat nesmí."""
    with contextlib.suppress(queue.Empty):
        while not busy():
            job = JOBS.get(timeout=wait) if wait else JOBS.get_nowait()
            with job["lock"]:
                if job["late"]:  # volající už čekat přestal, opožděný krok by překvapil
                    continue
                job["taken"] = True
            try:
                job["reply"].put({"ok": True, **ACTIONS[job["path"]](**job["args"])})
            except Exception as e:  # noqa: BLE001 – chyba patří modelu, ne do konzole
                GUARD.on = False
                job["reply"].put({"ok": False, "blocked": str(e) if isinstance(e, Blocked) else "", **explain(e, PROJECT)})
    return 0.1 if STATE["run"] else None


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def answer(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("content-type", "application/json; charset=utf-8")
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        size = int(self.headers.get("content-length") or 0)
        if size > 1_000_000:
            self.close_connection = True
            return self.answer(413, {"ok": False, "type": "TOO_BIG"})
        body = self.rfile.read(size)  # tělo přečíst i u odmítnutých, jinak Windows spojení přeruší dřív, než dojde odpověď
        # Origin posílají webové stránky: ty sem nesmí ani s uhodnutým klíčem
        if self.headers.get("origin") or not hmac.compare_digest(self.headers.get("x-atelier-token", ""), TOKEN):
            return self.answer(403, {"ok": False, "type": "FORBIDDEN"})
        try:
            args = json.loads(body or b"{}")
        except ValueError:
            return self.answer(400, {"ok": False, "type": "BAD_JSON"})
        if self.path == "/stop":
            STATE["run"] = False
            self.answer(200, {"ok": True})
            return threading.Thread(target=self.server.shutdown).start()
        if self.path not in ACTIONS:
            return self.answer(404, {"ok": False, "type": "NOT_FOUND"})
        job = {"path": self.path, "args": args, "reply": queue.Queue(), "lock": threading.Lock(), "late": False, "taken": False}
        JOBS.put(job)
        with contextlib.suppress(queue.Empty):
            return self.answer(200, job["reply"].get(timeout=20))
        with job["lock"]:
            job["late"] = not job["taken"]
        if job["late"]:
            return self.answer(200, {"ok": False, "type": "BUSY"})
        with contextlib.suppress(queue.Empty):
            return self.answer(200, job["reply"].get(timeout=70))
        return self.answer(200, {"ok": False, "type": "TIMEOUT"})


def begin():
    """Otevře zadaný soubor. Bez něj jen uklidí ukázkovou krychli z nové scény."""
    path = ARGS[1] if len(ARGS) > 1 else ""
    if path.lower().endswith((".glb", ".gltf")):
        bpy.ops.import_scene.gltf(filepath=path)
    cube = bpy.data.objects.get("Cube")
    if not path.lower().endswith(".blend") and cube and cube.type == "MESH" and len(cube.data.vertices) == 8:
        bpy.data.objects.remove(cube, do_unlink=True)
    STATE["seen"] = record()
    if WINDOW:
        bpy.ops.ed.undo_push(message="Golem: začátek")


NOTE = os.path.join(PROJECT, ".atelier", "most.json")
server = HTTPServer(("127.0.0.1", 0), Handler)


def ready():
    bpy.context.preferences.view.show_splash = SPLASH  # nastavení uživatele zůstane, jaké bylo
    with view() as area:
        if area and len(ARGS) < 2:
            area.spaces.active.shading.type = "MATERIAL"
        begin()
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with open(NOTE + ".tmp", "w", encoding="utf-8") as f:
        json.dump({"port": server.server_port, "token": TOKEN, "pid": os.getpid(), "window": WINDOW}, f)
    os.replace(NOTE + ".tmp", NOTE)


if WINDOW:
    bpy.app.timers.register(ready, first_interval=0.5)  # okno musí být nakreslené
    bpy.app.timers.register(pump, first_interval=1.0, persistent=True)
else:
    ready()
    while STATE["run"]:
        pump(wait=0.2)
    with contextlib.suppress(OSError):
        os.remove(NOTE)
