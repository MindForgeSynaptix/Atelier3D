import { surface } from '../src/surfaces.js';
// Cesta nebo prostranství položené na terén. Jádro ho samo přitiskne k povrchu (drape), stačí "on".
export const meta = {
  name: 'path', about: 'Cesta podle bodů [x, z]; jediný bod = kruhové prostranství. Vždy s "on": terén.', noShadow: false,
  params: {
    points: { default: [[-8, 0], [0, 0.6], [8, 0]], about: 'body cesty [[x, z], …], jeden bod = kruh' },
    width: { default: 2, min: 0.3, max: 60, about: 'šířka cesty, u kruhu průměr' },
    kind: { default: 'soil', about: 'povrch: soil, stone, tiles, brick, grass, wood' },
    color: { default: '#8a6f52', about: 'barva' },
  },
};
export function create(THREE, p, rng) {
  const pts = p.points.map(([x, z]) => new THREE.Vector3(x, 0, z)), pos = [], uv = [], idx = [], W = p.width / 2, o = rng() * 9, ragged = (k) => 1 + (Math.sin(k * 1.7 + o) * 0.6 + Math.sin(k * 4.1 + o * 2) * 0.4) * 0.09; // okraj není podle pravítka
  const strip = (rows, cols, at) => { for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const [x, z] = at(i / rows, j / cols); pos.push(x, 0, z); uv.push(x, z); if (i < rows && j < cols) { const a = i * (cols + 1) + j, b = a + cols + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } } };
  if (pts.length === 1) strip(Math.min(60, Math.ceil(W / 0.3)), 72, (r, a) => { const f = a * Math.PI * 2, k = r * W * (1 + (Math.sin(f * 3 + o) + Math.sin(f * 7 + o * 2) * 0.6) * 0.035 * r); return [pts[0].x + Math.cos(f) * k, pts[0].z + Math.sin(f) * k]; });
  else { const curve = new THREE.CatmullRomCurve3(pts), len = curve.getLength(); strip(Math.min(400, Math.ceil(len / 0.3)), 8, (t, s) => { const c = curve.getPointAt(t), d = curve.getTangentAt(t), k = (s * 2 - 1) * W * ragged(t * len * (s < 0.5 ? 1 : 1.3)); return [c.x - d.z * k, c.z + d.x * k]; }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(8) < 0) { g.index.array.reverse(); g.computeVertexNormals(); }
  const m = surface(THREE, p.kind, { color: p.color, size: [1, 1], polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'povrch'; return { object: mesh, drape: 0.04 };
}
