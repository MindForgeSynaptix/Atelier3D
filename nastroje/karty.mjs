// Karty: vygeneruje pravidla/zastarale-api.md ze zastarale-api.json a zkontroluje dokumentaci.
// node nastroje/karty.mjs          jen kontrola
// node nastroje/karty.mjs --zapis  znovu vytvoří zastarale-api.md
import { readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), LIMIT = { pravidla: 4000, enginy: 4000, recepty: 5500 }, // delší kartu malý model nečte pozorně
   CARDS = ['pravidla', 'recepty', 'enginy'];
const problems = [], rel = (p) => relative(ROOT, p).replaceAll('\\', '/');

if (process.argv.includes('--zapis')) {
  const { rules } = JSON.parse(await readFile(join(ROOT, 'nastroje/zastarale-api.json'), 'utf8'));
  const names = { three: 'three.js', r3f: 'React Three Fiber', babylonjs: 'Babylon.js', playcanvas: 'PlayCanvas', aframe: 'A-Frame', cesium: 'CesiumJS', blender: 'Blender', panda3d: 'Panda3D' };
  let out = `---\nid: zastarale-api\nabout: Co se ve starých návodech píše jinak než dnes, po enginech.\nwhen: zastaralé, deprecated, starý návod, is not a constructor, is not a function, verze, migrace\nlong: true\n---\n# Zastaralé API\n\nSoubor je vygenerovaný z \`nastroje/zastarale-api.json\` (\`node nastroje/karty.mjs --zapis\`). Ručně ho neupravuj.\nStejná pravidla hlídá \`check_scene quick\`. Nástroj \`get_card\` vrací jen část pro engine projektu.\n`;
  for (const [id, name] of Object.entries(names)) {
    const list = rules.filter((r) => r.engine === id); if (!list.length) continue;
    out += `\n## ${name}\n| Od verze | Co je špatně | Dnes |\n|---|---|---|\n` + list.map((r) => `| ${r.since || '–'} | ${r.text.replaceAll('|', '\\|')} | ${r.fix.replaceAll('|', '\\|')} |`).join('\n') + '\n';
  }
  await writeFile(join(ROOT, 'pravidla/zastarale-api.md'), out);
}

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (['Tutoriály', 'node_modules', '__pycache__', '.git', '.atelier', 'vendor'].includes(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p); else if (e.name.endsWith('.md')) yield p;
  }
}
const slug = (h) => h.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
const ids = new Map(), refs = []; let files = 0, links = 0;
for await (const file of walk(ROOT)) {
  files++;
  const text = await readFile(file, 'utf8'), name = rel(file), folder = name.split('/')[0];
  if (CARDS.includes(folder)) {
    const head = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '', get = (k) => new RegExp(`^${k}: *(.+)$`, 'm').exec(head)?.[1];
    for (const k of ['id', 'about', 'when']) if (!get(k)) problems.push(`${name}: chybí hlavička „${k}“`);
    const id = get('id'); if (ids.has(id)) problems.push(`${name}: id „${id}“ už má ${ids.get(id)}`); ids.set(id, name);
    if (text.length > LIMIT[folder] && !get('long')) problems.push(`${name}: ${text.length} znaků, limit je ${LIMIT[folder]}`);
  }
  for (const m of text.matchAll(/kart[ayuě]\w* `([a-z0-9-]+)`/g)) refs.push([name, m[1]]);
  const clean = text.replace(/```[\s\S]*?```/g, '');
  for (const [, link, src] of clean.matchAll(/\]\(([^)\s]+)\)|<img[^>]*\ssrc="([^"]+)"/g)) { const target = link ?? src;
    if (/^(https?|mailto):/.test(target)) continue; links++;
    const [path, anchor] = target.split('#'), full = path ? resolve(dirname(file), decodeURIComponent(path)) : file;
    if (!(await stat(full).catch(() => null))) { problems.push(`${name}: odkaz nikam: ${target}`); continue; }
    if (anchor && full.endsWith('.md')) { const heads = [...(await readFile(full, 'utf8')).matchAll(/^#+ (.+)$/gm)].map((h) => slug(h[1])); if (!heads.includes(decodeURIComponent(anchor))) problems.push(`${name}: v ${rel(full)} není nadpis #${anchor}`); }
  }
  if (/[A-Z]:[\\/]Users[\\/]|[\w.]+@(?!users\.noreply)[\w-]+\.(com|cz)/.test(text)) problems.push(`${name}: soukromá cesta nebo e-mail`);
}
for (const [name, id] of refs) if (!ids.has(id)) problems.push(`${name}: karta „${id}“ neexistuje`);
console.log(`${files} dokumentů, ${ids.size} karet, ${links} odkazů`);
console.log(problems.length ? problems.join('\n') : 'V POŘÁDKU'); process.exitCode = problems.length ? 1 : 0;
