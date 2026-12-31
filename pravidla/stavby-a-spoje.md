---
id: stavby-a-spoje
about: Zdi se skutečnými otvory, střechy, schody a hlavně jak se díly stýkají, aby neblikaly a neplavaly.
when: dům, stavba, budova, zeď, okno, dveře, střecha, schody, oblouk, věž, hrad, sloup, zábradlí, architektura, spoj, blikání ploch, z-fighting
---
# Stavby a spoje

## Tři dovolené spoje
| Spoj | Jak | Kdy |
|---|---|---|
| **zapuštěný** | díl zajede 5–20 mm do druhého | trám do zdi, noha do desky |
| **předsazený** | vystupuje aspoň o 5 mm, u domu o 2–5 cm | lišta, rám, parapet |
| **mezera** | viditelná spára 3–10 mm | dvířka, prkna, dlažba |

**Zakázané:** dvě plochy přesně v jedné rovině, které koukají stejným směrem. Blikají. Typicky lišta stejně široká jako zeď: uber jí z každé strany 1 cm, nebo ji nech přesáhnout.

- Výšku podpěry **spočítej**, nehádej: `lintel.y = WALL_H - 0.2`. Když se změní zeď, změní se i ostatní.
- Věc nahoře nesmí být větší než to, na čem stojí, pokud to není záměrný přesah (římsa, střecha).
- Tyč, trám a zábradlí **končí v něčem**: ve sloupku, zdi, patce. Nikdy ve vzduchu.

## Zeď má tloušťku
Okno nalepené na rovnou zeď vypadá jako obrázek. Otvor vyřízni, vznikne ostění a v něm stín.
```js
const wall = new THREE.Shape([[0, 0], [6, 0], [6, 3], [0, 3]].map(([x, y]) => new THREE.Vector2(x, y)));
const hole = (x, y, w, h) => wall.holes.push(new THREE.Path([[x, y], [x, y + h], [x + w, y + h], [x + w, y]].map(([a, b]) => new THREE.Vector2(a, b))));
hole(1, 0.9, 1.2, 1.4);
const geo = new THREE.ExtrudeGeometry(wall, { depth: 0.35, bevelEnabled: false });
```
Dveře sahají až k zemi: nedělej je jako díru, ale jako **zářez v obrysu** zdi. Celý vzor je v kartě `stavba-s-okny`.

## Okno a dveře
- Rám zasaď 8–12 cm za líc zdi, sklo doprostřed rámu, parapet přesahuje ven 4–6 cm a do stran 5 cm.
- Svítící okno není žlutá plocha: za sklo dej tmavší místnost s teplým světlem, nebo aspoň závěs a příčky.
- Dveře mají zárubeň, práh, kliku a nahoře stříšku nebo překlad.

## Střecha
Přesahuje zeď do všech stran, má tloušťku 10–20 cm, hřebenáč nahoře, okapovou hranu dole. Zdola nesmí být vidět do prázdného domu.

## Oblouk a kulatá věž
- Otvor, kameny i lišta oblouku musí vzniknout **ze stejných bodů a stejného počtu dílků**, jinak vylezou zuby.
- Na kulaté zdi musí být rám také zakřivený. Rovný se do zdi zařízne.

## Schody a zábradlí
Stupně podle karty `rozmery`, počet = výška / 0,17 zaokrouhlená. Madlo běží rovnoběžně se schody, sloupky po 10–12 cm mezi latěmi, na konci silnější sloupek.

## Dům a terén
Na svahu dům nestojí ve vzduchu: přidej sokl zapuštěný do země, opěrnou zeď nebo zarovnanou plošinu.

## Kontrola
Prohlédni **spoje zblízka** přes `focus`, zespodu i zezadu. Materiál nech jednostranný, oboustranný schová obrácené a chybějící stěny.
