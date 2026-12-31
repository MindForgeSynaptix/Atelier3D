---
id: proceduralni-svet
about: Krajiny a úrovně z náhody, která je pokaždé stejná: semínka, šum, vrstvy, biomy, rozmístění, nekonečný svět.
when: procedurální, generování, náhoda, semínko, seed, šum, noise, biom, nekonečný svět, chunk, úseky, rozmístění, ostrov, jeskyně, řeka
---
# Procedurální svět

## Semínko
- Náhoda jen z generátoru se semínkem, nikdy `Math.random()`.
- **Každá vrstva má vlastní generátor**: terén `seed`, stromy `seed + 1`, kameny `seed + 2`. Přidání kamenů pak nepřehází stromy.
- Společný generátor nevolej podmíněně. Jeden vynechaný krok posune všechno za ním.
- Úsek světa si semínko spočítá ze svých souřadnic, takže vyjde stejně, ať k němu hráč přijde odkudkoli.
```js
const rngFor = (seed, x, z) => { let s = (seed ^ (x * 73856093) ^ (z * 19349663)) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
```

## Šum
- `SimplexNoise` z `three/addons/math/SimplexNoise.js` bere generátor jako `new SimplexNoise({ random: rng })`. Vrací −1 až 1, na 0 až 1 převeď `0.5 * v + 0.5`.
- Sčítej 3–5 vrstev: další má dvojnásobnou hustotu a poloviční výšku.
- Výsledek umocni na 1,5–2,5: z rovnoměrných boulí budou roviny a hory.
- Hřebeny hor: `1 - Math.abs(noise)`. Přirozenější tvary: souřadnice nejdřív posuň jiným šumem.

## Pořadí vrstev
výška → voda → sklon → biom → povrch → velké věci → střední → drobné.

| Pravidlo | Proč |
|---|---|
| písek jen u hladiny, tráva do sklonu 30°, výš skála | jinak roste tráva na stěně |
| biomy z jednoho pomalého šumu rozděleného hranicemi, k nim malé zvlnění | hranice není rovná čára (M09) |
| výšku mezi biomy plynule míchej | jinak vzniknou schody |
| řeku a cestu nejdřív naplánuj jako křivku, pak do ní terén sniž | voda neteče do kopce |

## Rozmístění
- Náhodné body dělají hloučky a díry. Lepší: **mřížka s posunem**, v každém políčku jeden bod vychýlený nejvýš o 40 %.
- Nebo zkoušej body a zahoď každý, který je k jinému blíž než `gap`. Totéž dělá `scatter`.
- Hustotu násob dalším šumem, vzniknou háje a paseky.
- Pořadí: nejdřív velké stromy, k nim keře, potom tráva. Drobné se vyhnou velkým.
- Kolem hlavní věci a cesty nech volno (`avoid`).

## Nekonečný svět
1. Svět rozděl na čtverce (16–64 m) a drž jen ty okolo hráče.
2. Přepočítej, **jen když hráč přejde do jiného čtverce**, ne v každém snímku (R20).
3. Staré čtverce uvolni (`dispose`), nebo přesuň na druhou stranu.
4. Nejvýš jeden nový čtverec za snímek, jinak hra škubne.
5. Okraj schovej do mlhy ve **stejné barvě jako obloha**.
6. Sousední čtverce musí mít na hraně stejnou výšku: počítej ji ze souřadnic světa.
7. Dál než asi 5 km od počátku se obraz třese. Posuň svět zpět k nule.

## Úrovně a bludiště
Vytvoř, pak **ověř**, že se dá dojít od startu k cíli (funkce `distances` v kartě `nepratele-a-chovani`). Když ne, zkus další semínko.

## Ladění
Vypiš semínko na obrazovku. Dobré si zapiš, špatné ti zopakuje chybu. Zkus vždy aspoň tři.
