---
id: hra-ze-systemu
about: Celá hra z hotových systémů: hráč, nepřátelé, zbraně, klíč a dveře, rozhraní, ukládání. Střílečka, skákačka, dobrodružství.
when: brána, dveře, průchod, otevřít, hra s postavou, střílečka, FPS, z očí, za zády, shora, skákačka, plošinovka, dobrodružství, RPG, zombie, vlny nepřátel, boss, aréna, zbraň, inventář, brašna, zdraví, systém, komponenta
---
# Hra z hotových systémů

`start_project` s `template: "game"`, kód přijde na místo řádku `// … hra …`. Systémy jsou hotové a propojené: zásah sám ubere zdraví, blikne, zazní a ukáže číslo. **Ty vymýšlíš svět, cíl a pravidla.** Přírodu osadí `things.biome('louka')` (recept `hra-v-lese`).

```js hra.js
const { world, hud, player, items, objects, enemies } = game.setup({
  world: { floor: 60, kind: 'grass' }, hud: { minimap: true, compass: true }, sound: { music: 'adventure', ambience: 'wind' },
  player: { at: [0, 0, 18], jumps: 2, dash: true, lives: 2 }, weapons: { give: ['pistol', 'shotgun'], grenades: 2 },
  items: {}, objects: {}, enemies: {}, save: {},
});
// svět: zdi [x, z, šířka, hloubka], brána na klíč, uvnitř krystal
for (const [x, z, w, d] of [[-6, 0, 8, 0.8], [6, 0, 8, 0.8], [-10, -8, 0.8, 16], [10, -8, 0.8, 16], [0, -16, 20.8, 0.8]]) world.block(x, 0, z, w, 3, d, { color: '#8d877c' });
for (const x of [-10, 10]) for (const z of [0, -16]) world.block(x, 0, z, 2, 4.4, 2, { color: '#7d776c', name: 'věž' });
objects.door([0, 0], { width: 3.6, height: 2.7, key: 'klic' });
for (const x of [-3, 3]) objects.torch([x, 2.1, 0.55]);
objects.crate([5, 5], { drop: { mince: 0.7, lektvar: 0.3 } }); objects.crate([-7, 9], { drop: 'naboje' }); objects.barrel([7, 7]);
objects.checkpoint([0, 9]); objects.sign([2.4, 14], 'Klíč hlídají na východě', { turn: -15 });
items.place('klic', [18, 4]); items.place('krystal', [0, -13]);
// nepřátelé
enemies.spawn('walker', [14, 5], { patrol: [[14, 5], [20, 8], [20, 0]] }); enemies.spawn('shooter', [20, 2]);
enemies.spawn('brute', [0, -7]); for (const x of [-4, 4]) enemies.spawn('runner', [x, -11]);
// cíl
game.on('pickup', ({ name }) => { if (name === 'klic') hud.objective('odemkni bránu pevnosti'); if (name === 'krystal') game.win('Krystal je tvůj!'); });
game.on('restart', () => hud.objective('najdi klíč na východě'));
```

## Jiný druh hry
| Hra | Změň |
|---|---|
| z očí | `camera: { mode: 'first', fov: 75 }` |
| shora s vlnami | `camera: { mode: 'top', distance: 15 }`, `enemies.waves([{ walker: 4 }, { runner: 6, brute: 1 }, { boss: 1 }])`, `game.on('wavesDone', () => game.win())` |
| skákačka z boku | `camera: { mode: 'side', distance: 11 }`, `world: { floor: 0 }`, plošiny `world.block`, `objects.platform` |
| dobrodružství | `items.define`, `items.recipe`, `items.shop`, `objects.interact(kamen, { text, action })` |
| se společníkem | `enemies.spawn('ally', [1, 17])` |
| s příběhem, úkoly a dovednostmi | karta „hra-s-pribehem“ |
| s autem nebo závod | karta „hra-s-autem“ |
| s počasím a nocí | `weather: { kind: 'rain', time: 20 }`, druhy: clear, clouds, rain, storm, snow, fog, sand |
| s lany, vlajkou, lítačkami | `ropes: {}`, karta „spoje-a-lana“ |
| ve dvou jazycích | `language: { words: { en: { 'Najdi klíč': 'Find the key' } } }` |
| když něco nefunguje | `debug: {}`, F9, karta „ladeni-a-vykon“ |
| s hlavním menu | `hud: { title: 'Název', intro: 'O co jde.' }` |

## Pravidla
- Všechny systémy zapni **jedním** `game.setup`, na pořadí nezáleží. Funkce a parametry ukáže `list_parts query="enemies"`.
- Co postavíš hned, vrátí se s novým kolem samo. Co vznikne za hry, zmizí.
- Vlastní pravidla patří do `game.on('kill' / 'pickup' / 'checkpoint', …)`, čas do `game.after(5, () => …)`. Nic neměň v `systems/`.
- Skok: mezera nejvýš 70 % z `player.leap.walk` (s výchozím nastavením 2 m), schod nejvýš 1 m.
- Nepřítele nestav blíž než 8 m od začátku.
- Vlastní věc s kolizí: `const s = world.solid(kridla)`. Průchod otevře `world.collide(s, false)`, nové kolo ho samo zavře. Křídla brány dej do jiné skupiny než sloupy, jinak se dá projít i jimi. Hlavní stavby vymodeluj sám a přidej kolo detailů, kvádry nestačí.
- Hlavní cíl musí jít splnit. `check_scene` hru projde klávesami a řekne, jestli ji dohrál a kam se nedostal. Najde předměty, věci z `objects` a zóny; vlastní úkol mimo ně zahraj sám. `player.teleport` přeskočí i zavřenou bránu, takže výhru nedokazuje.
