// React Three Fiber: překlad z TypeScriptu jedním programem (esbuild) do dist/app.js. Knihovny zůstávají venku, dodá je import mapa.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Issue } from './preview.ts';
import { VENDOR } from './libraries.ts';
import { Problem } from './problem.ts';
import { MODULE } from './project.ts';

/** Jména, která smí kód importovat, a soubor v místní kopii (vendor/react). Adresy jsou jen pro testy: esm.sh si k nim bere další balíčky bez pevné verze. */
export const FROM_NET = process.env.ATELIER_REACT_ZE_SITE === '1';
const ESM = 'https://esm.sh/', SHARED = '?external=react,react-dom,three', PACKAGES: Record<string, [string, string]> = {
  react: ['react.js', `${ESM}react@19.3.1`], 'react/jsx-runtime': ['jsx-runtime.js', `${ESM}react@19.3.1/jsx-runtime`],
  'react-dom': ['react-dom.js', `${ESM}react-dom@19.3.1?external=react`], 'react-dom/client': ['react-dom-client.js', `${ESM}react-dom@19.3.1/client?external=react`],
  '@react-three/fiber': ['fiber.js', `${ESM}@react-three/fiber@9.8.2${SHARED}`], '@react-three/drei': ['drei.js', `${ESM}@react-three/drei@10.7.9${SHARED},@react-three/fiber`], zustand: ['zustand.js', `${ESM}zustand@5.1.1?external=react`],
};
export const imports = (): Record<string, string> => ({
  three: './vendor/three/build/three.module.js', 'three/addons/': './vendor/three/examples/jsm/', 'three/examples/jsm/': './vendor/three/examples/jsm/',
  ...Object.fromEntries(Object.entries(PACKAGES).map(([name, [file, url]]) => [name, existsSync(join(VENDOR, 'react', file)) ? `./vendor/react/${file}` : url])),
});
export const isReact = (dir: string) => existsSync(join(dir, 'src/main.tsx'));

export function findEsbuild(): string | undefined {
  const exe = process.platform === 'win32' ? 'esbuild.exe' : 'esbuild';
  return process.env.ATELIER_ESBUILD !== undefined ? [process.env.ATELIER_ESBUILD].find(existsSync) : [join(VENDOR, 'esbuild', exe)].find(existsSync);
}
/** Bez překladače nebo knihoven React nejde, projekt se pak ani nezaloží. */
export function needEsbuild(): string {
  const exe = findEsbuild(); if (exe && (FROM_NET || existsSync(join(VENDOR, 'react/fiber.js')))) return exe;
  throw new Problem('NO_REACT', `Na projekty v Reactu chybí ${exe ? 'knihovny' : 'překladač esbuild'}.`, 'Řekni to uživateli, nic neinstaluj. Stejnou scénu udělá start_project bez engine v three.js.');
}

export async function startReact(dir: string, title: string): Promise<void> {
  needEsbuild(); const kit = join(MODULE, 'sablony/r3f');
  await cp(join(kit, 'src'), join(dir, 'src'), { recursive: true });
  for (const f of ['package.json', 'tsconfig.json', 'vite.config.ts']) await cp(join(kit, f), join(dir, f));
  const code = await readFile(join(dir, 'src/Barrel.tsx'), 'utf8'); await writeFile(join(dir, 'src/Barrel.tsx'), code.replace(/const URL = .*$/m, () => "const URL = './assets/sud.glb';"));
  await writeFile(join(dir, 'index.html'), `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>html, body, #root { margin: 0; height: 100%; overflow: hidden; }</style>
<script type="importmap">${JSON.stringify({ imports: imports() }, null, 1)}</script>
</head>
<body><div id="root"></div>
<!-- dist/app.js vzniká ze src/ při každé kontrole, neupravuj ho. Scéna se hlásí přes window.__atelier v src/App.tsx. -->
<script type="module" src="./dist/app.js"></script></body>
</html>
`);
}

/** Přeloží projekt. Vrátí chyby překladu s místem, prázdné pole = hotovo. */
export async function build(dir: string): Promise<(Issue & { file: string })[]> {
  const exe = needEsbuild(); await mkdir(join(dir, 'dist'), { recursive: true });
  const log = await new Promise<string>((ok, no) => execFile(exe, ['src/main.tsx', '--bundle', '--format=esm', '--target=es2022', '--jsx=automatic', '--packages=external', '--loader:.glsl=text', '--loader:.vert=text', '--loader:.frag=text', '--log-level=error', '--log-limit=6', '--color=false', '--outfile=dist/app.js'],
    { cwd: dir, timeout: 30000, windowsHide: true, maxBuffer: 1 << 22 }, (e, _out, err) => { if (e && !/\[ERROR\]/.test(err)) no(new Problem('NO_REACT', `Překladač nejde spustit: ${String(err || e.message).slice(0, 200)}`, 'Řekni to uživateli.')); else ok(e ? err : ''); }));
  const issues = [...log.matchAll(/\[ERROR\] (.+)\r?\n\r?\n\s+([^\r\n:]+):(\d+):\d+:\r?\n\s+\d+ │ ?(.*)/g)].map((m) => ({ level: 'error' as const, code: 'BUILD_FAILED', text: `${m[1]} Řádek: ${m[4]!.trim().slice(0, 160)}`, hint: /Could not resolve/.test(m[1]!) ? 'Soubor na té cestě není. Zkontroluj jméno a ./ na začátku.' : 'Oprav zápis na tom řádku, často chybí závorka nebo konec značky nad ním.', file: `${m[2]}:${m[3]}` }));
  if (log && !issues.length) issues.push({ level: 'error', code: 'BUILD_FAILED', text: log.trim().slice(0, 500), hint: 'Oprav to místo a zkontroluj znovu.', file: 'src' });
  if (log) return issues;
  const code = await readFile(join(dir, 'dist/app.js'), 'utf8'), known = Object.keys(imports()), missing = [...code.matchAll(/^(?:import|export)\b[^'"\n]*?(?:\bfrom\s*)?["']([^"'\n]+)["'];/gm)].map((m) => m[1]!).filter((n) => !known.some((k) => n === k || (k.endsWith('/') && n.startsWith(k))));
  return [...new Set(missing)].map((n) => ({ level: 'error', code: 'UNKNOWN_PACKAGE', text: `Balíček „${n}“ v projektu není.`, hint: `K dispozici jsou: ${known.filter((k) => !k.endsWith('/')).join(', ')}. Zbytek napiš sám.`, file: 'src' }));
}

/** Místo v přeloženém souboru → soubor a řádek kódu, který psal model. */
export async function origin(dir: string, text: string): Promise<string> {
  if (!/dist\/app\.js:\d+/.test(text)) return text;
  const lines = (await readFile(join(dir, 'dist/app.js'), 'utf8').catch(() => '')).split('\n');
  return text.replace(/(?:https?:\/\/[^\s()]*?\/|\.\/)?dist\/app\.js:(\d+)(?::\d+)?/g, (all, n) => { const at = Number(n) - 1; for (let i = at; i >= 0; i--) { const m = /^\/\/ (src\/\S+)$/.exec(lines[i] ?? ''); if (m) return `${m[1]}, řádek „${lines[at]!.trim().slice(0, 100)}“`; } return all; });
}
