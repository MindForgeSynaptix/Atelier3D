// Živý Blender: okno otevřené před uživatelem, Golem v něm pracuje přes most na 127.0.0.1. Okno modul nikdy nezavírá.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { findBlender } from './blender.ts';
import { Problem } from './problem.ts';
import { MODULE, type Project } from './project.ts';

type Note = { port: number; token: string; pid: number; window: boolean };
export type Thing = { name: string; type: string; at: number[]; size: number[]; points: number };
export type Reply = { ok: boolean; type?: string; text?: string; line?: number; source?: string; hint?: string; blocked?: string; step?: number; output?: string; user?: string[]; changed?: string[]; objects?: Thing[]; mode?: string; selected?: string[]; file?: string; glb?: string };

const noteFile = (p: Project) => join(p.dir, '.atelier/most.json');
async function note(p: Project): Promise<Note | null> { const n = await readFile(noteFile(p), 'utf8').then(JSON.parse).catch(() => null); if (!n?.port) return null; try { process.kill(n.pid, 0); return n; } catch { await rm(noteFile(p), { force: true }); return null; } } // okno, které uživatel zavřel, po sobě nechá jen soubor

export async function ask(p: Project, path: 'run' | 'look' | 'stop', body: object, signal?: AbortSignal): Promise<Reply> {
  const n = await note(p); if (!n) throw new Problem('NOT_OPEN', 'Blender s tímhle projektem není otevřený.', 'Otevři ho: blender_live action="open".');
  const r: Reply | null = await fetch(`http://127.0.0.1:${n.port}/${path}`, { method: 'POST', headers: { 'x-atelier-token': n.token }, body: JSON.stringify(body), signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(100000)]) : AbortSignal.timeout(100000) }).then((x) => x.json() as any).catch(() => null);
  if (signal?.aborted) throw new Problem('CANCELLED', 'Volání bylo zrušené. Krok, který už v Blenderu běžel, se dokončil.');
  if (!r) throw new Problem('NOT_OPEN', 'Blender na most neodpovídá, okno je nejspíš zavřené.', 'Otevři ho znovu: blender_live action="open". Poslední stav je v .atelier/zive/posledni.blend.');
  if (r.type === 'BUSY') throw new Problem('BUSY', 'Blender teď nemá čas: uživatel něco přesouvá, má otevřený dialog nebo Blender počítá. Krok se neprovedl.', 'Popros uživatele, ať akci dokončí (Enter nebo Esc), a zavolej to znovu.');
  if (r.type === 'TIMEOUT') throw new Problem('TIMEOUT', 'Krok v Blenderu trvá přes minutu a ještě běží.', 'Počkej a zavolej action="look". Příště dělej menší kroky.');
  if (r.blocked) throw new Problem('BLOCKED_CODE', `${r.blocked}.`, 'Skript smí psát jen do složky projektu a nesmí na internet ani spouštět programy. Neobcházej to.');
  if (!r.ok) throw new Problem('BLENDER_ERROR', `řádek ${r.line} ${r.type}: ${r.text}${r.source ? `\n   řádek: ${r.source}` : ''}`, `${r.hint || 'Oprav ten řádek a pošli celý krok znovu.'} Co stihl krok udělat před chybou, ve scéně zůstalo; vrátí to Ctrl+Z.`);
  return r;
}

export async function open(p: Project, file: string | undefined, signal?: AbortSignal): Promise<{ again: boolean }> {
  if (await note(p)) return { again: true };
  const exe = findBlender(); if (!exe) throw new Problem('BLENDER_NOT_FOUND', 'Na počítači není Blender 4.2 nebo novější.', 'Řekni to uživateli, nic neinstaluj.');
  await mkdir(join(p.dir, '.atelier'), { recursive: true }); const hidden = process.env.ATELIER_BLENDER_HIDDEN === '1'; // jen pro testy
  const env: Record<string, string> = {}; for (const k of ['SYSTEMROOT', 'SystemRoot', 'WINDIR', 'PATH', 'PATHEXT', 'HOME', 'USERPROFILE', 'USERNAME', 'LANG', 'DISPLAY', 'WAYLAND_DISPLAY', 'XDG_RUNTIME_DIR', 'NUMBER_OF_PROCESSORS', 'PROGRAMDATA', 'PROGRAMFILES', 'APPDATA', 'LOCALAPPDATA', 'TEMP', 'TMP']) if (process.env[k]) env[k] = process.env[k]!;
  const args = [...(hidden ? ['-b', '--factory-startup'] : []), '--disable-autoexec', ...(process.env.ATELIER_BLENDER_ARGS?.split(' ') ?? []), ...(file?.toLowerCase().endsWith('.blend') ? [file] : []), '-P', join(MODULE, 'nastroje/most_blender.py'), '--', p.dir, ...(file ? [file] : [])];
  const child = spawn(exe, args, { cwd: p.dir, env, detached: true, stdio: 'ignore', windowsHide: hidden }); let gone = false; child.once('exit', () => { gone = true; }); child.once('error', () => { gone = true; }); child.unref(); // okno patří uživateli, přežije i konec modulu
  for (const t = Date.now(); Date.now() - t < 60000; ) { if (existsSync(noteFile(p))) return { again: false }; if (gone) break; if (signal?.aborted) { child.kill(); throw new Problem('CANCELLED', 'Otevírání Blenderu bylo zrušené.'); } await new Promise((r) => setTimeout(r, 150)); }
  if (!gone) child.kill(); throw new Problem('BLENDER_CRASHED', 'Blender se neotevřel, nebo se v něm nespustil most.', 'Zkus to jednou znovu. Když to nepomůže, řekni to uživateli a pracuj přes run_blender.');
}
export const close = async (p: Project) => { await ask(p, 'stop', {}); await rm(noteFile(p), { force: true }); };
