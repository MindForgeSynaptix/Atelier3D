// Nástroje MCP. Popisy jsou anglicky a krátké, malý model je má v kontextu pořád.
import { readFile, realpath, rename, rm, stat, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { lintPath } from '../nastroje/lint.mjs';
import { bundle, fileSize } from './bundle.ts';
import { awaitJob, findJob } from './jobs.ts';
import { ACTIONS, FORMATS, checkModel, fileIn, look, processModel, runScript } from './model.ts';
import { download, search } from './assets.ts';
import { ask, close, open, type Reply } from './live.ts';
import { TEXTURE_KINDS, draw, preview, saveMaps } from './textures.ts';
import { findCard } from './cards.ts';
import { glbFrom, type Glb } from './glb.ts';
import { borrow, keepPart, loadLibrary } from './library.ts';
import { describeParts, loadParts, needPart } from './parts.ts';
import { provide } from './libraries.ts';
import { inspect, type Inspection, type Shot } from './preview.ts';
import { Problem, nearest } from './problem.ts';
import { checkPanda, command, isPanda } from './panda.ts';
import { FROM_NET, build, isReact, origin } from './react.ts';
import { ENGINES, TEMPLATES, codeFiles, folderName, here, home, locked, openProject, readScene, readState, restore, saveScene, saveState, snapshot, startProject, versionDir, versions, type Engine, type Project, type Template } from './project.ts';
import { compose, cut, difference, type Finding } from './report.ts';
import { LIGHTS, SEASONS, applyPatch } from './scene.ts';
import { publish, withPage } from './serve.ts';
import { reportPart, studioPage, type PartReport } from './studio.ts';
import { describeSystems, loadSystems } from './systems.ts';
import { findThings, listThings } from './things.ts';

export type Result = { text: string; image?: Buffer };
type Tool = { name: string; description: string; schema: any; run: (a: any, signal?: AbortSignal) => Promise<Result> };
const str = (description: string, more = {}) => ({ type: 'string', description, ...more }), triple = (description: string) => ({ type: 'array', items: { type: 'number' }, description });
const PROJECT = str('Name or folder. Omit = last one.');

/** Three.js má projekt u sebe. Ostatní knihovny smí vzít jen odsud a v přesně dané verzi, jiný internet kontrola nepustí. */
/** ATELIER_BEZ_SITE je jen pro zkoušky: neprojde nic z internetu. */
export const allowed = (url: string) => process.env.ATELIER_BEZ_SITE !== '1' && ((FROM_NET && url.startsWith('https://esm.sh/')) || /^https:\/\/cdn\.jsdelivr\.net\/npm\/(@[\w.-]+\/)?[\w.-]+@\d+\.\d+\.\d+\/[^?#]*$/.test(url));

const START: Record<Template, (d: string) => string> = {
  scene: (d) => `Měň ${d}/scene.json jen přes update_scene, vlastní díly piš do ${d}/parts/<jméno>.js. Soubory index.html a src/ neměň.
Světlo: ${LIGHTS.join(', ')} (golden = podvečer, dawn = rozbřesk). Období: ${SEASONS.join(', ')}.
Ve scéně je zatím jen terén „zem“. Přírodu nepiš, je hotová: part "biome" je celá krajina (les, louka, poušť…), part "thing" jedna z 1200 věcí (nábytek, domy, auta, zvířata, lidé, jídlo…), "herd" zvířata v pohybu, "effect" vodopád a jiné jevy.
NEXT: list_parts, potom get_card query="vlastni-dil" a napiš hlavní věc jako vlastní díl, vyzkoušej ho přes preview_part. Okolí přidej přes update_scene a zavolej check_scene.`,
  object: (d) => `Piš do ${d}/index.html na místo řádku „// … objekty …“. Světlo, stíny a kamera už fungují. Pohyb přidej přes updates.push((t, dt) => { … }), směr kamery měň přes controls.target.
Povrchy: surface(THREE, druh, { color, size: [šířka, výška] }), druhy wood, stone, brick, tiles, plaster, concrete, marble, roof, cobble, asphalt, soil, sand, gravel, mud, grass, moss, snow, ice, metal, rust, fabric, bark. Složky src/ a things/ neměň.
NEXT: get_card query="interier" (místnost) nebo jiný nejbližší recept, piš po částech a po každé zavolej check_scene.`,
  game: (d) => `Hru piš do ${d}/index.html na místo řádku „// … hra …“. Hráč, kamera, nepřátelé, zbraně, předměty, dveře, rozhraní, zvuk, počasí, příroda, rozhovory, úkoly, auta i ukládání jsou hotové, zapne je game.setup({ player: {}, enemies: {}, hud: {} }). Složky src/, systems/ a things/ neměň. Hraje se směrem k −z.
NEXT: list_parts ukáže hotové systémy, get_card query="hra-ze-systemu" celou ukázku. Hra bez postavy (hod, běh, bludiště): get_card query="hra-hazeni". Piš po částech a po každé zavolej check_scene.`,
  model: (d) => `Skript piš do ${d}/blender/model.py, je v něm malá ukázka. Tvary: at.box, at.lathe (kulaté), at.tube (trubka, drát), at.mesh, řez a spojení at.boolean. Metry, osa Z nahoru, předek na −Y, počátek dole uprostřed. Knihovnu atelier_bl.py neměň.
Výsledky se ukládají do ${d}/out.
NEXT: get_card query="blender-predmet", napiš velké tvary a zavolej run_blender. Hrany a detaily přidej, až když tvar sedí.`,
};

const OTHER: Record<Exclude<Engine, 'three'>, string> = {
  babylon: 'Babylon.js. Věci přidávej na místo řádku „// … objekty …“. Světlo, stíny, prostředí a kamera fungují. Nový předmět dej i do shadows.addShadowCaster(mesh).',
  playcanvas: 'PlayCanvas. Věci přidávej na místo řádku „// … objekty …“ jako entity do app.root. Světlo, stíny, prostředí a kamera fungují. Po změně materiálu volej mat.update().',
  aframe: 'A-Frame. Věci přidávej do <a-scene> na místo řádku „… objekty …“, chování piš jako komponentu nad <a-scene>. V náhlavní soupravě se do scény vstoupí tlačítkem vpravo dole.',
  react: 'React Three Fiber v TypeScriptu. Věci přidávej do src/App.tsx do <Canvas>, větší jako vlastní soubor src/Jmeno.tsx. Světlo, stíny, prostředí a kamera fungují. Komponentu Report nech, hlásí scénu kontrole. Balíčky jsou react, three, @react-three/fiber, @react-three/drei a zustand; nic neinstaluj, překlad udělá check_scene.',
  panda: 'Panda3D v Pythonu, osa Z nahoru, Y dopředu. Skript spouštíš ty svým příkazem, check_scene ti ho napíše a potom ohodnotí snímek.',
  cesium: 'CesiumJS, zeměkoule bez účtu a klíče. Věci přidávej na místo řádku „// … objekty …“. Poloha je vždy délka, šířka, výška: Cesium.Cartesian3.fromDegrees(14.42, 50.09, 0).',
};

export const tools: Tool[] = [
  {
    name: 'start_project',
    description: 'Create a new 3D project from a working template. scene = landscape or outdoor place built from parts; object = room, table, thing up close, custom motion; game = playable game; model = one 3D model made in Blender (GLB, 3D print). Call once at the beginning.',
    schema: { type: 'object', required: ['name'], properties: { name: str('Short project name, also the page title.'), template: str('Default: scene.', { enum: TEMPLATES }), engine: str('Default three. Another only if the user asks for it.', { enum: ['three', ...Object.keys(ENGINES)] }), folder: str('Full path of the folder for the project; in an empty one index.html lands directly there. Omit to get a new subfolder in the default place.') } },
    async run(a) {
      const p = await startProject(a.name, a.template, a.folder, a.engine), d = here(p.dir); await provide(p.dir);
      if (p.engine !== 'three') return { text: `Projekt „${p.name}“ je založený ${d === '.' ? 'přímo v pracovní složce' : `ve složce ${d}`}. Piš do ${d}/${p.engine === 'react' ? 'src/App.tsx' : p.engine === 'panda' ? 'main.py' : 'index.html'}, engine je ${OTHER[p.engine]}\nTři sudy (assets/sud.glb) jsou jen ukázka, že modely a stíny fungují. Smaž je, až budeš mít vlastní věci. Díly a systémy z list_parts jsou jen pro three.js, tady je nepoužívej.${a.template && a.template !== 'object' ? ' Šablona je pro tenhle engine jen jedna.' : ''}${p.engine === 'panda' ? `\nKoule, válec, kužel a kvádr jsou hotové v atelier_panda.py, vlastní nepiš.\nSpuštění v PowerShellu ve složce projektu, nic neinstaluj: ${command()} --snimek nahled.png` : ''}\nNEXT: get_card query="${ENGINES[p.engine]}", napiš první velké tvary a zavolej check_scene.` };
      return { text: `Projekt „${p.name}“ je založený ${d === '.' ? 'přímo v pracovní složce' : `ve složce ${d}`}.\n${START[p.template as Template](d)}` };
    },
  },
  {
    name: 'get_card',
    description: 'Get a short how-to card: a recipe with working code, a rule (lighting, materials, detail, camera) or the meaning of an error code. Read one before writing code. Query by topic, card id or code, e.g. "osvetleni", "FLOATING".',
    schema: { type: 'object', required: ['query'], properties: { query: str('Topic, card id or error code. Czech words work best.') } },
    run: async (a) => ({ text: await findCard(a.query) }),
  },
  {
    name: 'list_parts',
    description: 'List what is ready-made. In a scene: terrain, water, whole landscapes and 1200 things (trees, furniture, houses, animals ...). In a game: systems (player, enemies, weapons, hud, doors, sound ...), use them, do not write your own. An exact name returns parameters, functions and an example.',
    schema: { type: 'object', properties: { query: str('Name or a word, e.g. "horse", "player". Omit for the catalogue.'), project: PROJECT } },
    async run(a) {
      const p = await openProject(a.project).catch((e) => { if (a.project) throw e; return undefined; }); if (p && p.engine !== 'three') return { text: `Projekt „${p.name}“ běží na jiném enginu než three.js. Hotové díly, věci a herní systémy jsou jen pro three.js, tady tvary stav sám.\nNEXT: get_card query="${ENGINES[p.engine]}".` };
      const systems = await loadSystems(p);
      if (p?.template === 'game' && !existsSync(join(p.dir, 'systems/game.js'))) return { text: `Projekt „${p.name}“ je ze starší verze a hotové herní systémy nemá. Dopiš ho jako dosud, nebo založ nový.\nNEXT: start_project template="game" s jiným jménem.` };
      if (p?.template === 'game' || (a.query && systems.some((s) => s.name === a.query.trim().toLowerCase()))) {
        const found = a.query && !systems.some((s) => s.name === a.query.trim().toLowerCase()) ? await findThings(a.query, true) : '';
        return { text: found ? `${found}\n\n${await describeSystems(systems, a.query)}` : await describeSystems(systems, a.query) };
      }
      const own = await loadParts(p), parts = [...own, ...(await loadLibrary()).filter((x) => !own.some((y) => y.name === x.name)).map((x) => ({ ...x, about: `${x.about} (z knihovny uživatele)` }))], name = String(a.query ?? '').trim().toLowerCase(), exact = parts.find((x) => x.name === name); if (exact) return { text: describeParts(parts, name) + (!exact.own && (['thing', 'biome', 'herd', 'effect'].includes(name)) ? `\n${listThings(name)}` : '') };
      const found = a.query ? await findThings(a.query, false) : ''; return { text: describeParts(parts, a.query, found) };
    },
  },
  {
    name: 'update_scene',
    description: 'Add, change or remove items in scene.json of a "scene" project, set light, season and camera. Same id changes only the given fields. A wrong call changes nothing. restore=N returns the whole project (any template) to the state of check N.',
    schema: { type: 'object', properties: {
      project: PROJECT,
      // llama.cpp pustí modelu jen vyjmenovaná pole, proto tu musí být všechna z ITEM (hlídá to test)
      set: { type: 'array', description: 'Example: {"id":"les","part":"pine","on":"zem","params":{"height":5},"scatter":{"count":40,"gap":2,"avoid":[[0,0,6]]}}', items: { type: 'object', required: ['id'], properties: {
        id: { type: 'string' }, part: str('From list_parts or your own file.'), on: str('Id of the terrain it stands on.'), at: triple('[x,z] with "on", otherwise [x,y,z].'), params: { type: 'object', description: 'Parameters of the part.' },
        scatter: { type: 'object', description: 'Many copies around "at": count, gap, inside (radius), avoid [[x,z,r]], seed, height, slope.' }, rotate: { type: 'number', description: 'Degrees.' }, scale: { type: 'number' }, sink: { type: 'number', description: 'Metres into the ground.' }, seed: { type: 'integer' }, float: { type: 'boolean', description: 'true = hangs in the air on purpose.' } } } },
      remove: { type: 'array', items: { type: 'string' }, description: 'Ids to remove.' },
      light: str('Mood.', { enum: LIGHTS }), season: str('Colours of ground and trees.', { enum: SEASONS }),
      camera: { type: 'object', description: '{"from":[x,y,z],"look":[x,y,z],"fov":40}. Omit to frame the scene automatically.', properties: { from: triple('Position.'), look: triple('Target.'), fov: { type: 'number' } } },
      title: str('Page title.'), fog: { type: 'object', description: '{"color":"#c4d9e8","near":3,"far":14}, near and far in scene radii.' }, bloom: { type: 'object', description: 'Glow of bright things: {"strength":0.4}.' },
      restore: { type: 'integer', description: 'Number of the check to return to. Use alone.' } } },
    async run(a) {
      const p = await openProject(a.project), { project: _, restore: back, ...patch } = a;
      return locked(p.dir, async () => {
        if (back !== undefined) {
          const saved = await restore(p.dir, back);
          return { text: `Vráceno na stav z kontroly ${back}.${saved !== back ? ` Stav před návratem je uložený jako verze ${saved}.` : ''}\nNEXT: zkus menší změnu a zavolej check_scene.` };
        }
        await borrow(p, (Array.isArray(patch.set) ? patch.set : []).map((i: any) => i?.part));
        const old = await readScene(p), was = JSON.stringify(old), r = applyPatch(old, patch, await loadParts(p));
        if (JSON.stringify(r.spec) === was) return { text: 'NIC SE NEZMĚNILO: přesně takhle už scéna je. Stejné volání neopakuj.\nNEXT: check_scene ukáže, jak vypadá. Chceš-li jiný výsledek, změň hodnoty.' };
        await saveScene(p.dir, r.spec);
        return { text: `Uloženo: ${r.summary}. Ve scéně teď je: ${r.spec.items.map((i: any) => i.id).join(', ').slice(0, 600)}.${r.notes.length ? `\nPoznámka: ${r.notes.slice(0, 6).join('; ')}` : ''}\nNEXT: check_scene.` };
      });
    },
  },
  {
    name: 'check_scene',
    description: 'Run the project in a hidden browser, save a version and return the status (OK, FIX, BROKEN), at most three things to fix and a picture with four views. Call after every change. motion = does it move right.',
    schema: { type: 'object', properties: {
      project: PROJECT, views: { type: 'integer', minimum: 1, maximum: 6, description: 'Views, default 4.' }, quick: { type: 'boolean', description: 'Only check the code, do not run it.' },
      focus: str('Id of an item (or object name) to see up close.'), point: triple('[x, y] in percent of picture width and height: what is there?'),
      motion: { type: 'boolean', description: 'Three pictures one second apart and what moved.' }, press: str('For motion: button text to click or key to hold ("Start", "ArrowRight").'), reference: str('Photo in the project folder, shown next to your scene.') } },
    async run(a, signal) {
      const p = await openProject(a.project);
      return locked(p.dir, () => check(p.dir, a, signal));
    },
  },
  {
    name: 'preview_part',
    description: 'Try one part of a scene project alone: builds it on a floor next to a 1.75 m person, tests every parameter at its minimum and maximum, checks the part rules and returns one picture from four sides. Call after writing or changing parts/<name>.js, before adding it to the scene.',
    schema: { type: 'object', required: ['part'], properties: { part: str('Part name, the file name in parts/ without .js.'), params: { type: 'object', description: 'Parameter values to show. Omit for the defaults.' }, project: PROJECT } },
    async run(a, signal) {
      const p = await openProject(a.project);
      return locked(p.dir, () => tryPart(p, a, signal));
    },
  },
  {
    name: 'make_texture',
    description: 'Paint a seamless texture set (color, roughness, normal PNG) into assets/. For Blender, other engines or print. In three.js use surface(...), it needs no files.',
    schema: { type: 'object', required: ['kind'], properties: { kind: str('Surface.', { enum: TEXTURE_KINDS }), color: str('Average colour, "#9a6a3e".'), color2: str('Colour of joints and cracks.'), size: { type: 'integer', description: '256, 512, 1024 (default) or 2048.' }, seed: { type: 'integer' }, name: str('File name, default kind.'), project: PROJECT } },
    run: async (a, signal) => texture(await openProject(a.project), a, signal),
  },
  {
    name: 'find_asset',
    description: 'Search free CC0 models, textures and skies on the internet (Poly Haven, ambientCG), or save one into assets/. First list_parts, download only when nothing there fits.',
    schema: { type: 'object', properties: { query: str('English words, e.g. "wooden crate".'), type: str('Default: model.', { enum: ['model', 'texture', 'hdri'] }), download: str('Id from the search result.'), resolution: str('Default: 1k.', { enum: ['1k', '2k', '4k'] }), project: PROJECT } },
    run: async (a, signal) => asset(a, signal),
  },
  {
    name: 'blender_live',
    description: 'Work in an open Blender window together with the user. open = show the window; run = one small step of Python, one undo; look = picture, objects and what the user changed; close = stop working, the window stays open. Only when the user wants to watch or edit by hand, otherwise run_blender.',
    schema: { type: 'object', required: ['action'], properties: { action: str('', { enum: ['open', 'run', 'look', 'close'] }), code: str('run: Python, bpy and at are imported, variables stay.'), label: str('run: two words for the undo list.'), file: str('open: .blend or .glb in the project.'), project: PROJECT } },
    run: async (a, signal) => live(await openProject(a.project), a, signal),
  },
  {
    name: 'export_project',
    description: 'Save the finished work as one file the user can open or share. html = the whole page in a single file, opens with a double click, works offline; app = folder for a website, installs on phone or desktop; glb = 3D model for Blender, whole scene or one item; part = keep your part for future projects, only if the user likes it. Checked before it is saved.',
    schema: { type: 'object', properties: { format: str('Default: html.', { enum: ['html', 'app', 'glb', 'part'] }), item: str('glb: one item, omit for the whole scene. part: part name.'), force: { type: 'boolean', description: 'Save even if the page has errors.' }, project: PROJECT } },
    async run(a, signal) {
      const p = await openProject(a.project);
      return locked(p.dir, () => save(p, a, signal));
    },
  },
  {
    name: 'run_blender',
    description: 'Run your Python script from the blender/ folder in Blender (no window), measure the model, return status, the exact line of an error and a picture from four sides. Works in every project, the saved GLB can be used in a scene.',
    schema: { type: 'object', properties: { script: str('File in blender/, default model.py.'), timeout_s: { type: 'integer', description: 'Default 300, at most 1800.' }, project: PROJECT } },
    run: async (a, signal) => runScript(await openProject(a.project), a, signal),
  },
  {
    name: 'check_model',
    description: 'Measure and show a 3D model file from the project: GLB, glTF, blend, FBX, OBJ, STL, PLY. Finds flipped normals, loose parts, missing UV, heavy textures.',
    schema: { type: 'object', required: ['path'], properties: { path: str('File in the project, e.g. "assets/chair.glb".'), print: { type: 'boolean', description: 'Also check for 3D printing: walls, overhangs, closed body, size in mm.' }, project: PROJECT } },
    run: async (a, signal) => checkModel(await openProject(a.project), a, signal),
  },
  {
    name: 'process_model',
    description: 'Change a model file, the original stays. lowpoly = fewer triangles; bake = detailed model to a simple one with textures (node materials become images); unwrap = new UV; compress = smaller textures; convert = to another format (STL in millimetres).',
    schema: { type: 'object', required: ['action', 'path'], properties: { action: str('What to do.', { enum: ACTIONS }), path: str('Model file in the project.'), triangles: { type: 'integer', description: 'Target for lowpoly and bake.' }, high: str('bake: detailed model when path is your own simple one.'), texture_size: { type: 'integer', description: '512, 1024 (default), 2048 or 4096.' }, format: str('convert: default glb.', { enum: ['glb', 'stl', 'obj', 'fbx'] }), project: PROJECT } },
    run: async (a, signal) => processModel(await openProject(a.project), a, signal),
  },
  {
    name: 'job_status',
    description: 'Wait for a long Blender job and get its result, or cancel it.',
    schema: { type: 'object', properties: { job_id: str('Omit for the last one.'), cancel: { type: 'boolean', description: 'Stop the job.' } } },
    async run(a) { const job = findJob(a.job_id); if (a.cancel) job.stop.abort(); return awaitJob(job, a.cancel ? 10 : 45); },
  },
];

async function check(dir: string, a: any, signal?: AbortSignal): Promise<Result> {
  const own = await openProject(dir); if (isPanda(own)) { const { n } = await snapshot(dir), r = await checkPanda(own, n), s = await readState(dir); await saveState(dir, { ...s, checks: [...s.checks.filter((c) => c.n !== n), { n, status: r.status, errors: r.errors, warnings: 0 }] }); return { text: r.text, ...(r.image ? { image: r.image } : {}) }; }
  if (!existsSync(join(dir, 'index.html'))) throw existsSync(join(dir, 'blender')) ? new Problem('PAGE_NOT_FOUND', 'Tohle je model pro Blender, stránku nemá.', 'Zkontroluje ho run_blender, hotový soubor check_model.') : new Problem('PAGE_NOT_FOUND', 'V projektu chybí index.html.', 'Vrať ho přes update_scene restore, nebo založ projekt znovu.');
  const point = a.point ? a.point.map(Number) : undefined;
  if (point && (point.length !== 2 || !point.every((v: number) => v >= 0 && v <= 100))) throw new Problem('BAD_PARAM', 'point musí být [x, y] v procentech 0–100.', 'Třeba [50, 25] = uprostřed, čtvrtina shora.');
  if (a.quick && (a.motion || a.press || a.reference)) throw new Problem('BAD_PARAM', 'quick scénu nespouští, s motion, press ani reference ho nespojuj.', 'Vynech quick.');
  const motion = !!(a.motion || a.press), reference = a.reference ? await picture(dir, a.reference) : undefined;
  const { n, fresh } = await snapshot(dir), found: Finding[] = [], out = versionDir(dir, n), url = await publish(dir), files = await codeFiles(dir);
  for (const i of (await Promise.all(files.map((f) => lintPath(join(dir, f)).catch(() => [])))).flat()) found.push({ level: i.level, code: i.code, text: i.text, hint: i.hint, file: `${relative(dir, i.file).replaceAll('\\', '/')}:${i.line}` });
  if (existsSync(join(dir, 'scene.json'))) try { JSON.parse(await readFile(join(dir, 'scene.json'), 'utf8')); } catch (e) { found.push({ level: 'error', code: 'BAD_JSON', text: `scene.json nejde přečíst: ${(e as Error).message}`, hint: 'Oprav závorky nebo čárku na tom místě a příště ho měň přes update_scene.' }); }
  const react = isReact(dir); if (react) found.push(...await build(dir));
  const broken = found.some((i) => ['BAD_JSON', 'BUILD_FAILED', 'UNKNOWN_PACKAGE'].includes(i.code));
  let r: Inspection | null = null;
  if (!a.quick && !broken) {
    await provide(dir); // model mohl přidat import, který projekt ještě nemá u sebe
    const page = await readFile(join(dir, 'index.html'), 'utf8');
    r = await inspect({ url, play: /kind:\s*['"]game['"]/.test(page) && !a.focus && !point && !motion, motion, press: a.press, reference, announces: /__atelier/.test(page) || existsSync(join(dir, 'src/runtime.js')), views: a.views, focus: a.focus, point, allow: allowed, sheet: true, wait: 20, signal });
    if (react) for (const i of r.issues) i.text = await origin(dir, i.text);
    for (const i of found) if (i.file && !react && !r.loaded.includes(i.file.replace(/:\d+$/, ''))) i.level = 'info'; // soubor, který stránka nepoužívá, nic nerozbíjí
    found.push(...r.issues);
    if (/^(Scéna|Hra|Document|)$/.test(r.title.trim())) found.push({ level: 'warning', code: 'DEFAULT_TITLE', text: `Stránka se jmenuje „${r.title}“.`, hint: 'Dej jí vlastní název: update_scene title, nebo <title> v index.html.' });
  }
  const rank = { error: 0, warning: 1, info: 2 }; found.sort((x, y) => rank[x.level] - rank[y.level]);
  const state = await readState(dir), units = r ? r.units.map((u) => ({ ...u, moving: r.moving.includes(u.name) })) : [], done = compose({ n, fresh, found, r, state, url, dir: here(dir), focus: a.focus, point, motion: motion ? a.press ?? true : undefined, reference: a.reference, changed: r && fresh ? await changes(dir, n, units) : '' });
  await mkdir(out, { recursive: true });
  await writeFile(join(out, 'report.json'), JSON.stringify({ check: n, status: done.row.status, issues: found, notes: r?.notes ?? [], stats: r?.stats ?? null, units, fps: r?.fps ?? null }, null, 2));
  if (r?.sheet) await writeFile(join(out, a.focus ? 'zblizka.jpg' : motion ? 'pohyb.jpg' : reference ? 'predloha.jpg' : 'pohledy.jpg'), r.sheet);
  if (r || broken) await saveState(dir, { checks: [...state.checks.filter((c) => c.n !== n), done.row], details: state.details || done.details, works: state.works || done.works });
  return { text: done.text, ...(r?.sheet ? { image: r.sheet } : {}) };
}

/** Předloha od uživatele: jen obrázek z projektu nebo pracovní složky. */
async function picture(dir: string, path: string): Promise<Shot> {
  for (const root of [dir, home()]) { const f = await realpath(resolve(root, path)).catch(() => null); if (!f || !(f + sep).toLowerCase().startsWith((await realpath(root)).toLowerCase() + sep)) continue;
    if ((await stat(f)).size > 20 << 20) throw new Problem('BAD_PARAM', 'Předloha má přes 20 MB.', 'Zmenši ji.');
    const png = await readFile(f), head = png.toString('latin1', 0, 12), mime = head.startsWith('\x89PNG') ? 'image/png' : head.startsWith('\xff\xd8\xff') ? 'image/jpeg' : head.startsWith('RIFF') && head.endsWith('WEBP') ? 'image/webp' : '';
    if (!mime) throw new Problem('BAD_FORMAT', `„${path}“ není PNG, JPG ani WebP.`, 'Ulož ji v jednom z těch formátů.');
    return { name: 'předloha', png, mime }; }
  throw new Problem('FILE_NOT_FOUND', `Předloha „${path}“ v projektu není.`, 'Ulož obrázek do složky projektu a napiš cestu odtamtud.');
}

/** Co je proti minulé kontrole jinak, i když se to v scene.json neměnilo. Oprava jedné věci často pohne druhou. */
async function changes(dir: string, n: number, units: any[]): Promise<string> {
  const read = (v: number, f: string) => readFile(join(versionDir(dir, v), f), 'utf8').then(JSON.parse).catch(() => null), before = (await versions(dir)).filter((v) => v < n);
  for (const v of before.slice(-3).reverse()) { const old = await read(v, 'report.json'); if (!old?.units?.length) continue;
    const [was, now] = await Promise.all([read(v, 'code/scene.json'), read(n, 'code/scene.json')]), meant = new Set<string>(); // co se měnilo úmyslně
    if (was && now) { const a = new Map((was.items ?? []).map((i: any) => [i.id, JSON.stringify(i)])), b = new Map((now.items ?? []).map((i: any) => [i.id, JSON.stringify(i)])); for (const k of new Set([...a.keys(), ...b.keys()])) if (a.get(k) !== b.get(k)) meant.add(String(k)); }
    return difference(old.units, units, meant, v); }
  return '';
}

async function tryPart(p: Project, a: any, signal?: AbortSignal): Promise<Result> {
  if (!existsSync(join(p.dir, 'parts')) || !existsSync(join(p.dir, 'src/runtime.js'))) throw new Problem('NO_PARTS', `Projekt „${p.name}“ není postavený z dílů.`, 'Tady stačí check_scene, zblízka s focus="jméno objektu".');
  const name = String(a.part).replace(/^parts\/|\.js$/g, ''), part = needPart(await loadParts(p), name, 'preview_part'), params = a.params ?? {};
  for (const k of Object.keys(params)) if (!(k in part.params)) throw new Problem('UNKNOWN_PARAM', `Díl „${name}“ nemá parametr „${k}“.`, `Umí: ${nearest(k, Object.keys(part.params), 12)}.`);
  const file = `parts/${name}.js`, code = await readFile(join(p.dir, file), 'utf8'), own = (await lintPath(join(p.dir, file)).catch(() => [])).map((i: any) => ({ level: i.level, code: i.code, text: `${file}:${i.line} ${i.text}`, hint: i.hint }));
  await provide(p.dir);
  let got: (PartReport & { issues: Finding[] }) | null = null;
  const land = part.surface ? '' : /\b(drape|place)\b\s*[:(,}]/.test(code) ? 'on' : /\bhelper\s*:\s*true/.test(code) ? 'under' : ''; // porost a cesty se bez povrchu postavit nedají
  const r = await withPage(p.dir, studioPage(part, params, land), (url) => inspect({ url, announces: true, views: 4, allow: allowed, sheet: true, wait: 25, signal, after: async (b) => { got = await b.eval('window.__atelier?.part ?? null'); } }));
  const report = got as (PartReport & { issues: Finding[] }) | null;
  return { text: reportPart(part, r, report, [...own, ...(report?.issues ?? [])], cut), ...(r.sheet ? { image: r.sheet } : {}) };
}

async function keep(p: Project, a: any, signal?: AbortSignal): Promise<Result> {
  if (!a.item) throw new Problem('BAD_PARAM', 'Chybí item, jméno dílu.', 'Třeba format="part", item="lampa".');
  const name = String(a.item).replace(/^parts\/|\.js$/g, ''), part = needPart(await loadParts(p), name, 'export_project'); if (!part.own) throw new Problem('BAD_NAME', `Díl „${name}“ je součást stavebnice, má ho každý projekt.`, 'Uložit jde jen vlastní díl.');
  const tried = await tryPart(p, { part: name }, signal); if (/^PART[^\n]*BROKEN/.test(tried.text) && !a.force) throw new Problem('NOT_READY', `Nic se neuložilo, díl nejde postavit bez chyby.\n${cut(tried.text, 900)}`, 'Oprav ho podle preview_part.');
  const { again, count } = await keepPart(p, part);
  return { text: `Díl „${name}“ je ${again ? 'v knihovně obnovený' : 'uložený v knihovně'}, dílů v ní: ${count}. V dalším projektu ho ukáže list_parts a přidá update_scene.\nNEXT: řekni uživateli, že si díl pamatuješ pro další projekty.`, ...(tried.image ? { image: tried.image } : {}) };
}

// ---------- textury, cizí soubory, živý Blender ----------
async function texture(p: Project, a: any, signal?: AbortSignal): Promise<Result> {
  const name = folderName(a.name ?? a.kind), m = await draw(a.kind, { size: a.size, seed: a.seed, color: a.color, color2: a.color2, signal }), files = await saveMaps(join(p.dir, 'assets'), name, m), at = (k: string) => `assets/${name}_${k}.png`;
  const use = p.template === 'model' ? `V Blenderu: uzel Image Texture, barva do Base Color, drsnost (Non-Color) do Roughness, normála (Non-Color) přes Normal Map do Normal.`
    : p.engine === 'babylon' ? `mat.baseTexture = new BABYLON.Texture('./${at('color')}', scene); mat.normalTexture = new BABYLON.Texture('./${at('normal')}', scene); uScale a vScale = rozměr plochy v metrech / ${m.tile}.`
    : p.engine === 'playcanvas' ? `diffuseMap (Asset type 'texture', data { srgb: true }), normalMap a glossMap s glossInvert = true; tiling = rozměr plochy v metrech / ${m.tile}; potom mat.update().`
    : p.engine === 'aframe' ? `material="src: ./${at('color')}; normalMap: ./${at('normal')}; roughnessMap: ./${at('rough')}; repeat: 3 3" (repeat = rozměr plochy v metrech / ${m.tile}).`
    : `map (colorSpace = THREE.SRGBColorSpace), roughnessMap s roughness 1, normalMap; wrapS = wrapT = THREE.RepeatWrapping, repeat = rozměr plochy v metrech / ${m.tile}. Bez souborů to samé umí surface(THREE, '${a.kind}').`;
  return { text: `Uloženo: ${files.map((f) => `${here(f.file)} (${fileSize(f.bytes)})`).join(', ')}. ${m.n} × ${m.n} bodů, jeden kus = ${m.tile} × ${m.tile} m, navazuje sám na sebe${m.seam > 1.3 ? ' (na okraji je vidět slabý šev)' : ''}.${m.metal ? ' Je to kov: metalness 1.' : ''}\n${use}\n[obrázek: čtyři kusy vedle sebe]\nNEXT: použij je a zkontroluj výsledek.`, image: preview(m) };
}

async function asset(a: any, signal?: AbortSignal): Promise<Result> {
  const kind = a.type ?? 'model', limit = signal ? AbortSignal.any([signal, AbortSignal.timeout(100000)]) : AbortSignal.timeout(100000);
  if (!a.download) {
    if (!a.query?.trim()) throw new Problem('BAD_PARAM', 'Chybí query nebo download.', 'Třeba query="wooden crate" type="model".');
    const hits = await search(a.query, kind, limit); if (!hits.length) return { text: `Na „${cut(a.query, 60)}“ nic není.\nNEXT: zkus obecnější anglické slovo, nebo věc vymodeluj sám.` };
    return { text: `${hits.map((h) => `${h.id}: ${h.name} (${h.from}${h.size ? `, ${h.size}` : ''}) ${h.tags.join(', ')}`).join('\n')}\nVše je zdarma pod CC0. Zatím se nic nestáhlo.\nNEXT: vyber nejbližší a zavolej find_asset type="${kind}" download="<id>".` };
  }
  const p = await openProject(a.project); return locked(p.dir, async () => {
    const g = await download(p.dir, String(a.download), kind, a.resolution ?? '1k', limit), main = g.files.find((f) => /\.(gltf|hdr)$/.test(f)), list = g.files.length ? g.files.join(', ') : `složka assets/${a.download}`;
    const next = kind === 'model' ? (p.template === 'scene' ? `NEXT: update_scene set {"id":"${folderName(a.download)}","part":"model","on":"zem","params":{"file":"${main}"}}, potom check_scene.` : `NEXT: načti ${main} (get_card query="nacitani-modelu") a zkontroluj scénu.`)
      : kind === 'hdri' ? 'NEXT: načti ji přes HDRLoader, mapping = THREE.EquirectangularReflectionMapping, a nastav scene.environment (get_card query="osvetleni").' : 'NEXT: barva má sRGB, normála a drsnost ne. Použij je a zkontroluj výsledek.';
    return { text: `${g.again ? 'Už v projektu je' : `Staženo z ${g.from} (${fileSize(g.bytes)}), obsah ověřený`}: ${cut(list, 700)}.\nLicence CC0, zapsaná v LICENCE.md.${g.from === 'Poly Haven' ? ' Uživateli zmiň zdroj: Powered by Poly Haven.' : ''}\n${next}` };
  });
}

async function live(p: Project, a: any, signal?: AbortSignal): Promise<Result> {
  const shown = (r: Reply) => (r.objects ?? []).filter((o) => o.type !== 'LIGHT' && o.type !== 'CAMERA'), things = (r: Reply) => `Ve scéně: ${shown(r).length ? cut(shown(r).slice(0, 30).map((o) => `${o.name} střed [${o.at.join(', ')}] ${o.size.map((v) => +v.toFixed(2)).join(' × ')} m`).join('; '), 1500) : 'nic'}.`, user = (r: Reply) => (r.user?.length ? [`Uživatel mezitím změnil: ${cut(r.user.join('; '), 700)}. Nech to tak, jak to má.`] : []);
  if (a.action === 'open') {
    const file = a.file ? await fileIn(p, a.file, ['out', 'assets', 'blender'], FORMATS.filter((f) => ['.blend', '.glb', '.gltf'].includes(f))) : undefined, { again } = await open(p, file, signal), r = await ask(p, 'look', {}, signal);
    return { text: `Blender ${again ? 'už je otevřený' : 'je otevřený'}. ${things(r)}\nMetry, osa Z nahoru, předek na −Y. Před každým krokem se uloží záloha do .atelier/zive.\nNEXT: řekni uživateli, že může upravovat ve stejném okně, a udělej první krok: action="run" code="deska = at.box('deska', (1, 0.6, 0.04), (0, 0, 0.7))".` };
  }
  if (a.action === 'close') { await close(p); return { text: 'Most je zavřený, okno Blenderu zůstalo otevřené.\nNEXT: připomeň uživateli, ať si práci uloží (Ctrl+S). Poslední stav je i v .atelier/zive/posledni.blend.' }; }
  if (a.action === 'run') {
    if (!a.code?.trim()) throw new Problem('BAD_PARAM', 'Chybí code.', "Třeba code=\"noha = at.box('noha', (0.05, 0.05, 0.7), (0.45, 0.25, 0.35))\".");
    const r = await ask(p, 'run', { code: a.code, label: String(a.label ?? 'krok').slice(0, 30) }, signal);
    return { text: [`KROK ${r.step} | ${r.changed?.length ? cut(r.changed.join('; '), 700) : 've scéně se nic nezměnilo'}`, ...user(r), ...(r.output ? [`Výpis: ${cut(r.output, 600)}`] : []), things(r), 'NEXT: další malý krok, po dvou až třech zavolej action="look". Vrátit krok jde přes Ctrl+Z v okně.'].join('\n') };
  }
  const r = await ask(p, 'look', {}, signal), image = r.glb ? (await look(p, r.glb, signal)).r.sheet : null;
  return { text: [`BLENDER ${r.file || 'neuložený soubor'} | režim ${r.mode}${r.selected?.length ? ` | vybráno: ${cut(r.selected.join(', '), 200)}` : ''}`, ...(user(r).length ? user(r) : ['Uživatel od minula nic nezměnil.']), things(r), ...(image ? ['[obrázek: scéna ze čtyř stran]'] : []), 'NEXT: porovnej s tím, co uživatel chce, a pokračuj action="run".'].join('\n'), ...(image ? { image } : {}) };
}

/** Vývoz vznikne nejdřív vedle, zkontroluje se a teprve pak dostane konečné jméno. Neúspěch starší vývoz nepřepíše. */
async function save(p: Project, a: any, signal?: AbortSignal): Promise<Result> {
  if (isPanda(p)) throw new Problem('PAGE_NOT_FOUND', 'Hra v Pythonu se do HTML nevyveze.', 'Předej uživateli složku projektu a příkaz na spuštění.');
  if (!existsSync(join(p.dir, 'index.html'))) throw new Problem('PAGE_NOT_FOUND', 'V projektu chybí index.html.', 'Vrať ho přes update_scene restore.');
  if (a.format === 'part') return keep(p, a, signal);
  if (a.item && a.format !== 'glb') throw new Problem('BAD_PARAM', 'item jde použít jen s format="glb".', 'HTML obsahuje vždy celý projekt.');
  if (isReact(p.dir)) { const bad = await build(p.dir); if (bad.length) throw new Problem('NOT_READY', `Nic se neuložilo, projekt nejde přeložit. ${bad[0]!.file}: ${cut(bad[0]!.text, 300)}`, 'Oprav to podle check_scene.'); }
  await provide(p.dir);
  const out = join(p.dir, 'out'), draft = join(p.dir, '.atelier', 'vyvoz.html'), size = (n: number) => fileSize(n); await mkdir(out, { recursive: true }); await mkdir(join(p.dir, '.atelier'), { recursive: true });
  const refuse = (r: Inspection) => { const e = r.issues.filter((i) => i.level === 'error'); if (e.length && !a.force) throw new Problem('NOT_READY', `Nic se neuložilo, stránka má chyby. ${e.slice(0, 2).map((i) => `${i.code}: ${cut(i.text, 300)}`).join(' ')}`, 'Oprav je podle check_scene a vyvez znovu. Nedodělanou verzi uloží force=true.'); return e.length; };
  if (a.format === 'glb') {
    let g: Glb | null = null, broken = 0;
    await inspect({ url: await publish(p.dir), announces: true, views: 1, allow: allowed, wait: 20, signal, after: async (b, r) => { broken = refuse(r); g = await glbFrom(b, a.item); } });
    const model = g as Glb | null; if (!model) throw new Problem('NOT_READY', 'Stránka se nerozběhla, není co vyvézt.', 'Zavolej check_scene.');
    const file = join(out, `${a.item ? folderName(a.item) : p.name}.glb`); await writeFile(file + '.tmp', model.data); await rename(file + '.tmp', file);
    return { text: `Uloženo: ${here(file)} (${size(model.data.length)}, ${model.meshes} sítí, ${model.triangles} trojúhelníků, ${model.size.map((v) => +v.toFixed(2)).join(' × ')} m). Načtení zpátky sedí.${broken ? ' Stránka má chyby, vyvezeno i tak.' : ''}\nV modelu nejsou světla, obloha ani pohyb.${model.lost.length ? ` Nepřeneslo se přesně: ${cut(model.lost.join(', '), 400)}.` : ''}\nNEXT: napiš uživateli, kde soubor je a že ho otevře třeba Blender (File → Import → glTF 2.0).` };
  }
  const b = await bundle(p.dir); await writeFile(draft, b.html);
  try {
    const r = await inspect({ url: pathToFileURL(draft).href, single: true, announces: /__atelier/.test(b.html), views: 1, allow: allowed, sheet: true, wait: 25, signal }), broken = refuse(r), file = join(out, `${p.name}.html`);
    if (a.format === 'app') {
      const dir = join(out, `${p.name}-aplikace`), title = r.title || p.name, safe = title.replace(/&(?:quot|#34|lt|gt|amp|#39);/g, ' ').replace(/[<>&"]/g, ' ').replace(/\s+/g, ' ').trim(), version = createHash('sha256').update(b.html).digest('hex').slice(0, 12); await mkdir(dir, { recursive: true });
      const page = b.html.replace('</head>', () => `<link rel="manifest" href="app.webmanifest">\n<link rel="icon" href="icon.svg">\n<meta name="theme-color" content="#10151d">\n<script>if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');</script>\n</head>`);
      const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#10151d"/><path d="M256 92 398 174v164L256 420 114 338V174Z" fill="#ffb547"/><path d="M256 92 398 174 256 256 114 174Z" fill="#ffd696"/><path d="M256 256v164L114 338V174Z" fill="#c97f24"/></svg>`;
      const files: Record<string, string> = { 'index.html': page, 'icon.svg': icon, 'app.webmanifest': JSON.stringify({ name: safe, short_name: safe.slice(0, 12), start_url: './', scope: './', display: 'fullscreen', background_color: '#10151d', theme_color: '#10151d', icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }] }, null, 1),
        'sw.js': `// Verze ${version}: po první návštěvě běží aplikace i bez internetu.\nconst CACHE = '${folderName(p.name)}-${version}', FILES = ['./', 'index.html', 'icon.svg', 'app.webmanifest'];\nself.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));\nself.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k !== CACHE && k.startsWith('${folderName(p.name)}-')).map((k) => caches.delete(k)))).then(() => self.clients.claim())));\nself.addEventListener('fetch', (e) => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r ?? fetch(e.request))); });\n` };
      for (const [n, t] of Object.entries(files)) { await writeFile(join(dir, n + '.tmp'), t); await rename(join(dir, n + '.tmp'), join(dir, n)); }
      return { text: `Uloženo: složka ${here(dir)} (${size(Buffer.byteLength(page))}, ${Object.keys(files).length} soubory, verze ${version}). Stránka vyzkoušená: ${broken ? `má chyb: ${broken}` : `běží, ${r.fps} fps`}.\nNEXT: napiš uživateli, že složku nahraje na web s adresou https (GitHub Pages, vlastní server). Pak ji prohlížeč nabídne nainstalovat a po první návštěvě běží i bez internetu. Otevřená z disku se nainstalovat nedá.`, ...(r.sheet ? { image: r.sheet } : {}) };
    }
    await rename(draft, file);
    return { text: `Uloženo: ${here(file)} (${size(Buffer.byteLength(b.html))}, uvnitř ${b.files} souborů). Vyzkoušeno otevřením ze souboru, bez serveru: ${broken ? `má chyb: ${broken}` : `běží, ${r.fps} fps`}.${b.online.length ? `\nPotřebuje internet, knihovny bere z ${b.online.join(', ')}.` : ' Internet nepotřebuje.'}\n[obrázek: vyvezená stránka]\nNEXT: napiš uživateli, kde soubor je a že ho otevře dvojklikem. Po další změně projektu ho vyvez znovu.`, ...(r.sheet ? { image: r.sheet } : {}) };
  } finally { await rm(draft, { force: true }); }
}

// ---------- ověření parametrů ----------
/** Drobné nepřesnosti malého modelu se srovnají, ostatní dostanou srozumitelnou odpověď. */
export function readArguments(tool: Tool, raw: any): any {
  const props = tool.schema.properties, a: any = {}, bad = (k: string, what: string) => { throw new Problem('BAD_PARAM', `${tool.name}: „${k}“ ${what}.`, props[k]?.description ?? `Umí: ${Object.keys(props).join(', ')}.`); };
  for (const [k, given] of Object.entries<any>(raw ?? {})) {
    const s = props[k]; let v = given;
    if (!s) throw new Problem('BAD_PARAM', `${tool.name} nemá parametr „${k}“.`, `Umí: ${nearest(k, Object.keys(props), 12)}.`);
    if (v === null && k !== 'camera' && k !== 'fog' && k !== 'bloom') continue;
    if (typeof v === 'string' && ['array', 'object'].includes(s.type)) try { v = JSON.parse(v); } catch { bad(k, 'není platný JSON'); }
    if (s.type === 'array' && !Array.isArray(v)) v = [v];
    if ((s.type === 'integer' || s.type === 'number') && typeof v === 'string' && v.trim()) v = Number(v);
    if (s.type === 'boolean' && typeof v === 'string') v = v === 'true' ? true : v === 'false' ? false : v;
    if (s.type === 'integer' && !Number.isInteger(v)) bad(k, 'musí být celé číslo');
    if (s.type === 'boolean' && typeof v !== 'boolean') bad(k, 'musí být true nebo false');
    if (s.type === 'string') { if (typeof v !== 'string') bad(k, 'musí být text'); if (!v.trim()) continue; if (s.enum && !s.enum.includes(v)) throw new Problem('BAD_PARAM', `${tool.name}: „${k}“ nemůže být „${v}“.`, `Vyber: ${s.enum.join(', ')}.`); }
    if (s.type === 'object' && v !== null && typeof v !== 'object' && v !== false && v !== true) bad(k, 'musí být objekt');
    a[k] = v;
  }
  for (const k of tool.schema.required ?? []) if (a[k] === undefined) bad(k, 'chybí');
  return a;
}

export { home };
