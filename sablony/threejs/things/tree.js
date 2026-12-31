// Stromy a keře. Kostra (kmen, větve, větvičky) je pro všechny úrovně stejná, ubývá jen listů a stran trubek.
import { TAU, clamp, mix, noise3, smooth } from './sculpt.js';
const GOLD = 2.39996;
// jak široká je koruna v poměrné výšce koruny t (0 dole, 1 nahoře)
const CROWN = {
  round: (t) => Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)) * 0.98 + 0.02, oval: (t) => Math.sin(Math.PI * clamp(0.1 + t * 0.88)) ** 0.75, spread: (t) => Math.sqrt(Math.max(0, 1 - (t * 1.55 - 0.5) ** 2)),
  column: (t) => Math.min(1, t * 6 + 0.35) * Math.sqrt(1 - t * 0.96), cone: (t) => Math.max(0.05, 1 - t) ** 0.72, umbrella: (t) => (t < 0.45 ? 0.15 : Math.sqrt(Math.max(0, 1 - ((t - 0.62) / 0.5) ** 2))), weep: (t) => Math.sqrt(Math.max(0, 1 - (t * 1.7 - 0.8) ** 2)),
};
/** d: řádek z tabulky druhů, o: { height, season, state }, lod 0–2 */
export function tree(s, d, o, lod) {
  const { rng } = s, h = o.height, shape = d.shape ?? 'round', W = (h * (d.width ?? 0.75)) / 2, V = (x, y, z) => s.V(x, y, z), bark = s.color(d.bark ?? '#6b5a48'), bark2 = s.color(d.bark2 ?? '#3f342a'), r0 = h * (d.trunk ?? 0.026), sides = [9, 6, 4][lod], T = o.tone;
  const paint = (t, a) => T.wood(d.birch && noise3(Math.cos(a) * 1.4, t * h * 5, Math.sin(a) * 1.4) > 0.68 ? bark2 : s.tint(bark, bark2, smooth(0.35, 0.8, noise3(a, t * h * 1.6, d.seed ?? 3)) * 0.45 + (t < 0.06 ? 0.2 : 0)));
  s.look = { rough: 0.92, grain: 1, bump: d.birch ? 0.35 : 0.8 };
  if (d.kind === 'palm') return palm(s, d, o, lod, paint); if (d.kind === 'cactus') return cactus(s, d, o, lod); if (d.kind === 'bamboo') return bamboo(s, d, o, lod);

  // ---------- kmen ----------
  const cut = o.state === 'broken' ? 0.42 + rng() * 0.12 : 1, from = d.clear ?? 0.28, flat = shape === 'umbrella', top = V((rng() - 0.5) * h * 0.06, h * (d.leader ? 0.97 : flat ? 0.8 : 0.86) * cut, (rng() - 0.5) * h * 0.06), crooked = d.crooked ?? 0.25, axis = [], radii = [], n = lod === 2 ? 4 : 9, w1 = rng() * 6, w2 = rng() * 6;
  const spine = (t) => V(top.x * t + Math.sin(t * 5 + w1) * crooked * r0 * 2.2 * t, mix(-0.15, top.y, t), top.z * t + Math.cos(t * 4 + w2) * crooked * r0 * 2.2 * t);
  const thick = (t) => r0 * (1 + 1.1 * Math.exp(-t * 26)) * mix(1, d.leader ? 0.12 : 0.2, (t * cut) ** 0.9);
  for (let k = 0; k <= n; k++) { const t = (k / n) ** 1.35; axis.push(spine(t)); radii.push(thick(t)); } if (cut === 1) radii[n] = 0.004;
  s.tube(axis, radii, sides, paint, { wobble: lod ? 0 : 0.5 });
  if (cut < 1 && lod < 2) for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU, q = top.clone().add(V(Math.cos(a) * radii[n] * 0.7, -0.05, Math.sin(a) * radii[n] * 0.7)); s.tube([q, q.clone().add(V(Math.cos(a) * 0.04, r0 * (0.8 + rng() * 2.4), Math.sin(a) * 0.04))], [radii[n] * 0.35, 0.004], 4, s.color('#c9a878')); } // vylámané třísky
  if (lod === 0 && !d.leader) for (let k = 0, m = 5 + Math.floor(rng() * 3); k < m; k++) { const a = (k / m) * TAU + rng() * 0.5, dir = V(Math.cos(a), -0.12, Math.sin(a)), pts = s.curve(V(Math.cos(a) * r0 * 1.1, r0 * 1.5, Math.sin(a) * r0 * 1.1), dir, r0 * (3 + rng() * 3), 3, 0.5, 0.2); s.tube(pts, [r0 * 0.42, r0 * 0.32, r0 * 0.2, r0 * 0.06], 5, paint); } // kořenové náběhy

  // ---------- větve ----------
  const twigs = [], limbs = d.limbs ?? 14, crownLow = h * from, crownH = h * (1 - from), envelope = CROWN[shape], lift = d.up ?? 0.55, droop = d.droop ?? 0.25, mid = V(top.x * 0.7, crownLow + crownH * 0.48, top.z * 0.7);
  for (let k = 0; k < limbs; k++) {
    const u = (k + 0.5 + (rng() - 0.5) * 0.7) / limbs, a = k * GOLD + rng() * 0.5, y0 = clamp(from * 0.92 + (1 - from) * u * (d.leader ? 0.97 : shape === 'column' ? 0.92 : 0.72), 0.03, 0.97); if (y0 > cut - 0.04) continue;
    const start = spine(Math.min(1, y0 / cut)), reach = Math.max(0.12, envelope(clamp(d.leader ? u : u * 0.9 + 0.12))) * W * (0.85 + rng() * 0.3), up = d.leader ? mix(-droop, lift, u) : lift * mix(0.55, 1.5, u), far = W * Math.sqrt((k + 0.6) / limbs), dir = flat ? V(Math.cos(a) * far, h * (0.93 - 0.1 * (far / W) ** 2) - start.y, Math.sin(a) * far) : V(Math.cos(a), up, Math.sin(a)), len = flat ? dir.length() : reach * Math.hypot(1, up) * 0.96, steps = lod === 2 ? 2 : 4, pts = s.curve(start, dir, len, steps, flat ? 0.12 : droop, lod === 2 ? 0 : crooked), rr = Math.min(thick(y0) * 0.72, len * (d.limb ?? 0.05) + 0.012);
    if (lod === 0 || (d.needles ? lod === 1 && k % 2 === 0 : lod === 1 || k % 2 === 0)) s.tube(pts, pts.map((_, i) => rr * mix(1, 0.16, i / steps)), [d.needles ? 4 : 6, d.needles ? 3 : 4, 3][lod], paint, { sway: (t) => t * t * len * 0.012, cap: false });
    const subs = d.leader ? 0 : lod === 2 ? 1 : 4;
    for (let j = 0; j < subs; j++) { const f = 0.35 + (j / subs) * 0.6, i = Math.min(steps - 1, Math.floor(f * steps)), q = pts[i].clone().lerp(pts[i + 1], f * steps - i), b = a + (j % 2 ? 1 : -1) * (0.5 + rng() * 0.6), l = len * (0.5 - f * 0.22), tw = s.curve(q, V(Math.cos(b), up * 0.8 + rng() * 0.4, Math.sin(b)), l, 2, droop * 1.4, lod ? 0 : crooked); if (lod < 2) s.tube(tw, [rr * 0.4, rr * 0.24, 0.004], lod ? 3 : 4, paint, { sway: (t) => (0.3 + t * 0.7) * len * 0.016, cap: false }); twigs.push([tw[0], tw[2], len]); }
    twigs.push([pts[Math.floor(steps * 0.4)], pts[steps], len]);
    if (d.leader) twigs.at(-1).push(pts, a);
  }
  if (!d.leader && cut === 1) twigs.push([spine(0.7), spine(1), W], [spine(0.9), spine(1).add(V(0, h * 0.06, 0)), W]);
  const leaf = T.leaf(d); if (leaf && cut === 1) (d.needles ? needles : leaves)(s, d, o, lod, { twigs, W, h, mid, crownLow, crownH, leaf, top });
  if (d.fruit && leaf && lod < 2 && T.fruit) { s.look = { rough: 0.45, grain: 0, bump: 0 }; for (let k = 0; k < (lod ? 14 : 34); k++) { const t = twigs[Math.floor(rng() * twigs.length)], q = t[0].clone().lerp(t[1], 0.5 + rng() * 0.5).add(V((rng() - 0.5) * 0.4, -0.12, (rng() - 0.5) * 0.4)); s.blob(q, d.fruitSize ?? 0.05, lod ? 0 : 1, d.fruit); } }
  return s;
}
/** Listí: trsy kolem větviček. Méně větších listů na dálku drží stejnou plochu koruny. */
function leaves(s, d, o, lod, k) {
  const { rng } = s, full = d.leaves ?? 1, count = Math.round([4600, 1650, 340][lod] * full * k.leaf.many), size = (d.leafSize ?? clamp(k.h * 0.027, 0.07, 0.36)) * [1, 1.55, 3.1][lod], long = d.leafLong ?? 1.5, clump = Math.max(k.W * (d.clump ?? 0.3), size), A = s.color(k.leaf.a), B = s.color(k.leaf.b), at = s.V(), n = s.V(), dir = s.V(), side = s.V(), hang = d.hang ?? 0, squash = d.shape === 'umbrella' ? 0.3 : 0.72, strand = s.V();
  s.look = { rough: 0.72, grain: 0, bump: 0 };
  for (let i = 0; i < count; i++) {
    const t = k.twigs[(hang > 0.5 ? Math.floor(i / (lod ? 6 : 16)) : i) % k.twigs.length], f = 0.25 + rng() * 0.75, u = rng() * 2 - 1, a = rng() * TAU, r = clump * Math.cbrt(rng()) * (0.75 + 0.5 * f), w = Math.sqrt(1 - u * u);
    at.copy(t[0]).lerp(t[1], f); at.x += Math.cos(a) * w * r; at.y += u * r * squash; at.z += Math.sin(a) * w * r; if (hang > 0.5) { /* provazce proutí */ const j = i % (lod ? 6 : 16); if (!j) strand.copy(at); at.set(strand.x + (rng() - 0.5) * size * 0.8, strand.y - (j / (lod ? 6 : 16)) * hang * k.crownH * 0.85, strand.z + (rng() - 0.5) * size * 0.8); } else at.y -= hang * rng() * k.crownH * 0.4; if (at.y < k.crownLow * (hang ? 0.35 : 0.8)) at.y = k.crownLow * (hang ? 0.35 : 0.8) + rng() * k.h * 0.06;
    n.subVectors(at, k.mid); const depth = clamp(Math.hypot(n.x / k.W, (n.y / k.crownH) * 1.9, n.z / k.W)); n.normalize(); n.x += Math.cos(a) * w * 0.45; n.y += u * 0.45 + 0.25; n.z += Math.sin(a) * w * 0.45; n.normalize();
    dir.set(Math.cos(a) * (1 - hang) + (rng() - 0.5) * 0.7, (rng() - 0.62) * 1.1 - hang * 2.2, Math.sin(a) * (1 - hang) + (rng() - 0.5) * 0.7).normalize(); side.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).cross(dir).normalize();
    const low = clamp((at.y - k.crownLow) / k.crownH), c = s.tint(A, B, rng() * 0.8 + (low - 0.5) * 0.3, mix(0.5, 1.08, depth * 0.62 + low * 0.38) * (0.86 + rng() * 0.28)), sz = size * (0.75 + rng() * 0.5);
    s.leaf(at, dir, side, sz * long, sz, c, n, t[2] * 0.014 + 0.012, { fold: 0.12, mid: 0.42, twig: true });
  }
}
/** Jehličí: svěšená patra, na dvou stranách každé větve úzké snítky. */
function needles(s, d, o, lod, k) {
  if (lod === 2) k.twigs = k.twigs.filter((_, i) => i % 2 === 0); const { rng } = s, A = s.color(k.leaf.a), B = s.color(k.leaf.b), per = Math.round([64, 13, 7][lod] * (d.leaves ?? 1) * k.leaf.many), n = s.V(), dir = s.V(), side = s.V(), at = s.V(), broad = [1, 3.4, 6][lod], flat = d.shape === 'column' ? 0.4 : 1;
  s.look = { rough: 0.85, grain: 0, bump: 0 };
  for (const [, , len, pts, a] of k.twigs) { const steps = pts.length - 1;
    for (let i = 0; i < per; i++) { const f = 0.06 + 0.94 * ((i + rng()) / per), j = Math.min(steps - 1, Math.floor(f * steps)), sd = i % 2 ? 1 : -1; at.copy(pts[j]).lerp(pts[j + 1], f * steps - j);
      const l = Math.max(k.h * 0.02, len * (0.52 - 0.36 * f)) * (0.8 + rng() * 0.4) * (lod ? 1.12 : 1), b = a + sd * mix(1.15, 0.35, f) * flat; dir.set(Math.cos(b), -0.3 - rng() * 0.3 + (d.tuft ?? 0), Math.sin(b)).normalize(); side.set(-dir.z, (rng() - 0.5) * 0.9, dir.x).normalize(); n.set(Math.cos(a) * 0.8, 0.75, Math.sin(a) * 0.8).normalize();
      s.leaf(at, dir, side, l, l * 0.2 * broad ** 0.8, s.tint(A, B, rng() * 0.7 + f * 0.3, mix(0.46, 1.05, f) * (0.85 + rng() * 0.3)), n, 0.01 + len * 0.008, { mid: 0.35, fold: -0.1 }); } }
  for (let i = 0; i < 6; i++) { const b = (i / 6) * TAU; at.set(k.top.x, k.h * 0.93, k.top.z); dir.set(Math.cos(b) * 0.32, 1, Math.sin(b) * 0.32).normalize(); side.set(-Math.sin(b), 0, Math.cos(b)); n.set(Math.cos(b), 0.5, Math.sin(b)).normalize(); s.leaf(at, dir, side, k.h * 0.07, k.h * 0.008 * broad ** 0.3, A, n, 0.02); }
}
function palm(s, d, o, lod, paint) {
  const { rng } = s, h = o.height, V = (x, y, z) => s.V(x, y, z), a0 = rng() * TAU, lean = h * (d.lean ?? 0.16) * rng(), pts = [], r = h * (d.trunk ?? 0.022), n = lod ? 5 : 12; for (let k = 0; k <= n; k++) { const t = k / n; pts.push(V(Math.cos(a0) * lean * t * t, mix(-0.1, h * 0.86, t), Math.sin(a0) * lean * t * t)); }
  s.tube(pts, pts.map((_, k) => r * (1 + 0.7 * Math.exp(-k * 1.4) + (lod ? 0 : (k % 2) * 0.12))), [9, 6, 4][lod], paint); const head = pts[n], leaf = o.tone.leaf(d); if (!leaf) return s;
  const fronds = Math.round((d.fronds ?? 18) * [1, 0.8, 0.55][lod]), L = h * (d.frond ?? 0.42), pairs = [16, 7, 3][lod], side = V(), n2 = V(), dir = V(); s.look = { rough: 0.6, grain: 0, bump: 0 };
  for (let k = 0; k < fronds; k++) { const a = k * GOLD, u = k / fronds, up = mix(1.25, -0.55, u), q = s.curve(head, V(Math.cos(a), up, Math.sin(a)), L * (0.85 + rng() * 0.25), 6, 1.5 - u * 0.3), sway = L * 0.03, old = u > 0.88; s.tube(q, q.map((_, i) => r * 0.17 * (1 - i / 7)), 3, s.tint(leaf.b, '#7a6a3a', 0.4), { sway: (t) => t * t * sway, cap: false });
    for (let i = 1; i <= pairs; i++) for (const sd of [-1, 1]) { const f = i / (pairs + 0.6), j = Math.min(5, Math.floor(f * 6)), at = q[j].clone().lerp(q[j + 1], f * 6 - j), l = L * 0.3 * Math.sin(Math.PI * (0.16 + f * 0.8)) + 0.05; dir.set(Math.cos(a) * 0.55 - Math.sin(a) * sd, -0.42, Math.sin(a) * 0.55 + Math.cos(a) * sd).normalize(); side.set(-dir.z, 0.35, dir.x).normalize(); n2.set(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3).normalize(); s.leaf(at, dir, side, l, l * [0.13, 0.3, 0.62][lod], old ? s.color('#9a8350') : s.tint(leaf.a, leaf.b, rng(), 0.8 + rng() * 0.3), n2, f * f * sway + 0.01, { mid: 0.3 }); } }
  if (d.fruit && lod < 2) for (let k = 0; k < 6; k++) { const a = k * 1.05; s.blob(head.clone().add(V(Math.cos(a) * r * 1.9, -r * 1.6, Math.sin(a) * r * 1.9)), d.fruitSize ?? 0.13, 1, d.fruit); }
  return s;
}
function cactus(s, d, o, lod) {
  const { rng } = s, h = o.height, V = (x, y, z) => s.V(x, y, z), leaf = o.tone.leaf(d) ?? { a: '#8a7a52', b: '#6d5f40' }, sides = [22, 10, 6][lod], A = s.color(leaf.a), B = s.color(leaf.b), rib = (t, a) => s.tint(B, A, 0.5 + 0.5 * Math.cos(a * 11), 0.9); s.look = { rough: 0.8, grain: 1, bump: 0.25 };
  const arm = (pts, r) => { const m = pts.length - 1, base = s.count; s.tube(pts, pts.map((_, k) => r * (k === m ? 0.12 : k === m - 1 ? 0.72 : 1)), sides, rib); if (!lod) for (let k = base; k < s.count; k++) { /* žebra */ const j = (k - base) % sides, c = pts[Math.min(m, Math.floor((k - base) / sides))], f = j % 2 ? 0.86 : 1; for (const [i, q] of [[0, c.x], [1, c.y], [2, c.z]]) s.p[k * 3 + i] = q + (s.p[k * 3 + i] - q) * f; } };
  if (d.round) { s.blob(V(0, h * 0.44, 0), h * 0.55, [6, 3, 1][lod], (v, m, q) => rib(0, Math.atan2(q.z, q.x)), { squash: [1, 0.9, 1], shape: (q) => 1 - 0.07 * (0.5 - 0.5 * Math.cos(Math.atan2(q.z, q.x) * 11)) }); if (lod < 2) for (let k = 0; k < 5; k++) { const a = k * 1.26; s.blob(V(Math.cos(a) * h * 0.12, h * 0.93, Math.sin(a) * h * 0.12), h * 0.07, 1, d.flower ?? '#e06a9a'); } return s; }
  const r = h * 0.062, up = (x, y0, y1, z, n = 5) => Array.from({ length: n + 1 }, (_, k) => V(x, mix(y0, y1, k === n - 1 ? 0.97 : k / n), z)); arm(up(0, -0.1, h, 0, 6), r);
  for (let k = 0, n = 2 + Math.floor(rng() * 2); k < n; k++) { const a = (k / n) * TAU + rng(), y = h * (0.32 + rng() * 0.22), R = r * 3.4, x = Math.cos(a), z = Math.sin(a), y1 = y + h * (0.22 + rng() * 0.18); arm([V(x * r * 0.5, y, z * r * 0.5), V(x * R * 0.7, y + r * 0.2, z * R * 0.7), V(x * R, y + r * 1.4, z * R), V(x * R, y1 - r, z * R), V(x * R, y1 - r * 0.3, z * R), V(x * R, y1, z * R)], r * 0.72); }
  return s;
}
function bamboo(s, d, o, lod) {
  const { rng } = s, h = o.height, leaf = o.tone.leaf(d), n = Math.round((d.culms ?? 9) * [1, 0.8, 0.6][lod]), up = s.V(0, 1, 0);
  for (let k = 0; k < n; k++) { const a = k * GOLD, R = h * 0.07 * Math.sqrt(k), x = Math.cos(a) * R, z = Math.sin(a) * R, H = h * (0.75 + rng() * 0.25), lx = Math.cos(a) * H * 0.09, lz = Math.sin(a) * H * 0.09, m = [10, 5, 3][lod], pts = Array.from({ length: m + 1 }, (_, i) => { const t = i / m; return s.V(x + lx * t * t, H * t - 0.05, z + lz * t * t); }); s.look = { rough: 0.45, grain: 0, bump: 0 };
    s.tube(pts, pts.map((_, i) => h * 0.0085 * (1 - (i / m) * 0.7) * (lod ? 1 : i % 2 ? 1.16 : 1)), [7, 4, 3][lod], (t) => o.tone.wood(s.tint(d.bark, d.bark2, (Math.round(t * m) % 2) * 0.35)), { sway: (t) => t * t * H * 0.02 }); if (!leaf) continue;
    for (let i = 0, c = Math.round([70, 22, 7][lod] * leaf.many); i < c; i++) { const t = 0.4 + rng() * 0.6, b = rng() * TAU, q = s.V(x + lx * t * t + Math.cos(b) * h * 0.05 * rng(), H * t, z + lz * t * t + Math.sin(b) * h * 0.05 * rng()), dir = s.V(Math.cos(b), -0.55, Math.sin(b)).normalize(), l = h * 0.055 * [1, 1.5, 2.6][lod]; s.leaf(q, dir, s.V(-dir.z, 0.2, dir.x).normalize(), l, l * [0.16, 0.26, 0.4][lod], s.tint(leaf.a, leaf.b, rng(), 0.75 + rng() * 0.35), up, t * t * H * 0.02 + 0.01, { mid: 0.3 }); } }
  return s;
}

/** Keř: stonky přímo ze země a kupa listí s dírami. */
export function bush(s, d, o, lod) {
  const { rng } = s, h = o.height, W = (h * (d.width ?? 1.2)) / 2, V = (x, y, z) => s.V(x, y, z), T = o.tone, bark = s.color(d.bark ?? '#5d4a38'), stems = d.stems ?? 9, twigs = [], leaf = T.leaf(d), shape = d.shape ?? 'round'; s.look = { rough: 0.9, grain: 1, bump: 0.5 };
  if (shape === 'hedge') { const L = o.length ?? h * 1.6; for (let k = 0; k < 14; k++) { const x = (rng() - 0.5) * L * 0.9, q = V(x, h * 0.45, (rng() - 0.5) * W); if (lod < 2) s.tube([V(x, -0.05, 0), q], [h * 0.02, h * 0.01], 3, T.wood(bark), { cap: false }); }
    if (leaf) { /* tmavé jádro, ať není vidět skrz */ const x = L * 0.47, y0 = h * 0.1, y1 = h * 0.93, z = W * 0.62, dark = s.tint(leaf.a, leaf.b, 1, 0.38); s.look = { rough: 1, grain: 0, bump: 0 }; for (const [A, B, C, D, m] of [[[-x, y0, z], [x, y0, z], [x, y1, z], [-x, y1, z], [0, 0.3, 1]], [[x, y0, -z], [-x, y0, -z], [-x, y1, -z], [x, y1, -z], [0, 0.3, -1]], [[x, y0, z], [x, y0, -z], [x, y1, -z], [x, y1, z], [1, 0.3, 0]], [[-x, y0, -z], [-x, y0, z], [-x, y1, z], [-x, y1, -z], [-1, 0.3, 0]], [[-x, y1, z], [x, y1, z], [x, y1, -z], [-x, y1, -z], [0, 1, 0]]]) { const [a, b, c, e] = [A, B, C, D].map((q) => s.vert(...q, ...m, dark)); s.tri(a, b, c); s.tri(a, c, e); } }
    if (leaf) shell(s, d, leaf, lod, (u, v, w) => { const D = W * 1.5, pick = rng() * (2 * L * h + L * D + 2 * D * h), sd = rng() < 0.5 ? -1 : 1; /* stěna podle plochy */ return pick < 2 * L * h ? [V(u * L, h * (0.52 + v * 0.94), sd * D * 0.5), V(0, 0.25, sd).normalize()] : pick < 2 * L * h + L * D ? [V(u * L, h * 0.99, w * D), V(0, 1, 0)] : [V(sd * L * 0.5, h * (0.52 + v * 0.94), w * D), V(sd, 0.25, 0).normalize()]; }, (L * h * 2 + L * W * 3) * 620); return s; }
  for (let k = 0; k < stems; k++) { const a = k * GOLD, u = Math.sqrt((k + 0.5) / stems), dir = V(Math.cos(a) * u * W * 1.1, h * (1.02 - u * u * 0.55), Math.sin(a) * u * W * 1.1), len = dir.length(), pts = s.curve(V(Math.cos(a) * W * 0.09, -0.04, Math.sin(a) * W * 0.09), dir, len, lod === 2 ? 1 : 4, d.droop ?? 0.35, lod ? 0 : 0.3), e = pts.length - 1; if (lod < 2 || !leaf) s.tube(pts, pts.map((_, i) => h * 0.013 * (1.2 - i / (e + 0.4))), lod ? 3 : 5, T.wood(bark), { sway: (t) => t * t * h * 0.015, cap: false });
    twigs.push([pts[Math.floor(e * 0.3)], pts[e]]); if (lod < 2) for (let j = 0; j < 3; j++) { const i = Math.max(1, e - 1 - (j % 2)), b = a + (rng() - 0.5) * 2.4, tw = s.curve(pts[i], V(Math.cos(b), 0.5 + rng() * 0.6, Math.sin(b)), len * 0.33, 2, 0.4, 0.2); if (!lod || !leaf) s.tube(tw, [h * 0.006, h * 0.004, 0.002], 3, T.wood(bark), { cap: false, sway: h * 0.012 }); twigs.push([tw[0], tw[2]]); } }
  const spots = (n, f) => { for (let i = 0; i < n; i++) { const t = twigs[Math.floor(rng() * twigs.length)], far = Math.sqrt(rng()) * 0.8, turn = rng() * TAU, q = (i % 5 < 2 ? V(Math.cos(turn) * far * W, h * (0.3 + 0.62 * Math.sqrt(1 - far * far) * (0.45 + 0.55 * rng())), Math.sin(turn) * far * W) : t[0].clone().lerp(t[1], 0.25 + rng() * 0.85)).add(V((rng() - 0.5) * W * 0.6, (rng() - 0.4) * h * 0.24, (rng() - 0.5) * W * 0.6)); q.y = Math.max(q.y, h * (0.05 + rng() * 0.08)); f(q, V(q.x / W, (q.y / h) * 0.9, q.z / W).normalize()); } };
  if (leaf) { const ref = clamp(h * 0.055, 0.03, 0.14), dense = clamp((ref / (d.leafSize ?? ref)) ** 1.1, 0.7, 2.6), size = (d.leafSize ?? ref) * [1, 1.8, 3.4][lod], long = d.leafLong ?? 1.6, A = s.color(leaf.a), B = s.color(leaf.b), side = V(), dir = V(); s.look = { rough: d.shiny ? 0.35 : 0.72, grain: 0, bump: 0 };
    spots(Math.round([1500, 420, 95][lod] * dense * (d.leaves ?? 1) * leaf.many), (q, n) => { dir.set(n.x + rng() - 0.5, n.y * 0.5 + rng() - 0.4, n.z + rng() - 0.5).normalize(); side.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).cross(dir).normalize(); const u = clamp(q.y / h), out = clamp(Math.hypot(q.x, q.z) / W), sz = size * (0.7 + rng() * 0.6); s.leaf(q, dir, side, sz * long, sz, s.tint(A, B, rng(), mix(0.45, 1.1, u * 0.6 + out * 0.4) * (0.85 + rng() * 0.3)), n, 0.012 + u * h * 0.01, { fold: 0.12, twig: true }); }); }
  const dots = (color, n, r, big) => { s.look = { rough: big ? 0.8 : 0.35, grain: 0, bump: 0 }; const c2 = d.bloom2 ?? color; spots(Math.round(n * [1, 0.5, 0.16][lod]), (q, m) => { q.addScaledVector(m, r * 1.2); if (lod === 2) return void s.leaf(q, V(0, 1, 0), V(-m.z, 0, m.x).normalize(), r * 5, r * 5, s.tint(color, c2, rng()), m, 0); if (!big) return void s.blob(q, r * [1, 1.35, 2.3][lod], 0, s.tint(color, c2, rng())); for (let i = 0, k = d.petals ?? 5; i < k; i++) { const a = (i / k) * TAU, x = V(-m.z, 0.01, m.x).normalize(), y = m.clone().cross(x), dir = x.multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)).addScaledVector(m, 0.35).normalize(); s.leaf(q, dir, m.clone().cross(dir).normalize(), r * 1.5, r * 1.1, s.tint(color, c2, rng() * 0.6, 0.95), m, 0.02, { mid: 0.6 }); } }); };
  if (d.berry && T.fruit && leaf) dots(d.berry, d.berries ?? 70, d.berrySize ?? h * 0.011 + 0.004, false); if (d.bloom && T.bloom) dots(d.bloom, d.blooms ?? 60, d.bloomSize ?? h * 0.03, true);
  if (d.thorns && !lod) { s.look = { rough: 0.6, grain: 0, bump: 0 }; spots(60, (q, n) => s.leaf(q, n, V(-n.z, 0, n.x).normalize(), 0.03, 0.006, s.color('#8d6d4d'), n, 0.01)); }
  return s;
}
/** Stříhaný tvar: listy jen na plášti. */
function shell(s, d, leaf, lod, at, wish) {
  const { rng } = s, n = Math.min(5200, wish) * [1, 0.32, 0.08][lod], size = (d.leafSize ?? 0.05) * [1, 1.8, 3.6][lod], dir = s.V(), side = s.V(); s.look = { rough: 0.6, grain: 0, bump: 0 };
  for (let i = 0; i < n; i++) { const [q, m] = at(rng() - 0.5, rng() - 0.5, rng() - 0.5); dir.set(m.x + rng() - 0.5, m.y + rng() - 0.3, m.z + rng() - 0.5).normalize(); side.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).cross(dir).normalize(); q.addScaledVector(m, (rng() - 0.6) * size * 1.6); s.leaf(q, dir, side, size * 1.6, size, s.tint(leaf.a, leaf.b, rng(), 0.7 + rng() * 0.45), m, 0.005, { fold: 0.12, twig: true }); }
}
