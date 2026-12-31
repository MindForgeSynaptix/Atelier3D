// Místní kopie knihoven (vendor/). Projekt dostane jen soubory, které jeho kód opravdu používá,
// takže běží bez internetu a dá se přenést jako obyčejná složka.
import { copyFile, cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { codeFiles } from './project.ts';

/** ATELIER_VENDOR je jen pro zkoušky. */
export const VENDOR = process.env.ATELIER_VENDOR ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'vendor');
const BIG = /^(babylonjs|playcanvas|aframe|cesium)/; // jeden velký soubor bez dalších importů
const THREE = 'three/build/three.module.js', ADDONS = 'three/examples/jsm/';

/** Na co se kód odkazuje: import, export … from, import('…'). Jméno poskládané za běhu odtud poznat nejde. */
export function specifiers(code: string): string[] {
  return [...code.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*(['"])([^'"\n]+)\1/g)].map((m) => m[2]!);
}
/** Soubor ve vendor/ podle jména z import mapy. */
export function libraryFile(name: string): string | null {
  const file = name === 'three' ? THREE : name.startsWith('three/addons/') ? ADDONS + name.slice(13) : null;
  return file && !file.split('/').includes('..') ? file : null;
}
/** Adresa v pevné verzi → místní kopie, když ve vendor/ je. Cesta uvnitř balíčku zůstává stejná. */
export function localize(html: string): string {
  return html.replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/([\w.-]+)@[\d.]+\/([\w./-]*)/g, (all, name, path) => (existsSync(join(VENDOR, name, path)) ? `./vendor/${name}/${path}` : all));
}
/** Místní soubory a složky, na které stránka přímo ukazuje. Složky three.js ne, z té se berou jen použité soubory. */
export function mentioned(html: string): { files: string[]; folders: string[] } {
  const all = [...html.matchAll(/["'(]\.\/vendor\/([\w./-]+)["')]/g)].map((m) => m[1]!).filter((f) => !f.split('/').includes('..'));
  return { files: all.filter((f) => !f.endsWith('/')), folders: all.filter((f) => f.endsWith('/') && !f.startsWith('three/')) };
}
/** Všechny soubory knihovny, které začátek potřebuje, i ty nepřímé. Co v kopii není, vynechá: ohlásí to kontrola. */
export async function closure(names: Iterable<string>, files: string[] = []): Promise<string[]> {
  const seen = new Set<string>(), todo = [...[...names].map(libraryFile).filter((f): f is string => !!f), ...files];
  while (todo.length) {
    const f = todo.pop()!; if (seen.has(f) || !/\.\w+$/.test(f) || !existsSync(join(VENDOR, f))) continue; seen.add(f); // složka není soubor
    if (/^\.m?js$/.test(extname(f)) && !BIG.test(f)) for (const s of specifiers(await readFile(join(VENDOR, f), 'utf8'))) { const next = s.startsWith('.') ? posix.normalize(posix.join(posix.dirname(f), s)) : libraryFile(s); if (next && !next.startsWith('..')) todo.push(next); }
    // rozbalování modelů si jádro stahuje až za běhu, z importů ho vidět není
    if (/loaders\/(DRACO|KTX2)Loader\.js$/.test(f)) for (const x of /DRACO/.test(f) ? ['draco/gltf/draco_decoder.js', 'draco/gltf/draco_decoder.wasm', 'draco/gltf/draco_wasm_wrapper.js'] : ['basis/basis_transcoder.js', 'basis/basis_transcoder.wasm']) todo.push(`${ADDONS}libs/${x}`);
  }
  return [...seen].sort();
}

/** Doplní do projektu chybějící soubory knihoven. Co v něm už je, nepřepíše. Vrátí, kolik jich přidal. */
export async function provide(dir: string): Promise<number> {
  const names = new Set<string>(), files: string[] = [], folders: string[] = []; let added = 0;
  for (const f of await codeFiles(dir)) if (/\.(html|m?js|tsx?|jsx)$/.test(f)) { const code = await readFile(join(dir, f), 'utf8'); if (f.endsWith('.html')) { const m = mentioned(code); files.push(...m.files); folders.push(...m.folders); } for (const s of specifiers(code)) names.add(s); }
  if (!files.length && !folders.length) return 0; // starší projekt s knihovnou z internetu nebo cizí stránka
  const put = async (f: string) => { const to = join(dir, 'vendor', f); if (existsSync(to)) return; await mkdir(dirname(to), { recursive: true }); await copyFile(join(VENDOR, f), to); added++; };
  const wanted = await closure(names, files); for (const f of wanted) await put(f);
  for (const f of folders) { const from = join(VENDOR, f), to = join(dir, 'vendor', f); if (existsSync(from) && !existsSync(join(to, '.cele'))) { await cp(from, to, { recursive: true, force: false }); await writeFile(join(to, '.cele'), ''); added++; } }
  if (added) for (const pack of new Set([...wanted, ...folders].map((f) => f.split('/')[0]!))) for (const n of await readdir(join(VENDOR, pack))) if (/^licen[sc]e/i.test(n)) await put(`${pack}/${n}`);
  return added;
}
