// Rychlá kontrola kódu bez spuštění: zastaralé API a nejčastější chyby. Referenční jádro `check_scene(quick)`.
//   node nastroje/lint.mjs <soubor nebo složka> …
import { readFile, readdir, stat } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SKIP = new Set(['node_modules', 'vendor', 'dist', '.git', '.nahled', '__pycache__']);
const LIBRARY = new Set(['atelier_bl.py']); // vlastní knihovna rozdíly verzí řeší uvnitř
const CODE = new Set(['.html', '.js', '.mjs', '.ts', '.jsx', '.tsx', '.py']);

// Který engine soubor používá. Bez jistoty se kontroluje jen three.js.
export function engines(file, code) {
  if (extname(file) === '.py') return /\bbpy\b|atelier_bl/.test(code) ? ['blender'] : /panda3d|direct\.showbase|simplepbr/.test(code) ? ['panda3d'] : [];
  const out = [];
  if (/\bBABYLON\b|@babylonjs/.test(code)) out.push('babylonjs');
  if (/playcanvas|\bpc\.\w/.test(code)) out.push('playcanvas');
  if (/AFRAME|<a-scene|aframe@/.test(code)) out.push('aframe');
  if (/\bCesium\b|from ['"]cesium['"]/.test(code)) out.push('cesium');
  if (/@react-three\//.test(code)) out.push('r3f', 'three');
  if (/\bTHREE\b|['"]three['"/]|three@/.test(code) || !out.length) out.push('three');
  return [...new Set(out)];
}
export function lint(file, code, rules) {
  // komentáře se nahradí mezerami, aby zůstala čísla řádků
  const blank = (m) => m.replace(/[^\n]/g, ' ');
  const clean = extname(file) === '.py' ? code.replace(/"""[\s\S]*?"""/g, blank).replace(/(^|\s)#(?![0-9a-fA-F]{3,8}\b).*/gm, blank) : code.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, blank).replace(/(^|[\s;{}(,])\/\/.*/gm, blank);
  const use = engines(file, code), found = [];
  for (const r of rules) {
    if (!use.includes(r.engine)) continue;
    const m = new RegExp(r.pattern, 'm').exec(clean);
    if (m) found.push({ level: r.level, code: 'OLD_API', file, line: clean.slice(0, m.index).split('\n').length, match: m[0].slice(0, 60).split('\n')[0], text: r.text + (r.since ? ` (${r.since})` : ''), hint: r.fix });
  }
  // OrbitControls si každý snímek nastaví směr samo, camera.lookAt se tím ztratí
  if (use.includes('three') && /controls\.update\(\)/.test(clean) && !/controls\.target/.test(clean)) { const m = /camera\.lookAt\(/.exec(clean);
    if (m) found.push({ level: 'warning', code: 'LOOKAT_LOST', file, line: clean.slice(0, m.index).split('\n').length, match: m[0], text: 'OrbitControls směr kamery hned přepíše, camera.lookAt nic nezmění.', hint: 'Směr nastav přes controls.target.set(x, y, z). Hra s pevnou kamerou: smaž OrbitControls i controls.update().' }); }
  return found;
}
export async function lintPath(path) {
  const { rules } = JSON.parse(await readFile(join(HERE, 'zastarale-api.json'), 'utf8')), found = [];
  const walk = async (p) => {
    if ((await stat(p)).isDirectory()) { for (const n of await readdir(p)) if (!SKIP.has(n)) await walk(join(p, n)); }
    else if (CODE.has(extname(p)) && !LIBRARY.has(p.split(/[\\/]/).pop())) found.push(...lint(p, await readFile(p, 'utf8'), rules));
  };
  await walk(path);
  return found;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const found = (await Promise.all((process.argv.slice(2).length ? process.argv.slice(2) : ['.']).map(lintPath))).flat();
  for (const f of found) console.log(`[${f.level}] ${f.file}:${f.line} „${f.match}“ ${f.text}\n   → ${f.hint}`);
  const errors = found.filter((f) => f.level === 'error').length;
  console.log(errors ? `CHYBY: ${errors}` : `V POŘÁDKU (upozornění: ${found.length})`);
  process.exitCode = errors ? 1 : 0;
}
