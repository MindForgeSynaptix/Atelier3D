// Fáze 4: React Three Fiber a Panda3D. React potřebuje esbuild (ATELIER_ESBUILD nebo vendor/esbuild) a zatím i internet, jinak se přeskočí.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { connect } from './klient.ts';

const ROOT = join(import.meta.dirname, '..'), foto = process.env.ATELIER_FOTO;
let c: Awaited<ReturnType<typeof connect>>;
const net = !existsSync(join(ROOT, 'vendor/react/fiber.js'));
before(async () => { c = await connect(net ? { ATELIER_REACT_ZE_SITE: '1' } : { ATELIER_BEZ_SITE: '1' }); }); after(() => c.close());
const at = (...p: string[]) => join(c.work, ...p);
const edit = async (file: string, from: string | RegExp, to: string) => { const t = await readFile(at(file), 'utf8'), n = t.replace(from, () => to); assert.notEqual(n, t, `nic se nezměnilo: ${file}`); await writeFile(at(file), n); };
const esbuild = [process.env.ATELIER_ESBUILD, join(ROOT, 'vendor/esbuild/esbuild.exe')].find((f) => f && existsSync(f));
const ready = esbuild && (!net || await fetch('https://esm.sh/react@19.3.1', { signal: AbortSignal.timeout(8000) }).then((r) => r.ok, () => false));

describe('React Three Fiber', { skip: ready ? false : 'chybí esbuild nebo internet' }, () => {
  test('šablona projde kontrolou, vyveze se a změna v .tsx se projeví', async () => {
    const s = await c.call('start_project', { name: 'Můj React', engine: 'react' }); assert.ok(!s.error, s.text); assert.match(s.text, /src\/App\.tsx/);
    const r = await c.call('check_scene', { project: 'muj-react' }); assert.match(r.text, /^CHECK 1 \| (OK|FIX)/, r.text); assert.doesNotMatch(r.text, /FLOATING|NO_LIGHT|NO_SHADOWS|AUDIT_FAILED|EMPTY|BUILD_FAILED|CONSOLE_WARNING|EXTERNAL|HTTP/, r.text); assert.match(r.text, /velikost 30 × /);
    if (foto) await writeFile(join(foto, 'react.jpg'), Buffer.from(r.image!, 'base64'));
    await edit('muj-react/src/App.tsx', '<OrbitControls', '<mesh name="krabice" position={[-1.5, 2, 0]} castShadow><boxGeometry args={[0.6, 0.6, 0.6]} /><meshStandardMaterial color="#a33" /></mesh>\n      <OrbitControls');
    const f = await c.call('check_scene', { project: 'muj-react' }); assert.match(f.text, /FLOATING: krabice/, f.text);
    await edit('muj-react/src/App.tsx', '-1.5, 2, 0', '-1.5, 0.3, 0');
    const x = await c.call('export_project', { project: 'muj-react' }); assert.ok(!x.error, x.text); assert.match(x.text, /běží/);
  });
  test('chyba překladu, cizí balíček a chyba za běhu mají soubor a místo', async () => {
    await c.call('start_project', { name: 'Chyby React', engine: 'react' }); const app = 'chyby-react/src/App.tsx';
    await edit(app, '</Canvas>', ''); const a = await c.call('check_scene', { project: 'chyby-react' }); assert.match(a.text, /BUILD_FAILED[\s\S]*src\/App\.tsx:\d+/, a.text); assert.ok(!a.image);
    const e = await c.call('export_project', { project: 'chyby-react' }); assert.match(e.text, /NOT_READY/);
    await edit(app, /\n\s*\);\s*\}\s*$/, '</Canvas>\n  );\n}\n'); await edit(app, "import { Barrel }", "import { Physics } from '@react-three/rapier';\nimport { Barrel }"); await edit(app, '<Report />', '<Report /><Physics />');
    const b = await c.call('check_scene', { project: 'chyby-react' }); assert.match(b.text, /UNKNOWN_PACKAGE[\s\S]*rapier[\s\S]*drei/, b.text);
    await edit(app, "import { Physics } from '@react-three/rapier';\n", ''); await edit(app, '<Physics />', ''); await edit('chyby-react/src/Barrel.tsx', 'if (!inner.current) return;', 'if (!inner.current) return; nicTakoveho(5);');
    const d = await c.call('check_scene', { project: 'chyby-react' }); assert.match(d.text, /nicTakoveho/, d.text); assert.match(d.text, /src\/Barrel\.tsx, řádek „[^“]*nicTakoveho/, d.text);
  });
});

test('Vite dostane stránku bez import mapy', async () => {
  const code = (await readFile(join(ROOT, 'sablony/r3f/vite.config.ts'), 'utf8')).replace(/^import .*$/gm, '').replace(/: Plugin/, '').replace(/export default[\s\S]*$/, 'export { atelier };'), dir = await mkdtemp(join(tmpdir(), 'atelier-vite-'));
  await writeFile(join(dir, 'v.mjs'), code); const { atelier } = await import(pathToFileURL(join(dir, 'v.mjs')).href);
  const out = atelier.transformIndexHtml.handler('<script type="importmap">{\n"imports":{}}</script>\n<script type="module" src="./dist/app.js"></script>'); assert.equal(out, '<script type="module" src="/src/main.tsx"></script>'); await rm(dir, { recursive: true });
});

test('bez knihoven to řekne a složku nezaloží', async () => {
  const k = await connect({ ATELIER_ESBUILD: 'neni' }); try { const r = await k.call('start_project', { name: 'Zkouška', engine: 'react' }); assert.ok(r.error); assert.match(r.text, /NO_REACT/); assert.ok(!existsSync(join(k.work, 'zkouska'))); } finally { await k.close(); }
});

test('bez Pandy i bez uv to řekne a složku nezaloží', { skip: existsSync(join(ROOT, 'vendor/panda3d')) && 'Panda je v modulu, hlídá to zkouška balíčku' }, async () => {
  const k = await connect({ PATH: '', Path: '' }); try { const r = await k.call('start_project', { name: 'Hra', engine: 'panda' }); assert.ok(r.error); assert.match(r.text, /NO_PANDA/); assert.ok(!existsSync(join(k.work, 'hra'))); } finally { await k.close(); }
});

test('Panda3D: kontrola Python nespustí, řekne příkaz a ohodnotí snímek', async () => {
  const s = await c.call('start_project', { name: 'Hra "v" Pandě', engine: 'panda' }), dir = at('hra-v-pande'); assert.ok(!s.error, s.text); assert.match(s.text, /main\.py/);
  const code = await readFile(join(dir, 'main.py'), 'utf8'); assert.match(code, /parent \/ "assets" \/ "sud\.glb"/); assert.match(code, /window-title Hra  v  Pandě\\n/);
  const a = await c.call('check_scene', { project: 'hra-v-pande' }); assert.match(a.text, /ČEKÁ NA SNÍMEK[\s\S]*main\.py --snimek nahled\.png/); assert.ok(!a.image);
  await cp(join(ROOT, 'vendor/three/../../testy/data/snimek.png'), join(dir, 'nahled.png')); const later = new Date(Date.now() + 5000); await utimes(join(dir, 'nahled.png'), later, later);
  const b = await c.call('check_scene', { project: 'hra-v-pande' }); assert.match(b.text, /^CHECK \d+ \| OK/, b.text); assert.ok(b.image);
  assert.match(s.text, /main\.py --snimek nahled\.png/); assert.ok(existsSync(join(dir, 'atelier_panda.py')));
  await writeFile(join(dir, 'main.py'), code + '\n# game.accept("arrow-up", print)\ngame.accept("arrow-up", print)\n'); const k = await c.call('check_scene', { project: 'hra-v-pande' }); assert.match(k.text, /FIX\n1\. main\.py:\d+: Taková klávesa v Pandě není[\s\S]*arrow_up/, k.text); await writeFile(join(dir, 'main.py'), code);
  const x = await c.call('export_project', { project: 'hra-v-pande' }); assert.match(x.text, /PAGE_NOT_FOUND/);
});

test('knihovna ve vendor/ se použije místo sítě a vyveze se uvnitř stránky', async () => {
  const vendor = await mkdtemp(join(tmpdir(), 'atelier-vendor-')); await cp(join(ROOT, 'vendor/three'), join(vendor, 'three'), { recursive: true });
  for (const [f, t] of Object.entries({ 'babylonjs/babylon.js': 'window.BABYLON = { verze: 1 };', 'babylonjs/license.md': 'Apache', 'babylonjs-loaders/babylonjs.loaders.min.js': 'BABYLON.modely = 1;', 'cesium/Build/Cesium/Cesium.js': 'window.Cesium = {};', 'cesium/Build/Cesium/Widgets/widgets.css': 'a{}', 'cesium/Build/Cesium/Workers/a.js': '1' })) { await mkdir(join(vendor, f, '..'), { recursive: true }); await writeFile(join(vendor, f), t); }
  const k = await connect({ ATELIER_VENDOR: vendor }); try {
    for (const engine of ['babylon', 'cesium', 'aframe']) assert.ok(!(await k.call('start_project', { name: engine, engine })).error);
    const page = await readFile(join(k.work, 'babylon/index.html'), 'utf8'); assert.doesNotMatch(page, /jsdelivr/); assert.match(page, /\.\/vendor\/babylonjs\/babylon\.js/); assert.ok(existsSync(join(k.work, 'babylon/vendor/babylonjs/license.md')));
    assert.match(await readFile(join(k.work, 'aframe/index.html'), 'utf8'), /jsdelivr/); // co ve vendor/ není, zůstává na síti
    assert.ok(existsSync(join(k.work, 'cesium/vendor/cesium/Build/Cesium/Workers/a.js'))); assert.doesNotMatch(await readFile(join(k.work, 'cesium/index.html'), 'utf8'), /jsdelivr/);
    await writeFile(join(k.work, 'babylon/index.html'), page.slice(0, page.indexOf('<body')) + `<body><canvas></canvas><script type="module">document.body.style.background = BABYLON.verze + BABYLON.modely === 2 ? 'linear-gradient(red,blue)' : '#fff'; if (!BABYLON.modely) throw new Error('chybí');</script></body></html>`);
    const x = await k.call('export_project', { project: 'babylon' }); assert.ok(!x.error, x.text); assert.doesNotMatch(x.text, /Potřebuje internet/); assert.match(await readFile(join(k.work, 'babylon/out/babylon.html'), 'utf8'), /window\.BABYLON = \{ verze: 1 \}/);
  } finally { await k.close(); await rm(vendor, { recursive: true, force: true }); }
});

const PY = join(ROOT, 'vendor/panda3d', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
test('skutečná hra v Pandě udělá snímek a projde kontrolou', { skip: existsSync(PY) ? false : 'chybí vendor/panda3d' }, async () => {
  const s = await c.call('start_project', { name: 'Sudy', engine: 'panda' }), dir = at('sudy'); assert.ok(!s.error, s.text); const play = (...keys: string[]) => new Promise<string>((ok) => execFile(PY, ['main.py', '--snimek', 'nahled.png', ...keys], { cwd: dir, windowsHide: true, timeout: 90000 }, (e, o, err) => ok(`${e ? 'CHYBA' : 'OK'}\n${o}${err}`)));
  const first = await play(); assert.match(first, /^OK\n[\s\S]*snímek: nahled\.png/, first);
  const a = await c.call('check_scene', { project: 'sudy' }); assert.match(a.text, /^CHECK \d+ \| OK/, a.text); if (foto) await writeFile(join(foto, 'panda.png'), await readFile(join(dir, 'nahled.png')));
  await edit('sudy/main.py', '        self.accept("escape", sys.exit)', `        self.accept("escape", sys.exit)
        import atelier_panda as ap
        for i, make in enumerate((ap.box, ap.cone, ap.cylinder, ap.sphere)):
            make(self.render, color=(0.8, 0.1, 0.1), pos=(i - 1.5, 1.5, 0), name="tvar" + str(i))
        self.accept("arrow_left", lambda: self.render.find("tvar0").set_x(-3))`);
  assert.match(await play('--klavesy', 'arrow_left:5'), /^OK\nklávesa arrow_left: pohnulo se tvar0 1\.50 m/); assert.match(await play('--klavesy', 'arrow-left:5'), /^CHYBA[\s\S]*UNKNOWN_KEY[^\n]*arrow_left/); assert.match(await play('--klavesy', 'space'), /^CHYBA[\s\S]*KEY_DEAD/);
  await edit('sudy/main.py', 'self.camera.look_at(0.3, -0.3, 0.45)', 'self.camera.look_at(0.3, -300, 900)'); assert.match((await c.call('check_scene', { project: 'sudy' })).text, /ČEKÁ NA SNÍMEK/);
  assert.match(await play(), /^OK/); assert.match((await c.call('check_scene', { project: 'sudy' })).text, /EMPTY_IMAGE/);
  await edit('sudy/main.py', 'self.camera.look_at(', 'self.camera.podivej_se('); const bad = await play(); assert.match(bad, /^CHYBA[\s\S]*main\.py", line \d+[\s\S]*podivej_se/, bad);
});
