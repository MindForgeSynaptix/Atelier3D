// Změny ve scene.json. Vše se ověří ještě před zápisem; chybný návrh se nezapíše ani zčásti.
import { Problem, nearest } from './problem.ts';
import { needPart, type Part } from './parts.ts';
import { checkThing } from './things.ts';

export const LIGHTS = ['day', 'golden', 'dawn', 'overcast', 'night', 'studio'], SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export type Patch = { set?: any[]; remove?: string[]; title?: any; light?: any; season?: any; camera?: any; fog?: any; bloom?: any; sky?: any };
export const ITEM = ['id', 'part', 'on', 'at', 'params', 'scatter', 'seed', 'rotate', 'scale', 'sink', 'float'];
const SCATTER = ['count', 'gap', 'inside', 'center', 'height', 'slope', 'scale', 'avoid', 'seed'];

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** Malý model občas pošle číslo jako text. Převést ho je bezpečné a ušetří jedno kolo. */
const num = (v: unknown): unknown => (typeof v === 'string' && /^\s*-?\d+(\.\d+)?\s*$/.test(v) ? Number(v) : v);
const say = (v: unknown) => (JSON.stringify(v) ?? 'nic').slice(0, 60);

function numbers(v: unknown, sizes: number[], where: string, hint: string): number[] {
  const a = Array.isArray(v) ? v.map(num) : null;
  if (!a || !sizes.includes(a.length) || !a.every(isNum)) throw new Problem('BAD_PARAM', `${where} musí být pole ${sizes.join(' nebo ')} čísel, přišlo ${say(v)}.`, hint);
  return a as number[];
}
function number(v: unknown, where: string, min = -Infinity, max = Infinity): number {
  const n = num(v);
  if (!isNum(n) || n < min || n > max) throw new Problem('BAD_PARAM', `${where} musí být číslo${min > -Infinity ? ` ${min}–${max}` : ''}, přišlo ${say(v)}.`, 'Pošli číslo bez jednotek a uvozovek.');
  return n;
}
function only(o: any, keys: string[], where: string, code = 'UNKNOWN_PARAM'): void {
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Problem('BAD_PARAM', `${where} musí být objekt, přišlo ${say(o)}.`);
  for (const k of Object.keys(o)) if (!keys.includes(k)) throw new Problem(code, `${where}: „${k}“ neznám.`, `Umí: ${nearest(k, keys, 12)}.`);
}
const COLOR = /^(#([0-9a-f]{3}|[0-9a-f]{6})|[a-z]+)$/i;

function params(item: any, part: Part, notes: string[]): any {
  const out: Record<string, unknown> = {};
  for (const [k, raw] of Object.entries<any>(item.params ?? {})) {
    const d = part.params[k];
    if (!d) throw new Problem('UNKNOWN_PARAM', `${item.id}: díl „${part.name}“ nemá parametr „${k}“.`, `Umí: ${nearest(k, Object.keys(part.params), 20)}.`);
    let v = raw;
    if (typeof d.default === 'number') {
      const n = num(raw); if (!isNum(n)) throw new Problem('BAD_PARAM', `${item.id}: „${k}“ musí být číslo, přišlo ${say(raw)}.`, `Rozsah ${d.min ?? '…'}–${d.max ?? '…'}, výchozí ${d.default}.`);
      v = Math.min(d.max ?? Infinity, Math.max(d.min ?? -Infinity, n));
      if (v !== n) notes.push(`PARAM_CLAMPED ${item.id}.${k}: ${n} → ${v} (rozsah ${d.min}–${d.max})`);
    } else if (typeof d.default === 'string') {
      if (typeof raw !== 'string') throw new Problem('BAD_PARAM', `${item.id}: „${k}“ musí být text, přišlo ${say(raw)}.`, `Třeba ${say(d.default)}.`);
      if ((raw[0] === '#' || d.default[0] === '#') && !COLOR.test(raw)) throw new Problem('BAD_PARAM', `${item.id}: „${k}“ není barva: ${say(raw)}.`, `Piš ji jako ${say(d.default)}.`);
    } else if (Array.isArray(d.default) !== Array.isArray(raw) || typeof raw !== typeof d.default) throw new Problem('BAD_PARAM', `${item.id}: „${k}“ má jiný typ, přišlo ${say(raw)}.`, `Třeba ${say(d.default)}.`);
    out[k] = v;
  }
  return out;
}

function scatter(s: any, id: string): any {
  only(s, SCATTER, `${id}.scatter`);
  const out = { ...s }, w = (k: string) => `${id}.scatter.${k}`;
  if (s.count === undefined) throw new Problem('BAD_PARAM', `${w('count')} chybí.`, 'Kolik kusů? Třeba "count": 40.');
  out.count = Math.round(number(s.count, w('count'), 1, 5000));
  for (const [k, min, max] of [['gap', 0, 1000], ['inside', 0.01, 10000], ['slope', 0, 100], ['seed', 0, 4294967295]] as const) if (s[k] !== undefined) out[k] = number(s[k], w(k), min, max);
  if (s.center !== undefined) out.center = numbers(s.center, [2], w('center'), 'Střed rozmístění [x, z].');
  if (s.height !== undefined) out.height = numbers(s.height, [2], w('height'), 'Výšky terénu, kde smí růst: [od, do].');
  if (s.scale !== undefined) out.scale = isNum(num(s.scale)) ? [num(s.scale), num(s.scale)] : numbers(s.scale, [2], w('scale'), 'Nejmenší a největší zvětšení, třeba [0.8, 1.2].');
  if (s.avoid !== undefined) {
    const list = Array.isArray(s.avoid) && s.avoid.length && !Array.isArray(s.avoid[0]) ? [s.avoid] : s.avoid;
    if (!Array.isArray(list)) throw new Problem('BAD_PARAM', `${w('avoid')} musí být pole kruhů.`, 'Třeba [[0, 0, 6]] = kruh se středem 0, 0 a poloměrem 6.');
    out.avoid = list.map((a: unknown) => numbers(a, [3], w('avoid'), 'Každý kruh je [x, z, poloměr].'));
  }
  return out;
}

function checkItem(raw: any, parts: Part[], notes: string[]): any {
  const id = raw.id, part = needPart(parts, raw.part, id), item = { ...raw };
  // parametr dílu napsaný vedle místo do params: záměr je jasný
  for (const k of Object.keys(item)) if (!ITEM.includes(k) && k in part.params) { item.params = { ...item.params, [k]: item[k] }; delete item[k]; notes.push(`${id}: „${k}“ patří do params, přesunul jsem ho tam`); }
  only(item, ITEM, id);
  if (item.params !== undefined) { only(item.params, Object.keys(item.params), `${id}.params`); item.params = params(item, part, notes); if (!part.own) checkThing(id, part.name, item.params); }
  if (item.on !== undefined && typeof item.on !== 'string') throw new Problem('BAD_PARAM', `${id}: „on“ musí být id povrchu, přišlo ${say(item.on)}.`);
  if (item.at !== undefined) {
    item.at = numbers(item.at, [2, 3], `${id}.at`, item.on ? 'Na povrchu [x, z].' : 'Volná poloha [x, y, z] v metrech.');
    if (!item.on && item.at.length === 2) item.at = [item.at[0], 0, item.at[1]];
  }
  if (item.scatter !== undefined) item.scatter = scatter(item.scatter, id);
  for (const [k, min, max] of [['rotate', -3600, 3600], ['scale', 0.001, 1000], ['sink', -100, 100], ['seed', 0, 4294967295]] as const) if (item[k] !== undefined) item[k] = number(item[k], `${id}.${k}`, min, max);
  if (item.float !== undefined && typeof item.float !== 'boolean') throw new Problem('BAD_PARAM', `${id}: „float“ musí být true nebo false.`);
  return item;
}

/** null maže pole, params a scatter se slučují po klíčích, zbytek se přepíše. */
function merge(old: any, change: any): any {
  const out = { ...old };
  if (old && change.part && change.part !== old.part) delete out.params; // jiný díl má jiné parametry
  for (const [k, v] of Object.entries<any>(change)) {
    if (v === null) delete out[k];
    else if ((k === 'params' || k === 'scatter') && out[k] && typeof v === 'object' && !Array.isArray(v)) { out[k] = { ...out[k], ...v }; for (const [a, b] of Object.entries(v)) if (b === null) delete out[k][a]; }
    else out[k] = v;
  }
  return out;
}

/** Povrch musí být ve scéně dřív než věci na něm. Pořadí jádro srovná samo. */
function order(items: any[], parts: Part[], touched: Set<string>): any[] {
  const by = new Map(items.map((i) => [i.id, i])), done = new Set<string>(), out: any[] = [], surfaces = items.filter((i) => parts.find((p) => p.name === i.part)?.surface).map((i) => i.id);
  const place = (i: any, path: string[]) => {
    if (done.has(i.id)) return;
    if (path.includes(i.id)) throw new Problem('UNKNOWN_SURFACE', `${i.id}: „on“ se točí v kruhu (${[...path, i.id].join(' → ')}).`, 'Jedna z věcí musí stát samostatně.');
    if (i.on && touched.has(i.id) && !surfaces.includes(i.on)) throw new Problem('UNKNOWN_SURFACE', `${i.id}: „on“ míří na „${i.on}“, což ${by.has(i.on) ? 'není povrch' : 've scéně není'}.`, surfaces.length ? `Povrchy: ${surfaces.join(', ')}.` : 'Ve scéně žádný povrch není. Přidej terrain, nebo dej věci at: [x, y, z] bez on.');
    const base = by.get(i.on); if (base) place(base, [...path, i.id]);
    done.add(i.id); out.push(i);
  };
  for (const i of items) place(i, []);
  return out;
}

const pick = (v: unknown, list: string[], code: string, what: string) => { if (!list.includes(v as string)) throw new Problem(code, `${what} „${v}“ neznám.`, `Vyber: ${list.join(', ')}.`); return v; };

export function applyPatch(spec: any, patch: Patch, parts: Part[]): { spec: any; notes: string[]; summary: string } {
  const notes: string[] = [], next = { ...spec }, done: string[] = [];
  let items: any[] = (Array.isArray(spec.items) ? spec.items : []).map((i: any, n: number) => ({ ...i, id: i.id ?? `${i.part}-${n + 1}` }));
  const touched = new Set<string>();

  for (const id of patch.remove ?? []) {
    if (!items.some((i) => i.id === id)) throw new Problem('UNKNOWN_ID', `Položka „${id}“ ve scéně není.`, items.length ? `Jsou tu: ${nearest(String(id), items.map((i) => i.id), 12)}.` : '');
    items = items.filter((i) => i.id !== id); done.push(`−${id}`);
    for (const i of items) if (i.on === id) touched.add(i.id); // co na ní stálo, musí dostat nové místo
  }
  for (const [n, change] of (patch.set ?? []).entries()) {
    if (!change || typeof change !== 'object' || Array.isArray(change)) throw new Problem('BAD_PARAM', `Položka ${n + 1} v set není objekt: ${say(change)}.`, 'Třeba {"id": "les", "part": "pine", "on": "zem"}.');
    const id = change.id ?? change.part;
    if (typeof id !== 'string' || !/^[\p{L}\p{N}_-]{1,40}$/u.test(id)) throw new Problem('BAD_PARAM', `Položka ${n + 1} nemá platné id: ${say(id)}.`, 'Id je krátké jméno bez mezer, třeba "les".');
    const at = items.findIndex((i) => i.id === id), old = items[at];
    if (!old && !change.part) throw new Problem('UNKNOWN_ID', `Položka „${id}“ ve scéně není a nemá uvedený díl.`, `Novou založ s "part". Jsou tu: ${nearest(id, items.map((i) => i.id), 12) || 'žádné'}.`);
    const item = checkItem(merge(old, { ...change, id }), parts, notes);
    if (old && JSON.stringify(old) === JSON.stringify(item)) notes.push(`${id}: beze změny, přišlo jen ${Object.keys(change).join(', ')}`);
    if (old) items[at] = item; else items.push(item);
    touched.add(id); done.push(`${old ? '~' : '+'}${id}`);
  }
  if (!items.length) throw new Problem('EMPTY_SCENE', 'Scéna by zůstala prázdná.', 'Nech v ní aspoň jednu věc.');
  next.items = order(items, parts, touched);

  if (patch.title !== undefined) { next.title = String(patch.title).slice(0, 80); done.push('title'); }
  if (patch.light !== undefined) { next.light = pick(patch.light, LIGHTS, 'UNKNOWN_LIGHT', 'Světlo'); done.push(`light=${patch.light}`); }
  if (patch.season !== undefined) { next.season = pick(patch.season, SEASONS, 'UNKNOWN_SEASON', 'Období'); done.push(`season=${patch.season}`); }
  if (patch.sky !== undefined) { next.sky = patch.sky === null ? undefined : pick(patch.sky, ['real', 'gradient'], 'BAD_PARAM', 'Oblohu'); done.push('sky'); }
  if (patch.camera !== undefined) {
    if (patch.camera === null) delete next.camera;
    else {
      only(patch.camera, ['from', 'look', 'fov'], 'camera'); const c = { ...next.camera, ...patch.camera };
      if (c.from !== undefined) c.from = numbers(c.from, [3], 'camera.from', 'Kde kamera stojí [x, y, z].');
      if (c.look !== undefined) c.look = numbers(c.look, [3], 'camera.look', 'Kam se dívá [x, y, z].');
      if (c.fov !== undefined) c.fov = number(c.fov, 'camera.fov', 10, 110);
      next.camera = c;
    }
    done.push('camera');
  }
  if (patch.fog !== undefined) {
    if (patch.fog === null) delete next.fog; else if (patch.fog === false) next.fog = false;
    else { only(patch.fog, ['color', 'near', 'far'], 'fog'); const f = { ...(next.fog || {}), ...patch.fog }; if (f.color !== undefined && !COLOR.test(f.color)) throw new Problem('BAD_PARAM', `fog.color není barva: ${say(f.color)}.`, 'Třeba "#c4d9e8".'); for (const k of ['near', 'far']) if (f[k] !== undefined) f[k] = number(f[k], `fog.${k}`, 0, 1000); next.fog = f; }
    done.push('fog');
  }
  if (patch.bloom !== undefined) {
    if (!patch.bloom) delete next.bloom;
    else { const b = patch.bloom === true ? {} : { ...patch.bloom }; only(b, ['strength', 'radius', 'threshold'], 'bloom'); for (const k of Object.keys(b)) b[k] = number(b[k], `bloom.${k}`, 0, 10); next.bloom = b; }
    done.push('bloom');
  }
  if (!done.length) throw new Problem('NOTHING_TO_DO', 'Nepřišla žádná změna.', 'Pošli set, remove, light, season, camera, title nebo restore.');
  return { spec: next, notes, summary: done.join(', ') };
}
