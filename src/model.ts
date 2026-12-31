// Nástroje pro Blender: spuštění skriptu, kontrola a úpravy modelu. Obrázek se fotí ve webu, tak jak ho uvidí uživatel.
import { copyFile, lstat, mkdir, readFile, readdir, realpath, rename, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { basename, dirname, extname, join, relative, sep } from 'node:path';
import { lintPath } from '../nastroje/lint.mjs';
import { blender, type Order, type Report } from './blender.ts';
import { fileSize } from './bundle.ts';
import { awaitJob, startJob } from './jobs.ts';
import { inspect, type Inspection, type Issue } from './preview.ts';
import { Problem, nearest } from './problem.ts';
import { MODULE, locked, readState, saveState, snapshot, type Project } from './project.ts';
import { cut } from './report.ts';
import { withPage } from './serve.ts';
import type { Result } from './tools.ts';

const SOFT = 45; // tolik vteřin se čeká v jednom volání, potom se práce dokončí na pozadí
export const FORMATS = ['.glb', '.gltf', '.blend', '.fbx', '.obj', '.stl', '.ply'];
/** Webový projekt model načítá, patří do assets/. Čistý model je výsledek, patří do out/. */
const outDir = (p: Project) => join(p.dir, existsSync(join(p.dir, 'index.html')) ? 'assets' : 'out');
const inside = (p: Project, f: string) => relative(p.dir, f).replaceAll('\\', '/');

/** Soubor v projektu. Odkaz vedoucí ven se pozná podle skutečné cesty. */
export async function fileIn(p: Project, given: string, folders: string[], kinds: string[]): Promise<string> {
  const bare = given.replace(/^["']|["']$/g, ''), tries = [bare, ...folders.map((f) => join(f, bare))].flatMap((f) => (extname(f) ? [f] : kinds.map((k) => f + k)));
  const root = await realpath(p.dir);
  for (const t of tries) {
    const full = await realpath(/^([a-z]:|[\\/])/i.test(t) ? t : join(root, t)).catch(() => null); if (!full || !(await lstat(full)).isFile()) continue;
    if (!full.startsWith(root + sep)) throw new Problem('OUTSIDE_PROJECT', `„${given}“ leží mimo projekt.`, 'Zkopíruj soubor do složky assets projektu a použij ho odtud.');
    if (!kinds.includes(extname(full).toLowerCase())) throw new Problem('BAD_FORMAT', `Soubor ${basename(full)} neumím.`, `Umím: ${kinds.join(', ')}.`);
    return full;
  }
  const have: string[] = [];
  for (const f of folders) for (const n of await readdir(join(root, f)).catch(() => [])) if (kinds.includes(extname(n).toLowerCase()) && n !== 'atelier_bl.py') have.push(`${f}/${n}`);
  throw new Problem('FILE_NOT_FOUND', `Soubor „${given}“ v projektu není.`, have.length ? `Jsou tu: ${nearest(given, have)}.` : `Čekal jsem ho ve složce ${folders[0]}/.`);
}

// ---------- obrázek modelu ve webu ----------
/** Běží ve stránce: model na podlaze, vedle něj měřítko, světlo jako v šabloně. */
const PAGE = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>model</title><style>body{margin:0;overflow:hidden}canvas{display:block}</style>
<script type="importmap">{"imports":{"three":"./vendor/three/build/three.module.js","three/addons/":"./vendor/three/examples/jsm/"}}</script></head><body><script type="module">
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(innerWidth, innerHeight); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#8b939b'); scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5;
const { scene: model, animations } = await new GLTFLoader().loadAsync('./__model.glb'); model.name = 'model'; scene.add(model);
let triangles = 0, meshes = 0; const textures = new Set(); model.traverse((o) => { if (!o.isMesh) return; meshes++; o.castShadow = o.receiveShadow = true; triangles += (o.geometry.index ?? o.geometry.attributes.position).count / 3; for (const m of [o.material].flat()) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (m[k]) textures.add(m[k].source.data); });
const box = new THREE.Box3().setFromObject(model, true), size = box.getSize(new THREE.Vector3()), middle = box.getCenter(new THREE.Vector3()), tall = Math.max(size.x, size.y, size.z) || 1;
const floor = new THREE.Mesh(new THREE.CylinderGeometry(tall * 1.8, tall * 1.8, tall * 0.01, 64), new THREE.MeshStandardMaterial({ color: '#83898f', roughness: 0.95 })); floor.position.set(middle.x, box.min.y - tall * 0.005, middle.z); floor.name = 'podlaha'; floor.receiveShadow = true; scene.add(floor);
const grey = new THREE.MeshStandardMaterial({ color: '#4d6f96', roughness: 0.9 }), gauge = new THREE.Group(), kind = tall > 1 ? 'postava 1,75 m' : tall > 0.15 ? 'kostka 10 cm' : 'kostka 1 cm';
if (tall > 1) { const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.06, 6, 16), grey), head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), grey); body.position.y = 0.73; head.position.y = 1.62; gauge.add(body, head); }
else { const a = tall > 0.15 ? 0.1 : 0.01, cube = new THREE.Mesh(new THREE.BoxGeometry(a, a, a), grey); cube.position.y = a / 2; gauge.add(cube); }
gauge.position.set(box.max.x + (tall > 1 ? 0.5 : tall > 0.15 ? 0.12 : 0.02), box.min.y, middle.z); gauge.userData.helper = true; scene.add(gauge);
const ball = box.clone().expandByObject(gauge).getBoundingSphere(new THREE.Sphere()), camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, ball.radius / 50, ball.radius * 50);
const sun = new THREE.DirectionalLight('#fff0d8', 3); sun.position.copy(ball.center).add(new THREE.Vector3(1, 1.8, 1.2).multiplyScalar(ball.radius * 2)); sun.target.position.copy(ball.center); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = ball.radius * 0.002; sun.shadow.bias = -0.0005;
Object.assign(sun.shadow.camera, { left: -ball.radius * 1.5, right: ball.radius * 1.5, top: ball.radius * 1.5, bottom: -ball.radius * 1.5, near: ball.radius * 0.1, far: ball.radius * 10 }); scene.add(sun, sun.target);
const controls = new OrbitControls(camera, renderer.domElement); controls.target.copy(ball.center); camera.position.copy(ball.center).addScaledVector(new THREE.Vector3(0.6, 0.4, 1).normalize(), ball.radius / Math.sin(Math.PI * 17.5 / 180) * 0.95); controls.update();
renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); });
window.__atelier = { ready: true, engine: 'three', THREE, scene, camera, renderer, controls, model: { triangles: Math.round(triangles), meshes, textures: [...textures].map((t) => [t?.width ?? 0, t?.height ?? 0]), size: size.toArray(), ref: kind, clips: animations.map((a) => a.name) } };
</script></body></html>`;
type Web = { triangles: number; meshes: number; textures: [number, number][]; size: number[]; ref: string; clips: string[] };

export async function look(p: Project, glb: string, signal?: AbortSignal): Promise<{ r: Inspection; web: Web | null; bytes: number }> {
  let web: Web | null = null; const data = await readFile(glb);
  const r = await withPage(p.dir, PAGE, (url) => inspect({ url, announces: true, views: 4, allow: () => false, sheet: true, wait: 25, signal, after: async (b) => { web = await b.eval('window.__atelier?.model ?? null'); } }), { '__model.glb': data });
  return { r, web, bytes: data.length };
}
/** Co v GLB vadí webu, i když se model ukázal v pořádku. */
function glbIssues(web: Web | null, bytes: number, r: Inspection): Issue[] {
  const out: Issue[] = r.issues.filter((i) => i.level === 'error'), big = web?.textures.filter(([w, h]) => Math.max(w, h) > 2048).length ?? 0;
  if (web && web.textures.length && web.textures.reduce((s, [w, h]) => s + w * h * 5.33, 0) > 200 * 2 ** 20) out.push({ level: 'warning', code: 'HEAVY_TEXTURES', text: `Textury zaberou ${Math.round(web.textures.reduce((s, [w, h]) => s + w * h * 5.33, 0) / 2 ** 20)} MB paměti grafické karty${big ? `, ${big} je větších než 2048` : ''}.`, hint: 'process_model action="compress" texture_size=1024.' });
  if (bytes > 20 * 2 ** 20) out.push({ level: 'warning', code: 'BIG_FILE', text: `Soubor má ${fileSize(bytes)}, web ho bude načítat dlouho.`, hint: 'process_model action="lowpoly", potom "compress".' });
  return out;
}

// ---------- zpráva ----------
const dims = (s?: number[]) => (s ? `${s.map((v) => (v < 0.1 ? +v.toFixed(4) : +v.toFixed(2))).join(' × ')} m (šířka × hloubka × výška)` : '');
function lines(list: Issue[]): string[] {
  const out = list.slice(0, 3).map((i, k) => `${k + 1}. ${i.code}: ${cut(i.text, 420)}${i.hint ? `\n   → ${cut(i.hint, 300)}` : ''}`);
  if (list.length > 3) out.push(`(+${list.length - 3} dalších: ${cut([...new Set(list.slice(3).map((i) => i.code))].join(', '), 200)})`);
  return out;
}
const sorted = (l: Issue[]) => { const rank = { error: 0, warning: 1, info: 2 }, seen = new Set<string>(); return l.filter((i) => i.level !== 'info' && !seen.has(i.code + i.text) && seen.add(i.code + i.text)).sort((a, b) => rank[a.level] - rank[b.level]); };
const status = (l: Issue[]) => (l.some((i) => i.level === 'error') ? 'BROKEN' : l.length ? 'FIX' : 'OK');
function failure(r: Report, script?: string): never {
  const e = r.error!;
  if (r.blocked) throw new Problem('BLOCKED_CODE', `${r.blocked}.`, 'Skript smí psát jen do složky projektu a nesmí na internet ani spouštět programy. Ukládej do at.out_dir(). Neobcházej to; když to opravdu potřebuješ, řekni to uživateli.');
  if (!script) throw new Problem(e.type === 'ValueError' ? 'BAD_MODEL' : 'MODEL_FAILED', e.text, e.type === 'ValueError' ? 'Zkontroluj soubor přes check_model.' : 'Soubor může být poškozený. Zkus ho nejdřív převést: process_model action="convert".');
  throw new Problem('BLENDER_ERROR', `blender/${e.file || basename(script)}:${e.line} ${e.type}: ${cut(e.text, 500)}${e.source ? `\n   řádek: ${e.source}` : ''}${r.print ? `\n   výpis: ${cut(r.print.trim().slice(-400), 400)}` : ''}`, e.hint || 'Oprav ten řádek, zbytek skriptu nech být.');
}

/** Práce běží jako úloha. Zrušené volání ji ukončí, dlouhá se dočte přes job_status. */
async function asJob(label: string, signal: AbortSignal | undefined, work: (s: AbortSignal) => Promise<Result>): Promise<Result> {
  const job = startJob(label, work), stop = () => job.stop.abort(); signal?.addEventListener('abort', stop);
  try { return await awaitJob(job, SOFT); } finally { signal?.removeEventListener('abort', stop); }
}

// ---------- run_blender ----------
export async function runScript(p: Project, a: any, signal?: AbortSignal): Promise<Result> {
  const kit = join(p.dir, 'blender/atelier_bl.py'); if (!existsSync(kit)) { await mkdir(dirname(kit), { recursive: true }); await copyFile(join(MODULE, 'sablony/blender/atelier_bl.py'), kit); }
  const script = await fileIn(p, a.script ?? 'model.py', ['blender'], ['.py']), limit = Math.min(1800, Math.max(10, a.timeout_s ?? 300)), out = outDir(p);
  if (basename(script) === 'atelier_bl.py') throw new Problem('BAD_PARAM', 'atelier_bl.py je knihovna, ne skript.', 'Napiš vlastní skript do blender/ a knihovnu v něm importuj.');
  const { n, fresh } = await locked(p.dir, () => snapshot(p.dir)), old = (await lintPath(script).catch(() => [])).map((i: any) => ({ level: i.level, code: i.code, text: `blender/${basename(i.file)}:${i.line} ${i.text}`, hint: i.hint }) as Issue);
  return asJob(inside(p, script), signal, (stop) => blender({ mode: 'run', project: p.dir, out, script }, limit, stop, async (r) => {
    if (!r.ok) failure(r, script);
    const seen = r.glb && r.count ? await look(p, r.glb, stop) : null, saved = (r.files ?? []).map(([f, size]) => `${inside(p, f)} (${fileSize(size)})`);
    const list: Issue[] = [...old, ...(r.audit?.issues ?? []), ...(seen ? glbIssues(seen.web, r.preview ? 0 : seen.bytes, seen.r) : [])];
    if (!r.count) list.push({ level: 'error', code: 'EMPTY_SCENE', text: 'Skript doběhl, ale ve scéně nic viditelného nezůstalo.', hint: 'Objekt vrací at.box, at.lathe, at.tube nebo at.mesh; zkontroluj, jestli ho skript nemaže nebo neschovává.' });
    else if (!(r.files ?? []).some(([f]) => FORMATS.includes(extname(f).toLowerCase()))) list.push({ level: 'warning', code: 'NOT_SAVED', text: 'Skript model nikam neuložil.', hint: 'Na konec přidej at.export_glb([objekt], out / "jmeno.glb"), kde out = at.out_dir().' });
    if (r.count && r.bottom !== undefined && r.size && r.bottom < -Math.max(0.01, r.size[2]! * 0.25)) list.push({ level: 'warning', code: 'BELOW_GROUND', text: `Model sahá ${-r.bottom} m pod nulu, na zemi by se propadl.`, hint: 'Počátek patří dolů doprostřed: posuň vše o tolik výš.' });
    const bad = sorted(list), state = await readState(p.dir), model = (r.files ?? []).map(([f]) => f).find((f) => f.toLowerCase().endsWith('.glb'));
    let next = `NEXT: oprav ${bad.length > 1 ? 'body výš' : 'bod 1'} v ${inside(p, script)} a zavolej run_blender.`;
    const source = (r.files ?? []).map(([f]) => f).find((f) => f.endsWith('.blend'));
    if (bad.length && bad.every((i) => i.code === 'NOT_BAKED')) next = source ? `NEXT: tvar je v pořádku, zapeč povrch: process_model action="bake" path="${inside(p, source)}".` : 'NEXT: na konec skriptu přidej at.save(out / "model.blend"), zavolej run_blender a potom process_model action="bake" s tím souborem.';
    if (!bad.length && !state.modelDetails) {
      next = 'Tvar sedí, teď udělej KOLO DETAILŮ (připomínám jen jednou): sražené hrany (at.bevel), 6 drobností, které má skutečná věc (šrouby, spáry, lemy, nápisy, opotřebení), aspoň 3 různé materiály.\nNEXT: porovnej obrázek se zadáním, doplň skript a zavolej run_blender.';
      await saveState(p.dir, { ...state, modelDetails: true });
    } else if (!bad.length) next = p.template === 'scene' && model ? `NEXT: dej model do scény: update_scene set {"id":"${basename(model, '.glb')}","part":"model","on":"zem","params":{"file":"${inside(p, model)}"}}, potom check_scene.`
      : p.template !== 'model' && model ? `NEXT: načti ${inside(p, model)} v index.html (get_card query="nacitani-modelu") a zavolej check_scene.` : 'NEXT: projdi zadání bod po bodu nad obrázkem. Když sedí, napiš uživateli, co vzniklo a kde soubory jsou. Na tisk ještě check_model s print=true.';
    const text = [[`BLENDER ${status(bad)}`, inside(p, script), `verze ${n}${fresh ? '' : ' beze změny'}`, `${r.seconds} s`, `objektů ${r.count ?? 0}`, `${r.audit?.triangles ?? 0} trojúhelníků`, dims(r.size)].filter(Boolean).join(' | '), ...lines(bad),
      ...(r.print?.trim() ? [`Výpis skriptu: ${cut(r.print.trim(), 500)}`] : []), ...(saved.length ? [`Uložené soubory: ${cut(saved.join(', '), 600)}`] : []), ...(seen?.r.sheet ? [`[obrázek: model tak, jak bude vypadat ve webu, ze čtyř stran; pro měřítko ${seen.web?.ref ?? 'nic'}]`] : []), next].join('\n');
    return { text, ...(seen?.r.sheet ? { image: seen.r.sheet } : {}) };
  }));
}

// ---------- check_model ----------
export async function checkModel(p: Project, a: any, signal?: AbortSignal): Promise<Result> {
  const path = await fileIn(p, a.path, ['out', 'assets', 'blender'], FORMATS);
  return asJob(`kontrola ${inside(p, path)}`, signal, (stop) => blender({ mode: 'check', project: p.dir, out: outDir(p), path, print: !!a.print }, 240, stop, async (r) => {
    if (!r.ok) failure(r);
    const seen = r.glb ? await look(p, r.glb, stop) : null, glb = extname(path).toLowerCase() === '.glb', bad = sorted([...(r.printing?.issues ?? []), ...(r.audit?.issues ?? []), ...(seen ? glbIssues(seen.web, glb ? seen.bytes : 0, seen.r) : [])]);
    const o = r.audit?.objects ?? [], w = seen?.web, t = r.printing, text = [[`MODEL ${status(bad)}`, inside(p, path), fileSize((await stat(path)).size), `objektů ${o.length}`, `${r.audit?.triangles ?? 0} trojúhelníků`, dims(r.size)].join(' | '), ...lines(bad),
      `Díly: ${cut(o.slice(0, 12).map((x) => `${x.name} (${x.tris})`).join(', '), 500)}${o.length > 12 ? ` a dalších ${o.length - 12}` : ''}. Materiálů ${new Set(o.map((x) => x.materials)).size > 1 || (o[0]?.materials ?? 0) > 1 ? 'víc' : o[0]?.materials ?? 0}, textur ${w?.textures.length ?? 0}${w?.textures.length ? ` (největší ${Math.max(...w.textures.flat())} px)` : ''}, UV ${o.every((x) => x.uv) ? 'má' : 'chybí'}.`,
      ...(w?.clips.length ? [`Animace: ${cut(w.clips.join(', '), 300)}.`] : []), ...(t ? [`Tisk: ${t.size_mm.join(' × ')} mm, objem ${t.volume_cm3} cm³, těles ${t.bodies}${t.wall_mm ? `, nejtenčí změřená stěna ${t.wall_mm} mm` : ''}.`] : []),
      ...(seen?.r.sheet ? [`[obrázek: model ze čtyř stran, pro měřítko ${w?.ref ?? 'nic'}]`] : []),
      `NEXT: ${!bad.length ? (t ? 'model jde vytisknout. STL uloží process_model action="convert" format="stl", potom napiš uživateli rozměry v mm a jak ho položit.' : 'model je v pořádku, porovnej obrázek se zadáním.') : 'oprav bod 1 ve skriptu, nebo přes process_model, když skript nemáš, a zkontroluj znovu.'}`].join('\n');
    return { text, ...(seen?.r.sheet ? { image: seen.r.sheet } : {}) };
  }));
}

// ---------- process_model ----------
export const ACTIONS = ['lowpoly', 'unwrap', 'bake', 'compress', 'convert'] as const;
export async function processModel(p: Project, a: any, signal?: AbortSignal): Promise<Result> {
  const path = await fileIn(p, a.path, ['out', 'assets', 'blender'], FORMATS), action = a.action as Order['mode'], high = a.high ? await fileIn(p, a.high, ['out', 'assets', 'blender'], FORMATS) : undefined;
  if (a.high && action !== 'bake') throw new Problem('BAD_PARAM', 'high patří jen k action="bake".', 'Je to podrobný model, ze kterého se detail přenese na path.');
  if (a.format && action !== 'convert') throw new Problem('BAD_PARAM', 'format patří jen k action="convert".', 'Ostatní úpravy ukládají vždy GLB.');
  if (a.triangles !== undefined && !(a.triangles >= 12)) throw new Problem('BAD_PARAM', 'triangles musí být aspoň 12.', 'Rekvizita 500–2000, hlavní věc 5000–20000.');
  const size = a.texture_size; if (size !== undefined && ![256, 512, 1024, 2048, 4096].includes(size)) throw new Problem('BAD_PARAM', `texture_size nemůže být ${size}.`, 'Vyber: 256, 512, 1024, 2048, 4096.');
  const name = basename(path, extname(path)), ext = action === 'convert' ? `.${a.format ?? 'glb'}` : '.glb', folder = dirname(path) === join(p.dir, 'blender') ? outDir(p) : dirname(path);
  const target = join(folder, action !== 'convert' ? `${name.replace(/\.(lowpoly|unwrap|bake|compress)$/, '')}.${action}.glb` : existsSync(join(folder, name + ext)) ? `${name}.convert${ext}` : name + ext);
  if (target === path || target === high) throw new Problem('BAD_PARAM', `Výsledek by přepsal ${inside(p, path)}.`, 'Použij jako path původní soubor.');
  return asJob(`${action} ${inside(p, path)}`, signal, (stop) => blender({ mode: action, project: p.dir, out: folder, path, high, target, triangles: a.triangles, texture_size: size }, 1200, stop, async (r) => {
    if (!r.ok) failure(r);
    const seen = r.glb ? await look(p, r.glb, stop) : null, broken = seen?.r.issues.filter((i) => i.level === 'error') ?? [];
    if (broken.length && ext === '.glb') throw new Problem('MODEL_FAILED', `Výsledek ve webu nefunguje: ${cut(broken[0]!.text, 300)}`, 'Nic se neuložilo, původní soubor je beze změny.');
    await mkdir(folder, { recursive: true }); await copyFile(r.target!, target + '.tmp'); await rename(target + '.tmp', target);
    const before = (await stat(path)).size, after = (await stat(target)).size, bad = sorted(r.audit?.issues ?? []).filter((i) => i.code !== 'NOT_BAKED' || action === 'convert');
    const text = [`Uloženo: ${inside(p, target)} (${fileSize(after)}, původní ${fileSize(before)}). Trojúhelníků ${r.before} → ${r.audit?.triangles}, ${dims(r.size)}. Trvalo ${r.seconds} s, původní soubor zůstal.`, ...lines(bad), ...(r.notes?.length ? [`Poznámka: ${cut([...new Set(r.notes)].join('; '), 600)}.`] : []),
      ...(seen?.r.sheet ? [`[obrázek: výsledek ze čtyř stran, pro měřítko ${seen.web?.ref ?? 'nic'}]`] : []),
      `NEXT: ${ext === '.stl' ? `check_model path="${inside(p, target)}" print=true.` : action === 'lowpoly' ? 'porovnej obrázek s původním tvarem. Když zmizel detail, dej víc trojúhelníků nebo action="bake" z původního souboru.' : action === 'bake' ? 'prohlédni obrázek: černé nebo cizí skvrny řeší karta "uv-a-peceni".' : 'použij nový soubor, nebo ho předej uživateli.'}`].join('\n');
    return { text, ...(seen?.r.sheet ? { image: seen.r.sheet } : {}) };
  }));
}
