// Knihovna věcí: tvary se počítají až při použití, na disku je jen tahle složka. Model ji NEMĚNÍ, volá createThings (scéna díl "thing" a "biome", hra systém things).
import { Sculpt, clamp, mix, noise3, seeded, smooth } from './sculpt.js';
import { beastShadow, thingMaterial } from './material.js';
import { BIOMES, SPECIES } from './species.js';
import { bush, tree } from './tree.js';
import { flower, grass, mushroom } from './plant.js';
import { coral, crystal, rock } from './rock.js';
import { litter, wood } from './wood.js';
import { lookup, made } from './made.js';
import { crab, insect, jelly, lobster, lump, many, mound, nest, polyp, scorpion, seahorse, seal_, skeleton, snail, spider, squid, star, swarm, urchin, web } from './bug.js';
import { person } from './person.js';
import { clump, corn, vine } from './crop.js';
import { ape, bat, bird, fish, frog, hopper, lizard, quad, ray, snake, turtle } from './beast.js';
// Tvorové si před stavbou měří vlastní velikost, proto se uvnitř sestavy staví zvlášť a přidají se hotoví.
const inside = (make) => (s, d, o, lod) => { if (!s.nested) return make(s, d, o, lod); const q = new Sculpt(s.THREE, s.rng); make(q, d, o, lod); return join(s, q); };
const join = (s, q, at = [0, 0, 0], turn = 0) => { const v = s.count, c = Math.cos(turn), n = Math.sin(turn); while (s.l.length < v * 4) s.l.push(0); for (let k = 0; k < q.count; k++) { const [x, y, z] = [q.p[k * 3], q.p[k * 3 + 1], q.p[k * 3 + 2]], [a, b, e] = [q.n[k * 3], q.n[k * 3 + 1], q.n[k * 3 + 2]]; s.p.push(x * c + z * n + at[0], y + at[1], z * c - x * n + at[2]); s.n.push(a * c + e * n, b, e * c - a * n); s.f.push(q.beast ? 0 : q.f[k * 4], q.f[k * 4 + 1], q.f[k * 4 + 2], q.f[k * 4 + 3]); if (q.l.length) q.beast ? s.l.push(0, 0, 0, 0) : s.l.push(q.l[k * 4] ?? 0, q.l[k * 4 + 1] ?? 0, q.l[k * 4 + 2] ?? 0, q.l[k * 4 + 3] ?? 0); } for (const x of q.c) s.c.push(x); for (const x of q.a) s.a.push(x); for (const x of q.i) s.i.push(x + v); return s; };
const LIVE = Object.fromEntries(Object.entries({ person, ape, bat, bird, fish, frog, hopper, lizard, quad, ray, snake, turtle, crab, insect, jelly, lobster, lump, many, mound, nest, polyp, scorpion, seahorse, seal: seal_, skeleton, snail, spider, squid, star, urchin, web }).map(([k, f]) => [k, inside(f)]));
const MAKERS = { tree, bush, corn, clump, vine, grass, flower, mushroom, rock, crystal, coral, wood, litter, ...LIVE, swarm: (s, d, o, lod) => swarm(s, d, o, lod, (at, turn) => { const e = lookup(SPECIES, d.of), q = new Sculpt(s.THREE, s.rng); LIVE[e.f](q, e, { ...o, pose: 'fly', height: e.h * (d.swarm ?? 1) }, 2); join(s, q, at, turn); }), made: (s, d, o, lod) => made(s, d, o, lod, SPECIES, MAKERS) };
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
// stav = [barva pokryvu, kolik ploch shora pokryje, násobek barvy, drsnost]
export const STATES = { new: null, snow: ['#eef3f8', 0.7], frost: ['#d5e4ee', 0.42], moss: ['#56702c', 0.62], lichen: ['#b5b98c', 0.4], dust: ['#b7a688', 0.5], mud: ['#4f3f2c', 0.55], ash: ['#6d6966', 0.6], rust: ['#8a4a26', 0.5], wet: [null, 0, 0.62, 0.3], dry: [null, 0], dead: [null, 0], burnt: [null, 0, 0.15, 1], old: [null, 0, 0.8], broken: null, fallen: null, trampled: null, buds: null, seeds: null, green: null };
const plain = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const near = (word, list) => { const w = plain(word), bits = (t) => new Set([...t].map((_, i) => t.slice(i, i + 3)).filter((x) => x.length === 3)), a = bits(w), start = (n) => { let k = 0; while (k < w.length && n[k] === w[k]) k++; return k * 0.5; }; return list.map((n) => [n, start(n) + [...bits(n)].filter((x) => a.has(x)).length - Math.abs(n.length - w.length) * 0.1]).sort((x, y) => y[1] - x[1]).slice(0, 5).map((x) => x[0]).join(', '); };
const fail = (code, text, hint) => { throw new Error(`${code}: ${text}\nHint: ${hint}`); };

const ready = new Map();
function spec(table, name, code, what) {
  const id = table[name] ? name : Object.keys(table).find((k) => k === plain(name) || plain(table[k].n) === plain(name)); if (!id) fail(code, `${what} „${name}“ v knihovně není.`, `Podobné: ${near(name, Object.keys(table))}.`);
  const key = code + id; if (!ready.has(key)) { let d = { ...table[id] }; for (let n = 0; d.like && n < 6; n++) { const { like, ...own } = d; d = { ...table[like], ...own }; } if ((d.f === 'flower' || d.f === 'bush') && d.leaf === undefined) Object.assign(d, { leaf: '#6f9a45', leaf2: '#527a34' }); ready.set(key, Object.assign(d, { id })); } return ready.get(key);
}

/** Barvy podle ročního období a stavu. */
function toner(s, d, season, state) {
  const [, , k = 1] = STATES[state] ?? [], grey = (c, t) => { const g = c[0] * 0.3 + c[1] * 0.5 + c[2] * 0.2; return [mix(c[0], g, t), mix(c[1], g, t), mix(c[2], g, t)]; }, shade = (c) => { c = s.color(c); if (state === 'dead' || state === 'old') c = grey(c, 0.55); return k === 1 ? c : [c[0] * k, c[1] * k, c[2] * k]; };
  const plant = d.f === 'tree' || d.f === 'bush', gone = state === 'dead' || state === 'burnt', bare = plant && !d.ever && season === 'winter';
  return {
    wood: shade, stone: shade, fruit: !gone && state !== 'green' && (d.f === 'grass' || (season !== 'winter' && season !== 'spring')),
    bloom: !gone && state !== 'green' && state !== 'dry' && state !== 'seeds' && (state === 'buds' || (d.when ?? (plant ? 'spring summer' : 'spring summer autumn')).includes(season)),
    leaf(e) { if (gone || bare || !e.leaf) return null; let a = e.leaf, b = e.leaf2 ?? e.leaf, many = 1, cold = season === 'winter' && !d.water;
      if (state === 'dry') { a = '#b09650'; b = '#8a6f3c'; many = plant ? 0.45 : 0.75; } else if (d.crop && season === 'spring') { a = '#7fa548'; b = '#5f8438'; } else if (plant && !d.ever) { if (season === 'autumn') { [a, b] = d.fall ?? ['#c98a30', '#96562a']; many = 0.8; } else if (season === 'spring') { if (d.blossom) { a = d.blossom; b = d.blossom2 ?? a; } else a = s.tint(a, '#b8d45a', 0.35); many = 0.8; } } else if (!plant && !d.ever && !d.crop && !d.water) { if (season === 'autumn') { a = s.tint(a, '#c2a04c', 0.5); b = s.tint(b, '#8f7436', 0.45); } else if (cold) { a = '#b5a26c'; b = '#8d7b50'; many = 0.6; } }
      if (state === 'wet') { a = s.tint(a, a, 0, 0.75); b = s.tint(b, b, 0, 0.75); } if (state === 'frost' || state === 'snow') { a = s.tint(a, '#dfe9ee', state === 'frost' ? 0.35 : 0.12); } return { a, b, many }; },
  };
}

export function createThings({ THREE, scene, seed = 1, quality = 1 }) {
  const material = thingMaterial(THREE), share = Object.fromEntries(['uThingTime', 'uThingWind', 'uThingNear'].map((k) => [k, material.uniforms[k]])), shapes = new Map(), fields = [], eye = new THREE.Vector3(), look = new THREE.Vector3(), was = { eye: new THREE.Vector3(1e9, 0, 0), look: new THREE.Vector3(), fov: 0 }, frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), ball = new THREE.Sphere(), up = new THREE.Vector3(0, 1, 0);
  let lamps = 0, born = 0; const things = { material, kinds: Object.keys(SPECIES), biomes: Object.keys(BIOMES), season: 'summer' };
  const options = (o = {}) => { const season = o.season || things.season, state = o.state || 'new'; if (!SEASONS.includes(season)) fail('UNKNOWN_SEASON', `Období „${season}“ neznám.`, `Vyber: ${SEASONS.join(', ')}.`); if (!(state in STATES)) fail('UNKNOWN_STATE', `Stav „${state}“ neznám.`, `Vyber: ${Object.keys(STATES).join(', ')}.`); return { ...o, season, state }; };

  /** Geometrie jedné varianty v jedné úrovni detailu (0 blízko, 1, 2 daleko). Stejné zadání = stejná geometrie, drží se jen jednou. */
  things.shape = (kind, opts = {}, lod = 0, variant = 0) => {
    let d = spec(SPECIES, kind, 'UNKNOWN_THING', 'Věc'); const o = options(opts), key = [d.id, o.season, o.state, o.height, o.length, o.color, o.color2, o.seed, o.pose, variant, lod].join('|'); if (shapes.has(key)) return shapes.get(key);
    if (o.color || o.color2) { const c = o.color || o.color2, c2 = o.color2 || c; d = 'color' in d || d.f === 'rock' ? { ...d, color: c, color2: c2, center: d.center } : d.f === 'mushroom' ? { ...d, cap: c, cap2: c2 } : d.f === 'wood' ? { ...d, bark: c, bark2: c2 } : d.f === 'litter' ? { ...d, colors: [c, c2] } : d.f === 'made' ? { ...d, paint: c, paint2: o.color2 } : { ...d, leaf: c, leaf2: c2, fall: [c, c2], ever: true }; }
    const s = new Sculpt(THREE, seeded((o.seed ?? seed) * 7919 + variant * 104729 + [...d.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7))); o.height = clamp(Number(o.height) || d.h, d.h * 0.05, d.h * 20); o.tone = toner(s, d, o.season, o.state); MAKERS[d.f](s, d, o, lod);
    if (o.state === 'fallen') { for (let k = 0; k < s.p.length; k += 3) { [s.p[k], s.p[k + 1]] = [s.p[k + 1], -s.p[k]]; [s.n[k], s.n[k + 1]] = [s.n[k + 1], -s.n[k]]; } let low = 0; for (let k = 1; k < s.p.length; k += 3) low = Math.min(low, s.p[k]); for (let k = 1; k < s.p.length; k += 3) { if (s.p[k] < 0) s.p[k] *= 0.45; s.p[k] += o.height * 0.03; } }
    const st = STATES[o.state]; if (st?.[3] !== undefined) for (let k = 1; k < s.f.length; k += 4) s.f[k] = Math.min(s.f[k], st[3]) || st[3];
    const bare = d.f === 'tree' || d.f === 'bush' || d.f === 'wood' || d.f === 'rock' || d.f === 'made', g = s.build(st?.[0] ? [...s.color(st[0]), st[1]] : o.season === 'winter' && d.ever && d.f === 'tree' ? [...s.color('#eef3f8'), 0.3] : [1, 1, 1, 0]); g.name = `${d.id}-${lod}`; g.userData = { bare, alive: !!s.beast }; shapes.set(key, g); return g;
  };
  const sizes = (kind, o) => { const g = things.shape(kind, o, 2), S = g.boundingSphere.radius, near0 = (3 + S * 1.1) * quality; return { S, ranges: [near0, near0 * 3.1, clamp(S * 110, 24, 320) * quality] }; };

  /** Jedna věc k zemi v bodě [0, 0, 0]: tři úrovně detailu se střídají podle vzdálenosti. */
  things.make = (kind, opts = {}) => {
    const d = spec(SPECIES, kind, 'UNKNOWN_THING', 'Věc'), { ranges } = sizes(kind, opts), out = new THREE.LOD(), v = opts.variant ?? 0; out.name = d.id;
    for (const lod of [0, 1, 2]) { const g = things.shape(kind, opts, lod, v); if (g.userData.alive && !out.userData.alive) { const own = thingMaterial(THREE, share); own.uniforms.uBeastWho.value = (born += 0.137) % 1; out.userData.alive = { gait: 0, own, shadow: beastShadow(THREE, own.uniforms), stride: stride(d, Number(opts.height) || d.h) }; } const me = out.userData.alive, m = new THREE.Mesh(g, me?.own ?? material); if (me) m.customDepthMaterial = me.shadow; m.name = d.n; m.castShadow = m.receiveShadow = true; out.addLevel(m, lod ? ranges[lod - 1] * 1.4 : 0, 0.08); }
    if (d.light && lamps < 6 && !['broken', 'old', 'dead'].includes(opts.state)) { lamps++; const [y, color = '#ffc06a', power = 6, far = 7] = d.light, k = (Number(opts.height) || d.h) / d.h, l = new THREE.PointLight(color, power * k * k, far * k, 1.8); l.name = `${d.id}-svetlo`; l.position.set(0, y * k, d.light[4] ?? 0); out.add(l); } // víc než šest lamp by scénu zpomalilo
    return out;
  };
  /** Délka jednoho dvojkroku v metrech: podle výšky nohou, hmyz podle délky těla. */
  const stride = (d, h) => (d.f === 'person' ? h * 0.78 : d.f === 'bird' ? h * 0.55 : ['insect', 'spider', 'crab', 'lobster', 'scorpion', 'many'].includes(d.f) ? (d.size ?? h) * 0.5 : h * 0.95);
  /** Chůze živé věci: zavolej každý snímek s rychlostí v m/s; nohy se hýbou přesně podle ujeté dráhy. 0 = stojí. Vrací false u věci bez nohou. */
  things.walk = (object, speed, dt) => { const me = object?.userData?.alive; if (!me) return false; const u = me.own.uniforms, want = speed > me.stride * 0.02 ? clamp(0.55 + (speed / me.stride) * 0.22, 0.6, 1.35) : 0; me.gait += (want - me.gait) * Math.min(1, dt * 8); u.uBeastGait.value = me.gait < 0.01 ? 0 : me.gait; u.uBeastBeat.value = (u.uBeastBeat.value + (Math.max(0, speed) * dt * 6.28318) / me.stride) % 6283.18; return true; };

  /** Stádo, hejno i chodci: count kusů se samo toulá v kruhu kolem center, letci a ryby bez zastávek ve výšce height. Vrací { group, list, update(dt, plašící bod) }. */
  things.herd = (kind, { count = 6, center = [0, 0], radius = 8, speed = 0, height, shy = 0, heightAt = () => 0, free = () => true, rng = seeded(seed * 31 + 7), pose, ...opts } = {}) => {
    const d = spec(SPECIES, kind, 'UNKNOWN_THING', 'Věc'), fly = pose === 'fly' || d.f === 'bat', swim = ['fish', 'ray', 'jelly', 'seahorse', 'squid'].includes(d.f) && d.kind !== 'octopus' || !!d.float, air = fly || swim, high = height ?? (fly ? 5 : 0.8), own = (Number(opts.size) || 1), step = stride(d, d.h * own), pace = speed || (air ? Math.max(0.12, (d.size ?? d.h) * (fly ? 5 : 0.9)) : step * 0.85), group = new THREE.Group(), list = [], fall = d.f === 'jelly' || d.f === 'seahorse'; group.name = d.id; group.userData.helper = true;
    if (!alive(kind)) fail('NOT_ALIVE', `Věc „${d.n}“ se sama hýbat neumí.`, 'herd je pro zvířata, hmyz a lidi; ostatní dej přes place nebo scatter.');
    const spot = () => { for (let k = 0; k < 24; k++) { const a = rng() * 6.283, r = Math.sqrt(rng()) * radius, x = center[0] + Math.cos(a) * r, z = center[1] + Math.sin(a) * r, y = heightAt(x, z); if (y > -1e3 && (air || free(x, y, z))) return [x, z]; } return null; };
    for (let k = 0; k < Math.min(60, count); k++) { const p = spot(); if (!p) break; const o = things.make(kind, { ...opts, ...(fly && { pose: 'fly' }), seed: 1 + (k % 4), height: d.h * own * (0.9 + rng() * 0.2) }); o.position.set(p[0], heightAt(...p) + (air ? high * (0.5 + rng()) : 0), p[1]); o.rotation.order = 'YXZ'; o.rotation.y = rng() * 6.283; o.name = `${d.id}-${k + 1}`; group.add(o); list.push({ o, to: spot() ?? p, wait: air ? 0 : rng() * 4, v: 0, y: 0.5 + rng(), run: 0, near: 0 }); }
    const update = (dt, danger = null) => { for (const a of list) { const p = a.o.position; if (danger && shy && Math.hypot(danger.x - p.x, danger.z - p.z) < shy && a.run <= 0) { const x = p.x - danger.x, z = p.z - danger.z, l = Math.hypot(x, z) || 1; a.to = [p.x + (x / l) * shy * 1.6, p.z + (z / l) * shy * 1.6]; const q = Math.hypot(a.to[0] - center[0], a.to[1] - center[1]) || 1; if (q > radius * 1.3) a.to = [center[0] + ((a.to[0] - center[0]) / q) * radius, center[1] + ((a.to[1] - center[1]) / q) * radius]; a.wait = 0; a.run = 2.5; }
      a.run -= dt; const dx = a.to[0] - p.x, dz = a.to[1] - p.z, far = Math.hypot(dx, dz); if (far < Math.max(0.05, step * 0.6, pace * 0.3)) { a.wait = air ? 0 : 1 + rng() * 6; a.to = spot() ?? a.to; } a.wait -= dt;
      const want = a.wait > 0 ? 0 : pace * (a.run > 0 ? 2.6 : 1), turn = Math.atan2(Math.sin(Math.atan2(dx, dz) - a.o.rotation.y), Math.cos(Math.atan2(dx, dz) - a.o.rotation.y)); a.v += (want * (air ? 1 : Math.max(0.12, Math.cos(turn))) - a.v) * Math.min(1, dt * 3); const rate = Math.min(Math.abs(turn), dt * (air ? 1.1 : 2.4) * (a.run > 0 ? 2 : 1)) * Math.sign(turn); if (want > 0) a.o.rotation.y += rate;
      const x = p.x + Math.sin(a.o.rotation.y) * a.v * dt, z = p.z + Math.cos(a.o.rotation.y) * a.v * dt, y = heightAt(x, z); if (!(y > -1e3) || (!air && a.v > 0.001 && !free(x, y, z))) { a.to = spot() ?? a.to; a.v = 0; a.o.rotation.y += dt * 2; } else { p.x = x; p.z = z; if (air) { a.near += dt; const ty = y + high * a.y + Math.sin(a.near * 0.7 + a.y * 9) * high * 0.14; a.o.rotation.x = fall ? 0 : clamp((p.y - ty) * 0.3, -0.35, 0.35); a.o.rotation.z = fall ? 0 : -clamp(rate / Math.max(dt, 1e-4), -1, 1) * (fly ? 0.5 : 0.2); p.y += (ty - p.y) * Math.min(1, dt * 1.5); } else p.y += (y - p.y) * Math.min(1, dt * 12); }
      things.walk(a.o, a.v, dt); } };
    return { group, list, update };
  };
  const alive = (kind) => things.shape(kind, {}, 2).userData.alive;

  // ---------- hromadné rozmístění ----------
  class Layer {
    constructor(kind, opts, { variants = 2 } = {}) { this.kind = kind; this.opts = opts; this.d = spec(SPECIES, kind, 'UNKNOWN_THING', 'Věc'); this.variants = variants; Object.assign(this, sizes(kind, opts)); this.cells = new Map(); this.meshes = new Map(); this.group = new THREE.Group(); this.group.name = this.d.id; this.box = new THREE.Box3(); this.total = 0; this.tall = things.shape(kind, opts, 2).boundingBox.max.y; }
    mesh(v, lod, need) { const key = lod === 2 ? 2 : v * 3 + lod; let m = this.meshes.get(key); if (m && m.instanceMatrix.count >= need) return m; const old = m;
      m = new THREE.InstancedMesh(things.shape(this.kind, this.opts, lod, lod === 2 ? 0 : v), material, Math.ceil(need * 1.3) + 8); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.name = `${this.group.name}-${lod}${lod === 2 ? '' : 'abc'[v]}`; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = lod < 2 && this.S > 0.25; m.count = 0; m.boundingBox = this.box; m.boundingSphere = this.box.getBoundingSphere(new THREE.Sphere()); if (old) { old.removeFromParent(); old.dispose(); } this.meshes.set(key, m); this.group.add(m); return m; }
    put(cell, list) { const a = new Float32Array(list.length * 16); list.forEach((m, i) => { m.toArray(a, i * 16); this.box.expandByPoint(ball.center.set(a[i * 16 + 12], a[i * 16 + 13], a[i * 16 + 14])); this.box.expandByPoint(ball.center.set(a[i * 16 + 12] + this.S * 0.6, a[i * 16 + 13] + this.tall, a[i * 16 + 14] + this.S * 0.6)); }); this.cells.set(cell, a); this.total += list.length; }
    /** Vybere, co kamera vidí, a rozdělí to podle vzdálenosti. Vzdálený konec se plynule zmenšuje do ztracena. */
    fill(all) {
      const [r0, r1, r2] = this.ranges, S = this.S, V = this.variants, want = []; let e;
      for (const a of this.cells.values()) for (let i = 0, n = a.length / 16; i < n; i++) { const k = i * 16, dx = a[k + 12] - eye.x, dy = a[k + 13] - eye.y, dz = a[k + 14] - eye.z, dist = Math.sqrt(dx * dx + dy * dy + dz * dz), sc = Math.hypot(a[k + 4], a[k + 5], a[k + 6]); if (!all && dist > r2) continue;
        if (!all && dist > S * 2 + 12) { ball.center.set(a[k + 12], a[k + 13] + this.tall * 0.5 * sc, a[k + 14]); ball.radius = S * 1.5 * sc; if (!frustum.intersectsSphere(ball)) continue; }
        const lod = all ? 2 : dist < r0 * sc ? 0 : dist < r1 * sc ? 1 : 2, v = i % V, key = lod === 2 ? 2 : v * 3 + lod; e = want[key] ??= { v, lod, from: [], at: [], shrink: [] }; e.from.push(a); e.at.push(k); e.shrink.push(all ? 1 : 1 - smooth(r2 * 0.72, r2, dist)); }
      for (const m of this.meshes.values()) { m.count = 0; m.visible = false; }
      for (const w of want) { if (!w) continue; const m = this.mesh(w.v, w.lod, w.at.length), out = m.instanceMatrix.array; for (let i = 0; i < w.at.length; i++) { const a = w.from[i], k = w.at[i], q = w.shrink[i], b = i * 16; for (let j = 0; j < 16; j++) out[b + j] = j < 12 ? a[k + j] * q : a[k + j]; } m.count = w.at.length; m.visible = true; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.count * 16); m.instanceMatrix.needsUpdate = true; }
    }
  }
  const quat = new THREE.Quaternion(), lean = new THREE.Quaternion(), axis = new THREE.Vector3(), pos = new THREE.Vector3(), size = new THREE.Vector3();
  const stand = (x, y, z, rng, d, k = 0.8 + rng() * 0.4) => { quat.setFromAxisAngle(up, rng() * Math.PI * 2); if (d.f !== 'litter' && d.f !== 'made' && !d.water && !d.crop) quat.premultiply(lean.setFromAxisAngle(axis.set(rng() - 0.5, 0, rng() - 0.5).normalize(), rng() * (d.f === 'rock' ? 0.16 : 0.06))); return new THREE.Matrix4().compose(pos.set(x, y, z), quat, size.set(k, k * (0.92 + rng() * 0.16), k)); };
  const show = (field) => { fields.push(field); scene?.add(field.group); was.eye.set(1e9, 0, 0); return field; };

  /** Kopie na dané matice: things.spread('dub', [Matrix4, …]). */
  things.spread = (kind, matrices, { name, ...opts } = {}) => { const o = options(opts), layer = new Layer(kind, o, { variants: matrices.length > 3 ? 2 : 1 }); if (name) layer.group.name = name; layer.put('vse', matrices); layer.fill(true); return show({ group: layer.group, layers: [layer], more: null }); };

  /** Krajina kolem středu: stromy hned, tráva a drobnosti po kouscích jen kolem kamery. clear = [[x, z, r, od výšky]] místa, kde nic (vyššího) neroste. */
  things.biome = (kind, { name, center = [0, 0], radius = 25, square = false, density = 1, clear = [], heightAt = () => 0, water = null, season, state, seed: sd = seed, slope = 0.75 } = {}) => {
    const b = spec(BIOMES, kind, 'UNKNOWN_BIOME', 'Krajina'), group = new THREE.Group(), big = [], layers = [], solids = []; group.name = name ?? b.id;
    const inside = (x, z, pad = 0, tall = 9) => (square ? Math.max(Math.abs(x - center[0]), Math.abs(z - center[1])) : Math.hypot(x - center[0], z - center[1])) <= radius && !clear.some((c) => c[2] > 0 && tall > (c[3] ?? 0) && Math.hypot(x - c[0], z - c[1]) < c[2] + pad);
    b.sets.forEach(([kind, per, gap, cluster = 0, more = {}], n) => {
      const layer = new Layer(kind, options({ season, state, ...more }), { variants: 1 + Number(per < 4) }), d = layer.d, tall = d.f === 'tree' || !!d.solid, g = gap / Math.sqrt(Math.max(0.2, density) > 1 ? density : 1), chance = (per * density * g * g) / 100, cell = Math.max(6, Math.ceil(g * 4)), m = Math.max(1, Math.floor(cell / g)), ox = n * 37.7 + sd, limit = tall ? Infinity : layer.ranges[2], pad = d.f === 'tree' ? layer.d.h * (d.width ?? 0.5) * 0.4 : d.f === 'bush' ? layer.S * 0.8 : 0; layer.group.name = `${group.name}-${d.id}`;
      layer.grow = (i, j) => { const rng = seeded((i + 512) * 73856093 ^ (j + 512) * 19349663 ^ (n + 1) * 83492791 ^ (sd * 2654435)), list = []; for (let k = 0; k < m * m; k++) { const x = i * cell + ((k % m) + 0.5 + (rng() - 0.5) * 0.95) * (cell / m), z = j * cell + (Math.floor(k / m) + 0.5 + (rng() - 0.5) * 0.95) * (cell / m), patch = clamp((noise3(x / 7 + ox, 0.5, z / 7) - 0.5) * 5 + 0.5) * 2, roll = rng(), k0 = 0.72 + rng() * 0.5; if (roll > chance * mix(1, patch, cluster) || !inside(x, z, pad, layer.tall)) continue;
          const y = heightAt(x, z); if (!(y > -1e6) || (water !== null && (d.water ? y > water : y < water + 0.05))) continue; if (Math.hypot(heightAt(x + 0.3, z) - y, heightAt(x, z + 0.3) - y) / 0.3 > (d.f === 'rock' ? 1.1 : slope)) continue;
          if (tall) { const r = d.f === 'tree' ? gap * 0.55 : layer.S * 0.8; if (big.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + r)) continue; big.push([x, z, r]); solids.push({ x, y, z, scale: k0, d, layer }); }
          list.push(stand(x, (d.water && water !== null && d.leafForm === 'pad' ? water : y) - (d.f === 'tree' ? 0.06 : 0), z, rng, d, k0)); } layer.put(`${i},${j}`, list); };
      layer.near = (all) => { const R = all ? Infinity : limit, lo = (c, v) => Math.floor(Math.max(c - radius, v - R) / cell), hi = (c, v) => Math.floor(Math.min(c + radius, v + R) / cell); let left = all ? Infinity : 24; for (let i = lo(center[0], eye.x); i <= hi(center[0], eye.x); i++) for (let j = lo(center[1], eye.z); j <= hi(center[1], eye.z); j++) { const key = `${i},${j}`; if (layer.cells.has(key)) continue; if (left-- <= 0) return true; layer.grow(i, j); }
        if (layer.cells.size > 900) for (const [key] of layer.cells) { const [i, j] = key.split(',').map(Number); if (Math.hypot((i + 0.5) * cell - eye.x, (j + 0.5) * cell - eye.z) > R * 1.6) layer.cells.delete(key); } return false; };
      if (tall || radius <= 30) layer.near(true); layer.box.expandByPoint(ball.center.set(center[0] - radius, heightAt(...center) || 0, center[1] - radius)).expandByPoint(ball.center.set(center[0] + radius, (heightAt(...center) || 0) + 0.1, center[1] + radius)); layer.fill(true); layers.push(layer); group.add(layer.group);
    });
    return show({ group, layers, solids, ground: b.ground, name: b.n, more: radius > 30 });
  };
  /** Kolik místa pro pohyb zabere věc: [poloměr, výška] v metrech, nebo null, když se jí dá projít. */
  things.trunk = (kind, scale = 1, opts = {}) => { const d = spec(SPECIES, kind, 'UNKNOWN_THING', 'Věc'), h = (Number(opts.height) || d.h) * scale; if (d.solid === 'none' || opts.state === 'fallen') return null; if (d.f === 'tree') return [Math.max(0.12, h * (d.trunk ?? 0.026) * 1.25), h * 0.8]; if (typeof d.solid === 'number') return [h * d.solid, h]; if ((d.solid !== 'box' && d.f !== 'made') || h < 0.3) return null; const b = things.shape(kind, opts, 1).boundingBox; return [((b.max.x - b.min.x + b.max.z - b.min.z) / 4) * 0.82 * scale, b.max.y * 0.92 * scale]; };

  let busy = false;
  things.refresh = (camera) => {
    camera.getWorldPosition(eye); camera.getWorldDirection(look); if (!busy && eye.distanceToSquared(was.eye) < 0.36 && look.dot(was.look) > 0.9985 && camera.fov === was.fov) return; was.eye.copy(eye); was.look.copy(look); was.fov = camera.fov; frustum.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); busy = false;
    for (const f of fields) for (const l of f.layers) { if (f.more && l.near(false)) busy = true; l.fill(false); }
  };
  if (scene) { const before = scene.onBeforeRender; scene.onBeforeRender = function (r, s, camera, ...rest) { before?.call(this, r, s, camera, ...rest); if (camera.isPerspectiveCamera && fields.length) things.refresh(camera); }; }
  things.update = (t, wind) => { material.uniforms.uThingTime.value = t; if (wind !== undefined) material.uniforms.uThingWind.value = wind; };
  things.remove = (field) => { const i = fields.indexOf(field); if (i >= 0) fields.splice(i, 1); field.group.removeFromParent(); for (const l of field.layers) for (const m of l.meshes.values()) m.dispose(); };
  /** Kolik toho knihovna drží v paměti grafiky. */
  things.stats = () => { let bytes = 0; for (const g of shapes.values()) { for (const a of Object.values(g.attributes)) bytes += a.array.byteLength; bytes += g.index.array.byteLength; } let copies = 0, seen = 0; for (const f of fields) for (const l of f.layers) { copies += l.total; for (const m of l.meshes.values()) { seen += m.count; bytes += m.instanceMatrix.array.byteLength; } } return { shapes: shapes.size, copies, seen, megabytes: Math.round(bytes / 1e4) / 100 }; };
  things.info = (kind) => spec(SPECIES, kind, 'UNKNOWN_THING', 'Věc'); things.land = (name) => spec(BIOMES, name, 'UNKNOWN_BIOME', 'Krajina');
  return things;
}
