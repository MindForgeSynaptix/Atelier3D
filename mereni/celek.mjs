// Celé měření jako jedna úloha: spustí model, pokusy a na konci model vždy ukončí. Umí navázat, hotové pokusy přeskočí.
// node mereni/celek.mjs <kořen Golema> <složka měření> [zkouska|zkouska-s|vyber|ostre|etapa1|etapa2|etapa3] [port]
// Má-li kolo.json „etapy“, řídí se jimi: každá má svůj model, úlohy, případně stranu a limit.
import { execFile, execFileSync, spawn } from 'node:child_process';
import { appendFileSync, openSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { freeze } from './otisky.mjs';
const HERE = dirname(fileURLToPath(import.meta.url)), [golem, target, kind = 'ostre', port = '7795'] = process.argv.slice(2), root = resolve(target), url = `http://127.0.0.1:${port}`;
const log = (t) => { const s = `${new Date().toLocaleTimeString('cs')} ${t}`; console.log(s); appendFileSync(join(root, 'prubeh.txt'), s + '\n'); };
const healthy = () => fetch(url + '/health').then((r) => r.ok).catch(() => false);
if (await healthy()) { log(`na portu ${port} už něco běží, nezačínám`); process.exit(1); }
const frozen = JSON.parse(await readFile(join(root, 'zmrazeno.json'), 'utf8').catch(() => 'null'));
if (frozen) { const now = await freeze(root), bad = Object.keys(now).filter((k) => now[k] !== frozen[k]); if (bad.length) { log(`NEZAČÍNÁM: od přípravy se změnilo: ${bad.join(', ')}`); process.exit(1); } }
const kolo = JSON.parse(await readFile(join(root, 'kolo.json'), 'utf8').catch(() => '{}')), stage = kolo.etapy?.[kind];
if (kolo.etapy && !stage) { log(`NEZAČÍNÁM: etapa „${kind}“ v kolo.json není`); process.exit(1); }
if (stage) for (const side of ['bez', 's']) { const f = join(root, side, 'config/local.toml'); await writeFile(f, (await readFile(f, 'utf8')).replace(/^preset = "[^"]*"/m, `preset = "${stage.model}"`)); }
if (process.env.JEN_PLAN) { console.log(JSON.stringify(stage ?? kind)); process.exit(0); } // vyzkouší přípravu bez modelu
const out = openSync(join(root, 'server.txt'), 'w'), server = spawn('python', ['-X', 'utf8', join(HERE, 'server.py'), golem, root, port], { stdio: ['ignore', out, out], windowsHide: true });
// Učení (etapa s „uceni“): vzpomínky potřebují vedle hlavního modelu ještě malý na vektory, běží na procesoru o port výš.
const embed = stage?.uceni ? spawn(join(golem, 'model/bin/llamacpp/llama-server.exe'), ['-m', join(golem, 'model/embed/Qwen3-Embedding-0.6B-Q8_0.gguf'), '--host', '127.0.0.1', '--port', String(Number(port) + 1), '--embedding', '--pooling', 'last', '--ctx-size', '2048', '--ubatch-size', '512', '--batch-size', '512', '--parallel', '1', '--device', 'none', '--threads', '4'], { stdio: ['ignore', openSync(join(root, 'vektory.txt'), 'w'), openSync(join(root, 'vektory-chyby.txt'), 'w')], windowsHide: true }) : null;
let dead = false; server.on('exit', () => { dead = true; });
const stop = () => { if (embed && embed.exitCode === null) embed.kill(); if (!dead) try { execFileSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* už skončil */ } };
let code = 1;
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { stop(); process.exit(1); });

try {
  for (let i = 0; i < 300 && !dead && !(await healthy()); i++) await new Promise((r) => setTimeout(r, 1000));
  if (dead || !(await healthy())) throw new Error('model se nespustil, viz server.txt');
  log(`MODEL BĚŽÍ (${kind}${stage ? ', ' + stage.model : ''})`);
  if (embed) for (let i = 0; i < 60 && !(await fetch(`http://127.0.0.1:${Number(port) + 1}/health`).then((r) => r.ok).catch(() => false)); i++) { if (embed.exitCode !== null) throw new Error('model na vektory se nespustil, viz vektory-chyby.txt'); await new Promise((r) => setTimeout(r, 1000)); }
  const steps = stage?.uceni ? stage.ulohy.map((u) => ['spust.mjs', '--navaz', u, '--strana', 's']) : stage ? [['spust.mjs', '--navaz', ...stage.ulohy, ...(stage.strana ? ['--strana', stage.strana] : [])]] : { vyber: [['vyber.mjs']], zkouska: [['spust.mjs', '0']], 'zkouska-s': [['spust.mjs', '0', '--strana', 's']], ostre: [['spust.mjs', '--navaz']], etapa1: [['spust.mjs', '--navaz', '1', '2']], etapa2: [['spust.mjs', '--navaz', '3', '4', '5', '6']], etapa3: [['spust.mjs', '--navaz', '7', '8', '9', 'a']] }[kind];
  for (const [script, ...rest] of steps) { code = await new Promise((ok) => spawn(process.execPath, [join(HERE, script), root, url, ...rest], { stdio: 'inherit', windowsHide: true, env: { ...process.env, ...(stage?.limit ? { LIMIT: String(stage.limit) } : {}) } }).on('exit', ok));
    if (code) break; // spadlý model nebo cizí Golem: dál nemá smysl
    if (stage?.uceni) { const r = await new Promise((ok) => execFile(join(root, 'bin/golem.exe'), ['memory', 'consolidate'], { env: { ...process.env, GOLEM_HOME: join(root, 's') }, cwd: join(root, 's'), timeout: 900000, windowsHide: true, maxBuffer: 1 << 24 }, (e, o, err) => ok(`${e ? 'CHYBA ' : ''}${o}${err}`.trim()))); log('PAMĚŤ ' + r.replace(/\s+/g, ' ').slice(0, 600)); }
  }
} catch (e) { log('CHYBA ' + e.message); } finally {
  stop(); await new Promise((r) => setTimeout(r, 3000)); log((await healthy()) ? `POZOR: model na portu ${port} pořád běží` : 'MODEL UKONČEN');
}
process.exit(code ?? 1);
