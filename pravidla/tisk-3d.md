---
id: tisk-3d
about: Model pro 3D tiskárnu: uzavřené těleso, tloušťky, převisy, vůle, milimetry, export STL.
when: 3D tisk, tiskárna, vytisknout, STL, 3MF, slicer, filament, pryskyřice, stojánek, držák, krabička, závit, vůle
---
# Model pro 3D tisk

Pro oko stačí povrch, tiskárna potřebuje **uzavřené těleso**. Nejjistější cesta je Blender (karta `blender`).

## Zeptej se nebo zvol
Rozměr v milimetrech, k čemu to bude, struna (FDM), nebo pryskyřice. Bez odpovědi počítej se strunou a tryskou 0,4 mm a napiš to.

## Rozměry pro strunu, tryska 0,4 mm
| Co | Nejméně |
|---|---|
| stěna; namáhaná stěna | 1,2 mm; 2–3 mm |
| volně stojící kolík | průměr 3 mm |
| vystouplý nebo vyrytý nápis | tah 0,8 mm, hloubka 0,6 mm |
| vůle: zasouvá se; drží natěsno | 0,3–0,4 mm; 0,1–0,2 mm na každé straně |
| otvor na šroub M3 | průměr 3,4 mm |
| dno a víko | 1 mm |

Pryskyřice zvládne zhruba polovinu, duté těleso v ní ale potřebuje dva otvory na vytečení. Čísla jsou výchozí odhad, každá tiskárna se liší: u víka a spojů nejdřív vytiskni malý zkušební kousek.

## Tvar
- **Převis do 45°** od svislice jde bez podpěr. Hranu zespodu sraž na 45°, ne zaobli.
- Most mezi dvěma podpěrami do 10 mm.
- Široká **rovná plocha dole**. Spodní hranu sraž o 0,4 mm, první vrstva se roztéká.
- Vodorovná kulatá díra nahoře spadne: udělej ji ve tvaru kapky.
- Vrstvy jsou nejslabší v tahu nahoru. Háček proto tiskni **naležato**.
- Vnitřní roh zaobli o 1–2 mm, jinak tam praskne.
- Velké a složité rozděl na díly s kolíky.

## Těleso
1. Žádné plochy bez tloušťky: list papíru i vlajka musí mít objem.
2. Díly, které se prolínají, spoj booleanem do **jednoho** tělesa.
3. Žádné díry, normály ven, žádné plochy uvnitř. V Blenderu `at.clean(o)`, zkontroluje to `check_model` s `print: true`.
4. Textura se nevytiskne. Kresbu udělej jako reliéf aspoň 0,6 mm.

## Milimetry
Modul pracuje v metrech, tiskový program bere číslo v STL jako milimetry. Převeď je takhle, nebo hotový soubor přes `process_model action="convert" format="stl"`:
```python
at.export_stl([drzak], out / "drzak.stl")            # převod na milimetry udělá sama
```
`check_model path="out/drzak.stl" print=true` vypíše rozměr v mm, stěny, převisy a počet těles. Krabička 80 mm nesmí mít 0,08 ani 80 000.

Ve webu: `STLExporter` z `three/addons/exporters/STLExporter.js`, předtím `scale.setScalar(1000)` a otočení, protože tisk má nahoru **osu Z**. Na booleany ve webu je knihovna `manifold-3d` (Apache-2.0), vrací vždy uzavřené těleso; modul ji zatím nemá.

## Předání
Napiš rozměr v mm, jak položit na podložku, jestli jsou potřeba podpěry, výplň (15 % ozdoba, 40 % namáhané) a co jsi neověřil. **Nic, co nese člověka, drží zátěž nad hlavou, jde do elektřiny nebo se dotýká jídla, neoznačuj za bezpečné.**
