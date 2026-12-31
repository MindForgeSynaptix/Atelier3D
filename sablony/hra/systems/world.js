// Svět: pevné překážky, pohyb s kolizemi, paprsek, viditelnost, hledání cesty, spouštěče, kutálení předmětů a voda.
export const meta = {
  name: 'world', about: 'Podlaha, překážky, kolize, gravitace, paprsek, hledání cesty, spouštěcí zóny, voda, házené předměty.', needs: [],
  params: {
    floor: { default: 60, min: 0, max: 400, about: 'strana rovné podlahy v metrech, 0 = žádná (propast nebo vlastní terén)' }, kind: { default: 'grass', about: 'povrch podlahy: grass, soil, stone, tiles, wood…' }, color: { default: '#7f9a5c', about: 'barva podlahy' },
    gravity: { default: 22, min: 0, max: 60, about: 'tíha; hry mívají 20–25' }, water: { default: null, about: 'výška hladiny, nebo null' }, bounds: { default: true, about: 'hráč neodejde z podlahy' },
  },
  api: {
    'block(x, y, z, šířka, výška, hloubka, { color, kind, name })': 'kvádr s kolizí, y = spodek', 'solid(objekt)': 'kolize pro vlastní objekt (podle obalového kvádru), vrátí překážku', 'collide(překážka, zapnuto)': 'collide(brana, false) = dá se projít, true = zase zavřeno; nové kolo to vrátí samo', 'remove(překážka)': 'zruší kolizi i objekt',
    'terrain(objekt, heightAt)': 'nerovný terén místo podlahy', 'ground(druh, barva)': 'jiný povrch podlahy', 'ray(odkud, směr, délka)': '{ point, normal, distance, actor, solid } nebo null', 'sees(a, b)': 'vidí na sebe?', 'path(odkud, kam)': 'body cesty kolem překážek',
    'zone([x, z], poloměr, { enter, leave, once })': 'spouštěč pro hráče', 'body(objekt, { radius, bounce })': 'předmět, který padá a kutálí se; má v a kick(vektor)', 'spot({ near, min, max })': 'náhodné volné místo',
  },
};
const STEP_UP = 0.36, CELL = 4;
export function create(game, p) {
  const { THREE, scene, surface } = game, solids = [], big = [], moving = [], grid = new Map(), zones = [], bodies = [], materials = new Map(), nav = new Map();
  const key = (i, j) => (i + 4096) * 8192 + j + 4096, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); let heightAt = p.floor ? () => 0 : null, half = p.floor / 2, slow = 0, low = p.floor ? 0 : Infinity;
  const world = { water: p.water, gravity: p.gravity, grip: 1, /* přilnavost země, mění ji počasí */ solids, zones, bodies, get half() { return half; } };

  // ---------- překážky ----------
  function index(s, on) {
    const a = Math.floor(s.min.x / CELL), b = Math.floor(s.max.x / CELL), c = Math.floor(s.min.z / CELL), d = Math.floor(s.max.z / CELL); nav.clear();
    if (s.moving || (b - a + 1) * (d - c + 1) > 64) { const list = s.moving ? moving : big; on ? list.push(s) : list.splice(list.indexOf(s), 1); return; }
    for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const k = key(i, j); if (on) grid.has(k) ? grid.get(k).push(s) : grid.set(k, [s]); else { const l = grid.get(k), at = l?.indexOf(s) ?? -1; if (at >= 0) l.splice(at, 1); } }
  }
  world.solid = (object, more = {}) => {
    object.updateWorldMatrix(true, true); const box = more.min ? new THREE.Box3(more.min, more.max) : new THREE.Box3().setFromObject(object, true);
    if (box.isEmpty()) game.fail('EMPTY_SOLID', `Objekt „${object.name}“ nemá žádný tvar, kolizi nejde spočítat.`, 'Nejdřív do něj přidej tvary, potom volej world.solid.');
    const s = { min: box.min, max: box.max, object, off: false, moving: false, v: V(), kind: more.kind ?? 'stone', initial: !game.started, ...more }; solids.push(s); index(s, true); low = Math.min(low, s.min.y); return s;
  };
  /** Po posunutí objektu (plošina, dveře) srovná kolizi. */
  world.sync = (s) => { const box = new THREE.Box3().setFromObject(s.object, true); if (!s.moving) index(s, false); s.min.copy(box.min); s.max.copy(box.max); if (!s.moving) index(s, true); };
  /** Překážka, nebo objekt, který ji má: world.collide(brana, false) = dá se projít. Nové kolo vrátí stav ze začátku. */
  world.collide = (what, on) => {
    const s = solids.includes(what) ? what : what?.userData?.solid ?? solids.find((q) => q.object === what);
    if (!s || typeof on !== 'boolean') game.fail('BAD_PARAM', 'world.collide potřebuje překážku a true nebo false.', 'const s = world.solid(kridla); world.collide(s, false) = dá se projít.');
    s.start ??= s.off; if (s.off === on) { s.off = !on; nav.clear(); }
  };
  world.remove = (s) => { const at = solids.indexOf(s); if (at < 0) return; solids.splice(at, 1); index(s, false); s.object.removeFromParent(); };
  const paint = (kind, color, w, h) => { const k = [kind, color, Math.round(w), Math.round(h)].join(); if (!materials.has(k)) materials.set(k, kind ? surface(THREE, kind, { color, size: [Math.max(1, Math.round(w)), Math.max(1, Math.round(h))] }) : new THREE.MeshStandardMaterial({ color, roughness: 0.85 })); return materials.get(k); };
  world.block = (x, y, z, w, h, d, { color = '#9a8f7e', kind = 'stone', name = 'blok', solid = true } = {}) => {
    const side = paint(kind, color, Math.max(w, d), h), top = paint(kind, color, w, d), o = game.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), [side, side, top, top, side, side], name); o.position.set(x, y, z);
    if (solid) o.userData.solid = world.solid(o, { kind }); return o;
  };
  world.terrain = (object, height) => { heightAt = height; if (floor) floor.visible = false; if (object && !object.parent) scene.add(object); if (object) { const b = new THREE.Box3().setFromObject(object); half = Math.max(b.max.x, b.max.z); } nav.clear(); };
  world.heightAt = (x, z) => heightAt?.(x, z) ?? -Infinity;
  let floor = null; Object.defineProperty(world, 'flat', { get: () => !!floor?.visible });
  if (p.floor) { floor = game.add(new THREE.PlaneGeometry(p.floor, p.floor).rotateX(-Math.PI / 2), surface(THREE, p.kind, { color: p.color, size: [p.floor, p.floor] }), 'podlaha'); floor.castShadow = false; }
  /** Jiný povrch rovné podlahy: world.ground('sand', '#d9b57c'). */
  world.ground = (kind, color) => { if (floor) floor.material = surface(THREE, kind, { color, size: [p.floor, p.floor] }); p.kind = kind; };
  if (p.water !== null) { const w = game.add(new THREE.PlaneGeometry(p.floor * 3 || 200, p.floor * 3 || 200).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#2f7f95', roughness: 0.12, transparent: true, opacity: 0.72 }), 'hladina'); w.position.y = p.water; w.castShadow = false; w.userData.helper = true; }

  const seen = new Set();
  function near(x, z, r, out) { // překážky v okolí, každá jednou
    out.length = 0; seen.clear(); for (const s of big) if (!s.off) out.push(s); for (const s of moving) if (!s.off) out.push(s);
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const s of grid.get(key(i, j)) ?? []) if (!s.off && !seen.has(s)) { seen.add(s); out.push(s); }
    return out;
  }
  world.near = (x, z, r = 2) => near(x, z, r, []);
  const hits = (s, x, y, z, r, h) => x + r > s.min.x && x - r < s.max.x && y + h > s.min.y && y < s.max.y && z + r > s.min.z && z - r < s.max.z, around = [], spare = [];
  world.free = (x, y, z, r = 0.4, h = 1.5) => !near(x, z, r, spare).some((s) => hits(s, x, y, z, r, h));

  // ---------- pohyb postavy: osa po ose, takže podél zdi klouže ----------
  world.move = (a, dt) => {
    const o = a.object.position, r = a.radius, h = a.height, was = a.grounded, ride = a.standing && !a.standing.off ? a.standing : null, dx = (a.v.x + (ride?.v.x ?? 0)) * dt, dz = (a.v.z + (ride?.v.z ?? 0)) * dt;
    a.grounded = a.blocked = false; a.standing = null; const parts = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r * 0.8)));
    if (ride) o.y = Math.max(o.y, ride.max.y);
    for (let n = 0; n < parts; n++) for (const [axis, d] of [['x', dx / parts], ['z', dz / parts]]) {
      if (!d) continue; const from = o[axis], ground = heightAt && was ? heightAt(o.x, o.z) : null; o[axis] += d;
      if (ground !== null && heightAt(o.x, o.z) - ground > Math.abs(d) * 1.5 + 0.02) { o[axis] = from; a.v[axis] = 0; a.blocked = true; continue; } // příliš strmý svah
      for (const s of near(o.x, o.z, r, around)) { if (!hits(s, o.x, o.y, o.z, r, h)) continue;
        if (was && s.max.y - o.y <= STEP_UP && world.free(o.x, s.max.y + 0.01, o.z, r, h)) { o.y = s.max.y + 1e-3; continue; } // schod
        o[axis] = d > 0 ? s.min[axis] - r - 1e-3 : s.max[axis] + r + 1e-3; a.v[axis] = 0; a.blocked = true; }
    }
    if (p.bounds && half) { o.x = Math.min(half - r, Math.max(r - half, o.x)); o.z = Math.min(half - r, Math.max(r - half, o.z)); }
    const down = a.v.y <= 0; o.y += a.v.y * dt;
    for (const s of near(o.x, o.z, r, around)) { if (!hits(s, o.x, o.y - (was && down ? 0.02 : 0), o.z, r, h)) continue;
      if (down) { o.y = s.max.y; a.grounded = true; a.standing = s; a.floor = s.kind; a.v.y = 0; } else { o.y = s.min.y - h - 1e-3; a.v.y = 0; } }
    const g = world.heightAt(o.x, o.z); if (o.y <= g || (was && down && o.y - g < 0.22 && !a.grounded)) { o.y = g; a.grounded = true; a.floor = p.kind; if (a.v.y < 0) a.v.y = 0; }
    a.swimming = world.water !== null && o.y + h * 0.65 < world.water;
    if (o.y < Math.max(-25, (low < Infinity ? low : 0) - 7) && a.alive !== false) game.emit('fall', { actor: a });
  };

  // ---------- paprsek ----------
  const inv = V();
  world.ray = (from, dir, max = 100, { ignore = null, actors = true } = {}) => {
    let best = max, hit = null; inv.set(1 / (dir.x || 1e-9), 1 / (dir.y || 1e-9), 1 / (dir.z || 1e-9));
    for (const s of solids) { if (s.off || s === ignore) continue; let lo = 0, hi = best, side = '';
      for (const k of ['x', 'y', 'z']) { let a = (s.min[k] - from[k]) * inv[k], b = (s.max[k] - from[k]) * inv[k]; if (a > b) [a, b] = [b, a]; if (a > lo) { lo = a; side = k; } hi = Math.min(hi, b); if (lo > hi) break; }
      if (lo <= hi && lo < best && side) { best = lo; hit = { solid: s, normal: V().setComponent('xyz'.indexOf(side), -Math.sign(dir[side])) }; } }
    if (actors) for (const a of game.actors) { if (a === ignore || a.alive === false || a.ghost) continue; const o = a.object.position, x = from.x - o.x, z = from.z - o.z, r = a.radius * 1.15, A = dir.x ** 2 + dir.z ** 2, B = x * dir.x + z * dir.z, C = x * x + z * z - r * r;
      let t = -1; if (C <= 0) t = 0; else { const D = B * B - A * C; if (D < 0 || A < 1e-9) continue; t = (-B - Math.sqrt(D)) / A; } if (t < 0 || t >= best) continue;
      const y = from.y + dir.y * t - o.y; if (y < 0 || y > a.height) continue; best = t; hit = { actor: a, head: y > a.height * 0.82, normal: V(x + dir.x * t, 0, z + dir.z * t).normalize() }; }
    if (heightAt) { if (floor?.visible) { const t = -from.y / (dir.y || 1e-9); if (t > 0 && t < best) { best = t; hit = { normal: V(0, 1, 0), ground: true }; } }
      else for (let t = 0.4, last = 0; t < best; last = t, t += 0.5) if (from.y + dir.y * t < world.heightAt(from.x + dir.x * t, from.z + dir.z * t)) { best = (last + t) / 2; hit = { normal: V(0, 1, 0), ground: true }; break; } }
    return hit && Object.assign(hit, { distance: best, point: V().copy(from).addScaledVector(dir, best) });
  };
  const eyeA = V(), eyeB = V(), dirAB = V();
  world.sees = (a, b) => { eyeA.copy(a.object.position).y += a.height * 0.85; eyeB.copy(b.object.position).y += b.height * 0.7; const d = dirAB.subVectors(eyeB, eyeA).length(); return d < 0.01 || !world.ray(eyeA, dirAB.divideScalar(d), d - 0.05, { actors: false }); };

  // ---------- cesta po metrové mřížce (A*) ----------
  const open = (i, j) => { const k = key(i, j); let v = nav.get(k); if (v === undefined) { const y = world.heightAt(i, j); v = Math.abs(i) <= half && Math.abs(j) <= half && y > -Infinity && (world.water === null || y > world.water - 1) && world.free(i, y + STEP_UP, j, 0.42, 1.2); nav.set(k, v); } return v; };
  const clear = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.4); let y = world.heightAt(a.x, a.z); for (let k = 1; k <= n; k++) { const x = a.x + ((b.x - a.x) * k) / n, z = a.z + ((b.z - a.z) * k) / n, g = world.heightAt(x, z); if (Math.abs(g - y) > 0.6 || !world.free(x, g + STEP_UP, z, 0.4, 1.2)) return false; y = g; } return true; };
  world.clear = clear;
  world.path = (from, to) => {
    if (clear(from, to)) return [V().copy(to)];
    const snap = (v) => { const i = Math.round(v.x), j = Math.round(v.z); for (let r = 0; r < 4; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && open(i + a, j + b)) return [i + a, j + b]; return null; };
    const A = snap(from), B = snap(to); if (!A || !B) return []; const far = (i, j) => { const x = Math.abs(i - B[0]), z = Math.abs(j - B[1]); return 10 * (x + z) - 6 * Math.min(x, z); };
    const cost = new Map([[key(...A), 0]]), prev = new Map(), closed = new Set(), buckets = []; const put = (f, n) => (buckets[f] ??= []).push(n); put(far(...A), A); let left = 4000, f = 0;
    for (; f < buckets.length && left; ) { const n = buckets[f]?.pop(); if (!n) { f++; continue; } left--; const [i, j] = n, g = cost.get(key(i, j));
      if (i === B[0] && j === B[1]) { const out = [V().copy(to)]; for (let c = n; c; c = prev.get(key(...c))) out.push(V(c[0], world.heightAt(...c), c[1])); out.reverse(); const short = []; for (let a = 0; a < out.length - 1; ) { let b = Math.min(out.length - 1, a + 14); while (b > a + 1 && !clear(out[a], out[b])) b--; short.push(out[b]); a = b; } return short; }
      if (closed.has(key(i, j))) continue; closed.add(key(i, j));
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if ((!a && !b) || !open(i + a, j + b) || (a && b && (!open(i + a, j) || !open(i, j + b)))) continue; if (Math.abs(world.heightAt(i + a, j + b) - world.heightAt(i, j)) > 1) continue;
        const c = g + (a && b ? 14 : 10), k = key(i + a, j + b); if (c >= (cost.get(k) ?? Infinity)) continue; cost.set(k, c); prev.set(k, n); const e = c + far(i + a, j + b); put(e, [i + a, j + b]); if (e < f) f = e; } }
    return [];
  };
  world.spot = ({ near: c = V(), min = 0, max = half * 0.9 } = {}) => { const P = V(); for (let n = 0; n < 200; n++) { const a = game.rng() * Math.PI * 2, d = min + Math.sqrt(game.rng()) * (max - min), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (Math.abs(x) < half - 1 && Math.abs(z) < half - 1 && open(Math.round(x), Math.round(z)) && world.free(x, world.heightAt(x, z) + STEP_UP, z, 0.5, 1.5)) return P.set(x, world.heightAt(x, z), z); } return P.copy(c); };

  // ---------- spouštěče ----------
  world.zone = (at, radius, { enter, leave, once = false, height = 3 } = {}) => { const z = { x: at[0], y: at.length > 2 ? at[1] : null, z: at.at(-1), radius, height, enter, leave, once, inside: false, off: false, initial: !game.started }; zones.push(z); return z; };

  // ---------- předměty, které padají a kutálejí se ----------
  world.body = (object, { radius = 0.3, bounce = 0.35, friction = 1.4, mass = 1, float = 0 } = {}) => { if (!object.parent) scene.add(object); object.userData.float = true;
    const b = { object, radius, bounce, friction, mass, float, v: V(), sleep: false, initial: !game.started, home: object.position.clone(), kick(x, y, z) { b.sleep = false; b.v.add(x.isVector3 ? x : V(x, y, z)); }, remove() { const i = bodies.indexOf(b); if (i >= 0) bodies.splice(i, 1); object.removeFromParent(); } }; bodies.push(b); return b; };
  const n = V(), spin = V(), close = V();
  function roll(b, dt) {
    const o = b.object.position; if (b.sleep) return; b.v.y -= world.gravity * dt;
    if (world.water !== null && o.y < world.water) { b.v.y += world.gravity * (b.float ? 1 + b.float : 0.4) * dt; b.v.multiplyScalar(Math.exp(-2.5 * dt)); }
    const parts = Math.max(1, Math.ceil((b.v.length() * dt) / (b.radius * 0.7))), h = dt / parts; let touch = false;
    for (let k = 0; k < parts; k++) { o.addScaledVector(b.v, h);
      const push = (depth) => { o.addScaledVector(n, depth); const into = b.v.dot(n); if (into < 0) { if (into < -2.5) game.emit('bump', { body: b, speed: -into }); b.v.addScaledVector(n, -into * (1 + (into < -1 ? b.bounce : 0))); } touch = true; };
      const g = world.heightAt(o.x, o.z); if (o.y - b.radius < g) { n.set(world.heightAt(o.x - 0.2, o.z) - world.heightAt(o.x + 0.2, o.z), 0.4, world.heightAt(o.x, o.z - 0.2) - world.heightAt(o.x, o.z + 0.2)).normalize(); push(g + b.radius - o.y); }
      for (const s of near(o.x, o.z, b.radius, around)) { close.copy(o).clamp(s.min, s.max); n.subVectors(o, close); const d = n.length(); if (d >= b.radius) continue; if (d < 1e-6) { n.set(0, 1, 0); push(s.max.y - o.y + b.radius); } else { n.divideScalar(d); push(b.radius - d); } } }
    for (const a of game.actors) { if (a.alive === false) continue; const q = a.object.position, x = o.x - q.x, z = o.z - q.z, d = Math.hypot(x, z), r = a.radius + b.radius; if (d < r && d > 1e-4 && o.y > q.y - 0.1 && o.y < q.y + a.height) { const u = (a.v.x * x + a.v.z * z) / d - (b.v.x * x + b.v.z * z) / d; o.x = q.x + (x / d) * r; o.z = q.z + (z / d) * r; if (u > 0) { b.v.x += (x / d) * u * 1.1; b.v.z += (z / d) * u * 1.1; } } }
    if (touch) { const k = Math.exp(-b.friction * dt); b.v.x *= k; b.v.z *= k; if (b.v.lengthSq() < 0.02) b.v.set(0, 0, 0); }
    spin.set(b.v.z, 0, -b.v.x); const w = spin.length(); if (w > 0.01) b.object.rotateOnWorldAxis(spin.divideScalar(w), (w * dt) / b.radius); if (o.y < -30) b.remove();
  }
  game.steps.push((dt) => { for (const b of [...bodies]) roll(b, dt); if ((slow -= dt) > 0) return; slow = 0.05;
    const a = game.player?.actor; if (!a) return; const o = a.object.position;
    for (const z of [...zones]) { const inside = !z.off && a.alive !== false && Math.hypot(o.x - z.x, o.z - z.z) < z.radius && (z.y === null || Math.abs(o.y - z.y) < z.height); if (inside === z.inside) continue; z.inside = inside; if (inside) { if (z.once) z.off = true; z.enter?.(z); } else z.leave?.(z); } });
  game.on('restart', () => {
    for (const s of [...solids]) if (!s.initial) world.remove(s); else if (s.start !== undefined && s.off !== s.start) { s.off = s.start; nav.clear(); } for (const b of [...bodies]) { if (!b.initial) b.remove(); else { b.object.position.copy(b.home); b.v.set(0, 0, 0); b.sleep = false; } }
    for (let i = zones.length - 1; i >= 0; i--) if (!zones[i].initial) zones.splice(i, 1); else Object.assign(zones[i], { inside: false, off: false });
  });
  return world;
}
