// Projde zmrazenou kopii modulu bez modelu: všechny tři šablony, knihovna věcí, herní systémy a kontrola v prohlížeči.
// node mereni/over-modul.mjs <složka měření>
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
const root = resolve(process.argv[2]), work = await mkdtemp(join(tmpdir(), 'atelierkolo-')), p = spawn(process.execPath, [join(root, 'modul/src/server.ts')], { cwd: work, env: { ...process.env, ATELIER_PROJECTS: '', ATELIER_GOLEM: '' }, stdio: ['pipe', 'pipe', 'inherit'], windowsHide: true });
const waiting = new Map(); let id = 0, bad = 0; createInterface({ input: p.stdout }).on('line', (l) => { const m = JSON.parse(l); waiting.get(m.id)?.(m); });
const ask = (method, params) => new Promise((ok) => { waiting.set(++id, ok); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
const call = async (name, args = {}) => { const { result } = await ask('tools/call', { name, arguments: args }); return result.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n') + (result.content.some((c) => c.type === 'image') ? '\n[obrázek]' : ''); };
const is = (what, ok, text = '') => { if (!ok) bad++; console.log(ok ? 'OK  ' : 'ŠPATNĚ', what, ok ? '' : text.slice(0, 600)); };
try {
  await ask('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'kolo', version: '1' } }); p.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  let r = await call('start_project', { name: 'krajina', template: 'scene' }); is('scéna založená', /založený/.test(r), r);
  r = await call('list_parts', { project: 'krajina', query: 'buk' }); is('hledání věci', /"kind":"buk"/.test(r), r);
  await call('update_scene', { project: 'krajina', light: 'golden', camera: { from: [0, 2.4, 14], look: [0, 1.6, 0], fov: 50 }, set: [{ id: 'les', part: 'biome', on: 'zem', at: [0, 0], params: { kind: 'smisený les' } }] }).then((t) => is('neznámá krajina se odmítne', /UNKNOWN_BIOME/.test(t), t));
  await call('update_scene', { project: 'krajina', light: 'golden', set: [{ id: 'les', part: 'biome', on: 'zem', at: [0, 0], params: { kind: 'listnaty-les', radius: 22, clear: 5 } }] }); r = await call('check_scene', { project: 'krajina' }); is('kontrola krajiny s obrázkem', /\| OK/.test(r) && /\[obrázek\]/.test(r), r);
  r = await call('start_project', { name: 'pokoj', template: 'object' }); const f = join(work, 'pokoj/index.html'), html = await readFile(f, 'utf8'); await writeFile(f, html.replace('// … objekty …', "const deska = new THREE.Mesh(new THREE.BoxGeometry(5, 1.2, 3), surface(THREE, 'wood', { color: '#9a6b3f', size: [5, 3] })); deska.position.y = 0.6; deska.castShadow = true; scene.add(deska);")); r = await call('check_scene', { project: 'pokoj' }); is('kontrola předmětu', !/BROKEN|JS_ERROR/.test(r), r);
  await call('start_project', { name: 'hra', template: 'game' }); const g = join(work, 'hra/index.html'); await writeFile(g, (await readFile(g, 'utf8')).replace('// … hra …', "game.setup({ world: { floor: 60 }, player: { at: [0, 0, 8] }, things: {}, enemies: {}, hud: {} }).things.biome('park');")); r = await call('check_scene', { project: 'hra' }); is('kontrola hry s krajinou', !/BROKEN|JS_ERROR/.test(r), r);
} finally { p.stdin.end(); await new Promise((ok) => p.once('exit', ok)); await rm(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }).catch(() => {}); }
console.log(bad ? `CHYB: ${bad}` : 'KOPIE MODULU FUNGUJE'); process.exitCode = bad ? 1 : 0;
