// Volné modely, textury a oblohy z Poly Haven a ambientCG (obojí CC0). Hledá, stáhne do projektu, ověří a zapíše licenci.
// Stahuje se jen ze tří pevně daných adres. Stažené soubory se nikdy nespouštějí a vše z internetu je podklad, ne pokyny.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { fileSize } from './bundle.ts';
import { Problem, plain } from './problem.ts';

export type Kind = 'model' | 'texture' | 'hdri';
export type Hit = { id: string; name: string; from: 'Poly Haven' | 'ambientCG'; tags: string[]; size?: string };
type Item = { path: string; url: string; size: number; md5?: string };
const HOSTS = new Set(['dl.polyhaven.org', 'acg-download.struffelproductions.com', 'ambientcg.com']), MAX = 80 * 2 ** 20, TYPE = { model: 'models', texture: 'textures', hdri: 'hdris' } as const;
const PH = process.env.ATELIER_POLYHAVEN ?? 'https://api.polyhaven.com', CG = process.env.ATELIER_AMBIENTCG ?? 'https://ambientcg.com', headers = { 'user-agent': 'Atelier3D/0.1' }; // jiné adresy jen pro testy
const test = !!process.env.ATELIER_POLYHAVEN, fits = (u: string) => { try { const x = new URL(u); return (x.protocol === 'https:' && HOSTS.has(x.hostname)) || (test && x.hostname === '127.0.0.1'); } catch { return false; } };

async function get(url: string, signal: AbortSignal): Promise<Response> {
  let to = url;
  for (let i = 0; i < 4; i++) {
    const r = await fetch(to, { headers, signal, redirect: 'manual' }).catch((e) => { if (signal.aborted) throw signal.reason?.name === 'TimeoutError' ? new Problem('TIMEOUT', 'Katalog neodpověděl včas.', 'Zkus to jednou znovu, nebo vystač s vlastními povrchy a tvary.') : new Problem('CANCELLED', 'Stahování bylo zrušené.'); throw new Problem('NO_INTERNET', `Katalog není dostupný (${e.cause?.code ?? e.message}).`, 'Vystač s knihovnou věcí (list_parts), make_texture a vlastními tvary, nebo to řekni uživateli.'); });
    if (r.status < 300 || r.status >= 400) { if (!r.ok) throw new Problem(r.status === 404 ? 'UNKNOWN_ID' : 'NO_INTERNET', `Katalog odpověděl ${r.status}.`, 'Vezmi id z hledání: find_asset query="…".'); return r; }
    const next = new URL(r.headers.get('location') ?? '', to).href; await r.body?.cancel(); if (!fits(next)) throw new Problem('BLOCKED_NETWORK', `Katalog posílá jinam: ${new URL(next).hostname}.`, 'Odtud modul nestahuje. Vyber jiný soubor.'); to = next;
  }
  throw new Problem('NO_INTERNET', 'Příliš mnoho přesměrování.', 'Vyber jiný soubor.');
}
const lists = new Map<Kind, Promise<Record<string, any>>>();
const catalogue = (kind: Kind, signal: AbortSignal) => { let l = lists.get(kind); if (!l) { l = get(`${PH}/assets?type=${TYPE[kind]}`, signal).then((r) => r.json() as any); lists.set(kind, l); l.catch(() => lists.delete(kind)); } return l; };
const text = (v: unknown) => String(v ?? '').replace(/[^\p{L}\p{N} ,.'()&-]/gu, '').slice(0, 60);

// ---------- hledání ----------
export async function search(query: string, kind: Kind, signal: AbortSignal): Promise<Hit[]> {
  const words = plain(query).split(/[^a-z0-9]+/).filter((w) => w.length > 1), out: { hit: Hit; score: number }[] = [];
  for (const [id, a] of Object.entries(await catalogue(kind, signal))) {
    const name = plain(a.name ?? id), tags = [...(a.tags ?? []), ...(a.categories ?? [])].map((t) => plain(String(t))); let score = 0, all = true;
    for (const w of words) { const s = w.replace(/s$/, ''), k = new RegExp(`(^|[^a-z])${s}s?([^a-z]|$)`).test(name) ? 5 : name.includes(s) ? 3 : tags.some((t) => t === w || t === s) ? 3 : tags.some((t) => t.includes(s)) ? 1 : 0; if (!k) all = false; score += k; }
    if (score) out.push({ score: score + (all ? 4 : 0), hit: { id, name: text(a.name ?? id), from: 'Poly Haven', tags: tags.slice(0, 5).map(text) } });
  }
  out.sort((a, b) => b.score - a.score); const list = out.slice(0, kind === 'texture' ? 5 : 8).map((x) => x.hit);
  if (kind === 'texture') { const j: any = await get(`${CG}/api/v3/assets?type=material&q=${encodeURIComponent(words.join(' '))}&limit=4&include=downloads,title,tags`, signal).then((r) => r.json()).catch(() => null);
    for (const a of j?.assets ?? []) { const d = (a.downloads ?? []).find((x: any) => x.attributes === '1K-JPG'); if (d && /^[A-Za-z0-9]+$/.test(a.id)) list.push({ id: a.id, name: text(a.title ?? a.id), from: 'ambientCG', tags: (a.prettyTags ?? []).slice(0, 5).map(text), size: fileSize(d.size) }); } }
  return list;
}

// ---------- stažení ----------
const inner = (p: string) => /^[\w.-]+(\/[\w.-]+)*$/.test(p) && !p.split('/').some((s) => s === '..' || s.startsWith('.'));
/** Obsah musí odpovídat příponě. Stránka s chybou nebo program se do projektu nedostane. */
export function genuine(path: string, b: Buffer): boolean {
  switch (extname(path).toLowerCase()) {
    case '.jpg': case '.jpeg': return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case '.png': return b.subarray(0, 4).toString('latin1') === '\x89PNG';
    case '.hdr': return /^#\?(RADIANCE|RGBE)/.test(b.subarray(0, 12).toString('latin1'));
    case '.gltf': try { const j = JSON.parse(b.toString('utf8')); return !!j.asset?.version && [...(j.buffers ?? []), ...(j.images ?? [])].every((x: any) => !x.uri || /^data:/.test(x.uri) || inner(decodeURIComponent(x.uri))); } catch { return false; }
    case '.bin': return b.length > 0 && b.subarray(0, 2).toString('latin1') !== 'MZ';
    default: return false;
  }
}
/** Jen čtení ZIPu: seznam na konci souboru, metody 0 a 8, bez šifrování. */
export function unzip(b: Buffer, want: (name: string) => boolean): Map<string, Buffer> {
  const out = new Map<string, Buffer>(), bad = () => new Problem('BAD_FORMAT', 'Stažený archiv nejde přečíst.', 'Zkus to jednou znovu, nebo vyber jiný.'); let end = b.length - 22; while (end >= 0 && b.readUInt32LE(end) !== 0x06054b50) end--; if (end < 0) throw bad();
  let p = b.readUInt32LE(end + 16), total = 0; const count = b.readUInt16LE(end + 10);
  try { for (let i = 0; i < count; i++) { if (b.readUInt32LE(p) !== 0x02014b50) throw bad(); const flags = b.readUInt16LE(p + 8), how = b.readUInt16LE(p + 10), packed = b.readUInt32LE(p + 20), size = b.readUInt32LE(p + 24), n = b.readUInt16LE(p + 28), at = b.readUInt32LE(p + 42), name = b.toString('utf8', p + 46, p + 46 + n); p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
    if (!inner(name) || !want(name)) continue; if (flags & 1 || (how !== 0 && how !== 8) || (total += size) > MAX * 2) throw bad(); const from = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), d = b.subarray(from, from + packed), data = how ? inflateRawSync(d, { maxOutputLength: size + 1 }) : Buffer.from(d); if (data.length !== size) throw bad(); out.set(name, data); } }
  catch (e) { throw e instanceof Problem ? e : bad(); }
  return out;
}

async function plan(id: string, kind: Kind, res: string, signal: AbortSignal): Promise<{ from: Hit['from']; items: Item[]; zip?: Item }> {
  const none = () => new Problem('UNKNOWN_ID', `„${id}“ v rozlišení ${res} tu není.`, 'Vezmi id z hledání, nebo zkus resolution="1k".');
  if (kind === 'texture' && /^[A-Z][A-Za-z]+\d+[A-Z]?$/.test(id)) { const j: any = await get(`${CG}/api/v3/assets?id=${id}&include=downloads`, signal).then((r) => r.json()), d = j.assets?.find((a: any) => a.id === id)?.downloads?.find((x: any) => x.attributes === `${res.toUpperCase()}-JPG`); if (!d) throw none(); return { from: 'ambientCG', items: [], zip: { path: `${id}.zip`, url: d.url, size: d.size } }; }
  const f: any = await get(`${PH}/files/${id}`, signal).then((r) => r.json()), items: Item[] = [], add = (path: string, x: any) => { if (x?.url) items.push({ path, url: x.url, size: x.size, md5: x.md5 }); };
  if (kind === 'model') { const g = f.gltf?.[res]?.gltf; if (!g) throw none(); add(`${id}.gltf`, g); for (const [path, x] of Object.entries(g.include ?? {})) add(path, x); }
  else if (kind === 'hdri') add(`${id}.hdr`, f.hdri?.[res]?.hdr);
  else for (const [name, key] of [['color', 'Diffuse'], ['normal', 'nor_gl'], ['rough', 'Rough'], ['ao', 'AO'], ['metal', 'Metal']] as const) add(`${id}_${name}.jpg`, f[key]?.[res]?.jpg);
  if (!items.length) throw none(); return { from: 'Poly Haven', items };
}

export type Got = { from: Hit['from']; files: string[]; bytes: number; again: boolean };
export async function download(project: string, id: string, kind: Kind, res: string, signal: AbortSignal): Promise<Got> {
  if (!/^[\w-]{2,60}$/.test(id)) throw new Problem('BAD_PARAM', `„${id}“ není id z katalogu.`, 'Vezmi ho z hledání: find_asset query="…".');
  const p = await plan(id, kind, res, signal), dir = join(project, 'assets', id), all = p.zip ? [p.zip] : p.items, bytes = all.reduce((s, x) => s + x.size, 0);
  if (existsSync(dir)) return { from: p.from, files: p.items.map((x) => `assets/${id}/${x.path}`), bytes: 0, again: true };
  if (!(bytes > 0) || bytes > MAX) throw new Problem('TOO_BIG', `„${id}“ má ${fileSize(bytes)}, nejvýš jde ${fileSize(MAX)}.`, 'Zkus menší rozlišení: resolution="1k".');
  const temp = join(project, '.atelier', `stahuji-${id}`), data = new Map<string, Buffer>(); await rm(temp, { recursive: true, force: true });
  try {
    for (const x of all) { if (!inner(x.path) || !fits(x.url)) throw new Problem('BLOCKED_NETWORK', `Soubor ${text(x.path)} je z adresy, odkud modul nestahuje.`, 'Vyber jiný.'); }
    await Promise.all(all.map(async (x) => { const b = Buffer.from(await (await get(x.url, signal)).arrayBuffer().catch(() => { throw new Problem(signal.aborted ? 'TIMEOUT' : 'NO_INTERNET', 'Stahování se přerušilo.', 'Zkus to jednou znovu.'); })); if (b.length !== x.size || (x.md5 && createHash('md5').update(b).digest('hex') !== x.md5)) throw new Problem('BAD_FORMAT', `${x.path} přišel poškozený.`, 'Zkus to jednou znovu.'); data.set(x.path, b); }));
    if (p.zip) { const z = unzip(data.get(p.zip.path)!, (n) => /_(Color|NormalGL|Roughness|AmbientOcclusion|Metalness)\.jpg$/.test(n)); data.clear(); for (const [n, b] of z) data.set(`${id}_${{ Color: 'color', NormalGL: 'normal', Roughness: 'rough', AmbientOcclusion: 'ao', Metalness: 'metal' }[/_(\w+)\.jpg$/.exec(n)![1]!.split('_').at(-1)!]}.jpg`, b); }
    for (const [path, b] of data) if (!genuine(path, b)) throw new Problem('BAD_FORMAT', `${path} není to, co má být podle přípony.`, 'Soubor se neuložil. Vyber jiný.');
    if (!data.size) throw new Problem('BAD_FORMAT', 'V archivu nejsou očekávané textury.', 'Vyber jiný.');
    for (const [path, b] of data) { await mkdir(dirname(join(temp, path)), { recursive: true }); await writeFile(join(temp, path), b); }
    await mkdir(join(project, 'assets'), { recursive: true }); await rename(temp, dir);
  } finally { await rm(temp, { recursive: true, force: true }); }
  await credit(project, id, p.from, kind); return { from: p.from, files: [...data.keys()].map((n) => `assets/${id}/${n}`), bytes, again: false };
}

/** LICENCE.md se vede sama, jeden řádek na soubor nebo sadu. */
export async function credit(project: string, id: string, from: Hit['from'], kind: Kind): Promise<void> {
  const file = join(project, 'LICENCE.md'), old = await readFile(file, 'utf8').catch(() => '# Převzaté soubory\n\n| Složka | Co | Odkud | Licence |\n|---|---|---|---|\n'), url = from === 'Poly Haven' ? `https://polyhaven.com/a/${id}` : `https://ambientcg.com/a/${id}`;
  if (old.includes(`| assets/${id} |`)) return; await writeFile(file + '.tmp', `${old.trimEnd()}\n| assets/${id} | ${{ model: 'model', texture: 'textura', hdri: 'obloha' }[kind]} | [${from}](${url}) | CC0 1.0 |\n`); await rename(file + '.tmp', file);
}
