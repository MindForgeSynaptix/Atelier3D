// Dlouhé úlohy na pozadí. Blender běží vždy jen jeden, další čekají ve frontě. Co se nestihne hned, dočte se přes job_status.
import { Problem } from './problem.ts';
import type { Result } from './tools.ts';

export type Job = { id: string; label: string; state: 'queued' | 'running' | 'done' | 'failed' | 'cancelled'; from: number; result?: Result; error?: unknown; stop: AbortController; end: Promise<void> };
const jobs: Job[] = [];
let line: Promise<void> = Promise.resolve(), count = 0;

export function startJob(label: string, work: (signal: AbortSignal) => Promise<Result>): Job {
  const job = { id: `uloha-${++count}`, label, state: 'queued', from: Date.now(), stop: new AbortController() } as Job;
  job.end = line = line.then(async () => {
    if (job.stop.signal.aborted) return void (job.state = 'cancelled');
    job.state = 'running'; job.from = Date.now();
    try { job.result = await work(job.stop.signal); job.state = 'done'; } catch (e) { job.error = e; job.state = job.stop.signal.aborted ? 'cancelled' : 'failed'; }
  });
  jobs.push(job); while (jobs.length > 20 && !['queued', 'running'].includes(jobs[0]!.state)) jobs.shift();
  return job;
}

const over = (j: Job) => !['queued', 'running'].includes(j.state);
/** Počká nejvýš daný čas. Hotová úloha vrátí výsledek nebo chybu, jinak jen stav a jak pokračovat. */
export async function awaitJob(job: Job, seconds: number): Promise<Result> {
  let timer: NodeJS.Timeout | undefined;
  await Promise.race([job.end, new Promise((r) => { timer = setTimeout(r, seconds * 1000); })]); clearTimeout(timer);
  if (job.state === 'cancelled') throw new Problem('CANCELLED', `Úloha ${job.id} (${job.label}) byla zrušená, Blender už neběží.`, 'Hotové soubory z předchozích běhů zůstaly.');
  if (job.state === 'failed') throw job.error;
  if (over(job)) return job.result!;
  const ahead = jobs.filter((j) => !over(j) && jobs.indexOf(j) < jobs.indexOf(job)).length;
  return { text: `JOB ${job.id} | ${job.state === 'queued' ? `čeká, před ním: ${ahead}` : `běží ${Math.round((Date.now() - job.from) / 1000)} s`} | ${job.label}\nNEXT: job_status job_id="${job.id}". Mezitím nic dalšího v Blenderu nespouštěj.` };
}

export function findJob(id?: string): Job {
  const job = id ? jobs.find((j) => j.id === id || j.id === `uloha-${id}`) : jobs.at(-1);
  if (!job) throw new Problem('UNKNOWN_JOB', id ? `Úlohu „${id}“ neznám.` : 'Žádná úloha ještě neběžela.', jobs.length ? `Poslední jsou: ${jobs.slice(-5).map((j) => `${j.id} (${j.label})`).join(', ')}.` : 'Úlohu založí run_blender nebo process_model, když trvá dlouho.');
  return job;
}
export async function cancelJobs(): Promise<void> { const live = jobs.filter((j) => !over(j)); for (const j of live) j.stop.abort(); await Promise.race([Promise.all(live.map((j) => j.end)), new Promise((r) => setTimeout(r, 2500))]); }
