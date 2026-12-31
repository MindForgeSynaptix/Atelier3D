// Karty s postupy. Tytéž soubory čte člověk i model.
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { plain, typos } from './problem.ts';
import { MODULE } from './project.ts';

type Card = { id: string; about: string; when: string; body: string };
let cache: Card[] | null = null;

export async function loadCards(): Promise<Card[]> {
  if (cache) return cache;
  const out: Card[] = [];
  for (const d of ['pravidla', 'recepty', 'enginy']) for (const f of (await readdir(join(MODULE, d))).sort()) {
    if (!f.endsWith('.md')) continue;
    const text = await readFile(join(MODULE, d, f), 'utf8'), get = (k: string) => new RegExp(`^${k}: *(.+)$`, 'm').exec(text)?.[1]?.trim() ?? '';
    out.push({ id: get('id'), about: get('about'), when: get('when'), body: text.replace(/^---[\s\S]*?---\r?\n/, '') });
  }
  return (cache = out);
}

function finish(c: Card): string {
  const body = c.id === 'zastarale-api' ? c.body.split('\n## ').filter((s, i) => !i || /^three/.test(s)).join('\n## ') : c.body;
  return body.trim();
}

export async function findCard(query: string): Promise<string> {
  const all = await loadCards(), q = query.trim(), p = plain(q);
  if (/^[A-Z][A-Z_]{3,}$/.test(q)) {
    const rows = all.find((c) => c.id === 'caste-chyby')!.body.split('\n').filter((l) => l.includes(`\`${q}\``));
    return rows.length ? `${rows.join('\n')}\nNEXT: oprav to a zavolej check_scene.` : `Kód ${q} v kartách není.\nNEXT: řiď se radou, která u něj stála, nebo hledej slovy: get_card query="osvetleni".`;
  }
  const exact = all.find((c) => c.id === p) ?? (p.length > 4 ? all.find((c) => typos(c.id, p) <= 2) : undefined);
  if (exact) return finish(exact);
  const terms = p.split(/[^a-z0-9_]+/).filter((w) => w.length > 2 || w === 'vr' || w === 'uv');
  const score = (c: Card) => {
    const split = (t: string) => plain(t).split(/[^a-z0-9_]+/), id = split(c.id), when = split(c.when), words = [...id, ...when];
    const has = (list: string[], stem: string) => list.some((x) => x.startsWith(stem)); // od začátku slova, jinak „strom“ najde „ostrov“
    return terms.reduce((s, w) => {
      const stem = w.slice(0, Math.max(4, w.length - 2)), close = w.length > 4 && words.some((x) => Math.abs(x.length - w.length) < 3 && typos(x, w) <= (w.length > 7 ? 2 : 1));
      return s + (has(id, stem) ? 5 : 0) + (has(when, stem) ? 3 : 0) + (plain(c.about).includes(stem) ? 1 : 0) + (close ? 3 : 0);
    }, 0);
  };
  const found = all.map((c) => [score(c), c] as const).filter(([s]) => s).sort((a, b) => b[0] - a[0]).slice(0, 5);
  if (found[0] && (!found[1] || found[0][0] >= found[1][0] * 1.6)) return `Karta: ${found[0][1].id}\n\n${finish(found[0][1])}`;
  if (found[0]) return `${found.map(([, c]) => `- ${c.id}: ${c.about}`).join('\n')}\nNEXT: get_card query="${found[0][1].id}"`;
  return `Na „${q}“ karta není. Jsou tu:\n${all.map((c) => c.id).join(', ')}\nNEXT: get_card query="<id>"`;
}
