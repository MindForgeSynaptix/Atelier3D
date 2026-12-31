---
id: interier
about: Místnost: rozměry, světlo z okna, nábytek, kdy péct světlo.
when: interiér, místnost, pokoj, byt, kancelář, galerie, nábytek, okno, upečené světlo, stůl, židle, police
---
# Interiér

Uvnitř dělá světlo celý dojem. Slunce oknem, odraz od stěn a teplá lampa.

**Rozměry:** strop 2,6 m, dveře 0,8 × 2 m, parapet 0,9 m, stůl 0,75 m, židle 0,45 m, postel 2 × 1,6 m, ulička aspoň 0,8 m.

```js main.js
const mat = (color, roughness = 0.9, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const box = (name, w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.name = name; o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
const wall = mat('#e4dccd', 0.95), wood = mat('#8a6240', 0.6), dark = mat('#3b3f45', 0.5), cloth = mat('#5f7a7c', 0.98), W = 5, D = 4.4, H = 2.6;

// podlaha z prken: povrch z kódu, žádné stahování
box('podlaha', W, 0.1, D, 0, -0.1, 0, surface(THREE, 'wood', { color: '#8d6640', size: [W, D], roughness: 0.55 }));

box('zed-zadni', W, H, 0.1, 0, 0, -D / 2 - 0.05, wall); // vlevo zeď s oknem ze čtyř kusů
box('zed-pod-oknem', 0.1, 0.9, D, -W / 2 - 0.05, 0, 0, wall); box('zed-nad-oknem', 0.1, 0.4, D, -W / 2 - 0.05, 2.2, 0, wall);
box('zed-u-okna-1', 0.1, 1.3, 1.1, -W / 2 - 0.05, 0.9, -D / 2 + 0.55, wall); box('zed-u-okna-2', 0.1, 1.3, 1.1, -W / 2 - 0.05, 0.9, D / 2 - 0.55, wall);
box('strop', W, 0.1, D, 0, H, 0, wall); box('lista', W, 0.08, 0.02, 0, 0, -D / 2 + 0.01, mat('#f4efe5', 0.5));
box('ram', 0.06, 1.3, 0.05, -W / 2, 0.9, 0, mat('#f4efe5', 0.5)); box('parapet', 0.24, 0.04, 2.3, -W / 2 + 0.08, 0.88, 0, wood);

box('koberec', 2.4, 0.015, 1.7, 0.2, 0, 0.3, mat('#b8624a', 1));
box('sedak', 2, 0.42, 0.85, 0.5, 0, -1.6, cloth); box('operadlo', 2, 0.5, 0.22, 0.5, 0.4, -1.95, cloth); for (const s of [-1, 1]) box(`opérka${s}`, 0.2, 0.62, 0.85, 0.5 + s * 1.05, 0, -1.6, cloth);
box('stolek', 0.95, 0.05, 0.55, 0.3, 0.38, -0.2, wood); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box('noha', 0.05, 0.4, 0.05, 0.3 + x * 0.42, 0, -0.2 + z * 0.22, dark);
box('obraz', 1.3, 0.8, 0.04, 0.5, 1.35, -D / 2 + 0.02, mat('#2f6f7e', 0.8)); const lampX = 2, lampZ = -1.75;
box('lampa-noha', 0.04, 1.45, 0.04, lampX, 0, lampZ, dark); box('lampa-pata', 0.3, 0.03, 0.3, lampX, 0, lampZ, dark); const shade = box('stinidlo', 0.34, 0.28, 0.34, lampX, 1.4, lampZ, mat('#ffe2b0', 0.9, { emissive: '#ffb45e', emissiveIntensity: 1.4 })); shade.castShadow = false;

scene.background = new THREE.Color('#cfe3f0'); scene.environmentIntensity = 0.28; renderer.toneMappingExposure = 1;
sun.color.set('#ffe3b8'); sun.intensity = 7; sun.position.set(-7, 4.6, 2.2); sun.target.position.set(0, 0.4, -0.2); scene.add(sun.target); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.02; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 });
const sky = new THREE.PointLight('#cfe4ff', 9, 9); sky.position.set(-1.7, 1.7, 0); scene.add(sky); // světlo oblohy z okna
const lamp = new THREE.PointLight('#ffb766', 7, 6); lamp.position.set(lampX, 1.5, lampZ + 0.3); scene.add(lamp);
camera.fov = 52; camera.position.set(2.1, 1.55, 4.1); controls.target.set(-0.1, 0.95, -0.8);
controls.minDistance = 1.2; controls.maxDistance = 5.6; controls.minAzimuthAngle = -0.6; controls.maxAzimuthAngle = 1.1; controls.minPolarAngle = 0.9; controls.maxPolarAngle = 1.55; // kamera neprojde zdí
```

## Kdy světlo upéct
Místnost, kde se nic nehýbe, vypadá s upečeným světlem **o třídu lépe** a běží rychleji (R27). V Blenderu nasviť Cycles, upeč celkový obraz (Combined) do 2–4K textur a ve three.js použij `MeshBasicMaterial`. Okna a lampy, které mají jít zhasnout, upeč ve dvou verzích a prolínej je.

## Rady
- Kamera ve výšce očí (1,5 m), záběr 45–55°. Širší úhel místnost zdeformuje.
- Chybějící přední stěna je v pořádku, je to pohled jako do divadla. Kameře ale omez úhly a vzdálenost, jinak při otáčení vyletí skrz zeď.
- Doplň 5–8 drobností: knihy, hrnek, květina, vypínač, kabel. Prázdná místnost působí jako model z katalogu.
