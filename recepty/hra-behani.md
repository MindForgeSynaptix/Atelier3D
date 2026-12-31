---
id: hra-behani
about: Nekonečný běh ve třech pruzích: skok, mince, zvuky, otřes, rekord, dotyk.
when: běh, nekonečná hra, runner, endless, uhýbání, tři pruhy, překážky, mince, zvuk
---
# Hra s během

Kód patří do šablony hry místo `// … hra …`. Svět jede k hráči, jeden pruh je volný.

```js hra.js
const rows = [], side = [], legs = []; let state, lane, speed, dist, coins, vy, next, trauma = 0, off = 0, best = +localStorage.rekord || 0, seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, mat = (color, more) => new THREE.MeshStandardMaterial({ color, ...more });
const land = [['tiles', '#b59f84', 5.4], ['grass', '#7f9a55', 90]].map(([kind, color, w], i) => { const m = surface(THREE, kind, { color, size: [w, 120] }); add(new THREE.PlaneGeometry(w, 120).rotateX(-1.5708), m, kind).position.set(0, -0.02 * i, -40); return m; });
const tree = new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.12, 0.4], [0.75, 0.5], [0.6, 1.6], [0, 3.6]].map(([x, y]) => new THREE.Vector2(x, y)), 14), leaf = mat('#56753a');
for (let i = 0; i < 28; i++) { const t = add(tree, leaf, 'cypris'); t.scale.setScalar(0.8 + rnd() * 0.5); t.position.set((i % 2 ? 1 : -1) * (4.2 + rnd() * 3), 0, 6 - i * 2.8); side.push(t); }

const hero = new THREE.Group(), fur = mat('#d9722e'), dark = mat('#2b2523'); hero.name = 'liska'; scene.add(hero);
const bit = (geo, m, name, ...at) => { const o = add(geo, m, name, hero); o.position.set(...at); return o; };
bit(new THREE.CapsuleGeometry(0.26, 0.5, 8, 20).rotateX(1.57), fur, 'telo', 0, 0.62, 0); bit(new THREE.SphereGeometry(0.27, 24, 16), fur, 'hlava', 0, 0.98, -0.42); bit(new THREE.CapsuleGeometry(0.15, 0.5, 6, 16).rotateX(1.1), fur, 'ocas', 0, 0.8, 0.62);
for (const s of [-1, 1]) { bit(new THREE.ConeGeometry(0.1, 0.24, 12), dark, 'ucho', s * 0.16, 1.26, -0.4); for (const z of [-0.26, 0.26]) legs.push(bit(new THREE.CapsuleGeometry(0.075, 0.34, 4, 10).translate(0, -0.2, 0), dark, 'noha', s * 0.15, 0.48, z)); }

const KIND = {
  log: [new THREE.CylinderGeometry(0.28, 0.28, 1.4, 16).rotateZ(1.57).translate(0, 0.28, 0), surface(THREE, 'wood', { color: '#7a5233', size: [1.4, 1] }), 0.5],
  wall: [new THREE.BoxGeometry(1.4, 2, 0.5).translate(0, 1, 0), surface(THREE, 'brick', { color: '#a9503a', size: [1.4, 2] }), 2],
  coin: [new THREE.CylinderGeometry(0.24, 0.24, 0.06, 24).rotateX(1.57).translate(0, 0.8, 0), mat('#ffc64a', { roughness: 0.25, metalness: 1 }), 9] };
function spawn(z) { const free = Math.floor(rnd() * 3) - 1;
  for (let l = -1; l <= 1; l++) { const kind = l === free ? 'coin' : rnd() < 0.3 ? '' : rnd() < 0.5 ? 'wall' : 'log'; if (!kind) continue; const [geo, m, high] = KIND[kind], o = add(geo, m, kind); o.position.set(l * 1.6, 0, z); o.userData.float = true; rows.push({ o, kind, high }); } }

let audio; const wake = () => { audio ??= new AudioContext(); audio.resume(); };
const beep = (from, to, time) => { const t = audio.currentTime, g = audio.createGain(), o = audio.createOscillator(); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time); g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + time); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + time); };
const move = (d) => { lane = Math.max(-1, Math.min(1, lane + d)); };
const jump = () => { if (state === 'over') restart(); else if (state === 'start') state = 'play'; else if (!hero.position.y) { vy = 7.4; beep(220, 520, 0.18); } };
addEventListener('keydown', (e) => { if (e.repeat) return; wake(); ({ ArrowLeft: () => move(-1), ArrowRight: () => move(1), Space: jump })[e.code]?.(); });
addEventListener('pointerdown', (e) => { wake(); const s = e.clientX / innerWidth; s < 0.33 ? move(-1) : s > 0.67 ? move(1) : jump(); }); // dotyk
const label = () => hud(`${dist | 0} m   ● ${coins}\nRekord ${best | 0} m`);
restart = () => { for (const r of rows) r.o.removeFromParent(); rows.length = 0; state = 'start'; lane = coins = dist = vy = 0; speed = 9; next = 14; hero.position.set(0, 0, 0); hero.rotation.z = 0; for (let z = -22; z > -62; z -= 14) spawn(z); label(); help('Mezerník = start a skok, ← → = uhni'); };
function crash() { state = 'over'; trauma = 0.7; hero.rotation.z = 1.3; beep(330, 70, 0.7); best = Math.max(best, dist); localStorage.rekord = best; label(); help('Konec. Mezerník = znovu'); }

steps.push((dt) => { if (state !== 'play') return;
  speed += 0.15 * dt; const d = speed * dt, p = hero.position; dist += d; if ((next -= d) <= 0) { next += 14; spawn(-64); }
  vy -= 21 * dt; p.y = Math.max(0, p.y + vy * dt); if (!p.y) vy = 0; p.x += (lane * 1.6 - p.x) * (1 - Math.exp(-14 * dt));
  for (const t of side) if ((t.position.z += d) > 8) t.position.z -= 78.4;
  for (const m of land) for (const map of [m.map, m.bumpMap]) map.offset.y += (d * map.repeat.y) / 120;
  for (const r of [...rows]) { const q = r.o.position; q.z += d; const hit = Math.abs(q.z) < 0.55 && Math.abs(q.x - p.x) < 0.95 && p.y < r.high;
    if (hit && r.kind !== 'coin') return crash(); if (hit) { coins++; trauma = 0.15; beep(660, 1320, 0.12); } if (hit || q.z > 7) { r.o.removeFromParent(); rows.splice(rows.indexOf(r), 1); } } label(); });
updates.push((t, dt) => { trauma = Math.max(0, trauma - 1.4 * dt); camera.position.x -= off; camera.position.x += off = 0.5 * trauma ** 2 * Math.sin(t * 70); legs.forEach((l, i) => { l.rotation.x = state === 'play' ? Math.sin(t * 16 + (i % 3 ? 3.14 : 0)) * 0.8 : 0; }); });
view.from.set(0, 3.1, 5.6); view.look.set(0, 0.9, -6);
```
