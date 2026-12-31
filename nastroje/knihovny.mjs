// Stáhne knihovny ostatních enginů do vendor/. Bez --ano jen vypíše, co by se stáhlo.
// node nastroje/knihovny.mjs [enginy|react|esbuild|panda|blender …] [--ano] [--kam <složka>]   (--seznam a --vendor jsou pro zkoušky)
// Každý soubor má v knihovny.json velikost a otisk. Když nesedí, nic se neuloží. Instalační skripty balíčků se nikdy nespouští.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream, existsSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HOSTS = ['cdn.jsdelivr.net', 'registry.npmjs.org', 'files.pythonhosted.org', 'download.blender.org'];
const mb = (n) => (n < 1e5 ? `${Math.ceil(n / 1e3)} kB` : `${(n / 1e6).toFixed(1)} MB`);
const run = (cmd, argv, cwd) => new Promise((ok, no) => execFile(cmd, argv, { cwd, windowsHide: true, timeout: 600000, maxBuffer: 1 << 24 }, (e, o, err) => (e ? no(new Error(`${cmd}: ${String(err || e.message).slice(0, 800)}`)) : ok(o))));
const TAR = process.platform === 'win32' ? join(process.env.SystemRoot ?? 'C:/Windows', 'System32/tar.exe') : 'tar';

/** Stáhne soubor vedle a pojmenuje ho, až když sedí velikost i otisk. */
export async function fetchChecked(f, to, local = false) {
  const u = new URL(f.url); if (!local && (u.protocol !== 'https:' || !HOSTS.includes(u.host))) throw new Error(`Nepovolená adresa: ${u.host}`);
  const [kind, want] = f.sha256 ? ['sha256', f.sha256] : ['sha512', Buffer.from(f.integrity.replace('sha512-', ''), 'base64').toString('hex')];
  await mkdir(dirname(to), { recursive: true }); const r = await fetch(f.url, { redirect: 'error', headers: { 'user-agent': 'Atelier3D/0.1' }, signal: AbortSignal.timeout(1800000) }); if (!r.ok) throw new Error(`${f.name}: server odpověděl ${r.status}`);
  const h = createHash(kind), part = `${to}.part`, out = createWriteStream(part); let n = 0;
  try {
    for await (const d of r.body) { n += d.length; if (n > f.size) break; h.update(d); if (!out.write(d)) await new Promise((ok) => out.once('drain', ok)); }
    await new Promise((ok, no) => out.end((e) => (e ? no(e) : ok())));
    if (n !== f.size) throw new Error(`${f.name}: velikost ${n > f.size ? 'přesahuje' : `${n} místo`} ${f.size} B`);
    if (h.digest('hex') !== want) throw new Error(`${f.name}: otisk nesedí, soubor je jiný, než jaký byl zkontrolovaný`);
    await rename(part, to);
  } catch (e) { out.destroy(); await rm(part, { force: true, maxRetries: 5 }); throw e; }
}

/** Rozbalí balíček z npm. Skripty z package.json se nespouští. */
async function unpack(tgz, to) { await mkdir(to, { recursive: true }); await run(TAR, ['-xzf', tgz, '-C', to, '--strip-components', '1']); }

const STUBS = ['hls.js', '@mediapipe/tasks-vision', 'detect-gpu', 'draco3d', 'cross-env']; // video, sledování obličeje a detekce karty: velké a pro scény zbytečné
/** Z balíčků složí vendor/react: jeden soubor na knihovnu, React je v nich společný a three.js zůstává venku. */
export async function buildReact(work, out, esbuild) {
  const mods = join(work, 'node_modules'), cjs = async (file) => [...new Set([...(await readFile(join(mods, file), 'utf8')).matchAll(/^\s*exports\.(\w+)\s*=/gm)].map((m) => m[1]))];
  const common = async (name, file) => `import X from '${name}';\nexport default X;\nexport const { ${(await cjs(file)).join(', ')} } = X;\n`;
  const entry = { react: await common('react', 'react/cjs/react.production.js'), 'jsx-runtime': await common('react/jsx-runtime', 'react/cjs/react-jsx-runtime.production.js'), 'react-dom': await common('react-dom', 'react-dom/cjs/react-dom.production.js'), 'react-dom-client': await common('react-dom/client', 'react-dom/cjs/react-dom-client.production.js'),
    fiber: "export * from '@react-three/fiber';\n", drei: "export * from '@react-three/drei';\n", zustand: "export * from 'zustand';\n" };
  await mkdir(join(work, 'in'), { recursive: true }); await writeFile(join(work, 'in/prazdny.cjs'), 'module.exports = {};\n');
  for (const [n, code] of Object.entries(entry)) await writeFile(join(work, `in/${n}.js`), code);
  await run(esbuild, [...Object.keys(entry).map((n) => `in/${n}.js`), '--bundle', '--splitting', '--format=esm', '--target=es2022', '--minify-syntax', '--minify-whitespace', '--legal-comments=eof', '--define:process.env.NODE_ENV="production"', '--external:three', '--external:three/*', ...STUBS.map((s) => `--alias:${s}=./in/prazdny.cjs`), '--chunk-names=spolecne-[hash]', `--outdir=${out}`], work);
  const packs = []; for (const n of await readdir(mods)) if (n.startsWith('@')) for (const s of await readdir(join(mods, n))) packs.push(`${n}/${s}`); else packs.push(n);
  let text = 'Soubory v téhle složce složil nastroje/knihovny.mjs z těchto balíčků z registru npm:\n';
  for (const p of packs.sort()) { const j = JSON.parse(await readFile(join(mods, p, 'package.json'), 'utf8')), l = (await readdir(join(mods, p))).find((f) => /^licen[sc]e/i.test(f)); text += `\n===== ${j.name} ${j.version} (${typeof j.license === 'string' ? j.license : 'viz text'}) =====\n${l ? await readFile(join(mods, p, l), 'utf8') : 'Balíček text licence neobsahuje.\n'}`; }
  await writeFile(join(out, 'LICENSE.txt'), text);
}

async function fingerprint(vendor, pack, info) {
  const file = join(vendor, 'otisky.json'), all = JSON.parse(await readFile(file, 'utf8').catch(() => '{}')), files = {};
  for (const e of (await readdir(join(vendor, pack), { recursive: true, withFileTypes: true })).filter((e) => e.isFile())) { const p = join(e.parentPath, e.name), rel = p.slice(join(vendor, pack).length + 1).replaceAll('\\', '/'); files[rel] = createHash('sha256').update(await readFile(p)).digest('hex'); }
  all[pack] = { ...info, files: Object.fromEntries(Object.entries(files).sort()) }; await writeFile(file, JSON.stringify(all, null, 1) + '\n');
}

export async function install(group, g, { vendor, to, local = false, log = console.log }) {
  const temp = await mkdtemp(join(tmpdir(), 'atelier-knihovny-'));
  try {
    const queue = g.files.map((f, i) => [f, join(temp, 'dl', String(i), f.url.split('/').pop())]), jobs = [...queue]; let bytes = 0;
    await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) { const [f, p] = jobs.shift(); await fetchChecked(f, p, local); bytes += f.size; } }));
    log(`${group}: staženo ${queue.length} souborů, ${mb(bytes)}, otisky sedí`);
    const info = (f) => ({ version: f.version, license: f.license, source: new URL(f.url).host });
    if (group === 'enginy') { for (const [f, p] of queue) { await mkdir(dirname(join(vendor, f.path)), { recursive: true }); await copyFile(p, join(vendor, f.path)); } for (const f of new Map(g.files.map((f) => [f.name, f])).values()) await fingerprint(vendor, f.name, info(f)); }
    else if (group === 'esbuild') { const [f, p] = queue[0]; await unpack(p, join(temp, 'x')); await mkdir(join(vendor, 'esbuild'), { recursive: true }); for (const n of ['esbuild.exe', 'README.md', 'package.json']) if (existsSync(join(temp, 'x', n))) await copyFile(join(temp, 'x', n), join(vendor, 'esbuild', n)); await copyFile(join(ROOT, 'LICENSES/esbuild-MIT.txt'), join(vendor, 'esbuild/LICENSE.txt')); await fingerprint(vendor, 'esbuild', info(f)); }
    else if (group === 'react') {
      const esbuild = [process.env.ATELIER_ESBUILD, join(vendor, 'esbuild/esbuild.exe')].find((f) => f && existsSync(f)); if (!esbuild) throw new Error('Nejdřív stáhni esbuild.');
      const top = new Set(); for (const [f, p] of queue) { const nested = top.has(f.name); top.add(f.name); await unpack(p, join(temp, 'node_modules', nested ? `tunnel-rat/node_modules/${f.name}` : f.name)); } // druhá verze zustand patří jen k tunnel-rat
      await buildReact(temp, join(vendor, 'react'), esbuild); await fingerprint(vendor, 'react', { version: '19.3.1 / fiber 9.8.2 / drei 10.7.9', license: 'MIT a další, viz LICENSE.txt', source: 'registry.npmjs.org' });
    } else if (group === 'panda') { const env = join(vendor, 'panda3d'); await run('uv', ['venv', '--clear', '--python', '3.13', '--no-python-downloads', env]); await run('uv', ['pip', 'install', '--offline', '--no-deps', '--no-index', '--python', join(env, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python'), ...queue.map(([, p]) => p)]); }
    else if (group === 'blender') { if (!to) throw new Error('Chybí --kam <složka>.'); await mkdir(to, { recursive: true }); await run(TAR, ['-xf', queue[0][1], '-C', to]); }
    log(`${group}: hotovo`);
  } finally { await rm(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), take = (n) => { const i = args.indexOf(n); return i < 0 ? undefined : args.splice(i, 2)[1]; }, to = take('--kam'), yes = args.includes('--ano');
  const list = JSON.parse(await readFile(join(ROOT, 'nastroje/knihovny.json'), 'utf8')), want = args.filter((a) => !a.startsWith('--')), groups = Object.keys(list).filter((k) => !want.length || want.includes(k)).sort((a, b) => (b === 'esbuild') - (a === 'esbuild')); let total = 0;
  if (want.some((w) => !list[w])) { console.log(`Umím: ${Object.keys(list).join(', ')}`); process.exit(2); }
  for (const k of groups) { const g = list[k], size = g.files.reduce((s, f) => s + f.size, 0), names = new Map(g.files.map((f) => [`${f.name} ${f.version} (${f.license})`, 1])); total += size; console.log(`${k}: ${mb(size)}, souborů ${g.files.length} – ${g.about}\n  odkud: ${g.from}\n  kam: ${g.to}\n  ${[...names.keys()].join(', ')}`); }
  console.log(`Celkem ${mb(total)}.`);
  if (!yes) console.log('Nic se nestáhlo. Se souhlasem uživatele přidej --ano.'); else for (const k of groups) await install(k, list[k], { vendor: join(ROOT, 'vendor'), to });
}
