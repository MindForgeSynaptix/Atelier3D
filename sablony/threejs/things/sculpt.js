// Sochař: skládá trojúhelníky věcí z knihovny. Vrchol má 32 bajtů, žádné textury. Model tenhle soubor NEMĚNÍ.
export const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, t) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); };
export const seeded = (seed) => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const hash3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k), h = (p, q, r) => hash3(i + p, j + q, k + r);
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), a), mix(h(0, 1, 0), h(1, 1, 0), a), b), mix(mix(h(0, 0, 1), h(1, 0, 1), a), mix(h(0, 1, 1), h(1, 1, 1), a), b), c);
}

export class Sculpt {
  /** look: { rough 0–1, grain 0–1 (0 = zrno do všech stran, 1 = svislá kůra), bump 0–1 } */
  constructor(THREE, rng) { this.THREE = THREE; this.rng = rng; this.p = []; this.n = []; this.c = []; this.f = []; this.i = []; this.l = []; this.a = []; this.look = { rough: 0.9, grain: 0, bump: 0.5 }; this.C = new Map(); }
  V(x = 0, y = 0, z = 0) { return new this.THREE.Vector3(x, y, z); }
  color(c) { if (typeof c !== 'string') return c; let v = this.C.get(c); if (!v) { const k = new this.THREE.Color(c); this.C.set(c, (v = [k.r, k.g, k.b])); } return v; }
  tint(a, b, t, k = 1) { a = this.color(a); b = this.color(b); return [mix(a[0], b[0], t) * k, mix(a[1], b[1], t) * k, mix(a[2], b[2], t) * k]; }
  get count() { return this.p.length / 3; }
  vert(x, y, z, nx, ny, nz, c, sway = 0) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0], c[1], c[2]); this.f.push(sway, this.look.rough, this.look.grain, this.look.bump); this.a.push(this.look.alpha ?? 1); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }

  /** Trubka podél bodů: větev, kmen, stonek. color(t, úhel) nebo pevná barva, sway(t) = houpání ve větru v metrech. */
  tube(points, radii, sides, color, { sway = 0, cap = true, wobble = 0 } = {}) {
    const { V } = this, t = this.V(), u = this.V(), w = this.V(), prev = this.V(0, 0, 1), base = this.count, n = points.length, paint = typeof color === 'function' ? color : () => this.color(color), sw = typeof sway === 'function' ? sway : () => sway;
    for (let k = 0; k < n; k++) {
      t.subVectors(points[Math.min(n - 1, k + 1)], points[Math.max(0, k - 1)]).normalize(); u.crossVectors(t, prev); if (u.lengthSq() < 1e-4) u.crossVectors(t, w.set(1, 0, 0.01)); u.normalize(); w.crossVectors(u, t).normalize(); prev.copy(w);
      const r = radii[k], q = points[k], s = sw(k / (n - 1));
      for (let j = 0; j < sides; j++) { const a = (j / sides) * TAU, x = Math.cos(a), y = Math.sin(a), rr = r * (1 + (wobble ? (noise3(x * 2 + q.x, q.y * 1.5 + y * 2, q.z + 7) - 0.5) * wobble : 0)), nx = u.x * x + w.x * y, ny = u.y * x + w.y * y, nz = u.z * x + w.z * y; this.vert(q.x + nx * rr, q.y + ny * rr, q.z + nz * rr, nx, ny, nz, paint(k / (n - 1), a), s); }
      if (k) for (let j = 0; j < sides; j++) { const a = base + (k - 1) * sides + j, b = base + (k - 1) * sides + ((j + 1) % sides); this.i.push(a, b, a + sides, b, b + sides, a + sides); }
    }
    if (cap && radii[n - 1] > 0.004) { const q = points[n - 1], top = this.vert(q.x, q.y, q.z, t.x, t.y, t.z, paint(1, 0), sw(1)), ring = this.count - 1 - sides, from = this.count; for (let j = 0; j < sides; j++) { const k = ring + j; this.vert(this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2], t.x, t.y, t.z, paint(1, 0), sw(1)); } for (let j = 0; j < sides; j++) this.i.push(top, from + j, from + ((j + 1) % sides)); }
    return this;
  }
  /** Zakřivená větev z bodu ve směru: bend stáčí konec dolů (+) nebo nahoru (−). Vrací body. */
  curve(from, dir, length, steps, bend = 0, crooked = 0) {
    const d = dir.clone().normalize(), out = [from.clone()], q = from.clone(), s = length / steps;
    for (let k = 0; k < steps; k++) { d.y -= bend / steps; d.x += (this.rng() - 0.5) * crooked; d.y += (this.rng() - 0.5) * crooked; d.z += (this.rng() - 0.5) * crooked; d.normalize(); q.addScaledVector(d, s); out.push(q.clone()); }
    return out;
  }
  /** List: kosočtverec přehnutý podél žilky. twig = shader z něj vyřízne větvičku s pěti lístky, trojúhelníků nepřibude. dir = kam roste, up = kam se dívá, normal = kterým směrem ho svítí slunce. */
  leaf(at, dir, side, length, width, color, normal, sway = 0, { mid = 0.45, fold = 0, tip = null, twig = false } = {}) {
    if (twig) { const k = this.count * 4, q = this.rng(); while (this.l.length < k) this.l.push(0); this.l.push(0.5, 0, 1, q, 0, mid, 1, q, 1, mid, 1, q, 0.5, 1, 1, q); }
    const a = this.vert(at.x, at.y, at.z, normal.x, normal.y, normal.z, color, sway), m = mid * length, w = width / 2, dn = fold * width;
    const l = this.vert(at.x + dir.x * m - side.x * w, at.y + dir.y * m - side.y * w + dn, at.z + dir.z * m - side.z * w, normal.x, normal.y, normal.z, color, sway), r = this.vert(at.x + dir.x * m + side.x * w, at.y + dir.y * m + side.y * w + dn, at.z + dir.z * m + side.z * w, normal.x, normal.y, normal.z, color, sway);
    const e = this.vert(at.x + dir.x * length, at.y + dir.y * length, at.z + dir.z * length, normal.x, normal.y, normal.z, tip ?? color, sway); this.i.push(a, r, l, l, r, e); return this;
  }
  /** Stéblo nebo dlouhý list: pásek ohnutý obloukem. */
  blade(at, angle, height, width, lean, segs, low, high, { sway = 0, up = 0.55, point = true, belly = 0 } = {}) {
    const cx = Math.cos(angle), cz = Math.sin(angle), base = this.count, sx = -cz, sz = cx; let nx = cx * (1 - up), ny = up, nz = cz * (1 - up); const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    for (let k = 0; k <= segs; k++) { const t = k / segs, out = lean * t * t, y = height * (t - 0.32 * clamp(lean / Math.max(height, 0.01)) * t * t), w = (width / 2) * (belly ? Math.sin(Math.PI * clamp(0.12 + t * 0.88)) * belly + (1 - belly) * (1 - t) : point ? 1 - t * t : 1 - t * 0.4), c = this.tint(low, high, t), s = sway * t * t;
      if (k === segs && point) { this.vert(at.x + cx * out, at.y + y, at.z + cz * out, nx, ny, nz, c, s); this.i.push(this.count - 3, this.count - 2, this.count - 1); }
      else { this.vert(at.x + cx * out - sx * w, at.y + y, at.z + cz * out - sz * w, nx, ny, nz, c, s); this.vert(at.x + cx * out + sx * w, at.y + y, at.z + cz * out + sz * w, nx, ny, nz, c, s); if (k) { const b = this.count - 4; this.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } }
    return base;
  }
  /** Oblé těleso: plod, klobouk, bochník. shape(směr) vrací poloměr, squash = [x, y, z]. */
  blob(at, radius, detail, color, { squash = [1, 1, 1], shape = null, sway = 0, cut = -9 } = {}) {
    const g = ball(this.THREE, detail), base = this.count, q = this.V(), paint = typeof color === 'function' ? color : () => this.color(color), pts = [];
    for (const d of g.points) { const r = radius * (shape ? shape(d) : 1); pts.push(this.V(d.x * r * squash[0], Math.max(cut, d.y * r * squash[1]), d.z * r * squash[2])); }
    const nor = pts.map(() => this.V()), ab = this.V(), ac = this.V();
    for (let k = 0; k < g.index.length; k += 3) { const [a, b, c] = [g.index[k], g.index[k + 1], g.index[k + 2]]; ab.subVectors(pts[b], pts[a]); ac.subVectors(pts[c], pts[a]); q.crossVectors(ab, ac); nor[a].add(q); nor[b].add(q); nor[c].add(q); this.i.push(base + a, base + b, base + c); }
    pts.forEach((v, k) => { const m = nor[k].normalize(); this.vert(at.x + v.x, at.y + v.y, at.z + v.z, m.x, m.y, m.z, paint(v, m, g.points[k]), sway); }); return this;
  }
  /** Soustružený tvar z obrysu [[poloměr, výška], …]: klobouk houby, číška, šiška. */
  lathe(at, profile, sides, color, { sway = 0, tilt = null } = {}) {
    const base = this.count, n = profile.length, paint = typeof color === 'function' ? color : () => this.color(color), v = this.V(), m = this.V(); let area = 0; for (let k = 1; k < n; k++) area += (profile[k][0] + profile[k - 1][0]) * (profile[k][1] - profile[k - 1][1]); const o = area < 0 ? -1 : 1; // obrys shora dolů má normály obráceně
    for (let k = 0; k < n; k++) { const a = profile[Math.max(0, k - 1)], b = profile[Math.min(n - 1, k + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
      for (let j = 0; j <= sides; j++) { const w = (j / sides) * TAU, x = Math.cos(w), z = Math.sin(w); v.set(x * profile[k][0], profile[k][1], z * profile[k][0]); m.set((x * dy * o) / l, (-dr * o) / l, (z * dy * o) / l); if (tilt) { v.applyQuaternion(tilt); m.applyQuaternion(tilt); } this.vert(at.x + v.x, at.y + v.y, at.z + v.z, m.x, m.y, m.z, paint(k / (n - 1), w), sway); }
      if (k) for (let j = 0; j < sides; j++) { const a = base + (k - 1) * (sides + 1) + j; this.i.push(a, a + sides + 1, a + 1, a + 1, a + sides + 1, a + sides + 2); } }
    return this;
  }
  /** Srovná spodek na zem a posune: volá se u věcí, které leží. */
  settle(sink = 0) { let low = Infinity; for (let k = 1; k < this.p.length; k += 3) low = Math.min(low, this.p[k]); for (let k = 1; k < this.p.length; k += 3) this.p[k] -= low + sink; return this; }
  /** cover = [r, g, b, kolik]: sníh, mech, prach nebo rez na plochách, které se dívají nahoru. */
  build(cover = [1, 1, 1, 0]) {
    const T = this.THREE, g = new T.BufferGeometry(), n = this.count, N = new Int8Array(n * 4), C = new Uint8Array(n * 4), F = new Uint8Array(n * 4), K = new Uint8Array(n * 4), L = new Uint8Array(n * 4);
    for (let k = 0; k < n; k++) for (let j = 0; j < 4; j++) { if (j < 3) { N[k * 4 + j] = Math.round(clamp(this.n[k * 3 + j], -1, 1) * 127); C[k * 4 + j] = Math.round(clamp(this.c[k * 3 + j]) * 255); } else C[k * 4 + 3] = Math.round((this.a[k] ?? 1) * 255); // průhlednost se nekreslí, nese kov (pod 0,45) a záři (0,45–0,95)
      F[k * 4 + j] = Math.round(clamp(this.f[k * 4 + j]) * 255); K[k * 4 + j] = Math.round(clamp(cover[j]) * 255); L[k * 4 + j] = Math.round((this.l[k * 4 + j] ?? 0) * 255); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('color', new T.BufferAttribute(C, 4, true)); g.setAttribute('aLook', new T.BufferAttribute(F, 4, true)); g.setAttribute('aCover', new T.BufferAttribute(K, 4, true)); g.setAttribute('aLeaf', new T.BufferAttribute(L, 4, true));
    g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
}
const balls = new Map();
/** Koule ze stejně velkých trojúhelníků se sdílenými body, v paměti jen jednou. */
function ball(THREE, detail) {
  if (balls.has(detail)) return balls.get(detail);
  const g = new THREE.IcosahedronGeometry(1, detail), a = g.attributes.position, seen = new Map(), points = [], index = [];
  for (let k = 0; k < a.count; k++) { const v = new THREE.Vector3().fromBufferAttribute(a, k).normalize(), key = `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`.replaceAll('-0.0000', '0.0000'); if (!seen.has(key)) { seen.set(key, points.length); points.push(v); } index.push(seen.get(key)); }
  const out = { points, index }; balls.set(detail, out); return out;
}
