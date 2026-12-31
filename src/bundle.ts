// Celý projekt v jednom HTML: knihovny, díly, modely i textury uvnitř. Jde otevřít dvojklikem a bez internetu.
// Moduly dostanou v import mapě adresu blob:, soubory se podstrčí přes fetch a src. Kód zůstává čitelný a řádky v chybách sedí.
import { lstat, readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { VENDOR, closure, mentioned, specifiers } from './libraries.ts';
import { Problem } from './problem.ts';

const SKIP = new Set(['node_modules', 'vendor', 'out', 'dist', '__pycache__']), MAX = 80 * 2 ** 20;
const TEXT: Record<string, string> = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.glsl': 'text/plain', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.gltf': 'model/gltf+json' };
const DATA: Record<string, string> = {
  '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.wasm': 'application/wasm', '.hdr': 'application/octet-stream', '.exr': 'application/octet-stream', '.ktx2': 'image/ktx2',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2',
};
type Packed = { type: string; text?: string; data?: string };
type Names = Record<string, string>;

/** Soubor projektu, na který jméno ukazuje, jinak null. Běží tady i v hotové stránce, proto je bez závislostí. */
function target(names: Names, from: string, name: string): string | null {
  let path = name.replace(/[?#].*$/, '');
  if (!/^\.{0,2}\//.test(path)) {
    const key = Object.keys(names).filter((k) => k === path || (k.endsWith('/') && path.startsWith(k))).sort((a, b) => b.length - a.length)[0];
    if (!key) return null;
    path = names[key] + path.slice(key.length); from = '';
    if (/^\w+:/.test(path)) return null;
  }
  const out = path.startsWith('/') ? [] : from.split('/').slice(0, -1);
  for (const s of path.split('/')) if (s === '..') out.pop(); else if (s && s !== '.') out.push(s);
  return out.join('/');
}

/** Běží v hotové stránce dřív než cokoli jiného. */
function boot(names: Names, outside: Names) {
  const files: Record<string, Packed> = JSON.parse(document.getElementById('atelier-files')!.textContent!), base = new URL('.', document.baseURI).href, made: Names = {};
  const bytes = (f: Packed) => (f.text !== undefined ? new TextEncoder().encode(f.text) : Uint8Array.from(atob(f.data!), (c) => c.charCodeAt(0)));
  const url = (p: string) => (made[p] ??= URL.createObjectURL(new Blob([bytes(files[p]!)], { type: files[p]!.type })));
  const find = (u: any) => { try { const h = new URL(u?.url ?? u, base).href.replace(/[?#].*$/, ''), p = h.startsWith(base) ? decodeURIComponent(h.slice(base.length)) : ''; return Object.hasOwn(files, p) ? p : null; } catch { return null; } };
  const real = window.fetch.bind(window);
  window.fetch = async (u: any, o?: any) => { const p = find(u); return p === null ? real(u, o) : new Response(bytes(files[p]!), { headers: { 'content-type': files[p]!.type } }); };
  const open = XMLHttpRequest.prototype.open; // Babylon.js, PlayCanvas a Cesium stahují takhle, ne přes fetch
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, method: string, u: any, ...rest: any[]) { const p = find(u); return (open as any).call(this, method, p === null ? u : url(p), ...rest); };
  for (const C of [HTMLImageElement, HTMLMediaElement, HTMLSourceElement]) {
    const d = Object.getOwnPropertyDescriptor(C.prototype, 'src')!;
    Object.defineProperty(C.prototype, 'src', { ...d, set(v) { const p = find(v); d.set!.call(this, p === null ? v : url(p)); } });
  }
  (window as any).__bundle = {
    at: (from: string) => base + from,
    load: (from: string) => (name: string) => { const p = target(names, from, String(name)); return import(p !== null && Object.hasOwn(files, p) ? '@/' + p : name); },
  };
  const imports: Names = { ...outside };
  for (const p in files) if (files[p]!.type === 'text/javascript') imports['@/' + p] = url(p);
  for (const k in names) { const p = target(names, '', k); if (p !== null && Object.hasOwn(files, p)) imports[k] = url(p); } // knihovna ze sítě si říká o three jménem
  const map = document.createElement('script'); map.type = 'importmap'; map.textContent = JSON.stringify({ imports }); document.currentScript!.after(map);
}

async function projectFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  const walk = async (rel: string) => {
    for (const e of await readdir(join(dir, rel), { withFileTypes: true })) {
      if (e.name.startsWith('.') || e.isSymbolicLink()) continue;
      const p = rel ? `${rel}/${e.name}` : e.name, ext = extname(e.name).toLowerCase();
      if (e.isDirectory()) { if (!SKIP.has(e.name)) await walk(p); } else if (e.isFile() && (TEXT[ext] || DATA[ext])) out.push(p);
    }
  };
  await walk(''); if (existsSync(join(dir, 'src/main.tsx')) && existsSync(join(dir, 'dist/app.js'))) out.push('dist/app.js');
  return out.sort();
}
const size = (n: number) => (n < 2 ** 20 ? `${Math.ceil(n / 1024)} kB` : `${(n / 2 ** 20).toFixed(1)} MB`);
const safe = (code: string) => code.replace(/<\/(script)/gi, '<\\/$1');

export type Bundle = { html: string; files: number; online: string[] };
export async function bundle(dir: string): Promise<Bundle> {
  // Cesium si za běhu bere stovky souborů a pracovní vlákna, do jedné stránky se nevejde: zůstane na síti
  let html = (await readFile(join(dir, 'index.html'), 'utf8')).replaceAll('./vendor/cesium/', 'https://cdn.jsdelivr.net/npm/cesium@1.148.1/');
  const vendor = mentioned(html).files, own = await projectFiles(dir), names: Names = {}, outside: Names = {}, online = new Set<string>(), packed: Record<string, Packed> = {};
  const host = (u: string) => { try { online.add(new URL(u.startsWith('//') ? 'https:' + u : u).host); } catch { /* není adresa */ } };

  html = html.replace(/<script\b[^>]*type\s*=\s*["']importmap["'][^>]*>([\s\S]*?)<\/script>/gi, (_, body) => {
    let map: any; try { map = JSON.parse(body); } catch (e) { throw new Problem('BAD_JSON', `import mapa v index.html nejde přečíst: ${(e as Error).message}`, 'Oprav v ní čárku nebo závorku.'); }
    for (const [k, v] of Object.entries<string>(map.imports ?? {})) if (/^(\w+:|\/\/)/.test(v)) outside[k] = v; else names[k] = v;
    return '';
  });
  const sizes = await Promise.all(own.map(async (f) => [f, (await lstat(join(dir, f))).size] as const)), total = sizes.reduce((s, [, n]) => s + n, 0);
  if (total > MAX) throw new Problem('TOO_BIG', `Projekt má ${size(total)}, do jednoho HTML se vejde nejvýš ${size(MAX)}.`, `Zmenši nebo smaž největší: ${[...sizes].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([f, n]) => `${f} (${size(n)})`).join(', ')}.`);

  const rewrite = (code: string, at: string) => code
    .replace(/(\bfrom\s*|\bimport\s*)(['"])([^'"\n]+)\2/g, (all, word, q, name) => { const f = target(names, at, name); if (f !== null && /\.m?js$/.test(f) && (own.includes(f) || f.startsWith('vendor/'))) return `${word}${q}@/${f}${q}`; for (const k in outside) if (name === k || (k.endsWith('/') && name.startsWith(k))) host(outside[k]!); if (/^https?:/.test(name) && !at.startsWith('vendor/')) host(name); return all; }) // ve vendor/ jsou adresy jen v komentářích
    .replace(/\bimport\s*\(/g, `__bundle.load(${JSON.stringify(at)})(`)
    .replace(/\bimport\.meta\.url\b/g, `__bundle.at(${JSON.stringify(at)})`);
  const add = async (f: string, path: string) => {
    const ext = extname(f).toLowerCase(), body = await readFile(path);
    if (/^\.m?js$/.test(ext)) packed[f] = { type: TEXT[ext]!, text: `${rewrite(body.toString('utf8'), f)}\n//# sourceURL=/${encodeURI(f)}` };
    else packed[f] = TEXT[ext] ? { type: TEXT[ext]!, text: body.toString('utf8') } : { type: DATA[ext]!, data: body.toString('base64') };
  };
  const wanted = specifiers(html);
  for (const f of own) { if (/\.m?js$/.test(f)) wanted.push(...specifiers(await readFile(join(dir, f), 'utf8'))); await add(f, join(dir, f)); }
  if (vendor.length) for (const f of await closure(wanted, vendor)) { const mine = join(dir, 'vendor', f); await add(`vendor/${f}`, existsSync(mine) ? mine : join(VENDOR, f)); }

  // ---------- stránka ----------
  const attribute = (tag: string, name: string) => new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)?.[1];
  const inline = (from: string, name: string) => { const f = target(names, from, name.startsWith('/') || name.startsWith('.') ? name : './' + name), p = f !== null ? packed[f] : undefined; return p ? { f: f!, p } : null; };
  const link = (p: Packed) => `data:${p.type};base64,${p.data ?? Buffer.from(p.text!).toString('base64')}`;
  const css = (code: string, from: string) => code.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/g, (all, _q, name) => { const hit = /^(\w+:|\/\/|#)/.test(name) ? (/^(https?:|\/\/)/.test(name) && host(name), null) : inline(from, name); return hit ? `url("${link(hit.p)}")` : all; });
  html = html
    .replace(/<script\b[^>]*>\s*if \(location\.protocol === 'file:'\)[\s\S]*?<\/script>\s*/g, '') // upozornění šablony, že dvojklik nestačí; tady už stačí
    .replace(/<link\b[^>]*>/gi, (tag) => { const href = attribute(tag, 'href'); if (!href) return tag; if (/^(https?:|\/\/)/.test(href)) { host(href); return tag; } const hit = inline('index.html', href); return !hit ? tag : /stylesheet/i.test(tag) ? `<style>${css(hit.p.text ?? '', hit.f)}</style>` : tag.replace(href, () => link(hit.p)); })
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, (all) => css(all, 'index.html'))
    .replace(/(<script\b[^>]*>)([\s\S]*?)<\/script>/gi, (all, tag, body) => {
      const src = attribute(tag, 'src'), module = /type\s*=\s*["']module["']/i.test(tag);
      if (src === undefined) return module ? `${tag}${rewrite(body, 'index.html')}</script>` : all;
      if (/^(\w+:|\/\/)/.test(src)) { host(src); return all; }
      const hit = inline('index.html', src); if (!hit) return all;
      return module ? `<script type="module">import ${JSON.stringify('@/' + hit.f)};</script>` : `<script>${safe(packed[hit.f]!.text!)}</script>`;
    })
    .replace(/<(?:img|audio|video|source)\b[^>]*>/gi, (tag) => tag.replace(/(\s(?:src|poster)\s*=\s*["'])([^"']+)(["'])/gi, (all, a, name, z) => { const hit = /^(\w+:|\/\/)/.test(name) ? null : inline('index.html', name); return hit ? a + link(hit.p) + z : all; }));
  const start = `<script type="application/json" id="atelier-files">${JSON.stringify(packed).replaceAll('<', '\\u003c')}</script>\n<script>(() => { ${safe(`${target}\n(${boot})(${JSON.stringify(names)}, ${JSON.stringify(outside)});`)} })();</script>\n`;
  const at = html.search(/<script\b/i);
  html = at < 0 ? html : html.slice(0, at) + start + html.slice(at);
  return { html, files: Object.keys(packed).length, online: [...online] };
}
export { size as fileSize };
