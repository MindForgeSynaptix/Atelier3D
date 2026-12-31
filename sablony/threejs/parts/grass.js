import { foliage } from '../src/surfaces.js';
// Trs trávy, který rozbije holou plochu. Sázej ho přes scatter po stovkách, je to jedna instance.
export const meta = {
  name: 'grass', about: 'Trs trávy, volitelně s květy. Rozhoď přes scatter 200–800 kusů kolem hlavní věci.', noShadow: true,
  params: {
    height: { default: 0.32, min: 0.05, max: 2, about: 'výška stébel v metrech' },
    spread: { default: 0.35, min: 0.05, max: 2, about: 'poloměr trsu v metrech' },
    blades: { default: 26, min: 5, max: 80, about: 'počet stébel' },
    flowers: { default: 0, min: 0, max: 12, about: 'počet květů v trsu' },
    color: { default: '#6f8f42', about: 'barva stébel' }, flower: { default: '#e9d9f0', about: 'barva květů' },
  },
};
export function create(THREE, p, rng) {
  const pos = [], nor = [], col = [], base = new THREE.Color(p.color), petal = new THREE.Color(p.flower), c = new THREE.Color();
  const tri = (a, b, d, k0, k1, tint) => { for (const [q, k] of [[a, k0], [b, k0], [d, k1]]) { pos.push(...q); nor.push(0, 1, 0); c.copy(tint).multiplyScalar(k); col.push(c.r, c.g, c.b); } };
  for (let i = 0; i < p.blades + p.flowers; i++) {
    const a = rng() * 6.283, r = Math.sqrt(rng()) * p.spread, x = Math.cos(a) * r, z = Math.sin(a) * r, t = rng() * 6.283, w = p.height * 0.06, h = p.height * (0.55 + rng() * 0.6), lean = h * (rng() - 0.3) * 0.5, X = x + Math.cos(a) * lean, Z = z + Math.sin(a) * lean;
    tri([x - Math.cos(t) * w, -0.03, z - Math.sin(t) * w], [x + Math.cos(t) * w, -0.03, z + Math.sin(t) * w], [X, h, Z], 0.55, 1.15 + rng() * 0.2, base);
    if (i >= p.blades) for (let k = 0; k < 5; k++) { const f = p.height * 0.13, b = k * 1.2566, d = b + 0.9; tri([X, h, Z], [X + Math.cos(b) * f, h + f * 0.25, Z + Math.sin(b) * f], [X + Math.cos(d) * f, h + f * 0.25, Z + Math.sin(d) * f], 1, 1, petal); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
  const mesh = new THREE.Mesh(g, foliage(THREE)); mesh.name = 'trs'; return mesh;
}
