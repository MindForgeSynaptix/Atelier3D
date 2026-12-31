---
id: sculpting
about: Organické tvary: sochání skriptem i ručně, remesh, detail do normálové mapy.
when: sculpt, sochání, organický tvar, skála, postava, hlava, detail, remesh, retopologie
engine: blender
---
# Sculpting

Model neumí táhnout štětcem jako člověk. Organický tvar proto vzniká **skriptem**, nebo sochá uživatel a model připraví vše kolem.

## Skriptem: pět kroků
1. **Hrubá hmota:** koule a kapsle přes sebe, nebo modifikátor Skin nad kostrou z bodů.
2. **Sloučení:** `at.join(...)`, pak `at.modifier(o, "REMESH", mode="VOXEL", voxel_size=0.03)`. Vznikne jeden souvislý povrch.
3. **Velké tvary:** `DISPLACE` s texturou `CLOUDS`, síla 5–10 % velikosti, velké měřítko šumu.
4. **Střední a drobné tvary:** další dvě vrstvy, pokaždé poloviční síla a třetinové měřítko.
5. **Vyhlazení:** `CORRECTIVE_SMOOTH` nebo `SMOOTH` s faktorem 0,5, pak `at.smooth(o)`.

```python
def rock_layers(o, size):
    for i, (scale, power) in enumerate(((0.9, 0.12), (0.3, 0.05), (0.09, 0.015))):
        tex = bpy.data.textures.new(f"sum{i}", "CLOUDS")
        tex.noise_scale = scale * size
        at.modifier(o, "DISPLACE", texture=tex, strength=power * size, mid_level=0.5)
```

Tři vrstvy detailu jsou základ každého organického povrchu: **velké, střední, drobné**. Když chybí střední, tvar vypadá jako nafouknutý balónek.

## Ručně: co poradit uživateli
| Záměr | Štětec | Zkratka |
|---|---|---|
| přidat hmotu | Draw, Clay Strips | `X` Draw, `C` Clay |
| táhnout tvar | Grab, Snake Hook | `G` |
| ostrý záhyb | Crease | `Shift+C` |
| srovnat plochu | Flatten, Scrape | `Shift+T` |
| vyhladit | Smooth | drž `Shift` |
| ubírat místo přidávat | | drž `Ctrl` |
| velikost a síla štětce | | `F`, `Shift+F` |
| souměrnost | panel Symmetry, osa X | |

Přepnutí do sochání je `Ctrl+Tab` a volba Sculpt Mode. Postup: hrubý tvar při nízkém rozlišení, `Ctrl+R` (voxel remesh) po každé větší změně, detaily až na konec. V Blenderu 4.3 a novějším jsou štětce v polici dole a zkratky se můžou lišit. Když si nejsi jistý, řekni to.

## Z podrobného modelu do hry
Podrobný model může mít miliony ploch. Do hry jde jednoduchý model a detail se **upeče do normálové mapy**: karta `uv-a-peceni`. V přepisu R28 takhle zůstal z 500 tisíc bodů model se 2 tisíci a zblízka vypadá stejně.

Rychlé zjednodušení je modifikátor `DECIMATE` (`ratio=0.05`). Pro ohýbané postavy nestačí, tam je potřeba retopologie do čtyřúhelníků (QuadriFlow: `bpy.ops.object.quadriflow_remesh(target_faces=4000)`).
