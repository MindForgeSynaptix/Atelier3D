// Katalog dílů. `meta` se čte jako text, kód dílu se v serveru NIKDY nespouští: může ho psát model.
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Problem, nearest, plain } from './problem.ts';
import { MODULE, type Project } from './project.ts';

export type Param = { default: any; min?: number; max?: number; about?: string };
export type Part = { name: string; about: string; params: Record<string, Param>; surface: boolean; own: boolean; error?: string };

/** Přečte jednoduchý zápis hodnoty v JavaScriptu (objekty, pole, texty, čísla). Výrazy a volání odmítne. */
export function readLiteral(src: string, start = 0): { value: any; end: number } {
  let i = start;
  const bad = (what: string): never => { throw new Error(`řádek ${src.slice(0, i).split('\n').length}: ${what}`); };
  const skip = () => {
    for (;;) {
      while (/\s/.test(src[i] ?? '')) i++;
      if (src.startsWith('//', i)) { while (i < src.length && src[i] !== '\n') i++; }
      else if (src.startsWith('/*', i)) { const e = src.indexOf('*/', i); if (e < 0) bad('neukončený komentář'); i = e + 2; }
      else return;
    }
  };
  const text = () => {
    const q = src[i++]!; let out = '';
    for (;;) {
      const c = src[i++];
      if (c === undefined || (c === '\n' && q !== '`')) bad('neukončený text');
      if (c === q) return out;
      if (q === '`' && c === '$' && src[i] === '{') bad('v textu nesmí být ${…}');
      if (c !== '\\') { out += c; continue; }
      const e = src[i++]!;
      if (e === 'u' || e === 'x') { const hex = /^(?:\{([0-9a-f]+)\}|([0-9a-f]{4}))/i.exec(e === 'u' ? src.slice(i) : '00' + src.slice(i)); if (!hex) bad('neplatný znak'); i += hex![0].length - (e === 'x' ? 2 : 0); out += String.fromCodePoint(parseInt(hex![1] ?? hex![2]!, 16)); }
      else out += ({ n: '\n', t: '\t', r: '\r', '\n': '' } as Record<string, string>)[e] ?? e;
    }
  };
  const value = (depth: number): any => {
    if (depth > 12) bad('příliš zanořené');
    skip(); const c = src[i] ?? '';
    if (c === '"' || c === "'" || c === '`') return text();
    if (c === '[') { i++; const out: any[] = []; for (;;) { skip(); if (src[i] === ']') { i++; return out; } out.push(value(depth + 1)); skip(); if (src[i] === ',') i++; else if (src[i] !== ']') bad('v poli chybí čárka'); } }
    if (c === '{') {
      i++; const out: Record<string, any> = {};
      for (;;) {
        skip(); if (src[i] === '}') { i++; return out; }
        const word = /^[\p{L}_$][\p{L}\p{N}_$]*/u.exec(src.slice(i, i + 80)), key = /["']/.test(src[i] ?? '') ? text() : word ? ((i += word[0].length), word[0]) : bad('čekal jsem jméno');
        skip(); if (src[i++] !== ':') bad(`za „${key}“ chybí dvojtečka`);
        const v = value(depth + 1); if (key !== '__proto__') out[key as string] = v;
        skip(); if (src[i] === ',') i++; else if (src[i] !== '}') bad('chybí čárka');
      }
    }
    const n = /^[-+]?(?:0x[0-9a-f]+|(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/i.exec(src.slice(i, i + 40));
    if (n) { i += n[0].length; return n[0][0] === '-' ? -Number(n[0].slice(1)) : Number(n[0].replace('+', '')); }
    const w = /^(true|false|null|undefined)\b/.exec(src.slice(i, i + 12));
    if (w) { i += w[0].length; return { true: true, false: false, null: null, undefined: undefined }[w[0]]; }
    return bad(`„${src.slice(i, i + 24).split('\n')[0]}“ není hodnota; v meta smí být jen čísla, texty, pole a objekty`);
  };
  const v = value(0);
  return { value: v, end: i };
}

export function readPart(name: string, src: string, own: boolean): Part {
  const part: Part = { name, about: '', params: {}, surface: /\bheightAt\b\s*[:(,}]/.test(src) && !/\bplace\s*:/.test(src), own };
  try {
    const at = /export\s+const\s+meta\s*=/.exec(src);
    if (!at) throw new Error('chybí „export const meta = { … }“');
    if (!/export\s+(?:async\s+)?(?:function\s+create\b|const\s+create\b)/.test(src)) throw new Error('chybí „export function create(THREE, p, rng)“');
    const meta = readLiteral(src, at.index + at[0].length).value;
    if (!meta || typeof meta !== 'object' || !meta.params || typeof meta.params !== 'object') throw new Error('meta nemá params: { … }');
    for (const [k, d] of Object.entries<any>(meta.params)) if (!d || typeof d !== 'object' || !('default' in d)) throw new Error(`parametr „${k}“ nemá default`);
    if (meta.name && meta.name !== name) throw new Error(`meta.name je „${meta.name}“, soubor se ale jmenuje ${name}.js`);
    part.about = String(meta.about ?? ''); part.params = meta.params;
  } catch (e) { part.error = (e as Error).message; }
  return part;
}

/** Díly projektu, nebo stavebnice, když projekt žádné nemá. */
export async function loadParts(p?: Project): Promise<Part[]> {
  const kit = join(MODULE, 'sablony/threejs/parts'), dir = p && existsSync(join(p.dir, 'parts')) ? join(p.dir, 'parts') : kit, stock = new Set(await readdir(kit)), out: Part[] = [];
  for (const f of (await readdir(dir)).sort()) if (/^[a-z0-9-]+\.js$/.test(f)) out.push(readPart(f.slice(0, -3), await readFile(join(dir, f), 'utf8'), !stock.has(f)));
  return out.sort((a, b) => Number(b.own) - Number(a.own)); // vlastní díly první
}

const short = (d: Param) => `${JSON.stringify(d.default)}${d.min != null || d.max != null ? ` (${d.min ?? '…'}–${d.max ?? '…'})` : ''}${d.about ? ` ${d.about}` : ''}`;

export function describeParts(parts: Part[], query = '', things = ''): string {
  const q = plain(query.trim()), exact = parts.find((x) => x.name === q);
  if (exact) {
    if (exact.error) return `${exact.name}: BAD_PART, ${exact.error}\nNEXT: oprav parts/${exact.name}.js.`;
    const sample = Object.fromEntries(Object.entries(exact.params).filter(([, d]) => typeof d.default === 'number').slice(0, 2).map(([k, d]) => [k, d.default]));
    const item = { id: exact.name, part: exact.name, ...(exact.surface ? {} : { on: 'zem', at: [0, 0] }), params: sample };
    return `${exact.name}: ${exact.about}${exact.surface ? ' Je to povrch, jiné věci na něj jdou posadit přes "on".' : ''}\n${Object.entries(exact.params).map(([k, d]) => `  ${k} = ${short(d)}`).join('\n')}\nPříklad pro update_scene: "set": [${JSON.stringify(item)}]\nNEXT: přidej ho přes update_scene.`;
  }
  const words = q.split(/[^a-z0-9]+/).filter((w) => w.length > 2).map((w) => w.slice(0, Math.max(3, w.length - 2)));
  const hits = words.length ? parts.filter((x) => words.some((w) => plain(`${x.name} ${x.about}`).includes(w))) : parts, list = hits.length ? hits : parts;
  if (things) return `${things}\nPříklad pro update_scene: "set": [{"id":"porost","part":"thing","on":"zem","at":[4,-3],"params":{"kind":"dub"}}], víc kusů přes "scatter".${hits.length ? `\nDíly: ${hits.map((x) => x.name).join(', ')}.` : ''}\nNEXT: přidej to přes update_scene. Všechna jména: list_parts query="thing".`;
  const lines = list.map((x) => (x.error ? `- ${x.name}: BAD_PART, ${x.error}` : `- ${x.name}${x.own ? ' (vlastní)' : ''}: ${x.about} [${Object.keys(x.params).join(', ')}]`));
  return `${q && !hits.length ? `Na „${query}“ díl není, tohle je celý katalog. ` : ''}Dílů: ${list.length}. Jsou hlavně na okolí, hlavní věc scény napiš sám.\n${lines.join('\n')}\nNEXT: list_parts query="${list[0]?.name ?? 'terrain'}" ukáže rozsahy a příklad. Když díl chybí: get_card query="vlastni-dil".`;
}

export const needPart = (parts: Part[], name: string, id: string): Part => {
  const p = parts.find((x) => x.name === name);
  if (!p) throw new Problem('UNKNOWN_PART', `${id}: díl „${name}“ neexistuje.`, `Podobné: ${nearest(name, parts.map((x) => x.name))}. Vlastní díl: get_card query="vlastni-dil".`);
  if (p.error) throw new Problem('BAD_PART', `${id}: díl „${name}“ nejde použít: ${p.error}.`, `Oprav parts/${name}.js.`);
  return p;
};
