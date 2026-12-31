// Vlastní knihovna: díly, které uživatel schválil, jdou použít v dalším projektu.
// Je to jediné místo mimo projekt, kam modul zapisuje. Kód dílu se tu nespouští, jen kopíruje.
import { cp, mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { readPart, type Part } from './parts.ts';
import { Problem } from './problem.ts';
import { MODULE, type Project } from './project.ts';

/** S Golemem leží u jeho dat, takže se zálohuje a maže s nimi. */
export const libraryDir = (): string => process.env.ATELIER_LIBRARY ? resolve(process.env.ATELIER_LIBRARY) : process.env.ATELIER_GOLEM ? join(resolve(process.env.ATELIER_GOLEM), 'data/atelier3d-dily') : join(homedir(), '.atelier3d/dily');

export async function loadLibrary(): Promise<Part[]> {
  const dir = libraryDir(), out: Part[] = [];
  for (const f of (await readdir(dir).catch(() => [])).sort()) if (/^[a-z0-9-]{1,40}\.js$/.test(f)) out.push(readPart(f.slice(0, -3), await readFile(join(dir, f), 'utf8'), true));
  return out.filter((p) => !p.error);
}

/** Díl musí vystačit s tím, co má každý projekt. Jiný soubor vedle něj by v novém projektu chyběl. */
export function foreignImports(code: string): string[] {
  const all = [...code.matchAll(/(?:from\s*|import\s*\(?\s*)(['"])([^'"\n]+)\1/g)].map((m) => m[2]!), files = [...code.matchAll(/(['"`])((?:\.{1,2}|https?:)\/[^'"`\n]*|assets\/[^'"`\n]*)\1/g)].map((m) => m[2]!);
  return [...new Set([...all, ...files])].filter((s) => s !== 'three' && !s.startsWith('three/addons/') && !/^\.\.\/(src\/surfaces|things\/[\w-]+)\.js$/.test(s));
}

export async function keepPart(p: Project, part: Part): Promise<{ again: boolean; count: number }> {
  if (existsSync(join(MODULE, 'sablony/threejs/parts', `${part.name}.js`))) throw new Problem('BAD_NAME', `Díl „${part.name}“ je součást stavebnice, pod tím jménem ho uložit nejde.`, 'Ulož ho jako parts/<jiné jméno>.js a změň i meta.name.');
  const code = await readFile(join(p.dir, `parts/${part.name}.js`), 'utf8'), extra = foreignImports(code);
  if (extra.length) throw new Problem('NOT_READY', `Díl potřebuje soubory, které jiný projekt nemá: ${extra.slice(0, 4).join(', ')}.`, 'Přesuň ten kód přímo do dílu. Smí používat jen three, three/addons a ../src/surfaces.js.');
  const dir = libraryDir(), file = join(dir, `${part.name}.js`); await mkdir(dir, { recursive: true }); const again = existsSync(file);
  if (again && (await readFile(file, 'utf8')) !== code) await cp(file, file.replace(/\.js$/, '.predchozi'), { force: true }); // poslední verze zůstane vedle
  await writeFile(file + '.tmp', code); await rename(file + '.tmp', file);
  return { again, count: (await loadLibrary()).length };
}

/** Díly z knihovny, které scéna chce a projekt je ještě nemá, se do něj zkopírují. */
export async function borrow(p: Project, wanted: string[]): Promise<string[]> {
  if (!existsSync(join(p.dir, 'parts'))) return [];
  const have = new Set(await readdir(join(p.dir, 'parts'))), mine = new Set((await loadLibrary()).map((x) => x.name)), out = [...new Set(wanted)].filter((n) => typeof n === 'string' && mine.has(n) && !have.has(`${n}.js`));
  for (const n of out) await cp(join(libraryDir(), `${n}.js`), join(p.dir, 'parts', `${n}.js`), { errorOnExist: true, force: false });
  return out;
}
