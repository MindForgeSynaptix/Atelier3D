// Hejno ptáků nebo ryb: odstup, srovnání směru, soudržnost, návrat do oblasti. Vektory se znovu používají, nic se v cyklu nevytváří.
export const meta = {
  name: 'boids', about: 'Hejno ptáků nebo ryb.', helper: true,
  params: {
    count: { default: 90, min: 3, max: 400, about: 'počet' }, radius: { default: 14, min: 1, max: 200, about: 'poloměr oblasti' }, height: { default: 6, min: 0.2, max: 100, about: 'výška oblasti' },
    speed: { default: 5, min: 0.1, max: 40, about: 'metrů za sekundu' }, size: { default: 0.5, min: 0.02, max: 10, about: 'délka těla' }, color: { default: '#2f3440', about: 'barva' },
  },
};
export function create(THREE, p, rng) {
  const n = Math.round(p.count), see = p.radius * 0.28, away = p.size * 2.2, wing = p.size * 0.9;
  const g = new THREE.BufferGeometry(), L = p.size / 2; // tělo a dvě křídla, předek míří na +Z
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, L, -L * 0.18, 0, -L, L * 0.18, 0, -L, 0, 0, L * 0.4, -wing, L * 0.35, -L * 0.3, 0, 0, -L * 0.4, 0, 0, L * 0.4, 0, 0, -L * 0.4, wing, L * 0.35, -L * 0.3], 3)); g.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: p.color, side: THREE.DoubleSide, roughness: 0.9 }), n); mesh.name = 'hejno'; mesh.frustumCulled = false;
  const pos = [], vel = []; for (let i = 0; i < n; i++) { const a = rng() * 6.28, r = rng() * p.radius * 0.6; pos.push(new THREE.Vector3(Math.cos(a) * r, (rng() - 0.5) * p.height, Math.sin(a) * r)); vel.push(new THREE.Vector3(rng() - 0.5, (rng() - 0.5) * 0.2, rng() - 0.5).setLength(p.speed)); }
  const sep = new THREE.Vector3(), ali = new THREE.Vector3(), coh = new THREE.Vector3(), d = new THREE.Vector3(), o = new THREE.Object3D(), look = new THREE.Vector3();
  const update = (t, dt) => {
    for (let i = 0; i < n; i++) {
      sep.set(0, 0, 0); ali.set(0, 0, 0); coh.set(0, 0, 0); let near = 0;
      for (let j = 0; j < n; j++) { if (i === j) continue; const q = d.subVectors(pos[i], pos[j]).lengthSq(); if (q > see * see) continue; near++; ali.add(vel[j]); coh.add(pos[j]); if (q < away * away) sep.addScaledVector(d, 1 / Math.max(q, 1e-4)); }
      const v = vel[i];
      if (near) v.addScaledVector(ali.divideScalar(near).sub(v), 1.2 * dt).addScaledVector(coh.divideScalar(near).sub(pos[i]), 0.7 * dt).addScaledVector(sep, p.speed * 1.4 * dt);
      const r = Math.hypot(pos[i].x, pos[i].z); if (r > p.radius) { v.x -= (pos[i].x / r) * p.speed * 2 * dt; v.z -= (pos[i].z / r) * p.speed * 2 * dt; }
      if (Math.abs(pos[i].y) > p.height / 2) v.y -= Math.sign(pos[i].y) * p.speed * dt; v.y *= 1 - 0.6 * dt;
      v.setLength(THREE.MathUtils.clamp(v.length(), p.speed * 0.7, p.speed * 1.3)); pos[i].addScaledVector(v, dt);
      o.position.copy(pos[i]); o.lookAt(look.addVectors(pos[i], v)); o.rotateZ(Math.sin(t * 9 + i) * 0.35); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0, 0.016); return { object: mesh, update };
}
