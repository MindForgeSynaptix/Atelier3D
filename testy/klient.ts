// Malý klient MCP pro testy: spustí skutečný server a mluví s ním přes stdio jako Golem.
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export const ROOT = resolve(import.meta.dirname, '..');
export type Answer = { text: string; error: boolean; image: Buffer | null };

export async function connect(env: Record<string, string> = {}, cwd?: string) {
  const work = await mkdtemp(join(tmpdir(), 'ateliertest-'));
  const temp = await mkdtemp(join(tmpdir(), 'ateliertemp-')); // vlastní dočasná složka: souběžné zkoušky se nepletou a nic po nich nezůstane
  const child = spawn(process.execPath, [join(ROOT, 'src/server.ts')], { cwd: cwd ?? work, env: { ...process.env, ATELIER_PROJECTS: '', ATELIER_GOLEM: '', ATELIER_LIBRARY: join(temp, 'dily'), TEMP: temp, TMP: temp, TMPDIR: temp, ...env }, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
  const waiting = new Map<number, (m: any) => void>(), raw: string[] = []; let id = 0, log = '';
  createInterface({ input: child.stdout }).on('line', (l) => { raw.push(l); const m = JSON.parse(l); waiting.get(m.id)?.(m); waiting.delete(m.id); });
  child.stderr.on('data', (d) => { log += d; });
  const ask = (method: string, params?: object): Promise<any> => new Promise((ok) => { waiting.set(++id, ok); child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
  const note = (method: string, params?: object) => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
  const hello = await ask('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1' } }); note('notifications/initialized');
  const call = async (name: string, args: object = {}): Promise<Answer> => {
    const { result } = await ask('tools/call', { name, arguments: args }), image = result.content.find((c: any) => c.type === 'image');
    return { text: result.content.filter((c: any) => c.type === 'text').map((c: any) => c.text).join('\n'), error: result.isError, image: image ? Buffer.from(image.data, 'base64') : null };
  };
  const exited = new Promise<number | null>((ok) => child.once('exit', ok));
  return { work, temp, child, hello, ask, note, call, raw, lastId: () => id, log: () => log, exited,
    async close() { child.stdin.end(); await exited; for (const d of [work, temp]) await rm(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }).catch(() => {}); } };
}
