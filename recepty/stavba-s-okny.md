---
id: stavba-s-okny
about: Budova se skutečně vyříznutými okny a dveřmi, ostěním, rámy, římsou a schody; pro pohled zblízka.
when: budova, fasáda, dům zblízka, okna, vyříznuté otvory, ostění, římsa, zámek, radnice, obchod, škola, stavba
---
# Stavba s okny

Domek z karty `vlastni-dil` má okna nasazená na zdi a stačí do pozadí. Tady jsou **otvory vyříznuté**, takže mají hloubku a stín.

```js main.js
const W = 9, D = 6, FLOOR = 3.1, FLOORS = 2, T = 0.4, H = FLOORS * FLOOR + 0.3, house = new THREE.Group(); house.name = 'budova'; scene.add(house);
const mat = (color, roughness = 0.85, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
const plaster = surface(THREE, 'plaster', { color: '#d9b98a', size: [1, 1] }), stone = surface(THREE, 'stone', { color: '#9a9488', size: [W, 0.5] }), trim = mat('#efe8d8'), wood = surface(THREE, 'wood', { color: '#5a3b28', size: [1, 2] }), tiles = surface(THREE, 'brick', { color: '#9a4a34', size: [W, 4] }), glass = mat('#2c3f4a', 0.08, { metalness: 0.2 }), room = mat('#2a2420', 1), brass = mat('#c9a14a', 0.3, { metalness: 1 });
const box = (name, w, h, d, x, y, z, m, parent = house) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.name = name; o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
const rect = (x, y, w, h) => [[x, y], [x, y + h], [x + w, y + h], [x + w, y]].map(([a, b]) => new THREE.Vector2(a, b));

// Zeď leží v rovině xy, líc míří k +z, tloušťka jde dozadu. Počátek dole uprostřed.
function wall(name, width, holes, door) {
  const g = new THREE.Group(); g.name = name; house.add(g); const e = width / 2, outline = [[-e, 0], ...(door ? [[door.x - 0.6, 0], [door.x - 0.6, 2.4], [door.x + 0.6, 2.4], [door.x + 0.6, 0]] : []), [e, 0], [e, H], [-e, H]];
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))); for (const [x, y, w, h] of holes) shape.holes.push(new THREE.Path(rect(x - w / 2, y, w, h)));
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false }).translate(0, 0, -T), plaster); body.name = 'zed'; body.castShadow = body.receiveShadow = true; g.add(body);
  for (const [x, y, w, h] of holes) { // rám je zapuštěný 10 cm za líc, do ostění zajíždí 2 cm
    for (const s of [-1, 1]) { box('ram', 0.09, h + 0.02, 0.08, x + s * (w / 2 - 0.03), y + h / 2, -0.14, trim, g); box('ram', w + 0.02, 0.09, 0.08, x, y + h / 2 + s * (h / 2 - 0.03), -0.14, trim, g); }
    box('pricka', 0.05, h, 0.06, x, y + h / 2, -0.14, trim, g); box('pricka', w, 0.05, 0.05, x, y + h * 0.66, -0.14, trim, g); box('sklo', w, h, 0.015, x, y + h / 2, -0.16, glass, g);
    box('parapet', w + 0.24, 0.07, 0.3, x, y - 0.03, -0.02, trim, g); box('preklad', w + 0.36, 0.2, 0.1, x, y + h + 0.1, 0.02, trim, g); box('klenak', 0.18, 0.28, 0.14, x, y + h + 0.13, 0.03, trim, g); }
  if (door) { const x = door.x; box('dvere', 1.24, 2.42, 0.08, x, 1.2, -0.2, wood, g); for (const s of [-1, 1]) { box('zaruben', 0.18, 2.5, 0.12, x + s * 0.68, 1.25, 0.03, trim, g); for (const y of [0.6, 1.6]) box('vypln', 0.4, 0.75, 0.04, x + s * 0.28, y, -0.15, wood, g); }
    box('nadprazi', 1.8, 0.24, 0.3, x, 2.6, 0.08, trim, g); box('klika', 0.05, 0.05, 0.16, x + 0.1, 1.05, -0.12, brass, g); for (let i = 0; i < 2; i++) box('schod', 1.9 + (1 - i) * 0.6, 0.15, 0.7 - i * 0.32, x, i * 0.15 - 0.225, 0.35 - i * 0.16, trim, g); }
  return g;
}
const row = (n, width, y, skip = -9) => [...Array(n).keys()].map((i) => (i + 0.5) * (width / n) - width / 2).filter((x) => Math.abs(x - skip) > 0.1).map((x) => [x, y, 1.05, 1.5]);
const face = (name, width, n, z, turn, door) => { const g = wall(name, width, [...Array(FLOORS).keys()].flatMap((f) => row(n, width, 0.95 + f * FLOOR, door && !f ? door.x : -9)), door); g.rotation.y = turn; g.position.set(Math.sin(turn) * z, 0.3, Math.cos(turn) * z); };
face('pruceli', W, 5, D / 2, 0, { x: 0 }); face('zadni zed', W, 5, D / 2, Math.PI); face('bok pravy', D - 2 * T, 3, W / 2, Math.PI / 2); face('bok levy', D - 2 * T, 3, W / 2, -Math.PI / 2);
box('vnitrek', W - 1.4, H - 0.2, D - 1.4, 0, H / 2 + 0.3, 0, room);

box('sokl', W + 0.16, 0.5, D + 0.16, 0, 0.05, 0, stone); box('pas', W + 0.12, 0.16, D + 0.12, 0, FLOOR + 0.3, 0, trim);
for (const [i, over] of [0.2, 0.44, 0.7].entries()) box('rimsa', W + over, 0.13, D + over, 0, H + 0.36 + i * 0.12, 0, trim);
const rise = 2.1, roof = new THREE.Mesh(new THREE.CylinderGeometry(0.5, Math.SQRT1_2 * 2, 1, 4, 1).rotateY(Math.PI / 4), tiles); roof.geometry.scale((W + 0.9) / 2, rise, (D + 0.9) / 2); roof.position.y = H + 0.64 + rise / 2; roof.name = 'strecha'; roof.castShadow = true; house.add(roof);
for (const x of [-2.6, 2.6]) { box('komin', 0.6, 2.2, 0.6, x, H + 2, -0.8, tiles); box('hlavice', 0.76, 0.14, 0.76, x, H + 3.12, -0.8, stone); }

const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 48).rotateX(-Math.PI / 2), surface(THREE, 'tiles', { color: '#a39a8a', size: [80, 80] })); ground.name = 'namesti'; ground.receiveShadow = true; scene.add(ground);
camera.position.set(12, 3, 19); controls.target.set(0, 4.4, 0); controls.maxPolarAngle = 1.55; sun.position.set(-9, 13, 11); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 12, bottom: -8, far: 45 }); scene.environmentIntensity = 0.25;
```

Spoje: karta `stavby-a-spoje`. Jiný dům: změň `W`, `D`, `FLOORS` a počty oken v `face`. `DRAW_CALLS` u jedné budovy nevadí.
