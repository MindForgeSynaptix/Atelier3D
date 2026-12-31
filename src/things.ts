// Knihovna věcí: hledání jmen a kontrola před zápisem do scény. Čte se jen tabulka z modulu, soubory projektu nikdy.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { SEASONS, STATES } from '../sablony/threejs/things/index.js';
import { EFFECTS } from '../sablony/threejs/things/effect.js';
import { BIOMES, SPECIES } from '../sablony/threejs/things/species.js';
import { Problem, nearest, plain } from './problem.ts';
import { MODULE } from './project.ts';

export type Entry = { area: string; name: string; kind: string; target: string; more: Record<string, string> };
export const KINDS = Object.keys(SPECIES), LANDS = Object.keys(BIOMES), SHOWS = Object.keys(EFFECTS);
const table = SPECIES as Record<string, any>, lands = BIOMES as Record<string, any>;
/** Hodnota i přes „like“ (dub-zimni má zbytek z dubu). */
const of = (id: string, key: string): any => { for (let d = table[id], n = 0; d && n < 6; d = table[d.like], n++) if (d[key] !== undefined) return d[key]; };
const GROUPS: [string, string[]][] = [['stromy', ['tree']], ['keře', ['bush']], ['květiny a byliny', ['flower']], ['trávy a řasy', ['grass']], ['kameny a skály', ['rock', 'crystal']], ['houby', ['mushroom']], ['dřevo, listí a korály', ['wood', 'litter', 'coral']]];

// Malé modely se ptají i anglicky a obecnými slovy.
const ALIAS: Record<string, string> = { oak: 'dub', beech: 'buk', birch: 'briza', maple: 'javor-mlec', linden: 'lipa', ash: 'jasan', elm: 'jilm', poplar: 'topol', willow: 'vrba', chestnut: 'kastan', walnut: 'oresak', cherry: 'tresen', apple: 'jablon', olive: 'oliva', spruce: 'smrk', fir: 'jedle', pine: 'borovice', larch: 'modrin', cedar: 'cedr', sequoia: 'sekvoje', cypress: 'cypris', palm: 'palma-kokosova', bamboo: 'bambus', cactus: 'kaktus', jehlicnan: 'smrk', listnac: 'dub', palma: 'palma-kokosova',
  bush: 'ker', shrub: 'ker', hedge: 'zivy-plot', fern: 'kapradina', grass: 'trava', reed: 'rakos', wheat: 'psenice', flower: 'kopretina', daisy: 'sedmikraska', poppy: 'vlci-mak', tulip: 'tulipan', rose: 'ruze', sunflower: 'slunecnice', lavender: 'levandule', lily: 'lilie', dandelion: 'pampeliska', clover: 'jetel', moss: 'mech', seaweed: 'chaluha', coral: 'koral', kvetina: 'kopretina',
  rock: 'balvan', boulder: 'balvan', stone: 'kamen', pebbles: 'oblazky', gravel: 'sterk', crystal: 'krystal-skala', skala: 'skalni-stena', cliff: 'skalni-stena', mushroom: 'muchomurka', houba: 'hrib', log: 'kmen', stump: 'parez', branch: 'vetev', firewood: 'polena', leaves: 'spadane-listi',
  forest: 'listnaty-les', meadow: 'louka', desert: 'poust', swamp: 'bazina', jungle: 'prales', beach: 'plaz', mountains: 'hory', savannah: 'savana', savanna: 'savana', cave: 'jeskyne', field: 'pole', les: 'listnaty-les',
  table: 'stul', chair: 'zidle', bed: 'postel', sofa: 'pohovka', couch: 'pohovka', wardrobe: 'satni-skrin', bookshelf: 'knihovna', lamp: 'stolni-lampa', candle: 'svicka', lantern: 'lucerna', fence: 'plot', gate: 'brana', bench: 'lavicka', bridge: 'most', barrel: 'sud', crate: 'bedna', bucket: 'vedro', ladder: 'zebrik', hammer: 'kladivo', axe: 'sekera', shovel: 'lopata', tent: 'stan', house: 'chalupa', dum: 'chalupa', castle: 'hrad', tower: 'vez', church: 'kostel', barn: 'stodola', car: 'auto', truck: 'kamion', bus: 'autobus', bicycle: 'jizdni-kolo', bike: 'jizdni-kolo', kolo: 'jizdni-kolo', motorcycle: 'motocykl', motorka: 'motocykl', tractor: 'traktor', airplane: 'letadlo-dopravni', plane: 'letadlo-osobni', letadlo: 'letadlo-osobni', helicopter: 'vrtulnik', boat: 'lodka', ship: 'vyletni-lod', robot: 'robot-prumyslovy', sword: 'mec', shield: 'stit', bow: 'luk',
  dog: 'pes', cat: 'kocka', horse: 'kun', cow: 'krava', pig: 'prase', goat: 'koza', chicken: 'slepice', hen: 'slepice', rooster: 'kohout', duck: 'kachna', goose: 'husa', deer: 'jelen', wolf: 'vlk', fox: 'liska', bear: 'medved', rabbit: 'kralik', hare: 'zajic', squirrel: 'veverka', mouse: 'mys', lion: 'lev', tiger: 'tygr', elephant: 'slon', giraffe: 'zirafa', monkey: 'opice', bird: 'kos', eagle: 'orel', owl: 'sova', parrot: 'papousek', penguin: 'tucnak', snake: 'uzovka', lizard: 'jesterka', frog: 'zaba', turtle: 'zelva', crocodile: 'krokodyl', fish: 'kapr', ryba: 'kapr', rybu: 'kapr', shark: 'zralok', dolphin: 'delfin', whale: 'velryba', octopus: 'chobotnice', jellyfish: 'meduza', crab: 'krab', butterfly: 'motyl', bee: 'vcela', spider: 'pavouk', ant: 'mravenec', snail: 'snek', skeleton: 'kostra-cloveka', skull: 'lebka-lidska', nest: 'ptaci-hnizdo',
  man: 'muz', woman: 'zena', child: 'dite', boy: 'dite', girl: 'divka', person: 'muz', people: 'muz', clovek: 'muz', postava: 'muz', knight: 'rytir', king: 'kral', queen: 'kralovna', wizard: 'mag', soldier: 'vojak', farmer: 'farmar', doctor: 'lekar', police: 'policista', astronaut: 'kosmonaut', hat: 'klobouk', crown: 'koruna', shirt: 'tricko', boots: 'vysoke-boty', shoes: 'tenisky', armor: 'platova-zbroj', helmet: 'helma', corn: 'kukurice', pumpkin: 'dyne', cabbage: 'zeli-rostlina', vine: 'popinava-rostlina', ivy: 'brectan-na-zdi',
  waterfall: 'vodopad', bubbles: 'bubliny', lightning: 'blesk', geyser: 'gejzir', whirlpool: 'virivka', stream: 'proud-vody', ripples: 'vodni-kruhy', tornado: 'prasny-vir', fountain: 'fontana' };

let entries: Entry[] | null = null;
/** Celý seznam přání a kde co v modulu je. */
export async function loadCatalogue(): Promise<Entry[]> {
  if (entries) return entries;
  const raw = JSON.parse(await readFile(join(MODULE, 'sablony/threejs/things/katalog.json'), 'utf8')), out: Entry[] = [];
  for (const { area, items } of raw.areas) for (const [key, names] of Object.entries<string>(items)) {
    const [kind, rest = ''] = key.split(/:\s*/, 2) as [string, string?], bits = rest.split(' '), named = kind === 'později' || kind === 'karta', more: Record<string, string> = {};
    if (!named) for (const b of bits.slice(1)) { const [k, v] = b.split('='); if (v === undefined) more.color = b; else more[k!] = v; }
    for (const name of names.split(', ')) out.push({ area, name, kind, target: named ? rest : bits[0]!, more });
  }
  return (entries = out);
}

const id = (list: string[], names: Record<string, any>, v: unknown): string | undefined => { const w = plain(String(v)).trim().replace(/[^a-z0-9]+/g, '-'); return list.find((k) => k === ALIAS[w]) ?? list.find((k) => k === w || plain(names[k].n).replace(/[^a-z0-9]+/g, '-') === w); };

/** Díl thing a biome: neznámé jméno se odmítne dřív, než se scéna zapíše. Malý model píše i „Dub“ nebo „březový háj“. */
export function checkThing(item: string, part: string, p: Record<string, any>): void {
  if (part === 'effect') { if (p.kind !== undefined) { const found = id(SHOWS, EFFECTS, p.kind); if (!found) throw new Problem('UNKNOWN_EFFECT', `${item}: jev „${p.kind}“ knihovna nemá.`, `Umí: ${SHOWS.join(', ')}.`); p.kind = found; } return; }
  if (part !== 'thing' && part !== 'biome' && part !== 'herd') return;
  const big = part === 'biome', list = big ? LANDS : KINDS;
  if (p.kind !== undefined) { const found = id(list, big ? lands : table, p.kind); if (!found) throw new Problem(big ? 'UNKNOWN_BIOME' : 'UNKNOWN_THING', `${item}: ${big ? 'krajinu' : 'věc'} „${p.kind}“ knihovna nemá.`, big ? `Umí: ${LANDS.join(', ')}.` : `Podobné: ${nearest(p.kind, KINDS, 6)}. Hledej přes list_parts query="${p.kind}", nebo ji napiš jako vlastní díl.`); p.kind = found; if (part === 'herd' && !LIVING.test(of(found, 'f'))) throw new Problem('NOT_ALIVE', `${item}: „${found}“ se sama hýbat neumí.`, 'herd je pro zvířata, hmyz a lidi; ostatní dej jako part "thing" se scatter.'); }
  if (p.season && !SEASONS.includes(p.season)) throw new Problem('UNKNOWN_SEASON', `${item}: období „${p.season}“ neznám.`, `Umí: ${SEASONS.join(', ')}.`);
  if (p.state && !(p.state in STATES)) throw new Problem('UNKNOWN_STATE', `${item}: stav „${p.state}“ neznám.`, `Umí: ${Object.keys(STATES).join(', ')}.`);
}

/** Všechna jména po skupinách, pro dotaz na díl thing nebo biome. */
export const listThings = (part: string): string => part === 'biome' ? `Krajiny: ${LANDS.join(', ')}.` : part === 'effect' ? `Jevy: ${SHOWS.map((k) => `${k} (${(EFFECTS as any)[k].about})`).join(', ')}.` : part !== 'thing' && part !== 'herd' ? '' : `Skupiny (celou vypíše list_parts query="jméno skupiny", jednu věc query="židle"):\n${groups().filter(([, ids]) => part === 'thing' || ids.some((k) => LIVING.test(of(k, 'f')))).map(([title, ids]) => `${title} (${ids.length}): ${ids.slice(0, 5).join(', ')}…`).join('\n')}`;
const LIVING = /^(quad|ape|hopper|bird|bat|fish|ray|snake|lizard|frog|turtle|seal|insect|spider|scorpion|many|snail|crab|lobster|squid|jelly|seahorse|person)$/;
const groups = (): [string, string[]][] => { const m = new Map<string, string[]>(); for (const k of KINDS) { const g = of(k, 'g') ?? GROUPS.find(([, f]) => f.includes(of(k, 'f')))?.[0] ?? 'ostatní'; m.set(g, [...(m.get(g) ?? []), k]); } return [...m]; };

const opts = (m: Record<string, string>) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, /^[\d.]+$/.test(v) ? Number(v) : v]));
function how(kind: string, target: string, more: Record<string, string>, game: boolean): string {
  const o = opts(more), js = Object.entries(o).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(', '), tail = js ? `, { ${js} }` : '';
  if (kind === 'věc') return game ? `things.place('${target}', [x, z]${tail})` : `part "thing", params ${JSON.stringify({ kind: target, ...o })}`;
  if (kind === 'jev') return game ? `things.effect('${target}', [x, z]${tail})` : `part "effect", params ${JSON.stringify({ kind: target, ...o })}`;
  if (kind === 'krajina') return game ? `things.biome('${target}'${tail})` : `part "biome", params ${JSON.stringify({ kind: target, ...o })}`;
  if (kind === 'povrch') return `povrch surface(THREE, '${target}', { ${more.color ? `color: '${more.color}', ` : ''}size: [šířka, výška] })`;
  if (kind === 'stav' || kind === 'období') return `parametr ${kind === 'stav' ? 'state' : 'season'} = "${target}"`;
  if (kind === 'karta') return `karta ${target}`;
  if (kind === 'díl') return game ? `v knihovně hry není, je to díl scény ${target}` : `díl ${target}`;
  if (kind === 'systém') return game ? `systém ${target}` : `jen ve hře, systém ${target}`;
  return 'hotové ještě není, napiš to sám podle karty vlastni-dil';
}

/** Co z knihovny odpovídá dotazu. Prázdný text = nic. */
export async function findThings(query: string, game: boolean): Promise<string> {
  const words = plain(query).split(/[^a-z0-9]+/).filter((w) => w.length > 2); if (!words.length) return '';
  const stem = (w: string) => (w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w), score = (t: string) => { const p = plain(t), q = words.join(' '); return p === q ? 9 : words.reduce((s, w) => s + (new RegExp(`(^|[^a-z0-9])${w}($|[^a-z0-9])`).test(p) ? 1.5 : new RegExp(`(^|[^a-z0-9])${stem(w)}`).test(p) ? 1 : 0), 0); }, same = (k: string) => (words.some((w) => ALIAS[w] === k) ? 8 : 0);
  const seen = new Set<string>(), hits: [number, string][] = [], add = (s: number, name: string, text: string) => { if (s && !seen.has(text)) { seen.add(text); hits.push([s, `- ${name}: ${text}`]); } };
  for (const k of KINDS) add(Math.max(score(table[k].n), score(k), same(k)), table[k].n, `${how('věc', k, {}, game)}, velikost ${of(k, 'h')} m`);
  for (const k of SHOWS) add(Math.max(score((EFFECTS as any)[k].n), score(k), same(k)), (EFFECTS as any)[k].n, how('jev', k, {}, game));
  for (const k of LANDS) add(Math.max(score(lands[k].n), score(k), same(k)), lands[k].n, how('krajina', k, {}, game));
  for (const e of await loadCatalogue()) if (e.kind !== 'věc' || Object.keys(e.more).length || !seen.has(`${how('věc', e.target, {}, game)}, velikost ${of(e.target, 'h')} m`)) add(score(e.name), e.kind === 'později' ? `${e.name} (${e.target.replace(/^.*: /, '')})` : e.name, how(e.kind, e.target, e.more, game));
  const group = groups().find(([g]) => plain(g) === plain(query).trim() || (words.length === 1 && words[0]!.length > 4 && plain(g).split(' ')[0]!.startsWith(stem(words[0]!)))); if (group) return `Skupina ${group[0]} (${group[1].length}), ${how('věc', 'JMÉNO', {}, game)}:\n${group[1].join(', ')}`;
  const top = Math.max(0, ...hits.map((h) => h[0])), best = hits.filter((h) => h[0] >= Math.min(top, words.length)).sort((a, b) => b[0] - a[0]);
  return best.length ? `Z knihovny věcí:\n${best.slice(0, 10).map((h) => h[1]).join('\n')}${best.length > 10 ? `\n(+${best.length - 10} dalších, upřesni dotaz)` : ''}` : '';
}
