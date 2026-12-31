// MCP server přes stdio. Tenká obálka: jen protokol, logika je v tools.ts a pod ním.
// Na stdout jde výhradně protokol, jeden JSON na řádek. Všechno ostatní na stderr.
import { createInterface } from 'node:readline';
import { cancelJobs } from './jobs.ts';
import { killBrowsers } from './preview.ts';
import { Problem } from './problem.ts';
import { readArguments, tools } from './tools.ts';
import { closeServer } from './serve.ts';

console.log = console.info = console.debug = console.error;
const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'], VERSION = '0.1.0';
const GUIDE = 'Builds 3D scenes, objects and small games for the web and models in Blender. Order: start_project, get_card, list_parts/update_scene or edit files, check_scene after every change. Follow the NEXT line of each answer.';
const send = (m: object) => { process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n'); };
const active = new Map<string | number, AbortController>();

async function call(name: string, args: unknown, signal: AbortSignal) {
  const tool = tools.find((t) => t.name === name);
  try {
    if (!tool) throw new Problem('UNKNOWN_TOOL', `Nástroj „${name}“ neexistuje.`, `Jsou tu: ${tools.map((t) => t.name).join(', ')}.`);
    const r = await tool.run(readArguments(tool, args), signal);
    return { content: [{ type: 'text', text: r.text }, ...(r.image ? [{ type: 'image', data: r.image.toString('base64'), mimeType: r.image[0] === 0x89 ? 'image/png' : 'image/jpeg' }] : [])], isError: false };
  } catch (e) {
    const p = e instanceof Problem ? e : new Problem('INTERNAL', (e as Error).message, 'Chyba je v modulu, ne ve tvém kódu. Zkus to jednou znovu, potom to řekni uživateli.');
    if (p.code === 'INTERNAL') console.error((e as Error).stack);
    return { content: [{ type: 'text', text: `${p.code}: ${p.message}${p.hint ? `\nHint: ${p.hint}` : ''}\nNEXT: ${/^BLENDER_(ERROR|CRASHED)|^BLOCKED_CODE|^TIMEOUT/.test(p.code) ? 'oprav skript a zavolej run_blender znovu.' : p.code === 'CANCELLED' ? 'pokračuj podle toho, co uživatel chce.' : `oprav volání podle rady${/^(PROJECT|EXISTS)/.test(p.code) ? '' : ', nic se nezměnilo'}.`}` }], isError: true };
  }
}

async function handle(m: any): Promise<void> {
  const { id, method, params } = m;
  if (method === 'notifications/cancelled') return void active.get(params?.requestId)?.abort();
  if (id === undefined || id === null) return; // ostatní oznámení
  if (method === 'initialize') return send({ id, result: { protocolVersion: VERSIONS.includes(params?.protocolVersion) ? params.protocolVersion : VERSIONS[0], capabilities: { tools: {} }, serverInfo: { name: 'atelier3d', title: 'Atelier 3D', version: VERSION }, instructions: GUIDE } });
  if (method === 'ping') return send({ id, result: {} });
  if (method === 'tools/list') return send({ id, result: { tools: tools.map((t) => ({ name: t.name, description: t.description, inputSchema: t.schema, annotations: { readOnlyHint: ['get_card', 'list_parts'].includes(t.name), destructiveHint: false, openWorldHint: t.name === 'find_asset' } })) } });
  if (method === 'tools/call') {
    const stop = new AbortController(); active.set(id, stop);
    const result = await call(params?.name, params?.arguments, stop.signal); active.delete(id);
    return stop.signal.aborted ? undefined : send({ id, result });
  }
  if (method) send({ id, error: { code: -32601, message: `Method not found: ${method}` } });
}

const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
lines.on('line', (text) => {
  if (!text.trim()) return;
  let m: any; try { m = JSON.parse(text); } catch { return send({ id: null, error: { code: -32700, message: 'Parse error' } }); }
  for (const one of Array.isArray(m) ? m : [m]) handle(one).catch((e) => { console.error(e); if (one?.id != null) send({ id: one.id, error: { code: -32603, message: 'Internal error' } }); });
});
let ending = false;
const end = async () => { if (ending) return; ending = true; for (const a of active.values()) a.abort(); closeServer(); await cancelJobs(); await killBrowsers(); process.exit(0); };
lines.on('close', end);
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, end);
process.stdout.on('error', end); // druhá strana skončila
