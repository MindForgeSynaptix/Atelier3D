---
id: hra-s-pribehem
about: Hra s příběhem: postavy a rozhovory s volbami, úkoly, zkušenosti a dovednosti, střídání dne, noci a počasí.
when: příběh, RPG, dobrodružství, rozhovor, dialog, NPC, úkol, quest, deník, zkušenosti, úroveň, dovednosti, strom dovedností, povolání, kouzlo, mana, schopnost, úspěchy, den a noc, počasí, déšť, sníh, bouřka, mlha
---
# Hra s příběhem

Základ je karta „hra-ze-systemu“. Tady přibývají systémy `story`, `progress` a `weather`. **Vymysli vlastní svět, postavy a texty**, kód je jen vzor zápisu.

```js hra.js
const { world, story, progress, items, enemies, objects, weather } = game.setup({
  world: { floor: 80, kind: 'grass' }, player: { at: [0, 0, 12], lives: 2 }, weapons: { give: 'pistol' },
  weather: { kind: 'clouds', time: 16, day: 10 }, story: {}, progress: { mana: 60 }, items: {}, objects: {}, enemies: {},
  hud: { compass: true, minimap: true }, sound: { music: 'calm' }, save: {},
});
// místo: dům, přístřešek, oheň
world.block(-9, 0, -4, 6, 3, 5, { kind: 'plaster', color: '#d8c7a6' }); world.block(-9, 3, -4, 7, 0.4, 6, { kind: 'wood', color: '#8a4b32' });
for (const x of [8, 11]) for (const z of [-9, -6]) world.block(x, 0, z, 0.3, 2.6, 0.3, { kind: 'wood' });
world.block(9.5, 2.6, -7.5, 4.4, 0.2, 4.4, { kind: 'wood', color: '#7a5230' });
weather.atNight(objects.torch([-5.8, 2, -1.3]));

// úkoly: kroky jdou po sobě, další úkol začne po předchozím
story.quest('byliny', { title: 'Lék pro mlynářku', about: 'Hana potřebuje dva lektvary.', reward: { money: 20, xp: 60 },
  steps: [{ text: 'Najdi lektvary', collect: 'lektvar', count: 2 }, { text: 'Odnes je Haně', bring: 'lektvar', count: 2, to: 'Hana', thanks: 'Zachránil jsi mě. Teď ještě ta cesta…' }] });
story.quest('cesta', { title: 'Bezpečná cesta', after: 'byliny', auto: true, reward: { xp: 80 },
  steps: [{ text: 'Vyžeň zombie', kill: 'walker', count: 2 }, { text: 'Vrať se k Haně', talk: 'Hana' }],
  onDone: () => story.ending('klid', { title: 'Cesta je volná', text: story.get('slib') ? 'Slib jsi dodržel.' : 'Pomohl jsi, i když jsi nic nesliboval.' }) });

// rozhovor: uzly, volby a rozhodnutí, které si hra pamatuje
story.npc('Hana', [-4, 2], { turn: 60, look: { shirt: '#8a4f7a', hair: '#5a3a22' }, talk: () => (story.state('byliny') === 'none' ? {
  start: { text: ['Dobře, že jdeš.', 'Je mi zle a lektvary zůstaly u přístřešku.'], choices: [
    { text: 'Slibuju, že je přinesu.', do: () => { story.set('slib'); story.start('byliny'); } },
    { text: 'Uvidím, co půjde.', do: () => story.start('byliny') }, { text: 'Kdo jsi?', to: 'kdo' }] },
  kdo: { text: 'Hana. Dvacet let tu melu mouku.', to: 'start' } } : 'Dávej na sebe pozor.') });
story.page([3, 5], 'Vzkaz na stojanu', 'Po setmění nechoďte za přístřešek.');
story.secret([24, 22], 2.5, 'Zapomenutá mýtina'); items.place('krystal', [24, 22]);
story.hint('S lidmi mluvíš klávesou E.', { after: 6, until: 'talk' });
items.place('lektvar', [9.5, -7.5]); items.place('lektvar', [14, -3]);
enemies.spawn('walker', [16, -22]); enemies.spawn('walker', [20, -18]);

// postup: body dává úroveň, dovednosti se učí klávesou K
progress.skill('sila', { title: 'Silná ruka', about: 'O 20 % větší poškození.', max: 3, stats: { damage: 0.2 } });
progress.skill('ohen', { title: 'Ohnivá koule', about: 'Schopnost na klávese F.', needs: 'sila' });
progress.ability('koule', { title: 'Ohnivá koule', mana: 20, wait: 1, skill: 'ohen',
  action: ({ from, dir, by }) => { game.combat.shot({ by, from, dir, speed: 18, damage: 40, blast: 2, color: '#ff8a3a', size: 0.2 }); } });
progress.achievement('samotar', { title: 'Průzkumník', about: 'Najdi tajné místo.', on: 'secret', xp: 30 });
game.on('night', () => weather.set('rain', 15));
```

## Pravidla
- Každý úkol má jasný první krok, místo cíle a odměnu. Dvě až tři věty na uzel stačí, voleb nejvýš čtyři.
- Uzel bez `to` a bez voleb rozhovor ukončí. Zavřít ho jde i Esc, takže úkol zadej v `do`, ne časovačem.
- Rozhodnutí ulož `story.set` a **použij ho**: jiný text, jiná odměna, jiný konec.
- Noc a bouřka jsou tma. Důležitá místa osvětli `objects.torch`, vlastní lampu dej do `weather.atNight`.
- Déšť a sníh kloužou a nepřátelé vidí hůř. Pod střechou neprší.
- Povolání: `progress.classes({ mag: { title: 'Mág', about: '…', stats: { mana: 60 } } })`.
