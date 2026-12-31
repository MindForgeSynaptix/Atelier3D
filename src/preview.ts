// Spustí stránku v Chromu nebo Edgi bez okna, změří ji a vyfotí. Bez knihoven, ovládá se přes rouru (CDP).
// Roura místo portu: nikdo jiný se k prohlížeči nepřipojí, a když modul spadne, prohlížeč se zavře sám.
import { spawn, type ChildProcess } from 'node:child_process';
import { readFile, readdir, mkdtemp, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Readable, Writable } from 'node:stream';
import { inflateSync } from 'node:zlib';
import { Problem } from './problem.ts';
import { MODULE } from './project.ts';

export type Issue = { level: 'error' | 'warning' | 'info'; code: string; text: string; hint: string };
export type Shot = { name: string; png: Buffer; mime?: string } & Partial<ReturnType<typeof imageStats>>;
export type Inspection = {
  play?: { won: boolean; played: boolean; notes: string[] } | null; heavy: number; unseen: { name: string; why: string }[]; engine: string; kind: string; fps: number; load_ms: number; gpu: string; stats: any; units: any[]; issues: Issue[]; notes: string[];
  shots: Shot[]; sheet: Buffer | null; what: string[] | null; moving: string[]; motion: string[] | null; external: string[]; title: string; loaded: string[]; controls: string[];
};
export type Options = {
  url: string; announces?: boolean; views?: number; focus?: string; point?: [number, number]; size?: [number, number]; wait?: number;
  /** Co smí stránka načíst mimo vlastní adresu. Bez uvedení cokoli. */
  allow?: (url: string) => boolean; sheet?: boolean; signal?: AbortSignal;
  /** Stránka má vystačit sama se sebou: soubor vedle ní se počítá jako chybějící. */
  single?: boolean;
  /** Hru ještě zahrát zkušebním hráčem (nastroje/hrac.js). Jen když v ní není chyba. */
  play?: boolean;
  /** Tři snímky stejného pohledu po vteřině místo pohledů z více stran. */
  motion?: boolean;
  /** Text tlačítka, na které se klikne, nebo kód klávesy, která se bude držet. Jen s motion. */
  press?: string;
  /** Předloha, která se složí vedle hlavního pohledu. */
  reference?: Shot;
  /** Co ještě udělat s hotovou stránkou, než se prohlížeč zavře. */
  after?: (b: Browser, r: Inspection) => Promise<void>;
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function findBrowser(): string | undefined {
  const roots = [process.env['PROGRAMFILES'], process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter((r): r is string => !!r);
  return [process.env.ATELIER_BROWSER, ...['Microsoft/Edge/Application/msedge.exe', 'Google/Chrome/Application/chrome.exe'].flatMap((t) => roots.map((r) => join(r, t))),
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && existsSync(p));
}

// ---------- prohlížeč ----------
const running = new Map<ChildProcess, string>(); // proces → jeho dočasný profil
/** Při konci modulu: nic po sobě nenechat. */
export async function killBrowsers(): Promise<void> {
  await Promise.all([...running].map(async ([c, profile]) => {
    const gone = new Promise((r) => { c.once('exit', r); setTimeout(r, 1500); });
    c.kill(); await gone;
    await rm(profile, { recursive: true, force: true, maxRetries: 9, retryDelay: 100 }).catch(() => {});
  }));
}
/** Když modul někdo zabije, uklidit po sobě nestihne. Dodělá to příští spuštění, jen u vlastních profilů starších než hodina. */
let swept = false;
async function sweep(): Promise<void> {
  if (swept) return; swept = true;
  for (const n of await readdir(tmpdir()).catch(() => [])) {
    const p = join(tmpdir(), n);
    if (/^atelier3d-[A-Za-z0-9]{6}$/.test(n) && Date.now() - (await stat(p).catch(() => null))?.mtimeMs! > 3600e3) await rm(p, { recursive: true, force: true }).catch(() => {});
  }
}

export class Browser {
  child: ChildProcess; profile: string; session?: string;
  #id = 0; #waiting = new Map<number, { ok: (v: any) => void; no: (e: Error) => void }>(); #handlers = new Map<string, (p: any) => void>(); #rest: Buffer[] = [];
  constructor(child: ChildProcess, profile: string) {
    this.child = child; this.profile = profile; running.set(child, profile);
    (child.stdio[4] as Readable).on('data', (d: Buffer) => {
      let from = 0;
      for (let at = d.indexOf(0); at >= 0; at = d.indexOf(0, from)) { this.#message(Buffer.concat([...this.#rest, d.subarray(from, at)]).toString('utf8')); this.#rest = []; from = at + 1; }
      if (from < d.length) this.#rest.push(d.subarray(from));
    });
    for (const s of [child.stdio[3], child.stdio[4]]) (s as Readable).on('error', () => {});
    child.on('error', () => this.#drop('BROWSER_START_FAILED')); child.on('exit', () => { running.delete(child); this.#drop('BROWSER_CLOSED'); });
  }
  static async open(size: [number, number]): Promise<Browser> {
    const exe = findBrowser();
    if (!exe) throw new Problem('BROWSER_NOT_FOUND', 'Nenašel jsem Edge ani Chrome.', 'Řekni to uživateli, nic neinstaluj.');
    const profile = await mkdtemp(join(tmpdir(), 'atelier3d-')); void sweep();
    return new Browser(spawn(exe, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`, `--window-size=${size.join(',')}`, '--no-first-run', '--no-default-browser-check',
      '--disable-extensions', '--disable-sync', '--disable-background-networking', '--disable-component-update', '--mute-audio', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', 'about:blank'],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], windowsHide: true }), profile);
  }
  #drop(why: string) { for (const w of this.#waiting.values()) w.no(new Error(why)); this.#waiting.clear(); }
  #message(text: string) {
    const d = JSON.parse(text), w = d.id && this.#waiting.get(d.id);
    if (w) { this.#waiting.delete(d.id); d.error ? w.no(new Error(d.error.message)) : w.ok(d.result); } else if (d.method) this.#handlers.get(d.method)?.(d.params);
  }
  /** Zabitý proces má exitCode null a jen signalCode, bez toho by se na něj čekalo pět sekund. */
  get ended(): boolean { return this.child.exitCode !== null || this.child.signalCode !== null; }
  on(method: string, fn: (p: any) => void) { this.#handlers.set(method, fn); }
  send(method: string, params: object = {}, timeout = 20000): Promise<any> {
    if (this.ended) return Promise.reject(new Error('BROWSER_CLOSED'));
    const id = ++this.#id;
    return new Promise((ok, no) => {
      const t = setTimeout(() => { this.#waiting.delete(id); no(new Error(`TIMEOUT ${method}`)); }, timeout);
      this.#waiting.set(id, { ok: (v) => { clearTimeout(t); ok(v); }, no: (e) => { clearTimeout(t); no(e); } });
      (this.child.stdio[3] as Writable).write(JSON.stringify({ id, method, params, ...(this.session && !method.startsWith('Target.') && !method.startsWith('Browser.') ? { sessionId: this.session } : {}) }) + '\0');
    });
  }
  async page(): Promise<void> {
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank' });
    this.session = (await this.send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  }
  async eval(expression: string, timeout = 20000): Promise<any> {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, timeout);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  }
  async close(): Promise<void> {
    await this.send('Browser.close', {}, 2000).catch(() => {});
    if (!this.ended) { await new Promise<void>((r) => { const t = setTimeout(r, 3000); this.child.once('exit', () => { clearTimeout(t); r(); }); }); if (!this.ended) this.child.kill(); }
    running.delete(this.child);
    await rm(this.profile, { recursive: true, force: true, maxRetries: 6, retryDelay: 100 }).catch(() => {});
  }
}

// ---------- rozbor snímku: PNG (8 bitů, RGB/RGBA) → jas, kontrast, podíl jediné barvy ----------
export function imageStats(png: Buffer) {
  let pos = 8, w = 0, h = 0, ch = 0; const idat: Buffer[] = [];
  while (pos < png.length) {
    const len = png.readUInt32BE(pos), type = png.toString('latin1', pos + 4, pos + 8), d = png.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(d);
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, cur = Buffer.alloc(stride), prev = Buffer.alloc(stride), bins = new Map<number, number>();
  let sum = 0, sq = 0, black = 0, white = 0, n = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], o = y * (stride + 1) + 1;
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? cur[x - ch]! : 0, b = prev[x]!, c = x >= ch ? prev[x - ch]! : 0;
      let p = 0;
      if (f === 1) p = a; else if (f === 2) p = b; else if (f === 3) p = (a + b) >> 1;
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[x] = (raw[o + x]! + p) & 255;
    }
    if (y % 2 === 0) for (let x = 0; x < stride; x += ch * 2) {
      const r = cur[x]!, g = cur[x + 1]!, b = cur[x + 2]!, l = 0.2126 * r + 0.7152 * g + 0.0722 * b, key = (r >> 4 << 8) | (g >> 4 << 4) | (b >> 4);
      sum += l; sq += l * l; n++; if (l < 8) black++; if (l > 250) white++;
      bins.set(key, (bins.get(key) ?? 0) + 1);
    }
    cur.copy(prev);
  }
  const mean = sum / n, pct = (v: number) => Math.round((1000 * v) / n) / 10;
  return { brightness: Math.round(mean), contrast: Math.round(Math.sqrt(Math.max(0, sq / n - mean * mean))), black_pct: pct(black), white_pct: pct(white), top_color_pct: pct(Math.max(...bins.values())), colors: bins.size };
}
function imageIssue(s: ReturnType<typeof imageStats>): [Issue['level'], string, string, string] | null {
  if (s.colors <= 2 || s.top_color_pct > 98) return ['error', 'EMPTY_IMAGE', `Snímek hlavni je prázdný (jedna barva ${s.top_color_pct} %).`, 'Zkontroluj kameru (míří na scénu? není uvnitř objektu?), světla a jestli se scéna opravdu vykresluje.'];
  if (s.black_pct > 70) return ['warning', 'TOO_DARK', `Snímek hlavni: ${s.black_pct} % obrazu je černé.`, 'Přidej světlo oblohy (HemisphereLight nebo mapu prostředí) a zvyš expozici.'];
  if (s.white_pct > 35) return ['warning', 'OVEREXPOSED', `Snímek hlavni: ${s.white_pct} % obrazu je přepálené.`, 'Sniž intenzitu světel nebo toneMappingExposure.'];
  if (s.brightness > 205) return ['warning', 'TOO_BRIGHT', `Snímek hlavni je příliš světlý (průměrný jas ${s.brightness} z 255), barvy blednou.`, 'Sniž toneMappingExposure nebo světlo prostředí, případně zvol tmavší pozadí.'];
  if (s.contrast < 12) return ['warning', 'FLAT_IMAGE', `Snímek hlavni je plochý (kontrast ${s.contrast}).`, 'Přidej hlavní směrové světlo se stíny, ztlum rovnoměrné světlo.'];
  return null;
}

// ---------- kontrola jedné stránky ----------
export const LABELS: Record<string, string> = { hlavni: 'hlavní', zleva: 'zleva', zprava: 'zprava', shora: 'shora', zezadu: 'zezadu', detail: 'detail' };
let busy = 0; const line: (() => void)[] = [];

export async function inspect(o: Options): Promise<Inspection> {
  if (busy >= 3) await new Promise<void>((r) => line.push(r)); // nejvýš tři prohlížeče naráz
  busy++;
  let b: Browser | null = null;
  const stop = () => b?.child.kill();
  try {
    o.signal?.throwIfAborted();
    b = await Browser.open(o.size ?? [1280, 720]);
    o.signal?.addEventListener('abort', stop);
    return await look(b, o);
  } catch (e) {
    if (o.signal?.aborted) throw new Problem('CANCELLED', 'Kontrola byla zrušená.');
    if (/^BROWSER_(CLOSED|START)/.test((e as Error).message)) throw new Problem('BROWSER_START_FAILED', 'Prohlížeč se nespustil, nebo během kontroly skončil.', 'Zkus to ještě jednou. Když to nepomůže, řekni to uživateli.');
    throw e;
  } finally { o.signal?.removeEventListener('abort', stop); await b?.close(); busy--; line.shift()?.(); }
}

/** Knihovny a hotové soubory šablony. Když chyba vznikne v nich, příčina bývá v řádku, který je volal. */
const READY = /^(vendor|systems|things)\/|^src\/(runtime|surfaces)\.js/;
type Frame = { file: string; line: number };
export function guilty(frames: Frame[]): string {
  const f = frames.find((x) => x.file && !/^\w+:/.test(x.file) && !READY.test(x.file)) ?? frames[0];
  return f ? `${f.file}:${f.line}` : '';
}

async function look(b: Browser, o: Options): Promise<Inspection> {
  const [width, height] = o.size ?? [1280, 720], base = new URL(o.url), home = o.single ? base.href : base.origin + base.pathname.replace(/[^/]*$/, ''), waitMs = (o.wait ?? 25) * 1000;
  const seen = new Set<string>(), external = new Set<string>(), local = (t: string) => t.replaceAll(home, '').replaceAll(base.origin, '');
  const r: Inspection = { unseen: [], engine: 'neznámý', kind: '', fps: 0, load_ms: 0, gpu: '?', stats: null, units: [], issues: [], notes: [], shots: [], sheet: null, what: null, moving: [], motion: null, heavy: 0, external: [], title: '', loaded: [], controls: [] };
  // Z vypsané výjimky stačí první řádek a místo ve vlastním kódu, zbytek zásobníku model mate.
  const shorten = (t: string) => { const [head, ...rest] = t.split(/\n\s+at /), frames = rest.map((x) => /([^\s(]*):(\d+):\d+\)?\s*$/.exec(x)).filter((m) => m !== null).map((m) => ({ file: m[1]!.replace(/^\/|[?#].*$/g, '') || 'index.html', line: Number(m[2]) })), at = guilty(frames); return head!.slice(0, 400) + (at ? ` (${at})` : ''); };
  let playing = '';
  const add = (level: Issue['level'], code: string, text: string, hint = '') => { text = playing + text; const k = code + text; if (!seen.has(k)) { seen.add(k); r.issues.push({ level, code, text, hint }); } };

  await b.page();
  b.on('Runtime.exceptionThrown', ({ exceptionDetails: e }) => {
    const file = (u: string) => (u ? local(u).replace(/^\/|[?#].*$/g, '') || 'index.html' : ''), calls = (e.stackTrace?.callFrames ?? []).map((f: any) => ({ file: file(f.url), line: f.lineNumber + 1 }));
    const at = guilty(calls.length ? calls : e.url ? [{ file: file(e.url), line: e.lineNumber + 1 }] : []);
    add('error', 'JS_ERROR', local((e.exception?.description ?? e.text).split('\n').slice(0, 2).filter((l: string) => !/^\s*at /.test(l)).join(' ')) + (at ? ` (${at})` : ''), 'Oprav nejdřív tuhle chybu, ostatní můžou být její následek.');
  });
  b.on('Runtime.consoleAPICalled', ({ type, args }) => {
    const text = local(args.map((a: any) => a.value ?? a.description ?? '').join(' ')).slice(0, 1500), own = /^([A-Z][A-Z_]{3,}): ([\s\S]*?)(?:\nHint: ([\s\S]*))?$/.exec(text);
    if (/Shader Error/.test(text)) return add('error', 'SHADER_ERROR', text.replace(/\s+/g, ' ').slice(0, 400), 'Objekt s tímhle materiálem se vůbec nekreslí. #include musí být na začátku řádku, desetinná čísla psát s tečkou (1.0).');
    if (type === 'warning' && /Program Info Log: \(|GPU stall|GL Driver Message/.test(text)) return; // poznámky ovladače, ne chyby scény
    if (type === 'warning' && /^THREE\.Clock: |PCFSoftShadowMap/.test(text)) return; // hlásí to knihovny pro React; ve vlastním kódu je najde rozbor zastaralého API
    if (type === 'warning' && /^(PARAM_CLAMPED|SCATTER_FULL|UNDER_WATER)/.test(text)) return void r.notes.push(text);
    if (type === 'error') own ? add('error', own[1]!, own[2]!.slice(0, 400), own[3] ?? '') : add('error', 'CONSOLE_ERROR', shorten(text));
    if (type === 'warning') add('warning', 'CONSOLE_WARNING', text.slice(0, 300));
  });
  b.on('Network.responseReceived', ({ response: x }) => { if (x.status >= 400) add('error', 'NOT_LOADED', `${x.status}: ${local(x.url)}`, 'Soubor chybí nebo má jinou cestu. Pozor na velká a malá písmena.'); });
  b.on('Fetch.requestPaused', ({ requestId, request }) => {
    const mine = request.url.startsWith(home) || request.url === `${base.origin}/favicon.ico` || /^(data|blob|about):/.test(request.url), ok = mine || !o.allow || o.allow(request.url);
    if (!mine) external.add(new URL(request.url).host); else if (request.url.startsWith(home)) r.loaded.push(decodeURIComponent(new URL(request.url).pathname.slice(new URL(home).pathname.length)) || 'index.html');
    if (!ok && request.url.startsWith('file:')) add('error', 'NOT_LOADED', `Ve vývozu chybí soubor ${decodeURIComponent(request.url.split('/').slice(-2).join('/'))}.`, 'Je v projektu a sedí cesta i velikost písmen?');
    else if (!ok) add('error', 'BLOCKED_NETWORK', `Stránka chtěla z internetu ${request.url.slice(0, 160)}.`, 'Kontrola internet nepouští. Vystač s tím, co je v projektu, nebo o soubor požádej uživatele.');
    b.send(ok ? 'Fetch.continueRequest' : 'Fetch.failRequest', ok ? { requestId } : { requestId, errorReason: 'BlockedByClient' }).catch(() => {});
  });
  b.on('Page.javascriptDialogOpening', () => { b.send('Page.handleJavaScriptDialog', { accept: false }).catch(() => {}); });
  for (const d of ['Page', 'Runtime', 'Network']) await b.send(d + '.enable');
  await b.send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  await b.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  if (o.play) await b.send('Page.addScriptToEvaluateOnNewDocument', { source: await readFile(join(MODULE, 'nastroje/hodiny.js'), 'utf8') });
  await b.send('Page.navigate', { url: o.url });

  // připravenost: háček, nebo aspoň plátno
  const t0 = Date.now(), failed = () => r.issues.some((i) => i.level === 'error' && !['NOT_LOADED', 'BLOCKED_NETWORK', 'CONSOLE_ERROR'].includes(i.code));
  let state: any = {}, hung = false;
  while (Date.now() - t0 < waitMs) {
    const got = await b.eval(`({ hook: !!window.__atelier?.ready, canvas: !!document.querySelector('canvas'), title: document.title })`, 8000).catch((e) => { if (/^BROWSER/.test(e.message)) throw e; if (/^TIMEOUT/.test(e.message)) hung = true; return null; });
    if (hung) break;
    if (got) state = got;
    if (state.hook || (state.canvas && !o.announces && Date.now() - t0 > 6000) || (failed() && Date.now() - t0 > 2500) || (r.issues.some((i) => i.code === 'CONSOLE_ERROR') && Date.now() - t0 > 5000)) break;
    await sleep(120);
  }
  r.load_ms = Date.now() - t0; r.title = state.title ?? '';
  if (hung) { await b.send('Runtime.terminateExecution', {}, 1500).catch(() => {}); add('error', 'PAGE_HUNG', 'Stránka zamrzla, kód se nikdy nevrátí.', 'Hledej nekonečnou smyčku (while, for bez konce) v tom, co jsi změnil naposled.'); return finish(); }
  if (!state.canvas) add('error', 'NO_CANVAS', 'Na stránce není žádné <canvas>.', 'Skript se nespustil, nebo renderer.domElement není v dokumentu.');
  else if (!state.hook && !r.issues.some((i) => i.level === 'error')) add('warning', 'NO_HOOK', 'Stránka se neohlásila přes window.__atelier.', 'Přidej na konec spuštění window.__atelier = { ready: true, engine, THREE, scene, camera, renderer }.');
  await sleep(800);

  r.fps = await b.eval(`new Promise(ok => { let n = 0, t0 = performance.now(); const f = (t) => { n++; t - t0 > 1000 ? ok(Math.round(n * 1000 / (t - t0))) : requestAnimationFrame(f); }; requestAnimationFrame(f); })`).catch(() => 0);
  r.gpu = await b.eval(`(() => { const g = document.createElement('canvas').getContext('webgl2'); const e = g?.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'bez WebGL 2'; })()`).catch(() => '?');
  if (r.fps && r.fps < 20) add('warning', 'SLOW', `Jen ${r.fps} snímků za sekundu.`, 'Spoj opakované objekty do InstancedMesh, zmenši stínovou mapu, uber průhledné vrstvy.');

  // měření scény a pohledy
  let audit: any = null;
  if (state.hook) {
    r.kind = await b.eval('window.__atelier.kind ?? ""').catch(() => '');
    for (const f of ['audit.js', 'zrcadlo.js']) await b.eval(await readFile(join(MODULE, 'nastroje', f), 'utf8'));
    // Babylon.js a PlayCanvas se měří na zrcadle scény ve three.js; ve vyvezeném souboru není odkud three.js vzít
    if (!o.single) await b.eval(`/^(babylon|playcanvas)/i.test(window.__atelier.engine) && import(${JSON.stringify(home + 'vendor/three/build/three.module.js')}).then((m) => { window.__atelierThree = m; return true; })`).catch(() => null);
    audit = await b.eval(`(() => { const h = window.atelierHook(), a = window.atelierAudit(h); if (h.name) { const t = window.atelierHints[/^babylon/i.test(h.name) ? 'babylon' : 'playcanvas']; for (const i of a.issues) { if (t[i.code]) i.hint = t[i.code]; i.hint = i.hint.replace(/(\\w+\\.)?userData\\.float = true/g, t.FLOATING_NOTE); } a.mirror = h.name; } return a; })()`).catch((e) => { add('warning', 'AUDIT_FAILED', String(e.message).slice(0, 300)); return null; });
    if (audit) { r.engine = audit.mirror ?? audit.engine; r.stats = audit.stats; r.units = audit.units; r.unseen = audit.unseen ?? []; for (const i of audit.issues) add(i.level, i.code, i.text, i.hint); }
  }
  // Počet vykreslení je příčina, plynulost výsledek. Běží-li to plynule, je to poznámka, ne chyba: model kvůli ní mazal stromy a přepisoval hotové díly.
  if (r.fps >= 45 && (r.stats?.draw_calls ?? 0) <= 1200) for (const i of r.issues) if (i.code === 'DRAW_CALLS' || i.code === 'NOT_INSTANCED') { i.level = 'info'; r.heavy = r.stats.draw_calls; }
  r.controls = await b.eval(`[...document.querySelectorAll('button, [role=button], input, select')].filter((e) => !e.disabled && e.getClientRects().length).map((e) => (${LABEL})(e).slice(0, 30)).slice(0, 12)`).catch(() => []) ?? [];
  const pose = (): Promise<Pose> => (audit?.engine === 'three' ? b.eval('window.atelierPose(window.atelierHook())').catch(() => ({})) : Promise.resolve({})), before = await pose(), t1 = Date.now();
  // hra si kameru řídí sama, pohledy zvenku by hned přepsala
  const orbit = audit?.canOrbit && r.kind !== 'game', names = o.focus && orbit ? [o.focus] : ['hlavni', 'zleva', 'zprava', 'shora', 'zezadu', 'detail'].slice(0, orbit && !o.motion && !o.reference ? Math.min(6, Math.max(1, o.views ?? 4)) : 1);
  if (o.focus && orbit && !(await b.eval(`!!window.atelierHook().scene.getObjectByName(${JSON.stringify(o.focus)})`).catch(() => false))) {
    const have = r.units.map((u) => u.name).slice(0, 12).join(', ');
    throw new Problem('UNKNOWN_ID', `Ve scéně není nic se jménem „${o.focus}“.`, have ? `Jsou tu: ${have}.` : '');
  }
  for (const name of names) {
    if (name !== 'hlavni') { await b.eval(`window.atelierView(window.atelierHook(), ${JSON.stringify(name)})`).catch(() => {}); await sleep(350); }
    const { data } = await b.send('Page.captureScreenshot', { format: 'png' }), png = Buffer.from(data, 'base64');
    if (name !== 'hlavni') { r.shots.push({ name, png }); continue; }
    const s = imageStats(png), i = imageIssue(s); r.shots.push({ name, png, ...s }); if (i) add(...i);
  }
  if (Date.now() - t1 < 500) await sleep(500);
  r.moving = moved(before, await pose()).map((m) => m.name);
  if (o.motion && state.hook) await film(b, o, r, pose);
  if (o.point && state.hook) r.what = await b.eval(`window.atelierWhat(window.atelierHook(), ${Number(o.point[0])}, ${Number(o.point[1])})`).catch(() => null);
  if (o.play && r.kind === 'game' && audit?.engine === 'three' && !r.issues.some((i) => i.level === 'error')) {
    playing = 'Při zkušebním hraní: '; await b.eval(await readFile(join(MODULE, 'nastroje/hrac.js'), 'utf8'));
    const got = await b.eval('window.atelierPlay(window.__atelier)', 20000).catch(async (e) => { if (/^BROWSER/.test(e.message)) throw e; if (!/^TIMEOUT/.test(e.message)) return null; await b.send('Runtime.terminateExecution', {}, 1500).catch(() => {}); add('error', 'PAGE_HUNG', 'hra zamrzla, kód se nikdy nevrátí.', 'Hledej nekonečnou smyčku (while, for bez konce) v tom, co se děje během hry.'); return null; });
    playing = ''; if (got) { r.play = { won: got.won, played: got.played, notes: got.notes }; for (const i of got.issues) add(i.level, i.code, i.text, i.hint); }
  }
  if (o.after) await o.after(b, r);
  if (o.sheet) r.sheet = await contactSheet(b, o.reference ? [o.reference, r.shots[0]!] : r.shots).catch(() => null);
  return finish();

  function finish(): Inspection {
    const rank = { error: 0, warning: 1, info: 2 };
    r.external = [...external]; r.issues.sort((x, y) => rank[x.level] - rank[y.level]); r.notes = [...new Set(r.notes)];
    return r;
  }
}

// ---------- pohyb ----------
/** Jméno ovládacího prvku. Výpis i stisk ho berou stejně, jinak by šlo číst jméno, které stisknout nejde (barevná kolečka mají jen aria-label). */
const LABEL = `(e) => (e.textContent.trim() || e.getAttribute('aria-label') || e.title || e.labels?.[0]?.textContent.trim() || (/^(button|submit)$/.test(e.type) && e.value) || e.id || e.type || '')`;
type Pose = Record<string, number[]>;
export type Move = { name: string; far: number; turn: number; shown: number };
/** Co se mezi dvěma záznamy pohnulo, otočilo, zmizelo nebo objevilo. */
export function moved(a: Pose, b: Pose): Move[] {
  const out: Move[] = [];
  for (const [name, v] of Object.entries(b)) { const u = a[name]; if (!u) continue;
    const far = Math.hypot(v[0]! - u[0]!, v[1]! - u[1]!, v[2]! - u[2]!), dot = Math.min(1, Math.abs(u[3]! * v[3]! + u[4]! * v[4]! + u[5]! * v[5]! + u[6]! * v[6]!)), turn = (2 * Math.acos(dot) * 180) / Math.PI;
    if (far > 0.004 || turn > 1.2 || u[7] !== v[7]) out.push({ name, far, turn, shown: v[7]! - u[7]! }); }
  return out;
}
const KEYS: Record<string, [string, number]> = { Space: [' ', 32], Enter: ['Enter', 13], Escape: ['Escape', 27], ArrowLeft: ['ArrowLeft', 37], ArrowUp: ['ArrowUp', 38], ArrowRight: ['ArrowRight', 39], ArrowDown: ['ArrowDown', 40], ShiftLeft: ['Shift', 16] };
async function film(b: Browser, o: Options, r: Inspection, pose: () => Promise<Pose>): Promise<void> {
  const key = o.press && (KEYS[o.press] ?? (/^(Key[A-Z]|Digit\d)$/.test(o.press) ? [o.press.at(-1)!.toLowerCase(), o.press.charCodeAt(o.press.length - 1)] as [string, number] : null)), hold = (type: string) => b.send('Input.dispatchKeyEvent', { type, code: o.press, key: key![0], windowsVirtualKeyCode: key![1], ...(type === 'keyDown' && key![0].length === 1 ? { text: key![0] } : {}) });
  if (o.press && !key) { const hit = await b.eval(`(() => { const want = ${JSON.stringify(o.press.trim().toLowerCase())}, l = [...document.querySelectorAll('button, [role=button], input:is([type=button], [type=submit], [type=checkbox], [type=radio])')].filter((e) => !e.disabled && e.getClientRects().length), t = (e) => (${LABEL})(e).toLowerCase(), e = l.find((x) => t(x) === want) ?? l.find((x) => t(x).includes(want)); e?.click(); return !!e; })()`).catch(() => false);
    if (!hit) throw new Problem('UNKNOWN_BUTTON', `Tlačítko ani klávesa „${o.press}“ na stránce není.`, `${r.controls.length ? `Tlačítka: ${r.controls.join(', ')}. ` : 'Stránka žádné tlačítko nemá. '}Klávesy piš jako ArrowRight, Space, KeyW.`); }
  if (key) await hold('keyDown');
  r.shots = []; const poses: Pose[] = [], t0 = Date.now();
  for (const t of [0, 1, 2]) { await sleep(Math.max(0, t * 1000 - (Date.now() - t0))); poses.push(await pose()); const { data } = await b.send('Page.captureScreenshot', { format: 'png' }); r.shots.push({ name: `${t} s`, png: Buffer.from(data, 'base64') }); }
  if (key) await hold('keyUp').catch(() => {});
  const one = moved(poses[0]!, poses[1]!), two = moved(poses[1]!, poses[2]!), sum = new Map<string, Move>(); // po vteřinách, ať se celá otočka neztratí
  for (const m of [...one, ...two]) { const s = sum.get(m.name) ?? { name: m.name, far: 0, turn: 0, shown: 0 }; s.far += m.far; s.turn += m.turn; s.shown += m.shown; sum.set(m.name, s); }
  const herds = new Map<string, Move[]>(); for (const m of sum.values()) { const k = m.name.replace(/[\d_#.-]+$/, ''); herds.set(k, [...(herds.get(k) ?? []), m]); }
  r.motion = [...herds].sort((x, y) => Math.max(...y[1].map((m) => m.far + m.turn / 90)) - Math.max(...x[1].map((m) => m.far + m.turn / 90))).map(([k, l]) => { const far = Math.max(...l.map((m) => m.far)), turn = Math.max(...l.map((m) => m.turn)), shown = l[0]!.shown;
    return `${l.length > 1 ? `${l.length}× „${k}“` : `„${l[0]!.name}“`} ${[far > 0.004 ? `${far.toFixed(2)} m` : '', turn > 1.2 ? `otočení ${Math.round(turn)}°` : '', shown < 0 ? 'zmizelo' : shown > 0 ? 'objevilo se' : ''].filter(Boolean).join(', ')}`; });
}

/** Složí pohledy do jednoho obrázku. Jeden obrázek stojí model méně kontextu než čtyři. */
async function contactSheet(b: Browser, shots: Shot[]): Promise<Buffer> {
  await b.page(); // čistá stránka, scéna do toho nemluví
  const cols = shots.length > 1 ? 2 : 1, rows = Math.ceil(shots.length / cols), W = 1280 / cols, H = (W * 9) / 16;
  const list = JSON.stringify(shots.map((s) => [LABELS[s.name] ?? s.name, `data:${s.mime ?? 'image/png'};base64,${s.png.toString('base64')}`]));
  const url: string = await b.eval(`(async () => { const list = ${list}, c = document.createElement('canvas'); c.width = 1280; c.height = ${rows * H}; const g = c.getContext('2d'); g.font = '600 20px system-ui';
    for (const [n, [name, data]] of list.entries()) { const i = new Image(); i.src = data; await i.decode(); const x = n % ${cols} * ${W}, y = Math.floor(n / ${cols}) * ${H}; const k = Math.min(${W} / i.width, ${H} / i.height); g.drawImage(i, x + (${W} - i.width * k) / 2, y + (${H} - i.height * k) / 2, i.width * k, i.height * k);
      if (list.length > 1) { const w = g.measureText(name).width; g.fillStyle = '#000b'; g.fillRect(x + 8, y + 8, w + 16, 30); g.fillStyle = '#fff'; g.fillText(name, x + 16, y + 30); g.fillStyle = '#fff6'; g.fillRect(x, y, ${W}, 1); g.fillRect(x, y, 1, ${H}); } }
    return c.toDataURL('image/jpeg', 0.86); })()`);
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
}
