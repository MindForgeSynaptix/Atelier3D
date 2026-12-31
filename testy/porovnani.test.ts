// Porovnání: co je navíc jinak, pohyb ve třech snímcích, splývající plochy, předloha a vlastní knihovna dílů.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { connect } from './klient.ts';
import { foreignImports } from '../src/library.ts';
import { moved } from '../src/preview.ts';
import { difference } from '../src/report.ts';

let c: Awaited<ReturnType<typeof connect>>;
before(async () => { c = await connect(); });
after(() => c.close());
const HEAD = "const M = (color) => new THREE.MeshStandardMaterial({ color }), mk = (g, n, x, y, z, color = '#a75') => { const o = new THREE.Mesh(g, M(color)); o.name = n; o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; }; mk(new THREE.BoxGeometry(8, .2, 8), 'deska', 0, -.1, 0, '#687');";
async function page(name: string, code: string) { await c.call('start_project', { name, template: 'object' }); await change(name, () => code); }
async function change(name: string, edit: (html: string) => string) { const f = join(c.work, name, 'index.html'), html = await readFile(f, 'utf8'); await writeFile(f, html.includes('// … objekty …') ? html.replace('// … objekty …', () => HEAD + edit('')) : edit(html)); }

test('věta o změnách: jen to, co se nečekalo', () => {
  const u = (name: string, x: number, size = [1, 1, 1], moving = false) => ({ name, position: [x, 0, 0], size, moving }), old = [u('a', 0), u('b', 0), u('c', 0), u('d', 0), u('e', 0), u('Group#7', 0)];
  assert.equal(difference(old, old, new Set(), 1), '');
  const t = difference(old, [u('a', 2), u('b', 2), u('c', 0, [1, 3, 1]), u('e', 5, [1, 1, 1], true)], new Set(['b']), 3); assert.match(t, /^Proti kontrole 3 je navíc jinak: „a“ je o 2\.00 m jinde; „c“ má jiný rozměr[^;]*; zmizelo „d“\./); assert.doesNotMatch(t, /„b“|„e“|Group/);
});
test('pohyb pozná posun, otočení i zmizení', () => {
  const p = [0, 0, 0, 0, 0, 0, 1, 1], s = Math.SQRT1_2, m = moved({ a: p, b: p, c: p, d: p }, { a: p, b: [1, 0, 0, 0, 0, 0, 1, 1], c: [0, 0, 0, 0, s, 0, s, 1], d: [0, 0, 0, 0, 0, 0, 1, 0] });
  assert.deepEqual(m.map((x) => [x.name, Math.round(x.far), Math.round(x.turn), x.shown]), [['b', 1, 0, 0], ['c', 0, 90, 0], ['d', 0, 0, -1]]);
});
test('díl do knihovny smí používat jen to, co má každý projekt', () => {
  assert.deepEqual(foreignImports("import * as T from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; import { surface } from '../src/surfaces.js';"), []);
  assert.deepEqual(foreignImports("import { x } from './jiny.js'; const u = 'assets/zidle.glb'; import('https://zlo.cz/a.js'); import 'lodash';"), ['./jiny.js', 'https://zlo.cz/a.js', 'lodash', 'assets/zidle.glb']);
});

describe('v prohlížeči', { concurrency: 3 }, () => {
  test('oprava jedné věci pohnula druhou a kontrola to řekne', async () => {
    await page('posun', "mk(new THREE.BoxGeometry(1, 1, 1), 'bedna', 0, .5, 0); mk(new THREE.CylinderGeometry(.3, .3, 1), 'sud', 2, .5, 0); const v = mk(new THREE.BoxGeometry(.3, .3, .3), 'vrtule', -2, .15, 0); updates.push((t) => { v.position.x = -2 + Math.sin(t * 5); });");
    const a = await c.call('check_scene', { project: 'posun' }); assert.doesNotMatch(a.text, /navíc jinak/); await change('posun', (h) => h.replace("'sud', 2, .5, 0", "'sud', 2, .5, -2").replace("'bedna', 0", "'bedna', 0.001"));
    const b = await c.call('check_scene', { project: 'posun' }); assert.match(b.text, /Proti kontrole 1 je navíc jinak: „sud“ je o 2\.00 m jinde\./, b.text); assert.doesNotMatch(b.text, /„vrtule“ je|„bedna“ je/);
  });
  test('pohyb po stisku tlačítka i po klávese', async () => {
    await page('motor', "const k = mk(new THREE.BoxGeometry(2, .2, .2), 'rameno', 0, 1, 0); k.userData.float = true; const s = mk(new THREE.BoxGeometry(.5, .5, .5), 'stul', 2, .25, 2); let on = false, x = 0; const b = document.createElement('button'); b.textContent = 'Rozjet'; b.style.cssText = 'position:fixed;left:9px;top:9px'; b.onclick = () => { on = !on; }; document.body.append(b); addEventListener('keydown', (e) => { if (e.code === 'ArrowRight') x = 1; }); addEventListener('keyup', () => { x = 0; }); updates.push((t, dt) => { if (on) k.rotation.y += dt; s.position.x += x * dt; });");
    const [still, on] = [await c.call('check_scene', { project: 'motor', motion: true }), await c.call('check_scene', { project: 'motor', press: 'Rozjet' })];
    assert.match(still.text, /Pohyb za 2 s: nepohnulo se nic/, still.text); assert.match(on.text, /Pohyb za 2 s po „Rozjet“: „rameno“ otočení 1[01]\d°\./, on.text); assert.match(on.text, /obrázek: stejný pohled v čase 0, 1 a 2 s/); assert.ok(on.image!.length > 5000);
    assert.match((await c.call('check_scene', { project: 'motor', press: 'ArrowRight' })).text, /po „ArrowRight“: „stul“ [12]\.\d+ m/); assert.match((await c.call('check_scene', { project: 'motor', press: 'Vystřel' })).text, /^UNKNOWN_BUTTON[\s\S]*Rozjet/);
  });
  test('splývající plochy ohlásí, posunuté, zakryté a stejně barevné ne', async () => {
    const mat = (y: number) => `mk(new THREE.BoxGeometry(2, .2, 2), 'koberec', 0, ${y}, 0, '#c33'); mk(new THREE.BoxGeometry(1, 1, 1), 'krabice', 2.5, .5, 2.5, '#36c');`;
    const [bad, good, same] = await Promise.all([page('splyva', mat(-0.1)), page('nesplyva', mat(-0.09)), page('stejne', "mk(new THREE.BoxGeometry(2, .2, 2), 'dlazba', 0, -.1, 0, '#687'); mk(new THREE.BoxGeometry(1, 1, 1), 'krabice', 2.5, .5, 2.5, '#36c');")].map(async (p, i) => { await p; return c.call('check_scene', { project: ['splyva', 'nesplyva', 'stejne'][i] }); }));
    assert.match(bad!.text, /COPLANAR: „(deska“ a „koberec|koberec“ a „deska)“/, bad!.text); assert.match(bad!.text, /nahoru \(y\)/); for (const r of [good!, same!]) assert.doesNotMatch(r.text, /COPLANAR/, r.text);
  });
  test('předloha vedle scény a cesta ven neprojde', async () => {
    await page('podle', "mk(new THREE.BoxGeometry(1, 1, 1), 'bedna', 0, .5, 0);"); const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxAADCDYDAwANHQEDasKb6QAAAABJRU5ErkJggg==', 'base64'); await writeFile(join(c.work, 'podle/fotka.png'), png);
    const r = await c.call('check_scene', { project: 'podle', reference: 'fotka.png' }); assert.match(r.text, /vlevo předloha, vpravo tvoje scéna/, r.text); assert.ok(r.image);
    assert.match((await c.call('check_scene', { project: 'podle', reference: '../../../Windows/win.ini' })).text, /^FILE_NOT_FOUND/); await writeFile(join(c.work, 'podle/text.png'), 'ahoj'); assert.match((await c.call('check_scene', { project: 'podle', reference: 'text.png' })).text, /^BAD_FORMAT/);
  });
  test('schválený díl jde použít v dalším projektu', async () => {
    const code = (extra = '') => `${extra}export const meta = { name: 'budka', about: 'Ptačí budka.', params: { height: { default: 1, min: .5, max: 2 } } };\nexport function create(THREE, p) { const g = new THREE.Group(), o = new THREE.Mesh(new THREE.BoxGeometry(.6, p.height, .6), new THREE.MeshStandardMaterial({ color: '#a63' })); o.name = 'bedna'; o.position.y = p.height / 2; g.add(o); return g; }\n`;
    await c.call('start_project', { name: 'prvni' }); await writeFile(join(c.work, 'prvni/parts/budka.js'), code("import './cizi.js';\n")); assert.match((await c.call('export_project', { project: 'prvni', format: 'part', item: 'budka' })).text, /^NOT_READY/);
    await writeFile(join(c.work, 'prvni/parts/budka.js'), code()); const k = await c.call('export_project', { project: 'prvni', format: 'part', item: 'budka' }); assert.match(k.text, /Díl „budka“ je uložený v knihovně, dílů v ní: 1/, k.text);
    await c.call('start_project', { name: 'druhy' }); assert.match((await c.call('list_parts', { project: 'druhy' })).text, /budka \(vlastní\)[^\n]*z knihovny uživatele/); const u = await c.call('update_scene', { project: 'druhy', set: [{ id: 'b', part: 'budka', on: 'zem', at: [0, 0] }] }); assert.ok(!u.error, u.text); assert.ok(existsSync(join(c.work, 'druhy/parts/budka.js')));
    assert.match((await c.call('export_project', { project: 'druhy', format: 'part', item: 'pine' })).text, /^BAD_NAME/);
  });
});
