// Audit běžící scény. Vkládá ho nahled.mjs; dá se vložit i do konzole prohlížeče.
// Vrací měřené údaje a seznam problémů s návodem k opravě. Model tak nemusí hádat jen z obrázku.
//
// Dohoda se scénou (three.js):
//   window.__atelier = { ready:true, engine:'three', THREE, scene, camera, renderer }
//   object.userData.float = true   objekt smí být ve vzduchu (pták, mrak, lampa na stropě)
//   popisky (Sprite) smí být ve vzduchu vždy
//   object.userData.helper = true  objekt se do kontroly nepočítá (obloha, voda, mřížka, neviditelné stěny)
window.atelierAudit = function (hook) {
  const issues = [];
  const add = (level, code, text, hint) => issues.push({ level, code, text, hint });
  if (hook.engine !== 'three' || !hook.THREE) {
    return { engine: hook.engine ?? 'neznámý', stats: hook.stats?.() ?? null, units: [], issues: hook.check?.() ?? [], canOrbit: !!hook.setView };
  }
  const { THREE, scene, camera, renderer } = hook;
  const r2 = (v) => Math.round(v * 100) / 100;
  const label = (o) => o.name || o.el?.id || o.parent?.name || o.parent?.el?.id || `${o.type}#${o.id}`;
  const isHelper = (o) => { for (let p = o; p; p = p.parent) if (p.userData?.helper || /Helper$/.test(p.type)) return true; return false; };
  scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);

  // ---------- co ve scéně je ----------
  const meshes = [], lights = [], materials = new Set(), textures = new Set(), geoUse = new Map();
  let triangles = 0;
  scene.traverseVisible((o) => {
    if (o.isLight) lights.push(o);
    if (!o.isMesh && !o.isPoints && !o.isLine) return;
    const g = o.geometry, mats = Array.isArray(o.material) ? o.material : [o.material];
    if (!g?.attributes?.position) return add('error', 'EMPTY_GEOMETRY', `${label(o)} nemá žádné body.`, 'Geometrie se nevytvořila. Zkontroluj parametry.');
    const count = (g.index ?? g.attributes.position).count;
    if (o.isMesh) triangles += (count / 3) * (o.isInstancedMesh ? o.count : 1);
    const arr = g.attributes.position.array;
    for (let i = 0; i < arr.length; i += Math.max(1, Math.floor(arr.length / 600))) if (!Number.isFinite(arr[i])) { add('error', 'NAN_GEOMETRY', `${label(o)} má v bodech NaN.`, 'Někde se dělí nulou nebo se počítá s undefined.'); break; }
    if (o.matrixWorld.elements.some((v) => !Number.isFinite(v))) add('error', 'NAN_TRANSFORM', `${label(o)} má neplatnou polohu, otočení nebo měřítko.`, 'Vypiš si hodnoty před nastavením position/scale.');
    if (o.isMesh && !g.attributes.normal && mats.some((m) => m?.isMeshStandardMaterial && !m.flatShading)) add('warning', 'NO_NORMALS', `${label(o)} nemá normály, bude černý.`, 'Zavolej geometry.computeVertexNormals().');
    for (const m of mats) if (m) { materials.add(m); for (const k in m) if (m[k]?.isTexture) textures.add([k, m[k], m]); }
    if (!isHelper(o)) {
      meshes.push(o);
      if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.userData.instanced) { const k = g.uuid + mats.map((m) => m?.uuid).join(); geoUse.set(k, [...(geoUse.get(k) ?? []), o]); }
    }
  });
  if (!meshes.length) add('error', 'EMPTY_SCENE', 'Ve scéně není žádný viditelný objekt.', 'Zapomněl jsi scene.add(...), nebo se modely ještě nenačetly.');

  // ---------- celky: přímé děti scény, u obalové skupiny její děti ----------
  let roots = scene.children.filter((o) => o.visible && !isHelper(o) && !o.isLight && !o.isCamera);
  if (roots.length === 1 && roots[0].isGroup && roots[0].children.length > 1) roots = roots[0].children.filter((o) => o.visible && !isHelper(o));
  const units = [];
  for (const o of roots) {
    const box = new THREE.Box3().setFromObject(o);
    if (!box.isEmpty()) units.push({ o, box, name: label(o), size: box.getSize(new THREE.Vector3()), center: box.getCenter(new THREE.Vector3()) });
  }
  const all = units.reduce((b, u) => b.union(u.box), new THREE.Box3());
  const size = all.isEmpty() ? new THREE.Vector3() : all.getSize(new THREE.Vector3());
  const sphere = all.isEmpty() ? new THREE.Sphere() : all.getBoundingSphere(new THREE.Sphere());

  // ---------- stojí věci na zemi? ----------
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  const lowest = units.reduce((m, u) => Math.min(m, u.box.min.y), Infinity);
  // kvádr rovnoběžný s osami vyplňuje celý svůj obal, takže dotek obalů je skutečný dotek (zeď, strop, obraz na zdi)
  const solidBox = (u) => {
    if (u.solid !== undefined) return u.solid; const v = new THREE.Vector3(), e = 1e-3 + u.size.length() * 1e-4; let n = 0;
    u.solid = true; u.o.traverseVisible((m) => { const p = m.isMesh && !m.isInstancedMesh ? m.geometry.attributes.position : null; if (!u.solid || !p) { if (m.isInstancedMesh) u.solid = false; return; } n += p.count; if (n > 400) { u.solid = false; return; }
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (['x', 'y', 'z'].some((a) => Math.min(Math.abs(v[a] - u.box.min[a]), Math.abs(v[a] - u.box.max[a])) > e)) { u.solid = false; return; } } });
    return (u.solid = u.solid && n > 0);
  };
  const area = (s) => s.x * s.z, isFloor = (u) => area(u.size) > area(size) * 0.6 && u.box.max.y < (all.min.y + all.max.y) / 2, hanging = [];
  for (const u of units) {
    if (u.o.isSprite || u.o.userData.float || u.box.min.y <= lowest + 1e-3 || u.o.isInstancedMesh || isFloor(u)) { u.held = true; continue; }
    const others = units.filter((v) => v !== u && !v.o.isPoints).map((v) => v.o);
    const tol = Math.max(0.03, u.size.y * 0.04);
    // pět bodů půdorysu: stačí, když se aspoň jeden opírá
    const pts = [[0, 0], [-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]];
    let best = Infinity, under = null;
    for (const [dx, dz] of pts) {
      ray.set(new THREE.Vector3(u.center.x + dx * u.size.x, u.box.max.y + 0.01, u.center.z + dz * u.size.z), down);
      ray.far = Infinity;
      for (const hit of ray.intersectObjects(others, true)) {
        if (isHelper(hit.object)) continue;
        const gap = u.box.min.y - hit.point.y;
        if (gap > -u.size.y * 0.95 && gap < best) { best = gap; under = hit.object; }
        if (gap >= -tol) break;
      }
    }
    u.gap = Number.isFinite(best) ? r2(best) : null;
    if (best <= tol) { u.held = true; continue; }
    hanging.push([u, best, under]);
  }
  const flat = (u) => Math.min(u.size.x, u.size.z) < Math.min(0.3, 0.25 * Math.max(u.size.x, u.size.z)) && u.size.y > 0.2; // obraz, cedule, hodiny: ode zdi smí být kousek
  for (let again = true; again;) { again = false; // opora se přenáší dotykem: podlaha → zeď → strop, zeď → obraz
    for (const [u] of hanging) if (!u.held && units.some((v) => v !== u && v.held && (solidBox(v) || solidBox(u)) && u.box.clone().expandByScalar(flat(u) ? 0.12 : 0.012).intersectsBox(v.box) && (solidBox(v) || v.size.length() < u.size.length() * 2))) u.held = again = true; }
  // mince0, mince1 … je jedna věc, ne dvacet: jinak se v seznamu ztratí ta, která je opravdu špatně
  const herds = new Map(); for (const h of hanging) if (!h[0].held) { const k = h[0].name.replace(/[\d_#.-]+$/, ''); herds.set(k, [...(herds.get(k) ?? []), h]); }
  const many = [...herds].filter(([, l]) => l.length > 3), alone = [...herds].filter(([, l]) => l.length < 4).flatMap(([, l]) => l);
  for (const [u, best, under] of alone) {
    if (best === Infinity) add('warning', 'NOTHING_BELOW', `${u.name} nemá pod sebou nic, o co by se opřel.`, 'Posuň ho nad terén, nebo mu nastav userData.float = true, když má létat.');
    else add('warning', 'FLOATING', `${u.name} se vznáší ${r2(best)} m nad „${label(under)}“.`, `Sniž position.y o ${r2(best)}, nebo polohu spočítej z výšky terénu (on: "terrain"). Je to díl jiné věci? Přidej ho do ní (skupina.add), ne do scény. Létá nebo plave schválně? userData.float = true.`);
  }
  for (const [k, l] of many) add('warning', 'FLOATING', `${l.length}× „${k}“ se vznáší ${r2(Math.min(...l.map((h) => h[1])))} až ${r2(Math.max(...l.map((h) => h[1])))} m nad zemí.`.replace(/Infinity/g, '?'), 'Mají být ve vzduchu nebo ve vodě? Nastav jim userData.float = true. Jinak je posaď na zem.');

  // ---------- drží díly jednoho celku pohromadě? ----------
  for (const u of units) {
    const parts = []; u.o.traverseVisible((m) => { if (!m.isMesh || isHelper(m) || m.userData.float) return;
      if (!m.isInstancedMesh) return parts.push({ m, b: new THREE.Box3().setFromObject(m) });
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const at = new THREE.Matrix4(); // každý kus instance je samostatný díl, třeba plaňka plotu
      for (let i = 0; i < Math.min(m.count, 401); i++) { m.getMatrixAt(i, at); parts.push({ m, b: m.geometry.boundingBox.clone().applyMatrix4(at.premultiply(m.matrixWorld)) }); } });
    if (u.o.isInstancedMesh || (u.o.isGroup && parts.length && parts.every((p) => p.m.isInstancedMesh && p.m.name.startsWith(`${u.o.name}-`)))) continue; // rozhozené kopie se dotýkat nemají
    if (parts.length < 2 || parts.length > 400) continue;
    const pad = Math.max(0.005, u.size.length() * 0.004);
    const reached = new Set([0]), queue = [0]; // souvislost přes dotýkající se obaly
    while (queue.length) { const i = queue.pop(), b = parts[i].b.clone().expandByScalar(pad); parts.forEach((p, j) => { if (!reached.has(j) && b.intersectsBox(p.b)) { reached.add(j); queue.push(j); } }); }
    const loose = parts.filter((_, i) => !reached.has(i));
    if (loose.length) { const few = loose.length > parts.length / 2 ? parts.filter((_, i) => reached.has(i)) : loose;
      add('warning', 'DETACHED_PART', `${u.name}: díly bez kontaktu se zbytkem: ${[...new Set(few.map((p) => label(p.m)))].slice(0, 4).join(', ')}${few.length > 4 ? ' …' : ''}.`, 'Přisuň je, aby se dotýkaly nebo mírně prolínaly (1–3 % velikosti).'); }
  }

  // ---------- visí na konci řetězu něco? ----------
  const ropes = [], tip = new THREE.Box3(), boxes = new Map(), boxOf = (o) => boxes.get(o) ?? boxes.set(o, new THREE.Box3().setFromObject(o)).get(o);
  const near = (o) => {
    if (!o.isInstancedMesh) { if (!tip.intersectsBox(boxOf(o))) return false; if (boxOf(o).getSize(new THREE.Vector3()).length() < 4 * tip.getSize(new THREE.Vector3()).length()) return true;
      const p = o.geometry.attributes.position, ix = o.geometry.index, n = Math.min((ix ?? p).count, 90000), t = new THREE.Triangle(), get = (v, i) => v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld); // sloučený tvar má obal přes půl scény
      for (let i = 0; i + 2 < n; i += 3) { get(t.a, i); get(t.b, i + 1); get(t.c, i + 2); if (tip.intersectsTriangle(t)) return true; } return false; }
    o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); const at = new THREE.Matrix4(), b = new THREE.Box3();
    for (let i = 0; i < Math.min(o.count, 2000); i++) { o.getMatrixAt(i, at); if (tip.intersectsBox(b.copy(o.geometry.boundingBox).applyMatrix4(at.premultiply(o.matrixWorld)))) return true; } return false; };
  for (const m of meshes) { if (!m.isMesh || m.isInstancedMesh || m.userData.float || !/[řr]et[íieě]z|lano|provaz|[šs][ňn][ůu]r|chain|rope/i.test(m.name)) continue;
    const b = boxOf(m), v = b.getSize(new THREE.Vector3()); if (v.y < 0.4 || v.y < 1.5 * Math.max(v.x, v.z) || b.min.y < all.min.y + 0.1) continue; // jen svislé a ne až na zem
    tip.copy(b); tip.max.y = b.min.y + v.y * 0.12; tip.expandByScalar(Math.max(0.03, v.y * 0.04));
    if (!meshes.some((o) => o !== m && o.isMesh && o.name !== m.name && near(o))) ropes.push(m); }
  if (ropes.length) add('warning', 'LOOSE_END', `${ropes.length > 1 ? `${ropes.length}× ` : ''}„${label(ropes[0])}“ má dole prázdný konec, nic na něm nevisí.`, 'Posuň zavěšenou věc na konec: position.y = −délka závěsu. Má-li být volný, nastav mu userData.float = true.');

  // ---------- dvě plochy v jedné rovině: blikají, na jednom snímku to ale vidět nebývá ----------
  try {
    const planes = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), least = Math.max(0.01, (size.length() * 0.004) ** 2), began = performance.now();
    const solidMat = (m) => m && m.visible !== false && !m.transparent && m.depthWrite !== false && m.depthTest !== false && !m.polygonOffset, look = (m) => `${m.color?.getHexString?.() ?? ''}|${m.map?.uuid ?? ''}|${m.type}`;
    for (const m of meshes) { const g = m.geometry, p = g.attributes.position, ix = g.index, n = (ix ?? p).count; if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || n > 6000 || planes.length > 6000 || performance.now() - began > 400) continue;
      const list = [m.material].flat(), get = (v, i) => v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m.matrixWorld);
      for (let i = 0; i + 2 < n; i += 3) { get(A, i); get(B, i + 1); get(C, i + 2); N.copy(B).sub(A).cross(C.clone().sub(A)); const area = N.length() / 2; if (area < least / 2) continue; N.normalize(); if (N.y < -0.7) continue; // spodek nikdo nevidí
        const gr = list.length > 1 ? g.groups.find((x) => i >= x.start && i < x.start + x.count) : null, mat = list[gr?.materialIndex ?? 0]; if (!solidMat(mat)) continue;
        planes.push({ m, mat, n: N.clone(), d: N.dot(A), t: [A.clone(), B.clone(), C.clone()], area, k: look(mat) }); } }
    planes.sort((x, y) => x.d - y.d); const pairs = new Map(), P = new THREE.Vector3(), tri = new THREE.Triangle(), eye = camera.position;
    const inside = (f, p) => { tri.set(...f.t); const w = tri.getBarycoord(p, new THREE.Vector3()); return w && w.x > 0.02 && w.y > 0.02 && w.z > 0.02; };
    for (let i = 0; i < planes.length && performance.now() - began < 900; i++) for (let j = i + 1; j < planes.length; j++) { const u = planes[i], v = planes[j]; if (v.d - u.d > 0.004) break;
      if (u.m === v.m || u.k === v.k || u.n.dot(v.n) < 0.9999 || (u.m.renderOrder !== v.m.renderOrder)) continue; const [s, big] = u.area < v.area ? [u, v] : [v, u]; let hits = 0, at = null;
      for (const [a, b, c] of [[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4], [2, 2, 1], [1, 2, 2], [2, 1, 2]]) { P.set(0, 0, 0).addScaledVector(s.t[0], a).addScaledVector(s.t[1], b).addScaledVector(s.t[2], c).divideScalar(a + b + c); if (inside(big, P)) { hits++; at ??= P.clone(); } }
      if (!hits) continue; const far = at.distanceTo(eye), gap = Math.abs(big.n.dot(at) - big.d); if (gap > Math.max(1e-5, (far * far) / (camera.near * 2 ** 24) * 1.5)) continue; // jemnější mezeru hloubka v té dálce nerozliší
      ray.set(at.clone().addScaledVector(s.n, 0.003), s.n); ray.far = 0.05; if (ray.intersectObjects(meshes.filter((x) => x.isMesh && x !== u.m && x !== v.m), false).length) continue; // zakryté něčím dalším
      const key = [label(u.m), label(v.m)].sort().join('“ a „'), o = pairs.get(key) ?? { area: 0, at, n: s.n }; o.area += (s.area * hits) / 7; pairs.set(key, o); }
    ray.far = Infinity; const bad = [...pairs].filter(([, o]) => o.area > least).sort((x, y) => y[1].area - x[1].area);
    if (bad.length) { const [k, o] = bad[0], ax = ['x', 'y', 'z'].sort((x, y) => Math.abs(o.n[y]) - Math.abs(o.n[x]))[0]; add('warning', 'COPLANAR', `„${k}“ mají plochu přesně v jedné rovině, budou při pohybu blikat${bad.length > 1 ? ` (a dalších ${bad.length - 1} dvojic)` : ''}. Místo: [${o.at.toArray().map(r2).join(', ')}].`, `Posuň horní z nich o 0.005 až 0.02 ${ax === 'y' ? 'nahoru (y)' : `ven (${ax})`}, nebo ji o tolik zvětši.`); }
  } catch { /* neměří se */ }

  // ---------- světla a materiály ----------
  const mats = [...materials], lit = mats.filter((m) => m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial || m.isMeshToonMaterial);
  const direct = lights.filter((l) => !l.isAmbientLight && !l.isHemisphereLight), casters = lights.filter((l) => l.castShadow);
  if (lit.length && !lights.length && !scene.environment) add('error', 'NO_LIGHT', 'Materiály potřebují světlo, ale ve scéně žádné není.', 'Přidej DirectionalLight a HemisphereLight, nebo scene.environment.');
  else if (lit.length && !direct.length && !scene.environment) add('warning', 'FLAT_LIGHT', 'Svítí jen rovnoměrné světlo, tvary budou ploché.', 'Přidej DirectionalLight ze strany a zapni stíny.');
  if (direct.length && !casters.length) add('info', 'NO_SHADOWS', 'Žádné světlo nevrhá stíny, objekty budou působit nepřikotveně.', 'renderer.shadowMap.enabled = true, light.castShadow = true, mesh.castShadow/receiveShadow = true.');
  if (casters.length && !renderer.shadowMap.enabled) add('warning', 'SHADOWMAP_OFF', 'Světlo má castShadow, ale renderer.shadowMap.enabled je false.', 'Zapni renderer.shadowMap.enabled.');
  if (casters.length > 3) add('warning', 'MANY_SHADOW_LIGHTS', `${casters.length} světel vrhá stíny, každé kreslí scénu znovu.`, 'Nech stíny jednomu až dvěma hlavním světlům.');
  // Stín začíná až za near (výchozí 0,5 m). Nízká lampa pak svítí skrz stůl na podlahu.
  for (const l of casters.filter((l) => (l.isSpotLight || l.isPointLight) && l.intensity > 0 && l.visible)) {
    const from = l.getWorldPosition(new THREE.Vector3()), dir = l.isSpotLight ? l.target.getWorldPosition(new THREE.Vector3()).sub(from).normalize() : new THREE.Vector3(0, -1, 0), near = l.shadow.camera.near, ray = new THREE.Raycaster(from, dir, 0.02, near);
    const hit = dir.lengthSq() > 0.5 && ray.intersectObjects(meshes.filter((m) => m.isMesh && m.castShadow && ![m.material].flat().some((x) => x.transparent)), false).find((h) => { const s = new THREE.Box3().setFromObject(h.object).getSize(new THREE.Vector3()).toArray().sort((x, y) => y - x); return s[1] > h.distance; });
    if (hit) { add('warning', 'SHADOW_NEAR', `Světlo ${l.name || l.type} prosvítá skrz „${hit.object.name || hit.object.type}“: je od něj ${r2(hit.distance)} m, ale stín počítá až od ${r2(near)} m.`, `Nastav light.shadow.camera.near = 0.02 (v React Three Fiber shadow-camera-near={0.02}).`); break; }
  }
  const metal = mats.filter((m) => m.isMeshStandardMaterial && m.metalness > 0.5 && !m.envMap);
  if (metal.length && !scene.environment) add('warning', 'METAL_WITHOUT_ENV', `${metal.length} kovových materiálů nemá co odrážet, budou tmavé.`, 'Nastav scene.environment (RoomEnvironment nebo HDR přes PMREMGenerator).');
  const half = mats.filter((m) => m.isMeshStandardMaterial && !m.metalnessMap && m.metalness > 0.2 && m.metalness < 0.8);
  if (half.length) add('info', 'HALF_METAL', `${half.length} materiálů má metalness mezi 0,2 a 0,8. Skutečné látky jsou buď kov (1), nebo nekov (0).`, 'Nastav 0 nebo 1 a vzhled dolaď přes roughness.');
  const COLOR = new Set(['map', 'emissiveMap', 'sheenColorMap', 'specularColorMap']);
  for (const [k, t] of textures) {
    if (k === 'envMap' || t.isRenderTargetTexture) continue;
    if (COLOR.has(k) && t.colorSpace !== THREE.SRGBColorSpace) add('warning', 'COLORSPACE', `Barevná textura (${k}) nemá colorSpace = SRGBColorSpace, barvy budou vybledlé.`, 'texture.colorSpace = THREE.SRGBColorSpace');
    if (/^(normal|roughness|metalness|ao|bump|displacement)Map$/.test(k) && t.colorSpace === THREE.SRGBColorSpace) add('warning', 'COLORSPACE', `Datová textura (${k}) je označená jako sRGB, hodnoty budou špatně.`, 'Nech colorSpace na NoColorSpace.');
  }
  const flatColors = new Set(mats.filter((m) => m.color).map((m) => m.color.getHexString()));
  if (meshes.length > 4 && flatColors.size === 1 && !textures.size && !meshes.some((m) => m.geometry.attributes.color)) add('warning', 'ONE_COLOR', 'Celá scéna má jednu barvu.', 'Vyber paletu 3–5 barev a rozděl materiály podle látky.');

  // ---------- kamera ----------
  let framePct = null;
  if (!all.isEmpty()) {
    const inside = units.find((u) => u.box.containsPoint(camera.position) && !u.o.getObjectByProperty('isInstancedMesh', true) && u.size.length() < size.length() * 0.5);
    if (inside) add('warning', 'CAMERA_INSIDE', `Kamera je uvnitř objektu ${inside.name}.`, 'Posuň kameru ven.');
    if (camera.isPerspectiveCamera) {
      const box = new THREE.Box2(), v = new THREE.Vector3(); let behind = 0;
      for (let i = 0; i < 8; i++) { v.set(i & 1 ? all.max.x : all.min.x, i & 2 ? all.max.y : all.min.y, i & 4 ? all.max.z : all.min.z); if (v.clone().applyMatrix4(camera.matrixWorldInverse).z > 0) { behind++; continue; } v.project(camera); box.expandByPoint(new THREE.Vector2(v.x, v.y)); }
      if (behind === 8) { framePct = 0; add('error', 'CAMERA_AWAY', 'Celá scéna je za kamerou.', `camera.lookAt(${r2(sphere.center.x)}, ${r2(sphere.center.y)}, ${r2(sphere.center.z)})`); }
      else {
        const full = Math.max(0, box.max.x - box.min.x) * Math.max(0, box.max.y - box.min.y);
        box.intersect(new THREE.Box2(new THREE.Vector2(-1, -1), new THREE.Vector2(1, 1)));
        framePct = behind ? 100 : Math.round(25 * Math.max(0, box.max.x - box.min.x) * Math.max(0, box.max.y - box.min.y));
        if (!behind && full > 0 && framePct === 0) add('error', 'OUT_OF_FRAME', 'Scéna je mimo záběr.', `Zamiř kameru na střed (${r2(sphere.center.x)}, ${r2(sphere.center.y)}, ${r2(sphere.center.z)}).`);
        else if (framePct < 12) add('warning', 'TOO_SMALL', `Scéna zabírá jen ${framePct} % obrazu.`, `Přibliž kameru, vhodná vzdálenost od středu je asi ${r2(sphere.radius / Math.sin((camera.fov * Math.PI) / 360) * 0.9)} m.`);
      }
      const dist = camera.position.distanceTo(sphere.center);
      if (camera.far < dist + sphere.radius * 0.5) add('warning', 'FAR_CLIP', `Kamera ořezává scénu (far = ${camera.far}).`, `Nastav far aspoň ${Math.ceil(dist + sphere.radius * 1.5)}.`);
      if (camera.far / camera.near > 1e6) add('info', 'DEPTH_RANGE', `Poměr far/near je ${Math.round(camera.far / camera.near)}, plochy blízko sebe můžou blikat.`, 'Zvyš near (třeba na 0.1) nebo sniž far.');
    }
  }

  // ---------- výhled: nestojí kamera těsně u zdi nebo uvnitř domu? ----------
  if (!all.isEmpty() && hook.kind !== 'game' && hook.controls?.target) {
    const reach = camera.position.distanceTo(hook.controls.target), solid = meshes.filter((m) => m.isMesh && ![m.material].flat().every((x) => x.transparent && x.opacity < 0.6)), by = new Map(); let near = 0;
    for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { ray.setFromCamera(new THREE.Vector2(-0.85 + i * 0.283, -0.8 + j * 0.4), camera); ray.far = reach * 0.6; const h = ray.intersectObjects(solid, false).find((x) => !isFloor({ size: new THREE.Box3().setFromObject(x.object).getSize(new THREE.Vector3()), box: new THREE.Box3().setFromObject(x.object) })); if (h) { near++; by.set(h.object, (by.get(h.object) ?? 0) + 1); } }
    if (near >= 18) add('warning', 'VIEW_BLOCKED', `Výhled ze začátku zakrývá „${label([...by].sort((a, b) => b[1] - a[1])[0][0])}“: ${Math.round((near / 35) * 100)} % obrazu je mnohem blíž než místo, kam kamera míří.`, 'Posuň kameru na volné místo, nebo tu věc dej jinam. Díl city má při lichém počtu bloků uprostřed dům, při sudém křižovatku.');
  }

  // ---------- přepálený povrch: materiál má barvu, na obrazovce je ale bílý ----------
  try {
    const W = 48, H = 27, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
    renderer.render(scene, camera); g.drawImage(renderer.domElement, 0, 0, W, H); const px = g.getImageData(0, 0, W, H).data, count = new Map(), solid = meshes.filter((m) => m.isMesh && !m.isInstancedMesh); let hits = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, hi = Math.max(px[i], px[i + 1], px[i + 2]), lo = Math.min(px[i], px[i + 1], px[i + 2]); if (lo < 200 || hi < 225) continue;
      ray.setFromCamera(new THREE.Vector2(((x + 0.5) / W) * 2 - 1, 1 - ((y + 0.5) / H) * 2), camera); ray.far = Infinity; const hit = ray.intersectObjects(solid, false)[0]; if (!hit) continue;
      const m = Array.isArray(hit.object.material) ? hit.object.material[hit.face?.materialIndex ?? 0] : hit.object.material; if (!m?.isMeshStandardMaterial || (m.emissiveIntensity > 0 && m.emissive?.getHex())) continue;
      const s = m.color.getHSL({}, THREE.SRGBColorSpace), chroma = s.s * (1 - Math.abs(2 * s.l - 1)); if (s.l > 0.8 || (chroma < 0.12 && s.l > 0.7) || (hi - lo) / 255 > chroma * 0.4) continue; // bílá věc smí být bílá a světlá barva smí zůstat barvou
      hits++; count.set(hit.object, (count.get(hit.object) ?? 0) + 1);
    }
    if (hits / (W * H) > 0.025) { const [o] = [...count].sort((a, b) => b[1] - a[1])[0], m = [o.material].flat()[0]; add('warning', 'WASHED_OUT', `„${label(o)}“ má barvu #${m.color.getHexString()}, ale na obrazovce je skoro bílý (${Math.round((100 * hits) / (W * H))} % obrazu).`, 'Sniž scene.environmentIntensity na 0.2 a sílu slunce asi o třetinu, barvu materiálu neměň.'); }
  } catch { /* bez snímku se neměří */ }

  // ---------- popisky a místnost ----------
  const small = []; scene.traverseVisible((o) => {
    const t = o.isSprite && o.material.map, im = t?.image; if (!im?.getContext || im.width < im.height * 1.6) return; // široký sprite z plátna je text
    const at = o.getWorldPosition(new THREE.Vector3()), d = at.distanceTo(camera.position), high = o.getWorldScale(new THREE.Vector3()).y, px = (high / (2 * (o.material.sizeAttenuation === false ? 1 : d) * Math.tan((camera.fov * Math.PI) / 360))) * innerHeight; if (px < 22) small.push(px); });
  if (small.length) add('warning', 'SMALL_LABEL', `${small.length} popisků je z výchozího pohledu nečitelných (nejmenší ${Math.round(Math.min(...small))} bodů i s okrajem).`, 'Zvětši je, nebo použij material.sizeAttenuation = false a scale kolem 0.06: popisek má pak stejnou velikost v každé vzdálenosti.');
  // kamera se obtočí dokola ve své vzdálenosti: jak často jí výhled zakryje zeď?
  const ctl = hook.controls;
  if (ctl?.target && ctl.enabled !== false && !(ctl.maxAzimuthAngle < Infinity)) {
    const walls = meshes.filter((m) => { if (!m.isMesh || m.isInstancedMesh) return false; const v = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); return v.y > size.y * 0.3 && Math.max(v.x, v.z) > Math.max(size.x, size.z) * 0.4 && Math.min(v.x, v.z) < Math.max(v.x, v.z) * 0.15; });
    const arm = camera.position.clone().sub(ctl.target), long = arm.length(), blocked = walls.length < 2 ? 0 : [...Array(16).keys()].filter((k) => { const d = arm.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), (k * Math.PI) / 8).normalize(); ray.set(ctl.target, d); ray.far = long; return ray.intersectObjects(walls, false).length; }).length;
    if (blocked >= 4) add('warning', 'ROOM_ESCAPE', `Kamera při otáčení vyletí z místnosti: v ${blocked} z 16 směrů jí výhled zakryje zeď.`, 'Omez otáčení na stranu bez zdi (controls.minAzimuthAngle a maxAzimuthAngle, 0 = pohled od +z) a controls.maxDistance na velikost místnosti.');
  }

  // ---------- hra: co hráč na začátku nevidí ----------
  const unseen = [];
  if (hook.kind === 'game') { camera.updateMatrixWorld(true); const p = new THREE.Vector3();
    for (const u of units) { if (u.o.isLine || u.size.length() > size.length() * 0.35) continue;
      const far = u.center.distanceTo(camera.position), px = Math.round((Math.max(u.size.x, u.size.y) / (2 * far * Math.tan((camera.fov * Math.PI) / 360))) * innerHeight); p.copy(u.center).project(camera);
      const out = p.z > 1 || Math.abs(p.x) > 0.97 || Math.abs(p.y) > 0.9; if (out || px < 14) unseen.push({ name: u.name, why: out ? 'mimo obraz' : `jen ${px} bodů` }); } }

  // ---------- výkon ----------
  const calls = renderer.info?.render?.drawCalls ?? renderer.info?.render?.calls ?? 0;
  for (const list of geoUse.values()) if (list.length > 40) add('warning', 'NOT_INSTANCED', `${list.length}× stejný tvar i materiál (${label(list[0])}) jako samostatné objekty.`, 'Použij jeden InstancedMesh, ušetří to stovky vykreslení.');
  if (calls > 500) add('warning', 'DRAW_CALLS', `${calls} vykreslení na snímek.`, 'Slož stejné věci do InstancedMesh a díly stejného materiálu přes mergeGeometries. Kvůli tomu nic ze scény nemaž.');
  if (triangles > 1.5e6) add('warning', 'TRIANGLES', `${Math.round(triangles / 1e3)} tisíc trojúhelníků.`, 'Cíl je do milionu, na telefonu do 300 tisíc. Zjednoduš vzdálené modely.');

  const stats = { triangles: Math.round(triangles), draw_calls: calls, objects: meshes.length, materials: materials.size, textures: new Set([...textures].map((t) => t[1])).size,
    vertex_colors: meshes.filter((m) => m.geometry.attributes.color).length, shapes: new Set(meshes.map((m) => m.geometry.uuid)).size, lights: lights.length, shadow_lights: casters.length, size: size.toArray().map(r2), center: sphere.center.toArray().map(r2), frame_pct: framePct, tone_mapping: renderer.toneMapping, revision: THREE.REVISION };
  return { engine: 'three', stats, canOrbit: !!camera.isPerspectiveCamera, issues, unseen,
    units: units.slice(0, 40).map((u) => ({ name: u.name, parts: (() => { let n = 0; u.o.traverse((m) => { if (m.isMesh) n++; }); return n; })(), many: (() => { let y = false; u.o.traverse((m) => { if (m.isInstancedMesh) y = true; }); return y; })(), size: u.size.toArray().map(r2), position: u.o.position.toArray().map(r2), bottom: r2(u.box.min.y), gap: u.gap ?? undefined })) };
};

// Kde co je: jméno → poloha, otočení a viditelnost. Porovnáním dvou záznamů se pozná, co se hýbe.
window.atelierPose = function (hook) {
  const { THREE, scene, camera } = hook, out = {}, p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); let n = 0; scene.updateMatrixWorld(true);
  const put = (name, o) => { o.matrixWorld.decompose(p, q, s); out[name] = [p.x, p.y, p.z, q.x, q.y, q.z, q.w, o.visible ? 1 : 0].map((v) => Math.round(v * 1e4) / 1e4); };
  scene.traverse((o) => { if (o.name && !(o.name in out) && !o.isLight && !o.userData.helper && n++ < 600) put(o.name, o); }); if (camera) { camera.updateMatrixWorld(); put('(kamera)', camera); }
  return out;
};

// Pohledy na celou scénu. Kamera se vrátí sama při další obnově stránky.
window.atelierView = function (hook, name) {
  if (hook.setView && !hook.apply) return hook.setView(name);
  const { THREE, scene, camera, controls } = hook;
  const box = new THREE.Box3();
  // jméno věci (id ze scene.json) = pohled zblízka na ni, jinak pohled na celou scénu
  const one = name && scene.getObjectByName(name);
  if (one) { // paprsky, kouř a jiné průhledné věci by pohled zblízka zbytečně oddálily
    scene.updateMatrixWorld(true); const b = new THREE.Box3();
    one.traverseVisible((o) => { if (!o.isMesh || o.userData.helper || [o.material].flat().some((m) => m.transparent && m.opacity < 0.6)) return; if (o.isInstancedMesh) return box.expandByObject(o); o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); box.union(b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); });
    if (box.isEmpty()) box.setFromObject(one);
  }
  else scene.children.forEach((o) => { if (o.visible && !o.userData.helper && !o.isLight && !/Helper$/.test(o.type)) box.expandByObject(o); });
  const s = box.getBoundingSphere(new THREE.Sphere());
  const dir = { zleva: [-1, 0.45, 0.35], zprava: [1, 0.45, 0.35], shora: [0.01, 1, 0.02], zezadu: [-0.3, 0.4, -1], detail: [0.7, 0.35, 0.9] }[name] ?? [0.6, 0.5, 1];
  let d = (s.radius / Math.sin((camera.fov * Math.PI) / 360)) * (name === 'detail' ? 0.45 : one ? 1.15 : 0.85);
  // u velké krajiny by z celé scény byla tečka: drž se místa a vzdálenosti, které ukazuje hlavní pohled
  const main = (window.__atelierMain ??= { at: camera.position.clone(), look: controls?.target?.clone() ?? (() => { const r = new THREE.Raycaster(); scene.updateMatrixWorld(true); camera.updateMatrixWorld(true); let floor; for (const y of [0, -0.15, -0.3, -0.5, -0.7]) { r.setFromCamera(new THREE.Vector2(0, y), camera); const h = r.intersectObjects(scene.children, true).find((h) => h.object.isMesh && !h.object.userData.helper); if (!h) continue; const v = new THREE.Box3().setFromObject(h.object); if (!y || v.max.y - v.min.y > 0.1) return h.point.clone(); floor ??= h.point.clone(); } return floor; })() }); // bez ovladače to, na co kamera kouká; z výšky očí vodorovně do prázdna, tak i pod střed a věc má přednost před holou zemí
  if (!one && main.look) { const near = main.at.distanceTo(main.look) * (name === 'detail' ? 0.6 : name === 'shora' ? 2 : 1.5); if (near < d) { d = near; s.center.copy(main.look); } }
  if (controls) { controls.enabled = false; controls.update = () => false; }
  camera.position.copy(s.center).addScaledVector(new THREE.Vector3(...dir).normalize(), d);
  // v údolí by pohled z boku skončil uvnitř kopce: nad širokou zemí zvedni kameru (strop místnosti je užší, ten nevadí)
  if (!one) { scene.updateMatrixWorld(true); const wide = [], b = new THREE.Box3(); scene.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.userData.helper || !o.visible) return; o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); if (b.max.x - b.min.x > d * 2 && b.max.z - b.min.z > d * 2) wide.push(o); });
    const top = new THREE.Raycaster(new THREE.Vector3(camera.position.x, 1e4, camera.position.z), new THREE.Vector3(0, -1, 0)).intersectObjects(wide, false)[0]; if (top) camera.position.y = Math.max(camera.position.y, top.point.y + d * 0.12);
    for (let i = 0; i < 6; i++) { const way = s.center.clone().sub(camera.position), far = way.length(), hit = new THREE.Raycaster(camera.position, way.normalize(), 0, far * 0.75).intersectObjects(wide, false)[0]; if (!hit) break; camera.position.y += d * 0.2; } } // a hřeben mezi kamerou a středem přeskoč
  camera.lookAt(s.center); camera.far = Math.max(camera.far, d * 4); camera.updateProjectionMatrix(); hook.apply?.(camera.position, s.center);
  scene.traverse((o) => { if (o.material?.name === 'veci' && o.material.uniforms) o.material.uniforms.uThingNear.value = one ? 0.8 : d * 0.72; }); // v lese by pohled z boku skončil v koruně
};

// Co je na obrázku v daném místě? x a y v procentech šířky a výšky, 0,0 = vlevo nahoře.
window.atelierWhat = function (hook, x, y) {
  const { THREE, scene, camera } = hook, ray = new THREE.Raycaster(); scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
  ray.setFromCamera(new THREE.Vector2(x / 50 - 1, 1 - y / 50), camera);
  const seen = new Set(), out = [];
  for (const h of ray.intersectObjects(scene.children, true)) { let top = h.object; if (!top.isMesh || seen.has(h.object)) continue; seen.add(h.object); while (top.parent && top.parent !== scene) top = top.parent;
    const m = [h.object.material].flat()[0]; out.push(`${top.name || '?'} / ${h.object.name || '(díl beze jména)'} barva #${m?.color?.getHexString?.() ?? '?'}, bod [${h.point.toArray().map((v) => v.toFixed(2)).join(', ')}]`); if (out.length === 3) break; }
  return out;
};
