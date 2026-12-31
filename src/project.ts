// Projekty na disku: založení ze šablony, hledání podle jména, verze a návrat k nim.
// Zapisuje se jen do složky projektu a maže se jen to, co je uložené ve verzi.
import { createHash } from 'node:crypto';
import { cp, lstat, mkdir, readFile, readdir, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Problem, nearest, plain } from './problem.ts';
import { localize } from './libraries.ts';
import { needPanda, startPanda } from './panda.ts';
import { needEsbuild, startReact } from './react.ts';

export const MODULE = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const TEMPLATES = ['scene', 'object', 'game', 'model'] as const;
export type Template = (typeof TEMPLATES)[number];
/** Ostatní enginy mají jednu šablonu: světlo, stíny, prostředí, kamera a ukázkový model. */
export const ENGINES = { babylon: 'babylonjs', playcanvas: 'playcanvas', aframe: 'aframe', cesium: 'cesium', react: 'r3f', panda: 'panda3d' } as const;
export type Engine = 'three' | keyof typeof ENGINES;
export type Project = { dir: string; name: string; template: Template | 'foreign'; engine: Engine };
export type CheckRow = { n: number; status: string; errors: number; warnings: number };
export type State = { checks: CheckRow[]; details: boolean; works?: boolean; modelDetails?: boolean };

const CODE = new Set(['.html', '.js', '.mjs', '.ts', '.jsx', '.tsx', '.json', '.css', '.glsl', '.svg', '.py']);
const SKIP = new Set(['assets', 'node_modules', 'vendor', 'out', 'dist', '__pycache__']);
const KEEP = 20, MAX_FILE = 1 << 20, MAX_FILES = 500;

// ---------- kde projekty leží ----------
/** Golem spouští server ve složce uživatelova projektu. Ve vlastní složce Golema by překážely, tam jdou do data/. */
export function home(): string {
  if (process.env.ATELIER_PROJECTS) return resolve(process.env.ATELIER_PROJECTS);
  const cwd = process.cwd(), golem = process.env.ATELIER_GOLEM && resolve(process.env.ATELIER_GOLEM);
  // obchod v Golemovi spouští server ze složky modulu; projekt tam nesmí vzniknout, odebrání modulu by ho smazalo
  if (inModule(cwd)) return golem ? join(golem, 'data', 'atelier3d') : join(homedir(), 'Atelier3D');
  return golem && golem.toLowerCase() === cwd.toLowerCase() ? join(cwd, 'data', 'atelier3d') : cwd;
}
const inModule = (dir: string) => { const r = relative(MODULE, dir); return !r || !(r.startsWith('..') || isAbsolute(r)); };
// cesta do odpovědi: krátká, když ji agent najde ze své pracovní složky, jinak úplná
export function here(dir: string): string {
  const cwd = process.cwd(), r = relative(cwd, dir);
  return (inModule(cwd) || r.startsWith('..') || isAbsolute(r) ? dir : r || '.').replaceAll('\\', '/');
}

export function folderName(name: string): string {
  const s = plain(name).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
  if (!s) throw new Problem('BAD_NAME', `Ze jména „${name}“ nejde udělat složka.`, 'Použij aspoň jedno písmeno nebo číslici.');
  return /^(con|prn|aux|nul|com\d|lpt\d)$/.test(s) ? `${s}-3d` : s;
}

const known = new Map<string, string>(); // jméno → složka, jen pro tohle spuštění
let last: string | null = null;

async function describe(dir: string): Promise<Project | null> {
  const mark = await readFile(join(dir, '.atelier/project.json'), 'utf8').then(JSON.parse).catch(() => null);
  if (!mark && !existsSync(join(dir, 'index.html'))) return null;
  const template = TEMPLATES.includes(mark?.template) ? mark.template : existsSync(join(dir, 'scene.json')) ? 'scene' : 'foreign';
  return { dir, name: basename(dir), template, engine: mark?.engine in ENGINES ? mark.engine : 'three' };
}

export async function openProject(input?: string): Promise<Project> {
  const base = home(), tries: string[] = [];
  if (!input) { if (last) tries.push(last); else tries.push(base); }
  else {
    const hit = known.get(plain(input)); if (hit) tries.push(hit);
    tries.push(resolve(base, input));
    if (!isAbsolute(input) && !/[\\/]/.test(input)) { const slug = plain(input).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); if (slug) tries.push(join(base, slug)); if (plain(basename(base)) === plain(input)) tries.push(base); }
  }
  for (const t of tries) {
    const dir = await realpath(t).catch(() => null), found = dir && (await lstat(dir)).isDirectory() ? await describe(dir) : null;
    if (found) { last = found.dir; known.set(plain(found.name), found.dir); return found; }
  }
  const names = new Set(known.keys());
  for (const e of await readdir(base, { withFileTypes: true }).catch(() => [])) if (e.isDirectory() && existsSync(join(base, e.name, '.atelier/project.json'))) names.add(e.name);
  throw new Problem('PROJECT_NOT_FOUND', input ? `Projekt „${input}“ neexistuje.` : 'Žádný projekt ještě není.', names.size ? `Existují: ${nearest(input ?? '', [...names])}.` : 'Založ ho přes start_project.');
}

// ---------- založení ----------
export const escape = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export async function startProject(name: string, template: Template = 'scene', folder?: string, engine: Engine = 'three'): Promise<Project> {
  // prázdná složka je sama projektem, ať index.html leží tam, kde ho uživatel chce; do plné se přidá podsložka
  const slug = folderName(name), given = folder ? resolve(home(), folder) : null, empty = given && !(await readdir(given).catch(() => [])).some((n) => !n.startsWith('.'));
  const dir = empty ? given : join(given ?? home(), slug), title = name.trim().slice(0, 80);
  if (existsSync(dir) && (await readdir(dir)).some((n) => !empty || !n.startsWith('.'))) throw new Problem('EXISTS', `Složka „${basename(dir)}“ už existuje a není prázdná.`, `Pokračuj v ní (check_scene project="${basename(dir)}"), nebo zvol jiné jméno.`);
  if (engine === 'react') needEsbuild();
  if (engine === 'panda') needPanda();
  await mkdir(join(dir, '.atelier'), { recursive: true });
  const kit = (p: string) => join(MODULE, 'sablony', p), put = (f: string, text: string) => writeFile(join(dir, f), text);
  if (engine !== 'three') {
    template = 'object'; await mkdir(join(dir, 'assets'), { recursive: true }); await cp(kit('modely/sud.glb'), join(dir, 'assets/sud.glb'));
    if (engine === 'react') await startReact(dir, escape(title));
    else if (engine === 'panda') await startPanda(dir, title);
    else await put('index.html', localize(await readFile(kit(`${ENGINES[engine]}/index.html`), 'utf8')).replaceAll('../modely/', './assets/').replace(/<title>.*?<\/title>/, () => `<title>${escape(title)}</title>`));
  } else if (template === 'scene') {
    for (const f of ['src', 'parts', 'things']) await cp(kit(`threejs/${f}`), join(dir, f), { recursive: true });
    await put('index.html', (await readFile(kit('threejs/index.html'), 'utf8')).replace(/<title>.*?<\/title>/, () => `<title>${escape(title)}</title>`));
    await saveScene(dir, { title, light: 'day', season: 'summer', items: [{ id: 'zem', part: 'terrain', params: { radius: 25, height: 1.2, edge: 0 } }] });
  } else if (template === 'model') {
    await mkdir(join(dir, 'blender'), { recursive: true }); await cp(kit('blender/atelier_bl.py'), join(dir, 'blender/atelier_bl.py')); await cp(kit('blender/model.py'), join(dir, 'blender/model.py'));
  } else {
    await mkdir(join(dir, 'src'), { recursive: true });
    await cp(kit('threejs/src/surfaces.js'), join(dir, 'src/surfaces.js'));
    await cp(kit('threejs/things'), join(dir, 'things'), { recursive: true });
    let html: string;
    if (template === 'game') await cp(kit('hra/systems'), join(dir, 'systems'), { recursive: true });
    if (template === 'game') html = (await readFile(kit('hra/index.html'), 'utf8')).replace(/<title>.*?<\/title>/, () => `<title>${escape(title)}</title>`);
    else {
      const skeleton = /```html\r?\n([\s\S]*?)```/.exec(await readFile(join(MODULE, 'enginy/threejs.md'), 'utf8'))![1]!;
      html = `<!doctype html>\n<html lang="cs">\n<head>\n<meta charset="utf-8">\n<title>${escape(title)}</title>\n<style>body{margin:0;overflow:hidden;font:16px system-ui}</style>\n</head>\n<body>\n`
        + skeleton.replace('const renderer', "import { surface } from './src/surfaces.js'; // hotové povrchy: surface(THREE, 'wood', { color, size: [šířka, výška] })\n\nconst renderer") + '</body>\n</html>\n';
    }
    await put('index.html', html);
  }
  await put('.atelier/project.json', JSON.stringify({ template, ...(engine === 'three' ? {} : { engine }), title, module: '0.1.0' }, null, 2));
  return openProject(dir);
}

// ---------- popis scény ----------
export async function readScene(p: Project): Promise<any> {
  const text = await readFile(join(p.dir, 'scene.json'), 'utf8').catch(() => null);
  if (text === null) throw new Problem('NO_SCENE', `Projekt „${p.name}“ nemá scene.json, celý je v index.html.`, 'Uprav index.html nástroji na soubory, pak zavolej check_scene.');
  try { return JSON.parse(text); } catch (e) {
    const n = (await versions(p.dir)).at(-1);
    throw new Problem('BAD_JSON', `scene.json nejde přečíst: ${(e as Error).message}`, `Oprav závorky nebo čárku na tom místě${n ? `, nebo se vrať přes update_scene restore=${n}` : ''}.`);
  }
}

/** Jedna položka na řádek, ať se v souboru vyzná i člověk. Zápis přes dočasný soubor, takže nezůstane napůl. */
export async function saveScene(dir: string, spec: any): Promise<void> {
  const { items = [], ...head } = spec, rows = Object.entries(head).filter(([, v]) => v !== undefined).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join('');
  const text = `{\n${rows}  "items": [\n${items.map((i: unknown) => '    ' + JSON.stringify(i)).join(',\n')}\n  ]\n}\n`, file = join(dir, 'scene.json');
  await writeFile(file + '.tmp', text); await rename(file + '.tmp', file);
}

// ---------- verze ----------
/** Soubory s kódem. Odkazy na jiná místa disku se nesledují, skryté složky a velké soubory se vynechají. */
export async function codeFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  const walk = async (d: string) => {
    for (const e of (await readdir(d, { withFileTypes: true })).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (e.name.startsWith('.') || e.isSymbolicLink() || out.length >= MAX_FILES) continue;
      const p = join(d, e.name);
      if (e.isDirectory()) { if (!SKIP.has(e.name)) await walk(p); }
      else if (e.isFile() && CODE.has(extname(e.name).toLowerCase()) && (await lstat(p)).size <= MAX_FILE) out.push(relative(dir, p).replaceAll('\\', '/'));
    }
  };
  await walk(dir);
  return out;
}
export const versionDir = (dir: string, n: number) => join(dir, '.atelier', String(n).padStart(2, '0'));

export async function versions(dir: string): Promise<number[]> {
  return (await readdir(join(dir, '.atelier')).catch(() => [])).filter((n) => /^\d+$/.test(n) && existsSync(join(dir, '.atelier', n, 'code'))).map(Number).sort((a, b) => a - b);
}
async function fingerprint(root: string, files: string[]): Promise<string> {
  const h = createHash('sha256');
  for (const f of files) h.update(f + '\0').update(await readFile(join(root, f))).update('\0');
  return h.digest('hex');
}

/** Uloží současný stav. Beze změny vrátí číslo poslední verze, takže opakovaná kontrola historii nezaplní. */
export async function snapshot(dir: string, protect = 0): Promise<{ n: number; fresh: boolean }> {
  const files = await codeFiles(dir), hash = await fingerprint(dir, files), all = await versions(dir), prev = all.at(-1);
  if (prev && (await readFile(join(versionDir(dir, prev), 'hash.txt'), 'utf8').catch(() => '')) === hash) return { n: prev, fresh: false };
  const n = (prev ?? 0) + 1, to = versionDir(dir, n);
  await mkdir(join(to, 'code'), { recursive: true });
  for (const f of files) { await mkdir(dirname(join(to, 'code', f)), { recursive: true }); await cp(join(dir, f), join(to, 'code', f)); }
  await writeFile(join(to, 'hash.txt'), hash);
  for (const old of [...all, n].slice(0, -KEEP)) if (old !== protect) await rm(versionDir(dir, old), { recursive: true, force: true });
  return { n, fresh: true };
}

/** Vrátí kód přesně do stavu verze. Současný stav se předtím uloží, aby se nedalo nic ztratit. */
export async function restore(dir: string, n: number): Promise<number> {
  const all = await versions(dir);
  if (!all.includes(n)) throw new Problem('NO_VERSION', `Verze ${n} není.`, all.length ? `Jsou: ${all.join(', ')}.` : 'Verzi uloží každé check_scene.');
  const hash = await readFile(join(versionDir(dir, n), 'hash.txt'), 'utf8'), from = join(versionDir(dir, n), 'code'), want = await codeFiles(from);
  const saved = (await fingerprint(dir, await codeFiles(dir))) === hash ? n : (await snapshot(dir, n)).n;
  for (const f of await codeFiles(dir)) if (!want.includes(f)) await rm(join(dir, f));
  for (const f of want) { const to = join(dir, f); if (!to.startsWith(dir + sep)) continue; await mkdir(dirname(to), { recursive: true }); await cp(join(from, f), to); }
  return saved;
}

export const readState = (dir: string): Promise<State> => readFile(join(dir, '.atelier/state.json'), 'utf8').then(JSON.parse).catch(() => ({ checks: [], details: false }));
export async function saveState(dir: string, s: State): Promise<void> {
  await mkdir(join(dir, '.atelier'), { recursive: true });
  await writeFile(join(dir, '.atelier/state.json'), JSON.stringify({ ...s, checks: s.checks.slice(-40) }, null, 1));
}

// ---------- jedna změna projektu po druhé ----------
const queue = new Map<string, Promise<unknown>>();
export function locked<T>(dir: string, job: () => Promise<T>): Promise<T> {
  const run = (queue.get(dir) ?? Promise.resolve()).then(job, job);
  queue.set(dir, run.catch(() => {}));
  return run;
}
