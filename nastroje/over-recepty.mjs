// Vytáhne z receptů ukázky kódu a opravdu je spustí. Recept, který neprojde, se nesmí vydat.
// node nastroje/over-recepty.mjs [id …] [--out <složka>]
// Blok s názvem souboru se zkouší:  ```js main.js   ```js parts/x.js   ```json scene.json   ```html index.html   ```tsx src/App.tsx   ```python blender/x.py
import { cp, mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { VENDOR, provide } from '../src/libraries.ts';
import { build, findEsbuild, imports } from '../src/react.ts';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), at = args.indexOf('--out');
const out = resolve(at >= 0 ? args.splice(at, 2)[1] : await mkdtemp(join(tmpdir(), 'atelier-')));
const run = (cmd, argv, timeout = 300000) => new Promise((ok) => execFile(cmd, argv, { timeout, maxBuffer: 1 << 26, windowsHide: true }, (e, o, err) => ok({ code: e ? (e.code ?? 1) : 0, text: `${o}${err}` })));
const blocks = (md) => [...md.matchAll(/```(\w+) ([\w./-]+)\r?\n([\s\S]*?)```/g)].map(([, lang, name, code]) => ({ lang, name, code }));
// kostra z karty three.js je zároveň základ pro main.js, takže se zkouší i ona
const skeleton = /```html\r?\n([\s\S]*?)```/.exec(await readFile(join(ROOT, 'enginy/threejs.md'), 'utf8'))[1];
const blender = [process.env.ATELIER_BLENDER, 'blender', 'C:/Program Files/Blender Foundation/Blender 4.2/blender.exe'].find((p) => p && (p === 'blender' ? false : existsSync(p)));

async function check(file) {
  const id = file.replace('.md', ''), list = blocks(await readFile(join(ROOT, 'recepty', file), 'utf8')), dir = join(out, id);
  if (!list.length) return `${id}: bez spustitelné ukázky`;
  const has = (n) => list.find((b) => b.name === n); await mkdir(dir, { recursive: true });
  const py = list.find((b) => b.lang === 'python');
  if (has('scene.json')) await cp(join(ROOT, 'sablony/threejs'), dir, { recursive: true });
  for (const b of list) { await mkdir(dirname(join(dir, b.name)), { recursive: true }); await writeFile(join(dir, b.name), b.code); }
  const code = list.filter((b) => /\.(js|tsx|html|py)$/.test(b.name)).map((b) => join(dir, b.name));
  const lint = code.length ? await run(process.execPath, [join(ROOT, 'nastroje/lint.mjs'), ...code]) : { text: 'V POŘÁDKU' };
  const lintNote = /V POŘÁDKU/.test(lint.text) ? '' : `\n  lint: ${lint.text.trim().slice(0, 500)}`;
  if (py) {
    if (!blender) return `${id}: PŘESKOČENO, Blender nenalezen`;
    await cp(join(ROOT, 'sablony/blender/atelier_bl.py'), join(dir, 'blender/atelier_bl.py'));
    const r = await run(blender, ['-b', '--factory-startup', '--disable-autoexec', '--python-exit-code', '1', '-P', join(dir, py.name), '--', join(dir, 'out')]);
    const glb = existsSync(join(dir, 'out')) ? (await readdir(join(dir, 'out'))).filter((f) => f.endsWith('.glb')) : [];
    let audit = ''; if (glb.length) audit = (await run(blender, ['-b', '--factory-startup', '--python-exit-code', '1', '-P', join(ROOT, 'nastroje/audit_blend.py'), '--', join(dir, 'out', glb[0])])).text.split('\n').filter((l) => /troj|\[|OK|POŘÁDKU/i.test(l) && !/Blender|Info|^\d\d:/.test(l)).join('\n  ');
    return `${id}: ${r.code === 0 && glb.length ? 'OK' : 'CHYBA'}${r.code ? '\n  ' + r.text.split('\n').filter((l) => /Error|line/.test(l)).slice(-6).join('\n  ') : ''}\n  ${audit}${lintNote}`;
  }
  if (has('src/App.tsx')) {
    if (!findEsbuild() || !existsSync(join(VENDOR, 'react/fiber.js'))) return `${id}: PŘESKOČENO, chybí esbuild nebo vendor/react${lintNote}`;
    for (const f of ['src/main.tsx', 'index.html']) await cp(join(ROOT, 'sablony/r3f', f), join(dir, f));
    await writeFile(join(dir, 'index.html'), (await readFile(join(dir, 'index.html'), 'utf8')).replace(/<script type="importmap">[\s\S]*?<\/script>/, '').replace(/<script type="module"[^>]*><\/script>/, '').replace('</body>', () => `<script type="importmap">${JSON.stringify({ imports: imports() })}</script><script type="module" src="./dist/app.js"></script><!-- window.__atelier --></body>`));
    const bad = await build(dir); if (bad.length) return `${id}: CHYBA překladu ${JSON.stringify(bad).slice(0, 400)}`;
  } else if (has('hra.js')) { await cp(join(ROOT, 'sablony/threejs/src'), join(dir, 'src'), { recursive: true }); await cp(join(ROOT, 'sablony/threejs/things'), join(dir, 'things'), { recursive: true }); await cp(join(ROOT, 'sablony/hra/systems'), join(dir, 'systems'), { recursive: true });
    await writeFile(join(dir, 'index.html'), (await readFile(join(ROOT, 'sablony/hra/index.html'), 'utf8')).replace('// … hra …', () => has('hra.js').code));
  } else if (has('main.js')) await cp(join(ROOT, 'sablony/threejs/src'), join(dir, 'src'), { recursive: true }), await cp(join(ROOT, 'sablony/threejs/things'), join(dir, 'things'), { recursive: true }), await writeFile(join(dir, 'index.html'), '<!doctype html><html lang="cs"><head><meta charset="utf-8"><style>body{margin:0;overflow:hidden}</style></head><body>\n' + skeleton.replace('const renderer', "import { surface } from './src/surfaces.js';\nconst renderer").replace('// … objekty …', () => has('main.js').code) + '\n</body></html>');
  await provide(dir); // stejné místní knihovny jako v opravdovém projektu
  const r = await run(process.execPath, [join(ROOT, 'nastroje/nahled.mjs'), dir, '--views', has('scene.json') || has('main.js') || has('hra.js') ? '2' : '1', '--out', join(dir, 'snimky')]);
  const lines = r.text.split('\n').filter((l) => l.trim() && !/snímky|EXTERNAL|Pro práci bez|→ Stáhni/.test(l));
  return `${id}: ${lines.join('\n  ').slice(0, 1400)}${lintNote}`;
}

const files = (await readdir(join(ROOT, 'recepty'))).filter((f) => f.endsWith('.md') && (!args.length || args.includes(f.replace('.md', '')))), queue = [...files];
const heavy = async () => { while (queue.length) console.log(await check(queue.shift()) + '\n'); };
await Promise.all([heavy(), heavy(), heavy()]); // nejvýš tři najednou, ať se měření neruší
console.log('výstupy:', out);
