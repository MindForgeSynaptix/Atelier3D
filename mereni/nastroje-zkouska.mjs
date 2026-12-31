// Projde nástroje strany s ve skutečném Golemovi bez modelu: náhradní server místo modelu pošle pevně dané příkazy.
// Ověří pískoviště nástroje shell, místní server, kontrolu ve stránce a Blender. Trvá do minuty.
// node mereni/nastroje-zkouska.mjs <složka měření>
import { createServer } from 'node:http';
import { rm } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { attempt } from './spust.mjs';
const root = resolve(process.argv[2]), A = 'node atelier/atelier.mjs ', sh = (command, more = {}) => ['shell', { command, timeout_s: 120, ...more }];
const steps = [['todo', { items: ['scéna', 'model', 'ověření'].map((text) => ({ text: `${text} – hotovo, když projde`, status: 'pending' })) }], sh(A + 'start scena'), sh(A + 'server', { background: true, timeout_s: 600 }), sh('Start-Sleep 2; ' + A + 'check'), ['browser_open', { url: 'http://127.0.0.1:PORT/', show: false, wait_s: 5 }], ['browser_close', {}], sh(A + 'start blender'), ['write', { path: 'blender/model.py', content: readFileSync(new URL('./zkouska-model.py', import.meta.url), 'utf8') }], sh(A + 'blender blender/model.py')];
// složka připravená se SERVER=1: místo příkazů se zkouší skutečný MCP server
if (existsSync(join(root, 'modul'))) { const at = (name, args) => ['mcp__atelier3d__' + name, args];
  steps.splice(1, Infinity, ['skill', { name: 'atelier-3d' }], at('start_project', { name: 'Zkouška', template: 'scene' }), at('get_card', { query: 'vlastni-dil' }), at('list_parts', { query: 'strom' }),
    at('update_scene', { light: 'golden', set: [{ id: 'les', part: 'pine', on: 'zem', scatter: { count: 20, gap: 2 } }] }), ['edit', { path: 'zkouska/index.html', old_text: '<title>Zkouška</title>', new_text: '<title>Zkouška úprav</title>' }], at('check_scene', {}), ['browser_open', { url: 'http://127.0.0.1:PORT/zkouska/', show: false, wait_s: 5 }], ['browser_close', {}]); }
let n = 0, port = 8801;
const server = createServer(async (q, r) => {
  let body = ''; for await (const c of q) body += c;
  if (!q.url.includes('completions')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(q.url.includes('props') ? { default_generation_settings: { n_ctx: 65536 }, total_slots: 1 } : q.url.includes('models') ? { data: [{ id: 'nahradni' }] } : q.url.includes('tokenize') ? { tokens: [] } : { status: 'ok' })); }
  const req = JSON.parse(body || '{}'); port = (existsSync(join(root, 'modul')) ? /Adresa: http:\/\/127\.0\.0\.1:(\d+)/ : /127\.0\.0\.1:(88\d\d)/).exec(JSON.stringify(req.messages ?? ''))?.[1] ?? port;
  const step = (req.tools ?? []).length ? steps[n++] : null, id = 'nahrada' + n;
  const delta = step ? { role: 'assistant', tool_calls: [{ index: 0, id, type: 'function', function: { name: step[0], arguments: JSON.stringify(step[1]).replace('PORT', port) } }] } : { role: 'assistant', content: 'Hotovo.' }, finish = step ? 'tool_calls' : 'stop';
  if (!req.stream) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ id, choices: [{ index: 0, message: delta, finish_reason: finish }], usage: { prompt_tokens: 1, completion_tokens: 1 } })); }
  r.writeHead(200, { 'content-type': 'text/event-stream' });
  for (const c of [{ delta, finish_reason: null }, { delta: {}, finish_reason: finish }]) r.write(`data: ${JSON.stringify({ id, object: 'chat.completion.chunk', choices: [{ index: 0, ...c }], usage: { prompt_tokens: 1, completion_tokens: 1 } })}\n\n`);
  r.end('data: [DONE]\n\n');
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const dir = join(root, 's/zkouska-nastroju', String(Date.now())), row = await attempt(root, `http://127.0.0.1:${server.address().port}`, 's', dir, 'Zkouška nástrojů.', { limit: 240 });
server.close(); server.closeAllConnections();
const tools = JSON.parse(readFileSync(join(dir, 'zpravy.json'), 'utf8')).filter((m) => m.role === 'tool');
console.log(row.konec, row.seconds, 's,', row.calls, 'volání');
tools.forEach((m, i) => console.log(`--- ${i + 1}. ${JSON.stringify(steps[i])?.slice(0, 90)}\n${(typeof m.content === 'string' ? m.content : m.content.map((p) => p.text ?? '[obrázek]').join('\n')).slice(0, 700)}`));
