// Kostičkový svět: jeden InstancedMesh, neviditelné kostky se vůbec nevytváří. Data (mapa) a zobrazení jsou oddělené.
export const meta = {
  name: 'voxels', about: 'Krajina z kostek jako v Minecraftu.',
  params: {
    size: { default: 48, min: 4, max: 128, about: 'strana v kostkách' }, height: { default: 12, min: 1, max: 40, about: 'největší výška v kostkách' },
    scale: { default: 22, min: 4, max: 100, about: 'šířka kopců v kostkách' }, water: { default: 4, min: 0, max: 30, about: 'výška hladiny, 0 = bez vody' },
    trees: { default: 14, min: 0, max: 200, about: 'počet stromů' },
  },
};
export function create(THREE, p, rng) {
  const N = Math.round(p.size), ox = rng() * 999, oz = rng() * 999, H = Math.round(p.height);
  const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - xi), w = f(z - zi), a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; };
  const top = (x, z) => Math.max(1, Math.round(H * (0.7 * noise(x / p.scale + ox, z / p.scale + oz) + 0.3 * noise(x / p.scale * 2.7 + ox, z / p.scale * 2.7 + oz))));
  const world = new Map(), key = (x, y, z) => `${x},${y},${z}`, W = Math.round(p.water);
  for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) { const h = top(x, z); for (let y = 0; y < h; y++) world.set(key(x, y, z), y < h - 3 ? 'stone' : y < h - 1 ? 'dirt' : h <= W + 1 ? 'sand' : 'grass'); }
  for (let i = 0, tries = 0; i < p.trees && tries < 2000; tries++) {
    const x = 2 + Math.floor(rng() * (N - 4)), z = 2 + Math.floor(rng() * (N - 4)), h = top(x, z); if (h <= W + 1 || world.has(key(x, h, z))) continue; i++;
    const t = 4 + Math.floor(rng() * 2); for (let y = 0; y < t; y++) world.set(key(x, h + y, z), 'wood');
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 2; dy++) { const r = dy === 2 ? 1 : 2, q = key(x + dx, h + t - 1 + dy, z + dz); if (Math.abs(dx) <= r && Math.abs(dz) <= r && !(Math.abs(dx) === 2 && Math.abs(dz) === 2) && !world.has(q)) world.set(q, 'leaf'); }
  }
  const color = { stone: '#86888c', dirt: '#7a5638', grass: '#69a244', sand: '#dccb95', wood: '#6b4a2d', leaf: '#3f7d36' }, sides = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const visible = [...world].filter(([k]) => { const [x, y, z] = k.split(',').map(Number); return sides.some(([a, b, c]) => y + b >= 0 && !world.has(key(x + a, y + b, z + c))); });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.95 }), visible.length), m = new THREE.Matrix4(), c = new THREE.Color();
  visible.forEach(([k, type], i) => { const [x, y, z] = k.split(',').map(Number); mesh.setMatrixAt(i, m.makeTranslation(x - N / 2 + 0.5, y + 0.5, z - N / 2 + 0.5)); mesh.setColorAt(i, c.set(color[type]).multiplyScalar(0.9 + rng() * 0.2)); });
  mesh.name = 'kostky'; mesh.computeBoundingSphere();
  const group = new THREE.Group(); group.add(mesh);
  if (W) { const w = new THREE.Mesh(new THREE.BoxGeometry(N, W - 0.2, N).translate(0, (W - 0.2) / 2, 0), new THREE.MeshStandardMaterial({ color: '#2f78a8', roughness: 0.15, transparent: true, opacity: 0.72 })); w.name = 'voda'; w.userData.helper = true; group.add(w); }
  return { object: group, radius: N / 2, heightAt: (x, z) => { const i = Math.min(N - 1, Math.max(0, Math.floor(x + N / 2))), j = Math.min(N - 1, Math.max(0, Math.floor(z + N / 2))); return Math.max(top(i, j), W); } };
}
