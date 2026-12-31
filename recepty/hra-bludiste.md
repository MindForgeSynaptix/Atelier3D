---
id: hra-bludiste
about: Bludiště shora: postava, nepřátelé s hledáním cesty a přípravou útoku, sbírání, životy, výhra.
when: bludiště, nepřítel, pronásledování, hledání cesty, útěk, pacman, dungeon, sklepení, hra shora
---
# Bludiště s nepřáteli

Kód patří do šablony hry místo `// … hra …`. Mapa: `#` zeď, `*` krystal, `H` hráč, `N` nepřítel. Chování vysvětluje karta `nepratele-a-chovani`.

```js hra.js
const MAP = ['###############', '#H  *#     # *#', '# ## # ### #  #', '#  # *   #   ##', '## # ### ### N#', '#*   #  *#    #', '# ## # ###  # #', '# #N      * # #', '#   ###  #   *#', '###############'], W = MAP[0].length, D = MAP.length, S = 1.4;
const wall = [...MAP.join('')].map((c) => c === '#'), at = (i) => new THREE.Vector3((i % W - (W - 1) / 2) * S, 0, (Math.floor(i / W) - (D - 1) / 2) * S), cell = (p) => Math.round(p.z / S + (D - 1) / 2) * W + Math.round(p.x / S + (W - 1) / 2);
const mat = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...more }), spots = (c) => [...MAP.join('')].flatMap((x, i) => (x === c ? [i] : []));
add(new THREE.PlaneGeometry(W * S, D * S).rotateX(-Math.PI / 2), surface(THREE, 'tiles', { color: '#8d8474', size: [W * S, D * S] }), 'podlaha');
const block = new THREE.InstancedMesh(new THREE.BoxGeometry(S, 1.1, S).translate(0, 0.55, 0), surface(THREE, 'stone', { color: '#6f7b86', size: [S, 1.1] }), spots('#').length); block.name = 'zdi'; block.castShadow = block.receiveShadow = true;
spots('#').forEach((i, n) => block.setMatrixAt(n, new THREE.Matrix4().setPosition(at(i)))); scene.add(block);

const figure = (name, color, eye) => { const g = new THREE.Group(), body = mat(color, { emissive: '#ff2a00', emissiveIntensity: 0 }), dark = mat(eye); g.name = name; scene.add(g);
  add(new THREE.CapsuleGeometry(0.3, 0.35, 8, 20).translate(0, 0.48, 0), body, 'telo', g); add(new THREE.SphereGeometry(0.24, 20, 14).translate(0, 1, 0), body, 'hlava', g);
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.06, 12, 8).translate(s * 0.1, 1.04, 0.2), dark, 'oko', g); return { g, body, state: 'chase', wait: 0, dir: new THREE.Vector3() }; };
const hero = figure('hrdina', '#e0b13c', '#22252b'), foes = spots('N').map((i, n) => Object.assign(figure('strazce', '#7a3b8f', '#ffffff'), { home: at(i), pace: 2.1 + n * 0.25 }));
const gems = spots('*').map((i, n) => { const o = add(new THREE.OctahedronGeometry(0.24), mat('#39c6b4', { emissive: '#1a8f82' }), 'krystal'); o.position.copy(at(i)).y = 0.6; o.userData.float = true; return o; });

function distances(from) { const d = new Int32Array(W * D).fill(-1), queue = [from]; d[from] = 0; for (const c of queue) for (const n of [c + 1, c - 1, c + W, c - W]) if (!wall[n] && d[n] < 0) { d[n] = d[c] + 1; queue.push(n); } return d; }
let field, last = -1, lives = 3, guard = 0, over = ''; const v = new THREE.Vector3();
const inWall = (p, r = 0.32) => [-r, r].some((a) => [-r, r].some((b) => wall[cell(v.set(p.x + a, 0, p.z + b))]));
function slide(p, dx, dz) { p.x += dx; if (inWall(p)) p.x -= dx; p.z += dz; if (inWall(p)) p.z -= dz; } // osa po ose: o zeď se klouže
const face = (o, x, z) => { const a = Math.atan2(x, z) - o.rotation.y; o.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * 0.1; };
const label = () => hud(`Krystaly ${gems.filter((o) => !o.visible).length} z ${gems.length}\nŽivoty ${'♥'.repeat(lives)}`), home = () => { hero.g.position.copy(at(spots('H')[0])); for (const f of foes) { f.g.position.copy(f.home); f.state = 'chase'; f.body.emissiveIntensity = 0; } last = -1; };
restart = () => { lives = 3; guard = 0; over = ''; for (const o of gems) o.visible = true; home(); label(); help('Šipky: posbírej krystaly, R = znovu'); };
const end = (text) => { over = text; help(`${text} R = znovu`); };

steps.push((dt) => { if (over) return; const p = hero.g.position, on = (...k) => k.some((c) => keys.has(c)), x = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), z = on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp');
  if (x || z) { const s = (3.1 * dt) / Math.hypot(x, z); slide(p, x * s, z * s); face(hero.g, x, z); }
  if (cell(p) !== last) field = distances((last = cell(p))); guard -= dt; hero.g.visible = guard <= 0 || (guard * 12) % 2 < 1;
  for (const o of gems) if (o.visible && Math.hypot(o.position.x - p.x, o.position.z - p.z) < 0.55) { o.visible = false; label(); if (gems.every((g) => !g.visible)) return end('Vyhráno!'); }
  for (const f of foes) { const q = f.g.position, far = Math.hypot(p.x - q.x, p.z - q.z); f.wait -= dt;
    if (f.state === 'chase') { const c = cell(q), go = far < S ? p : at([c + 1, c - 1, c + W, c - W].filter((n) => field[n] >= 0).sort((a, b) => field[a] - field[b])[0] ?? c); f.dir.subVectors(go, q).setY(0).normalize(); q.addScaledVector(f.dir, f.pace * dt); if (far < 1.3) { f.state = 'ready'; f.wait = 0.5; } }
    else if (f.state === 'ready') { f.body.emissiveIntensity = 1.5; f.dir.subVectors(p, q).setY(0).normalize(); if (f.wait <= 0) { f.state = 'strike'; f.wait = 0.2; } }
    else if (f.state === 'strike') { slide(q, f.dir.x * 6 * dt, f.dir.z * 6 * dt); if (f.wait <= 0) { f.state = 'rest'; f.wait = 0.9; f.body.emissiveIntensity = 0; } } else if (f.wait <= 0) f.state = 'chase';
    face(f.g, f.dir.x, f.dir.z); if (f.state === 'strike' && far < 0.6 && guard <= 0) { lives--; guard = 1.5; label(); if (!lives) return end('Konec hry.'); home(); return; } } });
view.from.set(0, 15.5, 10); view.look.set(0, 0, 0.6);
```

Po úpravě mapy ověř, že `distances(start)` je u každého krystalu aspoň 0.
