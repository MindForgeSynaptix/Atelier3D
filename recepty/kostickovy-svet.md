---
id: kostickovy-svet
about: Svět z kostek: rychlé zobrazení, kopání a stavění, úseky, uložení.
when: minecraft, kostky, voxel, bloky, kopat, stavět, chunk, nekonečný svět
---
# Kostičkový svět

Krajina se stromy a vodou je hotová: díl `voxels`. Tahle karta je pro hru, kde se kope a staví.

## Zásady
- **Data zvlášť, zobrazení zvlášť.** Mapa `"x,y,z" → druh` je pravda, `InstancedMesh` ji jen ukazuje.
- Kreslí se jen kostky, které mají volnou aspoň jednu stranu (M02).
- Odebrání: **poslední instance se přesune na volné místo** a `count` klesne o jednu (M07).
- Po změně instancí `computeBoundingSphere()`, jinak paprsek nové kostky nenajde.
- Pixelové textury s `NearestFilter`. Barva mlhy = barva oblohy.

```js main.js
const TYPES = { grass: '#69a244', dirt: '#7a5638', stone: '#86888c' }, SIDES = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const world = new Map(), slot = new Map(), order = [], key = (x, y, z) => `${x},${y},${z}`;
const cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ roughness: 0.95 }), 20000);
cubes.count = 0; cubes.castShadow = cubes.receiveShadow = true; cubes.name = 'kostky'; scene.add(cubes);
const m = new THREE.Matrix4(), c = new THREE.Color();

const hidden = (x, y, z) => SIDES.every(([a, b, d]) => world.has(key(x + a, y + b, z + d)));
function show(k) {
  const [x, y, z] = k.split(',').map(Number); if (slot.has(k) || !world.has(k) || hidden(x, y, z)) return;
  const i = cubes.count++; slot.set(k, i); order[i] = k;
  cubes.setMatrixAt(i, m.makeTranslation(x, y + 0.5, z)); cubes.setColorAt(i, c.set(TYPES[world.get(k)]));
}
function hide(k) {
  const i = slot.get(k); if (i === undefined) return; const last = --cubes.count, moved = order[last];
  cubes.getMatrixAt(last, m); cubes.setMatrixAt(i, m); cubes.getColorAt(last, c); cubes.setColorAt(i, c);
  order[i] = moved; slot.set(moved, i); slot.delete(k);
}
function refresh() { cubes.instanceMatrix.needsUpdate = true; if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true; cubes.computeBoundingSphere(); }
function dig(x, y, z) { const k = key(x, y, z); if (!world.delete(k)) return; hide(k); for (const [a, b, d] of SIDES) show(key(x + a, y + b, z + d)); refresh(); }
function build(x, y, z, type) { const k = key(x, y, z); if (world.has(k)) return; world.set(k, type); show(k); for (const [a, b, d] of SIDES) if (hidden(x + a, y + b, z + d)) hide(key(x + a, y + b, z + d)); refresh(); }

for (let x = -12; x < 12; x++) for (let z = -12; z < 12; z++) { const h = 3 + Math.round(1.6 * Math.sin(x * 0.35) + 1.4 * Math.cos(z * 0.3)); for (let y = 0; y < h; y++) world.set(key(x, y, z), y === h - 1 ? 'grass' : y > h - 3 ? 'dirt' : 'stone'); }
for (const k of world.keys()) show(k); refresh();

const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
addEventListener('click', (e) => { // klik kope, s klávesou Shift staví
  mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObject(cubes)[0]; if (!hit) return;
  const [x, y, z] = order[hit.instanceId].split(',').map(Number), n = hit.face.normal;
  if (e.shiftKey) build(x + n.x, y + n.y, z + n.z, 'stone'); else dig(x, y, z);
});
const top = (x, z) => { let y = 0; while (world.has(key(x, y, z))) y++; return y; };
for (let i = 0; i < 4; i++) { build(-6, top(-6, -6), -6, 'stone'); dig(4, top(4, 6) - 1, 6); } // ukázka: sloup a jáma
camera.position.set(19, 15, 24); controls.target.set(0, 2, 0);
```

## Větší svět
Rozděl ho na úseky 32 × 32 a každý ať má vlastní mesh. Načítej jen úseky v okolí hráče, jeden za snímek (`requestIdleCallback`), vzdálené uvolni `dispose()` (M06). Změny hráče ulož zvlášť a po vygenerování je přidej. Uložení: `localStorage.setItem('svet', JSON.stringify({ seed, zmeny }))`.
