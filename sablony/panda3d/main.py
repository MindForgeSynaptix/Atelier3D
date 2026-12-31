"""Panda3D: základ scény se stíny, PBR materiály a modelem GLB.

uv run --python 3.13 --with panda3d==1.10.16 --with panda3d-gltf==1.3.0 --with panda3d-simplepbr==0.13.1 python main.py
Kontrola bez okna: přidej --snimek nahled.png, zkouška klávesou --klavesy arrow_up:60
"""
import sys
from pathlib import Path

import simplepbr
from direct.showbase.ShowBase import ShowBase
from panda3d.core import AmbientLight, AntialiasAttrib, CardMaker, DirectionalLight, Filename, Material, loadPrcFileData

for out in (sys.stdout, sys.stderr):
    out.reconfigure(encoding="utf-8", errors="replace")  # čeština ve výpisu i na Windows

SHOT = sys.argv[sys.argv.index("--snimek") + 1] if "--snimek" in sys.argv else None
loadPrcFileData("", "window-title Panda3D: základ scény\nwin-size 1280 720\nframebuffer-multisample 1\nmultisamples 4\nsync-video 1")
if SHOT:
    loadPrcFileData("", "window-type offscreen\naudio-library-name null\nframebuffer-multisample 0\nmultisamples 0\nnotify-level-display error")

MODEL = Path(__file__).resolve().parent.parent / "modely" / "sud.glb"


class Game(ShowBase):
    def __init__(self):
        super().__init__()
        self.set_background_color(0.62, 0.70, 0.76)  # před simplepbr.init, později už se neprojeví
        self.pipeline = simplepbr.init(msaa_samples=4, enable_shadows=True, exposure=-0.6)  # zapíná PBR materiály z GLB; exposure je v clonách, 0 = beze změny, -1 = polovina světla
        self.render.set_antialias(AntialiasAttrib.M_multisample)
        self.disable_mouse()  # jinak výchozí ovládání myší přepisuje kameru

        ground = CardMaker("zem")
        ground.set_frame(-15, 15, -15, 15)
        node = self.render.attach_new_node(ground.generate())
        node.set_p(-90)  # Panda3D má osu Z nahoru a Y dopředu
        mat = Material("zem")
        mat.set_base_color((0.27, 0.25, 0.22, 1))
        mat.set_metallic(0)
        mat.set_roughness(0.95)
        node.set_material(mat)

        model = self.loader.load_model(Filename.from_os_specific(str(MODEL)))
        self.barrels = []
        for i, (x, y) in enumerate(((0, 0), (0.85, -0.25), (0.35, -0.8))):
            b = self.render.attach_new_node(f"sud{i}")
            model.instance_to(b)
            b.set_pos(x, y, 0)
            b.set_h(i * 75)
            self.barrels.append(b)

        sun = DirectionalLight("slunce")
        sun.set_color((3.2, 3.0, 2.7, 1))
        sun.set_shadow_caster(True, 2048, 2048)
        sun.get_lens().set_film_size(8, 8)
        sun.get_lens().set_near_far(1, 25)
        sun_np = self.render.attach_new_node(sun)
        sun_np.set_pos(5, -4, 9)
        sun_np.look_at(0.3, -0.3, 0.4)
        self.render.set_light(sun_np)
        sky = AmbientLight("obloha")
        sky.set_color((0.45, 0.5, 0.58, 1))
        self.render.set_light(self.render.attach_new_node(sky))

        self.camLens.set_fov(45)
        self.camLens.set_near(0.05)
        self.camera.set_pos(2.6, -4.0, 1.9)
        self.camera.look_at(0.3, -0.3, 0.45)
        self.accept("escape", sys.exit)
        self.task_mgr.add(self.update, "update")

    def update(self, task):
        dt = min(self.clock.dt, 0.1)  # po zaseknutí okna žádný skok
        self.barrels[2].set_h(self.barrels[2].get_h() + 25 * dt)
        return task.cont


game = Game()
if SHOT:
    for _ in range(10):
        game.task_mgr.step()
    if "--klavesy" in sys.argv:  # skutečná jména kláves, třeba arrow_up:60,r:1
        import atelier_panda
        atelier_panda.press(game, sys.argv[sys.argv.index("--klavesy") + 1])
    game.win.save_screenshot(Filename.from_os_specific(str(Path(SHOT).resolve())))
    print("snímek:", SHOT, "| trojúhelníků:", sum(len(g.node().get_geom(i).decompose().get_primitives()) and g.node().get_geom(i).get_primitive(0).get_num_primitives() for g in game.render.find_all_matches("**/+GeomNode") for i in range(g.node().get_num_geoms())))
    game.destroy()
else:
    game.run()
