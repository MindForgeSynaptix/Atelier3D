import { foliage } from '../src/surfaces.js';
// Listnatý strom: kmen, větve a koruna z jednotlivých listů. Barvu listí řídí i "season" ve scene.json.
export const meta = {
  name: 'tree', about: 'Listnatý strom s korunou z listů. Na pár kusů i do lesa přes scatter.',
  params: {
    height: { default: 6, min: 1, max: 30, about: 'výška v metrech' },
    width: { default: 0.65, min: 0.3, max: 1.2, about: 'šířka koruny vůči výšce' },
    leaves: { default: 1, min: 0, max: 1.5, about: 'hustota listí, 0 = holý strom' },
    leaf: { default: '#5f8a3a', about: 'barva listí' }, leaf2: { default: '#86a548', about: 'druhá barva listí' }, bark: { default: '#5b4635', about: 'barva kůry' },
  },
};
export function create(THREE, p, rng) {
  const g = new THREE.Group(), h = p.height, R = (h * p.width) / 2, wood = new THREE.MeshStandardMaterial({ color: p.bark, roughness: 1 }), tips = [];
  const limb = (from, to, r0, r1, name) => { // větev mezi dvěma body
    const d = to.clone().sub(from), o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, d.length(), 7).translate(0, d.length() / 2, 0), wood);
    o.position.copy(from); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); o.name = name; g.add(o); };
  const fork = new THREE.Vector3((rng() - 0.5) * h * 0.05, h * 0.42, (rng() - 0.5) * h * 0.05), top = new THREE.Vector3((rng() - 0.5) * h * 0.1, h * 0.8, (rng() - 0.5) * h * 0.1);
  limb(new THREE.Vector3(0, -0.1, 0), fork, h * 0.038, h * 0.026, 'kmen'); limb(fork.clone().setY(fork.y - h * 0.02), top, h * 0.026, h * 0.008, 'vrsek'); tips.push(top);
  for (let i = 0, n = 6; i < n; i++) { const a = (i / n) * 6.28 + rng() * 0.6, k = 0.05 + rng() * 0.5, from = fork.clone().lerp(top, k * 0.6), far = R * (0.62 + rng() * 0.2);
    const to = new THREE.Vector3(Math.cos(a) * far, h * (0.55 + k * 0.32), Math.sin(a) * far); limb(from, to, h * 0.014, h * 0.005, `vetev${i + 1}`); tips.push(to); }
  const count = Math.round(3600 * p.leaves); if (!count) return g;
  // listy: dva trojúhelníky, normály ven z koruny, takže se strom stínuje měkce jako celek
  const pos = [], nor = [], col = [], A = new THREE.Color(p.leaf), B = new THREE.Color(p.leaf2), c = new THREE.Color(), mid = new THREE.Vector3(0, h * 0.66, 0), v = new THREE.Vector3(), e = new THREE.Euler(), s = Math.min(0.17, h * 0.022);
  for (let i = 0; i < count; i++) {
    const t = tips[i % tips.length], u = rng() * 2 - 1, a = rng() * 6.283, r = R * 0.5 * Math.cbrt(0.25 + rng() * 0.75), w = Math.sqrt(1 - u * u), at = new THREE.Vector3(Math.cos(a) * w * r, u * r * 0.8, Math.sin(a) * w * r).add(t);
    if (at.y < h * 0.36) at.y = h * 0.36 + rng() * h * 0.05;
    const n = at.clone().sub(mid).normalize(), low = Math.min(1, 0.62 + 0.5 * (at.y - h * 0.36) / (h * 0.6)); c.copy(A).lerp(B, rng()).multiplyScalar(low * (0.85 + rng() * 0.3)); e.set(rng() * 6, rng() * 6, rng() * 6);
    for (const [x, y] of [[-0.6, 0], [0, -1], [0.6, 0], [-0.6, 0], [0.6, 0], [0, 1]]) { v.set(x * s, y * s, 0).applyEuler(e).add(at); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); }
  }
  const leafGeo = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) leafGeo.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
  const crown = new THREE.Mesh(leafGeo, foliage(THREE)); crown.name = 'koruna'; g.add(crown);
  return g;
}
