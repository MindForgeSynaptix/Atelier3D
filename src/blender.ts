// Najde Blender, pustí ho bez okna a přečte výsledek. Skript od modelu běží v něm, nikdy v tomhle procesu.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { constants, setPriority, tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Issue } from './preview.ts';
import { Problem } from './problem.ts';
import { MODULE } from './project.ts';

export type Printing = { size_mm: number[]; volume_cm3: number; bodies: number; wall_mm: number | null; issues: Issue[] };
export type Report = {
  ok: boolean; version: string; seconds: number; print?: string; files?: [string, number][]; glb?: string; preview?: boolean; count?: number; size?: number[]; bottom?: number; actions?: string[]; notes?: string[]; before?: number; target?: string;
  error?: { type: string; text: string; file: string; line: number; source: string; hint: string }; blocked?: string; printing?: Printing;
  audit?: { triangles: number; objects: { name: string; size_m: number[]; tris: number; uv: number; images: number; materials: number }[]; issues: Issue[] };
};
export type Order = { mode: 'run' | 'check' | 'lowpoly' | 'unwrap' | 'bake' | 'compress' | 'convert'; project: string; out: string; script?: string; path?: string; high?: string; target?: string; print?: boolean; triangles?: number; texture_size?: number; margin?: number };

const version = (name: string) => (/(\d+)\.(\d+)/.exec(name) ?? [0, 0, 0]).slice(1).map(Number) as [number, number];
/** Nejnovější nainstalovaný Blender, nebo ten z ATELIER_BLENDER. */
export function findBlender(): string | undefined {
  if (process.env.ATELIER_BLENDER !== undefined) return existsSync(process.env.ATELIER_BLENDER) ? process.env.ATELIER_BLENDER : undefined;
  const found: [string, [number, number]][] = [];
  for (const root of [process.env['PROGRAMFILES'], process.env['PROGRAMFILES(X86)']]) if (root) {
    const base = join(root, 'Blender Foundation'); let names: string[] = []; try { names = readdirSync(base); } catch { /* není nainstalovaný tady */ }
    for (const n of names) found.push([join(base, n, 'blender.exe'), version(n)]);
    found.push([join(root, 'Steam/steamapps/common/Blender/blender.exe'), [0, 1]]);
  }
  for (const p of ['/usr/bin/blender', '/usr/local/bin/blender', '/snap/bin/blender', '/Applications/Blender.app/Contents/MacOS/Blender']) found.push([p, [0, 0]]);
  return found.filter(([p]) => existsSync(p)).sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1])[0]?.[0];
}

let swept = false;
/** Složky po bězích, které někdo zabil i s modulem. Jen vlastní a starší než den. */
async function sweep(): Promise<void> {
  if (swept) return; swept = true;
  for (const n of await readdir(tmpdir()).catch(() => [])) { const p = join(tmpdir(), n); if (/^atelierbl-[A-Za-z0-9]{6}$/.test(n) && Date.now() - ((await stat(p).catch(() => null))?.mtimeMs ?? Date.now()) > 864e5) await rm(p, { recursive: true, force: true }).catch(() => {}); }
}

/** Pustí úlohu a předá výsledek dál, dokud ještě existuje dočasná složka s náhledem. */
export async function blender<T>(order: Order, seconds: number, signal: AbortSignal, use: (r: Report, temp: string) => Promise<T>): Promise<T> {
  const exe = findBlender();
  if (!exe) throw new Problem('BLENDER_NOT_FOUND', 'Na počítači není Blender 4.2 nebo novější.', 'Řekni to uživateli, nic neinstaluj. Model jde udělat i bez něj jako díl v three.js: get_card query="vlastni-dil".');
  signal.throwIfAborted(); void sweep();
  const temp = await mkdtemp(join(tmpdir(), 'atelierbl-'));
  try {
    await mkdir(order.out, { recursive: true }); await mkdir(join(temp, 'user')); await writeFile(join(temp, 'uloha.json'), JSON.stringify({ ...order, temp }));
    // jen nejnutnější proměnné: klíče a tokeny z prostředí skript nedostane
    const env: Record<string, string> = { BLENDER_USER_RESOURCES: join(temp, 'user'), TEMP: temp, TMP: temp, TMPDIR: temp };
    for (const k of ['SYSTEMROOT', 'SystemRoot', 'WINDIR', 'PATH', 'HOME', 'USERPROFILE', 'LANG', 'NUMBER_OF_PROCESSORS', 'PROGRAMDATA', 'APPDATA', 'LOCALAPPDATA']) if (process.env[k]) env[k] = process.env[k]!;
    const child = spawn(exe, ['-b', '--factory-startup', '--offline-mode', '--disable-autoexec', '--python-exit-code', '1', '-P', join(MODULE, 'nastroje/blender_beh.py'), '--', join(temp, 'uloha.json')], { cwd: temp, env, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    let log = '', late = false; const keep = (d: Buffer) => { log = (log + d.toString('utf8')).slice(-6000); };
    child.stdout.on('data', keep); child.stderr.on('data', keep); child.stdin.on('error', () => {});
    if (child.pid) try { setPriority(child.pid, constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* jen zdvořilost k ostatním programům */ }
    const stop = () => { child.kill(); }; signal.addEventListener('abort', stop); const timer = setTimeout(() => { late = true; stop(); }, seconds * 1000);
    const code = await new Promise<number | null>((ok) => { child.once('exit', ok); child.once('error', () => ok(-1)); });
    clearTimeout(timer); signal.removeEventListener('abort', stop);
    signal.throwIfAborted();
    if (late) throw new Problem('TIMEOUT', `Blender nedoběhl za ${seconds} s a byl ukončený.`, order.mode === 'run' ? 'Hledej nekonečnou smyčku, uber dílky, vzorky a rozlišení. Když je práce opravdu dlouhá, dej větší timeout_s.' : 'Zmenši texture_size nebo použij jednodušší model.');
    const r: Report | null = await readFile(join(temp, 'vysledek.json'), 'utf8').then(JSON.parse).catch(() => null);
    if (!r) { console.error(log); throw new Problem('BLENDER_CRASHED', `Blender spadl (kód ${code}) a nedal výsledek. Poslední řádky: ${log.trim().split(/\r?\n/).slice(-3).join(' | ').slice(-400)}`, 'Vrať poslední změnu, bývá to boolean nebo velmi hustá síť.'); }
    if (!r.ok && order.mode !== 'run' && !r.blocked) console.error(log);
    return await use(r, temp);
  } finally { await rm(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 }).catch(() => {}); }
}
