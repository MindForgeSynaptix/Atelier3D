// Slepé hodnocení ostrých pokusů. Obě strany dostanou náhodně jméno A nebo B, klíč zůstává v klic.json.
//   node mereni/slepe.mjs priprav <složka měření>          zkopíruje výsledky pod náhodná jména (podruhé nepřepíše)
//   node mereni/slepe.mjs snimky  <složka měření> [čísla]  stejné snímky, fps a chyby konzole pro obě strany
//   node mereni/slepe.mjs server  <složka měření> [port]   galerie pro výběr naslepo, volby ukládá do volby.json
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const [cmd, folder, arg] = process.argv.slice(2);
const root = resolve(folder), out = join(root, 'slepe');
const ROUND1 = { '1-studna': { nazev: 'Podzimní studna' }, '2-vlacek': { nazev: 'Dřevěný vláček' }, '3-soustava': { nazev: 'Sluneční soustava' }, '4-kuchyn': { nazev: 'Kuchyňský kout ráno' }, '5-kuzelky': { nazev: 'Kuželky', hra: true }, '6-truhla': { nazev: 'Truhla do hry', glb: 'truhla.glb' } };
const INFO = existsSync(join(root, 'kolo.json')) ? JSON.parse(readFileSync(join(root, 'kolo.json'), 'utf8')).ulohy : ROUND1;
const done = (t) => ['bez', 's'].every((side) => existsSync(join(root, side, 'pokusy', t, 'vysledek.json'))); // jen úlohy hotové na obou stranách
const TASKS = Object.keys(INFO).filter(done);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.glb': 'model/gltf-binary' };

async function prepare() {
  const key = JSON.parse(await readFile(join(out, 'klic.json'), 'utf8').catch(() => '{}')); // hotová jména se nemění, jen přibudou nové úlohy
  for (const t of TASKS.filter((t) => !key[t])) {
    const sides = randomInt(2) ? ['bez', 's'] : ['s', 'bez'];
    key[t] = { A: sides[0], B: sides[1] };
    for (const [n, side] of Object.entries(key[t])) {
      const from = join(root, side, 'pokusy', t, 'prace'), to = join(out, t, n);
      await mkdir(to, { recursive: true });
      const glb = INFO[t].glb, missing = !existsSync(join(from, glb ?? 'index.html'));
      if (missing) { await writeFile(join(to, 'index.html'), '<!doctype html><meta charset="utf-8"><p style="font:20px system-ui;padding:40px">Požadovaný soubor nevznikl.</p>'); continue; }
      if (glb) { await cp(join(from, glb), join(to, glb)); await writeFile(join(to, 'index.html'), (await readFile(join(HERE, 'prohlizec-glb.html'), 'utf8')).replaceAll('truhla.glb', glb)); continue; }
      for (const f of await readdir(from)) if (!['atelier', '.atelier', '.golem'].includes(f)) await cp(join(from, f), join(to, f), { recursive: true });
    }
  }
  const left = JSON.parse(await readFile(join(out, 'strany.json'), 'utf8').catch(() => '{}')); // kdo je na obrazovce vlevo, nezávisle na klíči
  for (const t of TASKS) left[t] ??= randomInt(2) ? 'A' : 'B';
  await mkdir(out, { recursive: true }); await writeFile(join(out, 'strany.json'), JSON.stringify(left));
  await writeFile(join(out, 'klic.json'), JSON.stringify(key, null, 2));
  console.log('Připraveno, klíč uložen a nevypsán.');
}

function serve(port = 0) {
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (req.method === 'POST' && path === '/volba') {
        let body = ''; for await (const c of req) body += c;
        const v = JSON.parse(body), file = join(out, 'volby.json');
        if (!TASKS.includes(v.zadani) || !['A', 'B', 'stejne'].includes(v.volba)) return res.writeHead(400).end();
        const all = JSON.parse(await readFile(file, 'utf8').catch(() => '{}')); all[v.zadani] = v.volba;
        await writeFile(file, JSON.stringify(all, null, 2)); return res.writeHead(204).end();
      }
      if (path === '/seznam.json') { const left = JSON.parse(await readFile(join(out, 'strany.json'), 'utf8')); res.writeHead(200, { 'content-type': TYPES['.json'], 'cache-control': 'no-store' }); return res.end(JSON.stringify(TASKS.filter((t) => left[t]).map((t) => ({ id: t, nazev: INFO[t].nazev, popis: INFO[t].popis ?? '', vlevo: left[t] })))); }
      if (path === '/') { res.writeHead(200, { 'content-type': TYPES['.html'] }); return res.end(await readFile(join(HERE, 'galerie.html'))); }
      const file = resolve(out, '.' + (path.endsWith('/') ? path + 'index.html' : path));
      if (!file.startsWith(out + sep) || /(klic|body|mereni[^/\\]*)\.json$/.test(file)) return res.writeHead(403).end();
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(body);
    } catch { res.writeHead(404).end(); }
  });
  return new Promise((ok) => server.listen(Number(port), '127.0.0.1', () => ok(server)));
}

async function shots() {
  const roots = [process.env['PROGRAMFILES(X86)'], process.env.PROGRAMFILES], exe = ['Microsoft/Edge/Application/msedge.exe', 'Google/Chrome/Application/chrome.exe'].flatMap((t) => roots.map((r) => join(r, t))).find(existsSync);
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`;
  const profile = await mkdtemp(join(tmpdir(), 'atelier-'));
  const child = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1280,720', '--no-first-run', '--mute-audio', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  const result = {};
  try {
    let port; for (let i = 0; i < 100 && !port; i++) { port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')).split('\n')[0]; if (!port) await sleep(100); }
    const tab = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
    const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
    let id = 0, errors = []; const waiting = new Map();
    ws.onmessage = (m) => { const d = JSON.parse(m.data);
      if (d.id) { waiting.get(d.id)?.(d.result ?? {}); waiting.delete(d.id); }
      if (d.method === 'Runtime.exceptionThrown') errors.push((d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text).slice(0, 300));
      if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300));
      if (d.method === 'Network.responseReceived' && d.params.response.status >= 400 && !/favicon/.test(d.params.response.url)) errors.push(d.params.response.status + ' ' + d.params.response.url.replace(origin, '')); };
    const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const ev = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;
    const shot = async (file) => writeFile(file, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    const mouse = (type, x, y, more = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, ...more });
    const drag = async (dx, dy) => { await mouse('mousePressed', 640, 400); for (let i = 1; i <= 12; i++) await mouse('mouseMoved', 640 + (dx * i) / 12, 400 + (dy * i) / 12); await mouse('mouseReleased', 640 + dx, 400 + dy); await sleep(900); };
    for (const d of ['Page', 'Runtime', 'Network']) await send(d + '.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    for (const t of TASKS.filter((t) => !arg || arg.split(',').includes(t[0]))) for (const n of ['A', 'B']) {
      errors = []; await send('Page.navigate', { url: `${origin}/${t}/${n}/` }); await sleep(6000);
      const dir = join(out, t); await shot(join(dir, `${n}-1.png`));
      const fps = await ev('new Promise(ok=>{let n=0,t0=performance.now();const f=t=>{n++;t-t0>1500?ok(Math.round(n*1000/(t-t0))):requestAnimationFrame(f)};requestAnimationFrame(f)})');
      if (!INFO[t].hra) { await drag(300, 0); await shot(join(dir, `${n}-2.png`)); await drag(300, 0); await shot(join(dir, `${n}-3.png`)); await drag(0, 200); await shot(join(dir, `${n}-4.png`)); }
      result[t + ' ' + n] = { fps, chyby: [...new Set(errors)] }; console.log(t, n, fps + ' fps', [...new Set(errors)].join(' | ') || 'bez chyb');
    }
    await send('Browser.close');
  } finally { server.close(); server.closeAllConnections(); await sleep(1500); if (child.exitCode === null) child.kill(); await rm(profile, { recursive: true, force: true }).catch(() => {}); }
  await writeFile(join(out, `mereni${arg ? '-' + arg : ''}.json`), JSON.stringify(result, null, 2));
}

if (cmd === 'priprav') await prepare();
else if (cmd === 'snimky') { await shots(); process.exit(0); }
else if (cmd === 'server') { const s = await serve(arg ?? 8840); console.log(`Galerie: http://127.0.0.1:${s.address().port}/`); }
else console.log('priprav | snimky | server');
