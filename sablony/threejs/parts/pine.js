export const meta = {
  name: 'pine', about: 'Jehličnatý strom z kmene a pater větví. Do lesa použij scatter.',
  params: {
    height: { default: 4, min: 0.5, max: 30, about: 'výška v metrech' },
    width: { default: 0.42, min: 0.15, max: 0.9, about: 'šířka koruny vůči výšce' },
    layers: { default: 4, min: 2, max: 7, about: 'počet pater' },
    leaf: { default: '#2f5a3a', about: 'barva jehličí' }, bark: { default: '#5d4330', about: 'barva kmene' },
  },
};
export function create(THREE, p, rng) {
  const group = new THREE.Group(), n = Math.round(p.layers), h = p.height;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.02, h * 0.035, h * 0.45, 7).translate(0, h * 0.225 - 0.05, 0), new THREE.MeshStandardMaterial({ color: p.bark, roughness: 1 }));
  trunk.name = 'kmen'; group.add(trunk);
  const leaf = new THREE.MeshStandardMaterial({ color: p.leaf, roughness: 0.9, flatShading: true });
  for (let i = 0; i < n; i++) {
    const k = i / n, r = (h * p.width) / 2 * (1 - k * 0.78), ch = (h * 0.95) / n * 1.55, y = h * 0.2 + k * h * 0.72;
    const cone = new THREE.ConeGeometry(r, ch, 9, 1).translate(0, ch / 2, 0), pos = cone.attributes.position;
    for (let j = 0; j < pos.count; j++) if (pos.getY(j) < 0.01) { const a = Math.atan2(pos.getZ(j), pos.getX(j)); pos.setY(j, pos.getY(j) - Math.abs(Math.sin(a * 4.5 + i)) * ch * 0.14); } // konce větví visí
    cone.computeVertexNormals();
    const mesh = new THREE.Mesh(cone, leaf); mesh.position.y = y; mesh.rotation.y = rng() * 6.28; mesh.name = `patro${i + 1}`; group.add(mesh);
  }
  return group;
}
