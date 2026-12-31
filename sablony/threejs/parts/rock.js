// Vzor dílu. Smlouva: meta (jméno, popis, parametry s rozsahem) a create(THREE, params, rng).
// Počátek je dole uprostřed (y = 0 leží na zemi), rozměry v metrech, náhoda jen přes rng.
export const meta = {
  name: 'rock', about: 'Balvan nebo skalisko s hranami.',
  params: {
    size: { default: 1.2, min: 0.1, max: 20, about: 'šířka v metrech' },
    height: { default: 0.8, min: 0.2, max: 3, about: 'výška vůči šířce' },
    rough: { default: 0.28, min: 0, max: 0.6, about: 'členitost' },
    color: { default: '#7d7a74', about: 'základní barva' },
  },
};
export function create(THREE, p, rng) {
  let g = new THREE.IcosahedronGeometry(0.5, 2);
  const pos = g.attributes.position, seen = new Map(), v = new THREE.Vector3(), o = [rng() * 50, rng() * 50, rng() * 50];
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const key = v.toArray().map((n) => n.toFixed(3)).join(); // stejný bod musí dostat stejný posun, jinak tvar popraská
    if (!seen.has(key)) seen.set(key, 1 + p.rough * (Math.sin(v.x * 7 + o[0]) * Math.sin(v.y * 6 + o[1]) + Math.sin(v.z * 8 + o[2]) * 0.6 + (rng() - 0.5) * 0.5));
    v.multiplyScalar(seen.get(key)); v.y = Math.max(v.y, -0.3);
    pos.setXYZ(i, v.x * p.size, (v.y + 0.3) * p.size * p.height, v.z * p.size);
  }
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.95, flatShading: true }));
  mesh.name = 'balvan';
  return mesh;
}
