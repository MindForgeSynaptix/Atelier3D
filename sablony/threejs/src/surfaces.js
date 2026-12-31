// Povrchy nakreslené kódem: barva i hrbolky, nic se nestahuje. Model tenhle soubor NEMĚNÍ, jen ho volá:
//   import { surface } from '../src/surfaces.js';
//   const wall = surface(THREE, 'stone', { color: '#8d877c', size: [3, 1] });   // size = šířka a výška plochy v metrech
export const KINDS = {
  wood:    { tile: 1,   rough: 0.75, bump: 0.35, about: 'prkna s léty, léta vodorovně' },
  stone:   { tile: 1.4, rough: 0.95, bump: 1.6,   about: 'zeď z nepravidelných kamenů' },
  brick:   { tile: 1,   rough: 0.92, bump: 1,   about: 'cihly se spárou' },
  tiles:   { tile: 1.2, rough: 0.55, bump: 0.7,   about: 'čtvercová dlažba' },
  plaster: { tile: 2.5, rough: 0.95, bump: 0.35,   about: 'omítka s fleky' },
  soil:    { tile: 2.5, rough: 1,    bump: 1.2,   about: 'hlína, cesta, štěrk' },
  grass:   { tile: 2,   rough: 1,    bump: 0.7,   about: 'krátká tráva' },
  metal:   { tile: 1,   rough: 0.38, bump: 0.12, about: 'broušený kov se škrábanci', metalness: 1 },
  fabric:  { tile: 0.3, rough: 1,    bump: 0.5, about: 'tkaná látka' },
  sand:    { tile: 3,   rough: 1,    bump: 0.8, about: 'písek s vlnkami od větru' },
  gravel:  { tile: 1.2, rough: 0.95, bump: 1.6, about: 'štěrk, drcený kámen, oblázky' },
  mud:     { tile: 3,   rough: 0.5,  bump: 1.2, about: 'mokré bláto s loužičkami' },
  cracked: { tile: 2.5, rough: 1,    bump: 1.6, about: 'vyschlá popraskaná zem, ztuhlá láva' },
  litter:  { tile: 1.6, rough: 1,    bump: 1.2, about: 'lesní půda s listím a jehličím' },
  moss:    { tile: 1.8, rough: 1,    bump: 1.4, about: 'mechový koberec' },
  snow:    { tile: 4,   rough: 0.85, bump: 0.6, about: 'sníh' },
  ice:     { tile: 3,   rough: 0.12, bump: 0.25, about: 'led s prasklinami' },
  asphalt: { tile: 1.5, rough: 0.9,  bump: 0.7, about: 'silnice' },
  concrete:{ tile: 3,   rough: 0.85, bump: 0.3, about: 'beton' },
  cobble:  { tile: 1.2, rough: 0.8,  bump: 1.6, about: 'kočičí hlavy, dlážděná cesta' },
  roof:    { tile: 1.4, rough: 0.85, bump: 1.4, about: 'střešní tašky' },
  bark:    { tile: 0.8, rough: 1,    bump: 1.8, about: 'kůra stromu, brázdy svisle' },
  marble:  { tile: 2,   rough: 0.2,  bump: 0.05, about: 'leštěný mramor s žilkami' },
  rust:    { tile: 1.5, rough: 0.9,  bump: 0.8, about: 'zrezivělý kov s loupající se barvou' },
};
const N = 512, cache = new Map(), FIRST = new Set(['wood', 'stone', 'brick', 'tiles', 'plaster', 'soil', 'grass', 'metal', 'fabric']); // těm zůstává původní jas, scény na něj spoléhají
const clamp = (v) => Math.min(1, Math.max(0, v)), step = (a, b, t) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
// šum, který na okrajích navazuje sám na sebe
function noise(u, v, fx, fy, s) {
  const x = u * fx, y = v * fy, xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b);
  const h = (i, j) => hash((xi + i + fx) % fx, (yi + j + fy) % fy, s);
  return (h(0, 0) * (1 - p) + h(1, 0) * p) * (1 - q) + (h(0, 1) * (1 - p) + h(1, 1) * p) * q;
}
const fbm = (u, v, fx, fy, s) => noise(u, v, fx, fy, s) * 0.55 + noise(u, v, fx * 2, fy * 2, s + 1) * 0.29 + noise(u, v, fx * 4, fy * 4, s + 2) * 0.16;
// kameny: vzdálenost k hranici dvou nejbližších středů
function cells(u, v, nx, ny, s) {
  const x = u * nx, y = v * ny, xi = Math.floor(x), yi = Math.floor(y); let a = 9, b = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = (xi + i + nx) % nx, cy = (yi + j + ny) % ny, r = hash(cx, cy, s);
    const d = Math.hypot(xi + i + 0.2 + r * 0.6 + (cy % 2) * 0.35 - x, (yi + j + 0.25 + hash(cx, cy, s + 9) * 0.5 - y)); if (d < a) { b = a; a = d; id = r; } else if (d < b) b = d; }
  return [b - a, id];
}
// vrací [světlost 0–1, výška 0–1] pro bod povrchu
export const PAINT = {
  wood: (u, v, s) => { const b = Math.floor(v * 6), e = v * 6 - b, t = hash(b, 3, s), shift = (u + t) % 1, g = fbm(shift, v, 3, 90, s + b), k = noise(shift, v, 7, 24, s + b);
    const gap = Math.min(step(0, 0.035, e), step(0, 0.035, 1 - e)); return [(0.68 + t * 0.16 + (g - 0.5) * 0.34 - step(0.86, 0.95, k) * 0.2) * (0.35 + 0.65 * gap), gap * (0.75 + g * 0.25)]; },
  stone: (u, v, s) => { const [d, id] = cells(u, v, 5, 7, s), m = step(0.03, 0.16, d), f = fbm(u, v, 14, 14, s); return [(0.4 + m * (0.28 + id * 0.24)) + (f - 0.5) * 0.24, m * (0.7 + id * 0.15) + f * 0.15]; },
  brick: (u, v, s) => { const r = Math.floor(v * 12), x = u * 4 + (r % 2) * 0.5, c = Math.floor(x) % 4, a = x - Math.floor(x), b = v * 12 - r, m = Math.min(step(0, 0.05, Math.min(a, 1 - a)), step(0, 0.14, Math.min(b, 1 - b))), f = fbm(u, v, 20, 20, s);
    return [m ? 0.62 + hash(c, r, s) * 0.24 + (f - 0.5) * 0.2 - (1 - m) * 0.1 : 0.88, m * 0.8 + f * 0.2]; },
  tiles: (u, v, s) => { const x = u * 4, y = v * 4, a = x % 1, b = y % 1, m = Math.min(step(0, 0.03, Math.min(a, 1 - a)), step(0, 0.03, Math.min(b, 1 - b))), f = fbm(u, v, 8, 8, s); return [(0.76 + hash(Math.floor(x), Math.floor(y), s) * 0.14 + (f - 0.5) * 0.14) * (0.55 + m * 0.45), m]; },
  plaster: (u, v, s) => { const f = fbm(u, v, 4, 4, s), g = noise(u, v, 90, 90, s); return [0.8 + (f - 0.5) * 0.24 + (g - 0.5) * 0.05, g * 0.5 + f * 0.5]; },
  soil: (u, v, s) => { const f = fbm(u, v, 7, 7, s), [d, id] = cells(u, v, 30, 30, s), p = id > 0.72 ? step(0.1, 0.4, d) : 0; return [0.6 + (f - 0.5) * 0.5 + p * 0.2, f * 0.5 + p * 0.5]; },
  grass: (u, v, s) => { const f = fbm(u, v, 5, 5, s), g = fbm(u, v, 90, 60, s); return [0.66 + (f - 0.5) * 0.08 + (g - 0.5) * 0.5, g]; },
  metal: (u, v, s) => { const f = fbm(u, v, 5, 5, s), g = noise(u, v, 4, 220, s); return [0.82 + (g - 0.5) * 0.12 + (f - 0.5) * 0.16, g]; },
  sand: (u, v, s) => { const w = fbm(u, v, 3, 3, s), r = 0.5 + 0.5 * Math.sin((v * 14 + w * 2.2) * 6.2832), g = noise(u, v, 200, 200, s); return [0.74 + r * 0.07 + (w - 0.5) * 0.12 + (g - 0.5) * 0.1, r * 0.75 + g * 0.25]; },
  gravel: (u, v, s) => { const [d, id] = cells(u, v, 16, 16, s), [e, k] = cells(u, v, 34, 34, s + 5), m = step(0.02, 0.35, d), n = step(0.02, 0.35, e); return [(id > 0.35 ? 0.42 + m * 0.2 + id * 0.24 : 0.36 + n * 0.16 + k * 0.2), id > 0.35 ? 0.3 + m * 0.7 : n * 0.45]; },
  mud: (u, v, s) => { const f = fbm(u, v, 5, 5, s), g = fbm(u, v, 24, 24, s + 3), w = step(0.36, 0.3, f); return [(0.6 + (f - 0.5) * 0.5 + (g - 0.5) * 0.2) * (1 - w * 0.35), Math.max(0.28, f * 0.7 + g * 0.3)]; },
  cracked: (u, v, s) => { const [d, id] = cells(u, v, 6, 6, s), [e] = cells(u, v, 15, 15, s + 4), f = fbm(u, v, 12, 12, s), m = step(0.0, 0.07, d), n = step(0, 0.05, e); return [(0.36 + m * 0.3 + id * 0.1 + (f - 0.5) * 0.24) * (0.86 + n * 0.14), m * (0.75 + n * 0.1) + f * 0.15]; },
  litter: (u, v, s) => { const f = fbm(u, v, 5, 5, s), w = (fbm(u, v, 9, 9, s + 3) - 0.5) * 0.14, z = (fbm(u, v, 9, 9, s + 4) - 0.5) * 0.14, [d, id] = cells(u + w, v + z, 21, 11, s), [e, k] = cells(u - z, v + w, 10, 23, s + 6), top = id > 0.62, bare = !top && k < 0.4, m = step(0, 0.25, top ? d : e); return bare ? [0.3 + f * 0.34, f * 0.14] : [0.4 + (top ? id * 0.45 : k * 0.34) + (f - 0.5) * 0.36 - (1 - m) * 0.07, (top ? 0.36 : 0.16) + m * 0.24 + f * 0.1]; },
  moss: (u, v, s) => { const f = fbm(u, v, 9, 9, s), g = fbm(u, v, 60, 60, s + 2); return [0.5 + (f - 0.5) * 0.45 + (g - 0.5) * 0.5, f * 0.55 + g * 0.45]; },
  snow: (u, v, s) => { const f = fbm(u, v, 3, 3, s), g = noise(u, v, 160, 160, s); return [0.9 + (f - 0.5) * 0.1 + (g - 0.5) * 0.05, f * 0.85 + g * 0.15]; },
  ice: (u, v, s) => { const [d] = cells(u, v, 4, 4, s), f = fbm(u, v, 5, 5, s), c = step(0.035, 0, d); return [0.7 + (f - 0.5) * 0.3 + c * 0.25, 0.6 - c * 0.4 + f * 0.1]; },
  asphalt: (u, v, s) => { const g = noise(u, v, 150, 150, s), k = noise(u, v, 80, 80, s + 2), f = fbm(u, v, 4, 4, s); return [0.56 + (f - 0.5) * 0.14 + (g - 0.5) * 0.3 + step(0.8, 0.95, k) * 0.2, g * 0.6 + k * 0.4]; },
  concrete: (u, v, s) => { const f = fbm(u, v, 4, 4, s), g = noise(u, v, 120, 120, s), h = step(0.93, 0.97, noise(u, v, 40, 40, s + 1)); return [0.74 + (f - 0.5) * 0.26 + (g - 0.5) * 0.08 - h * 0.25, 0.7 + g * 0.2 - h * 0.7]; },
  cobble: (u, v, s) => { const [d, id] = cells(u, v, 8, 8, s), m = step(0.03, 0.4, d), f = fbm(u, v, 20, 20, s); return [0.3 + m * 0.3 + id * 0.18 + (f - 0.5) * 0.18, m * 0.9 + f * 0.1]; },
  roof: (u, v, s) => { const r = Math.floor(v * 8), y = v * 8 - r, x = u * 7 + (r % 2) * 0.5, c = Math.floor(x) % 7, a = x - Math.floor(x), round = Math.sin(a * Math.PI), f = fbm(u, v, 16, 16, s); return [(0.5 + hash(c, r, s) * 0.22 + round * 0.12 + (f - 0.5) * 0.2) * (0.55 + 0.45 * step(0, 0.16, y)), (1 - y) * 0.55 + round * 0.4]; },
  bark: (u, v, s) => { const f = fbm(u, v, 14, 3, s), g = fbm(u, v, 40, 9, s + 2), r = Math.abs(f - 0.5) * 2; return [0.36 + r * 0.55 + (g - 0.5) * 0.3, step(0, 0.5, r) * 0.8 + g * 0.2]; },
  marble: (u, v, s) => { const f = fbm(u, v, 3, 3, s), g = fbm(u, v, 5, 5, s + 7), l = Math.abs(((f * 3 + g * 1.4) % 1) - 0.5) * 2; return [0.9 - step(0.86, 1, l) * 0.42 + (g - 0.5) * 0.1, 0.5]; },
  rust: (u, v, s) => { const f = fbm(u, v, 6, 6, s), g = fbm(u, v, 40, 40, s + 1), p = step(0.48, 0.54, f); return [0.42 + p * 0.34 + (g - 0.5) * (p ? 0.08 : 0.4), p * 0.7 + g * 0.3]; },
  fabric: (u, v) => { const x = Math.sin(u * Math.PI * 64), y = Math.sin(v * Math.PI * 64), h = (Math.floor(u * 32) + Math.floor(v * 32)) % 2 ? Math.abs(x) : Math.abs(y); return [0.66 + h * 0.26, h]; },
};

function draw(THREE, kind, seed) {
  const key = `${kind}/${seed}`; if (cache.has(key)) return cache.get(key);
  const pair = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: N, height: N })), g = pair.map((c) => c.getContext('2d')), img = g.map((c) => c.createImageData(N, N));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, out = PAINT[kind](x / N, y / N, seed);
    for (const k of [0, 1]) { const v = clamp(out[k]) * 255; img[k].data[i] = img[k].data[i + 1] = img[k].data[i + 2] = v; img[k].data[i + 3] = 255; } }
  const maps = pair.map((c, k) => { g[k].putImageData(img[k], 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (!k) t.colorSpace = THREE.SRGBColorSpace; return t; });
  let sum = 0; for (let i = 0; i < img[0].data.length; i += 4) sum += (img[0].data[i] / 255) ** 2.2; maps.gain = Math.min(3, Math.max(1, (1.45 * 0.4 * N * N) / sum)); // tmavá kresba se zesvětlí, aby barva seděla se zadáním
  cache.set(key, maps); return maps;
}

export function surface(THREE, kind, { color = '#ffffff', size = [1, 1], seed = 1, roughness, metalness, ...rest } = {}) {
  const k = KINDS[kind]; if (!k) throw new Error(`UNKNOWN_SURFACE_KIND: povrch „${kind}“ neznám.\nHint: Umí: ${Object.keys(KINDS).join(', ')}`);
  const drawn = draw(THREE, kind, seed), [map, bumpMap] = drawn.map((t) => { const c = t.clone(); c.repeat.set(Math.max(size[0] / k.tile, 0.05), Math.max((size[1] ?? size[0]) / k.tile, 0.05)); return c; });
  // vzor je v průměru tmavší než bílá, proto se barva o kousek zesvětlí a výsledek sedí se zadáním
  const m = new THREE.MeshStandardMaterial({ color, map, bumpMap, bumpScale: k.bump, roughness: roughness ?? k.rough, metalness: metalness ?? k.metalness ?? 0, ...rest });
  m.color.multiplyScalar(FIRST.has(kind) ? 1.45 : drawn.gain); return m;
}

// Listy a stébla: světlo dopadá na korunu jako celek, rub listu proto neztmavne.
export function foliage(THREE, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9, ...extra });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal); nonPerturbedNormal = normal;'); };
  return m;
}
