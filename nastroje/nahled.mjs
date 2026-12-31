// Náhled a kontrola webové 3D scény z příkazové řádky. Jádro je společné s nástrojem check_scene: src/preview.ts.
//   node nastroje/nahled.mjs <složka projektu> [--page index.html] [--out <složka>] [--views 4]
//                            [--size 1280x720] [--wait 25] [--offline] [--json]
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { inspect } from '../src/preview.ts';
import { closeServer, publish } from '../src/serve.ts';

const argv = process.argv.slice(2), flag = (n) => argv.includes('--' + n), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const project = resolve(argv[0] && !argv[0].startsWith('--') ? argv[0] : '.'), page = opt('page', 'index.html'), file = page.split('?')[0], out = resolve(opt('out', join(project, '.nahled')));
try {
  await stat(join(project, file)).catch(() => { throw new Error(`PAGE_NOT_FOUND: ${join(project, page)}`); });
  await mkdir(out, { recursive: true });
  const r = await inspect({ url: (await publish(project)) + page, announces: /__atelier/.test(await readFile(join(project, file), 'utf8')), views: Number(opt('views', 4)), size: opt('size', '1280x720').split('x').map(Number), wait: Number(opt('wait', 25)), allow: flag('offline') ? () => false : undefined });
  if (r.external.length) r.issues.push({ level: 'info', code: 'EXTERNAL', text: `Stránka načítá z internetu: ${r.external.join(', ')}.`, hint: 'Pro práci bez připojení použij místní kopii knihoven.' });
  const images = []; for (const { png, ...s } of r.shots) { const path = join(out, s.name + '.png'); await writeFile(path, png); images.push({ ...s, file: path }); }
  const { shots, sheet, ...rest } = r, report = { page: join(project, page), ok: !r.issues.some((i) => i.level === 'error'), ...rest, images };
  await writeFile(join(out, 'report.json'), JSON.stringify(report, null, 2));
  if (flag('json')) console.log(JSON.stringify(report, null, 2));
  else {
    const s = r.stats, LABELS = { triangles: 'trojúhelníků', draw_calls: 'vykreslení', materials: 'materiálů', textures: 'textur', lights: 'světel', size: 'rozměr v m', frame_pct: '% obrazu' };
    console.log(`${report.ok ? 'V POŘÁDKU' : 'CHYBY'} | ${r.engine} | ${r.fps} fps | načteno za ${r.load_ms} ms`);
    if (s) console.log(Object.entries(LABELS).filter(([k]) => s[k] != null).map(([k, n]) => `${n}: ${Array.isArray(s[k]) ? s[k].join(' × ') : s[k]}`).join(' | '));
    r.issues.slice(0, 12).forEach((i, n) => console.log(`${n + 1}. [${i.level}] ${i.code}: ${i.text}${i.hint ? '\n   → ' + i.hint : ''}`));
    r.notes.slice(0, 6).forEach((t) => console.log(`poznámka: ${t}`));
    console.log('snímky: ' + images.map((i) => i.file).join(', '));
  }
} catch (e) { console.error(`${e.code ? e.code + ': ' : ''}${e.message}${e.hint ? '\nHint: ' + e.hint : ''}`); process.exitCode = 1; } finally { closeServer(); }
