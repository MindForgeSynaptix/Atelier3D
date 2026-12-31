# SPDX-License-Identifier: GPL-3.0-or-later
"""Zkouška audit_blend.py: musí najít FLIPPED_NORMALS, SCALE_NOT_APPLIED, DETACHED_PART, NO_MATERIAL, LOOSE_VERTS, NO_UV.

blender -b --factory-startup --python-exit-code 1 -P rozbity_model.py
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / "sablony/blender"), str(ROOT / "nastroje")]
import atelier_bl as at  # noqa: E402
import bpy  # noqa: E402
from audit_blend import audit, show  # noqa: E402

at.reset()
cube_v = [(x, y, z) for z in (0, 1) for x, y in ((0, 0), (1, 0), (1, 1), (0, 1))]
cube_f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
mat = at.material("lak", "#aa3322")
at.mesh("naruby", cube_v, [tuple(reversed(f)) for f in cube_f], mat)
at.mesh("natazena", cube_v, cube_f, mat).scale = (3, 1, 0.2)
at.mesh("ve_vzduchu", cube_v, cube_f, mat).location = (0, 0, 2.5)
at.mesh("bez_materialu", cube_v + [(5, 5, 0)], cube_f).location = (0.5, 0.5, 0)
tex = at.material("s_obrazkem")
n = tex.node_tree.nodes.new("ShaderNodeTexImage")
n.image = bpy.data.images.new("vzor", 8, 8)
tex.node_tree.links.new(n.outputs[0], tex.node_tree.nodes["Principled BSDF"].inputs["Roughness"])
at.mesh("bez_uv", cube_v, cube_f, tex).location = (-0.9, 0, 0)
bpy.context.view_layer.update()
report = audit()
show(report)
found = {i["code"] for i in report["issues"]}
missing = {"FLIPPED_NORMALS", "SCALE_NOT_APPLIED", "DETACHED_PART", "NO_MATERIAL", "LOOSE_VERTS", "NO_UV", "COLORSPACE"} - found
print("ZKOUŠKA:", "prošla" if not missing else f"nenašel {missing}")
sys.exit(bool(missing))
