// Postava z jednoduchých tvarů s klouby a hotovými pohyby. Kouká k +z, počátek je u nohou.
export const meta = {
  name: 'figure', about: 'Postavička s klouby a pohyby: stání, chůze, běh, skok, pád, dřep, ležení, plavání, úder, míření, zásah, smrt.', needs: [], params: {},
  api: {
    'make({ height, build, skin, shirt, pants, hair, hat, face, pack })': 'nová postava; build 0.7 hubená až 1.6 mohutná, hat: none, cap, helmet, hood, horns; face: human, robot, zombie, mask', 'postava.play(pohyb, čas)': 'jednorázový pohyb: attack, throw, hit, use, wave, cheer',
    'postava.state': 'trvalý stav, řídí ho hráč a nepřátelé sami', 'postava.hand': 'skupina v pravé ruce, sem patří zbraň nebo předmět', 'postava.flash(barva)': 'záblesk při zásahu',
  },
};
// úhly kloubů: záporné rameno a kyčel = dopředu, kladné koleno = pata dozadu, záporný loket = předloktí dopředu
const REST = { y: 0, lean: 0, twist: 0, head: 0, la: 0, laz: 0.12, le: -0.15, ra: 0, raz: -0.12, re: -0.15, ll: 0, lk: 0.03, rl: 0, rk: 0.03, tilt: 0, roll: 0 };
const step = (f, a) => { const s = Math.sin(f), c = Math.cos(f); return { ll: -s * a, rl: s * a, lk: Math.max(0, -c) * a * 1.5 + 0.05, rk: Math.max(0, c) * a * 1.5 + 0.05, la: s * a * 0.8, ra: -s * a * 0.8, y: Math.abs(c) * 0.05 * a - 0.03 * a, twist: s * a * 0.12 }; };
const POSE = {
  idle: (f, t) => ({ y: Math.sin(t * 1.8) * 0.006, la: Math.sin(t * 1.8) * 0.03, ra: Math.sin(t * 1.8 + 0.4) * 0.03, head: Math.sin(t * 0.7) * 0.05 }),
  walk: (f) => ({ ...step(f, 0.5), lean: 0.05 }), run: (f) => ({ ...step(f, 0.95), lean: 0.24, le: -1.4, re: -1.4 }),
  jump: () => ({ la: -2.3, ra: -0.7, le: -0.5, re: -0.9, ll: -0.9, lk: 1.3, rl: 0.25, rk: 0.5, lean: 0.08 }), fall: (f, t) => ({ la: -2.4 + Math.sin(t * 9) * 0.15, ra: -2.4 - Math.sin(t * 9) * 0.15, laz: 0.7, raz: -0.7, ll: -0.35, lk: 0.7, rl: 0.1, rk: 0.6 }),
  crouch: (f, t, v) => { const s = v > 0.3 ? step(f, 0.3) : { ll: 0, rl: 0, lk: 0, rk: 0, la: 0, ra: 0 }; return { y: -0.34, lean: 0.5, ll: -1.25 + s.ll, lk: 1.6 + s.lk, rl: -1.0 + s.rl, rk: 1.7 + s.rk, la: -0.4 + s.la, ra: -0.4 + s.ra, le: -0.9, re: -0.9, head: -0.4 }; },
  swim: (f, t) => ({ tilt: 1.25, y: 0.25, la: -2.6 + Math.sin(t * 4) * 0.7, ra: -2.6 - Math.sin(t * 4) * 0.7, laz: 0.4, raz: -0.4, ll: Math.sin(t * 8) * 0.35, rl: -Math.sin(t * 8) * 0.35, head: -0.8 }),
  prone: (f, t, v) => { const s = v > 0.1 ? Math.sin(f * 1.6) : 0; return { tilt: 1.45, y: -0.6, la: -2.7 + s * 0.35, ra: -2.7 - s * 0.35, le: -1.1, re: -1.1, laz: 0.35, raz: -0.35, ll: -0.25 + s * 0.35, rl: -0.25 - s * 0.35, lk: 0.5 + s * 0.4, rk: 0.5 - s * 0.4, head: -0.9, twist: s * 0.12 }; },
  climb: (f) => ({ la: -2.5 + Math.sin(f) * 0.5, ra: -2.5 - Math.sin(f) * 0.5, le: -0.6, re: -0.6, ll: -0.9 - Math.sin(f) * 0.5, rl: -0.9 + Math.sin(f) * 0.5, lk: 1.2, rk: 1.2 }), dash: () => ({ lean: 0.75, la: 0.9, ra: 0.9, ll: -0.7, lk: 0.6, rl: 0.8, rk: 0.4 }), slide: () => ({ y: -0.55, tilt: -0.9, ll: -0.5, rl: -0.9, rk: 1.1, la: 0.6, ra: 0.6, head: 0.6 }),
  sit: () => ({ y: -0.42, ll: -1.5, rl: -1.5, lk: 1.5, rk: 1.5, la: -0.6, ra: -0.6, le: -0.7, re: -0.7 }), ready: (f, t) => ({ lean: -0.18, ra: -2.7, re: -0.5, la: -0.5, twist: -0.35, y: Math.sin(t * 40) * 0.006 }), dead: () => ({ tilt: -1.52, y: -0.78, la: -0.3, ra: 0.2, laz: 0.9, raz: -0.8, ll: -0.15, rl: 0.1, lk: 0.3 }),
};
const bell = (k) => Math.sin(Math.min(1, k) * Math.PI), out = (k) => 1 - (1 - k) ** 3;
const ACT = { // jednorázové pohyby se přičtou k tomu, co postava právě dělá
  attack: [0.38, (k) => (k < 0.3 ? { ra: -2.6 * out(k / 0.3), re: -0.7, twist: -0.5 * out(k / 0.3) } : { ra: -2.6 + 2.2 * out((k - 0.3) / 0.4), re: -0.1, twist: -0.5 + 1.1 * out((k - 0.3) / 0.4), lean: 0.25 * bell((k - 0.3) / 0.7) })],
  throw: [0.45, (k) => (k < 0.4 ? { ra: 0.9 * (k / 0.4), re: -1.6 } : { ra: 0.9 - 3 * out((k - 0.4) / 0.4), re: -0.2, twist: 0.4 })], hit: [0.28, (k) => ({ lean: -0.4 * bell(k), head: -0.4 * bell(k), la: -0.6 * bell(k), ra: -0.6 * bell(k) })],
  use: [0.4, (k) => ({ ra: -1.4 * bell(k), re: -0.2 })], wave: [1.4, (k) => ({ ra: -2.8 * Math.min(1, k * 5, (1 - k) * 5), raz: Math.sin(k * 26) * 0.35 })], cheer: [1.2, (k) => ({ la: -2.8, ra: -2.8, laz: 0.3, raz: -0.3, y: Math.abs(Math.sin(k * 14)) * 0.12 })],
};
const shapes = new Map();
export function create(game) {
  const { THREE } = game, all = new Set(), color = new THREE.Color();
  const shape = (key, make) => { if (!shapes.has(key)) shapes.set(key, make()); return shapes.get(key); };
  const limb = (r, l) => shape(`l${r}/${l}`, () => new THREE.CapsuleGeometry(r, l, 4, 12).translate(0, -l / 2, 0)), ball = (r) => shape(`b${r}`, () => new THREE.SphereGeometry(r, 20, 14)), box = (w, h, d) => shape(`k${w}/${h}/${d}`, () => new THREE.BoxGeometry(w, h, d));
  const api = { all };
  api.make = ({ height = 1.75, build = 1, skin = '#e0b08c', shirt = '#3f6f9e', pants = '#39414f', hair = '#3a2a1e', hat = 'none', face = 'human', pack = false, name = 'postava' } = {}) => {
    const root = new THREE.Group(), body = new THREE.Group(), b = build; root.name = name; root.userData.float = true; root.add(body); const mat = (c, more) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, emissive: '#000000', ...more }), metal = face === 'robot' ? { metalness: 1, roughness: 0.45 } : {};
    const M = { skin: mat(skin, metal), shirt: mat(shirt, metal), pants: mat(pants, metal), hair: mat(hair), dark: mat(face === 'robot' || face === 'mask' ? '#101418' : '#1d2026'), eye: mat(face === 'robot' ? '#5fe0ff' : face === 'zombie' ? '#f2e36b' : '#ffffff', ['robot', 'zombie', 'mask'].includes(face) ? { emissive: face === 'robot' ? '#2fb8e0' : face === 'mask' ? '#ff4a2a' : '#8a7a10', emissiveIntensity: 1.4 } : {}) };
    const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }, put = (g, geo, m, x = 0, y = 0, z = 0, n = 'cast') => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.name = n; g.add(o); return o; };
    const hips = joint(body, 0, 0.92, 0), chest = joint(hips, 0, 0.06, 0); put(hips, ball(0.16), M.pants, 0, 0, 0, 'panev').scale.set(1.05 * b, 0.8, 0.85 * b);
    put(chest, shape('trup', () => new THREE.CapsuleGeometry(0.17, 0.26, 6, 18).translate(0, 0.24, 0)), M.shirt, 0, 0, 0, 'trup').scale.set(1.12 * b, 1, 0.78 * b); put(hips, box(0.35, 0.06, 0.27), M.dark, 0, 0.06, 0, 'pásek').scale.set(b, 1, b);
    const neck = joint(chest, 0, 0.55, 0), head = joint(neck, 0, 0.13, 0); put(neck, limb(0.055, 0.08), M.skin, 0, 0.06, 0, 'krk'); const skull = put(head, face === 'robot' ? box(0.25, 0.25, 0.24) : ball(0.15), M.skin, 0, 0.03, 0, 'hlava'); if (face !== 'robot') skull.scale.set(0.92, 1.1, 1);
    for (const s of [-1, 1]) { put(head, ball(0.026), M.eye, s * 0.055, 0.045, 0.128, 'oko'); if (face === 'human') put(head, ball(0.013), M.dark, s * 0.056, 0.045, 0.15, 'zornice'); }
    if (face === 'human') { put(head, ball(0.02), M.skin, 0, 0.005, 0.152, 'nos'); put(head, box(0.055, 0.01, 0.01), M.dark, 0, -0.05, 0.14, 'ústa'); } if (face === 'zombie') put(head, box(0.08, 0.03, 0.02), M.dark, 0, -0.06, 0.135, 'ústa'); if (face === 'mask') put(head, box(0.2, 0.07, 0.06), M.dark, 0, 0.045, 0.1, 'maska'); if (face === 'robot') put(head, limb(0.01, 0.1), M.dark, 0.08, 0.26, 0, 'anténa');
    const dome = shape('dome', () => new THREE.SphereGeometry(0.166, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)); if (hat === 'none' && face !== 'robot') put(head, dome, M.hair, 0, 0.045, -0.018, 'vlasy'); if (hat === 'cap') { put(head, dome, M.hair, 0, 0.06, 0, 'čepice'); put(head, box(0.17, 0.018, 0.13), M.hair, 0, 0.075, 0.19, 'kšilt'); }
    if (hat === 'helmet') { put(head, dome, M.hair, 0, 0.05, 0, 'přilba').scale.setScalar(1.13); put(head, box(0.03, 0.16, 0.03), M.hair, 0, 0.03, 0.172, 'nánosek'); } if (hat === 'hood') M.hair.side = THREE.DoubleSide; if (hat === 'hood') put(head, shape('hood', () => new THREE.SphereGeometry(0.19, 20, 14, Math.PI * 0.72, Math.PI * 1.56)), M.hair, 0, 0.03, -0.01, 'kapuce'); if (hat === 'horns') { put(head, dome, M.hair, 0, 0.045, 0, 'vlasy'); for (const s of [-1, 1]) put(head, shape('roh', () => new THREE.ConeGeometry(0.035, 0.18, 10).translate(0, 0.09, 0)), M.eye, s * 0.11, 0.13, 0, 'roh').rotation.z = -s * 0.5; }
    if (pack) put(chest, box(0.28, 0.34, 0.16), M.hair, 0, 0.27, -0.2 * b, 'batoh');
    const arm = (s) => { const a = joint(chest, s * 0.215 * b, 0.45, 0), e = joint(a, 0, -0.27, 0), h = joint(e, 0, -0.26, 0); put(a, ball(0.075), M.shirt, 0, 0, 0, 'rameno').scale.setScalar(b ** 0.5); put(a, limb(0.055, 0.24), M.shirt, 0, 0, 0, 'paže').scale.set(b, 1, b); put(e, limb(0.046, 0.22), M.skin, 0, 0, 0, 'předloktí').scale.set(b, 1, b); put(h, ball(0.058), M.skin, 0, -0.02, 0, 'dlaň'); return [a, e, h]; };
    const leg = (s) => { const a = joint(hips, s * 0.095 * b, -0.03, 0), k = joint(a, 0, -0.42, 0), f = joint(k, 0, -0.4, 0); put(a, limb(0.076, 0.38), M.pants, 0, 0, 0, 'stehno').scale.set(b, 1, b); put(k, limb(0.06, 0.34), M.pants, 0, 0, 0, 'lýtko').scale.set(b, 1, b); put(f, shape('bota', () => new THREE.CapsuleGeometry(0.052, 0.13, 4, 12).rotateX(Math.PI / 2)), M.dark, 0, -0.018, 0.045, 'bota').scale.set(1.15, 1, 1); return [a, k]; };
    const [la, le] = arm(1), [ra, re, hand] = arm(-1), [ll, lk] = leg(1), [rl, rk] = leg(-1); root.scale.setScalar(height / 1.75); // pravá ruka je u postavy koukající k +z na −x
    const cur = { ...REST }, goal = { ...REST }; let phase = game.rng() * 6, act = null, limp = null, flashed = 0, clock = phase;
    const fig = { object: root, hand, head, materials: M, state: 'idle', speed: 0, aim: null, visible: true };
    fig.play = (n, time) => { if (!ACT[n]) game.fail('UNKNOWN_MOVE', `Pohyb „${n}“ neznám.`, `Umí: ${Object.keys(ACT).join(', ')}`); act = { f: ACT[n][1], time: time ?? ACT[n][0], t: 0 }; };
    fig.flash = (c = '#ff3b1f') => { flashed = 0.12; for (const m of [M.skin, M.shirt, M.pants, M.hair]) { m.emissive.copy(color.set(c)); m.emissiveIntensity = 0.9; } };
    /** Pád po zásahu: tělo se svalí směrem x, z (od rány) a končetiny dokmitají jako na pružinách. */
    fig.fall = (x = 0, z = 0, power = 1) => { const c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y), ahead = x * s + z * c, sideways = x * c - z * s, front = ahead > 0.2; limp = { tilt: front ? 1.5 : -1.52, roll: Math.max(-0.5, Math.min(0.5, -sideways * 0.5)), v: {} }; for (const n in cur) limp.v[n] = (game.rng() - 0.5) * (/^(la|ra|ll|rl|le|re|lk|rk|head)/.test(n) ? 14 : 2) * power; limp.v.tilt = Math.sign(limp.tilt) * 3.5 * power; };
    fig.update = (dt) => {
      clock += dt; phase += (fig.speed * dt * (fig.state === 'run' ? 2.5 : 3.6)) / (height / 1.75); Object.assign(goal, REST, (POSE[fig.state] ?? POSE.idle)(phase, clock, fig.speed));
      if (fig.aim !== null && fig.state !== 'dead') { goal.ra = -1.5 + fig.aim; goal.re = -0.05; goal.raz = 0; goal.la = -1.25 + fig.aim; goal.le = -0.5; goal.laz = -0.55; } // drží zbraň před sebou, aim = sklon
      const k = 1 - Math.exp(-(fig.state === 'dead' ? 7 : 16) * dt); if (fig.state !== 'dead') limp = null; if (limp) { goal.tilt = limp.tilt; goal.roll = limp.roll; if (limp.tilt > 0) { goal.la = -2.2; goal.ra = -1.2; goal.head = 0.2; } const h = Math.min(dt, 0.033); for (const n in cur) { limp.v[n] += ((goal[n] - cur[n]) * (n === 'tilt' || n === 'y' ? 60 : 38) - limp.v[n] * 7) * h; cur[n] += limp.v[n] * h; } if (Math.abs(cur.tilt) > 1.57) { cur.tilt = Math.sign(cur.tilt) * 1.57; limp.v.tilt *= -0.25; } cur.lk = Math.max(0, cur.lk); cur.rk = Math.max(0, cur.rk); cur.le = Math.min(0, cur.le); cur.re = Math.min(0, cur.re); } else for (const n in cur) cur[n] += (goal[n] - cur[n]) * k; let v = cur; if (act) { act.t += dt; const q = act.t / act.time; if (q >= 1) act = null; else { const w = Math.min(1, q * 8, (1 - q) * 5); v = { ...cur }; for (const [n, x] of Object.entries(act.f(q))) v[n] = cur[n] + (x - (n === 'lean' || n === 'y' || n === 'twist' || n === 'head' ? 0 : cur[n])) * w; } }
      body.rotation.x = v.tilt; body.position.y = 0.13 * Math.abs(Math.sin(v.tilt)); /* ležící tělo má tloušťku */ body.rotation.z = v.roll; hips.position.y = 0.92 + v.y; chest.rotation.set(v.lean, v.twist, 0); head.rotation.x = v.head; la.rotation.set(v.la, 0, v.laz); ra.rotation.set(v.ra, 0, v.raz); le.rotation.x = v.le; re.rotation.x = v.re; ll.rotation.x = v.ll; rl.rotation.x = v.rl; lk.rotation.x = v.lk; rk.rotation.x = v.rk;
      if (flashed > 0 && (flashed -= dt) <= 0) for (const m of [M.skin, M.shirt, M.pants, M.hair]) m.emissiveIntensity = 0;
    };
    /** Otočí postavu plynule do směru x, z. */
    fig.face = (x, z, dt = 1 / 120, rate = 12) => { if (Math.hypot(x, z) < 1e-3) return; const d = Math.atan2(x, z) - root.rotation.y; root.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-rate * dt)); };
    fig.remove = () => { all.delete(fig); root.removeFromParent(); for (const m of Object.values(M)) m.dispose(); }; fig.initial = !game.started; game.scene.add(root); all.add(fig); return fig;
  };
  game.updates.push((t, dt) => { if (dt) for (const f of all) if (f.object.visible) f.update(dt); });
  game.on('death', ({ actor, by, from }) => { const f = actor.figure; if (!f?.fall) return; const s = by?.object?.position ?? from, o = actor.object.position, x = s ? o.x - s.x : 0, z = s ? o.z - s.z : 0, l = Math.hypot(x, z) || 1; f.fall(x / l, z / l, game.calm ? 0.4 : 1); });
  game.on('restart', () => { for (const f of [...all]) if (!f.initial) f.remove(); else { f.state = 'idle'; f.aim = null; f.speed = 0; } });
  return api;
}
