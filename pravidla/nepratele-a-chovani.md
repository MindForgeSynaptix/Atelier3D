---
id: nepratele-a-chovani
about: Nepřátelé a postavy řízené počítačem: stavy, hledání cesty, obcházení překážek, předzvěst útoku.
when: strom chování, behavior tree, rozhodování, nepřítel, soupeř, umělá inteligence, NPC, chování, pronásledování, hledání cesty, pathfinding, A*, navmesh, hlídka, útok, zombie, dav
---
# Nepřátelé a chování

## Stavy
Každý má jednu proměnnou `state` a čas v ní. Přechody drž na jednom místě.

| Stav | Dělá | Přejde, když |
|---|---|---|
| hlídka | chodí mezi body | vidí hráče do 8 m |
| pronásledování | jde k hráči | je do 1,5 m, nebo ho 3 s nevidí |
| **příprava** | stojí, zčervená, napřáhne se 0,4–0,8 s | uplyne čas |
| útok | krátký výpad 0,2 s | vždy |
| odpočinek | 0,6–1 s nic nedělá | uplyne čas |

Bez **přípravy a odpočinku** je útok nefér. Právě ty dávají hráči šanci.

Hranice pro začátek a konec nech různé (všimne si na 8 m, ztratí na 12 m), jinak stav kmitá.

Víc než pět stavů? Strom chování: „vyber první, co jde“ (utéct → útočit → hledat → hlídkovat), každá větev má podmínku a vrací hotovo, nejde, pokračuju. Volba z víc možností: každá dostane body (blízko +, málo zdraví −) a vyhraje nejvyšší, s malou náhodou.

## Vidí hráče?
Vzdálenost, pak úhel (`dot` směru pohledu a směru k hráči nad 0,5), nakonec paprsek proti zdem. Paprsek stačí pětkrát za sekundu, u každého nepřítele v jiném snímku.

## Hledání cesty
| Situace | Řešení |
|---|---|
| volná plocha | rovnou k cíli a obcházet sousedy |
| mřížka, víc nepřátel k jednomu hráči | **jedna mapa vzdáleností** od hráče, každý jde na sousední políčko s nejmenším číslem |
| mřížka, každý jinam | A* |
| členitý terén, patra | navigační síť, knihovna `@recast-navigation/three` (MIT) |

Mapa vzdáleností je pro malou hru nejlepší, spočítá se jednou pro všechny:
```js
function distances(cols, rows, blocked, from) {               // políčka jako index y * cols + x
  const d = new Int32Array(cols * rows).fill(-1), queue = [from]; d[from] = 0;
  for (let i = 0; i < queue.length; i++) { const c = queue[i], x = c % cols, y = (c / cols) | 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b, n = ny * cols + nx;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || blocked[n] || d[n] >= 0) continue; d[n] = d[c] + 1; queue.push(n); } }
  return d;                                                    // −1 = nedostupné
}
```
Přepočítej ji, jen když hráč změní políčko. Stejná funkce rozvede proud po městě a najde nejbližší volné místo (S15). Celá hra je v kartě `hra-bludiste`.

## Pohyb, který nevypadá strojově
- Směr měň plynule, otáčej nejvýš 180–360° za sekundu.
- **Odstup:** od každého souseda blíž než 1 m se kousek odtlač. Jinak se slijí do jednoho.
- Rychlost ±10 % a posunutá fáze animace u každého.
- Hráč má být o 10–20 % rychlejší než pronásledovatel.
- Hejna a davy: díl `boids`.

## Vzhled podle úlohy
Rychlý je štíhlý, silný široký, střelec má nápadnou zbraň. Poznat se musí **podle obrysu**, ne jen podle barvy.

## Objevování
Nikdy nevytvářej nepřítele blíž než 6 m od hráče ani před kamerou. Ohlas ho světlem nebo zvukem 0,7 s předem. Měj strop počtu a mrtvé znovu použij místo vytváření nových.
