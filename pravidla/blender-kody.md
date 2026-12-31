---
id: blender-kody
about: Význam kódů z run_blender, check_model a process_model a přesná oprava.
when: BLENDER_ERROR, BLOCKED_CODE, BLENDER_CRASHED, NOT_BAKED, NOT_SAVED, NON_MANIFOLD, FLIPPED_NORMALS, NO_UV, SCALE_NOT_APPLIED, TOO_MANY_TRIS, HEAVY_TEXTURES, PRINT_OPEN, PRINT_PARTS, PRINT_THIN, PRINT_OVERHANG, kód z Blenderu
engine: blender
---
# Kódy z Blenderu

## Skript
| Kód | Oprava |
|---|---|
| `BLENDER_ERROR` | zpráva uvádí soubor, řádek i jeho text; oprav jen ten a pusť `run_blender` znovu |
| `BLOCKED_CODE` | skript chtěl zapisovat mimo projekt, na internet nebo spustit program. Ukládej do `at.out_dir()`, neobcházej to |
| `TIMEOUT` | nekonečná smyčka, moc dílků nebo vzorků; opravdu dlouhá práce: větší `timeout_s` |
| `BLENDER_CRASHED` | vrať poslední změnu, bývá to boolean nebo obří síť |
| `NOT_SAVED` | na konec `at.export_glb([model], out / "jmeno.glb")` |
| `EMPTY_SCENE` | objekt se nevytvořil, nebo je schovaný či smazaný |
| `BLENDER_NOT_FOUND` | řekni to uživateli, nic neinstaluj |

`JOB uloha-3 | běží` není chyba: zavolej `job_status`, výsledek přijde. Zrušení: `cancel: true`.

## Model
| Kód | Oprava |
|---|---|
| `NOT_BAKED` | povrch je z uzlů a do GLB se nedostane: ulož `at.save(out / "x.blend")` a `process_model action="bake" path="x.blend"` |
| `SCALE_NOT_APPLIED`, `NEGATIVE_SCALE` | `at.apply_all(o)` |
| `DOUBLE_VERTS`, `LOOSE_VERTS`, `ZERO_FACES`, `FLIPPED_NORMALS` | `at.clean(o)` |
| `NON_MANIFOLD` | smaž vnitřní plochy, nebo spoj `at.boolean(a, b, "UNION")`; u papíru a listů nevadí |
| `DETACHED_PART` | přisuň díl, ať se s ostatními prolíná o 1–3 % |
| `BELOW_GROUND` | počátek patří dolů doprostřed |
| `NO_UV` | `at.unwrap(o)` |
| `NO_MATERIAL` | `at.material(...)` a přiřadit |
| `FLAT_SHADING` | `at.smooth(o)`; u low-poly stylu nech být |
| `STRANGE_SIZE` | rozměry v metrech |
| `TOO_MANY_TRIS`, `BIG_FILE` | `process_model action="lowpoly"`, nebo `"bake"` |
| `HEAVY_TEXTURES` | `process_model action="compress" texture_size=1024` |

## Tisk
| Kód | Oprava |
|---|---|
| `PRINT_OPEN` | zavři díry; plochám dej tloušťku `at.modifier(o, "SOLIDIFY", thickness=0.002)` |
| `PRINT_PARTS` | prolínající se tělesa spoj přes `UNION` |
| `PRINT_THIN` | stěna aspoň 1,2 mm |
| `PRINT_OVERHANG` | otoč model, spodní hranu sraž na 45°, jinak ohlas podpěry |
| `PRINT_NO_BASE` | polož ho na rovnou stranu |
| `PRINT_SIZE` | 80 mm je ve skriptu 0.08 |

Hlášení je rada. Když je věc záměr, nech ji a uživateli to řekni.
