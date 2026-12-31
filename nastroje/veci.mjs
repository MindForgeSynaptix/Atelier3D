// Přehled knihovny věcí: z katalogu a tabulky druhů vyrobí docs/10-knihovna-veci.md, ohlídá odkazy a velikost knihovny.
// node nastroje/veci.mjs [--zapis]
import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEASONS, STATES } from '../sablony/threejs/things/index.js';
import { EFFECTS } from '../sablony/threejs/things/effect.js';
import { BIOMES, SPECIES } from '../sablony/threejs/things/species.js';
import { loadCards } from '../src/cards.ts';
import { loadSystems } from '../src/systems.ts';
import { loadCatalogue } from '../src/things.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), FILE = join(ROOT, 'docs/10-knihovna-veci.md'), DIR = join(ROOT, 'sablony/threejs/things');
export const LIMIT = 1_000_000; // celá knihovna v bajtech, ať z kódu nikdy nezačne být sklad souborů
const TITLE = { 'věc': 'Hotová věc', krajina: 'Krajina', jev: 'Jev v pohybu', povrch: 'Povrch', stav: 'Stav', 'období': 'Období', 'díl': 'Díl scény', 'systém': 'Herní systém', karta: 'Karta s postupem', 'později': 'Ještě není', 'až po měření': 'Až po zkoušce modelu', 'vynecháno': 'Vynecháno' };

export async function build() {
  const all = await loadCatalogue(), cards = new Set((await loadCards()).map((c) => c.id)), systems = new Set((await loadSystems()).map((s) => s.name)), kinds = new Set([...(await readFile(join(ROOT, 'sablony/threejs/src/surfaces.js'), 'utf8')).matchAll(/^\s{2}(\w+)[:(]/gm)].map((m) => m[1])), bad = [];
  const surfaces = await readFile(join(ROOT, 'sablony/threejs/src/surfaces.js'), 'utf8'), ok = { 'věc': (t) => t in SPECIES, krajina: (t) => t in BIOMES, stav: (t) => t in STATES, 'období': (t) => SEASONS.includes(t), karta: (t) => cards.has(t), 'systém': (t) => systems.has(t), 'díl': (t) => existsSync(join(ROOT, 'sablony/threejs/parts', t + '.js')), povrch: (t) => new RegExp(`\\b${t}\\b`).test(surfaces), jev: (t) => t in EFFECTS, 'vynecháno': () => true, 'později': () => true, 'až po měření': () => true };
  for (const e of all) if (!ok[e.kind]?.(e.target) || (e.more.state && !(e.more.state in STATES))) bad.push(`${e.name}: ${e.kind} ${e.target}`);
  for (const [id, b] of Object.entries(BIOMES)) for (const [k] of b.sets ?? []) if (!(k in SPECIES)) bad.push(`krajina ${id}: ${k}`);
  let bytes = 0; for (const f of await readdir(DIR)) bytes += (await stat(join(DIR, f))).size; if (bytes > LIMIT) bad.push(`knihovna má ${bytes} B, strop je ${LIMIT}`);
  for (const f of await readdir(DIR)) if (!/\.(js|json)$/.test(f)) bad.push(`do knihovny nepatří soubor ${f}`);
  const n = (k) => all.filter((e) => e.kind === k).length, later = all.filter((e) => e.kind === 'později'), areas = [...new Set(all.map((e) => e.area))], ready = all.length - later.length - n('až po měření') - n('vynecháno');
  const label = (e) => (e.target + (Object.keys(e.more).length ? ` (${Object.entries(e.more).map(([k, v]) => (k === 'color' ? v : `${k} ${v}`)).join(', ')})` : '')) || '–', group = (id) => { for (let d = SPECIES[id]; d; d = SPECIES[d.like]) if (d.g) return d.g; return null; }, groups = new Map(); for (const id of Object.keys(SPECIES)) { const g = group(id); if (g) groups.set(g, [...(groups.get(g) ?? []), id]); }
  const text = `# 10 – Knihovna věcí

Soubor vyrábí \`node nastroje/veci.mjs --zapis\` z [katalogu](../sablony/threejs/things/katalog.json) a [tabulky druhů](../sablony/threejs/things/species.js), neupravuj ho ručně.

Podklad je seznam „3D World Asset Library“, který 29. 12. 2026 dodal uživatel, s jednou podmínkou: **knihovna nesmí zabírat zbytečné místo.**

## Stav

| Kde | Položek |
|---|---|
${Object.entries(TITLE).filter(([k]) => n(k)).map(([k, t]) => `| ${t} | ${n(k)} |`).join('\n')}

Celkem ${all.length} položek v ${areas.length} oblastech, pokryto ${ready} (${Math.round((ready / all.length) * 100)} %). Knihovna teď umí ${Object.keys(SPECIES).length} druhů, ${Object.keys(BIOMES).length} krajin, ${Object.keys(STATES).length} stavů a ${SEASONS.length} období.

## Jak je udržená malá

1. **Ukládá se návod, ne tvar.** Rostliny, kameny, zvířata a lidi počítají generátory z čísel v tabulce. Vyrobené věci (nábytek, domy, stroje) mají krátký zápis dílů, vysvětluje ho začátek \`made.js\`. Nový druh je jeden řádek, ne soubor.
2. **Žádné textury.** Barva je ve vrcholech, zrno, mech, sníh, prach, kov, záře i pohyb nohou a křídel počítá jeden společný materiál na grafické kartě.
3. **Tvar vznikne, až je potřeba,** a všechny kusy ho sdílejí. Druhy, které scéna nepoužije, nestojí nic.
4. **Tři stupně detailu** podle vzdálenosti, drobnosti se daleko nekreslí vůbec.
5. **Strop hlídá test:** celá složka smí mít nejvýš ${LIMIT / 1e6} MB a jen soubory \`.js\` a \`.json\`.

| Srovnání | Velikost |
|---|---|
| celá knihovna na disku | méně než ${Math.ceil(bytes / 1e5) * 100} kB |
| tvary lesa s 19 tisíci kusy v paměti karty | asi 5 MB |
| jedna textura 4096² v paměti karty | asi 89 MB |
| jeden materiál ze skenu (barva, normály, drsnost, zastínění, výška) ve 4096² | asi 450 MB |

Grafická karta s 8 GB musí zároveň unést jazykový model, proto se cesta stažených skenů nehodí ani pro disk, ani pro paměť.

Rychlost změřená 29. 12. 2026 na RTX 4060 Laptop v okně 1100 × 620, krajina o poloměru 42 m, vždy jedna stránka: listnatý les 100, jehličnatý 76, pšeničné pole 71 a louka 167 snímků za sekundu.

### Odkud smí věc pocházet
| Pořadí | Zdroj | Strop | Kdy |
|---|---|---|---|
| 1 | generátor v knihovně | desítky kB na celou skupinu | vždy, když to jde |
| 2 | vlastní model z Blenderu, GLB s kompresí | 2 MB na věc | tvar, který z kódu nejde udělat dobře |
| 3 | cizí model s volnou licencí | podle projektu | jen na přání uživatele, uloží se do projektu, ne do modulu |

## Co z doporučení zadání platí a co se upravilo

| Zadání chtělo | Jak to je tady |
|---|---|
| věrné materiály (barva, normály, drsnost…) | barva a drsnost ve vrcholech, hrbolky počítá shader; velké plochy mají kresbu ze \`surfaces.js\` |
| několik úrovní detailu | tři, přepínají se samy podle vzdálenosti a velikosti věci |
| kolizní tvary | strom, balvan, nábytek a stavba mají kolizi ve hře, tráva, květiny a zvířata ne |
| varianty (nový, starý, mokrý, zasněžený…) | \`state\` a \`season\`, jde je použít na každý druh |
| barevné a velikostní varianty | \`color\`, \`color2\`, \`height\`, každý kus má jiné semínko |
| skládání z částí | \`biome\` skládá krajinu z druhů, vyrobená věc se skládá z dílů i z jiných věcí |
| složky podle kategorií | jedna tabulka; místo procházení složek se hledá přes \`list_parts\` |
| popis každé věci v JSON | řádek tabulky: jméno, výška, generátor, kdy kvete, zda má kolizi, zda roste ve vodě |
| čtyři vrstvy (věci, materiály, sestavy, svět) | věci \`things\`, materiály \`surfaces\`, svět \`biome\`; sestavy skládá zápis \`@ jméno\` v \`made.js\` |

## Zvířata, hmyz a lidé

Tělo je hladký tvar vytažený podél páteře. Nohy, křídla, ocas i vlnění hýbe grafická karta podle značek ve vrcholech, takže animace nestojí na disku nic. \`things.walk(věc, rychlost, dt)\` drží krok s ujetou dráhou, \`things.herd\` (ve scéně díl \`herd\`) pustí celé stádo. \`pose: "fly"\` je letící pták nebo hmyz, \`pose: "sit"\` sedící člověk, \`pose: "lie"\` ležící zvíře.

## Jevy v pohybu

${Object.entries(EFFECTS).map(([k, e]) => `\`${k}\` ${e.about}`).join(', ')}. Ve scéně díl \`effect\`, ve hře \`things.effect\`.

## Co chybí schválně

Položky „vynecháno“ jsou zadání, na kterých se měří přínos modulu (vlak, ponorka, altán, kolotoč, výtah, skleník, zastávka, ovce), a tři drobnosti bez užitku. \`list_parts\` u nich pošle na kartu [vlastni-dil](../recepty/vlastni-dil.md).

## Jak přidat druh

1. Najdi v \`species.js\` nejpodobnější a přidej řádek: \`'habr': { like: 'buk', n: 'Habr', h: 15, … }\`. Zapiš jen to, co je jiné.
2. Jméno je bez háčků, s pomlčkou. \`h\` je skutečná výška v metrech.
3. V katalogu ji zapiš pod \`věc: habr\`.
4. \`node nastroje/veci.mjs --zapis\` a testy.

Vyrobená věc patří do \`items.js\`, \`builds.js\`, \`machines.js\` nebo \`extras.js\`, zvíře do \`animals.js\`, člověk a oděv do \`people.js\`. Nový generátor má smysl, až když se podobá aspoň pěti položkám. Jinak je to vlastní díl v projektu.

## Druhy

${[['Stromy', 'tree'], ['Keře', 'bush'], ['Květiny a byliny', 'flower'], ['Trávy, obilí a řasy', 'grass'], ['Kameny', 'rock'], ['Krystaly', 'crystal'], ['Houby', 'mushroom'], ['Dřevo a plody', 'wood'], ['Drobnosti na zemi', 'litter'], ['Korály', 'coral']].map(([t, f]) => { const g = (d) => d.f ?? g(SPECIES[d.like]), l = Object.entries(SPECIES).filter(([k, d]) => !group(k) && g(d) === f); return `**${t} (${l.length}):** ${l.map(([k]) => `\`${k}\``).join(', ')}`; }).join('\n\n')}

${[...groups].map(([g, ids]) => `**${g[0].toUpperCase() + g.slice(1)} (${ids.length}):** ${ids.map((k) => `\`${k}\``).join(', ')}`).join('\n\n')}

**Krajiny (${Object.keys(BIOMES).length}):** ${Object.entries(BIOMES).map(([k, b]) => `\`${k}\` ${b.n}`).join(', ')}

## Celý seznam

${areas.map((a) => { const own = all.filter((e) => e.area === a); return `### ${a}\n\n| Kde | Položky |\n|---|---|\n${Object.entries(TITLE).filter(([k]) => own.some((e) => e.kind === k)).map(([k, t]) => { const g = new Map(); for (const e of own.filter((x) => x.kind === k)) { const l = label(e); g.set(l, [...(g.get(l) ?? []), e.name]); } return `| ${t} | ${[...g].map(([l, names]) => (l === '–' ? names.join(', ') : `**${l}**: ${names.join(', ')}`)).join('<br>')} |`; }).join('\n')}`; }).join('\n\n')}
`;
  return { text, bad, count: { all: all.length, ready, later: later.length, bytes, species: Object.keys(SPECIES).length, biomes: Object.keys(BIOMES).length } };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { text, bad, count } = await build(); if (process.argv.includes('--zapis')) await writeFile(FILE, text);
  const same = (await readFile(FILE, 'utf8').catch(() => '')).replaceAll('\r\n', '\n') === text; console.log(JSON.stringify(count)); for (const b of bad) console.log(`CHYBA: ${b}`); if (!same) console.log('ZASTARALÝ PŘEHLED: spusť s --zapis'); console.log(bad.length || !same ? 'CHYBY' : 'V POŘÁDKU'); process.exitCode = bad.length || !same ? 1 : 0;
}
