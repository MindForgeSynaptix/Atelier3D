// Zkouška jednoho dílu: postaví ho na podlahu vedle postavy, ověří pravidla dílu a krajní hodnoty parametrů.
import type { Issue, Inspection } from './preview.ts';
import type { Part } from './parts.ts';

export type PartReport = { size: number[]; bottom: number; meshes: number; triangles: number; ref: string; tested: number };

/** Běží ve stránce. Vlastní stavbu dělá stejné jádro jako ve scéně, takže se díl zkouší tak, jak se použije. */
async function studio(name: string, params: any, land: '' | 'on' | 'under', surface: boolean) {
  const path = './src/runtime.js', { buildScene, seeded } = await import(new URL(path, document.baseURI).href);
  const ground = { id: 'zem', part: 'terrain', at: [0, land === 'on' ? 0 : -1, 0], params: { radius: 12, height: 0, edge: 0 } }, onLand = !!land; // porost a cesta na zemi, voda a kouř nad ní
  const a = await buildScene({ title: name, light: 'studio', items: [...(onLand ? [ground] : []), { id: name, part: name, params, ...(land === 'on' ? { on: 'zem' } : {}) }] }, document.body);
  const { THREE, scene, camera, controls } = a, issues: any[] = [], add = (level: string, code: string, text: string, hint: string) => issues.push({ level, code, text, hint });
  const part = await import(new URL(`./parts/${name}.js`, document.baseURI).href), object = scene.getObjectByName(name), schema = part.meta.params, r3 = (v: number) => Math.round(v * 1000) / 1000;
  a.part = { issues, size: [0, 0, 0], bottom: 0, meshes: 0, triangles: 0, ref: '', tested: 0 };
  if (!object) return;

  scene.background = new THREE.Color('#8b939b');
  // paprsky, záře a kouř se do rozměru nepočítají, jinak by díl na obrázku zmizel
  const box = new THREE.Box3(), solid = (o: any) => o.isMesh && ![o.material].flat().every((m: any) => m.transparent && !m.depthWrite);
  object.updateMatrixWorld(true); object.traverseVisible((o: any) => { if (!solid(o)) return; if (o.isInstancedMesh) { o.computeBoundingBox(); box.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); } else { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
  if (box.isEmpty()) box.setFromObject(object); if (box.isEmpty()) box.set(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 2, 1));
  if (box.getSize(new THREE.Vector3()).length() > 400) box.intersect(new THREE.Box3(new THREE.Vector3(-12, -3, -12), new THREE.Vector3(12, 9, 12))); // hladina bez konce
  const size = box.getSize(new THREE.Vector3()), middle = box.getCenter(new THREE.Vector3()), tall = Math.max(size.x, size.y, size.z);
  // ---------- měřítko a pohled ----------
  const helper = (o: any) => { o.userData.helper = true; o.traverse((x: any) => { if (x.isMesh) x.castShadow = x.receiveShadow = true; }); scene.add(o); return o; };
  if (!onLand) { const floor = new THREE.Mesh(new THREE.CylinderGeometry(tall * 1.8, tall * 1.8, 0.02, 64), new THREE.MeshStandardMaterial({ color: '#83898f', roughness: 0.95 })); floor.position.y = -0.01; floor.name = 'podlaha'; floor.receiveShadow = true; scene.add(floor); }
  const grey = new THREE.MeshStandardMaterial({ color: '#4d6f96', roughness: 0.9 }), gauge = new THREE.Group(), person = tall > 1;
  if (person) { const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.06, 6, 16), grey), head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), grey); body.position.y = 0.73; head.position.y = 1.62; gauge.add(body, head); }
  else { const cube = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), grey); cube.position.y = 0.05; gauge.add(cube); }
  gauge.position.set(box.max.x + (person ? 0.5 : 0.12), 0, middle.z); helper(gauge);
  const ball = box.clone().expandByObject(gauge).getBoundingSphere(new THREE.Sphere());
  controls.maxDistance = Infinity; controls.target.copy(ball.center); camera.position.copy(ball.center).addScaledVector(new THREE.Vector3(0.6, 0.4, 1).normalize(), (ball.radius / Math.sin((camera.fov * Math.PI) / 360)) * 0.95); controls.update();

  // ---------- pravidla dílu ----------
  let meshes = 0, unnamed = 0, triangles = 0;
  object.traverse((o: any) => { if (o.isMesh) { meshes++; if (!o.name) unnamed++; triangles += ((o.geometry.index ?? o.geometry.attributes.position).count / 3) * (o.count ?? 1); } });
  Object.assign(a.part, { size: size.toArray().map(r3), bottom: r3(box.min.y), meshes, triangles: Math.round(triangles), ref: person ? 'postava 1,75 m' : 'kostka 10 cm' });
  const read = new Set<string>(); // co díl při stavbě a pohybu opravdu četl
  const make = (p: any) => {
    const full: any = {}; for (const k in schema) full[k] = p[k] ?? params?.[k] ?? schema[k].default;
    const shared = { scene: new THREE.Scene(), season: 'summer' }, made = part.create(THREE, new Proxy(full, { get: (o, k) => { read.add(String(k)); return o[k]; } }), seeded(7), { ...shared, shared, id: name });
    made?.update?.(1.3, 0.016);
    return made?.isObject3D ? made : made?.object?.isObject3D ? made.object : null;
  };
  const print = (o: any) => { // otisk tvaru a barev: podle něj se pozná, jestli parametr něco dělá
    o.updateMatrixWorld(true); let h = 0; const mix = (v: number) => { h = (Math.imul(h, 31) + Math.round(v * 1e4)) | 0; }; let bad = false, n = 0;
    o.traverse((x: any) => { mix(x.visible ? 1 : 2); for (const v of x.matrixWorld.elements) { mix(v); if (!Number.isFinite(v)) bad = true; } if (x.isLight) { mix(x.intensity); mix(x.distance ?? 0); } if (!x.geometry) return; n++; if (x.isInstancedMesh) { mix(x.count); for (const v of x.instanceMatrix.array) mix(v); }
      const p = x.geometry.attributes.position?.array ?? []; mix(p.length); for (const v of p) { mix(v); if (!Number.isFinite(v)) bad = true; } for (const m of [x.material].flat()) if (m) { if (m.color) mix(m.color.getHex()); if (m.emissive) mix(m.emissive.getHex()); for (const k of ['roughness', 'metalness', 'opacity', 'emissiveIntensity', 'transmission']) if (typeof m[k] === 'number') mix(m[k]); } });
    const b = new THREE.Box3().setFromObject(o); return { h, bad, empty: !n || b.isEmpty() };
  };
  const plain = !onLand && !surface && !part.meta.noShadow, h = size.y;
  if (plain && box.min.y > Math.max(0.02, h * 0.03)) add('warning', 'NOT_ON_GROUND', `${name}: nejnižší bod je ${r3(box.min.y)} m nad nulou, na zemi by se vznášel.`, `Posuň všechno o ${r3(box.min.y)} níž: počátek dílu patří dolů doprostřed.`);
  if (plain && box.min.y < -Math.max(0.05, h * 0.25)) add('warning', 'BELOW_GROUND', `${name}: ${r3(-box.min.y)} m z výšky ${r3(h)} m je pod nulou, v zemi by zmizelo.`, `Posuň všechno o ${r3(-box.min.y)} výš: y = 0 je zem.`);
  if (plain && (Math.abs(middle.x) > Math.max(0.05, size.x * 0.35) || Math.abs(middle.z) > Math.max(0.05, size.z * 0.35))) add('warning', 'OFF_CENTER', `${name}: střed je v [${r3(middle.x)}, ${r3(middle.z)}] místo [0, 0], ve scéně by stál jinde, než řekne „at“.`, 'Posuň díl tak, aby měl střed nad počátkem.');
  if (unnamed && meshes > 1) add('info', 'UNNAMED', `${name}: ${unnamed} z ${meshes} sítí nemá jméno.`, 'Dej jim mesh.name, kontrola pak umí říct, která část se vznáší.');

  // ---------- opakovatelnost a krajní hodnoty ----------
  const safe = (p: any): any => { try { const o = make(p); a.part.tested++; return o ? print(o) : { skip: true }; } catch (e: any) { const at = /\/(parts\/[a-z0-9-]+\.js)[^:]*:(\d+)/.exec(e?.stack ?? ''); return { error: `${e?.message ?? e}${at ? ` (${at[1]}:${at[2]})` : ''}` }; } };
  const base = safe({}); if (base.skip) return;
  if (base.error) return add('error', 'PART_ERROR', `${name}: samostatná stavba spadla: ${base.error}`, 'Oprav uvedený řádek.');
  if (safe({}).h !== base.h) add('warning', 'NOT_REPEATABLE', `${name}: se stejným semínkem vyjde pokaždé jinak, po každém načtení bude scéna vypadat jinak.`, 'Místo Math.random() použij rng(), třetí parametr create.');
  const numbers = Object.keys(schema).filter((k) => typeof schema[k].default === 'number'), wrong: string[] = [], dead: string[] = [];
  const t0 = performance.now(), judge = (label: string, r: any) => { const why = r.error ?? (r.bad ? 'v bodech je NaN' : r.empty ? 'nic nevznikne' : ''); if (why) wrong.push(`${label}: ${why}`); };
  for (const k of numbers) {
    const d = schema[k]; if (d.min === undefined || d.max === undefined) { add('warning', 'NO_RANGE', `${name}: parametr „${k}“ nemá min a max.`, `Doplň do meta třeba ${k}: { default: ${d.default}, min: …, max: … }.`); continue; }
    if (performance.now() - t0 > 8000) break;
    const low = safe({ [k]: d.min }), high = safe({ [k]: d.max }); judge(`${k}=${d.min}`, low); judge(`${k}=${d.max}`, high);
    if (low.h === base.h && high.h === base.h && !low.error && !read.has(k)) dead.push(k);
  }
  const ranged = numbers.filter((k) => schema[k].min !== undefined && schema[k].max !== undefined);
  if (ranged.length > 1 && !wrong.length) for (const side of ['min', 'max']) judge(`všechno na ${side}`, safe(Object.fromEntries(ranged.map((k) => [k, schema[k][side]]))));
  if (wrong.length) add('error', 'PARAM_BREAKS', `${name} se rozbije na kraji rozsahu: ${wrong.slice(0, 3).join('; ')}.`, 'Ošetři tu hodnotu v create, nebo zmenši min a max v meta.');
  if (dead.length) add('warning', 'PARAM_DEAD', `${name}: ${dead.map((k) => `„${k}“`).join(', ')} nic nemění.`, 'Použij p.<jméno> při stavbě, nebo parametr z meta smaž.');
}

export function studioPage(part: Part, params: any, land: '' | 'on' | 'under'): string {
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>${part.name}</title><style>body{margin:0;overflow:hidden;background:#d9dcdf}canvas{display:block}</style>
<script type="importmap">{"imports":{"three":"./vendor/three/build/three.module.js","three/addons/":"./vendor/three/examples/jsm/"}}</script></head><body><script type="module">
const studio = ${studio};
try { await studio(${JSON.stringify(part.name)}, ${JSON.stringify(params).replaceAll('<', '\\u003c')}, ${JSON.stringify(land)}, ${part.surface}); } catch (e) { console.error(/^[A-Z][A-Z_]{3,}: /.test(e.message) ? e.message : e); }
</script></body></html>`;
}

export function reportPart(p: Part, r: Inspection, got: PartReport | null, own: Issue[], cut: (t: string, n: number) => string): string {
  const drop = new Set(['PURE_COLORS', 'HARD_EDGES', 'TOO_BRIGHT', 'TOO_DARK', 'OVEREXPOSED', 'FLAT_IMAGE', 'TOO_SMALL', 'OUT_OF_FRAME', 'CAMERA_INSIDE', 'CAMERA_AWAY', 'FAR_CLIP']); // to hodnotí scénu, ne díl
  const all = [...own, ...r.issues.filter((i) => !drop.has(i.code))], list = all.filter((i) => i.level !== 'info'), bad = list.some((i) => i.level === 'error');
  list.sort((a, b) => Number(b.level === 'error') - Number(a.level === 'error'));
  const out = [[`PART ${p.name}`, bad ? 'BROKEN' : list.length ? 'FIX' : 'OK', ...(got?.meshes ? [`${got.size.map((v) => +v.toFixed(2)).join(' × ')} m (šířka × výška × hloubka)`, `${got.meshes} sítí`, ...(got.triangles ? [`${got.triangles} trojúhelníků`] : [])] : [])].join(' | ')];
  list.slice(0, 3).forEach((i, k) => out.push(`${k + 1}. ${i.code}: ${cut(i.text, 420)}${i.hint ? `\n   → ${cut(i.hint, 300)}` : ''}`));
  if (list.length > 3) out.push(`(+${list.length - 3} dalších: ${[...new Set(list.slice(3).map((i) => i.code))].join(', ')})`);
  const info = all.filter((i) => i.level === 'info' && i.code === 'UNNAMED'); if (info.length) out.push(`Poznámka: ${info[0]!.text} ${info[0]!.hint}`);
  if (got) out.push(`${got.tested > 2 ? `Postaveno ${got.tested}× s různými hodnotami. ` : ''}Vedle dílu stojí pro měřítko ${got.ref}.`);
  if (r.shots.length) out.push('[obrázek: díl ze čtyř stran]');
  out.push(list.length ? `NEXT: oprav parts/${p.name}.js a zavolej preview_part znovu.` : `NEXT: porovnej obrázek se zadáním: tvar, poměry, barvy, drobnosti. Pak díl přidej přes update_scene ("part": "${p.name}").`);
  return out.join('\n');
}
