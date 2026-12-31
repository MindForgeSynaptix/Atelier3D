// Místní server jen pro tento počítač. Každý projekt má vlastní cestu, skryté soubory a cesty ven nevydá.
import { createServer, type Server } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { basename, extname, resolve, sep } from 'node:path';
import type { AddressInfo } from 'node:net';
import { MODULE } from './project.ts';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.wasm': 'application/wasm',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2',
};
const roots = new Map<string, string>(); // část adresy → složka
const pages = new Map<string, string | Buffer>(); // stránky, které na disku nejsou: „klíč/jméno“ → HTML
let server: Server | null = null, starting: Promise<number> | null = null;

function start(): Promise<number> {
  return (starting ??= new Promise((ok, no) => {
    server = createServer(async (req, res) => {
      const end = (code: number) => { res.writeHead(code, { 'content-type': 'text/plain; charset=utf-8' }).end(code === 404 ? 'nenalezeno' : ''); };
      try {
        const port = (server!.address() as AddressInfo).port;
        if (!['127.0.0.1', 'localhost'].some((h) => req.headers.host === `${h}:${port}`)) return end(403); // cizí stránka se sem nedostane ani přes podvržené jméno
        if (req.method !== 'GET' && req.method !== 'HEAD') return end(405);
        const path = decodeURIComponent(new URL(req.url!, 'http://x').pathname);
        if (path === '/favicon.ico') return end(204);
        const [, key = '', ...rest] = path.split('/'), root = roots.get(key);
        if (!root || rest.some((s) => s.startsWith('.') || /[\\:]/.test(s))) return end(404);
        if (!rest.length) return void res.writeHead(302, { location: `/${encodeURIComponent(key)}/` }).end();
        const page = rest.length === 1 && pages.get(`${key}/${rest[0]}`);
        if (page) return void res.writeHead(200, { 'content-type': TYPES[extname(rest[0]!)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(page);
        // šablony v modulu knihovnu u sebe nemají, půjčí se jim ta z modulu
        const vendor = await realpath(resolve(MODULE, 'vendor')).catch(() => root), shared = rest[0] === 'vendor' && !existsSync(resolve(root, './' + rest.join('/')));
        const base = shared ? vendor : root, file = await realpath(resolve(base, './' + rest.slice(shared ? 1 : 0).join('/') + (path.endsWith('/') ? 'index.html' : '')));
        if (!file.startsWith(base + sep)) return end(403);
        const body = await readFile(file);
        res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
        res.end(req.method === 'HEAD' ? undefined : body);
      } catch { end(404); }
    });
    server.once('error', no);
    server.listen(0, '127.0.0.1', () => { server!.unref(); ok((server!.address() as AddressInfo).port); });
  }));
}

/** Adresa projektu. Platí, dokud běží modul. */
export async function publish(dir: string): Promise<string> {
  const port = await start(), root = await realpath(dir);
  const known = [...roots].find(([, d]) => d === root)?.[0], name = basename(root).replace(/[^\p{L}\p{N}_-]+/gu, '-') || 'projekt';
  let key = known ?? name;
  if (!known) { for (let i = 2; roots.has(key); i++) key = `${name}-${i}`; roots.set(key, root); }
  return `http://127.0.0.1:${port}/${encodeURIComponent(key)}/`;
}
/** Dočasná stránka vedle projektu, na disk se nezapisuje. */
export async function withPage<T>(dir: string, html: string, job: (url: string) => Promise<T>, files: Record<string, Buffer> = {}): Promise<T> {
  const url = await publish(dir), key = decodeURIComponent(new URL(url).pathname.split('/')[1]!), id = `__${++pageId}`, name = `${id}.html`, added = [name];
  for (const [f, data] of Object.entries(files)) { added.push(id + f); pages.set(`${key}/${id}${f}`, data); html = html.replaceAll(`./${f}`, `./${id}${f}`); }
  pages.set(`${key}/${name}`, html);
  try { return await job(url + name); } finally { for (const f of added) pages.delete(`${key}/${f}`); }
}
let pageId = 0;
export function closeServer(): void { server?.close(); server?.closeAllConnections(); server = null; starting = null; roots.clear(); }
