# SPDX-License-Identifier: GPL-3.0-or-later
"""Spouštěč úloh v Blenderu bez okna: skript od modelu, kontrola a úpravy modelů. Volá ho src/blender.ts.

blender -b --factory-startup --offline-mode --disable-autoexec --python-exit-code 1 -P blender_beh.py -- uloha.json
Zábrany níže chrání před omyly (zápis mimo projekt, internet, spouštění programů). Nejsou to pískoviště.
"""
import io
import json
import os
import re
import sys
import threading
import time
import traceback

sys.dont_write_bytecode = True


def _watch():  # když modul skončí nebo úlohu zruší, zavře se roura a Blender nesmí zůstat běžet
    try:
        sys.stdin.buffer.read()
    finally:
        os._exit(7)


threading.Thread(target=_watch, daemon=True).start()

import bpy  # noqa: E402

sys.path.insert(0, os.path.dirname(os.path.realpath(__file__)))
from blender_hlidka import Blocked, Guard, at, explain, look_over  # noqa: E402
from audit_blend import audit  # noqa: E402

# ---------------------------------------------------------------- společné kroky
def shown():
    """Co má uživatel vidět: bez pomůcek, schovaných a podrobných předloh."""
    return [o for o in bpy.context.scene.objects if o.type in ("MESH", "CURVE", "FONT", "SURFACE", "META") and not o.name.startswith("_") and not o.get("helper") and not o.hide_render and o.visible_get()]


def listing(folder):
    return {os.path.join(d, f): (os.path.getmtime(os.path.join(d, f)), os.path.getsize(os.path.join(d, f))) for d, _, names in os.walk(folder) for f in names}


def measure(objs, result, weld=False, game=True):
    meshes = [o for o in objs if o.type == "MESH"]
    bpy.context.view_layer.update()
    result["audit"] = audit(meshes, game=game, weld=weld) if meshes else {"triangles": 0, "objects": [], "issues": []}
    if objs:
        low, high = at.bounds(objs)
        result["size"] = [round(v, 4) for v in high - low]
        result["bottom"] = round(low.z, 4)
    result["count"] = len(objs)
    moving = [a.name for a in bpy.data.actions]
    if moving:
        result["actions"] = moving[:12]


def preview(objs, job, result):
    if objs and not result.get("glb"):
        path = os.path.join(job["temp"], "nahled.glb")
        at.export_glb(objs, path)
        result["glb"], result["preview"] = path, True


def do_run(job, result, guard):
    script = job["script"]
    bad = look_over(script)
    if bad:
        raise Blocked(f"{bad[1]}:{bad[0]} {bad[2]}")
    before = listing(job["out"])
    sys.argv = [script, "--", job["out"]]
    sys.path.insert(0, os.path.dirname(script))
    sys.modules.pop("atelier_bl", None)  # skript si vezme kopii z projektu, ať se chová stejně i bez modulu
    os.chdir(job["project"])
    with open(script, encoding="utf-8-sig") as f:
        code = compile(f.read(), script, "exec")
    said, real = io.StringIO(), sys.stdout
    sys.stdout = said
    guard.on = True
    try:
        exec(code, {"__name__": "__main__", "__file__": script})
    except SystemExit as e:
        if e.code not in (None, 0):
            raise RuntimeError(f"Skript skončil přes sys.exit({e.code}).") from e
    finally:
        guard.on = False
        sys.stdout = real
        result["print"] = "\n".join(t for t in said.getvalue().splitlines() if t.strip() and not re.match(r"INFO |Info: |Extensions: |\d\d:\d\d:\d\d \| ", t))[-1500:]
    after = listing(job["out"])
    fresh = [p for p in after if before.get(p) != after[p]]
    result["files"] = sorted(([p, after[p][1]] for p in fresh), key=lambda x: x[0])
    glb = sorted((p for p in fresh if p.lower().endswith(".glb")), key=lambda p: after[p][0])
    if glb:
        result["glb"] = glb[-1]
    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    objs = shown()
    measure(objs, result, game=not any(p.lower().endswith(".stl") for p in fresh))
    preview(objs, job, result)


def main():
    with open(sys.argv[sys.argv.index("--") + 1], encoding="utf-8") as f:
        job = json.load(f)
    result, t0 = {"ok": False, "version": bpy.app.version_string}, time.time()
    guard = Guard(job)
    try:
        if job["mode"] == "run":
            do_run(job, result, guard)
        else:
            import uprav_model
            uprav_model.work(job, result, measure, preview, shown)
        result["ok"] = True
    except BaseException as e:  # noqa: BLE001 – výsledek musí dostat každá chyba
        result["error"] = explain(e, job["project"])
        if isinstance(e, Blocked):
            result["blocked"] = str(e)
        if job["mode"] != "run" and not isinstance(e, ValueError):
            traceback.print_exc()
    result["seconds"] = round(time.time() - t0, 1)
    with open(os.path.join(job["temp"], "vysledek.json"), "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False)
    sys.stdout.flush()
    os._exit(0)  # bez uklízení paměti, u velkých scén trvá dlouho a někdy při něm Blender spadne


main()
