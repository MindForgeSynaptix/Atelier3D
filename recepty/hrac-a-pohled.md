---
id: hrac-a-pohled
about: Postavička ovládaná klávesami, kamera za zády, skok, kolize s kvádry, sbírání mincí.
when: hráč, postava, WASD, chůze, skok, plošinovka, kamera za zády, first person, kolize, adventura
---
# Hráč a pohled

```js main.js
const mat = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness }), solids = [], coins = [];
const block = (x, y, z, w, h, d, color) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; o.name = `blok${solids.length}`; scene.add(o); solids.push(new THREE.Box3().setFromObject(o)); return o; };
block(0, -1, 0, 30, 1, 30, '#7c9a62');
[[4, 0, 0, 3, 1, 3], [7, 0, -3, 3, 2, 3], [4, 0, -7, 3, 3, 3], [-1, 0, -8, 3, 2, 3], [-5, 0, -5, 3, 1, 3], [-6, 0, 3, 1, 2.5, 6]].forEach((b, i) => block(...b, ['#c9a36b', '#b98556'][i % 2]));
for (const [x, y, z] of [[4, 1.7, 0], [7, 2.7, -3], [4, 3.7, -7], [-1, 2.7, -8], [-5, 1.7, -5]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 32).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffc45c', metalness: 1, roughness: 0.25 })); c.position.set(x, y, z); c.name = 'mince'; c.userData.float = true; c.castShadow = true; scene.add(c); coins.push(c); }

const hero = new THREE.Group(); hero.name = 'hrdina'; scene.add(hero); // počátek u nohou
const part = (geo, color, y, name) => { const o = new THREE.Mesh(geo, mat(color, 0.6)); o.position.y = y; o.castShadow = true; o.name = name; hero.add(o); return o; };
part(new THREE.CapsuleGeometry(0.3, 0.6, 8, 20), '#c8452f', 0.6, 'telo'); part(new THREE.SphereGeometry(0.27, 24, 16), '#e6bf9d', 1.3, 'hlava'); part(new THREE.BoxGeometry(0.34, 0.09, 0.1), '#23262b', 1.34, 'oci').position.z = 0.22;

const SIZE = { r: 0.32, h: 1.55 }, STEP = 1 / 60, v = new THREE.Vector3(), start = new THREE.Vector3(0, 0, 5), keys = {}; let grounded = false, yaw = 0, rest = 0, jumpAt = -9, clock = 0;
hero.position.copy(start);
addEventListener('keydown', (e) => { keys[e.code] = true; if (e.code === 'Space') { jumpAt = clock; e.preventDefault(); } if (e.code === 'KeyR') { hero.position.copy(start); v.set(0, 0, 0); } });
addEventListener('keyup', (e) => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; }); // jinak klávesa zůstane viset
controls.enabled = false; addEventListener('pointermove', (e) => { if (e.buttons) yaw -= e.movementX * 0.005; });

const body = new THREE.Box3(), ahead = new THREE.Vector3(), wish = new THREE.Vector3();
const bounds = () => body.set(new THREE.Vector3(hero.position.x - SIZE.r, hero.position.y, hero.position.z - SIZE.r), new THREE.Vector3(hero.position.x + SIZE.r, hero.position.y + SIZE.h, hero.position.z + SIZE.r));
function moveAxis(axis, amount) { // osa po ose: hráč klouže podél zdi a nezasekne se
  hero.position[axis] += amount; bounds();
  for (const s of solids) { if (body.max.x <= s.min.x || body.min.x >= s.max.x || body.max.y <= s.min.y || body.min.y >= s.max.y || body.max.z <= s.min.z || body.min.z >= s.max.z) continue;
    const half = axis === 'y' ? 0 : SIZE.r; hero.position[axis] = amount > 0 ? s.min[axis] - (axis === 'y' ? SIZE.h : half) - 1e-4 : s.max[axis] + half + (axis === 'y' ? 0 : 1e-4);
    if (axis === 'y' && amount < 0) grounded = true; v[axis] = 0; bounds(); }
}
function simulate(dt) {
  clock += dt; const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), r = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  wish.set(r, 0, -f).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw); if (wish.lengthSq()) wish.normalize().multiplyScalar(keys.ShiftLeft ? 7.5 : 4.5);
  const grip = 1 - Math.exp(-(grounded ? 14 : 3) * dt); v.x += (wish.x - v.x) * grip; v.z += (wish.z - v.z) * grip;
  if (grounded && clock - jumpAt < 0.12) { v.y = 8; jumpAt = -9; } // skok platí i zmáčknutý o chvilku dřív
  v.y -= 22 * dt; grounded = false; moveAxis('x', v.x * dt); moveAxis('z', v.z * dt); moveAxis('y', v.y * dt);
  if (hero.position.y < -12) { hero.position.copy(start); v.set(0, 0, 0); }
}
updates.push((t, dt) => {
  rest += dt; while (rest >= STEP) { simulate(STEP); rest -= STEP; }
  if (wish.lengthSq()) hero.rotation.y = Math.atan2(v.x, v.z);
  for (const c of coins) { c.rotation.y = t * 2.5; if (c.visible && c.position.distanceTo(hero.position) < 1.3) c.visible = false; }
  ahead.set(0, 3.2, 6.5).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).add(hero.position); camera.position.lerp(ahead, 1 - Math.exp(-6 * dt)); controls.target.copy(hero.position).y += 1.1; camera.lookAt(controls.target);
});
camera.position.set(0, 3.2, 11.5);
```

## Rady
- Gravitace ve hrách bývá **větší než skutečná** (20–25), jinak skok plave.
- Pohled z očí: `PointerLockControls`, kamera ve výšce 1,6 m, tělo skrýt. Prohlížeč zamkne myš jen po kliknutí.
- Kamera nesmí projít zdí: pusť paprsek od hrdiny ke kameře a při zásahu ji přibliž.
- Postava z GLB: stejné ovládání, jen přepínej klipy stání, chůze a skok (karta `animace-a-pohyb`).
- Nerovný terén: výšku ber z `heightAt(x, z)`, ne z kvádrů.
