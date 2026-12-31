// Rychlé zkoušky bez prohlížeče: protokol, založení, změny scény, verze, karty, díly.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT, connect } from './klient.ts';
import { loadCards } from '../src/cards.ts';
import { readLiteral, readPart } from '../src/parts.ts';
import { ITEM, LIGHTS, SEASONS } from '../src/scene.ts';
import { closure, libraryFile, provide } from '../src/libraries.ts';
import { compose } from '../src/report.ts';
import { allowed } from '../src/tools.ts';
import { loadSystems } from '../src/systems.ts';
import { build as buildElements } from '../nastroje/prvky.mjs';
import { build as buildThings } from '../nastroje/veci.mjs';
import { pathToFileURL } from 'node:url';
import { KINDS, LANDS, checkThing, findThings } from '../src/things.ts';

let c: Awaited<ReturnType<typeof connect>>;
before(async () => { c = await connect(); });
after(() => c.close());
const scene = async (name: string) => JSON.parse(await readFile(join(c.work, name, 'scene.json'), 'utf8'));

test('protokol: verze, seznam nástrojů, neznámá metoda, vadný řádek', async () => {
  assert.equal(c.hello.result.protocolVersion, '2025-11-25'); assert.equal(c.hello.result.serverInfo.name, 'atelier3d');
  const { tools } = (await c.ask('tools/list')).result;
  assert.deepEqual(tools.map((t: any) => t.name), ['start_project', 'get_card', 'list_parts', 'update_scene', 'check_scene', 'preview_part', 'make_texture', 'find_asset', 'blender_live', 'export_project', 'run_blender', 'check_model', 'process_model', 'job_status']);
  for (const t of tools) assert.ok(t.description.length < 700, `${t.name} má dlouhý popis`); // Golem ho ořízne na 1 000 znaků
  // llama.cpp podle popisu omezuje, co model smí napsat: chybějící pole by nikdy neposlal
  assert.deepEqual(Object.keys(tools.find((t: any) => t.name === 'update_scene').inputSchema.properties.set.items.properties).sort(), [...ITEM].sort());
  assert.ok(JSON.stringify(tools).length < 13000, `nástroje zabírají moc kontextu: ${JSON.stringify(tools).length}`);
  assert.equal((await c.ask('neco/divneho')).error.code, -32601);
  c.child.stdin.write('tohle neni json\n'); assert.deepEqual((await c.ask('ping')).result, {});
  assert.ok(c.raw.every((l) => JSON.parse(l).jsonrpc === '2.0'), 'na stdout smí jen protokol');
});

test('start_project: tři šablony, jméno, nic nepřepíše', async () => {
  const s = await c.call('start_project', { name: 'Větrný mlýn: Žluťoučký' }); assert.ok(!s.error, s.text); assert.match(s.text, /vetrny-mlyn-zlutoucky/); assert.match(s.text, /\nNEXT: /);
  const html = await readFile(join(c.work, 'vetrny-mlyn-zlutoucky/index.html'), 'utf8'); assert.match(html, /<title>Větrný mlýn: Žluťoučký<\/title>/);
  assert.equal((await scene('vetrny-mlyn-zlutoucky')).title, 'Větrný mlýn: Žluťoučký');
  for (const template of ['object', 'game']) {
    assert.ok(!(await c.call('start_project', { name: `zk ${template}`, template })).error);
    const t = await readFile(join(c.work, `zk-${template}/index.html`), 'utf8'); assert.match(t, /\.\/vendor\/three\//); assert.doesNotMatch(t, /jsdelivr/); assert.ok(existsSync(join(c.work, `zk-${template}/src/surfaces.js`)));
  }
  const again = await c.call('start_project', { name: 'zk game', template: 'scene' }); assert.ok(again.error); assert.match(again.text, /^EXISTS/);
  assert.match((await c.call('start_project', { name: '///' })).text, /^BAD_NAME/);
  assert.match((await c.call('start_project', { name: '<b>x</b> & y' })).text, /b-x-b-y/); assert.match(await readFile(join(c.work, 'b-x-b-y/index.html'), 'utf8'), /<title>&lt;b&gt;x/);
  assert.match((await c.call('start_project', {})).text, /^BAD_PARAM/); assert.match((await c.call('start_project', { name: 'x', template: 'vr' })).text, /Vyber: scene, object, game/);
});

test('projekt přímo do prázdné složky, do plné přibude podsložka', async () => {
  const f = join(c.work, 'prazdna'); await mkdir(join(f, '.golem'), { recursive: true });
  assert.ok(!(await c.call('start_project', { name: 'Hrad', folder: f })).error); assert.ok(existsSync(join(f, 'index.html'))); assert.match((await c.call('check_scene', { quick: true })).text, /^CHECK 1 \| OK/);
  assert.ok(!(await c.call('start_project', { name: 'Hrad', folder: f })).error); assert.ok(existsSync(join(f, 'hrad/index.html'))); assert.ok(existsSync(join(f, 'scene.json')));
});

test('update_scene: slučuje, maže, řadí povrchy a srovná čísla', async () => {
  await c.call('start_project', { name: 'les' });
  let r = await c.call('update_scene', { project: 'les', light: 'golden', set: [{ id: 'stromy', part: 'pine', on: 'ostrov', scatter: { count: '40', gap: 2, avoid: [0, 0, 6] } }, { id: 'ostrov', part: 'terrain', params: { radius: 30, height: 999 } }], remove: ['zem'] });
  assert.ok(!r.error, r.text); assert.match(r.text, /PARAM_CLAMPED ostrov.height: 999 → 60/);
  let s = await scene('les'); assert.deepEqual(s.items.map((i: any) => i.id), ['ostrov', 'stromy']); assert.equal(s.items[1].scatter.count, 40); assert.deepEqual(s.items[1].scatter.avoid, [[0, 0, 6]]); assert.equal(s.light, 'golden');
  r = await c.call('update_scene', { set: [{ id: 'stromy', scatter: { gap: 3 }, params: { height: 5 } }, { id: 'ostrov', height: 4 }] }); assert.ok(!r.error, r.text); // bez project = poslední
  s = await scene('les'); assert.equal(s.items[1].scatter.count, 40); assert.equal(s.items[1].scatter.gap, 3); assert.deepEqual(s.items[0].params, { radius: 30, height: 4 });
  r = await c.call('update_scene', { set: '[{"id":"skala","part":"rock","on":"ostrov","at":[4,2]}]' }); assert.ok(!r.error, r.text); // pole poslané jako text
  assert.match((await c.call('update_scene', { set: [{ id: 'skala', part: 'rock' }] })).text, /^NIC SE NEZMĚNILO/);
  assert.match((await c.call('update_scene', { season: 'autumn', set: [{ id: 'skala', part: 'rock' }] })).text, /skala: beze změny, přišlo jen id, part/);
  await c.call('update_scene', { set: [{ id: 'stromy', params: { height: null } }, { id: 'skala', at: null, scale: 2 }] });
  s = await scene('les'); assert.deepEqual(s.items[1].params, {}); assert.equal(s.items[2].at, undefined); assert.equal(s.items[2].scale, 2);
});

test('update_scene: chybný návrh nezmění nic a poradí', async () => {
  await c.call('start_project', { name: 'chyby' }); const file = join(c.work, 'chyby/scene.json'), was = await readFile(file, 'utf8');
  const good = { id: 'kamen', part: 'rock', on: 'zem', at: [1, 1] };
  for (const [args, code, hint] of [
    [{ set: [good, { id: 'a', part: 'pinee' }] }, 'UNKNOWN_PART', /pine/], [{ set: [good, { id: 'a', part: 'pine', params: { size: 3 } }] }, 'UNKNOWN_PARAM', /height/],
    [{ set: [{ id: 'a', part: 'pine', params: { height: 'velký' } }] }, 'BAD_PARAM', /0.5–30/], [{ set: [{ id: 'a', part: 'pine', on: 'more' }] }, 'UNKNOWN_SURFACE', /zem/],
    [{ set: [good, { id: 'a', part: 'pine', on: 'kamen' }] }, 'UNKNOWN_SURFACE', /zem/], [{ set: [{ id: 'nic', scale: 2 }] }, 'UNKNOWN_ID', /zem/], [{ remove: ['zem'] }, 'EMPTY_SCENE', /./],
    [{ light: 'sunset' }, 'BAD_PARAM', /./], [{ set: [{ id: 'a', part: 'pine', at: [1, 'x', 2] }] }, 'BAD_PARAM', /./], [{ set: [{ id: 'a', part: 'rock', params: { color: '#12' } }] }, 'BAD_PARAM', /./],
    [{ set: [{ id: 'a', part: 'pine', position: [1, 2, 3] }] }, 'UNKNOWN_PARAM', /at/], [{ set: [{ id: 'a', part: 'pine', scatter: { pocet: 3 } }] }, 'UNKNOWN_PARAM', /count/], [{ camera: { from: [1, 2] } }, 'BAD_PARAM', /./], [{}, 'NOTHING_TO_DO', /./], [{ barva: 1 }, 'BAD_PARAM', /set/],
  ] as const) { const r = await c.call('update_scene', { project: 'chyby', ...args }); assert.ok(r.error, JSON.stringify(args)); assert.ok(r.text.startsWith(code + ':'), `${JSON.stringify(args)} → ${r.text}`); assert.match(r.text, hint); assert.match(r.text, /\nNEXT: /); }
  assert.equal(await readFile(file, 'utf8'), was);
  assert.match((await c.call('update_scene', { project: 'neni', light: 'day' })).text, /^PROJECT_NOT_FOUND[\s\S]*chyby/);
  assert.match((await c.call('update_scene', { project: 'zk-game', light: 'day' })).text, /^NO_SCENE/);
  await writeFile(file, was.replace('],', ']')); // poškozený soubor
  assert.match((await c.call('update_scene', { project: 'chyby', light: 'day' })).text, /^(BAD_JSON|Uloženo|NIC SE NEZMĚNILO)/);
});

test('verze: beze změny se neukládá, restore vrátí vše přesně a nic neztratí', async () => {
  await c.call('start_project', { name: 'verze' }); const d = join(c.work, 'verze'), quick = () => c.call('check_scene', { project: 'verze', quick: true });
  assert.match((await quick()).text, /^CHECK 1 \| OK/); assert.match((await quick()).text, /^CHECK 1 /);
  const first = await readFile(join(d, 'scene.json')), rock = await readFile(join(d, 'parts/rock.js'));
  await c.call('update_scene', { light: 'night' }); await writeFile(join(d, 'parts/muj.js'), 'export const meta = { name: "muj", about: "", params: {} };\nexport function create() {}\n'); await writeFile(join(d, 'parts/rock.js'), '// pryč'); await mkdir(join(d, 'assets')); await writeFile(join(d, 'assets/a.js'), 'x'); await writeFile(join(d, 'poznamky.md'), 'x');
  const r = await c.call('update_scene', { project: 'verze', restore: 1 }); assert.ok(!r.error, r.text); assert.match(r.text, /uložený jako verze 2/);
  assert.deepEqual(await readFile(join(d, 'scene.json')), first); assert.deepEqual(await readFile(join(d, 'parts/rock.js')), rock); assert.ok(!existsSync(join(d, 'parts/muj.js'))); assert.ok(existsSync(join(d, 'assets/a.js')) && existsSync(join(d, 'poznamky.md')), 'podklady a poznámky se nemažou');
  await c.call('update_scene', { project: 'verze', restore: 2 }); assert.ok(existsSync(join(d, 'parts/muj.js'))); assert.match(await readFile(join(d, 'scene.json'), 'utf8'), /night/);
  assert.match((await c.call('update_scene', { project: 'verze', restore: 99 })).text, /^NO_VERSION[\s\S]*1, 2/);
  for (let i = 0; i < 24; i++) { await writeFile(join(d, 'src/x.js'), `// ${i}`); await quick(); }
  assert.equal((await readdir(join(d, '.atelier'))).filter((n) => /^\d+$/.test(n)).length, 20);
});

test('odkaz mimo projekt se neuloží ani nesmaže', async (t) => {
  await c.call('start_project', { name: 'odkaz' }); const out = join(c.work, 'venku'); await mkdir(out); await writeFile(join(out, 'cizi.js'), '// cizí');
  try { await symlink(out, join(c.work, 'odkaz/parts2'), 'junction'); } catch { return t.skip('odkaz nejde vytvořit'); }
  await c.call('check_scene', { project: 'odkaz', quick: true }); assert.ok(!existsSync(join(c.work, 'odkaz/.atelier/01/code/parts2')));
  await c.call('update_scene', { project: 'odkaz', light: 'night' }); await c.call('update_scene', { project: 'odkaz', restore: 1 }); assert.ok(existsSync(join(out, 'cizi.js')));
});

test('kód: zastaralé API se ohlásí se souborem a řádkem', async () => {
  await writeFile(join(c.work, 'zk-object/stary.js'), 'import * as THREE from "three";\nconst g = new THREE.Geometry();\n');
  const r = await c.call('check_scene', { project: 'zk-object', quick: true }); assert.match(r.text, /OLD_API: stary\.js:2 /); assert.match(r.text, /NEXT: oprav/);
});

test('karty: podle id, překlepu, slov i kódu chyby; vejdou se do odpovědi', async () => {
  assert.match((await c.call('get_card', { query: 'osvetleni' })).text, /^# /); assert.match((await c.call('get_card', { query: 'osvětlen' })).text, /^# |^Karta: osvetleni/);
  assert.match((await c.call('get_card', { query: 'strom' })).text, /rostliny-a-vitr/); assert.match((await c.call('get_card', { query: 'hra s nepřáteli' })).text, /hra-bludiste/);
  assert.match((await c.call('get_card', { query: 'FLOATING' })).text, /FLOATING[\s\S]*NEXT/); assert.match((await c.call('get_card', { query: 'xyzzy qwrt' })).text, /karta není[\s\S]*NEXT/);
  assert.match((await c.call('get_card', { query: 'uv-a-peceni' })).text, /`check_model`/); assert.match((await c.call('get_card', { query: 'threejs' })).text, /\.\/vendor\/three/);
  for (const card of await loadCards()) assert.ok(card.id && card.about && card.when, 'karta bez hlavičky');
});

test('díly: katalog, podrobnosti, vlastní díl první, vadný díl neshodí nic', async () => {
  await c.call('start_project', { name: 'dily' }); await writeFile(join(c.work, 'dily/parts/kolo.js'), 'export const meta = { name: \'kolo\', about: `Kolo`, params: { r: { default: -1.5e0, min: -2, max: .5 /* x */, }, }, };\nexport const create = () => 1;');
  await writeFile(join(c.work, 'dily/parts/zly.js'), 'export const meta = { name: "zly", params: { a: { default: process.exit(3) } } };\nexport function create() {}');
  const all = (await c.call('list_parts', { project: 'dily' })).text; assert.match(all, /\n- kolo \(vlastní\)[\s\S]*\n- terrain/); assert.match(all, /zly: BAD_PART, řádek 1/); assert.ok(all.length < 4000, String(all.length));
  assert.match((await c.call('list_parts', { project: 'dily', query: 'pine' })).text, /height = 4 \(0\.5–30\)[\s\S]*update_scene/); assert.match((await c.call('list_parts', { project: 'dily', query: 'strom' })).text, /pine[\s\S]*tree/);
  assert.match((await c.call('update_scene', { project: 'dily', set: [{ id: 'z', part: 'zly' }] })).text, /^BAD_PART/);
});

test('herní systémy: katalog, podrobnosti, hledání prvku i po česku', async () => {
  await c.call('start_project', { name: 'systemy', template: 'game' }); assert.ok(existsSync(join(c.work, 'systemy/systems/player.js')));
  const all = (await c.call('list_parts', { project: 'systemy' })).text; assert.ok(all.length < 3500, String(all.length)); for (const s of await loadSystems()) { assert.ok(!s.error, `${s.name}: ${s.error}`); assert.match(all, new RegExp(`\n- ${s.name}: `)); const one = (await c.call('list_parts', { project: 'systemy', query: s.name })).text; assert.match(one, /game\.setup/); assert.ok(one.length < 4000, `${s.name} ${one.length}`); }
  assert.match((await c.call('list_parts', { project: 'systemy', query: 'minimap' })).text, /Minimap: systém hud/); assert.match((await c.call('list_parts', { project: 'systemy', query: 'dveře' })).text, /- objects:/); assert.match((await c.call('list_parts', { project: 'systemy', query: 'matchmaking' })).text, /neumí/);
  assert.match((await c.call('get_card', { query: 'střílečka' })).text, /hra-ze-systemu/);
});

test('přehled herních prvků je aktuální a míří na skutečné systémy a karty', async () => {
  const { text, bad } = await buildElements(); assert.deepEqual(bad, []); assert.equal((await readFile(join(ROOT, 'docs/09-herni-prvky.md'), 'utf8')).replaceAll('\r\n', '\n'), text);
});

test('knihovna věcí: přehled je aktuální, odkazy platí a knihovna zůstává malá', async () => {
  const { text, bad, count } = await buildThings(); assert.deepEqual(bad, []); assert.ok(count.bytes <= 1_000_000, `knihovna nabyla na ${count.bytes} B`); assert.ok(count.species >= 1200 && count.biomes >= 27);
  assert.equal((await readFile(join(ROOT, 'docs/10-knihovna-veci.md'), 'utf8')).replaceAll('\r\n', '\n'), text);
});

test('knihovna věcí: hledání česky i anglicky, ve scéně i ve hře', async () => {
  for (const [q, want] of [['buk', '"kind":"buk"'], ['oak', '"kind":"dub"'], ['Muchomurka', '"kind":"muchomurka"'], ['spálená tráva', '"state":"burnt"'], ['forest', '"kind":"listnaty-les"'], ['dlážděná cesta', "'cobble'"], ['lavička', '"kind":"lavicka"'], ['horse', '"kind":"kun"'], ['vodopád', 'part "effect"'], ['nábytek', 'jidelni-stul'], ['zničený nábytek', '"state":"broken"']] as const) assert.ok((await findThings(q, false)).includes(want), q);
  assert.match(await findThings('dub', true), /things\.place\('dub', \[x, z\]\)/); assert.equal(await findThings('xyzzy', false), '');
  await c.call('start_project', { name: 'priroda' }); assert.ok(existsSync(join(c.work, 'priroda/things/species.js')));
  const one = (await c.call('list_parts', { project: 'priroda', query: 'bříza' })).text; assert.match(one, /"kind":"briza"/); assert.match(one, /^NEXT/m);
  const all = (await c.call('list_parts', { project: 'priroda', query: 'thing' })).text; assert.ok(all.length < 6000, String(all.length)); for (const [, g] of all.matchAll(/^(.+?) \(\d+\): /gm)) assert.match(await findThings(g!, false), /^Skupina /, g); const named = new Set((await Promise.all([...all.matchAll(/^(.+?) \(\d+\): /gm)].map(([, g]) => findThings(g!, false)))).join(', ').split(/[\s,]+/)); for (const k of KINDS) assert.ok(named.has(k), k);
  for (const l of LANDS) assert.ok((await c.call('list_parts', { project: 'priroda', query: 'biome' })).text.includes(l), l);
});

test('knihovna věcí: každý tvar ve všech stupních detailu je celý a není těžký', async () => {
  const THREE = await import(pathToFileURL(join(ROOT, 'vendor/three/build/three.module.js')).href), { createThings } = await import(pathToFileURL(join(ROOT, 'sablony/threejs/things/index.js')).href), t = createThings({ THREE }), bad: string[] = [];
  for (const k of KINDS) { let last = 1e9; for (const l of [0, 1, 2]) { const g = t.shape(k, {}, l), n = g.index.count / 3; if (g.attributes.position.array.some((v: number) => !Number.isFinite(v))) bad.push(`${k} ${l}: NaN`); if (n < 1 || n > last * 1.02 + 4) bad.push(`${k} ${l}: ${n} trojúhelníků, předtím ${last}`); if (l === 0 && n > 45_000) bad.push(`${k}: ${n} trojúhelníků`); last = n; g.dispose(); } }
  assert.deepEqual(bad, []);
});

test('knihovna věcí: neznámé jméno se nezapíše, české jméno se převede', async () => {
  const set = (part: string, params: any) => c.call('update_scene', { project: 'priroda', set: [{ id: 'x', part, on: 'zem', at: [2, 2], params }] }), before = JSON.stringify(await scene('priroda'));
  assert.match((await set('thing', { kind: 'dup' })).text, /UNKNOWN_THING[\s\S]*dub/); assert.match((await set('biome', { kind: 'mars' })).text, /UNKNOWN_BIOME[\s\S]*mimozemska/); assert.match((await set('thing', { kind: 'dub', state: 'shnily' })).text, /UNKNOWN_STATE[\s\S]*burnt/); assert.match((await set('thing', { kind: 'dub', season: 'leto' })).text, /UNKNOWN_SEASON[\s\S]*summer/); assert.equal(JSON.stringify(await scene('priroda')), before);
  assert.match((await set('herd', { kind: 'zidle' })).text, /NOT_ALIVE/); assert.match((await set('effect', { kind: 'vodopat' })).text, /UNKNOWN_EFFECT[\s\S]*vodopad/);
  await set('thing', { kind: 'Javor mléč', state: 'moss' }); assert.equal((await scene('priroda')).items.find((i: any) => i.id === 'x').params.kind, 'javor-mlec'); const p = { kind: 'Březový háj' }; checkThing('x', 'biome', p); assert.equal(p.kind, 'brezovy-haj');
});

test('zápis meta se čte bez spuštění kódu', () => {
  assert.deepEqual(readLiteral(`{ a: [1, -2.5, .5, 1e3,], 'b-c': "x\\n\\u010d", č: { d: true, e: null }, /* k */ f: 'it\\'s' // konec\n }`).value, { a: [1, -2.5, 0.5, 1000], 'b-c': 'x\nč', č: { d: true, e: null }, f: "it's" });
  for (const bad of ['{ a: f() }', '{ a: `${1}` }', '{ a: 1 + 1 }', '{ a: ', '{ a: x }', '["a"', '{ ...b }']) assert.throws(() => readLiteral(bad), bad);
  assert.match(readPart('a', 'export const meta = { name: "b", params: {} };\nexport function create() {}', true).error!, /meta\.name/);
});

test('jména světel a období sedí s jádrem scény', async () => {
  const core = await readFile(join(ROOT, 'sablony/threejs/src/runtime.js'), 'utf8'), keys = (n: string) => Object.keys(Function(`return ${new RegExp(`${n} = (\\{[\\s\\S]*?\\n\\});`).exec(core)![1]}`)());
  assert.deepEqual(keys('LIGHTS'), LIGHTS); assert.deepEqual(keys('SEASONS'), SEASONS);
});

test('knihovna: projekt dostane jen to, co používá, a nic nepřepíše', async () => {
  await c.call('start_project', { name: 'knihovna', template: 'object' }); const v = (f: string) => join(c.work, 'knihovna/vendor/three', f), js = (f: string) => v('examples/jsm/' + f);
  for (const f of ['build/three.module.js', 'build/three.core.js', 'LICENSE']) assert.ok(existsSync(v(f)), f); assert.ok(existsSync(js('controls/OrbitControls.js'))); assert.ok(!existsSync(js('loaders/GLTFLoader.js')));
  const page = join(c.work, 'knihovna/index.html'), text = await readFile(page, 'utf8'); await writeFile(page, text.replace("import { surface }", "import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';\nimport { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';\nimport { surface }"));
  await writeFile(js('controls/OrbitControls.js'), '// vlastní úprava'); assert.ok((await provide(join(c.work, 'knihovna'))) > 3);
  for (const f of ['loaders/GLTFLoader.js', 'utils/BufferGeometryUtils.js', 'libs/draco/gltf/draco_decoder.wasm']) assert.ok(existsSync(js(f)), f); // i nepřímé a ty, které se načítají až za běhu
  assert.equal(await readFile(js('controls/OrbitControls.js'), 'utf8'), '// vlastní úprava'); assert.equal(await provide(join(c.work, 'knihovna')), 0);
  assert.equal(libraryFile('three/addons/../../../../src/server.ts'), null); assert.deepEqual(await closure(['three/addons/neni.js', 'react']), []);
  // starší projekt s knihovnou z internetu zůstane, jak je
  const old = join(c.work, 'stary'); await mkdir(old); await writeFile(join(old, 'index.html'), '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js"}}</script><script type="module">import * as THREE from \'three\';</script>'); assert.equal(await provide(old), 0); assert.ok(!existsSync(join(old, 'vendor')));
});

test('knihovny: přibalené soubory sedí se seznamem otisků', async () => {
  const list = JSON.parse(await readFile(join(ROOT, 'vendor/otisky.json'), 'utf8')); assert.equal(list.three.version, '0.187.0');
  for (const [pack, { files }] of Object.entries<any>(list)) { const at = join(ROOT, 'vendor', pack); if (pack === 'esbuild' && !existsSync(at)) continue; // překladač v repozitáři není
    const have = (await readdir(at, { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)); assert.equal(have.length, Object.keys(files).length, pack);
    for (const f of have) assert.equal(createHash('sha256').update(await readFile(f)).digest('hex'), files[relative(at, f).replaceAll('\\', '/')], f); }
});

test('internet: projde jen knihovna v přesné verzi', () => {
  assert.ok(allowed('https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js'));
  for (const u of ['https://cdn.jsdelivr.net/npm/three/build/three.module.js', 'https://cdn.jsdelivr.net/npm/three@latest/x.js', 'https://evil.cz/https://cdn.jsdelivr.net/npm/a@1.0.0/x', 'http://127.0.0.1:9/x', 'https://cdn.jsdelivr.net/npm/three@0.187.0/x.js?data=1', 'https://cdn.jsdelivr.net.evil.cz/npm/a@1.0.0/x']) assert.ok(!allowed(u), u);
});

test('zpráva: kolo funkce přijde jednou a před detaily, u nehybné scény vůbec', () => {
  const r = (kind: string, controls: string[]) => ({ unseen: [], engine: 'three', kind, fps: 60, stats: null, units: [], issues: [], notes: [], shots: [], sheet: null, what: null, controls }) as any, base = { fresh: true, url: '', dir: 'x' }, last = [{ n: 1, status: 'FIX', errors: 0, warnings: 1 }];
  const go = (kind: string, controls: string[], state: any, found: any[] = []) => compose({ ...base, n: 2, found, r: r(kind, controls), state: { checks: last, details: false, ...state } });
  const game = go('game', [], {}); assert.match(game.text, /KOLO FUNKCE[\s\S]*NEXT: get_card query="kolo-funkce"/); assert.ok(game.works && !game.details);
  assert.match(go('game', [], { works: true }).text, /KOLO DETAILŮ/); assert.match(go('', ['Rozjet'], {}).text, /KOLO FUNKCE[\s\S]*Rozjet/); assert.match(go('', [], {}).text, /KOLO DETAILŮ/);
  const warn = [{ level: 'warning', code: 'FLOATING', text: 'x', hint: 'y' }], early = go('game', [], {}, warn); assert.match(early.text, /Nejdřív oprav bod 1\. Potom udělej KOLO FUNKCE/); assert.equal(early.text.match(/NEXT:/g)!.length, 1); assert.ok(early.works);
  assert.doesNotMatch(go('game', [], {}, [{ ...warn[0], level: 'error' }]).text, /KOLO FUNKCE/);
  // plynulá scéna s mnoha vykresleními není chyba; po sedmi kontrolách se už nic nepřidává
  const heavy = compose({ ...base, n: 2, found: [{ level: 'info', code: 'DRAW_CALLS', text: '566', hint: '' }], r: { ...r('', []), heavy: 566 }, state: { checks: last, details: true } }); assert.equal(heavy.row.status, 'OK'); assert.match(heavy.text, /Vykreslení je 566[^\n]*nic kvůli tomu nepřepisuj ani nemaž/);
  const many = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ n, status: 'OK', errors: 0, warnings: 0 })), late = (n: number, row = r('', [])) => compose({ ...base, n, found: [], r: row, state: { checks: many.slice(0, n - 1), details: true } }).text;
  assert.match(late(8), /8\. kontrola a je to v pořádku\. Nic dalšího nepřidávej/); assert.doesNotMatch(late(7), /Nic dalšího nepřidávej/); assert.match(late(8, r('game', [])), /zkušební hráč hru nedohrál/);
});

test('zpráva: nejvýš tři body, do 4 000 znaků, zhoršení nabídne návrat, po pěti kontrolách končí', () => {
  const found = Array.from({ length: 30 }, (_, i) => ({ level: 'warning' as const, code: 'FLOATING', text: 'x'.repeat(900) + i, hint: 'y'.repeat(900) })), base = { fresh: true, r: null, url: '', dir: 'x' };
  const a = compose({ ...base, n: 2, found, state: { checks: [{ n: 1, status: 'FIX', errors: 0, warnings: 1 }], details: false } });
  assert.ok(a.text.length <= 4000); assert.equal(a.text.match(/^\d\. /gm)!.length, 3); assert.match(a.text, /\+27 dalších/); assert.match(a.text, /horší než kontrola 1[\s\S]*restore=1/); assert.match(a.text.split('\n').at(-1)!, /^NEXT: /);
  const checks = [1, 2, 3, 4, 5].map((n) => ({ n, status: 'FIX', errors: 0, warnings: 30 }));
  assert.match(compose({ ...base, n: 6, found, state: { checks, details: true } }).text, /pět kontrol bez zlepšení/); assert.doesNotMatch(compose({ ...base, n: 6, found: found.slice(1), state: { checks, details: true } }).text, /pět kontrol/);
});

test('otevření projektu: server běží, dokud ho člověk neukončí, a bez složky poradí', async () => {
  const run = (...args: string[]) => spawn(process.execPath, [join(ROOT, 'src/open.ts'), ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
  const child = run(join(ROOT, 'sablony/threejs'), '--jen-adresa');
  try {
    const url = await new Promise<string>((ok, no) => { child.stdout.once('data', (d) => ok(String(d).split('\n')[0])); child.once('exit', () => no(new Error('skončil hned'))); });
    await new Promise((r) => setTimeout(r, 500));
    assert.equal((await fetch(url)).status, 200); assert.equal((await fetch(url + 'src/runtime.js')).status, 200); assert.equal((await fetch(url + 'vendor/three/build/three.core.js')).status, 200); for (const p of ['vendor/three/neni.js', 'vendor/..%2f..%2fsrc/server.ts', 'vendor/%2e%2e/package.json']) assert.notEqual((await fetch(url + p)).status, 200, p);
  } finally { child.kill(); }
  assert.equal(await new Promise((ok) => run().once('exit', ok)), 1);
});

test('server spuštěný ze složky modulu do ní projekt nezaloží a cestu řekne celou', async () => {
  // takhle ho spouští obchod v Golemovi; odebrání modulu by projekt smazalo
  const base = await realpath(await mkdtemp(join(tmpdir(), 'atelierobchod-'))); // na GitHubu je dočasná složka zkrácená (RUNNER~1)
  try {
    for (const [env, want] of [[{ ATELIER_GOLEM: base }, 'data/atelier3d/louka'], [{ USERPROFILE: base, HOME: base }, 'Atelier3D/louka']] as const) {
      const k = await connect(env, ROOT);
      try {
        const dir = join(base, want).replaceAll('\\', '/'), r = await k.call('start_project', { name: 'Louka' });
        assert.ok(r.text.includes(`ve složce ${dir}.`), r.text); assert.ok(existsSync(join(dir, 'scene.json'))); assert.ok(!existsSync(join(ROOT, 'louka')));
        assert.match((await k.call('update_scene', { project: 'louka', light: 'golden' })).text, /Uloženo/);
      } finally { await k.close(); }
    }
  } finally { await rm(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); }
});
