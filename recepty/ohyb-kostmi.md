---
id: ohyb-kostmi
about: Ohebné věci z kódu: kostra a váhy bez Blenderu. Vlajka, list knihy, chapadlo.
when: ohnout, ohýbat, kosti, kostra, skinnedmesh, vlajka, stránka knihy, chapadlo, had, lano, ocas, látka, plachta, rigging
---
# Ohyb pomocí kostí

Tuhé tvary se neohnou. Pás s kostmi ano: každý bod se drží dvou sousedních kostí a kosti otáčíš kódem.

```js main.js
// Pás délky L podél +x. n kostí za sebou, každá je dítětem předchozí, takže se otočení sčítá.
function bendable(geo, material, L, n, name) {
  const pos = geo.attributes.position, index = [], weight = [], step = L / n;
  for (let i = 0; i < pos.count; i++) { const f = THREE.MathUtils.clamp(pos.getX(i) / step, 0, n - 0.001), b = Math.floor(f); index.push(b, b + 1, 0, 0); weight.push(1 - (f - b), f - b, 0, 0); }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(index, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4));
  const bones = Array.from({ length: n + 1 }, (_, i) => { const b = new THREE.Bone(); b.position.x = i ? step : 0; return b; }); for (let i = 1; i <= n; i++) bones[i - 1].add(bones[i]);
  const mesh = new THREE.SkinnedMesh(geo, material); mesh.name = name; mesh.add(bones[0]); mesh.bind(new THREE.Skeleton(bones)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; // obal se měří z rovného tvaru
  return { mesh, bones };
}
const mat = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...more }), put = (o, x, y, z, name) => { o.position.set(x, y, z); o.name = name; o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
put(new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 0.2, 64), surface(THREE, 'wood', { color: '#9a7350', size: [12, 12] })), 0, -0.1, 0, 'deska');

// 1. Vlajka: vlna běží od žerdi ke konci, u žerdi se látka nehne
const draw = Object.assign(document.createElement('canvas'), { width: 512, height: 320 }), g = draw.getContext('2d'); g.fillStyle = '#e9e2d0'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#2f6f7e'; g.fillRect(0, 160, 512, 160); g.fillStyle = '#c8452f'; g.beginPath(); g.arc(200, 160, 80, 0, 7); g.fill();
const cloth = new THREE.CanvasTexture(draw); cloth.colorSpace = THREE.SRGBColorSpace;
put(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 4, 20), mat('#c9ccd1', { metalness: 1, roughness: 0.35 })), -2.6, 2, -1, 'zerd'); put(new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), mat('#d9a441', { metalness: 1, roughness: 0.25 })), -2.6, 4.05, -1, 'kulicka');
const flag = bendable(new THREE.PlaneGeometry(2.4, 1.5, 48, 4).translate(1.2, 0, 0), mat('#ffffff', { map: cloth, side: THREE.DoubleSide }), 2.4, 12, 'vlajka'); flag.mesh.position.set(-2.56, 3.15, -1); flag.mesh.userData.float = true; scene.add(flag.mesh);

// 2. Kniha: list se při otáčení prohne a na konci zase srovná
const paper = mat('#efe6d0', { side: THREE.DoubleSide }), leather = mat('#6b2f2a', { roughness: 0.6 });
for (const s of [-1, 1]) { put(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 1.8), leather), 1.2 + s * 0.66, 0.025, 1, 'desky'); put(new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 1.7), paper), 1.2 + s * 0.61, 0.11, 1, 'stranky'); }
const page = bendable(new THREE.PlaneGeometry(1.2, 1.68, 24, 2).rotateX(-Math.PI / 2).translate(0.6, 0, 0), paper, 1.2, 8, 'list'); page.mesh.position.set(1.2, 0.18, 1); page.mesh.receiveShadow = false; scene.add(page.mesh);

// 3. Chapadlo: tělo se ke konci zužuje, každá kost se natočí o trochu jinak
const arm = new THREE.CylinderGeometry(0.02, 0.3, 3, 20, 48).rotateZ(-Math.PI / 2).translate(1.5, 0, 0), tentacle = bendable(arm, mat('#7a4a78', { roughness: 0.35 }), 3, 16, 'chapadlo'); tentacle.mesh.position.set(0.2, 0, -1.4); tentacle.mesh.rotation.z = Math.PI / 2; scene.add(tentacle.mesh);

updates.push((t) => {
  flag.bones.forEach((b, i) => { b.rotation.y = i ? Math.sin(t * 5 - i * 0.7) * 0.3 * Math.min(1, i / 4) : Math.sin(t * 0.8) * 0.12; b.rotation.z = i ? -0.008 : 0; });
  const k = THREE.MathUtils.smootherstep((t % 5) / 3, 0, 1), curl = Math.sin(k * Math.PI); // 0 = leží vpravo, 1 = leží vlevo
  page.bones.forEach((b, i) => { b.rotation.z = i ? -curl * 0.13 : k * Math.PI + curl * 0.5; });
  tentacle.bones.forEach((b, i) => { b.rotation.z = Math.sin(t * 1.3 - i * 0.35) * 0.1 + i * 0.012; b.rotation.y = Math.cos(t * 0.9 - i * 0.3) * 0.08; });
});
camera.position.set(1.5, 3.2, 8.5); controls.target.set(0, 1.5, 0); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.normalBias = 0.02;
```

## Rady
- Dílků geometrie dej aspoň třikrát víc než kostí, jinak se láme.
- Kostru uvidíš přes `scene.add(new THREE.SkeletonHelper(mesh))`.
- Hezčí pohyb: každou kost táhni k cíli se zpožděním, konec dobíhá.
- Stovky vlajek a stébel ohýbej ve vertex shaderu, ne kostmi (karta `rostliny-a-vitr`).
