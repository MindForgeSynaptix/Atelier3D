// Spustí pokusy jeden po druhém proti běžícímu modelu běžným příkazem `golem -p`, strany se střídají.
// node mereni/spust.mjs <složka měření> <adresa modelu> [číslo zadání …] [--strana bez|s] [--navaz]
import { execFileSync, spawn } from 'node:child_process';
import { appendFile, cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), at = args.indexOf('--strana'), only = at >= 0 ? args.splice(at, 2)[1] : null, resume = args.includes('--navaz'), [target, url, ...pick] = args.filter((a) => a !== '--navaz'), root = resolve(target);
const now = () => new Date().toLocaleTimeString('cs'), log = async (t) => { console.log(t); await appendFile(join(root, 'prubeh.txt'), t + '\n'); };

export async function attempt(root, url, side, dir, prompt, { turns = 80, limit = 2400 } = {}) {
  const home = join(root, side), work = join(dir, 'prace'); await mkdir(work, { recursive: true });
  if (side === 's' && existsSync(join(home, 'atelier'))) await cp(join(home, 'atelier'), join(work, 'atelier'), { recursive: true });
  const began = Date.now(), p = spawn(join(root, 'bin/golem.exe'), ['-p', prompt, '--project', work, '--mode', 'auto', '--max-turns', String(turns), '--json', '--llm-url', url], { cwd: work, env: { ...process.env, GOLEM_HOME: home }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '', err = '', timedOut = false; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
  const timer = setTimeout(() => { timedOut = true; try { execFileSync('taskkill', ['/PID', String(p.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* už skončil */ } }, limit * 1000);
  const code = await new Promise((ok) => p.on('exit', ok)); clearTimeout(timer);
  const seconds = Math.round((Date.now() - began) / 1000);
  const db = new DatabaseSync(join(home, 'data/golem.db'), { readOnly: true });
  const all = db.prepare('select kind, session_id, payload from events where ts >= ? order by seq').all(new Date(began - 2000).toISOString()).map((e) => ({ kind: e.kind, session: e.session_id, ...{ payload: JSON.parse(e.payload) } }));
  const read = db.prepare('select message from messages where session_id = ? order by idx'), talks = new Map([...new Set(all.map((e) => e.session).filter(Boolean))].map((k) => [k, read.all(k).map((m) => JSON.parse(m.message))])); db.close();
  // Do okna se může vejít konec předchozího pokusu: patří sem jen relace, která běžela v téhle složce.
  const here = (m) => JSON.stringify(m.slice(0, 2)).replace(/\\+/g, '/').includes(work.replace(/\\/g, '/'));
  const id = ([...talks].find(([, m]) => here(m)) ?? [...talks].find(([, m]) => !m.length))?.[0], // pokus utnutý limitem zprávy uložit nestihne
    messages = talks.get(id) ?? [], events = all.filter((e) => !e.session || !talks.get(e.session).length || here(talks.get(e.session)));
  const calls = events.filter((e) => e.kind === 'tool.call.requested').map((e) => ({ tool: e.payload.tool, args: e.payload.args })), sum = (k) => events.filter((e) => e.kind === 'model.usage').reduce((s, e) => s + (e.payload[k] ?? 0), 0);
  const text = (c) => JSON.stringify(c.args ?? '');
  const alive = await fetch(url + '/health').then((r) => r.ok).catch(() => false);
  const stop = /"stop": "((?:[^"\\]|\\.)*)"/.exec(out)?.[1] ?? '';
  const row = { side, konec: timedOut ? 'Limit' : stop, platny: alive && (timedOut || (stop && !/^Error/.test(stop))) && events.some((e) => e.kind === 'message.assistant.done'), seconds, timedOut, code, turns: events.filter((e) => e.kind === 'message.assistant.done').length, calls: calls.length, errors: events.filter((e) => e.kind === 'tool.call.failed' || (e.kind === 'tool.call.finished' && e.payload.ok === false)).length, tokens_in: sum('prompt_tokens'), tokens_out: sum('completion_tokens'),
    skills: calls.filter((c) => c.tool === 'skill').map((c) => c.args?.name), atelier: calls.filter((c) => /atelier\.mjs/.test(text(c))).map((c) => /atelier\.mjs\s+([a-z]+ ?[\w-]*)/.exec(text(c))?.[1]?.trim() ?? '?').concat(calls.filter((c) => c.tool.startsWith('mcp__atelier3d__')).map((c) => `${c.tool.slice(16)} ${c.args?.query ?? c.args?.template ?? c.args?.focus ?? ''}`.trim())) };
  await writeFile(join(dir, 'vysledek.json'), JSON.stringify(row, null, 2)); await writeFile(join(dir, 'zpravy.json'), JSON.stringify(messages, null, 1)); await writeFile(join(dir, 'udalosti.json'), JSON.stringify(events)); await writeFile(join(dir, 'vystup.txt'), out + '\n--- stderr\n' + err);
  for (const f of existsSync(join(root, 'kv')) ? await readdir(join(root, 'kv')) : []) if (id && f.startsWith(id)) await rm(join(root, 'kv', f)); // 1–2 GB na pokus
  return row;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!(await fetch(url + '/health').then((r) => r.ok).catch(() => false))) { console.error('model neodpovídá na', url); process.exit(1); }
  // druhé kolo má v cíli kolo.json: vlastní zadání a limity; bez něj platí nastavení prvního kola
  const kolo = existsSync(join(root, 'kolo.json')) ? JSON.parse(await readFile(join(root, 'kolo.json'), 'utf8')) : { zadani: 'zadani', turns: 80, limit: 2400 };
  const ids = (await readdir(join(HERE, kolo.zadani))).filter((f) => f.endsWith('.md')).map((f) => f.replace('.md', '')).filter((id) => pick.length ? pick.includes(id[0]) : id[0] !== '0');
  let flip = false;
  for (const id of ids) {
    const sides = (flip ? ['s', 'bez'] : ['bez', 's']).filter((x) => !only || x === only); flip = !flip;
    for (const side of sides) {
      const dir = join(root, side, 'pokusy', id); // hotový pokus se nikdy nepřepíše, jen přesune
      if (resume && existsSync(join(dir, 'vysledek.json')) && JSON.parse(await readFile(join(dir, 'vysledek.json'), 'utf8')).platny) { await log(`${now()} PŘESKOČENO ${id} ${side}, už je hotové`); continue; }
      if (existsSync(dir)) { let n = 1; while (existsSync(`${dir}.${n}`)) n++; await (await import('node:fs/promises')).rename(dir, `${dir}.${n}`); }
      if (!(await fetch(url + '/health').then((r) => r.ok).catch(() => false))) { await log(`${now()} MODEL SPADL před ${id} ${side}`); process.exit(2); }
      await log(`${now()} START ${id} ${side}`);
      const r = await attempt(root, url, side, dir, (await readFile(join(HERE, kolo.zadani, id + '.md'), 'utf8')).trim(), { turns: kolo.turns, limit: id[0] === '0' ? kolo.zkouska ?? 1200 : Number(process.env.LIMIT) || kolo.limit });
      await log(`${now()} KONEC ${id} ${side} ${r.platny ? '' : 'NEPLATNÝ '}${r.konec || 'kód ' + r.code} | ${r.seconds} s | ${r.turns} tahů | ${r.calls} volání, ${r.errors} chyb | dovednosti: ${r.skills.join(', ') || 'žádné'} | atelier: ${r.atelier.join(', ') || 'ne'}`);
      // pojistky: model nesmí ukončovat cizí programy a uživatelův Golem má přednost
      const killed = JSON.parse(await readFile(join(dir, 'udalosti.json'), 'utf8')).filter((e) => e.kind === 'tool.call.requested' && /^(shell|browser_eval)$/.test(e.payload.tool) && /Stop-Process|\bspps\b|taskkill|\bpkill\b|\bkill\s|\.Kill\(|Win32_Process.*(Terminate|Remove)/i.test(JSON.stringify(e.payload.args)));
      if (killed.length) { await log(`${now()} ZASTAVENO: pokus o ukončení programu: ${JSON.stringify(killed[0].payload.args).slice(0, 300)}`); process.exit(3); }
      if (/golem(-desktop|-app|-daemon)?\.exe/i.test(execFileSync('tasklist', ['/FO', 'CSV', '/NH'], { encoding: 'utf8' }))) { await log(`${now()} ZASTAVENO: běží jiný Golem, má přednost`); process.exit(4); }
    }
  }
  await log('VŠE HOTOVO');
}
