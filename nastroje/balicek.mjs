// Balíček k vydání: soubory z gitu a překladač pro React, jeden ZIP a záznam do obchodu s moduly. Nic nezveřejňuje.
// node nastroje/balicek.mjs [--ven <složka>]   (výchozí dist/, ta je mimo git)
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { homedir, userInfo } from 'node:os';
import { join, resolve } from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';
const ROOT = join(import.meta.dirname, '..'), at = process.argv.indexOf('--ven'), out = resolve(at > 0 ? process.argv[at + 1] : join(ROOT, 'dist'));
const git = (...a) => execFileSync('git', ['-c', 'core.quotepath=off', '-C', ROOT, ...a], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0').filter(Boolean);
const stop = (t) => { console.error('NEHOTOVO: ' + t); process.exit(1); };

const dirty = [...git('diff', '--name-only', '-z'), ...git('ls-files', '--others', '--exclude-standard', '-z')];
if (dirty.length) stop(`tyhle změny nejsou v gitu připravené, do balíčku by nepřišly: ${dirty.slice(0, 5).join(', ')}`);
const names = git('ls-files', '-z'), esbuild = 'vendor/esbuild';
if (!existsSync(join(ROOT, esbuild, 'esbuild.exe'))) stop('chybí překladač pro React: node nastroje/knihovny.mjs esbuild --ano');
for (const f of await readdir(join(ROOT, esbuild), { recursive: true, withFileTypes: true })) if (f.isFile()) names.push(join(f.parentPath, f.name).slice(ROOT.length + 1).replaceAll('\\', '/'));
names.sort();

// osobní údaje a cesty tohoto počítače; knihovny ve vendor/ jsou cizí a neupravené
const who = userInfo().username, mail = (() => { try { return execFileSync('git', ['-C', ROOT, 'config', '--global', 'user.email'], { encoding: 'utf8' }).trim(); } catch { return ''; } })();
const secret = [homedir(), homedir().replaceAll('\\', '/'), homedir().replaceAll('\\', '\\\\'), ...(mail && !/noreply/.test(mail) ? [mail] : [])].map((s) => s.toLowerCase()), name = new RegExp(`(^|[^\\p{L}])${who.replace(/[^\p{L}\d]/gu, '.')}([^\\p{L}]|$)`, 'iu');
const files = [], bad = [];
for (const n of names) {
  const data = await readFile(join(ROOT, n)); files.push({ n, data });
  if (/(^|\/)(__pycache__|\.atelier|\.nahled|node_modules)\/|\.(env|log|blend1)$/.test(n)) bad.push(`${n}: nemá v balíčku co dělat`);
  if (!n.startsWith('vendor/') && !data.includes(0)) { const t = data.toString('utf8'), low = t.toLowerCase(); if (secret.some((s) => low.includes(s)) || name.test(t)) bad.push(`${n}: obsahuje jméno nebo cestu z tohoto počítače`); }
}
if (bad.length) stop(bad.slice(0, 10).join('\n'));

// každý soubor knihoven ze seznamu otisků musí být uvnitř a beze změny; .gitignore by jinak mohl některý potichu vynechat
const prints = JSON.parse(await readFile(join(ROOT, 'vendor/otisky.json'), 'utf8')), byName = new Map(files.map((f) => [f.n, f.data]));
for (const [pack, { files: list }] of Object.entries(prints)) for (const [f, print] of Object.entries(list)) { const data = byName.get(`vendor/${pack}/${f}`); if (!data) stop(`v balíčku chybí vendor/${pack}/${f}`); if (createHash('sha256').update(data).digest('hex') !== print) stop(`vendor/${pack}/${f} nesedí s otiskem`); }

// ZIP s pevným časem: ze stejných souborů vyjde vždy stejný otisk
const { version } = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8')), TOP = 'Atelier3D', DATE = ((2026 - 1980) << 9) | (12 << 5) | 31, parts = [], index = []; let pos = 0;
for (const { n, data } of files) {
  const path = Buffer.from(`${TOP}/${n}`), small = deflateRawSync(data, { level: 9 }), raw = small.length >= data.length, body = raw ? data : small, h = Buffer.alloc(30);
  h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(raw ? 0 : 8, 8); h.writeUInt16LE(DATE, 12); h.writeUInt32LE(crc32(data), 14); h.writeUInt32LE(body.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(path.length, 26);
  const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); h.copy(c, 6, 4, 30); c.writeUInt32LE(pos, 42);
  parts.push(h, path, body); index.push(c, path); pos += 30 + path.length + body.length;
}
const dir = Buffer.concat(index), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(pos, 16);
const zip = Buffer.concat([...parts, dir, end]), sha = createHash('sha256').update(zip).digest('hex'), disk = files.reduce((s, f) => s + f.data.length, 0), file = `${TOP}-${version}.zip`;
await mkdir(out, { recursive: true }); await writeFile(join(out, file), zip);

// záznam do config/modules.toml v Golemovi; Node je stejný, na kterém prošly testy
const doc = await readFile(join(ROOT, 'docs/04-mcp-integrace.md'), 'utf8'), draft = /```toml\n(\[atelier3d\][\s\S]*?)```/.exec(doc)?.[1] ?? stop('v docs/04 chybí návrh záznamu');
const node = Number(/node\.exe"\nsize = (\d+)/.exec(draft)?.[1]);
const entry = draft.replace(/^version = .*$/m, `version = "${version}"`).replace(/^download = .*$/m, `download = ${zip.length + node}`).replace(/^disk = .*$/m, `disk = ${disk + node}`)
  .replace(/^# url, size, sha256 .*$/m, `url = "https://github.com/MindForgeSynaptix/Atelier3D/releases/download/v${version}/${file}"\nsize = ${zip.length}\nsha256 = "${sha}"`);
await writeFile(join(out, 'modules-atelier3d.toml'), entry);
console.log(`${join(out, file)}\n${files.length} souborů | ${(zip.length / 1e6).toFixed(1)} MB, rozbalené ${(disk / 1e6).toFixed(1)} MB\nsha256 ${sha}\nzáznam do obchodu: ${join(out, 'modules-atelier3d.toml')}`);
