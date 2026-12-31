# Model pro Blender. Spouští ho nástroj run_blender. Metry, osa Z nahoru, předek na -Y, počátek dole uprostřed.
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import atelier_bl as at

out = at.out_dir()
at.reset(seed=1)

# ---------- materiály ----------
wood = at.material("drevo", "#8a5a34", rough=0.8)

# ---------- tvary ----------
seat = at.box("sedak", (0.36, 0.36, 0.04), (0, 0, 0.41), wood)
legs = [at.box(f"noha{i}", (0.04, 0.04, 0.42), (x, y, 0), wood) for i, (x, y) in enumerate(((-0.14, -0.14), (0.14, -0.14), (0.14, 0.14), (-0.14, 0.14)))]
parts = [seat, *legs]

# ---------- hrany a výstup ----------
for o in parts:
    at.bevel(o, 0.004)
    at.apply_all(o)
    at.smooth(o)
model = at.join("model", *parts)
at.export_glb([model], out / "model.glb")
