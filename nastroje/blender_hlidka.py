# SPDX-License-Identifier: GPL-3.0-or-later
"""Hlídka skriptů od modelu: kontrola kódu, dohled za běhu a srozumitelná chyba. Společná pro běh bez okna i živý Blender.

Chrání před omyly (zápis mimo projekt, internet, spouštění programů). Není to pískoviště.
"""
import ast
import os
import re
import sys
import threading
import traceback

import bpy

HERE = os.path.dirname(os.path.realpath(__file__))
ROOT = os.path.dirname(HERE)
sys.path[:0] = [HERE, os.path.join(ROOT, "sablony", "blender")]
import atelier_bl as at  # noqa: E402

BANNED = set("subprocess socket urllib http requests ftplib smtplib telnetlib ssl asyncio ctypes winreg _winapi multiprocessing webbrowser importlib runpy code codeop pty signal pip ensurepip venv addon_utils nt posix".split())
CALLS = {"eval", "exec", "compile", "__import__", "breakpoint", "input"}
HIDDEN = {"__globals__", "__subclasses__", "__builtins__", "__code__", "__mro__", "__bases__", "addaudithook"}
OPS = re.compile(r"^(script|preferences|extensions|console)\.|^wm\.(url_|path_open|quit_blender|save_userpref|save_homefile|read_userpref|operator_)")
PROCESSES = {"subprocess.Popen", "os.system", "os.startfile", "os.exec", "os.spawn", "os.posix_spawn", "os.fork", "socket.connect", "socket.bind", "socket.getaddrinfo", "webbrowser.open", "winreg.SetValue", "winreg.CreateKey", "winreg.DeleteKey"}
CHANGES = {"os.remove", "os.rmdir", "shutil.rmtree", "os.rename", "os.mkdir", "os.truncate", "os.symlink", "os.link", "os.chmod"}


class Blocked(Exception):
    pass


# ---------------------------------------------------------------- kontrola před spuštěním
def look_over(path, seen=None):
    """Vrátí (řádek, soubor, co je zakázané) nebo None. Projde i vlastní soubory, které skript importuje."""
    seen = seen if seen is not None else set()
    seen.add(path)
    with open(path, encoding="utf-8-sig") as f:
        tree = ast.parse(f.read(), path)
    folder, name = os.path.dirname(path), os.path.basename(path)
    for n in ast.walk(tree):
        mods = [a.name for a in n.names] if isinstance(n, ast.Import) else [n.module or ""] if isinstance(n, ast.ImportFrom) else []
        for m in mods:
            top = m.split(".")[0]
            if top in BANNED:
                return n.lineno, name, f"modul „{top}“"
            near = os.path.join(folder, top + ".py")
            if top != "atelier_bl" and os.path.isfile(near) and near not in seen:
                bad = look_over(near, seen)
                if bad:
                    return bad
        if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id in CALLS:
            return n.lineno, name, f"funkce „{n.func.id}()“"
        if isinstance(n, ast.Attribute):
            if n.attr in HIDDEN:
                return n.lineno, name, f"„{n.attr}“"
            chain = ast.unparse(n)
            if chain.startswith("bpy.ops.") and OPS.search(chain[8:]):
                return n.lineno, name, f"operátor „{chain}“"
    return None


# ---------------------------------------------------------------- hlídání za běhu
class Watched:
    """Operátor Blenderu 5, který se před spuštěním zeptá hlídky."""
    __slots__ = ("_op", "_name", "_guard")

    def __init__(self, op, name, guard):
        self._op, self._name, self._guard = op, name, guard

    def __call__(self, *args, **kw):
        if self._guard.on:
            self._guard.operator(self._name, kw)
        return self._op(*args, **kw)

    def __getattr__(self, name):  # poll, get_rna_type, idname …
        return getattr(self._op, name)

    def __repr__(self):
        return repr(self._op)


class Guard:
    def __init__(self, job):
        real = lambda p: os.path.normcase(os.path.realpath(p))  # noqa: E731
        self.on, self.hits, self.real, self.thread = False, [], real, threading.get_ident()  # hlídá se jen vlákno, ve kterém skript běží
        self.write = [real(job["project"]), real(job["temp"])]
        self.remove = [real(job["out"]), real(job["temp"])]
        self.read = self.write + [real(ROOT), real(os.path.dirname(bpy.app.binary_path)), real(sys.prefix)]
        self.private = real(os.path.join(job["project"], ".atelier"))
        sys.addaudithook(self.hook)
        ops = sys.modules["bpy.ops"]  # ukládání a vývoz píše Blender sám, mimo dohled Pythonu
        if "_op_create_function" in vars(ops):  # Blender 5: operátor je objekt z C a vzniká při každém použití
            make = ops._op_create_function
            ops._op_create_function = lambda module, func: Watched(make(module, func), f"{module}.{func}", self)
        elif "_BPyOpsSubModOp" in vars(ops):  # Blender 4
            kind = ops._BPyOpsSubModOp
            call = kind.__call__

            def checked(op, *args, **kw):
                if self.on:
                    self.operator(op.idname_py(), kw)
                return call(op, *args, **kw)
            kind.__call__ = checked
        else:
            raise RuntimeError("Tahle verze Blenderu má jiné operátory a hlídka zápisu by na nich nefungovala.")

    def inside(self, path, roots):
        p = self.real(os.fsdecode(path))
        return any(p == r or p.startswith(r.rstrip(os.sep) + os.sep) for r in roots)

    def stop(self, text):
        self.hits.append(text)
        raise Blocked(text)

    def writing(self, path, roots=None):
        if not self.inside(path, roots or self.write) or self.inside(path, [self.private]):
            self.stop(f"zápis mimo projekt: {os.fsdecode(path)}")

    def hook(self, event, args):
        if not self.on or threading.get_ident() != self.thread:
            return
        if event == "open":
            path, mode, flags = args
            if not isinstance(path, (str, bytes)) or os.fsdecode(path).lower() in (os.devnull, "nul"):
                return
            if (mode and set(mode) & set("wax+")) or (not mode and (flags or 0) & (os.O_WRONLY | os.O_RDWR | os.O_CREAT | os.O_TRUNC)):
                self.writing(path)
            elif not self.inside(path, self.read):
                self.stop(f"čtení mimo projekt: {os.fsdecode(path)}")
        elif event in PROCESSES:
            self.stop(f"spuštění programu nebo síť ({event})")
        elif event in CHANGES:
            for p in args[:2] if event in ("os.rename", "os.symlink", "os.link") else args[:1]:
                if isinstance(p, (str, bytes)):
                    self.writing(p, self.write if event in ("os.mkdir", "os.rename") else self.remove)

    def operator(self, name, kw):
        if OPS.search(name):
            self.stop(f"operátor bpy.ops.{name}")
        paths = [bpy.path.abspath(str(kw[k])) for k in ("filepath", "directory") if kw.get(k)]
        if name == "render.render" and (kw.get("write_still") or kw.get("animation")):
            paths = [bpy.path.abspath(bpy.context.scene.render.filepath)]
        for p in paths:
            if re.search(r"export|save|render", name):
                self.writing(p)
            elif not self.inside(p, self.read):
                self.stop(f"čtení mimo projekt: {p}")


# ---------------------------------------------------------------- srozumitelná chyba
INPUTS = "Base Color, Metallic, Roughness, IOR, Alpha, Normal, Specular IOR Level, Emission Color, Emission Strength, Transmission Weight, Coat Weight, Sheen Weight, Subsurface Weight"
HINTS = [
    (r"use_auto_smooth", "Od 4.1 to neexistuje, použij at.smooth(o)."),
    (r"poll\(\) failed|context is incorrect", "Operátor bez okna nemá správný výběr nebo režim. Tvar udělej přes at.box, at.lathe, at.tube nebo at.mesh; když operátor opravdu potřebuješ, zavolej předtím at.select(o)."),
    (r"bpy_prop_collection\[key\]: key", f"To jméno tam není. Vstupy materiálu: {INPUTS}. Barvu a lesk umí rovnou at.material(...)."),
    (r"has been removed", "Objekt už neexistuje: at.join a at.boolean některé objekty spotřebují. Dál používej to, co vrátily."),
    (r"name 'bpy' is not defined", "Na začátek patří import bpy."),
    (r"name 'at' is not defined", "Na začátek patří import atelier_bl as at."),
    (r"No module named", "Jsou tu jen bpy, bmesh, mathutils, numpy, atelier_bl a běžný Python. Nic se neinstaluje."),
]


def explain(e, project):
    """Typ, věta, řádek ve vlastním skriptu a rada. Celý výpis malý model jen mate."""
    text = str(e).strip() or "bez popisu"
    if isinstance(e, SyntaxError):
        return {"type": type(e).__name__, "text": e.msg, "file": os.path.basename(e.filename or ""), "line": e.lineno, "source": (e.text or "").strip()[:160], "hint": "Chyba zápisu. Zkontroluj závorky, dvojtečky a odsazení na tom řádku a nad ním."}
    frames = traceback.extract_tb(e.__traceback__)
    root = os.path.normcase(os.path.realpath(project))
    own = [f for f in frames if os.path.normcase(os.path.realpath(f.filename)).startswith(root) and os.path.basename(f.filename) != "atelier_bl.py"]
    f = own[-1] if own else frames[-1] if frames else None
    hint = next((h for pattern, h in HINTS if re.search(pattern, text)), "")
    m = re.search(r"'atelier_bl' has no attribute '(\w+)'", text)
    if m:
        hint = "Umí: " + ", ".join(k for k, v in vars(at).items() if callable(v) and getattr(v, "__module__", "") == "atelier_bl" and k[0] != "_") + "."
    m = re.search(r"^(\w+)\(\) (got|missing|takes)", text)
    if m and hasattr(at, m[1]):
        import inspect
        hint = f"Volá se at.{m[1]}{inspect.signature(getattr(at, m[1]))}."
    return {"type": type(e).__name__, "text": text[:500], "file": os.path.basename(f.filename) if f else "", "line": f.lineno if f else 0, "source": (f.line or "")[:160] if f else "", "hint": hint}
