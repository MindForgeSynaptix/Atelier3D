// Zkouška balíčku jako na čistém počítači: rozbalí ZIP do dočasné složky s mezerou a češtinou, vezme jen složky Windows z PATH,
// zavře síť a projde scénu, všechny webové enginy, vývoz a hlášky bez Blenderu a bez Pandy.
// node nastroje/over-balicek.mjs [balíček.zip] [--node <node.exe>]
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = import.meta.dirname, args = process.argv.slice(2), at = args.indexOf('--node'), node = at >= 0 ? resolve(args.splice(at, 2)[1]) : process.execPath, windows = process.env.SystemRoot ?? 'C:\\Windows';

if (args[0] !== '--uvnitr') {
  const { version } = JSON.parse(await readFile(join(HERE, '../package.json'), 'utf8')), zip = resolve(args[0] ?? join(HERE, `../dist/Atelier3D-${version}.zip`));
  if (!existsSync(zip)) { console.error(`${zip} není, nejdřív node nastroje/balicek.mjs`); process.exit(1); }
  const base = await mkdtemp(join(tmpdir(), 'atelier-balicek-')), dir = join(base, 'Čistý počítač'); await mkdir(dir);
  let code = 1;
  try {
    execFileSync(join(windows, 'System32/tar.exe'), ['-xf', zip, '-C', dir]); const root = join(dir, 'Atelier3D');
    // prostředí bez Node, uv, Pythonu a Blenderu
    const env = Object.fromEntries(['SystemRoot', 'SystemDrive', 'TEMP', 'TMP', 'USERPROFILE', 'LOCALAPPDATA', 'APPDATA', 'ProgramFiles', 'ProgramFiles(x86)', 'ProgramData', 'NUMBER_OF_PROCESSORS'].map((k) => [k, process.env[k]]).filter(([, v]) => v));
    env.PATH = [join(windows, 'System32'), windows].join(';'); env.ATELIER_BLENDER = join(dir, 'neni.exe'); env.ATELIER_BEZ_SITE = '1'; env.ATELIER_ZKOUSKA = join(dir, 'Golem');
    code = spawnSync(node, [join(root, 'nastroje/over-balicek.mjs'), '--uvnitr'], { cwd: dir, env, stdio: 'inherit', windowsHide: true }).status ?? 1;
  } finally { await rm(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); }
  process.exit(code);
}

const { connect } = await import(pathToFileURL(join(HERE, '../testy/klient.ts')).href), root = join(HERE, '..'), golem = process.env.ATELIER_ZKOUSKA;
// stejně jako obchod: pracovní složka je modul sám, projekty patří do dat Golema
const before = (await readdir(root)).join(), c = await connect({ ATELIER_GOLEM: golem }, root); let bad = 0;
const ok = (what, r, want, wrong = /^$/) => { const good = want.test(r.text) && !wrong.test(r.text); if (!good) bad++; console.log(`${good ? 'OK   ' : 'CHYBA'} ${what}${good ? '' : `\n${r.text.slice(0, 700)}`}`); };
try {
  console.log(`node ${process.version}, složka ${fileURLToPath(new URL('..', import.meta.url))}`);
  ok('založí scénu', await c.call('start_project', { name: 'Louka', template: 'scene' }), /založený/);
  ok('přidá strom', await c.call('update_scene', { project: 'louka', set: [{ id: 'strom', part: 'thing', on: 'zem', at: [2, 0], params: { kind: 'dub' } }] }), /./, /^UNKNOWN|^PART_ERROR/);
  ok('zkontroluje ji v prohlížeči', await c.call('check_scene', { project: 'louka' }), /^CHECK 1 \| OK/);
  ok('vyveze jeden soubor', await c.call('export_project', { project: 'louka' }), /běží/);
  for (const engine of ['react', 'babylon', 'playcanvas', 'aframe', 'cesium']) { ok(`${engine}: založí`, await c.call('start_project', { name: engine, engine }), /založený/); ok(`${engine}: kontrola`, await c.call('check_scene', { project: engine }), /^CHECK 1 \| (OK|FIX)/, /BUILD_FAILED|BLOCKED_NETWORK|JS_ERROR/); }
  await c.call('start_project', { name: 'Model', template: 'model' });
  ok('bez Blenderu to řekne', await c.call('run_blender', { project: 'model', script: 'blender/model.py' }), /BLENDER_NOT_FOUND/);
  ok('bez Pandy to řekne', await c.call('start_project', { name: 'Hra', engine: 'panda' }), /NO_PANDA/);
  const there = existsSync(join(golem, 'data/atelier3d/louka/scene.json')), clean = (await readdir(root)).join() === before; if (!there || !clean) bad++;
  console.log(`${there && clean ? 'OK   ' : 'CHYBA'} projekty jsou v datech Golema, složka modulu zůstala, jak byla`);
} finally { await c.close(); }
console.log(bad ? `NEPROŠLO: ${bad}` : 'V POŘÁDKU'); process.exit(bad ? 1 : 0);
