---
id: ostrov-a-krajina
about: Ostrov, louka nebo les: terén, voda, stromy, kameny, správné pořadí.
when: ostrov, krajina, příroda, les, stromy, moře, terén, kameny, pláž, louka, zahrada, náves, cesta, tráva, listí, podzim, zima, jaro, roční období, scatter
---
# Ostrov a krajina

## Pořadí
1. Terén a voda. 2. Hlavní objekt (stavba, skála). 3. Velké stromy. 4. Kameny. 5. Drobnosti. 6. Světlo a kamera.

```json scene.json
{ "light": "golden", "camera": { "from": [38, 13, 40], "look": [0, 4, 0], "fov": 36 }, "items": [
  { "id": "ostrov", "part": "terrain", "seed": 21, "params": { "radius": 26, "height": 9 } },
  { "id": "more", "part": "water", "params": { "waves": 0.18 } },
  { "id": "vysoke", "part": "pine", "on": "ostrov", "params": { "height": 6.5 }, "scatter": { "count": 34, "seed": 2, "gap": 2.2, "height": [1.6, 7], "slope": 0.8, "scale": [0.7, 1.2] } },
  { "id": "mlade", "part": "pine", "on": "ostrov", "params": { "height": 2.4, "leaf": "#41703f" }, "scatter": { "count": 60, "seed": 9, "gap": 1.1, "height": [1.2, 8], "slope": 0.9 } },
  { "id": "kameny", "part": "rock", "on": "ostrov", "params": { "size": 1.4 }, "scatter": { "count": 40, "seed": 5, "gap": 1.4, "height": [-0.7, 0.9], "slope": 2, "scale": [0.3, 1.9] } },
  { "id": "ptaci", "part": "boids", "at": [0, 15, 0], "params": { "count": 24, "radius": 16, "height": 4 } } ] }
```

## Rady
- `edge: 1` udělá ostrov s pláží, `edge: 0` souvislou krajinu do dálky. Jezero a štíty: karta `hory-a-jezero`.
- `height` ve `scatter` je **výška terénu**, kde smí věc stát. Tak zůstanou stromy nad pláží a kameny u vody.
- Les, louku i poušť osází jeden díl `biome` (recept `krajina-z-knihovny`), jednotlivé druhy díl `thing`.
- Dvě velikosti stromů vypadají líp než jedna. Přidej třetí jen pro solitéry.
- `avoid: [[x, z, poloměr]]` nechá volno kolem stavby a před kamerou.
- Málo místa hlásí `SCATTER_FULL`: zmenši `gap` nebo rozšiř `height`.
- Les nedělej rovnoměrný. Dvě rozmístění se středem (`center`) a menším `inside` udělají shluky a paseku.

## Louka, náves, zahrada
```json
{ "light": "golden", "season": "autumn", "items": [
  { "id": "zem", "part": "terrain", "params": { "radius": 30, "height": 1.2, "edge": 0 } },
  { "id": "plac", "part": "path", "on": "zem", "params": { "points": [[0, 0]], "width": 9, "kind": "stone" } },
  { "id": "cesta", "part": "path", "on": "zem", "params": { "points": [[3, 3], [10, 8], [22, 9]], "width": 2.2 } },
  { "id": "stromy", "part": "tree", "on": "zem", "scatter": { "count": 14, "gap": 5, "inside": 24, "avoid": [[0, 0, 7]] } },
  { "id": "trava", "part": "grass", "on": "zem", "scatter": { "count": 500, "gap": 0.6, "inside": 20, "avoid": [[0, 0, 4.8]] } } ] }
```
- `season` přebarví zem, stromy a trávu najednou: `spring`, `summer`, `autumn`, `winter`. Barva v `params` má přednost.
- Holá zem vypadá nedodělaně. Cesta, prostranství a pár set trsů trávy ji oživí skoro zadarmo.
- V záběru před kamerou nech přes `avoid` místo, ať strom nezakryje hlavní věc.

## Vlastní terén
Výška je součet vln: velké kopce, menší třetinovou silou, drobné desetinovou. Barva podle **výšky a sklonu**: strmé = skála, nízké = písek, ostatní tráva. Nikdy podle samotné výšky, jinak vzniknou vodorovné pruhy. Vzor je v `parts/terrain.js`.

## Voda
Průhledná, drsnost do 0,15, vlny ve vertex shaderu. Pod hladinou musí být dno, jinak je vidět prázdno. U břehu pomůže světlejší pruh: to je dno, které prosvítá.
