---
id: krajina-z-knihovny
about: Les, louka nebo jiná krajina z knihovny věcí jedním zápisem, se solitéry a mýtinou.
when: les, lesní cesta, mýtina, louka s květinami, podzimní les, zimní krajina, poušť, savana, prales, bažina, park, příroda z knihovny, biome, thing
---
# Krajina z knihovny

`biome` udělá porost, `thing` jednotlivé věci. Jména hledej přes `list_parts query="kapradina"`.

```json scene.json
{ "light": "golden", "season": "autumn", "camera": { "from": [3, 2.4, 15], "look": [-1, 1.8, 0], "fov": 48 }, "items": [
  { "id": "zem", "part": "terrain", "seed": 4, "params": { "radius": 45, "height": 2, "edge": 0 } },
  { "id": "cesta", "part": "path", "on": "zem", "params": { "points": [[3, 15], [1, 5], [-3, -4], [2, -18]], "width": 1.8 } },
  { "id": "les", "part": "biome", "on": "zem", "at": [0, 0], "params": { "kind": "listnaty-les", "radius": 40, "clear": 6 } },
  { "id": "padly", "part": "thing", "on": "zem", "at": [-3.6, 2], "rotate": 35, "params": { "kind": "kmen", "state": "moss" } },
  { "id": "balvan", "part": "thing", "on": "zem", "at": [4.2, 0.5], "params": { "kind": "balvan", "state": "moss", "height": 1.5 } },
  { "id": "houby", "part": "thing", "on": "zem", "params": { "kind": "muchomurka", "height": 0.3 }, "scatter": { "count": 12, "center": [-3.4, 3.6], "inside": 1.6, "gap": 0.35 } },
  { "id": "kapradi", "part": "thing", "on": "zem", "params": { "kind": "kapradina" }, "scatter": { "count": 14, "center": [4.4, 1.6], "inside": 2.4, "gap": 0.8 } } ] }
```

## Obměny
| Chceš | Změň |
|---|---|
| léto, zimu | `season`; v zimě je na zemi sníh |
| zasněžené stromy | v `biome` `"state": "snow"` |
| mlhavý prales | `kind: "prales"`, `light: "overcast"` a mlhu scény |
| hory nebo jezero | karta `hory-a-jezero` |
| louku s květinami | `kind: "louka"`, `light: "day"` |
| požářiště | `"state": "burnt"` a díl `smoke` |

## Rady
- `clear` je volný kruh uprostřed. Tam patří stavba, postava nebo ohniště.
- `radius` krajiny drž o kousek menší než terén.
- Kamera ve výšce očí (1,6–2,4 m) ukáže podrost. Z výšky 20 m je vidět jen koruny.
- Hlavní věc scény napiš jako vlastní díl, knihovna je pro okolí.
