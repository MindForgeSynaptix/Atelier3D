import { surface } from '../src/surfaces.js';
// Ostrov nebo krajina z výškové mapy. Vrací i heightAt(x, z), podle které se na povrch sázejí ostatní díly.
export const meta = {
  name: 'terrain', about: 'Terén: ostrov (edge = 1) nebo souvislá krajina (edge = 0), i s jezerem uprostřed a horami kolem. Barva podle výšky a sklonu.',
  params: {
    radius: { default: 24, min: 4, max: 200, about: 'poloměr v metrech' },
    height: { default: 6, min: 0, max: 60, about: 'nejvyšší kopec v metrech' },
    detail: { default: 0.5, min: 0, max: 1, about: 'drobné nerovnosti' },
    edge: { default: 1, min: 0, max: 1, about: '1 = ostrov, okraj klesá pod hladinu; 0 = krajina až k obzoru' },
    lake: { default: 0, min: 0, max: 90, about: 'poloměr jezera uprostřed v metrech, 0 = žádné; hladinu udělá díl water, jen s edge 0' },
    peaks: { default: 0, min: 0, max: 1, about: '0 = kopce, 1 = skalnaté štíty kolem údolí; k nim height 25 až 60, jen s edge 0' },
    snow: { default: 0, min: 0, max: 1, about: 'sníh na vrcholech: 0 = žádný, 0.5 = horní polovina hor, 1 = až dolů' },
    cliff: { default: 0, min: 0, max: 1, about: 'strmost útesu na straně -x' },
    low: { default: '', about: 'barva dole; výchozí písek u ostrova, tráva u krajiny' },
    mid: { default: '#6f8f4a', about: 'barva uprostřed (tráva)' },
    high: { default: '#8b857b', about: 'barva srázů a vrcholů (skála)' },
    kind: { default: 'grass', about: 'kresba země: grass, sand, snow, litter, moss, mud, cracked, gravel…' },
  },
};
export function create(THREE, p, rng) {
  p = { ...p, low: p.low || (p.edge > 0.5 ? '#d8c492' : '#7f9a55') };
  const open = p.edge === 0, lake = open ? Math.min(p.lake, p.radius * 0.45) : 0, peaks = open ? p.peaks : 0;
  const ox = rng() * 1000, oz = rng() * 1000;
  const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - xi), w = f(z - zi);
    const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; };
  const fbm = (x, z) => { let s = 0, a = 0.5, k = 1; for (let i = 0; i < 5; i++) { s += a * noise(x * k + ox, z * k + oz); a *= 0.5; k *= 2.03; } return s; };
  const smooth = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
  // krajina bez břehu se u okraje srovná, aby na ni navázala rovina k obzoru
  const rim = (x, z) => p.edge ? 0 : smooth(0.8, 1.05, Math.max(Math.abs(x), Math.abs(z)) / p.radius), base = p.height * (0.55 - 0.43 * peaks);
  // hřebeny: ostré hrany tam, kde šum prochází středem; hory rostou od údolí k okraji, ale ne všude stejně, ať z nich není kráter
  const ridge = (x, z) => { let s = 0, a = 0.55, k = 1; for (let i = 0; i < 5; i++) { const n = 1 - Math.abs(2 * noise(x * k + oz, z * k + ox) - 1); s += a * n * n; a *= 0.48; k *= 2.1; } return s; };
  const mountains = (x, z) => { const d = Math.hypot(x, z) / p.radius, far = smooth((lake / p.radius) * 1.1 + 0.04, 0.72, d), gap = 0.3 + 0.9 * smooth(0.25, 0.7, noise((x / p.radius) * 1.7 + ox + 9, (z / p.radius) * 1.7 + oz + 9)); return p.height * (0.05 + 0.1 * fbm(x / p.radius * 3, z / p.radius * 3) + 1.05 * far * gap * ridge(x / p.radius * 2.4, z / p.radius * 2.4)); };
  // jezero: nepravidelný břeh přesně v nule, dno se svažuje, za břehem pozvolný pás a pak teprve krajina
  const shore = (x, z) => Math.hypot(x, z) * (1 + 0.55 * (noise(x / lake * 1.3 + oz, z / lake * 1.3 + ox) - 0.5));
  const heightAt = (x, z) => {
    const r = Math.hypot(x, z) / p.radius, wobble = (noise(x / p.radius * 3 + ox, z / p.radius * 3 + oz) - 0.5) * 0.25;
    const land = p.edge ? 1 - smooth(0.45, 1, r + wobble) : 1;
    let h = p.height * (0.25 + 0.75 * fbm(x / p.radius * 1.6, z / p.radius * 1.6)) * land + p.detail * 0.35 * (fbm(x * 0.6, z * 0.6) - 0.5) * land;
    h += p.cliff * p.height * 0.9 * smooth(0.1, 0.2, -x / p.radius) * (1 - smooth(0.62, 0.7, r + wobble * 0.6));
    if (peaks) h = h * (1 - peaks) + (mountains(x, z) + p.detail * 0.5 * (fbm(x * 0.5, z * 0.5) - 0.5)) * peaks;
    if (lake) { const s = shore(x, z), out = s - lake; h = out < 0 ? -Math.min(7, lake * 0.3) * (1 - (s / lake) ** 2) : Math.min(out * 0.09, 0.8) * (1 - smooth(0, lake * 0.5 + 6, out)) + Math.max(0.1, h) * smooth(0, lake * 0.5 + 6, out); }
    const k = rim(x, z); h = h * (1 - k) + base * k;
    return h - (p.edge ? 1.6 * (1 - land) + 6 * smooth(0.98, 1.1, r) : 0); // dno za břehem rychle klesá, aby neprosvítalo
  };
  const seg = lake || peaks ? 220 : 160, g = new THREE.PlaneGeometry(p.radius * 2.2, p.radius * 2.2, seg, seg).rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
  g.computeVertexNormals();
  if (p.edge > 0.5) { // rohy čtverce pod hladinou by přes vodu prosvítaly, dno proto končí v kruhu
    const all = g.index.array, keep = []; for (let i = 0; i < all.length; i += 3) if ([0, 1, 2].some((k) => Math.hypot(pos.getX(all[i + k]), pos.getZ(all[i + k])) < p.radius * 1.02)) keep.push(all[i], all[i + 1], all[i + 2]);
    g.setIndex(keep);
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), k = (p.radius * 1.03) / Math.hypot(x, z); if (k < 1) pos.setXYZ(i, x * k, heightAt(x * k, z * k), z * k); } // okraj je hladký kruh, ne pila
  }
  const low = new THREE.Color(p.low), mid = new THREE.Color(p.mid), high = new THREE.Color(p.high), deep = new THREE.Color('#9cc7d2'), gravel = new THREE.Color('#9a9080'), bed = new THREE.Color('#4f6a68'), white = new THREE.Color('#eef3f8'), c = new THREE.Color();
  const far = low.clone().lerp(mid, smooth(0.45, 1.1, base)).multiplyScalar(0.9);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), flat = g.attributes.normal.getY(i), jitter = (noise(pos.getX(i) * 0.9, pos.getZ(i) * 0.9) - 0.5) * 0.5;
    c.copy(low).lerp(mid, smooth(0.45, 1.1, y + jitter)).lerp(high, Math.max(smooth(0.86, 0.68, flat), smooth(0.8, 1.05, y / Math.max(1, p.height * 1.4))));
    if (peaks) c.lerp(high, peaks * smooth(0.9, 0.74, flat)); // skála už na mírnějších srázech
    if (lake && shore(pos.getX(i), pos.getZ(i)) < lake * 1.5 + 6) c.lerp(gravel, smooth(0.75, 0.25, y + jitter * 0.4)).lerp(bed, smooth(-0.3, -2, y));
    if (p.snow) { const line = p.height * (1.02 - p.snow); c.lerp(white, smooth(line, line + p.height * 0.12, y + jitter * p.height * 0.14) * smooth(0.36, 0.58, flat)); }
    if (p.edge > 0.5) c.lerp(deep, smooth(-0.4, -1.5, y)); // dno do hloubky mizí
    c.multiplyScalar(0.9 + jitter * 0.35).lerp(far, rim(pos.getX(i), pos.getZ(i))).toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getZ(i)); // jemná kresba v metrech, ať zem není holá
  const mesh = new THREE.Mesh(g, surface(THREE, p.kind, { vertexColors: true }));
  // výška přesně podle vykreslené sítě, aby na ní věci seděly i v nerovnostech
  const side = seg + 1, cell = (p.radius * 2.2) / seg, groundAt = (x, z) => {
    const u = (x + p.radius * 1.1) / cell, w = (z + p.radius * 1.1) / cell, i = Math.floor(u), j = Math.floor(w); if (i < 0 || j < 0 || i >= seg || j >= seg) return heightAt(x, z);
    const a = u - i, b = w - j, y = (m, n) => pos.getY((j + n) * side + i + m); return a + b < 1 ? y(0, 0) + (y(1, 0) - y(0, 0)) * a + (y(0, 1) - y(0, 0)) * b : y(1, 1) + (y(0, 1) - y(1, 1)) * (1 - a) + (y(1, 0) - y(1, 1)) * (1 - b); };
  mesh.name = 'teren';
  // záběr, když kameru nikdo nezadá: nízko nad vodou u břehu, přes hladinu na protější svah a proti rannímu slunci
  const view = lake ? { from: [-lake * 0.7, Math.max(1.8, lake * 0.11), lake * 0.33], look: [lake * 1.15, peaks ? p.height * 0.2 * peaks : 1, -lake * 0.62], fov: 52 } : null;
  return { object: mesh, heightAt: groundAt, radius: p.radius, lake, view, horizon: p.edge ? null : { kind: p.kind, y: base, color: far, half: p.radius * 1.08 } };
}
