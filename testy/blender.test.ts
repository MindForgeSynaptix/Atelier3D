// Nástroje pro Blender ve skutečném Blenderu. Bez něj se přeskočí. Každá zkouška má svůj projekt, Blender ale běží vždy jeden.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { findBlender } from '../src/blender.ts';
import { connect } from './klient.ts';

const skip = findBlender() ? false : 'Blender není nainstalovaný';
const HEAD = 'import atelier_bl as at\nout = at.out_dir(); at.reset(1)\nlak = at.material("lak", "#aa3322")\n';
let c: Awaited<ReturnType<typeof connect>>;
before(async () => { c = await connect(); }); after(() => c.close());
const project = async (name: string, template = 'model') => { const r = await c.call('start_project', { name, template }); assert.ok(!r.error, r.text); return join(c.work, name); };
const script = (dir: string, name: string, code: string) => writeFile(join(dir, 'blender', name), code);
const fine = (r: { text: string; error: boolean }) => { assert.ok(!r.error, r.text); assert.ok(r.text.length <= 4000 && /\nNEXT: [^\n]+$/.test(r.text), r.text); return r; };

test('bez Blenderu to řekne a nic neinstaluje', async () => {
  const x = await connect({ ATELIER_BLENDER: join(c.work, 'neni.exe') });
  try { await x.call('start_project', { name: 'a', template: 'model' }); const r = await x.call('run_blender', {}); assert.ok(r.error); assert.match(r.text, /^BLENDER_NOT_FOUND[\s\S]*nic neinstaluj/); } finally { await x.close(); }
});

describe('Blender', { skip }, () => {
  test('ukázka ze šablony: míry, obrázek, soubor; detaily připomene jednou', async () => {
    const d = await project('ukazka'), r = fine(await c.call('run_blender', {}));
    assert.match(r.text, /^BLENDER OK \| blender\/model\.py \| verze 1 .* 0\.36 × 0\.36 × 0\.45 m/); assert.match(r.text, /KOLO DETAILŮ/); assert.ok(r.image && r.image.length > 20000); assert.ok(existsSync(join(d, 'out/model.glb')));
    await script(d, 'model.py', HEAD + 'at.box("a", (1, 1, 1), (0, 0, 0), lak)\nprint("ahoj")\n'); const q = fine(await c.call('run_blender', {})).text; assert.match(q, /FIX[\s\S]*NOT_SAVED[\s\S]*Výpis skriptu: ahoj/); assert.doesNotMatch(q, /KOLO DETAILŮ/);
  });
  test('chyba má soubor, řádek, jeho text a radu', async () => {
    const d = await project('chyby'), run = async (code: string) => { await script(d, 'x.py', code); const r = await c.call('run_blender', { project: 'chyby', script: 'x' }); assert.ok(r.error, r.text); return r.text; };
    assert.match(await run(HEAD + 'b = at.box("a", (1, 1, 1))\nb.data.use_auto_smooth = True\n'), /blender\/x\.py:5 AttributeError[\s\S]*řádek: b\.data[\s\S]*at\.smooth/);
    assert.match(await run(HEAD + 'at.lathe("a", [(0, 0), (1, 0)], pocet=3)\n'), /x\.py:4 TypeError[\s\S]*at\.lathe\(name, profile, segments=32, mat=None\)/);
    assert.match(await run(HEAD + 'at.kostka()\n'), /x\.py:4 AttributeError[\s\S]*Umí:[^\n]*box/); assert.match(await run('a = (1,\nb = 2\n'), /x\.py:\d SyntaxError/);
  });
  test('ven z projektu se nedostane', async () => {
    const d = await project('ven'), target = join(c.temp, 'venku.txt').replaceAll('\\', '/'), run = async (code: string) => { await script(d, 'x.py', code); const r = await c.call('run_blender', { project: 'ven', script: 'x.py' }); assert.ok(r.error, r.text); assert.match(r.text, /^BLOCKED_CODE/, r.text); };
    for (const code of [`open("${target}", "w")`, `import bpy\nbpy.ops.wm.save_as_mainfile(filepath="${target}.blend")`, 'import subprocess', 'import os\nos.system("echo 1")', 'eval("1")', `open("${join(d, '.atelier/project.json').replaceAll('\\', '/')}", "w")`, 'import bpy\nbpy.ops.wm.url_open(url="http://x")']) await run(code);
    assert.deepEqual((await readdir(c.temp)).filter((n) => n.startsWith('venku')), []);
  });
  test('pečení z uzlů, zjednodušení, komprese; původní soubor zůstane', async () => {
    const d = await project('kamen'); await script(d, 'model.py', HEAD + `import bpy
t = lak.node_tree; n = t.nodes.new("ShaderNodeTexNoise"); t.links.new(n.outputs["Color"], t.nodes["Principled BSDF"].inputs["Base Color"])
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=0.5, location=(0, 0, 0.5)); o = bpy.context.object; o.data.materials.append(lak); at.smooth(o); at.save(out / "kamen.blend")
`); const r = fine(await c.call('run_blender', { project: 'kamen' })).text; assert.match(r, /NOT_BAKED/); assert.match(r, /NEXT: [^\n]*action="bake" path="out\/kamen\.blend"/);
    const orig = await readFile(join(d, 'out/kamen.blend')), b = fine(await c.call('process_model', { action: 'bake', path: 'kamen.blend', triangles: 500, texture_size: 256 })).text; assert.match(b, /out\/kamen\.bake\.glb[\s\S]*5120 → 500/); assert.deepEqual(await readFile(join(d, 'out/kamen.blend')), orig);
    const m = fine(await c.call('check_model', { path: 'kamen.bake.glb' })).text; assert.match(m, /^MODEL OK/, m); assert.match(m, /textur 3|textur 2/); assert.match(m, /256 px/);
    assert.match(fine(await c.call('process_model', { action: 'compress', path: 'kamen.bake.glb', texture_size: 256 })).text, /kamen\.compress\.glb/); assert.match(fine(await c.call('process_model', { action: 'lowpoly', path: 'kamen.bake.glb', triangles: 200 })).text, /500 → (19\d|20\d)[\s\S]*odchylka/);
    for (const [a, code] of [[{ action: 'lowpoly', path: 'neni.glb' }, 'FILE_NOT_FOUND'], [{ action: 'lowpoly', path: 'kamen.blend', format: 'stl' }, 'BAD_PARAM'], [{ action: 'bake', path: 'kamen.blend', texture_size: 777 }, 'BAD_PARAM'], [{ action: 'lowpoly', path: 'kamen.bake.glb', triangles: 9000 }, 'BAD_MODEL']] as const) { const e = await c.call('process_model', a); assert.ok(e.error && e.text.startsWith(code), e.text); }
  });
  test('tisk: dobrá krabička projde, špatná řekne proč; STL je v milimetrech', async () => {
    const d = await project('tisk'), box = (more: string) => HEAD + `k = at.box("krabicka", (0.08, 0.05, 0.03), (0, 0, 0), lak)\n${more}\nat.export_stl([k], out / "k.stl")\n`;
    await script(d, 'model.py', box('at.boolean(k, at.box("vyrez", (0.075, 0.045, 0.04), (0, 0, 0.002)))')); fine(await c.call('run_blender', { project: 'tisk' }));
    const ok = fine(await c.call('check_model', { path: 'k.stl', print: true })).text; assert.match(ok, /^MODEL OK/, ok); assert.match(ok, /Tisk: 80 × 50 × 30 mm[^\n]*těles 1, nejtenčí změřená stěna (2|1\.9\d|2\.0\d?|2\.5) mm/, ok);
    await script(d, 'model.py', box('at.boolean(k, at.box("vyrez", (0.079, 0.049, 0.04), (0, 0, 0.002)))\nk = at.join("k", k, at.box("deska", (0.2, 0.05, 0.002), (0, 0, 0.029), lak))')); await c.call('run_blender', { project: 'tisk' });
    const bad = fine(await c.call('check_model', { path: 'k.stl', print: true })).text; for (const k of ['PRINT_PARTS', 'PRINT_THIN', 'PRINT_OVERHANG']) assert.match(bad, new RegExp(k), bad);
  });
  test('model do scény jedním voláním, i mnohokrát', async () => {
    const d = await project('dvur', 'scene'); await c.call('run_blender', { project: 'dvur' }).then((r) => assert.match(r.text, /FILE_NOT_FOUND/));
    await script(d, 'bedna.py', HEAD + 'b = at.box("bedna", (1, 1, 1), (3, 0, 2), lak); at.bevel(b); at.apply_all(b); at.export_glb([b], out / "bedna.glb")\n'); await c.call('run_blender', { script: 'bedna' }); const r = fine(await c.call('run_blender', { script: 'bedna' })).text; assert.match(r, /NEXT: dej model do scény[^\n]*assets\/bedna\.glb/);
    fine(await c.call('update_scene', { set: [{ id: 'bedna', part: 'model', on: 'zem', params: { file: 'assets/bedna.glb', height: 2 } }, { id: 'bedny', part: 'model', on: 'zem', params: { file: 'assets/bedna.glb' }, scatter: { count: 15, gap: 2, inside: 12, avoid: [[0, 0, 3]] } }] }));
    const s = fine(await c.call('check_scene', {})).text; assert.doesNotMatch(s, /BROKEN|FLOATING|NOT_LOADED/, s); const e = fine(await c.call('export_project', {})).text; assert.match(e, /Internet nepotřebuje/);
    await c.call('update_scene', { set: [{ id: 'bedna', params: { file: 'assets/nic.glb' } }] }); assert.match((await c.call('check_scene', {})).text, /NOT_LOADED[^\n]*nic\.glb/);
  });
  test('dlouhá úloha: zrušení, limit, a po zabitém serveru nic nezůstane', async () => {
    const x = await connect(), d = join(x.work, 'u'); await x.call('start_project', { name: 'u', template: 'model' }); const spi = 'import time\ntime.sleep(90)\n'; await writeFile(join(d, 'blender/spi.py'), spi);
    const mine = () => execFileSync('powershell', ['-NoProfile', '-Command', `@(Get-CimInstance Win32_Process -Filter "Name='blender.exe'" | Where-Object { $_.CommandLine -like '*${x.temp.split(/[\\/]/).at(-1)}*' }).Count`]).toString().trim();
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const a = x.call('run_blender', { script: 'spi' }); await wait(2000); if (process.platform === 'win32') assert.equal(mine(), '1');
    assert.match((await x.call('job_status', { cancel: true })).text, /^CANCELLED/); assert.match((await a).text, /^CANCELLED/);
    const t = await x.call('run_blender', { script: 'spi', timeout_s: 10 }); assert.match(t.text, /^TIMEOUT[\s\S]*NEXT: oprav skript/);
    void x.call('run_blender', { script: 'spi' }); await wait(2000); x.child.kill('SIGKILL'); await x.exited; await wait(1500); if (process.platform === 'win32') assert.equal(mine(), '0'); await x.close().catch(() => {});
  });
});
