---
id: blender
about: Blender skriptem i ručně: knihovna atelier_bl, postup, klávesy, rozdíly verzí.
when: blender, bpy, modelování, render, export glb, cycles, eevee, geometry nodes, zkratky
engine: blender
---
# Blender

## Skript
```python
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy, atelier_bl as at

out = at.out_dir(); at.reset(seed=1)
wood = at.material("drevo", "#8a5a34", rough=0.8)
leg = at.lathe("noha", [(0, 0), (0.03, 0), (0.025, 0.7), (0, 0.7)], 24, wood)
at.clean(leg); at.bevel(leg, 0.004); at.apply_all(leg); at.smooth(leg)
at.export_glb([leg], out / "noha.glb")
```
Ulož ho do `blender/` a zavolej **`run_blender`**: vrátí řádek chyby, míry a obrázek. Náhledy ve skriptu nedělej, zdržují.

| Funkce | K čemu |
|---|---|
| `reset(seed)` | prázdná scéna v metrech |
| `material(name, color, rough, metal, emission, alpha)` | barva jako hex |
| `box(name, (x, y, z), (x, y, z), mat)` | kvádr: rozměry, střed spodku |
| `lathe(name, [(r, z), …], segments, mat)` | kulaté věci |
| `tube(name, points, radius, mat)` | trubka, drát, madlo |
| `mesh(name, verts, faces, mat)` | vlastní tvar |
| `boolean(a, b, "DIFFERENCE")` | řez, `UNION` spojí; `b` zmizí |
| `modifier(o, TYP, **hodnoty)`, `apply_all(o)` | modifikátory |
| `bevel`, `smooth`, `clean`, `join`, `unwrap`, `bake` | dokončení |
| `studio(objs)`, `render_views(objs, out)` | světla a náhledy |
| `export_glb`, `export_stl(objs, path)`, `save(path)` | výstup, STL v mm |

| Nástroj | K čemu |
|---|---|
| `check_model` | změří hotový soubor, s `print: true` i pro tisk |
| `process_model` | `lowpoly`, `bake`, `unwrap`, `compress`, `convert` bez skriptu |
| `job_status` | dočká se dlouhé práce, nebo ji zruší |

Do scény: `update_scene` s dílem `model` a `params: {"file": "assets/noha.glb"}`. Kódy chyb: karta `blender-kody`.

## Pravidla
1. **`bpy.data` a `bmesh` před `bpy.ops`.** Operátory závisí na výběru a režimu, bez okna často selžou.
2. Pořadí: tvar → modifikátory → `apply_all` → `clean` → UV → pečení → export.
3. Osa Z nahoru, předek −Y, metry, počátek dole uprostřed.
4. Uzly hledej podle typu (`BSDF_PRINCIPLED`), jméno závisí na jazyce.
5. Do GLB projde jen Principled BSDF, obrázky a čísla. Ostatní upeč (karta `uv-a-peceni`).
6. Náhled přes Cycles na procesoru: 12–32 vzorků, 640 px. Velký obrázek až na konci.
7. Boolean `solver='EXACT'`, řezací těleso musí přesahovat.

## Rozdíly verzí
| Od | Změna |
|---|---|
| 4.0 | `Specular IOR Level`, `Emission Color`, `Transmission Weight`; `context.temp_override` |
| 4.1 | zmizelo `use_auto_smooth`, použij `at.smooth` |
| 4.2 | EEVEE se jmenuje `BLENDER_EEVEE_NEXT`; **od 5.0 zpět `BLENDER_EEVEE`** |
| 5.0 | zmizelo `action.fcurves`, `scene.node_tree` |
| 5.1 | Python 3.13 |
| 5.2 | vstupy Geometry Nodes: `modifier.properties.inputs.Socket_2.value`, dříve `modifier["Socket_2"]` |

## Ručně: co říct uživateli
| Záměr | Klávesa |
|---|---|
| posun, otočení, zvětšení | `G`, `R`, `S`, pak osa `X` `Y` `Z` a číslo |
| přidat, smazat, kopie | `Shift+A`, `X`, `Shift+D` |
| režim úprav; body, hrany, plochy | `Tab`; `1` `2` `3` |
| vytáhnout, zkosit, smyčka řezu, vsadit | `E`, `Ctrl+B`, `Ctrl+R`, `I` |
| použít měřítko | `Ctrl+A` → Scale |
| normály ven | `Shift+N` |
| UV | `U` → Smart UV Project |
| pohledy; kamera; na vybrané | num. `1` `3` `7`; `0`; `,` |
| zobrazení | `Z` |
| zpět | `Ctrl+Z` |

Model na 3D tiskárnu: karta `tisk-3d`.

## Společně v jednom okně
Jen když chce uživatel přihlížet nebo upravovat rukou: `blender_live action="open"`, potom malé kroky `run`. Proměnné zůstávají, `bpy` a `at` jsou načtené. Po dvou až třech krocích `look`: řekne, co mezitím změnil uživatel. **Jeho změny nevracej.** `BUSY` = něco táhne nebo má otevřený dialog, popros ho o chvilku. Na konci `close` a připomeň mu uložení.

Piš uživateli jeden krok na řádek a řekni, co má vidět. Klávesy platí s kurzorem **nad 3D oknem**.
