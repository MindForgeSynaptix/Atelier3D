// Bezešvé textury ze stejných vzorců, jakými se kreslí povrchy ve scéně: barva, drsnost a normála jako PNG.
// Počítá se tady, bez prohlížeče i Blenderu. Soubory jsou pro Blender, jiné enginy a tisk; web v three.js má surface(…).
import { deflateSync } from 'node:zlib';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { KINDS, PAINT } from '../sablony/threejs/src/surfaces.js';
import { Problem, nearest } from './problem.ts';

const COLORS: Record<string, string> = { wood: '#9a6a3e', stone: '#8d877c', brick: '#9c4a36', tiles: '#c9c1b2', plaster: '#ded3bf', soil: '#6e5238', grass: '#5c8a3a', metal: '#b8bcc0', fabric: '#4a6a94', sand: '#d9bd86', gravel: '#94908a', mud: '#5a4230', cracked: '#9a7650', litter: '#8a6238', moss: '#5d7f34', snow: '#f1f5fa', ice: '#b4d8ea', asphalt: '#4b4d50', concrete: '#a8a59f', cobble: '#857f76', roof: '#a2492f', bark: '#6b4e36', marble: '#eeebe6', rust: '#a4552c', noise: '#ffffff' };
export const TEXTURE_KINDS = [...Object.keys(KINDS), 'noise'];
const kinds = KINDS as Record<string, { tile: number; rough: number; bump: number; metalness?: number }>, paint = PAINT as Record<string, (u: number, v: number, s: number) => [number, number]>;

// ---------- PNG ----------
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = TABLE[(c ^ x) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function png(w: number, h: number, rgb: Uint8Array): Buffer {
  const line = w * 3, raw = Buffer.alloc((line + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (line + 1)] = 1; for (let x = 0; x < line; x++) raw[y * (line + 1) + 1 + x] = (rgb[y * line + x]! - (x > 2 ? rgb[y * line + x - 3]! : 0)) & 255; }
  const chunk = (type: string, d: Buffer) => { const b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length); b.write(type, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, d.length + 8)), d.length + 8); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 7 })), chunk('IEND', Buffer.alloc(0))]);
}

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), clamp = (v: number) => Math.min(1, Math.max(0, v));
const hex = (c: string, what: string) => { if (!/^#[0-9a-f]{6}$/i.test(c)) throw new Problem('BAD_PARAM', `${what} „${c}“ není barva.`, 'Napiš ji jako #rrggbb, třeba #9a6a3e.'); return [1, 3, 5].map((i) => lin(parseInt(c.slice(i, i + 2), 16) / 255)) as [number, number, number]; };

export type Maps = { n: number; tile: number; metal: boolean; color: Uint8Array; rough: Uint8Array; normal: Uint8Array; seam: number };
export async function draw(kind: string, o: { size?: number; seed?: number; color?: string; color2?: string; signal?: AbortSignal | undefined } = {}): Promise<Maps> {
  if (!TEXTURE_KINDS.includes(kind)) throw new Problem('UNKNOWN_SURFACE_KIND', `Povrch „${kind}“ neznám.`, `Podobné: ${nearest(kind, TEXTURE_KINDS)}. Umí: ${TEXTURE_KINDS.join(', ')}.`);
  const n = o.size ?? 1024, seed = o.seed ?? 1; if (![256, 512, 1024, 2048].includes(n)) throw new Problem('BAD_PARAM', `size ${n} nejde.`, 'Použij 256, 512, 1024 nebo 2048.');
  const k = kinds[kind] ?? { tile: 1, rough: 0.8, bump: 0.6 }, f = paint[kind] ?? ((u, v, s) => { const a = paint.mud!(u, v, s)[0]; return [clamp((a - 0.3) * 1.6), clamp((a - 0.3) * 1.6)]; });
  const base = hex(o.color ?? COLORS[kind]!, 'color'), gap = o.color2 ? hex(o.color2, 'color2') : null, light = new Float32Array(n * n), high = new Float32Array(n * n); let sum = 0;
  for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) { const [a, b] = f(x / n, y / n, seed), i = y * n + x; light[i] = clamp(a); high[i] = clamp(b); sum += lin(light[i]!); } if (y % 64 === 0) { await new Promise((r) => setImmediate(r)); o.signal?.throwIfAborted(); } }
  const gain = kind === 'noise' ? 1 : (n * n) / sum, color = new Uint8Array(n * n * 3), rough = new Uint8Array(n * n * 3), normal = new Uint8Array(n * n * 3), at = (x: number, y: number) => high[((y + n) % n) * n + ((x + n) % n)]!; // průměrná barva obrázku = zadaná barva
  const deep = (k.bump * 0.008 * n) / (2 * k.tile); // výška vzoru v metrech ku velikosti bodu
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, l = lin(light[i]!) * gain, h = high[i]!, m = gap ? clamp((0.34 - h) / 0.2) : 0;
    for (let c = 0; c < 3; c++) color[i * 3 + c] = Math.round(255 * srgb(clamp(base[c]! * l * (1 - m) + (gap ? gap[c]! * m : 0))));
    rough.fill(Math.round(255 * clamp(kind === 'mud' && h < 0.3 ? 0.08 : k.rough + (0.5 - h) * 0.2)), i * 3, i * 3 + 3);
    const dx = (at(x + 1, y) - at(x - 1, y)) * deep, dy = (at(x, y + 1) - at(x, y - 1)) * deep, s = 1 / Math.hypot(dx, dy, 1); normal[i * 3] = Math.round(127.5 + 127.5 * -dx * s); normal[i * 3 + 1] = Math.round(127.5 + 127.5 * dy * s); normal[i * 3 + 2] = Math.round(127.5 + 127.5 * s); } // zelená nahoru, jak chce glTF
  // šev: rozdíl krajních řad proti největšímu rozdílu sousedních řad uvnitř (spára mezi prkny nebo cihlami není šev)
  const diff = (get: (j: number, r: number) => number, r: number, q: number) => { let d = 0; for (let j = 0; j < n; j++) d += Math.abs(get(j, r) - get(j, q)); return d / n; }, row = (j: number, r: number) => light[r * n + j]!, col = (j: number, r: number) => light[j * n + r]!; let seam = 0;
  for (const g of [row, col]) { let top = 0; for (let r = 0; r < n - 1; r++) top = Math.max(top, diff(g, r, r + 1)); seam = Math.max(seam, diff(g, n - 1, 0) / Math.max(top, 0.004)); }
  return { n, tile: k.tile, metal: (k.metalness ?? 0) > 0.5, color, rough, normal, seam };
}

/** 2 × 2 kusy vedle sebe a světlo zleva shora: na obrázku je vidět opakování i hrbolky. */
export function preview(m: Maps, side = 768): Buffer {
  const out = new Uint8Array(side * side * 3), L = [-0.5, 0.55, 0.67], step = (m.n * 2) / side;
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) { const i = ((Math.floor(y * step) % m.n) * m.n + (Math.floor(x * step) % m.n)) * 3, d = Math.max(0, L.reduce((s, v, c) => s + v * (m.normal[i + c]! / 127.5 - 1), 0)), k = 0.35 + 0.97 * d; for (let c = 0; c < 3; c++) out[(y * side + x) * 3 + c] = Math.round(255 * srgb(clamp(lin(m.color[i + c]! / 255) * k))); }
  return png(side, side, out);
}

export async function saveMaps(dir: string, name: string, m: Maps): Promise<{ file: string; bytes: number }[]> {
  await mkdir(dir, { recursive: true }); const out: { file: string; bytes: number }[] = [];
  for (const k of ['color', 'rough', 'normal'] as const) { const file = join(dir, `${name}_${k}.png`), data = png(m.n, m.n, m[k]); await writeFile(file + '.tmp', data); await rename(file + '.tmp', file); out.push({ file, bytes: data.length }); }
  return out;
}
