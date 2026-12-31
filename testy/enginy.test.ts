// Fáze 4: projekty v ostatních enginech. Knihovny se berou z vendor/ a síť je při zkoušce zavřená. Když ve vendor/ nejsou, vezmou se z cdn.jsdelivr.net.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { connect } from './klient.ts';

let c: Awaited<ReturnType<typeof connect>>;
const local = ['babylonjs', 'babylonjs-loaders', 'playcanvas', 'aframe', 'cesium'].every((n) => existsSync(join(import.meta.dirname, '../vendor', n)));
const online = local || await fetch('https://cdn.jsdelivr.net/npm/aframe@1.8.0/package.json', { method: 'HEAD', signal: AbortSignal.timeout(5000) }).then((r) => r.ok, () => false);
before(async () => { c = await connect(local ? { ATELIER_BEZ_SITE: '1' } : {}); });
after(() => c.close());
const at = (...p: string[]) => join(c.work, ...p);
const edit = async (file: string, from: string | RegExp, to: string) => { const t = await readFile(at(file), 'utf8'), n = t.replace(from, () => to); assert.notEqual(n, t, `nic se nezměnilo: ${file}`); await writeFile(at(file), n); };

describe('ostatní enginy', { concurrency: 3, skip: online ? false : 'bez internetu' }, () => {
  for (const [engine, name] of [['babylon', /babylonjs 9/], ['playcanvas', /playcanvas 2/], ['aframe', /three/], ['cesium', /cesium 1/]] as const) test(`${engine}: šablona projde kontrolou a dá se předat`, async () => {
    const s = await c.call('start_project', { name: `Zkouška ${engine}`, engine }); assert.ok(!s.error, s.text); assert.match(s.text, /get_card query="/); const project = `zkouska-${engine}`;
    const r = await c.call('check_scene', { project }); assert.match(r.text, /^CHECK 1 \| (OK|FIX)/, r.text); assert.match(r.text, name); assert.doesNotMatch(r.text, /FLOATING|NO_LIGHT|NO_SHADOWS|METAL|AUDIT_FAILED|EMPTY/, r.text); assert.ok(r.image);
    if (engine !== 'cesium') assert.match(r.text, /velikost 30 × /, r.text);
    if (process.env.ATELIER_FOTO) await writeFile(join(process.env.ATELIER_FOTO, `${engine}.jpg`), Buffer.from(r.image!, 'base64'));
    const l = await c.call('list_parts', { project }); assert.match(l.text, /jen pro three\.js/);
    const x = await c.call('export_project', { project }); if (local && engine !== 'cesium') assert.doesNotMatch(x.text, /Potřebuje internet/, x.text); else if (!local) assert.match(x.text, /Potřebuje internet, knihovny bere z cdn\.jsdelivr\.net/, x.text);
  });

  const BAD: Record<string, { code: string; focus: string }> = {
    babylon: { focus: 'krabice', code: `const cerny = new BABYLON.PBRMetallicRoughnessMaterial('kov', scene); cerny.metallic = 1; cerny.roughness = 0.3; cerny.baseColor = new BABYLON.Color3(0.8, 0.8, 0.8);
const krabice = BABYLON.MeshBuilder.CreateBox('krabice', { size: 1 }, scene); krabice.position.set(-2, 2.5, 0); krabice.material = cerny; scene.environmentTexture = null;
const ptak = BABYLON.MeshBuilder.CreateBox('ptak', { size: 0.3 }, scene); ptak.position.set(2, 3, 0); ptak.metadata = { float: true };
const kolo = BABYLON.MeshBuilder.CreateBox('kolo', { size: 0.5 }, scene); kolo.position.set(-1, 0.25, 2); scene.onBeforeRenderObservable.add(() => { kolo.rotation.y += 0.03; });` },
    playcanvas: { focus: 'krabice', code: `const cerny = new pc.StandardMaterial(); cerny.useMetalness = true; cerny.metalness = 1; cerny.gloss = 0.7; cerny.update(); app.scene.envAtlas = null;
const kus = (n, x, y, z, s) => { const e = new pc.Entity(n); e.addComponent('render', { type: 'box', material: cerny }); e.setPosition(x, y, z); e.setLocalScale(s, s, s); app.root.addChild(e); return e; };
kus('krabice', -2, 2.5, 0, 1); kus('ptak', 2, 3, 0, 0.3).tags.add('float'); const kolo = kus('kolo', -1, 0.25, 2, 0.5); app.on('update', (dt) => kolo.rotate(0, 90 * dt, 0));` },
  };
  for (const engine of ['babylon', 'playcanvas']) test(`${engine}: audit najde vložené chyby, radí v jeho řeči a měří pohyb`, async () => {
    const project = `chyby-${engine}`; await c.call('start_project', { name: `Chyby ${engine}`, engine }); await edit(`${project}/index.html`, '// … objekty …', BAD[engine]!.code);
    const r = await c.call('check_scene', { project }); assert.match(r.text, /FLOATING: krabice se vznáší 2 m/, r.text); assert.doesNotMatch(r.text, /ptak se vznáší/); assert.match(r.text, /METAL_WITHOUT_ENV/); assert.match(r.text, engine === 'babylon' ? /scene\.environmentTexture/ : /app\.scene\.envAtlas/); assert.doesNotMatch(r.text, /userData/);
    const m = await c.call('check_scene', { project, motion: true }); assert.match(m.text, /Pohyb za 2 s: [^\n]*kolo/, m.text); assert.doesNotMatch(m.text, /krabice [^;\n]*°/);
    const f = await c.call('check_scene', { project, focus: 'krabice' }); assert.ok(!f.error, f.text); if (process.env.ATELIER_FOTO) await writeFile(join(process.env.ATELIER_FOTO, `${engine}-blizko.jpg`), Buffer.from(f.image!, 'base64'));
    const w = await c.call('check_scene', { project, focus: 'nic' }); assert.match(w.text, /UNKNOWN_ID[\s\S]*krabice/);
  });
});
