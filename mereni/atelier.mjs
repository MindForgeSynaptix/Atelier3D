// Náhrada budoucího serveru pro fázi 0: stejné úkoly jako nástroje v docs/04, ale jako příkaz.
// Leží v projektu jako atelier/atelier.mjs, karty, stavebnice a kontrola vedle něj. Spouští se ze složky projektu.
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { lintPath } from './nastroje/lint.mjs';

const KIT = dirname(fileURLToPath(import.meta.url)), HOME = process.cwd(), LOG = join(HOME, '.atelier');
const CDN = 'https://cdn.jsdelivr.net/npm/three@0.187.0/', CARDS = ['pravidla', 'recepty', 'enginy'];
const [cmd = '', ...args] = process.argv.slice(2), CMD = 'node atelier/atelier.mjs';
const say = (...t) => console.log(...t), next = (t) => say(`DÁL: ${t}`);
const fail = (code, text, hint) => { say(`${code}: ${text}\nRada: ${hint}`); process.exit(1); };
const run = (exe, argv, timeout = 280000) => new Promise((ok) => execFile(exe, argv, { cwd: HOME, timeout, maxBuffer: 1 << 26, windowsHide: true }, (e, o, err) => ok({ code: e ? (e.killed ? 'TIMEOUT' : e.code ?? 1) : 0, out: o, text: `${o}${err}` })));
const plain = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
// počet překlepů mezi dvěma slovy (vynechané, přidané, zaměněné písmeno)
const typos = (a, b) => { let row = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const now = [i]; for (let j = 1; j <= b.length; j++) now[j] = Math.min(row[j] + 1, now[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = now; } return row[b.length]; };
const inside = (p) => { const full = resolve(HOME, p); if (full !== HOME && !full.startsWith(HOME + sep)) fail('OUTSIDE_PROJECT', `${p} je mimo projekt.`, 'Použij cestu uvnitř projektu.'); return full; };

async function start(kind) {
  if (!['scena', 'kod', 'hra', 'blender'].includes(kind)) fail('BAD_KIND', `Neznám „${kind ?? ''}“.`, `${CMD} start scena | kod | hra | blender`);
  if (kind !== 'blender' && existsSync(join(HOME, 'index.html'))) fail('EXISTS', 'index.html už tu je, nepřepisuju ho.', 'Uprav ho, nebo ho nejdřív přejmenuj.');
  if (kind === 'scena') {
    for (const f of ['index.html', 'src', 'parts']) await cp(join(KIT, 'sablona', f), join(HOME, f), { recursive: true });
    await writeFile(join(HOME, 'scene.json'), JSON.stringify({ title: 'Scéna', light: 'day', season: 'summer', items: [{ id: 'zem', part: 'terrain', params: { radius: 25, height: 1.2, edge: 0 } }] }, null, 2));
    say('Založeno: scene.json (měň), parts/ (vlastní díly), index.html a src/ (neměň).\nlight: day | golden (podvečer) | overcast | night | studio. season: spring | summer | autumn | winter mění barvy země, stromů a trávy.\nVe vlastním dílu: import { surface } from \'../src/surfaces.js\'; surface(THREE, druh, { color, size: [šířka, výška] }), druhy wood, stone, brick, tiles, plaster, soil, grass, metal, fabric.');
    return next(`pusť server (shell, background: true): ${CMD} server. Pak ${CMD} dily, uprav scene.json a ${CMD} check`);
  }
  const surfaces = () => cp(join(KIT, 'sablona/src/surfaces.js'), join(HOME, 'src/surfaces.js'));
  if (kind === 'hra') {
    await surfaces(); await writeFile(join(HOME, 'index.html'), (await readFile(join(KIT, 'sablona-hra/index.html'), 'utf8')).replaceAll('./vendor/three/', CDN));
    say('Založeno: index.html s pevnou kamerou, mířením myší (aim), klikem (onClick), klávesou R (restart), ukazatelem (hud) a pevným krokem (steps). Hra se hraje směrem k −z. Pravidla a vzhled piš na místo řádku „// … hra …“, src/surfaces.js neměň.');
    return next(`${CMD} karta hra-hazeni (míření a hod) nebo hrac-a-pohled (postava). Pusť server (shell, background: true): ${CMD} server. Piš po částech a po každé spusť ${CMD} check`);
  }
  if (kind === 'kod') {
    await surfaces();
    const html = /```html\r?\n([\s\S]*?)```/.exec(await readFile(join(KIT, 'enginy/threejs.md'), 'utf8'))[1].replaceAll('./vendor/three/', CDN).replace('const renderer', "import { surface } from './src/surfaces.js'; // hotové povrchy: surface(THREE, 'wood', { color, size: [šířka, výška] })\n\nconst renderer");
    await writeFile(join(HOME, 'index.html'), `<!doctype html>\n<html lang="cs">\n<head>\n<meta charset="utf-8">\n<title>Scéna</title>\n<style>body{margin:0;overflow:hidden;font:16px system-ui}</style>\n</head>\n<body>\n${html}\n</body>\n</html>\n`);
    say('Založeno: index.html s vykreslováním, světlem, stíny a kamerou. Svůj kód piš na místo řádku „// … objekty …“, pohyb přidej přes updates.push((t, dt) => { … }), směr kamery měň přes controls.target. Povrchy: surface(THREE, druh, { color, size }), druhy wood, stone, brick, tiles, plaster, soil, grass, metal, fabric.');
    return next(`pusť server (shell, background: true): ${CMD} server. Pak ${CMD} karta <téma>, piš po částech a po každé spusť ${CMD} check`);
  }
  await mkdir(join(HOME, 'blender'), { recursive: true });
  await cp(join(KIT, 'atelier_bl.py'), join(HOME, 'blender/atelier_bl.py'));
  say('Založeno: blender/atelier_bl.py (knihovna, neměň). Svůj skript ulož vedle ní, třeba blender/model.py.');
  next(`${CMD} karta blender-predmet, napiš skript a spusť ${CMD} blender blender/model.py`);
}

async function card(words) {
  const all = [];
  for (const d of CARDS) for (const f of await readdir(join(KIT, d))) {
    const text = await readFile(join(KIT, d, f), 'utf8'), get = (k) => new RegExp(`^${k}: *(.+)$`, 'm').exec(text)?.[1] ?? '';
    all.push({ id: get('id'), about: get('about'), when: get('when'), body: text.replace(/^---[\s\S]*?---\r?\n/, '') });
  }
  const q = words.join(' ').trim();
  if (!q) { say(all.map((c) => `${c.id}: ${c.about}`).join('\n')); return next(`${CMD} karta <id>`); }
  const terms = plain(q).split(/[^a-z0-9_]+/).filter((w) => w.length > 2), words_ = (c) => plain(`${c.id} ${c.when}`).split(/[^a-z0-9_]+/);
  const close = (c, w) => w.length > 4 && words_(c).some((x) => Math.abs(x.length - w.length) < 3 && typos(x, w) <= (w.length > 7 ? 2 : 1));
  const score = (c) => terms.reduce((s, w) => { const stem = w.slice(0, Math.max(4, w.length - 2)); return s + (plain(c.id).includes(stem) ? 5 : 0) + (plain(c.when).includes(stem) ? 3 : 0) + (plain(c.about).includes(stem) ? 1 : 0) + (close(c, w) ? 3 : 0); }, 0);
  const exact = all.find((c) => c.id === plain(q)) ?? all.find((c) => typos(c.id, plain(q)) <= 2);
  const hit = exact ?? (/^[A-Z_]{4,}$/.test(q) ? all.find((c) => c.id === 'caste-chyby') : null);
  if (hit) {
    if (/^[A-Z_]{4,}$/.test(q)) { const row = hit.body.split('\n').filter((l) => l.includes(`\`${q}\``)); say(row.join('\n') || `Kód ${q} v kartě není.`); return next(`oprav to a spusť ${CMD} check`); }
    say(hit.id === 'zastarale-api' ? hit.body.split('\n## ').filter((s, i) => !i || /^three/.test(s)).join('\n## ') : hit.body); return;
  }
  const found = all.map((c) => [score(c), c]).filter(([s]) => s).sort((a, b) => b[0] - a[0]).slice(0, 5);
  if (found.length === 1 || found[0]?.[0] >= found[1]?.[0] * 1.6) { say(`Nejbližší karta: ${found[0][1].id}\n`); return card([found[0][1].id]); } // jasná shoda se ukáže rovnou
  say(found.length ? found.map(([, c]) => `${c.id}: ${c.about}`).join('\n') : 'Nic nesedí. Celý seznam: ' + CMD + ' karta');
  if (found.length) next(`${CMD} karta ${found[0][1].id}`);
}

async function parts(name) {
  const dir = existsSync(join(HOME, 'parts')) ? join(HOME, 'parts') : join(KIT, 'sablona/parts');
  for (const f of await readdir(dir)) {
    if (!f.endsWith('.js') || (name && f !== `${name}.js`)) continue;
    let meta; try { ({ meta } = await import(pathToFileURL(join(dir, f)))); } catch (e) { say(`${f}: PART_FAILED ${e.message}`); continue; }
    say(`${meta.name}: ${meta.about}`);
    for (const [k, d] of Object.entries(meta.params ?? {})) if (name) say(`  ${k} = ${JSON.stringify(d.default)}${d.min != null ? ` (${d.min}–${d.max})` : ''}: ${d.about ?? ''}`);
    if (!name) say('  parametry: ' + Object.keys(meta.params ?? {}).join(', '));
  }
  next(name ? 'přidej díl do scene.json, "on": "zem" ho posadí na povrch' : `${CMD} dily <jméno> ukáže rozsahy; když díl chybí, ${CMD} karta vlastni-dil`);
}

const versions = () => existsSync(LOG) ? readdirSync(LOG).filter((n) => /^\d+$/.test(n)).map(Number).sort((a, b) => a - b) : [];
const CODE = ['index.html', 'scene.json', 'main.js', 'parts', 'src'];

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const TAG = '<script src="/__atelier/audit.js"></script><script type="module" src="/__atelier/kontrola.js"></script>';
const running = async () => { try { const { port } = JSON.parse(await readFile(join(LOG, 'server.json'), 'utf8')); return (await fetch(`http://127.0.0.1:${port}/__atelier/zije`)).ok ? port : null; } catch { return null; } };

// Místní server jen pro tuhle složku. Do stránky přidá kontrolu, soubory na disku nemění.
async function serve() {
  const had = await running(); if (had) { say(`Server už běží: http://127.0.0.1:${had}/`); return; }
  await mkdir(LOG, { recursive: true });
  const server = createServer(async (q, r) => {
    const send = (code, type, body) => { r.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); r.end(body); };
    try {
      const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
      if (path === '/__atelier/zije') return send(200, 'text/plain', 'ok');
      if (path === '/__atelier/zprava' && q.method === 'POST') { let b = ''; for await (const c of q) if ((b += c).length > 1e6) break; await writeFile(join(LOG, 'posledni.json'), b);
        const mark = join(LOG, 'detaily.json'), details = JSON.parse(b).clean === true && !existsSync(mark); if (details) await writeFile(mark, '{}'); // připomínka detailů jen jednou
        return send(200, MIME['.json'], JSON.stringify({ details })); }
      if (path === '/__atelier/audit.js') return send(200, MIME['.js'], await readFile(join(KIT, 'nastroje/audit.js')));
      if (path === '/__atelier/kontrola.js') return send(200, MIME['.js'], await readFile(join(KIT, 'kontrola.js')));
      if (path === '/favicon.ico') return send(204, 'text/plain', '');
      const full = resolve(HOME, '.' + (path.endsWith('/') ? path + 'index.html' : path)); if (!full.startsWith(HOME + sep)) return send(403, 'text/plain', 'mimo projekt');
      const body = await readFile(full), type = MIME[full.slice(full.lastIndexOf('.'))] ?? 'application/octet-stream';
      send(200, type, type.startsWith('text/html') ? body.toString('utf8').replace(/<head[^>]*>|$/, (m) => m + TAG) : body);
    } catch { send(404, 'text/plain', 'nenalezeno'); }
  });
  for (let port = 8801; port < 8830; port++) if (await new Promise((ok) => { server.once('error', () => ok(false)); server.listen(port, '127.0.0.1', () => ok(true)); })) { await writeFile(join(LOG, 'server.json'), JSON.stringify({ port })); say(`Server běží: http://127.0.0.1:${port}/`); return; }
  fail('NO_PORT', 'Žádný volný port.', 'Zavři jiné servery.');
}

async function check() {
  if (!existsSync(join(HOME, 'index.html'))) fail('PAGE_NOT_FOUND', 'index.html tu není.', `${CMD} start scena | kod | hra`);
  const old = (await lintPath(HOME)).filter((i) => !/^(atelier|\.atelier)/.test(relative(HOME, i.file)) && i.level !== 'info');
  const n = (versions().at(-1) ?? 0) + 1, dir = join(LOG, String(n)); await mkdir(dir, { recursive: true });
  for (const f of CODE) if (existsSync(join(HOME, f))) await cp(join(HOME, f), join(dir, 'kod', f), { recursive: true });
  if (existsSync(join(HOME, 'scene.json'))) try { JSON.parse(await readFile(join(HOME, 'scene.json'), 'utf8')); } catch (e) { say(`KONTROLA ${n} | BROKEN\n1. BAD_JSON: scene.json nejde přečíst: ${e.message}\n   → Oprav závorky nebo čárku na uvedeném místě.`); return next(`oprav to a spusť ${CMD} check`); }
  say(`KONTROLA ${n} | kód ${old.length ? 'FIX' : 'OK'}, verze ${n} uložena`);
  old.slice(0, 3).forEach((i, k) => say(`${k + 1}. ${i.code}: ${relative(HOME, i.file)}:${i.line} ${i.text}\n   → ${i.hint}`));
  if (old.length) return next(`oprav to a spusť ${CMD} check`);
  const port = await running();
  next(port ? `browser_open s url http://127.0.0.1:${port}/ a wait_s 5. Ukáže snímek a řádky KONTROLA s tím, co opravit. Jednu věc zblízka ukáže /?pohled=<id věci ze scene.json>, celek /?pohled=shora (jde i zleva, zprava). Nevíš, co je na snímku za věc? /?co=50,25 vypíše, co je v 50 % šířky a 25 % výšky (jde spojit s pohledem: ?pohled=<id>&co=50,25).` : `nejdřív pusť server: nástroj shell s "background": true a příkazem ${CMD} server, pak znovu ${CMD} check`);
}

async function back(n) {
  const from = join(LOG, String(Number(n)), 'kod'); if (!existsSync(from)) fail('NO_VERSION', `Verze ${n} není.`, `Jsou: ${versions().join(', ')}`);
  for (const f of CODE) { await rm(join(HOME, f), { recursive: true, force: true }); if (existsSync(join(from, f))) await cp(join(from, f), join(HOME, f), { recursive: true }); }
  say(`Vráceno na stav z kontroly ${n}.`); next(`zkus menší změnu a spusť ${CMD} check`);
}

async function blender(script) {
  if (!script || !existsSync(inside(script))) fail('SCRIPT_NOT_FOUND', `Skript „${script ?? ''}“ není.`, `${CMD} blender blender/model.py`);
  const base = 'C:/Program Files/Blender Foundation', exe = process.env.ATELIER_BLENDER ?? (existsSync(base) ? readdirSync(base).sort().reverse().map((d) => join(base, d, 'blender.exe')).find((p) => existsSync(p)) : null);
  if (!exe) fail('BLENDER_NOT_FOUND', 'Blender není nainstalovaný.', 'Řekni to uživateli, nic neinstaluj.');
  const old = (await lintPath(inside(script))).filter((i) => i.level === 'error');
  if (old.length) fail('OLD_API', old.map((i) => `řádek ${i.line}: ${i.text}`).join('\n'), old.map((i) => i.hint).join('\n'));
  const out = join(HOME, 'out'), began = Date.now(), flags = ['-b', '--factory-startup', '--disable-autoexec', '--python-exit-code', '1', '-P'];
  const r = await run(exe, [...flags, inside(script), '--', out]);
  if (r.code) {
    const lines = r.text.split('\n').map((l) => l.trimEnd()), err = lines.filter((l) => /^\w*(Error|Exception)\b/.test(l) && !/^Error: script failed/.test(l)).at(-1) ?? `konec s kódem ${r.code}`;
    const where = lines.filter((l) => /File ".*", line \d+/.test(l) && !/atelier_bl/.test(l)).at(-1)?.trim().replace(/File ".*[\\/]/, 'File "') ?? '';
    fail(r.code === 'TIMEOUT' ? 'TIMEOUT' : 'BLENDER_ERROR', `${where}\n${err}`, 'Oprav uvedený řádek, skript nepřepisuj celý.');
  }
  const { stat } = await import('node:fs/promises'), made = [];
  for (const f of existsSync(out) ? await readdir(out) : []) if ((await stat(join(out, f))).mtimeMs >= began - 1000) made.push(f);
  say(`HOTOVO za ${Math.round((Date.now() - began) / 1000)} s. Vzniklo v out/: ${made.join(', ') || 'nic'}`);
  const glb = made.find((f) => f.endsWith('.glb'));
  if (glb) say((await run(exe, [...flags, join(KIT, 'nastroje/audit_blend.py'), '--', join(out, glb)])).out.split('\n').filter((l) => /troj|\[(error|warning)|→|POŘÁDKU|CHYB/.test(l)).slice(0, 14).join('\n'));
  const pic = made.find((f) => /predek|hlavni/.test(f)) ?? made.find((f) => f.endsWith('.png'));
  next(pic ? `prohlédni out/${pic} nástrojem read, oprav nejvýš tři věci a spusť znovu` : 'přidej do skriptu at.render_views([objekt], out), ať vidíš výsledek');
}

const table = { start: () => start(args[0]), karta: () => card(args), dily: () => parts(args[0]), server: serve, check, vrat: () => back(args[0]), blender: () => blender(args[0]) };
if (!table[cmd]) { say(`Příkazy:\n${CMD} start scena|kod|hra|blender\n${CMD} karta <téma nebo kód chyby>\n${CMD} dily [jméno]\n${CMD} server   (na pozadí)\n${CMD} check\n${CMD} vrat <číslo kontroly>\n${CMD} blender <skript.py>`); process.exit(cmd ? 1 : 0); }
await table[cmd]();
