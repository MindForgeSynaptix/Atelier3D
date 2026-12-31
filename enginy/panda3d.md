---
id: panda3d
about: Panda3D 1.10 v Pythonu: kostra, osy, materiály, kolize, vydání.
when: panda3d, python hra, ShowBase, ursina, simplepbr
engine: panda3d
---
# Panda3D 1.10.16

Začni `start_project engine="panda"`, piš do `main.py`. **Nic neinstaluj:** `pip install` by měnil Python uživatele. `check_scene` Python nespouští: pustíš ho příkazem, který vypsal `start_project`, s `--snimek nahled.png` a potom zavoláš `check_scene`.

```powershell
uv run --python 3.13 --with panda3d==1.10.16 --with panda3d-gltf==1.3.0 --with panda3d-simplepbr==0.13.1 python main.py
```
Tenhle příkaz stahuje z internetu, ber ho jen když `start_project` jiný nedal.

## Osy
X doprava, **Y dopředu, Z nahoru**. Země je rovina XY: postava chodí v X a Y, Z je výška. Kamera za postavou je `(x, y - 10, 6)`. Otočení `set_hpr(h, p, r)` ve stupních: H kolem Z, P kolem X, R kolem Y. Kamera se dívá podél +Y.

## Kostra
```python
class Game(ShowBase):
    def __init__(self):
        super().__init__()
        simplepbr.init(msaa_samples=4, enable_shadows=True)   # PBR materiály z GLB
        self.disable_mouse()                                   # jinak myš přepisuje kameru
        self.keys = {}
        for k in ("arrow_up", "arrow_down", "arrow_left", "arrow_right"):  # podtržítko, ne pomlčka
            self.accept(k, self.keys.__setitem__, [k, True])
            self.accept(f"{k}-up", self.keys.__setitem__, [k, False])
        self.task_mgr.add(self.update, "update")

    def update(self, task):
        dt = min(self.clock.dt, 0.1)
        return task.cont                                       # bez toho se úloha spustí jen jednou
```

## Tvary a nápisy
Panda kouli ani válec nemá, jsou v `atelier_panda.py` ve složce projektu:
```python
import atelier_panda as ap
kmen = ap.cylinder(self.render, 0.2, 2, color=(0.4, 0.27, 0.15), pos=(3, 5, 0))   # stojí na z = 0
ap.cone(kmen, 1.2, 2.4, color=(0.13, 0.36, 0.13), pos=(0, 0, 1.6))
ap.sphere(self.render, 0.3, color=(0.8, 0.1, 0.1)); ap.box(self.render, 1, 2, 0.5)
self.text = OnscreenText(text="Body: 0", pos=(0, 0.88), scale=0.07, fg=(1, 1, 1, 1), align=TextNode.A_center, mayChange=True)
```
První parametr je rodič. Další parametry: `rough`, `metal`, `name`. Uzly pojmenuj, zkouška podle jmen píše, co se pohnulo.

## Zkouška hry
`--snimek nahled.png --klavesy arrow_up:60,arrow_left:30,r:1` podrží skutečné klávesy a vypíše, co se pohnulo. Vyzkoušej všechny směry i nové kolo. Přemístění postavy v kódu klávesy neověří.

## Pravidla
- **Jména obsazená v `ShowBase`** nepoužívej: `win` (okno), `restart`, `render`, `camera`, `cam`, `loader`, `clock`, `run`, `destroy`. Vlastní metodu `win()` přepíše okno a hra spadne až při výhře. Piš `on_win`, `new_game`.
- Světlo je `DirectionalLight` a směr mu dá `look_at`, ne `setDir`.
- Kopie věci: `uzel.copy_to(self.render)`.
- Uzel se do scény přidá `reparent_to(self.render)` nebo `attach_new_node`.
- Světlo se musí **zapnout**: `render.set_light(uzel)`.
- `simplepbr` a `set_shader_auto()` se vylučují, druhé přepíše materiály.
- `exposure` v `simplepbr.init` je v clonách: 0 beze změny, -1 polovina světla, 1 dvojnásobek.
- `set_background_color` volej **před** `simplepbr.init`, jinak je obloha bílá.
- Bez `simplepbr` se drsnost a kov z GLB ignorují.
- Cesty dávej přes `Filename.from_os_specific(...)`. Zpětná lomítka Windows jinak nefungují.
- Stovky stejných věcí: `instance_to`, nebo `flatten_strong()` u nehybných.
- **RenderPipeline** z videí se už neudržuje (F1), zůstaň u `simplepbr`.

## Kolize a fyzika
Jednoduché: `CollisionTraverser`, `CollisionHandlerPusher`, tvar `CollisionCapsule` pro hráče. Opravdová fyzika: `panda3d.bullet` (`BulletWorld`, `do_physics(dt)`).

## Kdy ne
Výsledek se nedá otevřít v prohlížeči. Když ho chce uživatel poslat odkazem, zvol web. Nadstavbu **Ursina** modul nepodporuje.

## Vydání
`build_apps` v `setup.py` vytvoří program pro Windows, Linux i macOS.
