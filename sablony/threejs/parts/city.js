// Město: mřížka bloků, domy jako instance, okna z jedné nakreslené textury. Jedno vykreslení na všechny domy.
export const meta = {
  name: 'city', about: 'Městské bloky s ulicemi. V noci svítí okna (lights).',
  params: {
    blocks: { default: 6, min: 1, max: 16, about: 'počet bloků na stranu; sudý = uprostřed křižovatka, lichý = uprostřed dům' }, block: { default: 22, min: 8, max: 80, about: 'strana bloku v metrech' }, street: { default: 9, min: 4, max: 30, about: 'šířka ulice' },
    height: { default: 46, min: 6, max: 300, about: 'nejvyšší dům uprostřed' }, lights: { default: 0, min: 0, max: 6, about: 'svítící okna: den 0, noc 2' }, color: { default: '#8d929b', about: 'fasáda' },
  },
};
export function create(THREE, p, rng) {
  const group = new THREE.Group(), step = p.block + p.street, n = Math.round(p.blocks), half = (n * step) / 2, S = 16;
  const draw = (glow) => { const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), x = c.getContext('2d'); let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    x.fillStyle = glow ? '#000' : '#fff'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) { const on = r() < 0.42, warm = r(); x.fillStyle = glow ? (on ? (warm < 0.75 ? '#ffd08a' : '#cfe4ff') : '#000') : '#39424d'; x.fillRect(i * 16 + 4, j * 16 + 4, 8, 9); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const mat = new THREE.MeshStandardMaterial({ map: draw(false), emissiveMap: draw(true), emissive: '#ffffff', emissiveIntensity: p.lights, roughness: 0.7 });
  // okna mají stejnou velikost na každém domě: opakování textury se počítá z rozměrů instance ve shaderu
  mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
    #ifdef USE_INSTANCING
      vec3 sz = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vec2 k = abs(normal.y) > 0.5 ? vec2(0.0) : vec2(abs(normal.x) > 0.5 ? sz.z : sz.x, sz.y);
      vec2 cell = floor(k / 3.2) / ${S}.0, shift = floor(vec2(instanceMatrix[3].x, instanceMatrix[3].z)) / ${S}.0; vMapUv = uv * cell + shift; vEmissiveMapUv = vMapUv;
    #endif`); };
  const list = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const cx = -half + step * (i + 0.5), cz = -half + step * (j + 0.5), near = 1 - Math.min(1, Math.hypot(cx, cz) / (half * 1.15)), lots = rng() < 0.35 ? 1 : 2;
    for (let a = 0; a < lots; a++) for (let b = 0; b < lots; b++) { const w = p.block / lots, h = Math.max(6, p.height * (0.12 + near ** 1.6 * (0.35 + rng() * 0.75))); list.push([cx + (a - (lots - 1) / 2) * w, h, cz + (b - (lots - 1) / 2) * w, w * (0.72 + rng() * 0.2), w * (0.72 + rng() * 0.2)]); }
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat, list.length), m = new THREE.Matrix4(), c = new THREE.Color();
  list.forEach(([x, h, z, w, d], i) => { mesh.setMatrixAt(i, m.makeScale(w, h, d).setPosition(x, 0.15, z)); mesh.setColorAt(i, c.set(p.color).offsetHSL((rng() - 0.5) * 0.06, 0, (rng() - 0.5) * 0.18)); });
  mesh.name = 'domy'; mesh.computeBoundingSphere(); group.add(mesh);
  const flat = (geo, color, y, name) => { const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.95 })); o.position.y = y; o.name = name; group.add(o); return o; };
  flat(new THREE.BoxGeometry(half * 2 + p.street, 0.4, half * 2 + p.street), '#3b3e44', -0.2, 'ulice');
  const walk = new THREE.InstancedMesh(new THREE.BoxGeometry(p.block + 2, 0.15, p.block + 2), new THREE.MeshStandardMaterial({ color: '#8b8a86', roughness: 0.95 }), n * n);
  for (let i = 0; i < n * n; i++) walk.setMatrixAt(i, m.makeTranslation(-half + step * ((i % n) + 0.5), 0.075, -half + step * (Math.floor(i / n) + 0.5)));
  walk.name = 'chodniky'; walk.computeBoundingSphere(); group.add(walk);
  return { object: group, radius: half, heightAt: () => 0 };
}
