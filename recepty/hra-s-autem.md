---
id: hra-s-autem
about: Jízda autem a závod: nastupování, smyk, nárazy, rampa, trať s branami, koly a časem, vlastní vozidlo.
when: auto, jízda, závod, závodní hra, vozidlo, trať, okruh, kola, drift, smyk, motokára, terén, náklaďák, řidič
---
# Hra s autem

Základ je karta „hra-ze-systemu“. Systém `vehicle` umí nastoupit (E), plyn a brzdu, zatáčení, ruční brzdu (mezerník), houkačku (H), odpružení i poškození. **Ty navrhni trať a okolí.**

```js hra.js
const { world, vehicle, hud, objects } = game.setup({
  world: { floor: 180, kind: 'grass' }, player: { at: [3, 0, 5] }, vehicle: {}, objects: {}, weather: { kind: 'clear', time: 17 },
  hud: { minimap: true, title: 'Okruh', intro: 'Dvě kola co nejrychleji. Nastup klávesou E, mezerník je ruční brzda.' }, sound: { music: 'adventure' }, progress: { best: 'time' },
});
const auto = vehicle.spawn('car', [0, 2], { turn: 180, color: '#c23b2e' }); // turn 180 = kouká k −z, tedy vpřed
vehicle.spawn('jeep', [8, 3], { turn: 200 });

// trať: brány po směru jízdy, mezi nimi asfalt
const trat = [[0, -8], [0, -50], [-20, -66], [-46, -58], [-52, -30], [-34, -8], [-16, 6]];
trat.forEach(([x, z], i) => {
  const [a, b] = trat[(i + 1) % trat.length], delka = Math.hypot(a - x, b - z);
  const kus = game.add(new game.THREE.PlaneGeometry(9, delka + 7).rotateX(-Math.PI / 2), game.surface(game.THREE, 'plaster', { color: '#4a4d52', size: [9, delka + 7] }), 'asfalt');
  kus.position.set((x + a) / 2, 0.012 + i * 0.006, (z + b) / 2); kus.rotation.y = Math.atan2(a - x, b - z); kus.castShadow = false;
});
const zavod = vehicle.race(trat, { laps: 2, width: 9 });

// okolí: pneumatiky v zatáčkách, bedny, které jde rozrazit, rampa
for (const [x, z] of [[7, -56], [-20, -74], [-54, -66], [-60, -30], [-36, 0]]) for (let i = 0; i < 4; i++) world.block(x + i * 1.1, 0, z, 1, 0.8, 1, { color: i % 2 ? '#d8d4cc' : '#b8342a', kind: 'plaster', name: 'svodidlo' });
for (const [x, z] of [[-49, -44], [-50.5, -44], [2, -30]]) objects.crate([x, z]);
for (let i = 0; i < 6; i++) world.block(16, 0, -20 - i * 1.2, 4, 0.2 + i * 0.2, 1.2, { kind: 'wood', name: 'rampa' });

// čas a konec
game.updates.push(() => { if (zavod.started && !zavod.over) hud.objective(`${zavod.time.toFixed(1)} s, kolo ${zavod.lap + 1} z ${zavod.laps}`); });
game.on('enter', () => { if (!zavod.started) hud.objective('projeď svítící bránou'); });
game.on('restart', () => hud.objective('nastup do auta'));
game.on('raceDone', ({ time, best }) => game.win(`Cíl za ${time.toFixed(1)} s`, `Nejrychlejší kolo ${best.toFixed(1)} s.`));
game.on('wreck', ({ vehicle: v }) => { if (v === auto) game.lose('Auto je na odpis'); });
```

## Pravidla
- Druhy: `car`, `jeep` (nejlíp zdolá terén), `truck` (těžký, prorazí skoro vše), `kart` (malá a obratná). Vlastní: `vehicle.define('zavodak', { like: 'car', speed: 38, power: 14, color: '#2f5fd0' })`.
- Trať dělej širokou aspoň 8 m a zatáčky s poloměrem aspoň 12 m. Rovinka ať má přes 40 m.
- Vyjede jen schod do 0,4 m. Rampu skládej ze stupňů po 0,2 m, nebo použij terén.
- Pod autem se vše vyšší než 0,45 m bere jako překážka. Bedny a sudy se při nárazu rozbijí.
- Déšť a sníh zhorší přilnavost: `weather.set('rain')` uprostřed závodu změní celou jízdu.
- Vzdálenosti: 100 km/h je 28 m/s, takže na sto metrů potřebuješ jen čtyři sekundy.
