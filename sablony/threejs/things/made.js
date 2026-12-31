// Vyrobené věci (nábytek, nádobí, nářadí, ploty, stroje…): skládají se z krátkého zápisu v items.js. Model tenhle soubor NEMĚNÍ.
//
// Zápis jedné věci: díly oddělené středníkem, čísla v metrech, y nahoru, předek na +z. "druh materiál poloha rozměry vlastnosti"
//   b mat x y z šířka výška hloubka   kvádr se sraženými hranami, y = spodek   (bev= velikost sražení, top= zúžení nahoře)
//   c mat x y z poloměr výška         válec, y = spodek                          (top= poloměr nahoře jako násobek)
//   l mat x y z r,y r,y …             soustružený tvar z obrysu                    (soft = oblý obrys)
//   t mat r x,y,z x,y,z …             trubka přes body                           (soft = vyhladit, end= poloměr na konci)
//   s mat x y z r                     koule, y = střed                           (sq=sx,sy,sz zploštění)
//   p mat x y z šířka výška hloubka   polštář, pytel, bochník; y = spodek        (k= hranatost 1–8)
//   x mat x y z tloušťka px,py px,py… deska vyříznutá podle obrysu v rovině xy     (bev= sražení)
//   h mat x y z šířka výška délka     trup lodě, příď na +z                       (bow= ostrost, stern= šíře zádě 0–1, deck= paluba v části výšky)
//   g střecha/zeď x y z šířka hloubka výška  sedlová střecha i se štíty, hřeben podél x      (over= přesah)
//   @ jméno x y z                     jiná věc z tabulky                         (k= velikost)
// Vlastnosti všech: rx= ry= rz= otočení ve stupních kolem počátku dílu, n= počet a step=dx,dy,dz opakování (m= a step2= druhým směrem), ring= počet kopií kolem osy y, mx mz zrcadlení, fine = zdálky vynechat, cut = co je pod zemí, uříznout.
import { TAU, clamp, noise3 } from './sculpt.js';

// barva, drsnost, hrbolky, kov 0–1, záře 0–1, kresba (10 cihly, 14 kvádry, 18 tašky, 22 prkna; kreslí ji material.js)
export const STUFF = {
  wood: ['#9a6b3f', 0.72, 0.55], dark: ['#5b3a22', 0.6, 0.45], pale: ['#c9a06a', 0.75, 0.5], wicker: ['#b98a4e', 0.85, 1], cork: ['#b8895a', 0.9, 0.9],
  steel: ['#bcc1c6', 0.32, 0.05, 1], iron: ['#46494d', 0.55, 0.25, 0.85], brass: ['#c89b45', 0.3, 0.05, 1], gold: ['#e8b64a', 0.24, 0, 1], copper: ['#c0704a', 0.33, 0.08, 1], rust: ['#8a4a2a', 0.9, 0.9, 0.2], paint: ['#3c6e8f', 0.42, 0.06], enamel: ['#e9e6dd', 0.28, 0],
  cloth: ['#8a3b32', 0.95, 0.55], canvas: ['#b8a67c', 0.95, 0.6], leather: ['#6b4226', 0.55, 0.35], wool: ['#d9cfbd', 1, 1], fur: ['#7a5a3c', 1, 1], net: ['#8d8a72', 0.95, 0.6], rope: ['#b79a63', 0.95, 0.9],
  ceramic: ['#e8e2d6', 0.22, 0], clay: ['#b5653f', 0.85, 0.4], glass: ['#b4d2d2', 0.06, 0], bottle: ['#2f5a35', 0.08, 0], stone: ['#9b978d', 0.92, 0.8], marble: ['#dcd8cf', 0.35, 0.12], concrete: ['#a5a49e', 0.95, 0.5], brick: ['#a4553c', 0.92, 0.5, 0, 0, 10], block: ['#a39d90', 0.92, 0.7, 0, 0, 14], roof: ['#9a4a33', 0.85, 0.3, 0, 0, 18], plank: ['#8a6844', 0.8, 0.55, 0, 0, 22], plaster: ['#ddd2bb', 0.95, 0.3], asphalt: ['#3f4144', 0.95, 0.8],
  paper: ['#efe6d0', 0.9, 0.1], card: ['#b98d5c', 0.9, 0.2], plastic: ['#3a6ea5', 0.38, 0], rubber: ['#1d1e20', 0.85, 0.2], screen: ['#10171c', 0.12, 0], foam: ['#4a7a6a', 0.95, 0.5], wax: ['#f1e6c8', 0.45, 0.05], straw: ['#d6b45c', 1, 1], soil: ['#4f3b28', 1, 1], bone: ['#e2d8bf', 0.7, 0.35], skin: ['#c98f6b', 0.6, 0.1], leaf: ['#5f8f3c', 0.8, 0.3], bread: ['#c4853f', 0.85, 0.6], fruit: ['#c23b2a', 0.35, 0.06], meat: ['#a5443a', 0.5, 0.4], cheese: ['#e9b93f', 0.5, 0.08], water: ['#3f7f94', 0.05, 0.1],
  horn: ['#b8a47c', 0.5, 0.45], feather: ['#8a8478', 0.8, 0.3], egg: ['#efe6d2', 0.4, 0.05], dung: ['#4a3624', 0.95, 0.9], wasp: ['#b0a48c', 0.95, 0.6], honey: ['#e0a83a', 0.4, 0.3], silk: ['#ecebe4', 0.6, 0.4], shellred: ['#d86a4a', 0.45, 0.4], bark: ['#5f4a36', 1, 1],
  glow: ['#ffd07a', 0.6, 0, 0, 1], flame: ['#ffa63c', 0.6, 0, 0, 1], neon: ['#ff4fa0', 0.5, 0, 0, 1], light: ['#fff3d6', 0.5, 0, 0, 0.8],
};
const D2R = Math.PI / 180, parsed = new Map();
/** Text → díly. Drží se v paměti, čte se jen jednou. */
export function readParts(text) {
  let out = parsed.get(text); if (out) return out;
  out = text.split(';').map((t) => t.trim()).filter(Boolean).map((t) => { const o = { num: [], pts: [] }; const [op, mat, ...rest] = t.split(/\s+/); o.op = op; o.mat = mat;
    for (const w of rest) { const [k, v] = w.split('='); if (v !== undefined) o[k] = v.includes(',') ? v.split(',').map(Number) : Number(v); else if (w.includes(',')) o.pts.push(w.split(',').map(Number)); else if (Number.isNaN(Number(w))) o[w] = true; else o.num.push(Number(w)); } return o; });
  parsed.set(text, out); return out;
}

/** Přidá kopii vrcholů a trojúhelníků od daného místa; f mění polohu a normálu na místě, flip obrací stranu. */
function copy(s, v0, v1, i0, i1, f, flip) {
  const at = s.count - v0, q = [0, 0, 0], m = [0, 0, 0];
  for (let k = v0; k < v1; k++) { for (let j = 0; j < 3; j++) { q[j] = s.p[k * 3 + j]; m[j] = s.n[k * 3 + j]; } f(q, m); s.p.push(...q); s.n.push(...m); s.c.push(s.c[k * 3], s.c[k * 3 + 1], s.c[k * 3 + 2]); s.f.push(s.f[k * 4], s.f[k * 4 + 1], s.f[k * 4 + 2], s.f[k * 4 + 3]); s.a.push(s.a[k]); }
  for (let k = i0; k < i1; k += 3) { const [a, b, c] = [s.i[k] + at, s.i[k + 1] + at, s.i[k + 2] + at]; flip ? s.i.push(a, c, b) : s.i.push(a, b, c); }
}
const spin = (v, i, j, c, s) => { const a = v[i], b = v[j]; v[i] = a * c - b * s; v[j] = a * s + b * c; };

/** Kvádr: 24 vrcholů, sražené hrany světlo zaoblí samy. */
function box(s, w, h, d, bev, top, color) {
  const [x, z] = [w / 2, d / 2], b = Math.min(bev, w * 0.45, h * 0.45, d * 0.45), base = s.count, id = (sx, sy, sz, f) => base + (sx > 0 ? 12 : 0) + (sy > 0 ? 6 : 0) + (sz > 0 ? 3 : 0) + f;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (const f of [0, 1, 2]) { const k = sy > 0 ? top : 1; s.vert((sx * (f === 0 ? x : x - b)) * k, sy > 0 ? (f === 1 ? h : h - b) : f === 1 ? 0 : b, (sz * (f === 2 ? z : z - b)) * k, f === 0 ? sx : 0, f === 1 ? sy : 0, f === 2 ? sz : 0, color); }
  const quad = (p, q, r, t, out) => { const P = (k) => [s.p[k * 3], s.p[k * 3 + 1], s.p[k * 3 + 2]], [a, c, e] = [P(p), P(q), P(r)], u = c.map((v, k) => v - a[k]), v = e.map((q2, k) => q2 - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const good = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0; const tri = (i, j, k) => good ? s.tri(i, j, k) : s.tri(i, k, j); tri(p, q, r); if (t !== undefined) tri(p, r, t); };
  for (const q of [-1, 1]) { quad(id(q, -1, -1, 0), id(q, 1, -1, 0), id(q, 1, 1, 0), id(q, -1, 1, 0), [q, 0, 0]); quad(id(-1, q, -1, 1), id(1, q, -1, 1), id(1, q, 1, 1), id(-1, q, 1, 1), [0, q, 0]); quad(id(-1, -1, q, 2), id(1, -1, q, 2), id(1, 1, q, 2), id(-1, 1, q, 2), [0, 0, q]); }
  if (b > 0) for (const u of [-1, 1]) for (const v of [-1, 1]) { quad(id(u, v, -1, 0), id(u, v, 1, 0), id(u, v, 1, 1), id(u, v, -1, 1), [u, v, 0]); quad(id(-1, u, v, 1), id(1, u, v, 1), id(1, u, v, 2), id(-1, u, v, 2), [0, u, v]); quad(id(u, -1, v, 0), id(u, 1, v, 0), id(u, 1, v, 2), id(u, -1, v, 2), [u, 0, v]); for (const t of [-1, 1]) quad(id(u, v, t, 0), id(u, v, t, 1), id(u, v, t, 2), undefined, [u, v, t]); }
}
/** Soustružený tvar: ostré hrany zůstanou ostré, oblé oblé. */
function turn(s, prof, sides, color) {
  const seg = []; for (let k = 1; k < prof.length; k++) { const dr = prof[k][0] - prof[k - 1][0], dy = prof[k][1] - prof[k - 1][1], l = Math.hypot(dr, dy) || 1e-9; seg.push([dy / l, -dr / l]); }
  let area = 0; for (let k = 1; k < prof.length; k++) area += (prof[k][0] + prof[k - 1][0]) * (prof[k][1] - prof[k - 1][1]); const o = area < 0 ? -1 : 1;
  const soft = (a, b) => { if (!b || a[0] * b[0] + a[1] * b[1] < 0.6) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1; return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
  const ring = (r, y, n) => { const from = s.count; for (let j = 0; j <= sides; j++) { const w = (j / sides) * TAU, c = Math.cos(w), q = Math.sin(w); s.vert(c * r, y, q * r, c * n[0] * o, n[1] * o, q * n[0] * o, color); } return from; };
  for (let k = 0; k < seg.length; k++) { const a = ring(prof[k][0], prof[k][1], soft(seg[k], seg[k - 1])), b = ring(prof[k + 1][0], prof[k + 1][1], soft(seg[k], seg[k + 1])); for (let j = 0; j < sides; j++) { const t = o > 0 ? [[a + j, b + j, a + j + 1], [a + j + 1, b + j, b + j + 1]] : [[a + j, a + j + 1, b + j], [a + j + 1, b + j + 1, b + j]]; if (prof[k][0] > 1e-5) s.tri(...t[0]); if (prof[k + 1][0] > 1e-5) s.tri(...t[1]); } }
}
function plate(s, pts, depth, color, bev = 0) {
  const T = s.THREE, v = pts.map((p) => new T.Vector2(p[0], p[1])); if (T.ShapeUtils.area(v) < 0) v.reverse(); const n = v.length, N = v.map((a, k) => { const b = v[(k + 1) % n], l = a.distanceTo(b) || 1; return [(b.y - a.y) / l, (a.x - b.x) / l]; }), half = depth / 2, b = Math.min(bev, half * 0.9);
  const inner = v.map((p, k) => { const [ax, ay] = N[(k + n - 1) % n], [bx, by] = N[k], m = 1 + ax * bx + ay * by; return m < 0.2 || !b ? p : new T.Vector2(p.x - ((ax + bx) / m) * b, p.y - ((ay + by) / m) * b); });
  for (const z of [1, -1]) { const base = s.count; for (const p of inner) s.vert(p.x, p.y, z * half, 0, 0, z, color); for (const f of T.ShapeUtils.triangulateShape(v, [])) z > 0 ? s.tri(base + f[0], base + f[1], base + f[2]) : s.tri(base + f[0], base + f[2], base + f[1]); }
  const soft = (a, c) => { if (a[0] * c[0] + a[1] * c[1] < 0.7) return a; const x = a[0] + c[0], y = a[1] + c[1], l = Math.hypot(x, y); return [x / l, y / l]; };
  for (let k = 0; k < n; k++) { const e = (k + 1) % n, n0 = soft(N[k], N[(k + n - 1) % n]), n1 = soft(N[k], N[e]), base = s.count; for (const [p, m] of [[v[k], n0], [v[e], n1]]) for (const z of [half - b, b - half]) s.vert(p.x, p.y, z, m[0], m[1], 0, color); s.tri(base, base + 1, base + 2); s.tri(base + 2, base + 1, base + 3);
    if (b) for (const z of [1, -1]) { const c = s.count; for (const [p, m] of [[v[k], n0], [v[e], n1]]) s.vert(p.x, p.y, z * (half - b), m[0], m[1], 0, color); for (const p of [inner[k], inner[e]]) s.vert(p.x, p.y, z * half, 0, 0, z, color); z > 0 ? (s.tri(c, c + 1, c + 2), s.tri(c + 2, c + 1, c + 3)) : (s.tri(c, c + 2, c + 1), s.tri(c + 2, c + 3, c + 1)); } }
}
/** Trup lodě: příď na +z, dno se k ní zvedá. bow = jak ostrá příď, stern = šířka zádě 0–1, deck = paluba v části výšky. */
function hull(s, w, h, len, color, { bow = 2.2, stern = 0.7, deck = 0, flare = 0.6, sheer = 0.12 }, lod) {
  const A = [18, 10, 6][lod], B = [7, 4, 3][lod], rows = [], at = (i, j) => { const t = i / A, u = (j / B) * 2 - 1, side = Math.abs(u), front = clamp((t - 0.45) / 0.55), back = clamp(1 - t / 0.35), half = (w / 2) * (1 - front ** bow) * (1 - (1 - stern) * back * back), low = h * (0.75 * front ** 4 + 0.12 * back * back), top = h * (1 + sheer * (front * front + back * back * 0.5)); return [half * Math.sign(u) * side ** flare, low + (top - low) * side ** 2.2, (t - 0.5) * len + (side - 1) * front ** 6 * len * 0.05]; };
  const M = B * 2; for (let i = 0; i <= A; i++) { const row = []; for (let j = 0; j <= M; j++) row.push(at(i, j / 2)); rows.push(row); }
  const base = s.count, nor = (i, j) => { const g = (a, b) => rows[clamp(a, 0, A)][clamp(b, 0, M)], a = g(i + 1, j), b = g(i - 1, j), c = g(i, j + 1), d = g(i, j - 1), x = a.map((v, k) => v - b[k]), y = c.map((v, k) => v - d[k]), q = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...q) || 1; return q[1] / l > 0.2 && j !== 0 && j !== M ? q.map((v) => -v / l) : q.map((v) => (v / l) * (q[0] * (j - M / 2) < 0 ? -1 : 1)); };
  for (let i = 0; i <= A; i++) for (let j = 0; j <= M; j++) { const m = nor(i, j); s.vert(...rows[i][j], m[0], m[1], m[2], color); if (i && j) { const q = base + i * (M + 1) + j; s.tri(q, q - 1, q - M - 2); s.tri(q, q - M - 2, q - M - 1); } }
  const c0 = s.count; for (let j = 0; j <= M; j++) s.vert(...rows[0][j], 0, 0, -1, color); for (let j = 1; j < M; j++) s.tri(c0, c0 + j + 1, c0 + j); // zrcadlo zádě
  if (deck) { const d0 = s.count; for (let i = 0; i <= A; i++) for (const q of [-1, 1]) { const e = rows[i][q < 0 ? 0 : M]; s.vert(e[0] * 0.97, e[1] * deck, e[2], 0, 1, 0, color); if (i && q > 0) { const k = s.count - 1; s.tri(k - 1, k, k - 2); s.tri(k - 1, k - 2, k - 3); } } void d0; }
}
const roofs = new Map();
/** Sedlová střecha: dvě desky a štíty, zapsané stejným zápisem. */
function gable(q) {
  const [, , , w, d, h] = q.num, [roof, wall] = q.mat.split('/'), over = q.over ?? 0.3, key = [q.mat, w, d, h, over].join(); if (roofs.has(key)) return roofs.get(key);
  const a = Math.atan2(h, d / 2), D = d / 2 + over, L = D / Math.cos(a) + 0.04, y = h - (D / 2) * Math.tan(a), f = (v) => +v.toFixed(4), g = f((a * 180) / Math.PI);
  const e = { f: 'made', h: 1, hang: true, p: `b ${roof} 0 ${f(y)} ${f(D / 2)} ${w + over * 2} .1 ${f(L)} rx=${g} bev=.02; b ${roof} 0 ${f(y)} ${f(-D / 2)} ${w + over * 2} .1 ${f(L)} rx=-${g} bev=.02; b ${roof} 0 ${f(h + 0.02)} 0 ${w + over * 2} .1 .22 bev=.04${wall ? `; x ${wall} 0 0 0 ${w} ${f(-d / 2)},0 ${f(d / 2)},0 0,${h} ry=90` : ''}` }; roofs.set(key, e); return e;
}
const inflate = (k) => (d) => 1 / Math.pow(Math.abs(d.x) ** k + Math.abs(d.y) ** k + Math.abs(d.z) ** k, 1 / k);

/** Postaví věc podle zápisu. */
export function made(s, d, o, lod, table, makers, depth = 0) {
  const k0 = o.height / d.h, all = readParts(d.p), main = d.main ?? all.find((x) => x.op !== '@')?.mat, second = all.find((x) => x.op !== '@' && x.mat !== main)?.mat, broken = o.state === 'broken', start = s.count, big = d.big ?? d.h;
  s.nested = true; // tvor uvnitř sestavy se nehýbe, jeho klouby by po posunutí neseděly
  for (const q of all) {
    if ((lod > 1 && q.fine) || (broken && s.rng() < 0.16 && s.count > start)) continue;
    const v0 = s.count, i0 = s.i.length, [x = 0, y = 0, z = 0, a = 0.1, b = 0.1, c = 0.1] = q.num;
    if (q.op === '@' || q.op === 'g') { const e = q.op === 'g' ? gable(q) : lookup(table, q.mat), part = q.op === '@' && e.h * (q.k ?? 1) < 0.6 * d.h ? Math.min(2, lod + 1) : lod; // drobnost na velké věci nepotřebuje plný detail
      if (e.f !== 'made') makers[e.f](s, e, { ...o, height: e.h * (q.k ?? 1) }, part); else if (depth < 5) made(s, e, { ...o, height: e.h * (q.k ?? 1), state: broken ? 'new' : o.state }, part, table, makers, q.op === 'g' ? depth : depth + 1); }
    else {
      const [name, own] = q.mat.split('#'), [base, rough, bump, metal = 0, glow = 0, pattern = 0] = STUFF[name] ?? STUFF.wood, hex = depth === 0 && q.mat === main && d.paint ? d.paint : depth === 0 && q.mat === second && d.paint2 ? d.paint2 : own ? `#${own}` : base;
      const long = q.op === 'b' ? (b > a && b > c ? 1 : a >= c ? 0.5 : 0.2) : q.op === 'x' ? 1 : q.op === 'c' ? 1 : 0, woody = name === 'wood' || name === 'dark' || name === 'pale', shade = (woody && a * b * c < 2) || name === 'stone' || name === 'straw' ? 0.9 + s.rng() * 0.18 : 1;
      s.look = { rough, grain: pattern ? pattern / 255 : woody ? long : 0, bump, alpha: metal ? 0.4 * (1 - metal) : glow ? 0.9 - 0.4 * glow : 1 };
      const col = o.tone.stone(hex).map((v) => clamp(v * shade)), sides = Math.max(q.sides ?? 0, [24, 11, 6][lod]);
      if (q.op === 'b') box(s, a, b, c, lod > 1 ? 0 : q.bev ?? Math.min(0.012, Math.min(a, b, c) * 0.18), q.top ?? 1, col);
      else if (q.op === 'c') { const r2 = a * (q.top ?? 1), e = lod > 1 ? 0 : Math.min(q.bev ?? 0.008, a * 0.2, b * 0.3); turn(s, e ? [[0, 0], [a - e, 0], [a, e], [r2, b - e], [Math.max(0, r2 - e), b], [0, b]] : [[0, 0], [a, 0], [r2, b], [0, b]], q.sides ?? sides, col); }
      else if (q.op === 'l' && q.soft && lod < 2) turn(s, new s.THREE.CatmullRomCurve3(q.pts.map((p2) => s.V(p2[0], p2[1])), false, 'centripetal').getPoints(q.pts.length * [3, 1][lod]).map((v) => [Math.max(0, v.x), v.y]), sides, col);
      else if (q.op === 'l') turn(s, lod > 1 && q.pts.length > 9 ? q.pts.filter((_, j) => j % 2 === 0 || j === q.pts.length - 1) : q.pts, q.sides ?? sides, col);
      else if (q.op === 't') { let P = q.pts.map((p) => s.V(...p)); if (q.soft && P.length > 2) P = new s.THREE.CatmullRomCurve3(P, false, 'centripetal').getPoints((P.length - 1) * [6, 3, 1][lod]); s.tube(P, P.map((_, j) => x + ((q.end ?? x) - x) * (j / (P.length - 1))), Math.max(3, Math.min(sides, x < 0.02 ? [8, 5, 3][lod] : 12)), col); }
      else if (q.op === 's') s.blob(s.V(), a, [3, 1, 0][lod] + (lod < 2 && a > 0.5 ? 1 : 0), col, { squash: q.sq ?? [1, 1, 1] });
      else if (q.op === 'p') { const w = q.wob ?? 0.03, e = s.rng() * 50; s.blob(s.V(0, b / 2, 0), 0.5, [4, 2, 1][lod], col, { squash: [a, b, c], shape: (n) => inflate(q.k ?? 4)(n) * (1 + (w ? (noise3(n.x * 2 + e, n.y * 2, n.z * 2) - 0.5) * w * 3 : 0)) }); }
      else if (q.op === 'x') plate(s, q.pts, a, col, lod > 1 ? 0 : q.bev);
      else if (q.op === 'h') hull(s, a, b, c, col, q, lod);
    }
    // otočení kolem počátku dílu, posun, potom kopie
    const v1 = s.count, R = [[1, 2, q.rx], [0, 1, q.rz], [2, 0, q.ry]].filter((r) => r[2]).map(([i, j, g]) => [i, j, Math.cos(g * D2R), Math.sin(g * D2R)]), [ox, oy, oz] = q.op === 't' ? [0, 0, 0] : [x, y, z], bad = broken && !depth ? [(s.rng() - 0.5) * 0.5, (s.rng() - 0.5) * 0.5] : null;
    for (let k = v0; k < v1; k++) { const p = [s.p[k * 3], s.p[k * 3 + 1], s.p[k * 3 + 2]], n = [s.n[k * 3], s.n[k * 3 + 1], s.n[k * 3 + 2]]; for (const [i, j, co, si] of R) { spin(p, i, j, co, si); spin(n, i, j, co, si); } if (bad) { spin(p, 0, 1, Math.cos(bad[0]), Math.sin(bad[0])); spin(n, 0, 1, Math.cos(bad[0]), Math.sin(bad[0])); spin(p, 1, 2, Math.cos(bad[1]), Math.sin(bad[1])); spin(n, 1, 2, Math.cos(bad[1]), Math.sin(bad[1])); } s.p[k * 3] = p[0] + ox; s.p[k * 3 + 1] = q.cut ? Math.max(0, p[1] + oy) : p[1] + oy; s.p[k * 3 + 2] = p[2] + oz; s.n[k * 3] = n[0]; s.n[k * 3 + 1] = n[1]; s.n[k * 3 + 2] = n[2]; }
    if (q.n > 1) { const i1 = s.i.length, [dx, dy, dz] = q.step ?? [0.1, 0, 0]; for (let j = 1; j < q.n; j++) copy(s, v0, v1, i0, i1, (p) => { p[0] += dx * j; p[1] += dy * j; p[2] += dz * j; }); }
    if (q.m > 1) { const e = s.count, i1 = s.i.length, [dx, dy, dz] = q.step2 ?? [0, 1, 0]; for (let j = 1; j < q.m; j++) copy(s, v0, e, i0, i1, (p) => { p[0] += dx * j; p[1] += dy * j; p[2] += dz * j; }); }
    for (const [flag, axis] of [['mx', 0], ['mz', 2]]) if (q[flag]) copy(s, v0, s.count, i0, s.i.length, (p, n) => { p[axis] *= -1; n[axis] *= -1; }, true);
    if (q.ring > 1) { const e = s.count, i1 = s.i.length; for (let j = 1; j < q.ring; j++) { const co = Math.cos((j / q.ring) * TAU), si = Math.sin((j / q.ring) * TAU); copy(s, v0, e, i0, i1, (p, n) => { spin(p, 0, 2, co, si); spin(n, 0, 2, co, si); }); } }
  }
  if (Math.abs(k0 - 1) > 1e-6) for (let k = start * 3; k < s.p.length; k++) s.p[k] *= k0;
  if (d.wind) for (let k = start; k < s.count; k++) s.f[k * 4] = clamp(d.wind * clamp((s.p[k * 3 + 1] / o.height - 0.35) / 0.65)); // látka a vlajky ve větru
  if (!depth && !d.hang) s.settle(d.sink ?? 0); return s; // nejnižší bod leží na zemi
}
export function lookup(table, id) { let d = { ...table[id] }; for (let n = 0; d.like && n < 6; n++) { const { like, ...own } = d; d = { ...table[like], ...own }; } return d; }
