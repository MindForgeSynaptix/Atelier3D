---
id: hory-a-jezero
about: Horské jezero nebo údolí mezi štíty, sníh na vrcholech, rozbřesk s mlhou.
when: jezero, horské jezero, pleso, rybník, hory, štíty, velehory, Alpy, Tatry, údolí, kotlina, vodní plocha, břeh, rozbřesk, svítání, ráno, východ slunce, úsvit, ranní mlha, lake, mountains, dawn, sunrise
---
# Hory a jezero

Terén s jezerem i štíty je hotový, vlastní nepiš. Hladinu dělá díl `water` v y = 0.

```json scene.json
{ "light": "dawn", "camera": { "from": [-17, 2.8, 8], "look": [28, 9, -15], "fov": 52 }, "items": [
  { "id": "udoli", "part": "terrain", "seed": 7, "params": { "radius": 110, "height": 46, "edge": 0, "lake": 24, "peaks": 1, "snow": 0.45 } },
  { "id": "jezero", "part": "water", "params": { "waves": 0.04 } },
  { "id": "les", "part": "biome", "on": "udoli", "at": [0, 0], "params": { "kind": "tajga", "radius": 60 } },
  { "id": "rakosi", "part": "thing", "on": "udoli", "params": { "kind": "orobinec" }, "scatter": { "count": 90, "gap": 0.5, "inside": 34, "height": [-0.3, 0.25], "slope": 1 } },
  { "id": "ptaci", "part": "boids", "at": [6, 15, -6], "params": { "count": 14, "radius": 16, "height": 4 } } ] }
```

## Terén
| Parametr | Co dělá |
|---|---|
| `lake` | poloměr jezera uprostřed; terén aspoň 3× větší |
| `peaks` | 0 = kopce, 1 = štíty; k nim `height` 25 až 60 |
| `snow` | 0.3 = jen špičky, 0.5 = horní polovina hor, 1 = všude |
| `seed` | jiný tvar břehu i hor; zkus tři a nech nejlepší |

Funguje jen s `edge: 0`. Rybník na louce: `radius: 45, height: 3, lake: 12`, bez `peaks`, `biome` `louka`.

## Kamera
Bez `camera` si scéna s jezerem dobrý záběr zvolí sama. Vlastní:
- Nejlepší záběr je **nízko nad vodou u břehu** (výška 2 až 4 m, vzdálenost od středu asi 0,75 × `lake`) směrem přes hladinu. Nic v popředí nepřekáží.
- `look` dej na protější svah ve výšce 6 až 10 m, ať je vidět břeh i vrcholky. Z výšky vypadá jezero jako díra.
- U `dawn` vychází slunce ve směru **[+x, −z]**. Pohled tam ukáže záři a odlesk na vodě, pohled na druhou stranu osvětlené vrcholky.

## Rozbřesk
- `light: "dawn"`: růžový pás oblohy, údolí v chladném stínu, vrcholky už svítí. Tmavší les je v pořádku.
- Hustší mlha: `"fog": { "near": 0.1, "far": 2 }`, násobky velikosti scény. Barvu nech, sedí k obloze.
- Klidná voda `waves` do 0.06. Větší vlny patří na moře.

## Co přidat
Molo, loďku nebo chatu jako vlastní díl na břeh (karta `vlastni-dil`). Balvany do mělčiny: `rock` se `scatter.height` [-0.5, 0.3]. Loďku, lekníny nebo kruhy na vodě polož na hladinu: `"on": "jezero"`. S `"on": "udoli"` klesnou na dno (`UNDER_WATER`).
