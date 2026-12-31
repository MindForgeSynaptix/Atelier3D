---
id: vyber-enginu
about: Který engine zvolit podle zadání.
when: který engine, čím začít, web nebo blender, hra, VR, mapa, react, python
---
# Který engine

Když si uživatel vybral sám, nepřemlouvej ho. Jinak první shoda odshora:

| Zadání | Engine |
|---|---|
| model, soubor GLB nebo STL, obrázek, sochání | **Blender** |
| zeměkoule, mapa, skutečné místo, letadla, družice | **CesiumJS** |
| 3D uvnitř webu v Reactu | **React Three Fiber** |
| virtuální realita, výstava v prohlížeči, pár řádků HTML | **A-Frame** |
| hra v Pythonu, výuka programování | **Panda3D** |
| větší webová hra s fyzikou, postavami a rozhraním | **Babylon.js** |
| lehká hra pro telefon, reklama, konfigurátor | **PlayCanvas** |
| cokoli jiného na webu | **three.js** |

## Porovnání
| | three.js | R3F | Babylon.js | PlayCanvas | A-Frame | CesiumJS | Panda3D |
|---|---|---|---|---|---|---|---|
| Jazyk | JavaScript | TypeScript | JavaScript | JavaScript | HTML | JavaScript | Python |
| Knihovna v modulu | 0.187.0 | 9.8.2 | 9.40.0 | 2.25.0 | 1.8.0 | 1.148.1 | 1.10.16 |
| Fyzika | Rapier zvlášť | rapier zvlášť | Havok zvlášť | ammo zvlášť | doplněk | ne | Bullet uvnitř |
| Osa nahoru | Y | Y | Y | Y | Y | od středu Země | **Z** |
| `start_project` | ano | `react` | `babylon` | `playcanvas` | `aframe` | `cesium` | `panda` |
| Kontrola modulu | plná | plná | plná | plná | plná | základní | snímek |
| Pro malý model | nejlepší | dobrý | dobrý | střední | nejsnazší | střední | střední |

## Osy, jednotky a začátek
Jiný engine než three.js založí `start_project engine="babylon"` a podobně: dostaneš světlo, stíny, odrazy, kameru a ukázkový model. Hotové věci z `list_parts` a herní systémy jsou jen pro three.js, proto ho ber vždy, když uživatel nechce jiný.

Všude metry. Blender a Panda3D mají **Z nahoru**, ostatní Y. Export GLB to převede sám. Předek modelu: v Blenderu −Y, v GLB +Z.

## Spojení
Model udělej v Blenderu nebo ze stavebnice, ulož jako GLB a použij kdekoli. Stejný model tak poslouží na webu, ve hře i na obrázek.
