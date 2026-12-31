// Základ živých tvorů: hladké tělo vytažené podél páteře a značky, podle kterých shader hýbe nohama, křídly a ocasem. Model tenhle soubor NEMĚNÍ.
import { clamp, mix } from './sculpt.js';
/** Druhy pohybu (čte je material.js): noha, ruka, křídlo, ocas, hlava, vlnění, tep, hmyzí noha, rychlé křídlo. */
export const MOVE = { leg: 10, arm: 20, wing: 30, tail: 40, head: 50, wave: 60, pulse: 70, bugleg: 80, buzz: 90 };

const spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** Tělo podél bodů [x, y, z, šířka, výška] (poloměry). color = barva nebo (bod, normála, t) => barva. Konce se samy zaoblí. */
export function loft(s, pts, sides, steps, color, { straight = false } = {}) {
  const base = s.count, i0 = s.i.length, first = pts[0], last = pts.at(-1), across = Math.abs(last[0] - first[0]) > Math.max(Math.abs(last[1] - first[1]), Math.abs(last[2] - first[2])), P = [], rows = Math.max(pts.length, steps);
  for (let k = 0; k <= rows; k++) { const f = (k / rows) * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(f)), t = f - j, g = (n) => pts[clamp(n, 0, pts.length - 1)]; P.push([0, 1, 2, 3, 4].map((c) => { const v = straight ? mix(g(j)[c], g(j + 1)[c], t) : spline(g(j - 1)[c], g(j)[c], g(j + 1)[c], g(j + 2)[c], t); return c > 2 ? Math.max(v, 0.0005) : v; })); }
  const t = s.V(), u = s.V(), v = s.V(), ref = across ? s.V(0, 0, 1) : s.V(1, 0, 0);
  P.forEach((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(rows, k + 1)]; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); u.copy(ref).addScaledVector(t, -ref.dot(t)).normalize(); v.crossVectors(t, u);
    for (let j = 0; j < sides; j++) { const w = (j / sides) * Math.PI * 2, c = Math.cos(w) * p[3], d = Math.sin(w) * p[4]; s.vert(p[0] + u.x * c + v.x * d, p[1] + u.y * c + v.y * d, p[2] + u.z * c + v.z * d, 0, 0, 0, [1, 1, 1]); }
    if (k) for (let j = 0; j < sides; j++) { const q = base + (k - 1) * sides, e = (j + 1) % sides; s.i.push(q + j, q + e, q + sides + j, q + e, q + sides + e, q + sides + j); } });
  for (const [ring, p] of [[0, P[0]], [rows, P[rows]]]) { const c = s.vert(p[0], p[1], p[2], 0, 0, 0, [1, 1, 1]), q = base + ring * sides; for (let j = 0; j < sides; j++) ring ? s.i.push(c, q + j, q + ((j + 1) % sides)) : s.i.push(c, q + ((j + 1) % sides), q + j); }
  // normály z trojúhelníků; když míří dovnitř, otočí se celé tělo
  const N = new Float32Array((s.count - base) * 3); let out = 0; const mid = P[Math.floor(rows / 2)];
  for (let k = i0; k < s.i.length; k += 3) { const [a, b, c] = [s.i[k], s.i[k + 1], s.i[k + 2]].map((x) => x * 3), e = [0, 1, 2].map((n) => s.p[b + n] - s.p[a + n]), f = [0, 1, 2].map((n) => s.p[c + n] - s.p[a + n]), m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const q of [a, b, c]) for (let n = 0; n < 3; n++) N[q - base * 3 + n] += m[n]; out += m[0] * (s.p[a] - mid[0]) + m[1] * (s.p[a + 1] - mid[1]) + m[2] * (s.p[a + 2] - mid[2]); }
  if (out < 0) { for (let k = i0; k < s.i.length; k += 3) [s.i[k + 1], s.i[k + 2]] = [s.i[k + 2], s.i[k + 1]]; for (let k = 0; k < N.length; k++) N[k] *= -1; }
  const fixed = typeof color === 'function' ? null : s.color(color);
  for (let k = base; k < s.count; k++) { const q = (k - base) * 3, l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1, n = [N[q] / l, N[q + 1] / l, N[q + 2] / l], c = fixed ?? s.color(color([s.p[k * 3], s.p[k * 3 + 1], s.p[k * 3 + 2]], n, Math.min(1, Math.floor((k - base) / sides) / rows))); for (let j = 0; j < 3; j++) { s.n[k * 3 + j] = n[j]; s.c[k * 3 + j] = c[j]; } }
  return s;
}
/** Deska z obrysu [[x, y], …] v rovině yz nebo podle otočení: ploutev, ucho, křídlo. at = kam přijde počátek, turn = [rx, ry, rz] ve stupních. */
export function fin(s, pts, at, turn, thick, color, { curl = 0 } = {}) {
  const T = s.THREE, v = pts.map((p) => new T.Vector2(p[0], p[1])); if (T.ShapeUtils.area(v) < 0) v.reverse();
  const q = new T.Quaternion().setFromEuler(new T.Euler(...turn.map((a) => (a * Math.PI) / 180), 'YXZ')), m = s.V(), size = Math.max(...pts.map((p) => Math.hypot(p[0], p[1]))), paint = typeof color === 'function' ? color : () => color, mid = v.reduce((a, p) => a.add(p), new T.Vector2()).multiplyScalar(1 / v.length);
  for (const z of [1, -1]) { const base = s.count; for (const p of [...v, mid]) { const far = p.length() / size; m.set(p.x, p.y, (z * thick) / 2 * (p === mid ? 1 : 0.35) + curl * far * far * size).applyQuaternion(q); const n = s.V(0, 0, z).applyQuaternion(q); s.vert(m.x + at[0], m.y + at[1], m.z + at[2], n.x, n.y, n.z, s.color(paint(p.x, p.y, far))); } for (let k = 0; k < v.length; k++) { const e = (k + 1) % v.length; z > 0 ? s.tri(base + v.length, base + k, base + e) : s.tri(base + v.length, base + e, base + k); } }
  return s;
}
/** Zrcadlová kopie vrcholů od v0 a trojúhelníků od i0 podle x. shift = posun fáze pohybu (nohy střídavě). */
export function mirror(s, v0, i0, shift = 0) {
  const v1 = s.count, i1 = s.i.length, d = v1 - v0; for (let k = v0; k < v1; k++) { s.p.push(-s.p[k * 3], s.p[k * 3 + 1], s.p[k * 3 + 2]); s.n.push(-s.n[k * 3], s.n[k * 3 + 1], s.n[k * 3 + 2]); s.c.push(s.c[k * 3], s.c[k * 3 + 1], s.c[k * 3 + 2]); s.f.push(s.f[k * 4], s.f[k * 4 + 1], s.f[k * 4 + 2], s.f[k * 4 + 3]); s.a.push(s.a[k]); if (s.l.length > k * 4) { while (s.l.length < (k + d) * 4) s.l.push(0); s.l.push(s.l[k * 4], s.l[k * 4 + 1], s.l[k * 4 + 2], (s.l[k * 4 + 3] + shift) % 1); } }
  for (let k = i0; k < i1; k += 3) s.i.push(s.i[k] + d, s.i[k + 2] + d, s.i[k + 1] + d);
}
/** Označí vrcholy od v0, čím se hýbou. Zápis se dokončí v seal(), až je známá velikost. */
export function bone(s, v0, move, y, z, phase = 0) { (s.bones ??= []).push([v0, s.count, MOVE[move], y, z, phase]); }
export function seal(s, scale = 1) {
  const list = s.bones ?? []; s.bones = null; if (!list.length) return s; let big = 0; for (const v of s.p) big = Math.max(big, Math.abs(v)); const step = Math.ceil(Math.log2(big) * 8) + 128, S = 2 ** ((step - 128) / 8); while (s.l.length < s.count * 4) s.l.push(0);
  for (const [a, b, code, y, z, phase] of list) for (let k = a; k < b; k++) { s.l[k * 4] = clamp((y * scale) / S); s.l[k * 4 + 1] = clamp((z * scale) / S / 2 + 0.5); s.l[k * 4 + 2] = code / 255; s.l[k * 4 + 3] = phase; s.f[k * 4] = step / 255; } s.beast = true; return s;
}
export const scaleAll = (s, k) => { for (let j = 0; j < s.p.length; j++) s.p[j] *= k; };
