// Jádro stavebnice pro three.js. Model tenhle soubor NEMĚNÍ, upravuje scene.json a parts/*.js.
// Stará se o to, co malé modely nejčastěji pokazí: světla, stíny, prostředí pro kovy, barvy, kameru,
// posazení věcí na zem, rozmístění bez překryvů, instance a srozumitelné chyby.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { surface } from './surfaces.js';

// Vyladěná světla. sun = [výška, směr] ve stupních.
export const LIGHTS = {
  day:    { sun: [48, 35],  sunColor: '#fff4e0', sunPower: 4.4, sky: '#bcd9f2', ground: '#8a7a5c', fill: 0.5, env: 0.16, exposure: 0.42, fog: '#c4d9e8', turbidity: 2, rayleigh: 1.6 },
  golden: { sun: [14, 60],  sunColor: '#ffb873', sunPower: 4.2, sky: '#c9b8c4', ground: '#8a6248', fill: 0.42,  env: 0.24,  exposure: 0.72,  top: '#7f9cc4', fog: '#f0c490', seaFog: '#d3c5b8', turbidity: 6, rayleigh: 2.2 },
  // rozbřesk: údolí ještě v modravém stínu, vrcholky už svítí, u země mlha
  dawn:   { sun: [12, 118], sunColor: '#ffb287', sunPower: 5.2, sky: '#cfd8ee', ground: '#857d70', fill: 1.7, env: 0.7, exposure: 0.86, top: '#7fa0d2', middle: '#e6c6c8', glow: '#ffdca6', fog: '#f2d3c0', haze: [0.2, 3.6] },
  overcast: { sun: [60, 20], sunColor: '#e8eef4', sunPower: 1.1, sky: '#d3dbe2', ground: '#8f8f88', fill: 1.3, env: 0.7, exposure: 1.0, fog: '#cfd6db', background: '#cfd6db' },
  night:  { sun: [38, -40], sunColor: '#9db8ff', sunPower: 0.9, sky: '#2a3a5e', ground: '#14161d', fill: 0.5,  env: 0.12, exposure: 1.15, fog: '#0d1422', background: '#0d1422' },
  studio: { sun: [45, 40],  sunColor: '#ffffff', sunPower: 2.2, sky: '#ffffff', ground: '#777777', fill: 0.3,  env: 0.9,  exposure: 1.0,  background: '#d9dcdf' },
};

// Roční období mění výchozí barvy dílů. Barva zadaná v params má přednost.
export const SEASONS = {
  spring: { terrain: { low: '#8fae5c', mid: '#86a852' }, tree: { leaf: '#9dbb55', leaf2: '#e9c9d3' }, grass: { color: '#86ab4c', flowers: 3 } },
  summer: {},
  autumn: { terrain: { low: '#9a8650', mid: '#8f7d45' }, tree: { leaf: '#c4552a', leaf2: '#e0a035' }, grass: { color: '#a8935a' } },
  winter: { terrain: { low: '#e6ebf0', mid: '#dfe6ee', high: '#8f949b' }, tree: { leaves: 0 }, pine: { leaf: '#5d7a70' }, grass: { color: '#b9b29a' } },
};

// Náhoda se semínkem: stejné semínko = stejná scéna, takže se dá opravovat po krocích.
export function seeded(seed = 1) {
  let a = seed >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const fail = (code, text, hint) => { throw new Error(`${code}: ${text}\nHint: ${hint}`); };
// Řádek v souboru dílu, i když výjimka vznikla až uvnitř three.js.
const lineOf = (e) => { const m = /\/(parts\/[a-z0-9-]+\.js)(?:\?[^:\s]*)?:(\d+)/.exec(e?.stack ?? ''); return m ? `${m[1]}:${m[2]}` : ''; };
const near = (word, list) => list.filter((x) => x.includes(word) || word.includes(x) || x[0] === word[0]).slice(0, 5).join(', ') || list.slice(0, 8).join(', ');

// Doplní výchozí hodnoty, ohlásí překlepy a srovná čísla do rozsahu.
function readParams(part, id, given = {}, season = {}) {
  const schema = part.meta.params, out = {};
  for (const key of Object.keys(given)) if (!(key in schema)) fail('UNKNOWN_PARAM', `${id}: díl „${part.meta.name}“ nemá parametr „${key}“.`, `Umí: ${Object.keys(schema).join(', ')}`);
  for (const [key, def] of Object.entries(schema)) {
    let v = given[key] ?? season[part.meta.name]?.[key] ?? def.default;
    if (typeof def.default === 'number') {
      if (typeof v !== 'number' || !Number.isFinite(v)) fail('BAD_PARAM', `${id}: „${key}“ musí být číslo, přišlo ${JSON.stringify(v)}.`, `Rozsah ${def.min}–${def.max}, výchozí ${def.default}.`);
      const c = Math.min(def.max ?? Infinity, Math.max(def.min ?? -Infinity, v));
      if (c !== v) console.warn(`PARAM_CLAMPED ${id}.${key}: ${v} → ${c} (rozsah ${def.min}–${def.max})`);
      v = c;
    }
    out[key] = v;
  }
  return out;
}

// „at“ u rozhazování je střed. Bez „inside“ vyjde kruh tak velký, aby se kopie s rozestupem právě vešly.
function around({ at, scatter: s }) {
  const x = at?.[0] ?? 0, z = at?.at(-1) ?? 0; if (s.center || (!x && !z)) return s;
  return { inside: Math.max(0.5, 0.85 * (s.gap ?? 1) * Math.sqrt(s.count)), ...s, center: [x, z] };
}

// Rozestaví kopie po povrchu: rozestupy, výška a sklon terénu, pak vše jako InstancedMesh.
function scatter(proto, surface, s, rng, id, spread) {
  const spots = [], up = new THREE.Vector3(0, 1, 0), radius = s.inside ?? surface.radius, gap = s.gap ?? 1;
  for (let i = 0; i < s.count * 30 && spots.length < s.count; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * radius, x = (s.center?.[0] ?? 0) + Math.cos(a) * d, z = (s.center?.[1] ?? 0) + Math.sin(a) * d;
    if (surface.open && !surface.open(x, z)) continue;
    const y = surface.heightAt(x, z), slope = Math.hypot(surface.heightAt(x + 0.3, z) - y, surface.heightAt(x, z + 0.3) - y) / 0.3;
    if (y < (s.height?.[0] ?? -Infinity) || y > (s.height?.[1] ?? Infinity) || slope > (s.slope ?? 0.7)) continue;
    if (s.avoid?.some(([ax, az, r]) => Math.hypot(x - ax, z - az) < r)) continue;
    if (spots.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < gap * gap)) continue;
    spots.push(new THREE.Vector3(x, y, z));
  }
  if (spots.length < s.count) console.warn(`SCATTER_FULL ${id}: místo jen pro ${spots.length} z ${s.count}. Zmenši gap, nebo rozšiř height a slope.`);
  const group = new THREE.Group(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), scale = new THREE.Vector3();
  const [lo, hi] = s.scale ?? [0.8, 1.2];
  const placed = spots.map((p) => { q.setFromAxisAngle(up, rng() * Math.PI * 2); const k = lo + rng() * (hi - lo); return new THREE.Matrix4().compose(p, q, scale.set(k, k, k)); });
  if (spread) return spread(placed, id);
  proto.updateMatrixWorld(true);
  proto.traverse((o) => {
    if (!o.isMesh) return;
    const inst = new THREE.InstancedMesh(o.geometry, o.material, placed.length);
    placed.forEach((base, i) => inst.setMatrixAt(i, m.multiplyMatrices(base, o.matrixWorld)));
    inst.castShadow = inst.receiveShadow = true; inst.name = `${id}-${o.name}`; inst.computeBoundingSphere();
    group.add(inst);
  });
  return group;
}

// Ranní obloha: modrá nahoře, růžový pás, teplý obzor a záře tam, kde vychází slunce.
function dawnSky(L, bottom, dir) {
  const W = 1024, H = 512, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, H);
  for (const [height, color] of [[90, L.top], [50, L.top], [22, L.middle], [5, bottom], [-90, bottom]]) f.addColorStop((90 - height) / 180, color);
  g.fillStyle = f; g.fillRect(0, 0, W, H);
  const x = (Math.atan2(dir.z, dir.x) / (Math.PI * 2) + 0.5) * W, y = (0.5 - Math.asin(dir.y) / Math.PI) * H;
  for (const u of [x - W, x, x + W]) for (const [r, a] of [[230, 0.75], [60, 0.8]]) { const s = g.createRadialGradient(u, y, 0, u, y, r); s.addColorStop(0, L.glow + Math.round(a * 255).toString(16)); s.addColorStop(1, L.glow + '00'); g.fillStyle = s; g.fillRect(0, 0, W, H * 0.5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

function gradient(top, bottom) {
  // obal kolem scény, ne tapeta na obrazovce: u obzoru je přesně barva mlhy (ta se tóny nemapuje)
  const H = 1024, c = Object.assign(document.createElement('canvas'), { width: 8, height: H }), g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, H);
  const mix = (k) => '#' + new THREE.Color(top).multiplyScalar(0.85).lerp(new THREE.Color(bottom), k).getHexString();
  for (const [height, k] of [[90, 0], [55, 0.12], [30, 0.45], [14, 0.82], [4, 1], [-90, 1]]) f.addColorStop((90 - height) / 180, mix(k));
  g.fillStyle = f; g.fillRect(0, 0, 8, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

export async function buildScene(spec, host) {
  const L = LIGHTS[spec.light ?? 'day'] ?? fail('UNKNOWN_LIGHT', `Světlo „${spec.light}“ neznám.`, `Vyber: ${Object.keys(LIGHTS).join(', ')}`);
  const season = SEASONS[spec.season ?? 'summer'] ?? fail('UNKNOWN_SEASON', `Období „${spec.season}“ neznám.`, `Vyber: ${Object.keys(SEASONS).join(', ')}`);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = L.exposure;
  renderer.info.autoReset = false; // se září se kreslí víckrát za snímek, počítá se všechno
  renderer.shadowMap.enabled = true; // PCFShadowMap je od r182 měkký sám o sobě
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(spec.camera?.fov ?? 40, innerWidth / innerHeight, 0.1, 4000);

  // ---------- díly ----------
  const parts = {}, surfaces = {}, updates = [], heroes = [], dry = []; let land = null, view = null, basin = null, level = null;
  const shared = { scene, season: spec.season ?? 'summer' }, late = [], names = [...new Set((spec.items ?? []).map((i) => i.part))]; // shared: knihovna věcí je ve scéně jen jednou
  await Promise.all(names.map(async (n) => {
    if (!/^[a-z0-9-]+$/.test(n ?? '')) fail('BAD_PART', `Neplatné jméno dílu „${n}“.`, 'Jen malá písmena bez háčků, číslice a pomlčka.');
    parts[n] = await import(`../parts/${n}.js`).catch((e) => fail('PART_FAILED', `Díl „${n}“ se nenačetl: ${e.message}`, e instanceof SyntaxError ? `Chyba zápisu. Řádek ukáže příkaz: node --check parts/${n}.js` : `Existuje soubor parts/${n}.js a vyváží meta a create?`));
    if (!parts[n].meta?.params || typeof parts[n].create !== 'function') fail('BAD_PART', `Díl „${n}“ nevyváží meta.params a create().`, 'Vezmi si za vzor parts/rock.js.');
  }));
  await Promise.all(names.map((n) => parts[n].prepare?.((spec.items ?? []).filter((i) => i.part === n).map((i) => i.params)))); // díl, který čeká na soubor
  for (const i of spec.items ?? []) { const own = parts[i.part].ground?.(i.params, spec.season); if (own) season.terrain = { ...season.terrain, ...own }; } // krajina určuje i barvu a povrch země
  for (const [i, item] of (spec.items ?? []).entries()) {
    const id = item.id ?? `${item.part}-${i + 1}`, part = parts[item.part], rng = seeded(item.seed ?? item.scatter?.seed ?? i + 1);
    const given = readParams(part, id, item.params, season); let made;
    // hladina jezera: patří do úrovně břehu a musí ho celý zakrýt, i když ji někdo položí „na terén“ nebo zadá malou
    const inLake = basin && Math.hypot((item.at?.[0] ?? 0) - basin.x, (item.at?.at(-1) ?? 0) - basin.z) < basin.r, lake = inLake && item.part === 'water';
    if (lake) given.size = Math.max(given.size, basin.r * 3.4);
    try { made = part.create(THREE, given, rng, { ...shared, shared, id }); } catch (e) {
      if (/^[A-Z][A-Z_]{3,}: /.test(e?.message)) throw e; // srozumitelná chyba s radou
      fail('PART_ERROR', `Díl „${item.part}“ (id ${id}) spadl na řádku ${lineOf(e) || `parts/${item.part}.js`}: ${e?.message ?? e}`, 'Oprav ten řádek, ostatní díly jsou v pořádku nebo se k nim stavba nedostala.');
    }
    if (!made || !(made.isObject3D || made.object?.isObject3D || made.place)) fail('PART_ERROR', `Díl „${item.part}“ (id ${id}) z create() nic nevrátil.`, `Na konec create v parts/${item.part}.js patří return skupiny (THREE.Group).`);
    if (made.update) updates.push(made.update);
    if (made.place) { late.push([made, item, id]); continue; } // porost až nakonec, aby se vyhnul věcem
    let object = made.isObject3D ? made : made.object;
    if (made.heightAt) surfaces[id] = { heightAt: (x, z) => made.heightAt(x - (item.at?.[0] ?? 0), z - (item.at?.[2] ?? 0)) + (item.at?.[1] ?? 0), radius: made.radius ?? 10 };
    if (made.lake) basin = { x: item.at?.[0] ?? 0, y: item.at?.[1] ?? 0, z: item.at?.[2] ?? 0, r: made.lake };
    object.traverse((o) => { if (o.isMesh) { const solid = !part.meta.noShadow && !o.material.transparent; o.castShadow = solid; o.receiveShadow = solid; } });
    const surface = item.on ? surfaces[item.on] ?? fail('UNKNOWN_SURFACE', `${id}: „on“ míří na „${item.on}“, což není povrch uvedený výš.`, `Povrchy: ${Object.keys(surfaces).join(', ') || 'žádné'}. Terén musí být v seznamu dřív.`) : null;
    if (item.scatter) object = scatter(object, surface ?? { heightAt: () => 0, radius: 20 }, around(item), rng, id, made.spread);
    else if (surface) { const p = item.at ?? [0, 0], x = p[0], z = p[p.length - 1]; /* na povrchu platí [x, z] i [x, cokoli, z] */ const y = surface.heightAt(x, z) - (item.sink ?? 0.05); object.position.set(x, inLake && (part.meta.helper || part.meta.noShadow) ? Math.max(y, basin.y) : y, z); }
    else object.position.fromArray(item.at ?? [0, 0, 0]);
    if (lake) object.position.set(basin.x, item.on ? basin.y : object.position.y, basin.z);
    if (made.water) { // hladina je taky povrch; rozhozené věci zůstanou jen tam, kde z ní nevyčnívá země
      const y = object.position.y; level ??= y;
      surfaces[id] = { water: true, heightAt: () => y, radius: lake ? basin.r * 1.3 : 25, open: (x, z) => !Object.values(surfaces).some((s) => !s.water && s.heightAt(x, z) > y - 0.1) };
    } else if (surface?.water) object.userData.float = true;
    else if (item.on && !item.scatter && !part.meta.helper) dry.push([id, object]);
    if (made.drape) { // cesta: každý bod sedne na terén
      if (!surface) fail('UNKNOWN_SURFACE', `${id}: díl „${part.meta.name}“ potřebuje povrch.`, 'Doplň "on": id terénu.');
      object.position.y = 0; object.traverse((o) => { if (!o.isMesh) return; const v = o.geometry.attributes.position; for (let k = 0; k < v.count; k++) v.setY(k, surface.heightAt(v.getX(k) + object.position.x, v.getZ(k) + object.position.z) + made.drape); v.needsUpdate = true; o.geometry.computeVertexNormals(); o.castShadow = false; });
    }
    if (item.rotate && !made.drape) object.rotation.y = THREE.MathUtils.degToRad(item.rotate);
    if (item.scale) object.scale.setScalar(item.scale);
    if (item.float) object.userData.float = true;
    if (part.meta.helper) object.userData.helper = true;
    if (made.view) view = { ...made.view, base: item.at ?? [0, 0, 0] };
    if (made.horizon) land = { ...made.horizon, x: item.at?.[0] ?? 0, y: made.horizon.y + (item.at?.[1] ?? 0), z: item.at?.[2] ?? 0 };
    else if (!made.heightAt && !made.drape && !item.scatter && !part.meta.helper) heroes.push(object);
    object.name = id;
    scene.add(object);
  }
  const taken = heroes.map((o) => { const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); return [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, Math.max(s.x, s.z) * 0.55 + 0.3]; });
  if (spec.camera?.from) { const [a, b] = [spec.camera.from, spec.camera.look ?? [0, 0, 0]], d = Math.hypot(a[0] - b[0], a[2] - b[2]); if (a[1] < 9) for (let k = 0; k <= d * 0.6; k += 1.5) taken.push([a[0] + ((b[0] - a[0]) * k) / d, a[2] + ((b[2] - a[2]) * k) / d, 1.4 + k * 0.12, 0.45]); } // před kamerou nic vysokého nestojí
  // pod hladinou nic suchozemského neroste a věc, která celá zmizí pod vodou, je skoro vždy omyl
  if (level !== null) for (const [id, o] of dry) { const top = new THREE.Box3().setFromObject(o).max.y; if (top < level) console.warn(`UNDER_WATER ${id}: celé je pod hladinou (${(level - top).toFixed(1)} m). Dej ho na břeh, nebo na hladinu: „on“ = id dílu water.`); }
  for (const [made, item, id] of late) {
    const surface = item.on ? surfaces[item.on] ?? fail('UNKNOWN_SURFACE', `${id}: „on“ míří na „${item.on}“, což není povrch.`, `Povrchy: ${Object.keys(surfaces).join(', ') || 'žádné'}.`) : null, at = item.at ?? [0, 0];
    scene.add(made.place(surface ?? { heightAt: () => 0, radius: 30 }, [at[0], at.at(-1)], taken, id, level));
  }

  // ---------- velikost scény řídí stíny, mlhu a kameru ----------
  const box = new THREE.Box3();
  scene.children.forEach((o) => { if (!o.userData.helper) box.expandByObject(o); });
  if (box.isEmpty()) fail('EMPTY_SCENE', 'Scéna nemá žádný díl.', 'Doplň items ve scene.json.');
  const ball = box.getBoundingSphere(new THREE.Sphere());
  // Krajina až k obzoru: rovina ve stejné barvě, kterou schová mlha. Kamera pak míří na hlavní věci, ne na celý terén.
  const shot = ball.clone();
  if (land) {
    const ring = new THREE.Shape().absarc(0, 0, ball.radius * 30, 0, Math.PI * 2), h = land.half; // uprostřed díra, jinak by rovina zakryla prohlubně terénu
    ring.holes.push(new THREE.Path([[-h, -h], [-h, h], [h, h], [h, -h]].map(([x, y]) => new THREE.Vector2(x, y))));
    const plain = new THREE.Mesh(new THREE.ShapeGeometry(ring, 48).rotateX(-Math.PI / 2), surface(THREE, land.kind ?? 'grass', { color: land.color }));
    plain.position.set(land.x, land.y - 0.02, land.z); plain.receiveShadow = true; plain.name = 'obzor'; plain.userData.helper = true; scene.add(plain);
    const main = new THREE.Box3(); heroes.forEach((o) => main.expandByObject(o));
    if (!main.isEmpty()) { main.getBoundingSphere(shot); shot.radius = Math.max(shot.radius * 1.5, 1.2); }
  }

  const [alt, azi] = L.sun.map(THREE.MathUtils.degToRad);
  const dir = new THREE.Vector3(Math.cos(alt) * Math.sin(azi), Math.sin(alt), Math.cos(alt) * Math.cos(azi));
  const sun = new THREE.DirectionalLight(L.sunColor, L.sunPower);
  sun.position.copy(ball.center).addScaledVector(dir, ball.radius * 2); sun.target.position.copy(ball.center);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -ball.radius, right: ball.radius, top: ball.radius, bottom: -ball.radius, near: ball.radius * 0.5, far: ball.radius * 3.5 });
  sun.shadow.normalBias = ball.radius / 1024; // asi jeden bod stínové mapy
  scene.add(sun, sun.target, new THREE.HemisphereLight(L.sky, L.ground, L.fill));

  const pmrem = new THREE.PMREMGenerator(renderer);
  if (L.background) {
    scene.background = new THREE.Color(L.background);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  } else if (L.middle && spec.sky !== 'real') {
    scene.background = dawnSky(L, spec.fog?.color ?? L.fog, dir);
    scene.environment = pmrem.fromEquirectangular(scene.background).texture; // růžové nebe se odráží i ve vodě
  } else {
    const sky = new Sky(); sky.scale.setScalar(1500); sky.userData.helper = true;
    const u = sky.material.uniforms;
    u.turbidity.value = L.turbidity ?? 5; u.rayleigh.value = L.rayleigh ?? 2; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8; u.sunPosition.value.copy(dir);
    const skyScene = new THREE.Scene(); skyScene.add(sky);
    scene.environment = pmrem.fromScene(skyScene, 0, 0.1, 2000).texture;
    // Skutečná obloha je u obzoru a pod ním bílá. Hodí se k vodě, jinde se použije klidný přechod.
    const horizon = spec.items.some((i) => i.part === 'water');
    if ((spec.sky ?? (horizon ? 'real' : 'gradient')) === 'real') scene.add(sky);
    else scene.background = gradient(L.top ?? L.sky, spec.fog?.color ?? L.fog);
  }
  scene.environmentIntensity = L.env;
  // nad vodou je skutečná obloha, ta je u obzoru bledší než přechod
  if (L.fog && spec.fog !== false) scene.fog = new THREE.Fog(spec.fog?.color ?? (scene.background ? L.fog : L.seaFog ?? L.fog), ball.radius * (spec.fog?.near ?? L.haze?.[0] ?? 3), ball.radius * (spec.fog?.far ?? L.haze?.[1] ?? 14));

  // ---------- kamera: bez zadání si scénu zarámuje sama ----------
  const own = !spec.camera?.from && !spec.camera?.look && !heroes.length && view, move = (v) => v.map((x, i) => x + (own.base[i] ?? 0));
  if (own && !spec.camera?.fov) { camera.fov = own.fov; camera.updateProjectionMatrix(); }
  const look = new THREE.Vector3(...(own ? move(own.look) : spec.camera?.look ?? shot.center.toArray()));
  const fit = (shot.radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * 0.78;
  camera.position.copy(own ? new THREE.Vector3(...move(own.from)) : spec.camera?.from ? new THREE.Vector3(...spec.camera.from) : look.clone().addScaledVector(new THREE.Vector3(0.75, 0.38, 1).normalize(), fit));
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(look); controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.495; // kamera nejde pod zem
  const far = camera.position.distanceTo(look); // zadaná kamera má přednost před mezemi přiblížení
  controls.minDistance = Math.min(shot.radius * 0.3, far * 0.4); controls.maxDistance = Math.max(ball.radius * 6, far); controls.update();

  // ---------- záře: svítí jen to, co je jasnější než threshold (emissiveIntensity nad 1) ----------
  let composer = null;
  if (spec.bloom) {
    const target = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 }); // bez samples by zmizelo vyhlazení hran
    composer = new EffectComposer(renderer, target); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), spec.bloom.strength ?? 0.4, spec.bloom.radius ?? 0.5, spec.bloom.threshold ?? 1));
    composer.addPass(new OutputPass()); // mapování tónů a sRGB patří až na konec
  }

  const timer = new THREE.Timer(); timer.connect(document);
  renderer.setAnimationLoop((now) => {
    timer.update(now);
    const dt = Math.max(0, Math.min(timer.getDelta(), 0.1)), t = Math.max(0, timer.getElapsed()); // po přepnutí karty žádný skok, první snímek nesmí jít do minusu
    for (const f of updates) f(t, dt);
    controls.update(); renderer.info.reset(); composer ? composer.render() : renderer.render(scene, camera);
  });
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer?.setSize(innerWidth, innerHeight); });
  window.__atelier = { ready: true, engine: 'three', THREE, scene, camera, renderer, controls };
  return window.__atelier;
}
