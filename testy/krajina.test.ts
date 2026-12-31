// Terén, jezero a porost ve skutečném prohlížeči: starý terén se nesmí změnit, břeh je v nule a pod hladinou nic neroste.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from './klient.ts';
import { provide } from '../src/libraries.ts';
import { Browser } from '../src/preview.ts';
import { closeServer, publish } from '../src/serve.ts';

let work = ''; const open: Browser[] = [];
before(async () => { work = await mkdtemp(join(tmpdir(), 'ateliertest-')); });
after(async () => { for (const b of open) await b.close(); closeServer(); await rm(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }).catch(() => {}); });
async function show(name: string, scene: object) {
  const dir = join(work, name); await cp(join(ROOT, 'sablony/threejs'), dir, { recursive: true }); await writeFile(join(dir, 'scene.json'), JSON.stringify(scene)); await provide(dir);
  const b = await Browser.open([640, 400]); open.push(b); await b.page(); const url = await publish(dir); await b.send('Runtime.enable'); await b.send('Page.enable'); await b.send('Page.navigate', { url });
  for (let i = 0; i < 200 && !(await b.eval('!!window.__atelier?.ready').catch(() => false)); i++) await new Promise((r) => setTimeout(r, 100));
  return (js: string): Promise<any> => b.eval(`(async () => { ${js} })()`, 40000);
}
const TERRAIN = `const { create, meta } = await import('./parts/terrain.js'), { seeded } = await import('./src/runtime.js'), THREE = __atelier.THREE, make = (given, seed = 5) => create(THREE, { ...Object.fromEntries(Object.entries(meta.params).map(([k, v]) => [k, v.default])), ...given }, seeded(seed));`;
// kopie stojící pod hladinou, bez vodních rostlin
const DROWNED = `const M = new THREE.Matrix4(), v = new THREE.Vector3(); let n = 0, low = 0; __atelier.scene.updateMatrixWorld(true); __atelier.scene.getObjectByName('les').traverse((o) => { if (!o.isInstancedMesh) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); v.setFromMatrixPosition(M); n++; if (v.y < -0.1) low++; } }); return [n, low];`;

test('jezero, hory a porost', async () => {
  const run = await show('hory', { light: 'dawn', items: [{ id: 'udoli', part: 'terrain', seed: 7, params: { radius: 110, height: 46, edge: 0, lake: 24, peaks: 1, snow: 0.45 } }, { id: 'jezero', part: 'water' }, { id: 'les', part: 'biome', on: 'udoli', at: [0, 0], params: { kind: 'tajga', radius: 50 } }] });
  const old = await run(TERRAIN + ` return [{}, { edge: 0, height: 2, radius: 30 }, { cliff: 0.8, radius: 40, height: 9 }].map((p) => { const { object: o } = make(p); let s = 0; for (const a of [o.geometry.attributes.position.array, o.geometry.attributes.color.array]) for (let i = 0; i < a.length; i++) s = (s * 31 + Math.round(a[i] * 1e4)) | 0; return s; });`);
  assert.deepEqual(old, [1462559015, -401787917, 860625760], 'terén bez jezera a štítů vypadá jinak než dřív');
  for (const seed of [1, 5, 7, 12]) {
    const [deep, shore, top] = await run(TERRAIN + ` const t = make({ radius: 110, height: 46, edge: 0, lake: 24, peaks: 1 }, ${seed}); let shore = 1e9, top = -1e9; for (let a = 0; a < 6.28; a += 0.05) { shore = Math.min(shore, t.heightAt(Math.cos(a) * 42, Math.sin(a) * 42)); for (let r = 40; r < 90; r += 2) top = Math.max(top, t.heightAt(Math.cos(a) * r, Math.sin(a) * r)); } return [t.heightAt(0, 0), shore, top];`);
    assert.ok(deep < -3 && shore > 0 && top > 20 && top < 75, `seed ${seed}: dno ${deep}, břeh ${shore}, vrchol ${top}`);
  }
  const [n, low] = await run('const THREE = __atelier.THREE; ' + DROWNED); assert.ok(n > 100 && low === 0, `${low} z ${n} pod hladinou`);
});

test('hladina položená na terén neskončí na dně a zakryje celé jezero', async () => {
  const run = await show('dno', { items: [{ id: 'zem', part: 'terrain', at: [0, 2, 0], params: { radius: 80, height: 40, edge: 0, lake: 20, peaks: 1 } }, { id: 'jezero', part: 'water', on: 'zem', at: [0, 0, 0], params: { size: 28 } }, { id: 'mlha', part: 'smoke', on: 'zem', at: [3, 2] }, { id: 'kamen', part: 'rock', on: 'zem', at: [0, 0] }] });
  const [water, size, mist, warned] = await run(`const s = __atelier.scene, o = s.getObjectByName('jezero'), b = new __atelier.THREE.Box3().setFromObject(o); return [o.position.y, b.max.x - b.min.x, s.getObjectByName('mlha').position.y, s.getObjectByName('kamen').position.y];`);
  assert.equal(water, 2); assert.ok(size > 60); assert.ok(mist >= 2); assert.ok(warned < 0, 'kámen na dně smí být, jen se ohlásí');
});

test('věci na hladině: loďka plave a lekníny nejsou na břehu', async () => {
  const run = await show('leknin', { items: [{ id: 'zem', part: 'terrain', params: { radius: 60, height: 4, edge: 0, lake: 14 } }, { id: 'jezero', part: 'water' }, { id: 'kruhy', part: 'effect', on: 'jezero', at: [2, 1], params: { kind: 'vodni-kruhy' } }, { id: 'lod', part: 'rock', on: 'jezero', at: [-3, 0] }, { id: 'lekniny', part: 'thing', on: 'jezero', params: { kind: 'leknin' }, scatter: { count: 60, gap: 0.8 } }] });
  const [ring, boat, float, n, dry] = await run(TERRAIN + `const s = __atelier.scene, t = make({ radius: 60, height: 4, edge: 0, lake: 14 }, 1), M = new THREE.Matrix4(), v = new THREE.Vector3(); let n = 0, dry = 0; s.getObjectByName('lekniny').traverse((o) => { if (!o.isInstancedMesh) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); v.setFromMatrixPosition(M); n++; if (t.heightAt(v.x, v.z) > 0) dry++; } }); return [s.getObjectByName('kruhy').position.y, s.getObjectByName('lod').position.y, !!s.getObjectByName('lod').userData.float, n, dry];`);
  assert.ok(Math.abs(ring) < 0.1 && Math.abs(boat) < 0.1 && float); assert.ok(n > 20 && dry === 0, `${dry} z ${n} na suchu`);
});

test('na ostrově nic neroste pod hladinou, bez vody se porost nemění', async () => {
  const items = [{ id: 'ostrov', part: 'terrain', seed: 3, params: { radius: 24, height: 5 } }, { id: 'les', part: 'biome', on: 'ostrov', at: [0, 0], params: { kind: 'jehlicnaty-les', radius: 24 } }];
  const [wet, dry] = await Promise.all([show('ostrov', { items: [...items, { id: 'more', part: 'water' }] }), show('sucho', { items })]);
  const a = await wet('const THREE = __atelier.THREE; ' + DROWNED), b = await dry('const THREE = __atelier.THREE; ' + DROWNED);
  assert.ok(a[0] > 50 && a[1] === 0, `${a[1]} z ${a[0]} pod hladinou`); assert.ok(b[1] > 0, 'zkouška by bez vody měla něco pod nulou najít');
});
