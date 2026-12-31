---
id: doprava-po-cestach
about: Auta nebo lidé jezdí sami po síti cest, dávají si přednost a drží odstup.
when: doprava, auta, silnice, provoz, cesty, křižovatka, chodci, graf cest, jízda po trase
---
# Doprava po cestách

Cesty jsou **graf**: křižovatky a úseky. Auto ví, na kterém je úseku a kolik ujelo, na konci si vybere další.

```js main.js
const X = [-9, 0, 9], Z = [-6, 0, 6], nodes = Z.flatMap((z) => X.map((x) => new THREE.Vector3(x, 0, z))), links = nodes.map(() => []);
nodes.forEach((a, i) => nodes.forEach((b, j) => { const d = a.distanceTo(b); if (i !== j && d < 9.1 && (a.x === b.x || a.z === b.z)) links[i].push(j); }));
links[4] = links[4].filter((j) => j !== 5); links[5] = links[5].filter((j) => j !== 4);
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, mat = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...more });
const mesh = (geo, m, name, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.name = name; o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };

const town = new THREE.Group(); town.name = 'mesto'; scene.add(town);
mesh(new THREE.BoxGeometry(30, 0.4, 23), surface(THREE, 'grass', { color: '#7d9a58', size: [30, 23] }), 'zeme', town, 0, -0.2);
const asphalt = mat('#50535a', { roughness: 0.95 }), line = mat('#e8e4d8'), curb = mat('#b9b2a4');
nodes.forEach((a, i) => links[i].forEach((j) => { if (j < i) return; const b = nodes[j], L = a.distanceTo(b), g = new THREE.Group(); g.position.copy(a).lerp(b, 0.5); g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); town.add(g);
  mesh(new THREE.BoxGeometry(3.4, 0.08, L - 2.4), curb, 'chodnik', g, 0, 0.04); mesh(new THREE.BoxGeometry(2.4, 0.08, L), asphalt, 'silnice', g, 0, 0.05); for (let s = -L / 2 + 1.8; s < L / 2 - 1.4; s += 1.1) mesh(new THREE.BoxGeometry(0.08, 0.02, 0.55), line, 'cara', g, 0, 0.095, s); }));
for (const n of nodes) mesh(new THREE.BoxGeometry(2.4, 0.08, 2.4), asphalt, 'krizovatka', town, n.x, 0.052, n.z);
for (const x of [-4.5, 4.5]) for (const z of [-3, 3]) for (const s of [-1, 1]) { const h = 1.6 + rnd() * 2.2; mesh(new THREE.BoxGeometry(2, h, 2), mat(['#d9b48a', '#c98f6b', '#a9b7bd', '#cfc6a8'][Math.floor(rnd() * 4)]), 'dum', town, x + s * 1.25, h / 2, z); mesh(new THREE.BoxGeometry(2.2, 0.15, 2.2), curb, 'strecha', town, x + s * 1.25, h, z); }

const paint = ['#c8452f', '#2f6f9e', '#e0b13c', '#e9e6df', '#4a7a4f'].map((c) => mat(c, { roughness: 0.35 })), glass = mat('#1f2a33', { roughness: 0.1 }), tyre = mat('#1b1c1f'), wheel = new THREE.CylinderGeometry(0.13, 0.13, 0.1, 16).rotateZ(Math.PI / 2);
function car(i) { const g = new THREE.Group(); g.name = `auto${i + 1}`; scene.add(g);
  mesh(new THREE.BoxGeometry(0.62, 0.24, 1.3), paint[i % 5], 'karoserie', g, 0, 0.28); mesh(new THREE.BoxGeometry(0.54, 0.22, 0.68), glass, 'kabina', g, 0, 0.49, -0.08); mesh(new THREE.BoxGeometry(0.5, 0.04, 0.6), paint[i % 5], 'strop', g, 0, 0.61, -0.08);
  for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(0.12, 0.07, 0.04), line, 'svetlo', g, s * 0.21, 0.31, 0.65); for (const z of [-0.4, 0.4]) mesh(wheel, tyre, 'kolo', g, s * 0.29, 0.13, z); } return g; }
const cars = []; for (let i = 0; i < 12; i++) { const from = i % 9, to = links[from][i % links[from].length]; cars.push({ g: car(i), from, to, next: -1, s: 2 + (i > 8 ? 3 : 0), v: 0, top: 2.4 + rnd() * 1.2 }); }

const SIDE = 0.6, R = 1.2, dir = (a, b, out) => out.subVectors(nodes[b], nodes[a]).normalize(), d1 = new THREE.Vector3(), d2 = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), prev = new THREE.Vector3(), owner = nodes.map(() => null);
const lane = (a, b, s, out) => { dir(a, b, d1); return out.copy(nodes[a]).addScaledVector(d1, s).add(d2.set(-d1.z, 0, d1.x).multiplyScalar(SIDE)); }; // jezdí se vpravo
const choose = (c) => { const go = links[c.to].filter((n) => n !== c.from); return go[Math.floor(rnd() * go.length)]; };
updates.push((t, dt) => { for (const c of cars) {
  if (c.next < 0) c.next = choose(c); const L = nodes[c.from].distanceTo(nodes[c.to]), stop = L - R - 0.8; let room = 99;
  for (const o of cars) if (o !== c && o.from === c.from && o.to === c.to && o.s > c.s) room = Math.min(room, o.s - c.s - 1.7);
  if (c.s < stop + 0.3 && owner[c.to] !== c) { if (!owner[c.to] && stop - c.s < 1.5) owner[c.to] = c; else room = Math.min(room, stop - c.s); } // křižovatka jen pro jednoho
  c.v += (Math.max(0, Math.min(c.top, room * 1.6)) - c.v) * (1 - Math.exp(-4 * dt)); c.s += c.v * dt;
  if (c.s >= L + R) { if (owner[c.to] === c) owner[c.to] = null; c.s = R; c.from = c.to; c.to = c.next; c.next = -1; }
  prev.copy(c.g.position); const over = c.s - (nodes[c.from].distanceTo(nodes[c.to]) - R);
  if (over > 0 && c.next >= 0) { const k = over / (2 * R); lane(c.from, c.to, L - R, A); lane(c.to, c.next, R, B); dir(c.from, c.to, d1); Math.abs(d1.x) > 0.5 ? C.set(B.x, 0, A.z) : C.set(A.x, 0, B.z); A.lerp(C, k); C.lerp(B, k); c.g.position.lerpVectors(A, C, k); } // oblouk přes křižovatku
  else lane(c.from, c.to, c.s, c.g.position); c.g.position.y = 0.09;
  d1.subVectors(c.g.position, prev); if (d1.lengthSq() > 1e-7) c.g.rotation.y = Math.atan2(d1.x, d1.z);
} });
camera.position.set(11, 13, 17); controls.target.set(0, 0, 0.5); sun.position.set(-8, 14, 8); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 16, bottom: -16, far: 40 });
```
