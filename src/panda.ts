// Panda3D: skript v Pythonu spouští agent sám svým příkazem, protože check_scene běží bez ptaní. Modul jen ohodnotí snímek.
import { existsSync } from 'node:fs';
import { cp, readFile, stat, writeFile } from 'node:fs/promises';
import { lintPath } from '../nastroje/lint.mjs';
import { delimiter, join } from 'node:path';
import { VENDOR } from './libraries.ts';
import { imageStats } from './preview.ts';
import { Problem } from './problem.ts';
import { MODULE, codeFiles, type Project } from './project.ts';

export const isPanda = (p: Project) => p.engine === 'panda';
const SHOT = 'nahled.png';
const python = () => { const own = join(VENDOR, 'panda3d', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python'); return process.env.ATELIER_PANDA ?? (existsSync(own) ? own : ''); };
const hasUv = () => (process.env.PATH ?? '').split(delimiter).some((d) => d && existsSync(join(d, process.platform === 'win32' ? 'uv.exe' : 'uv')));
export function command(): string {
  const py = python();
  return py ? `& "${py.replaceAll('\\', '/')}" main.py` : 'uv run --python 3.13 --with panda3d==1.10.16 --with panda3d-gltf==1.3.0 --with panda3d-simplepbr==0.13.1 python main.py';
}
export function needPanda(): void {
  if (!python() && !hasUv()) throw new Problem('NO_PANDA', 'Hra v Panda3D potřebuje Python, který v tomhle počítači modul nenašel.', 'Nic neinstaluj sám. Nabídni uživateli stejnou hru pro prohlížeč, nebo mu řekni, že stačí doinstalovat uv (https://docs.astral.sh/uv/).');
}
export async function startPanda(dir: string, title: string): Promise<void> {
  const code = await readFile(join(MODULE, 'sablony/panda3d/main.py'), 'utf8');
  await writeFile(join(dir, 'main.py'), code.replace(/^MODEL = .*$/m, () => 'MODEL = Path(__file__).resolve().parent / "assets" / "sud.glb"').replace(/window-title [^\\]*/, () => `window-title ${title.replace(/[\\"\n]/g, ' ')}`).replace(/^"""Panda3D[\s\S]*?"""/, () => '"""Hra v Panda3D. Snímek bez okna: přidej --snimek nahled.png, zkouška klávesou --klavesy arrow_up:60"""'));
  await cp(join(MODULE, 'sablony/panda3d/atelier_panda.py'), join(dir, 'atelier_panda.py'));
}
export async function checkPanda(p: Project, n: number): Promise<{ text: string; image?: Buffer; status: string; errors: number }> {
  const shot = join(p.dir, SHOT), at = await stat(shot).catch(() => null), run = `V PowerShellu ve složce projektu: ${command()} --snimek ${SHOT}`;
  const found = (await Promise.all((await codeFiles(p.dir)).filter((f) => f.endsWith('.py') && f !== 'atelier_panda.py').map(async (f) => (await lintPath(join(p.dir, f)).catch(() => [])).map((i: any) => ({ ...i, at: `${f}${i.line ? `:${i.line}` : ''}` }))))).flat().filter((i) => i.level === 'error').slice(0, 3);
  if (found.length) return { status: 'FIX', errors: found.length, text: `CHECK ${n} | FIX\n${found.map((i, k) => `${k + 1}. ${i.at}: ${i.text}\n   → ${i.hint}`).join('\n')}\nNEXT: oprav to. Potom ${run}` };
  let newest = 0; for (const f of await codeFiles(p.dir)) newest = Math.max(newest, (await stat(join(p.dir, f))).mtimeMs);
  if (!at || at.mtimeMs < newest) return { status: 'WAIT', errors: 0, text: `CHECK ${n} | ČEKÁ NA SNÍMEK\nKód se od posledního snímku změnil a Python tahle kontrola nespouští.\nNEXT: ${run}\nChyby vypíše Python s číslem řádku, oprav je. Potom zavolej check_scene znovu.` };
  const png = await readFile(shot); if (!png.toString('latin1', 0, 8).startsWith('\x89PNG')) return { status: 'FIX', errors: 1, text: `CHECK ${n} | FIX\n1. ${SHOT} není obrázek PNG.\nNEXT: ${run}` };
  const s = imageStats(png), bad = s.colors <= 2 || s.top_color_pct > 98 ? 'EMPTY_IMAGE: snímek je prázdný. Kamera míří mimo scénu (osa Y je dopředu, Z nahoru), nebo chybí world v render.' : s.brightness < 25 ? 'TOO_DARK: scéna je skoro černá. Přidej světlo přes render.set_light a zkontroluj, že svítí směrem ke scéně.' : s.white_pct > 25 ? 'OVEREXPOSED: velká část je čistě bílá. Uber světlo nebo dej exposure v simplepbr.init pod nulu (-1 je polovina světla).' : '';
  await cp(shot, join(p.dir, '.atelier', String(n).padStart(2, '0'), 'snimek.png'));
  return { status: bad ? 'FIX' : 'OK', errors: bad ? 1 : 0, image: png, text: `CHECK ${n} | ${bad ? 'FIX' : 'OK'} | snímek z Pandy | jas ${s.brightness}, kontrast ${s.contrast}\n${bad ? `1. ${bad}\n` : ''}Usazení, měřítko a detaily posuď z obrázku, u Pandy se neměří.\n[obrázek: ${SHOT}]\nNEXT: ${bad ? 'oprav to a udělej nový snímek.' : 'porovnej obrázek se zadáním a pokračuj. U hry vyzkoušej každou klávesu: ke stejnému příkazu přidej --klavesy arrow_up:60,r:1. Okno s hrou otevře uživatel příkazem bez --snimek.'}` };
}
