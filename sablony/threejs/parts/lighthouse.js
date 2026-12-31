// Ukázka složitějšího dílu: jeden obrys otočený kolem osy (Lathe), k tomu detaily, které prodávají měřítko (dveře, okna, zábradlí).
export const meta = {
  name: 'lighthouse', about: 'Maják s pruhy, ochozem, lampou a otáčejícím se světlem.',
  params: {
    height: { default: 12, min: 3, max: 60, about: 'výška v metrech' },
    stripes: { default: 5, min: 1, max: 12, about: 'počet pruhů' },
    colorA: { default: '#efe9df', about: 'světlý pruh' }, colorB: { default: '#b8392e', about: 'tmavý pruh' },
    glow: { default: 6, min: 0, max: 30, about: 'síla lampy' }, spin: { default: 0.5, min: 0, max: 4, about: 'otáčení paprsku' },
    beam: { default: 0.18, min: 0, max: 1, about: 'viditelnost paprsku, 0 = vypnuto, v noci 0.4' },
  },
};
export function create(THREE, p) {
  const g = new THREE.Group(), h = p.height, body = h * 0.74, r0 = h * 0.13, r1 = h * 0.078, n = Math.round(p.stripes);
  const std = (color, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const add = (geo, mat, y, name) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.name = name; g.add(m); return m; };
  const radius = (y) => r1 + (r0 - r1) * Math.pow(1 - y / body, 1.7); // dole se rozšiřuje jako skutečný maják
  const A = std(p.colorA), B = std(p.colorB), dark = std('#2b2f33', 0.45, 1), stone = std('#8d877c', 0.95);
  add(new THREE.CylinderGeometry(r0 * 1.25, r0 * 1.4, h * 0.06, 40), stone, h * 0.02, 'sokl');
  for (let i = 0; i < n; i++) {
    const y0 = (body * i) / n, pts = [];
    for (let k = 0; k <= 6; k++) { const y = (body / n) * (k / 6); pts.push(new THREE.Vector2(radius(y0 + y), y)); }
    add(new THREE.LatheGeometry(pts, 48), i % 2 ? B : A, h * 0.04 + y0, `pruh${i + 1}`);
  }
  const top = h * 0.04 + body;
  add(new THREE.CylinderGeometry(r1 * 1.75, r1 * 1.15, h * 0.03, 40), stone, top + h * 0.01, 'rimsa');
  add(new THREE.TorusGeometry(r1 * 1.66, h * 0.0035, 8, 48).rotateX(Math.PI / 2), dark, top + h * 0.075, 'madlo');
  const rail = new THREE.InstancedMesh(new THREE.CylinderGeometry(h * 0.0025, h * 0.0025, h * 0.055, 6), dark, 20), m4 = new THREE.Matrix4();
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; rail.setMatrixAt(i, m4.makeTranslation(Math.cos(a) * r1 * 1.66, top + h * 0.05, Math.sin(a) * r1 * 1.66)); }
  rail.name = 'zabradli'; g.add(rail);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#dff1f5', roughness: 0.05, transparent: true, opacity: 0.28 });
  add(new THREE.CylinderGeometry(r1 * 0.95, r1 * 0.95, h * 0.09, 10, 1, true), glass, top + h * 0.07, 'zaskleni').castShadow = false;
  const lamp = add(new THREE.SphereGeometry(r1 * 0.42, 24, 16), new THREE.MeshStandardMaterial({ color: '#fff2c4', emissive: '#ffd98a', emissiveIntensity: p.glow }), top + h * 0.068, 'lampa');
  add(new THREE.CylinderGeometry(r1 * 0.3, r1 * 0.45, h * 0.03, 16), dark, top + h * 0.035, 'podstavec');
  add(new THREE.ConeGeometry(r1 * 1.2, h * 0.075, 40), B, top + h * 0.152, 'strecha');
  add(new THREE.SphereGeometry(r1 * 0.14, 16, 12), dark, top + h * 0.195, 'spicka');
  const door = add(new THREE.BoxGeometry(h * 0.055, h * 0.1, h * 0.03), std('#4a3324', 0.8), h * 0.1, 'dvere'); door.position.z = radius(h * 0.05) - h * 0.006;
  for (let i = 1; i < 4; i++) { const y = body * (0.12 + i * 0.22), w = add(new THREE.BoxGeometry(h * 0.024, h * 0.036, h * 0.02), std('#27323a', 0.2), h * 0.04 + y, `okno${i}`); w.position.z = radius(y) - h * 0.004; }
  const beam = new THREE.Group(); beam.position.y = lamp.position.y; beam.userData.helper = true;
  // Falešný objemový paprsek: otevřený kužel, který směrem od lampy slábne (barva vrcholů → černá při sčítání zmizí).
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffe6ad', vertexColors: true, transparent: true, opacity: p.beam, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  if (p.beam > 0) for (const s of [-1, 1]) {
    const cone = new THREE.CylinderGeometry(h * 0.16, r1 * 0.35, h * 1.6, 32, 12, true).translate(0, h * 0.8, 0), pos = cone.attributes.position, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) col.fill(Math.pow(1 - pos.getY(i) / (h * 1.6), 2), i * 3, i * 3 + 3);
    cone.setAttribute('color', new THREE.BufferAttribute(col, 3)); cone.rotateZ((s * Math.PI) / 2);
    const c = new THREE.Mesh(cone, beamMat); c.name = 'paprsek'; beam.add(c);
  }
  g.add(beam);
  return { object: g, update: (t) => { beam.rotation.y = t * p.spin; } };
}
