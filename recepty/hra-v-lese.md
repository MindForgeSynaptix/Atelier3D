---
id: hra-v-lese
about: Hra v hotové krajině z knihovny: sbírání hub v lese, počasí, stromy s kolizí.
when: hra v lese, houbaření, sbírání, příroda ve hře, krajina ve hře, přežití, průzkum, survival, les, houby, things
---
# Hra v lese

Systém `things` osází celou podlahu. Stromy a balvany mají kolizi, tráva a květiny ne. Porost vznikne až po stavbách, proto jimi neprorůstá.

```js hra.js
const { world, things, objects, weather, hud, combat, player } = game.setup({
  world: { floor: 110 }, player: { at: [0, 0, 14] }, things: { season: 'autumn' }, objects: {},
  weather: { kind: 'clear', time: 16, change: 0 }, hud: { minimap: true }, sound: { ambience: 'wind' }, combat: {},
});
// chalupa a mýtina kolem ní, potom les
world.block(0, 0, 22, 6, 2.8, 5, { kind: 'plaster', color: '#e3d6bb', name: 'chalupa' }); world.block(0, 2.8, 22, 6.8, 0.5, 5.8, { kind: 'roof', color: '#8f4530', name: 'střecha' });
things.biome('listnaty-les', { clear: [[0, 18, 9]] });
things.place('dub', [6, 4], { height: 17 }); things.place('kmen', [-5, 6], { state: 'moss', turn: 30 });
// houby: jedlé dávají bod, muchomůrka ubere
const CIL = 8, houby = []; let kos = 0;
const zasad = (druh, jedla) => { const [x, z] = [game.between(-34, 34), game.between(-40, 8)], o = things.place(druh, [x, z], { height: 0.38, solid: false }); houby.push(o);
  const misto = objects.interact(o, { text: jedla ? 'Sebrat houbu' : 'Sebrat muchomůrku', action() {
    o.visible = false; misto.off = true;
    if (!jedla) { combat.damage(player.actor, 25); hud.notify('Tahle je jedovatá!'); return; }
    kos++; game.addScore(10); hud.notify(`V košíku ${kos} z ${CIL}`);
    if (kos === CIL) game.win('Košík je plný', 'Smaženice bude');
  } }); };
for (let i = 0; i < 14; i++) zasad(['hrib', 'kremenac', 'liska-houba'][i % 3], true); for (let i = 0; i < 6; i++) zasad('muchomurka', false);
game.on('restart', () => { kos = 0; for (const o of houby) o.visible = true; game.after(60, () => weather.set('rain', 20)); });
```

## Dál
- Jiné prostředí je jedno slovo: `things.biome('savana')`, `'bazina'`, `'jehlicnaty-les'`. Seznam ukáže `list_parts query="things"`.
- Zima: `things: { season: 'winter' }` a `weather: { kind: 'snow' }`.
- Na slabším počítači `things: { quality: 0.6 }`.
- Nepřátelé cestu mezi stromy najdou sami.
- Vlastní terén dej přes `world.terrain(…)` dřív než `things.biome(…)`.
