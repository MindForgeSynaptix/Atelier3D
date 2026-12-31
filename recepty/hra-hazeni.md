---
id: hra-hazeni
about: Hra s mířením a hodem: náraz, skóre, nové kolo, bez knihovny.
when: hra, házení, házecí hra, plechovky, koule, míč, basketbal, střílení, fyzika, náraz, skóre, minihra
---
# Hra s hodem

Založ ji ze šablony hry. Ta už má kameru, míření (`aim`), klik (`onClick`), klávesu R (`restart`), ukazatel (`hud`) a pevný krok (`steps`). Piš jen pravidla a vzhled na místo řádku `// … hra …`.

Jednoduchá fyzika koulí a válců se vejde do pár řádků. Víc než asi 60 těles, hromady kvádrů nebo klouby už patří do Rapieru.

```js hra.js
const G = -9.81, balls = [], cans = []; let score = 0, throws = 0;
const paint = (color, roughness = 0.4, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
add(new THREE.BoxGeometry(40, 0.2, 40).translate(0, -0.1, 0), surface(THREE, 'grass', { color: '#7f8f5a', size: [40, 40] }), 'zem');
const plank = surface(THREE, 'wood', { color: '#8a5a34', size: [2.4, 0.7] }), dark = surface(THREE, 'wood', { color: '#5d3d26', size: [1, 1] }), Z = -4;
add(new THREE.BoxGeometry(2.4, 0.08, 0.7), plank, 'deska').position.set(0, 0.96, Z);
for (const x of [-1.05, 1.05]) for (const z of [-0.27, 0.27]) add(new THREE.BoxGeometry(0.09, 0.93, 0.09), dark, 'noha').position.set(x, 0.465, Z + z);
add(new THREE.BoxGeometry(5, 2.6, 0.12), surface(THREE, 'wood', { color: '#6f4a3a', size: [5, 2.6] }), 'stena').position.set(0, 1.3, Z - 1.6);
for (let i = 0; i < 10; i++) add(new THREE.BoxGeometry(0.5, 0.42, 0.7), surface(THREE, 'fabric', { color: i % 2 ? '#efe6d2' : '#b8402f', size: [0.5, 0.4] }), 'markyza').position.set(i * 0.5 - 2.25, 2.62, Z - 1.3);

const canGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.28, 24).translate(0, 0.14, 0), canMat = [paint('#c8452f'), paint('#e8e2d2')], rim = new THREE.TorusGeometry(0.095, 0.01, 8, 24).rotateX(Math.PI / 2), steel = paint('#c9ccd1', 0.35, 1);
for (let row = 0; row < 3; row++) for (let i = 0; i < 3 - row; i++) {
  const o = add(canGeo, canMat[(row + i) % 2], `plechovka${cans.length}`); for (const y of [0.01, 0.27]) add(rim, steel, 'lem', o).position.y = y;
  cans.push({ o, home: new THREE.Vector3((i - (2 - row) / 2) * 0.23, 1 + row * 0.28, Z), v: new THREE.Vector3(), spin: new THREE.Vector3(), hit: false });
}
const label = () => hud(`Sraženo ${score} z ${cans.length}\nHodů ${throws}`); help('Myší miř, kliknutím hoď, R = nové kolo');
restart = () => { score = throws = 0; for (const b of balls) b.o.removeFromParent(); balls.length = 0; for (const c of cans) { c.o.position.copy(c.home); c.o.rotation.set(0, 0, 0); c.v.set(0, 0, 0); c.spin.set(0, 0, 0); c.hit = false; } label(); };

// míří se na předměty, ne na zem: směr je paprsek z kamery pod kurzorem
const ballGeo = new THREE.SphereGeometry(0.09, 24, 16), ballMat = paint('#e8c53a', 0.5), d = new THREE.Vector3();
onClick = () => { throws++; const o = add(ballGeo, ballMat, `micek${throws}`); o.userData.float = true; o.position.copy(camera.position).addScaledVector(ray.ray.direction, 0.6);
  balls.push({ o, v: ray.ray.direction.clone().multiplyScalar(15).add(new THREE.Vector3(0, 1, 0)) }); if (balls.length > 12) balls.shift().o.removeFromParent(); label(); };

const floorAt = (p) => (Math.abs(p.x) < 1.2 && Math.abs(p.z - Z) < 0.35 && p.y > 0.9 ? 1 : 0);
steps.push((dt) => {
  for (const b of balls) { b.v.y += G * dt; b.o.position.addScaledVector(b.v, dt); const y = floorAt(b.o.position) + 0.09; if (b.o.position.y < y) { b.o.position.y = y; b.v.y = Math.abs(b.v.y) * 0.45; b.v.x *= 0.96; b.v.z *= 0.96; } if (b.o.position.z < Z - 1.45 && b.o.position.y < 2.6) { b.o.position.z = Z - 1.45; b.v.z = Math.abs(b.v.z) * 0.4; }
    for (const c of cans) { d.copy(c.o.position); d.y += 0.14; d.sub(b.o.position); const gap = d.length() - 0.24; if (gap > 0) continue; d.normalize(); const push = Math.max(0, b.v.dot(d)); c.v.addScaledVector(d, push * 0.9); c.v.y += push * 0.12; c.spin.set(d.z * push * 2, push, -d.x * push * 2); b.v.addScaledVector(d, -push * 0.5); wake(c); } }
  for (const c of cans) { if (!c.hit) continue; c.v.y += G * dt; c.o.position.addScaledVector(c.v, dt); c.o.rotation.x += c.spin.x * dt; c.o.rotation.z += c.spin.z * dt; const y = floorAt(c.o.position) + 0.02; if (c.o.position.y < y) { c.o.position.y = y; c.v.multiplyScalar(0.6); c.v.y = Math.abs(c.v.y) * 0.3; c.spin.multiplyScalar(0.7); } }
});
function wake(c) { if (c.hit) return; c.hit = true; score++; label(); for (const o of cans) if (!o.hit && o.home.y > c.home.y + 0.1 && Math.abs(o.home.x - c.home.x) < 0.2) wake(o); } // co stálo na ní, padá také
view.from.set(0, 1.75, -0.4); view.look.set(0, 1.25, Z);
```

## Míření a směr
- Hra se hraje **směrem k −z**. Kamera, která kouká k +z, prohodí vpravo a vlevo a míření je zrcadlově.
- Po zemi (kutálení, chůze) míř na bod `aim`. Do vzduchu miř paprskem `ray.ray.direction` jako v ukázce.
- Čára míření začíná u koule a končí v `aim`. Koule pak musí letět přesně tím směrem: spočítej ho jednou a použij pro obojí.
- Kameru posouvej přes `view.from` a `view.look`. Cíle mají být vidět zblízka, ne jako tečky v dálce.

## Hra se životy
Po srážce nastav ochranu (`guard = 1.5`) a dokud běží, srážku s hráčem přeskoč, ne jen blikej: `if (guard <= 0 && hit) { lives--; guard = 1.5; }`.

## Doladění
Zvuk nárazu ve třech variantách, krátký otřes kamery, částice prachu, stopa za míčkem, tlačítko pro nové kolo. Karta `fyzika-a-hry`.
