// Katalog herních systémů. Popis se čte z `meta` v souborech, kód se v serveru nespouští.
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { nearest, plain } from './problem.ts';
import { readLiteral, type Param } from './parts.ts';
import { MODULE, type Project } from './project.ts';

export type System = { name: string; about: string; needs: string[]; params: Record<string, Param & { options?: string[] }>; api: Record<string, string>; error?: string };
export type Element = { area: string; name: string; kind: 'system' | 'card' | 'later' | 'no'; target: string };
const KIT = join(MODULE, 'sablony/hra/systems');

/** Systémy projektu, nebo ty z modulu. Pořadí je od základu hry k doplňkům. */
export async function loadSystems(p?: Project): Promise<System[]> {
  const dir = p && existsSync(join(p.dir, 'systems/game.js')) ? join(p.dir, 'systems') : KIT, out: System[] = [];
  for (const f of await readdir(dir)) {
    if (!/^[a-z]+\.js$/.test(f) || f === 'game.js') continue;
    const src = await readFile(join(dir, f), 'utf8'), s: System = { name: f.slice(0, -3), about: '', needs: [], params: {}, api: {} };
    try { const at = /export\s+const\s+meta\s*=/.exec(src); if (!at) throw new Error('chybí „export const meta“'); Object.assign(s, readLiteral(src, at.index + at[0].length).value, { name: s.name }); } catch (e) { s.error = (e as Error).message; }
    out.push(s);
  }
  const order = ['player', 'camera', 'world', 'hud', 'enemies', 'weapons', 'combat', 'objects', 'items', 'weather', 'things', 'story', 'progress', 'vehicle', 'sound', 'effects', 'figure', 'input', 'save'], rank = (n: string) => (order.indexOf(n) + 99) % 99 || (n === order[0] ? 0 : 98);
  return out.sort((a, b) => rank(a.name) - rank(b.name));
}

let elements: Element[] | null = null;
/** Seznam herních prvků (dvojskok, minimapa, …) a kde je v modulu najít. */
export async function loadElements(): Promise<Element[]> {
  if (elements) return elements;
  const raw = JSON.parse(await readFile(join(KIT, '../prvky.json'), 'utf8')), out: Element[] = [];
  for (const { area, items } of raw.areas) for (const [target, names] of Object.entries<string>(items)) for (const name of names.split(',').map((n) => n.trim())) {
    const [head, rest] = target.split(/:\s*/, 2) as [string, string | undefined];
    out.push({ area, name, kind: head === 'karta' ? 'card' : head === 'později' ? 'later' : head === 'ne' ? 'no' : 'system', target: rest ?? head });
  }
  return (elements = out);
}

const value = (d: Param & { options?: string[] }) => `${JSON.stringify(d.default)}${d.min != null ? ` (${d.min}–${d.max})` : ''} ${d.about ?? ''}`;
const EVENTS = 'kill, damage, death, pickup, score, wave, wavesDone, bossDown, checkpoint, questDone, choice, level, lap, raceDone, night, day, win, lose, restart';

export async function describeSystems(all: System[], query = ''): Promise<string> {
  const q = plain(query.trim()), exact = all.find((s) => s.name === q);
  if (exact) {
    if (exact.error) return `${exact.name}: ${exact.error}\nNEXT: vrať systems/${exact.name}.js přes update_scene restore.`;
    const slot = exact.name === 'camera' ? 'cam' : exact.name, params = Object.entries(exact.params), api = Object.entries(exact.api);
    return `${exact.name}: ${exact.about}\nZapnutí: const { ${exact.name === 'camera' ? 'camera: cam' : exact.name} } = game.setup({ ${exact.name}: {${params.length ? ' … ' : ''}} }); všechny systémy dej do jednoho setup, na pořadí nezáleží.${exact.needs.length ? ` Sám si zapne: ${exact.needs.join(', ')}.` : ''}\n${params.length ? `Parametry:\n${params.map(([k, d]) => `  ${k} = ${value(d)}`).join('\n')}\n` : ''}Funkce (${slot}.…):\n${api.map(([k, v]) => `  ${k}: ${v}`).join('\n')}\nUdálosti: game.on('kill', (e) => { … }); jsou tu ${EVENTS}.\nNEXT: přidej systém do game.setup v index.html na místo „// … hra …“ a zavolej check_scene.`;
  }
  const words = q.split(/[^a-z0-9]+/).filter((w) => w.length > 2), hit = (t: string) => words.some((w) => plain(t).includes(w.length > 5 ? w.slice(0, -2) : w));
  if (words.length) {
    const near = all.filter((s) => hit(`${s.name} ${s.about} ${Object.keys(s.api).join(' ')} ${Object.values(s.api).join(' ')}`)), found = (await loadElements()).filter((e) => hit(e.name)).slice(0, 8);
    if (near.length || found.length) return `${near.map((s) => `- ${s.name}: ${s.about}`).join('\n')}${found.length ? `\n${found.map((e) => `- ${e.name}: ${e.kind === 'system' ? `systém ${e.target}` : e.kind === 'card' ? `karta ${e.target}` : e.kind === 'later' ? `hotové ještě není (${e.target}), napiš to sám` : `neumí, ${e.target}`}`).join('\n')}` : ''}\nNEXT: list_parts query="${near[0]?.name ?? found.find((e) => e.kind === 'system')?.target ?? all[0]!.name}" ukáže parametry a funkce.`.replace(/^\n/, '');
  }
  return `${words.length ? `Na „${query}“ systém není (podobné: ${nearest(q, all.map((s) => s.name), 3)}). ` : ''}Hotové herní systémy, zapínají se jedním voláním const { player, hud } = game.setup({ player: { … }, hud: {} }):\n${all.map((s) => `- ${s.name}: ${s.about}`).join('\n')}\nStav hry: game.win('…'), game.lose('…'), game.addScore(10), game.after(2, () => …), game.on('restart', () => …).\nNEXT: list_parts query="player" ukáže parametry a funkce. Celá ukázka: get_card query="hra-ze-systemu".`;
}
