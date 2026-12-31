// Zkoušky ve skutečném prohlížeči. Podmínky fáze 1 z docs/03. Nejvýš tři naráz, celé do minuty.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { cp, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT, connect, type Answer } from './klient.ts';

let c: Awaited<ReturnType<typeof connect>>;
const OUT = process.env.ATELIER_TEST_OUT; if (OUT) mkdirSync(OUT, { recursive: true });
const keep = (name: string, r: Answer) => { if (OUT && r.image) writeFileSync(join(OUT, name + '.jpg'), r.image); };
const profiles = () => readdirSync(c.temp).filter((n) => n.startsWith('atelier3d-'));
type Row = { id: string; parent: string; born: string };
/** Běžící procesy. Samotné číslo nestačí, systém ho po konci hned přidělí jinému programu, proto i čas spuštění. */
const processes = (): Row[] => (process.platform === 'win32' ? execFileSync('powershell', ['-NoProfile', '-Command', 'Get-CimInstance Win32_Process | ForEach-Object { "$($_.ProcessId)|$($_.ParentProcessId)|$($_.CreationDate.Ticks)" }'], { encoding: 'utf8' }) : execFileSync('sh', ['-c', "ps -eo pid=,ppid=,lstart= | sed -E 's/^ *([0-9]+) +([0-9]+) +/\\1|\\2|/'"], { encoding: 'utf8' })).trim().split(/\r?\n/).map((l) => { const [id, parent, born] = l.split('|'); return { id: id!, parent: parent!, born: born! }; });
function children(pid: number): Row[] {
  const rows = processes(), out: Row[] = []; for (const todo = [String(pid)]; todo.length;) { const p = todo.pop(); for (const r of rows) if (r.parent === p && r.id !== p && !out.includes(r)) { out.push(r); todo.push(r.id); } }
  return out;
}
before(async () => { c = await connect(); });
after(() => c.close());

describe('kontrola scény', { concurrency: 3 }, () => {
  test('maják vznikne jen voláním nástrojů', async () => {
    const project = 'majak'; await c.call('start_project', { name: 'Maják', template: 'scene' }); assert.match((await c.call('list_parts', { project, query: 'maják' })).text, /lighthouse/);
    const u = await c.call('update_scene', { project, light: 'golden', camera: { from: [34, 15, 44], look: [-2, 6, 0], fov: 38 }, remove: ['zem'], set: [
      { id: 'majak', part: 'lighthouse', on: 'ostrov', at: [-9, 0], rotate: 40, sink: 0.3 }, { id: 'ostrov', part: 'terrain', seed: 7, params: { radius: 24, height: 5, cliff: 0.9 } }, { id: 'more', part: 'water', params: { waves: 0.2 } },
      { id: 'les', part: 'pine', on: 'ostrov', params: { height: 4.2 }, scatter: { count: 60, seed: 3, gap: 1.5, height: [1.2, 12], avoid: [[-9, 0, 4.5]] } }] }); assert.ok(!u.error, u.text);
    const r = await c.call('check_scene', { project }); keep('majak', r); assert.match(r.text, /^CHECK 1 \| OK \| three \| \d+ fps/, r.text); assert.match(r.text, /KOLO DETAILŮ/); assert.ok(r.image && r.image.length > 20000); assert.equal(r.image.toString('hex', 0, 3), 'ffd8ff');
    const url = /Adresa: (\S+)/.exec(r.text)![1]!, port = new URL(url).port;
    assert.equal((await fetch(url)).status, 200); for (const p of ['.atelier/state.json', '..%2f..%2fx', '%2e%2e/%2e%2e/x', 'C:/x']) assert.notEqual((await fetch(url + p)).status, 200, p); assert.equal((await fetch(`http://127.0.0.1:${port}/`)).status, 404);
    const close = await c.call('check_scene', { project, focus: 'majak', point: [50, 50] }); keep('majak-zblizka', close); assert.match(close.text, /V bodě 50 %, 50 %[^\n]*majak \//); assert.doesNotMatch(close.text, /KOLO DETAILŮ/);
    assert.match((await c.call('check_scene', { project, focus: 'zamek' })).text, /^UNKNOWN_ID[\s\S]*majak/);
  });

  test('rozbitá scéna vrátí všech 9 chyb a zprávu do 4 tisíc znaků', async () => {
    await cp(join(ROOT, 'nastroje/test-scena'), join(c.work, 'rozbita'), { recursive: true });
    const r = await c.call('check_scene', { project: 'rozbita' }); keep('rozbita', r); assert.match(r.text, /\| BROKEN \|/); assert.ok(r.text.length <= 4000); assert.equal(r.text.match(/^\d\. /gm)!.length, 3);
    const found = new Set(JSON.parse(await readFile(join(c.work, 'rozbita/.atelier/01/report.json'), 'utf8')).issues.map((i: any) => i.code));
    for (const k of ['NOT_LOADED', 'FLOATING', 'DETACHED_PART', 'FLAT_LIGHT', 'METAL_WITHOUT_ENV', 'COLORSPACE', 'FAR_CLIP', 'NOT_INSTANCED', 'TOO_DARK']) assert.ok(found.has(k), `chybí ${k}`);
  });

  const page = async (name: string, code: string) => { await c.call('start_project', { name, template: 'object' }); const f = join(c.work, name, 'index.html'); await writeFile(f, (await readFile(f, 'utf8')).replace('// … objekty …', () => code)); const t = Date.now(), r = await c.call('check_scene', { project: name }); console.log(name, Date.now() - t, 'ms'); return r; };
  test('prázdný závěs, zakrytý výhled a stádo ve vzduchu ohlásí, správnou stavbu ne', async () => {
    const lampa = (y: number) => `const M = new THREE.MeshStandardMaterial({ color: '#a75' }), mk = (g, n, x, y, z) => { const o = new THREE.Mesh(g, M); o.name = n; o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
      mk(new THREE.BoxGeometry(6, .2, 6), 'deska', 0, -.1, 0); mk(new THREE.BoxGeometry(.2, 3, .2), 'sloup', -1, 1.5, 0); const r = new THREE.Group(); r.name = 'zaves'; r.position.set(0, 2.9, 0); r.userData.float = true; scene.add(r);
      const p = (g, n, y, x = 0) => { const o = new THREE.Mesh(g, M); o.name = n; o.position.set(x, y, 0); r.add(o); }; p(new THREE.BoxGeometry(2, .1, .1), 'rameno', 0); p(new THREE.CylinderGeometry(.02, .02, 1.4), 'řetízek', -.7); p(new THREE.BoxGeometry(.4, .3, .4), 'vedro', ${y}, .001);`;
    const herd = `for (let i = 0; i < 6; i++) mk(new THREE.SphereGeometry(.15), 'balonek' + i, i * .5 - 1.2, 3.6, 1.5); mk(new THREE.BoxGeometry(.4, .4, .4), 'bedna', 1.5, 2, 1.5);`;
    const [bad, good, wall] = await Promise.all([page('zaves-spatne', lampa(0.2) + herd), page('zaves', lampa(-1.5)), page('zed', lampa(-1.5) + `mk(new THREE.BoxGeometry(9, 9, .3), 'zed', camera.position.x * .8, 0, camera.position.z * .8).lookAt(camera.position);`)]);
    assert.match(bad.text, /FLOATING: bedna se vznáší[\s\S]*FLOATING: 6× „balonek“/, bad.text); const all = JSON.parse(await readFile(join(c.work, 'zaves-spatne/.atelier/01/report.json'), 'utf8')).issues; assert.ok(all.some((i: any) => i.code === 'LOOSE_END' && /řetízek/.test(i.text)));
    assert.doesNotMatch(good.text, /LOOSE_END|FLOATING|VIEW_BLOCKED/, good.text); assert.match(wall.text, /VIEW_BLOCKED[^\n]*„zed“/, wall.text);
  });
  test('nízká lampa prosvítající stolem, kolečko jen s aria-label', async () => {
    const lampa = (near: string) => `const M = new THREE.MeshStandardMaterial({ color: '#a75' }), deska = new THREE.Mesh(new THREE.BoxGeometry(1.4, .04, .8), M); deska.name = 'deska'; deska.position.y = .75; deska.castShadow = deska.receiveShadow = true; scene.add(deska);
      for (const x of [-.6, .6]) { const n = new THREE.Mesh(new THREE.BoxGeometry(.05, .73, .6), M); n.name = 'noha'; n.position.set(x, .365, 0); n.castShadow = true; scene.add(n); }
      const s = new THREE.SpotLight('#ffd9a0', 12, 3, .65); s.name = 'svetlo'; s.position.set(0, 1.12, 0); s.target.position.set(0, .7, 0); s.castShadow = true; ${near} scene.add(s, s.target);
      const b = document.createElement('button'); b.setAttribute('aria-label', 'Modrá'); b.style.cssText = 'position:fixed;left:9px;top:9px;width:34px;height:34px'; b.onclick = () => { deska.position.y += .3; }; document.body.append(b);`;
    const [bad, good] = await Promise.all([page('lampa-near', lampa('')), page('lampa-dobre', lampa('s.shadow.camera.near = 0.02;'))]);
    assert.match(bad.text, /SHADOW_NEAR: Světlo svetlo prosvítá skrz „deska“/, bad.text); assert.doesNotMatch(good.text, /SHADOW_NEAR/, good.text);
    const p = await c.call('check_scene', { project: 'lampa-dobre', motion: true, press: 'Modrá' }); assert.match(p.text, /po „Modrá“/, p.text);
  });
  test('výjimka řekne soubor a řádek', async () => { const r = await page('vyjimka', 'scene.add(new THREE.Mesh(nic));'); assert.match(r.text, /BROKEN[\s\S]*1\. JS_ERROR: ReferenceError: nic is not defined[^\n]*\(index\.html:\d+\)/); });
  test('nekonečná smyčka kontrolu nezasekne', async () => { assert.match((await page('smycka', 'for (;;) {}')).text, /BROKEN[\s\S]*PAGE_HUNG/); });
  test('stránka se nedostane na internet', async () => { assert.match((await page('internet', "fetch('https://example.com/data?tajne=1').catch(() => {}); scene.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 'teal' })));")).text, /BLOCKED_NETWORK[^\n]*example\.com/); });
  test('stádo se hýbe, vodopád teče a kontrola to vezme', async () => {
    await c.call('start_project', { name: 'stado' }); const u = await c.call('update_scene', { project: 'stado', light: 'day', camera: { from: [0, 5, 17], look: [0, 1.2, 0], fov: 50 }, set: [{ id: 'kone', part: 'herd', on: 'zem', at: [-4, 0], params: { kind: 'kůň', count: 5, radius: 5 } }, { id: 'vrany', part: 'herd', on: 'zem', at: [0, 0], params: { kind: 'havran', count: 5, radius: 7, fly: true } }, { id: 'voda', part: 'effect', on: 'zem', at: [5, -3], params: { kind: 'vodopád', height: 5 } }, { id: 'stul', part: 'thing', on: 'zem', at: [3, 5], params: { kind: 'stul' } }] }); assert.ok(!u.error, u.text);
    const r = await c.call('check_scene', { project: 'stado', motion: true }); keep('stado', r); assert.doesNotMatch(r.text, /JS_ERROR|SHADER_ERROR|BROKEN|FLOATING/, r.text); assert.match(r.text, /Pohyb za 2 s[^\n]*havran[^\n]*kun/, r.text);
  });
  test('krajina a věci z knihovny projdou kontrolou bez chyby', async () => {
    await c.call('start_project', { name: 'haj' }); await c.call('update_scene', { project: 'haj', light: 'day', season: 'spring', camera: { from: [0, 2.4, 14], look: [0, 1.6, 0], fov: 50 }, set: [{ id: 'haj', part: 'biome', on: 'zem', at: [0, 0], params: { kind: 'brezovy-haj', radius: 18, clear: 4 } }, { id: 'parez', part: 'thing', on: 'zem', at: [0, 0], params: { kind: 'parez', state: 'moss' } }, { id: 'kopretiny', part: 'thing', on: 'zem', params: { kind: 'kopretina' }, scatter: { count: 30, inside: 6, gap: 0.5 } }] });
    const r = await c.call('check_scene', { project: 'haj' }); keep('haj', r); assert.doesNotMatch(r.text, /JS_ERROR|SHADER_ERROR|BROKEN|FLOATING|TRIANGLES|DRAW_CALLS/); assert.match(r.text, /\| OK/);
  });
  test('vadný vlastní díl ukáže na chybu', async () => {
    await c.call('start_project', { name: 'dil' }); await writeFile(join(c.work, 'dil/parts/vez.js'), "export const meta = { name: 'vez', about: 'Věž', params: { h: { default: 3, min: 1, max: 9 } } };\nexport function create(THREE, p) { return new THREE.Mesh(new THREE.Boxx(1, p.h, 1)); }\n");
    await c.call('update_scene', { project: 'dil', set: [{ id: 'vez', part: 'vez', on: 'zem', at: [0, 0] }] }); assert.match((await c.call('check_scene', { project: 'dil' })).text, /BROKEN[\s\S]*1\. PART_ERROR[^\n]*vez[^\n]*parts\/vez\.js:2[^\n]*Boxx is not a constructor/);
    // tvar místo geometrie: výjimka vznikne až uvnitř three.js, ukázat se má řádek dílu; druhé hlášení o háčku by jen mátlo
    await writeFile(join(c.work, 'dil/parts/vez.js'), "export const meta = { name: 'vez', about: 'Věž', params: { h: { default: 3, min: 1, max: 9 } } };\nexport function create(THREE, p) {\n  const g = new THREE.Group();\n  g.add(new THREE.Mesh(new THREE.Shape()));\n  return g;\n}\n");
    const r = await c.call('check_scene', { project: 'dil' }); assert.match(r.text, /PART_ERROR[^\n]*parts\/vez\.js:4/); assert.doesNotMatch(r.text, /NO_HOOK/);
  });
  test('výjimka z three.js ukáže řádek, který ji způsobil', async () => { const r = await page('hloubka', '\nscene.add(new THREE.Mesh(new THREE.Shape()));'), html = await readFile(join(c.work, 'hloubka/index.html'), 'utf8'), line = html.split('\n').findIndex((l) => l.includes('new THREE.Shape()')) + 1; assert.match(r.text, new RegExp(`JS_ERROR[^\\n]*\\(index\\.html:${line}\\)`), r.text); });
  test('výjimka z herního systému ukáže řádek hry', async () => {
    await c.call('start_project', { name: 'preklep', template: 'game' }); const f = join(c.work, 'preklep/index.html'); await writeFile(f, (await readFile(f, 'utf8')).replace('// … hra …', () => "const { things } = game.setup({ world: {}, things: {} });\nthings.place('dup', [1, 1]);"));
    const line = (await readFile(f, 'utf8')).split('\n').findIndex((l) => l.includes("'dup'")) + 1, r = await c.call('check_scene', { project: 'preklep' }); assert.match(r.text, new RegExp(`UNKNOWN_THING[^]*?\\(index\\.html:${line}\\)`), r.text);
  });
  test('scatter sází kolem at', async () => {
    await c.call('start_project', { name: 'zahon' }); const u = await c.call('update_scene', { project: 'zahon', camera: { from: [6, 3, 3], look: [6, 0.4, -4], fov: 45 }, set: [{ id: 'lilie', part: 'thing', on: 'zem', at: [6, -4], params: { kind: 'lilie' }, scatter: { count: 9, gap: 0.5 } }, { id: 'kamen', part: 'rock', on: 'zem', at: [3, -6], scatter: { count: 6, gap: 0.8, inside: 1.5 } }] }); assert.ok(!u.error, u.text);
    const r = await c.call('check_scene', { project: 'zahon' }); keep('zahon', r); assert.match(r.text, /\| (OK|FIX)/); assert.doesNotMatch(r.text, /SCATTER_FULL/);
    const units = JSON.parse(await readFile(join(c.work, 'zahon/.atelier/01/report.json'), 'utf8')).units; const size = (n: string) => units.find((x: any) => x.name === n).size; assert.ok(Math.max(size('lilie')[0], size('lilie')[2]) < 4 && Math.max(size('kamen')[0], size('kamen')[2]) < 6);
    assert.match((await c.call('check_scene', { project: 'zahon', focus: 'lilie', point: [50, 50] })).text, /V bodě 50 %/);
  });

  test('šablona hry a věci běží, zhoršení nabídne návrat', async () => {
    await c.call('start_project', { name: 'hra', template: 'game' }); const f = join(c.work, 'hra/index.html'), recipe = /```js hra\.js\r?\n([\s\S]*?)```/.exec(await readFile(join(ROOT, 'recepty/hra-hazeni.md'), 'utf8'))![1]!, good = (await readFile(f, 'utf8')).replace('// … hra …', () => recipe);
    await writeFile(f, good); const r = await c.call('check_scene', { project: 'hra' }); keep('hra', r); assert.match(r.text, /^CHECK 1 \| (OK|FIX)/, r.text); assert.match(r.text, /\[obrázek: hlavní\]/);
    await writeFile(f, good.replace('restart(); camera', 'restart(); neni(); camera')); const bad = await c.call('check_scene', { project: 'hra' }); assert.match(bad.text, /^CHECK 2 \| BROKEN/); assert.match(bad.text, /horší než kontrola 1\. Zpátky: update_scene restore=1/);
    assert.ok(!(await c.call('update_scene', { project: 'hra', restore: 1 })).error); assert.equal(await readFile(f, 'utf8'), good);
  });
});

test('zrušené volání skončí hned a po konci serveru nic neběží', async (t) => {
  const s = await connect(); t.after(() => s.close()); // i když zkouška neprojde, jinak by běžela dál donekonečna
  await s.call('start_project', { name: 'x' });
  s.ask('tools/call', { name: 'check_scene', arguments: { project: 'x' } }); await new Promise((r) => setTimeout(r, 1500)); s.note('notifications/cancelled', { requestId: s.lastId() });
  const from = Date.now(); assert.match((await s.call('check_scene', { project: 'x', quick: true })).text, /^CHECK/); assert.ok(Date.now() - from < 2000, `po zrušení čekal ${Date.now() - from} ms`);
  // uprostřed kontroly: jednou slušný konec, jednou zabití
  s.ask('tools/call', { name: 'check_scene', arguments: { project: 'x' } }); await new Promise((r) => setTimeout(r, 1500)); await s.close();
  const k = await connect(), pid = k.child.pid!; t.after(() => k.close()); await k.call('start_project', { name: 'x' }); k.ask('tools/call', { name: 'check_scene', arguments: { project: 'x' } }); await new Promise((r) => setTimeout(r, 1500));
  const alive = children(pid); assert.ok(alive.length > 2, 'prohlížeč měl běžet'); k.child.kill('SIGKILL'); await k.exited;
  let left = alive; for (const from = Date.now(); left.length && Date.now() - from < 5000;) { await new Promise((r) => setTimeout(r, 250)); const now = processes(); left = alive.filter((x) => now.some((r) => r.id === x.id && r.born === x.born)); }
  await k.close();
  assert.deepEqual(left, [], 'zůstal běžet prohlížeč');
});
test('po kontrolách nezůstaly dočasné profily', () => assert.deepEqual(profiles(), []));
