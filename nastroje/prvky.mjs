// Přehled herních prvků: z sablony/hra/prvky.json vyrobí docs/09-herni-prvky.md a ohlídá, že odkazy míří na skutečné systémy a karty.
// node nastroje/prvky.mjs [--zapis]
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCards } from '../src/cards.ts';
import { loadElements, loadSystems } from '../src/systems.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), FILE = join(ROOT, 'docs/09-herni-prvky.md');
export async function build() {
  const all = await loadElements(), systems = await loadSystems(), cards = new Set((await loadCards()).map((c) => c.id)), names = new Set([...systems.map((s) => s.name), 'game']), bad = [];
  for (const e of all) if ((e.kind === 'system' && !names.has(e.target)) || (e.kind === 'card' && !cards.has(e.target))) bad.push(`${e.name}: ${e.target}`);
  const n = (k) => all.filter((e) => e.kind === k).length, areas = [...new Set(all.map((e) => e.area))], group = (list) => [...new Set(list.map((e) => e.target))].map((t) => `**${t}**: ${list.filter((e) => e.target === t).map((e) => e.name).join(', ')}`).join('<br>') || '–';
  const text = `# 09 – Herní prvky

Soubor vyrábí \`node nastroje/prvky.mjs --zapis\` z [prvky.json](../sablony/hra/prvky.json), neupravuj ho ručně.

Vychází ze seznamu, který 29. 12. 2026 dodal uživatel. Každý prvek má jedno ze čtyř míst:

| Kde | Kolik | Co to znamená |
|---|---|---|
| Hotový systém | ${n('system')} | zapne se v \`game.setup({ … })\`, model ho nepíše |
| Karta | ${n('card')} | postup, podle kterého ho model napíše |
| Ještě není | ${n('later')} | přibude, tučně je skupina, ve které |
| Nebude | ${n('no')} | s důvodem |

Celkem ${all.length} položek ve ${areas.length} oblastech. Některé prvky jsou v seznamu ve více oblastech.

## Hotové systémy

| Systém | Umí | Sám si zapne |
|---|---|---|
${systems.map((s) => `| \`${s.name}\` | ${s.about} | ${s.needs.join(', ') || '–'} |`).join('\n')}

Stav hry, události, čas a pravidla nového kola drží jádro \`game\`. Ukázka celé hry je v kartě [hra-ze-systemu](../recepty/hra-ze-systemu.md), parametry a funkce vypíše \`list_parts query="player"\`.

${areas.map((a) => { const of = (k) => all.filter((e) => e.area === a && e.kind === k); return `## ${a}\n\n| Kde | Prvky |\n|---|---|\n${[['Hotový systém', 'system'], ['Karta', 'card'], ['Ještě není', 'later'], ['Nebude', 'no']].filter(([, k]) => of(k).length).map(([t, k]) => `| ${t} | ${group(of(k))} |`).join('\n')}`; }).join('\n\n')}
`;
  return { text, bad, count: { system: n('system'), card: n('card'), later: n('later'), no: n('no'), all: all.length } };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { text, bad, count } = await build(); if (process.argv.includes('--zapis')) await writeFile(FILE, text);
  const same = (await readFile(FILE, 'utf8').catch(() => '')).replaceAll('\r\n', '\n') === text; console.log(JSON.stringify(count)); for (const b of bad) console.log(`ODKAZ NIKAM: ${b}`); if (!same) console.log('ZASTARALÝ PŘEHLED: spusť s --zapis'); console.log(bad.length || !same ? 'CHYBY' : 'V POŘÁDKU'); process.exitCode = bad.length || !same ? 1 : 0;
}
