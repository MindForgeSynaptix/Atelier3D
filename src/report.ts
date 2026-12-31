// Zpráva z kontroly pro malý model: stav, nejvýš tři opravy, jeden další krok. Celá zpráva zůstává na disku.
import type { Inspection, Issue } from './preview.ts';
import { LABELS } from './preview.ts';
import type { CheckRow, State } from './project.ts';

export type Finding = Issue & { file?: string };
export const LIMIT = 4000;
export const cut = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);
const score = (c: Pick<CheckRow, 'errors' | 'warnings'>) => c.errors * 10 + c.warnings;

/** Kolo funkce přijde jednou před detaily, jen když je co ovládat. Vzhled bez něj model vyleští a chyby v pravidlech nenajde. */
export function functionRound(r: Inspection): string {
  const game = r.kind === 'game';
  return `Stavba sedí, teď udělej KOLO FUNKCE (připomínám jen jednou), vzhled počká. Otevři adresu nástrojem prohlížeče a zkoušej skutečným klikáním a klávesami:
a) ${game ? 'Kam se hráč dostane, odtud se musí dostat i zpátky, ve všech směrech až ke krajům.' : `Ovládání${r.controls.length ? ` (${cut(r.controls.join(', '), 120)})` : ''}: zapnout, vypnout a znovu zapnout. Sedí nápis s tím, co se děje?`}
b) ${game ? 'Dá se cíl splnit? Je všechno, co se má sebrat, opravdu v dosahu? Dohraj výhru, prohru i R.' : 'Hýbe se všechno, co má, a nic nezůstalo stát?'}
c) Drží díly u sebe i za pohybu: co má viset, visí na konci, co patří k tělu, jede s ním.
NEXT: get_card query="kolo-funkce", oprav, co nesedí, a zavolej check_scene.`;
}

/** Připomínka detailů přijde jednou, po první čisté kontrole. „Bez chyb“ ještě neznamená hezké. */
export function detailRound(r: Inspection): string {
  const main = [...r.units].filter((u) => u.parts > 1 && !u.many).sort((a, b) => b.parts - a.parts)[0], s = r.stats, bare = s && s.textures + s.vertex_colors === 0;
  return `Stavba sedí, teď udělej KOLO DETAILŮ (připomínám jen jednou). Různých tvarů ${s?.shapes ?? '?'}, materiálů ${s?.materials ?? '?'}${bare ? ', žádný povrch nemá kresbu' : ''}.
a) ${main ? `„${main.name}“ má dílů: ${main.parts}` : 'Hlavní věc'}: přidej aspoň 6 drobností, které má skutečná (spáry, hřebíky, kliky, lemy, opotřebení).
b) Velkým plochám dej surface(…). c) Do okolí přidej 3 druhy menších věcí.
Všechny drobnosti jednoho dílu napiš jedním zápisem, ne po jedné úpravě.
d) Přečti zadání znovu: sedí denní doba, období a nálada? Je hlavní věc vidět zblízka a správně otočená?
NEXT: get_card query="kolo-detailu", doplň to a zavolej check_scene.`;
}

type Unit = { name: string; size: number[]; position: number[]; moving?: boolean };
/** Věta o tom, co je proti minulé kontrole jinak. Co se samo hýbe nebo nemá jméno, se neporovnává. */
export function difference(old: Unit[], now: Unit[], meant: Set<string>, n: number): string {
  const pick = (l: Unit[]) => new Map(l.filter((u) => !/#\d+$/.test(u.name) && l.filter((v) => v.name === u.name).length === 1).map((u) => [u.name, u])), a = pick(old), b = pick(now), out: string[] = [];
  for (const [name, u] of a) { const v = b.get(name); if (meant.has(name) || u.moving || v?.moving) continue;
    if (!v) { if (now.length < 40) out.push(`zmizelo „${name}“`); continue; }
    const far = Math.hypot(...[0, 1, 2].map((i) => v.position[i]! - u.position[i]!)), big = Math.max(...u.size, 0.05), grown = [0, 1, 2].some((i) => Math.abs(v.size[i]! - u.size[i]!) > Math.max(0.05, 0.15 * big));
    if (far > Math.max(0.05, 0.05 * big)) out.push(`„${name}“ je o ${far.toFixed(2)} m jinde`); else if (grown) out.push(`„${name}“ má jiný rozměr (${u.size.join(' × ')} → ${v.size.join(' × ')})`); }
  return out.length ? `Proti kontrole ${n} je navíc jinak: ${cut(out.slice(0, 5).join('; '), 420)}${out.length > 5 ? ` a dalších ${out.length - 5}` : ''}. Jestli jsi to nechtěl, vrať to.` : '';
}

export function compose(o: { n: number; fresh: boolean; found: Finding[]; r: Inspection | null; state: State; url: string; dir: string; focus?: string; point?: [number, number]; motion?: string | true; reference?: string; changed?: string }): { text: string; row: CheckRow; details: boolean; works: boolean } {
  const list = o.found.filter((i) => i.level !== 'info'), errors = list.filter((i) => i.level === 'error').length, warnings = list.length - errors;
  const status = errors ? 'BROKEN' : warnings ? 'FIX' : 'OK', row: CheckRow = { n: o.n, status, errors, warnings }, s = o.r?.stats, out: string[] = [];
  out.push([`CHECK ${o.n}`, status, ...(o.r ? [o.r.engine, `${o.r.fps} fps`] : ['jen kód, bez spuštění']), ...(s ? [`${s.triangles} trojúhelníků`, `${s.draw_calls} vykreslení`, `velikost ${s.size.join(' × ')} m`] : [])].join(' | '));
  list.slice(0, 3).forEach((i, k) => out.push(`${k + 1}. ${i.code}: ${i.file ? `${i.file} ` : ''}${cut(i.text, 420)}${i.hint ? `\n   → ${cut(i.hint, 300)}` : ''}`));
  if (list.length > 3) out.push(`(+${list.length - 3} dalších: ${cut([...new Set(list.slice(3).map((i) => i.code))].join(', '), 200)}; celé v .atelier/${String(o.n).padStart(2, '0')}/report.json)`);
  if (o.r?.notes.length) out.push(`Poznámka: ${cut(o.r.notes.slice(0, 4).join('; '), 400)}`);
  if (o.changed) out.push(o.changed);
  if (o.r?.heavy) out.push(`Vykreslení je ${o.r.heavy}, ale scéna běží plynule. Není to chyba, nic kvůli tomu nepřepisuj ani nemaž.`);
  if (o.r?.unseen.length) { const by = new Map<string, number>(); for (const u of o.r.unseen) { const k = `${u.name} (${u.why})`; by.set(k, (by.get(k) ?? 0) + 1); }
    out.push(`Hráč na začátku nevidí: ${cut([...by].map(([k, n]) => (n > 1 ? `${n}× ${k}` : k)).join(', '), 300)}. Je mezi nimi to, s čím hraje? Pak uprav view.from a view.look, nebo to zvětši.`); }
  if (o.r?.play) out.push(`Zkušební hraní: ${cut(o.r.play.notes.join(' '), 900)}`);
  if (o.motion) out.push(`Pohyb za 2 s${typeof o.motion === 'string' ? ` po „${o.motion}“` : ''}: ${o.r?.motion?.length ? cut(o.r.motion.join('; '), 700) : 'nepohnulo se nic'}.`);
  if (o.point) out.push(`V bodě ${o.point.join(' %, ')} % je odpředu dozadu: ${o.r?.what?.length ? cut(o.r.what.map((t, k) => `${k + 1}) ${t}`).join('; '), 500) : 'nic, jen pozadí'}.`);
  if (o.r?.shots.length) out.push(o.reference ? '[obrázek: vlevo předloha, vpravo tvoje scéna]\nPorovnej po řadě: celkový obrys a poměry stran, úhel a výšku kamery, rozmístění věcí, barvy, směr a teplotu světla. Napiš si tři největší rozdíly a oprav je.' : o.motion ? '[obrázek: stejný pohled v čase 0, 1 a 2 s]' : o.focus ? `[obrázek: ${o.focus} zblízka]` : `[obrázek: ${o.r.shots.map((x) => LABELS[x.name] ?? x.name).join(', ')}]`);
  if (o.r) out.push(`Složka: ${o.dir}\nAdresa: ${o.url} (platí, dokud běží Golem)`);

  const before = o.state.checks.filter((c) => c.n !== o.n), prev = before.at(-1), recent = [...before.slice(-5), row], game = o.r?.kind === 'game', late = before.length >= 7;
  const stuck = recent.length === 6 && recent.every((c) => c.status !== 'OK') && Math.min(...recent.slice(1).map(score)) >= score(recent[0]!);
  const worse = o.fresh && prev && score(row) > score(prev);
  // drobná varování kolo funkce nezdrží: ve vodě nebo ve vzduchu nemusí čistá kontrola přijít nikdy
  const wants = !!o.r && !o.state.works && !o.state.details && !o.focus && !o.point && !o.motion && (game || o.r.controls.length > 0), early = wants && !errors && before.length > 0;
  let next: string, details = false, works = early && !stuck;
  if (stuck) next = `NEXT: pět kontrol bez zlepšení. Skonči: vrať nejlepší verzi (update_scene restore=${[...before, row].sort((a, b) => score(a) - score(b) || b.n - a.n)[0]!.n}) a uživateli napiš, co zůstalo nedodělané.`;
  else if (list.length) next = `${worse ? `Je to horší než kontrola ${prev.n}. Zpátky: update_scene restore=${prev.n}.\n` : ''}${early ? 'Nejdřív' : 'NEXT:'} oprav ${list.length > 1 ? `body 1${list.length > 2 ? ' až 3' : ' a 2'}` : 'bod 1'}${early ? `. ${functionRound(o.r!).replace('Stavba sedí, teď udělej', 'Potom udělej')}` : ' a zavolej check_scene.'}`;
  else if (!o.r) next = 'NEXT: check_scene bez quick, ať scénu i uvidíš.';
  else if (wants) { next = functionRound(o.r); works = true; }
  else if (o.motion) next = 'NEXT: sedí pohyb se zadáním? Točí se a jede správným směrem, drží díly u sebe? Když ne, oprav to; jinak pokračuj.';
  else if (!o.state.details && !o.focus) { next = detailRound(o.r); details = true; }
  else if (late && !(game && !o.r.play?.won)) next = `NEXT: ${o.n}. kontrola a je to v pořádku. Nic dalšího nepřidávej ani neuhlazuj: export_project a napiš, co vzniklo.`;
  else if (game && o.r.play?.won) next = 'NEXT: hra jde dohrát. Projdi zadání bod po bodu, jestli je v ní všechno. Potom export_project udělá jeden soubor na dvojklik a napiš, co vzniklo.';
  else if (game) next = 'NEXT: zkušební hráč hru nedohrál, to ještě nemusí být chyba. Otevři adresu nástrojem prohlížeče a zahraj ji až do konce, i nové kolo. Potom export_project udělá jeden soubor na dvojklik.';
  else next = 'NEXT: projdi zadání bod po bodu nad obrázkem. Když něco chybí, doplň to; jinak export_project (jeden soubor na dvojklik) a napiš, co vzniklo.';
  return { text: cut(out.join('\n'), LIMIT - next.length - 1) + '\n' + next, row, details, works };
}
