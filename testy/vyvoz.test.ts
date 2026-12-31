// Fáze 2: zkouška jednoho dílu a vývoz. Vyvezený soubor se otevírá ze složky, kde vedle něj nic neleží.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Browser, inspect } from '../src/preview.ts';
import { closeServer, publish } from '../src/serve.ts';
import { connect } from './klient.ts';

let c: Awaited<ReturnType<typeof connect>>;
before(async () => { c = await connect(); });
after(() => c.close());
const at = (...p: string[]) => join(c.work, ...p);
const alone = async (file: string) => { const dir = at('jinde-' + file.replace(/\W/g, '-')); await mkdir(dir); await rename(at(file), join(dir, 'x.html')); return inspect({ url: pathToFileURL(join(dir, 'x.html')).href, single: true, announces: true, views: 1, allow: () => false }); };
const DIL = (body: string, params = 'vyska: { default: 1, min: 0.2, max: 3 }') => `export const meta = { name: 'dil', about: 'x', params: { ${params} } };\nexport function create(THREE, p, rng) {\n  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(1, p.vyska, 1).translate(0, p.vyska / 2, 0), new THREE.MeshStandardMaterial({ color: '#a55' }));\n  m.name = 'kvadr'; g.add(m);\n  ${body}\n  return g;\n}\n`;

describe('vývoz a díly', { concurrency: 3 }, () => {
  test('scéna v jednom souboru: díly, popis i knihovna uvnitř, bez internetu', async () => {
    const project = 'scena'; await c.call('start_project', { name: 'Scéna' }); await c.call('update_scene', { project, title: 'Skála u moře', set: [{ id: 'skala', part: 'rock', on: 'zem', at: [0, 0] }, { id: 'les', part: 'biome', on: 'zem', params: { kind: 'forest' } }] });
    const r = await c.call('export_project', { project }); assert.match(r.text, /^Uloženo: \S*scena\/out\/scena\.html \(\d/, r.text); assert.match(r.text, /Internet nepotřebuje/); assert.ok(r.image);
    assert.ok(!existsSync(at('scena/.atelier/vyvoz.html')), 'koncept po sobě uklidí');
    const x = await alone('scena/out/scena.html'); assert.deepEqual(x.issues.filter((i) => i.level === 'error'), []); assert.equal(x.title, 'Skála u moře'); assert.ok(x.stats.triangles > 1000);
  });

  test('hra ze systémů, vlastní moduly, styl, obrázek, model a adresa skládaná za běhu', async () => {
    const project = 'hra'; await c.call('start_project', { name: 'Hra', template: 'game' }); const dir = at(project), png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    for (const d of ['assets', 'moje']) await mkdir(join(dir, d)); await writeFile(join(dir, 'assets/tečka 1.png'), Buffer.from(png, 'base64')); await writeFile(join(dir, 'styl.css'), 'body{--t:url("assets/tečka 1.png")}');
    await writeFile(join(dir, 'moje/a.js'), "import { b } from './b.js';\nexport const a = () => b + 1;\nexport const kde = import.meta.url;\n"); await writeFile(join(dir, 'moje/b.js'), "import * as a from './a.js';\nexport const b = 41, zpet = () => a.a();\n"); await writeFile(join(dir, 'moje/level-2.js'), 'export default 7;\n'); await writeFile(join(dir, 'moje/data.json'), '{"text":"</script><b>"}');
    const html = await readFile(join(dir, 'index.html'), 'utf8'), code = `
      const n = 2, box = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial({ map: await new THREE.TextureLoader().loadAsync('./assets/tečka 1.png') })); box.position.set(0, 1, -4); box.name = 'kostka'; scene.add(box);
      const level = (await import(\`./moje/level-\${n}.js\`)).default, data = await (await fetch(new URL('data.json', kde))).json(); document.title = [a(), level, data.text.length, getComputedStyle(document.body).getPropertyValue('--t').slice(0, 14)].join();`;
    const spot = /\/\/ … hra …[^\n]*/; assert.match(html, spot); await writeFile(join(dir, 'index.html'), html.replace('</head>', '<link rel="stylesheet" href="styl.css">\n</head>').replace('<script type="module">', "<script type=\"module\">\nimport { a, kde } from './moje/a.js';").replace(spot, () => code));
    const r = await c.call('export_project', { project }); assert.match(r.text, /^Uloženo/, r.text);
    const x = await alone('hra/out/hra.html'); assert.deepEqual(x.issues.filter((i) => i.level === 'error'), []); assert.equal(x.title, '42,7,12,url("data:imag');
  });

  test('aplikace: složka jde otevřít, nainstalovat a běží bez serveru dál', async () => {
    const project = 'apka'; await c.call('start_project', { name: 'Apka' }); await c.call('update_scene', { project, title: 'Moje "apka"', set: [{ id: 'dub', part: 'thing', on: 'zem', at: [0, 0], params: { kind: 'dub' } }] });
    const r = await c.call('export_project', { project, format: 'app' }); assert.match(r.text, /složka \S*apka\/out\/apka-aplikace/, r.text); const dir = at('apka/out/apka-aplikace'), m = JSON.parse(await readFile(join(dir, 'app.webmanifest'), 'utf8')); assert.equal(m.name, 'Moje apka'); assert.equal(m.display, 'fullscreen');
    const b = await Browser.open([640, 400]); try { await b.page(); const url = await publish(dir); await b.send('Page.enable'); await b.send('Page.navigate', { url }); let ok = false; for (let i = 0; i < 80 && !ok; i++) { await new Promise((q) => setTimeout(q, 150)); ok = await b.eval(`(async () => { const w = await navigator.serviceWorker?.getRegistration(); if (!w?.active) return false; const k = await caches.keys(); return k.length === 1 && !!(await caches.match('index.html')); })()`).catch(() => false); } assert.ok(ok, 'aplikace se neuložila pro běh bez internetu'); } finally { await b.close(); closeServer(); }
  });

  test('stránka s chybou se nevyveze a starší vývoz zůstane', async () => {
    const project = 'vadna'; await c.call('start_project', { name: 'Vadná' }); await mkdir(at('vadna/out')); await writeFile(at('vadna/out/vadna.html'), 'starý'); await writeFile(at('vadna/parts/dil.js'), DIL('g.neni.nic = 1;')); await c.call('update_scene', { project, set: [{ id: 'd', part: 'dil', on: 'zem' }] });
    const r = await c.call('export_project', { project }); assert.ok(r.error); assert.match(r.text, /^NOT_READY[\s\S]*PART_ERROR[\s\S]*parts\/dil\.js:5/); assert.equal(await readFile(at('vadna/out/vadna.html'), 'utf8'), 'starý');
    assert.match((await c.call('export_project', { project, item: 'd' })).text, /^BAD_PARAM/);
  });

  test('GLB: celá scéna i jedna věc, kopie jako obyčejné sítě', async () => {
    const project = 'model'; await c.call('start_project', { name: 'Model' }); await c.call('update_scene', { project, set: [{ id: 'maják', part: 'lighthouse', on: 'zem', at: [5, 5] }, { id: 'les', part: 'pine', on: 'zem', at: [-6, 0], scatter: { count: 12, gap: 1.5 } }] });
    const all = await c.call('export_project', { project, format: 'glb' }); assert.match(all.text, /model\.glb/, all.text); const one = await c.call('export_project', { project, format: 'glb', item: 'maják' }); assert.match(one.text, /majak\.glb/, one.text);
    const read = async (f: string) => { const d = await readFile(at('model/out', f)); return JSON.parse(d.toString('utf8', 20, 20 + d.readUInt32LE(12))); }, big = await read('model.glb'), small = await read('majak.glb');
    assert.ok(!big.extensionsUsed?.includes('EXT_mesh_gpu_instancing')); assert.ok(big.nodes.length > 60); assert.ok(small.nodes.length < 45); assert.ok(small.meshes.length > 5);
    assert.match((await c.call('export_project', { project, format: 'glb', item: 'hrad' })).text, /^UNKNOWN_ID[\s\S]*maják/);
  });

  test('zkouška dílu: dobrý projde, vadný dostane opravy s řádkem', async () => {
    const project = 'dily'; await c.call('start_project', { name: 'Díly' });
    const good = await c.call('preview_part', { project, part: 'rock' }); assert.match(good.text, /^PART rock \| OK \| 1\.\d+ × /, good.text); assert.ok(good.image);
    const say = async (code: string) => { await writeFile(at('dily/parts/dil.js'), code); return (await c.call('preview_part', { project, part: 'dil' })).text; };
    const a = await say(DIL("if (p.pocet === 0) g.neni.nic = 1;\n  m.position.set(3, 1, 0);", 'vyska: { default: 1, min: 0.2, max: 3 }, pocet: { default: 2, min: 0, max: 4 }, volny: { default: 1 }'));
    assert.match(a, /\| BROKEN \|/); assert.match(a, /PARAM_BREAKS[^\n]*pocet=0[^\n]*parts\/dil\.js:5/); for (const k of ['NOT_ON_GROUND', 'OFF_CENTER', 'NO_RANGE']) assert.match(a, new RegExp(k), a);
    const b = await say(DIL('g.rotation.y = Math.random();', 'vyska: { default: 1, min: 0.2, max: 3 }')); assert.match(b, /NOT_REPEATABLE/, b);
    const d = await say(DIL('', 'vyska: { default: 1, min: 0.2, max: 3 }, barvy: { default: 2, min: 0, max: 4 }')); assert.match(d, /\| FIX \|[\s\S]*PARAM_DEAD: dil: „barvy“ nic/, d);
    assert.match((await c.call('preview_part', { project, part: 'rok' })).text, /^UNKNOWN_PART[\s\S]*rock/); assert.match((await c.call('preview_part', { project, part: 'rock', params: { velikost: 2 } })).text, /^UNKNOWN_PARAM/);
  });
});
