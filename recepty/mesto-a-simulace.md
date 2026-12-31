---
id: mesto-a-simulace
about: Město a budovatelská hra: mřížka, výběr myší, krok simulace, auta.
when: město, simcity, budovatelská hra, strategie, mřížka, silnice, auta, simulace, tile
---
# Město a simulace

**Jen město na pohled:** díl `city`, v noci `"lights": 1.6` a `"bloom"`. Hotová scéna je `scene-mesto.json`.

## Stavba hry
| Část | Úkol | Pravidlo |
|---|---|---|
| `City` | mřížka políček, obyčejná data | nezná three.js |
| `simulate()` | růst, proud, obyvatelé | jednou za sekundu, ne každý snímek (S03) |
| `view(tile)` | mesh podle políčka | mění se jen změněné (S04) |
| výběr | paprsek z myši, `userData` drží políčko (S05) | pohyb myši nejvýš 60× za sekundu (S08) |

```js main.js
const SIZE = 12, tiles = [], meshes = new Map(), pick = [];
const geo = new THREE.BoxGeometry(0.86, 1, 0.86).translate(0, 0.5, 0), flat = new THREE.BoxGeometry(1, 0.1, 1).translate(0, -0.05, 0);
const mats = Object.fromEntries(Object.entries({ grass: '#7ba05b', road: '#4b4e55', home: '#d9b48a', shop: '#6fa3c7', hover: '#ffe08a' }).map(([k, c]) => [k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })]));
for (let x = 0; x < SIZE; x++) for (let y = 0; y < SIZE; y++) {
  const tile = { x, y, type: x % 4 === 0 || y % 5 === 0 ? 'road' : 'grass', level: 0, dirty: true }; tiles.push(tile);
  const base = new THREE.Mesh(flat, mats.grass); base.position.set(x - SIZE / 2, 0, y - SIZE / 2); base.receiveShadow = true; base.name = `policko ${x},${y}`; base.userData.tile = tile; tile.base = base; scene.add(base); pick.push(base);
}
const at = (x, y) => tiles[x * SIZE + y] && x >= 0 && y >= 0 && x < SIZE && y < SIZE ? tiles[x * SIZE + y] : null;
const nearRoad = (t) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(t.x + a, t.y + b)?.type === 'road');

let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function simulate() { for (const t of tiles) if ((t.type === 'home' || t.type === 'shop') && t.level < 4 && nearRoad(t) && rnd() < 0.35) { t.level++; t.dirty = true; } }
function view(t) {
  t.dirty = false; t.base.material = t.type === 'road' ? mats.road : mats.grass;
  if (t.type !== 'home' && t.type !== 'shop') { meshes.get(t)?.removeFromParent(); meshes.delete(t); return; }
  let b = meshes.get(t); if (!b) { b = new THREE.Mesh(geo, mats[t.type]); b.position.copy(t.base.position); b.castShadow = b.receiveShadow = true; b.name = `dum ${t.x},${t.y}`; scene.add(b); meshes.set(t, b); }
  b.scale.y = 0.4 + t.level * 0.55;
}
const setType = (t, type) => { if (t && t.type !== type) Object.assign(t, { type, level: 0, dirty: true }); };

let tool = 'home', hover = null, wait = 0; const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(9, 9);
addEventListener('pointermove', (e) => mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1));
addEventListener('click', () => setType(hover, tool));
addEventListener('keydown', (e) => { tool = { 1: 'home', 2: 'shop', 3: 'road', 4: 'grass' }[e.key] ?? tool; });
updates.push((t, dt) => {
  if ((wait += dt) >= 1) { wait = 0; simulate(); }
  for (const tile of tiles) if (tile.dirty) view(tile);
  ray.setFromCamera(mouse, camera); const next = ray.intersectObjects(pick)[0]?.object.userData.tile ?? null;
  if (next !== hover) { if (hover) hover.dirty = true; hover = next; if (hover) hover.base.material = mats.hover; }
});
for (const t of tiles) if (t.type === 'grass' && rnd() < 0.55) setType(t, rnd() < 0.7 ? 'home' : 'shop');
for (let i = 0; i < 9; i++) simulate();
camera.position.set(10, 9, 12); sun.shadow.camera.left = sun.shadow.camera.bottom = -10; sun.shadow.camera.right = sun.shadow.camera.top = 10; sun.position.set(8, 14, 6);
```

## Dál
- **Auta** jezdí po grafu: každá silnice má body vjezdu a výjezdu, auto si na konci úseku vybere další (S13). Hotové v kartě `doprava-po-cestach`.
- **Uložení:** stačí `tiles.map((t) => [t.type, t.level])` a vzor z karty `rozhrani-a-ukladani`.
- **Proud** se šíří po sousedech do šířky od elektrárny (S15).
- Kontrola hlásí `NOT_INSTANCED`. Na mapě 12 × 12 to nevadí, od 30 × 30 přejdi na `InstancedMesh` pro políčka i každý druh domu.
- Každá budova ať umí sama: `simulate()`, `view()`, `dispose()` (S14).
