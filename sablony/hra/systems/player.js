// Hráč: chůze, běh, dřep, skok, dvojskok, úskok, skluz, plížení, plavání, šplhání, létání. Míří tam, kam kamera nebo myš.
export const meta = {
  name: 'player', about: 'Hráč s pohybem, skokem, výdrží, životy a místem návratu. Pohled určuje systém camera.', needs: ['world', 'input', 'figure', 'camera', 'combat'],
  params: {
    at: { default: [0, 0, 5], about: 'kde začíná [x, y, z]' }, speed: { default: 4.5, min: 0.5, max: 20, about: 'chůze m/s' }, run: { default: 1.7, min: 1, max: 4, about: 'násobek při běhu' }, jump: { default: 1.4, min: 0, max: 10, about: 'výška skoku v metrech, 0 = neskáče' }, jumps: { default: 1, min: 1, max: 4, about: 'počet skoků za sebou, 2 = dvojskok' },
    dash: { default: false, about: 'úskok klávesou Q' }, prone: { default: true, about: 'lehne si klávesou Z' }, fly: { default: false, about: 'létá: mezerník nahoru, C dolů' }, stamina: { default: 100, min: 0, max: 1000, about: 'výdrž na běh a úskok, 0 = bez omezení' }, health: { default: 100, min: 1, max: 10000, about: 'zdraví' }, lives: { default: 1, min: 1, max: 99, about: 'počet životů' }, look: { default: {}, about: 'vzhled postavy, viz systém figure' },
  },
  api: { leap: '{ height, walk, run } kam doskočí v metrech; mezery a schody dělej nejvýš na 70 %', actor: 'postava: object, v (rychlost), hp, grounded, swimming', 'aim()': '{ from, dir, point } kam hráč míří', 'teleport(x, y, z)': 'přemístí', 'checkpoint(x, y, z)': 'místo návratu po smrti; když je ve zdi, posune se vedle', 'unstuck()': 'vrátí na poslední volné místo', 'boost(jméno, násobek, čas)': 'dočasně změní speed nebo jump' },
};
export function create(game, p) {
  const { THREE, world, input, figure, combat, camera: lens } = game, cam = game.cam, fig = figure.make({ name: 'hrdina', shirt: '#c8452f', hat: 'cap', hair: '#23384d', ...p.look });
  const actor = { object: fig.object, figure: fig, name: 'hráč', team: 'player', radius: 0.32, height: 1.7 * ((p.look.height ?? 1.75) / 1.75), v: new THREE.Vector3(), grounded: true, alive: true }, start = new THREE.Vector3(...p.at), back = start.clone(), wish = new THREE.Vector3(), fwd = new THREE.Vector3(), boosts = new Map();
  let air = 0, left = 0, dashT = 0, dashWait = 0, slide = 0, stride = 0, tired = false, lives = p.lives, fallV = 0, prone = false, stuck = 0, note = 0; const FULL = actor.height, good = [];
  const player = { actor, figure: fig, stamina: p.stamina, maxStamina: p.stamina, ladder: null, canMove: true, riding: null, hidden: false, bonus: {}, // bonus = trvalé násobky speed, jump, damage (postup)
    get lives() { return lives; },
    /** Kam doskočí: výška a délka mezery v metrech, chůzí a během. Mezery dělej nejvýš na 70 %. */
    get leap() { const up = Math.sqrt(2 * world.gravity * p.jump), t = (2 * up) / world.gravity; return { height: p.jump, walk: p.speed * t * 0.9, run: p.speed * p.run * t * 0.9 }; } }; game.actors.add(actor); combat.attach(actor, { hp: p.health }); cam.target = actor;
  const factor = (n) => { let f = player.bonus[n] ?? 1; for (const b of boosts.values()) if (b.what === n) f *= b.by; return f; };
  player.boost = (what, by, seconds) => { if (!['speed', 'jump', 'damage'].includes(what)) game.fail('BAD_PARAM', `Posílit jde speed, jump nebo damage, ne „${what}“.`, "player.boost('speed', 1.5, 6)"); boosts.set(what, { what, by }); game.emit('boost', { what, by, seconds }); game.after(seconds, () => boosts.delete(what)); }; player.factor = factor;
  player.teleport = (x, y, z) => { actor.object.position.set(x, y, z); actor.v.set(0, 0, 0); actor.standing = null; }; player.checkpoint = (x, y, z) => { if (!world.free(x, y + 0.4, z, 0.3, 1.1)) { const s = world.spot({ near: back.clone().set(x, y, z), max: 4 }); console.warn(`CHECKPOINT_MOVED: místo návratu [${[x, y, z].map((v) => v.toFixed(1))}] je ve zdi, posunuto na [${s.toArray().map((v) => v.toFixed(1))}]`); x = s.x; y = s.y; z = s.z; } back.set(x, y, z); };
  /** Vrátí hráče na poslední místo, kde stál volně. */
  player.unstuck = () => { const s = good.shift() ?? world.spot({ near: actor.object.position, max: 6 }); prone = false; player.teleport(s.x, s.y + 0.05, s.z); stuck = 0; };
  const eye = new THREE.Vector3(), dir = new THREE.Vector3(), point = new THREE.Vector3();
  player.aim = () => { eye.copy(actor.object.position).y += actor.height * (cam.mode === 'first' ? 0.88 : 0.72);
    if (cam.free) { lens.getWorldDirection(dir); const hit = world.ray(lens.position, dir, 150, { ignore: actor }); point.copy(lens.position).addScaledVector(dir, Math.max(hit?.distance ?? 60, cam.mode === 'first' ? 0.5 : cam.distance + 2)); } else point.copy(game.aim).y = eye.y;
    dir.subVectors(point, eye); if (dir.lengthSq() < 0.05) dir.set(Math.sin(fig.object.rotation.y), 0, Math.cos(fig.object.rotation.y)); return { from: eye.clone(), dir: dir.clone().normalize(), point: point.clone() }; };
  game.steps.push((dt) => {
    if (player.riding) { fig.state = 'sit'; fig.speed = 0; fig.aim = null; actor.grounded = true; return; } // sedí ve vozidle, polohu řídí ono
    if (!actor.alive) { if (actor.object.position.y > -20) { actor.v.x = actor.v.z = 0; actor.v.y -= world.gravity * dt; world.move(actor, dt); } return; }
    const a = player.canMove ? input.axis() : { x: 0, y: 0 }, side = cam.mode === 'side', moving = Math.hypot(a.x, side ? 0 : a.y) > 0.05; cam.forward(fwd); wish.set(fwd.x * a.y - fwd.z * a.x, 0, side ? 0 : fwd.z * a.y + fwd.x * a.x);
    if (p.prone && !p.fly && input.pressed('prone')) prone = !prone && actor.grounded && !actor.swimming; if (prone && (player.ladder || actor.swimming || input.down('run') || input.down('jump'))) prone = false;
    const at = actor.object.position, tall = FULL * (prone ? 0.32 : input.down('crouch') && !p.fly && !actor.swimming ? 0.66 : 1); if (tall < actor.height) actor.height = Math.max(tall, actor.height - 7 * dt); else if (tall > actor.height && world.free(at.x, at.y + 0.02, at.z, actor.radius * 0.95, Math.min(tall, actor.height + 0.12))) actor.height = Math.min(tall, actor.height + 7 * dt); // pod nízkým stropem nevstane
    const flat = actor.height < FULL * 0.5, wantRun = input.down('run') && moving && !tired && actor.height > FULL * 0.9, low = (input.down('crouch') || actor.height < FULL * 0.9) && !p.fly, v = actor.v; if (p.stamina) { player.stamina = Math.min(player.maxStamina, Math.max(0, player.stamina + (wantRun ? -18 : 14) * dt)); if (player.stamina <= 0) tired = true; if (player.stamina > player.maxStamina * 0.25) tired = false; }
    if (input.down('crouch') && input.down('run') && moving && !tired && actor.grounded && slide <= 0 && Math.hypot(v.x, v.z) > p.speed) { slide = 0.55; v.x *= 1.35; v.z *= 1.35; game.emit('slide', { actor }); } slide -= dt; dashWait -= dt; dashT -= dt;
    const pace = p.speed * factor('speed') * (wantRun ? p.run : 1) * (flat ? 0.24 : low ? 0.45 : 1) * (actor.swimming ? 0.65 : 1) * (player.slow ?? 1); actor.crouching = low;
    if (p.dash && dashWait <= 0 && input.pressed('dash') && (!p.stamina || player.stamina > 20)) { dashT = 0.16; dashWait = 0.7; player.stamina -= p.stamina ? 20 : 0; const d = moving ? wish : dir.set(Math.sin(fig.object.rotation.y), 0, Math.cos(fig.object.rotation.y)), l = Math.hypot(d.x, d.z); v.x = (d.x / l) * 15; v.z = (d.z / l) * 15; actor.safe = 0.25; game.emit('dash', { actor }); }
    if (dashT <= 0 && slide <= 0) { const grip = 1 - Math.exp(-(actor.grounded || p.fly ? 14 * (p.fly ? 1 : world.grip) : actor.swimming ? 5 : 3.2) * dt); v.x += (wish.x * pace - v.x) * grip; v.z += (wish.z * pace - v.z) * grip; }
    air = actor.grounded ? 0 : air + dt; if (actor.grounded) left = p.jumps; const G = world.gravity, up = Math.sqrt(2 * G * p.jump * factor('jump'));
    if (p.fly) v.y += (((input.down('jump') ? 1 : 0) - (input.down('crouch') ? 1 : 0)) * pace - v.y) * (1 - Math.exp(-8 * dt));
    else if (player.ladder) { v.y = (a.y || 0) * 2.6; if (input.pressed('jump')) { player.ladder = null; v.y = up * 0.7; } }
    else if (actor.swimming) { v.y += ((input.down('jump') ? 2.6 : low ? -2.2 : 0.35) - v.y) * (1 - Math.exp(-4 * dt)); if (input.pressed('jump') && actor.object.position.y + actor.height > world.water) v.y = up * 0.8; }
    else { // skok platí chvilku po opuštění hrany i zmáčknutý chvilku předem
      if (p.jump && (air < 0.1 ? left === p.jumps : left > 0 && left < p.jumps + 1) && input.pressed('jump')) { if (air >= 0.1 && left === p.jumps) left--; if (left > 0) { left--; v.y = up; actor.grounded = false; air = 1; game.emit('jump', { actor, again: left < p.jumps - 1 }); } }
      if (v.y > 0 && air > 0.05 && !input.down('jump')) v.y -= G * 1.1 * dt; v.y -= G * dt; } // pustit dřív = nižší skok
    const was = actor.grounded; fallV = v.y; world.move(actor, dt); if (!was && actor.grounded && fallV < -3) { game.emit('land', { actor, speed: -fallV, floor: actor.floor }); if (fallV < -17) combat.damage(actor, (-fallV - 17) * 7, { type: 'fall' }); }
    const s = Math.hypot(v.x, v.z); if (actor.grounded && s > 0.6) { stride += s * dt; if (stride > (wantRun ? 1.7 : 1.15)) { stride = 0; game.emit('step', { actor, floor: actor.floor, run: wantRun }); } }
    fig.speed = s; fig.state = player.ladder ? 'climb' : actor.swimming ? 'swim' : dashT > 0 ? 'dash' : slide > 0 ? 'slide' : !actor.grounded && !p.fly ? (v.y > 0 ? 'jump' : air > 0.12 ? 'fall' : fig.state) : flat ? 'prone' : low ? 'crouch' : s > p.speed * 1.15 ? 'run' : s > 0.3 ? 'walk' : 'idle';
    if ((note -= dt) <= 0) { note = 0.25; if (world.free(at.x, at.y + 0.4, at.z, actor.radius * 0.9, 0.9)) { stuck = 0; if (actor.grounded && !actor.standing?.moving) { good.unshift(at.clone()); if (good.length > 8) good.pop(); } } else if (moving && s < 0.1 && (stuck += 0.25) > 1.2) player.unstuck(); } // zasekl se uvnitř překážky
    if (actor.safe > 0) actor.safe -= dt; if (fig.aim !== null || cam.mode === 'first') { const q = player.aim(); fig.face(q.dir.x, q.dir.z, dt, 25); if (fig.aim !== null) fig.aim = -Math.asin(q.dir.y); } else if (moving) fig.face(v.x, v.z, dt);
  });
  game.updates.push(() => { const hide = (cam.mode === 'first' && !actor.dying) || player.hidden; fig.object.visible = !hide && !(actor.safe > 0 && dashT <= 0 && actor.safe % 0.2 < 0.07 && !game.calm); });
  game.on('fall', ({ actor: a }) => { if (a === actor) combat.damage(actor, 1e9, { type: 'fall' }); else combat.damage(a, 1e9, { type: 'fall' }); });
  game.on('death', ({ actor: a }) => { if (a !== actor) return; actor.dying = true; fig.state = 'dead'; lives--; game.emit('lives', { lives }); game.after(1.3, () => { if (lives <= 0) return game.lose('Konec hry'); revive(back); game.emit('respawn', { actor }); }); });
  function revive(at) { player.teleport(at.x, at.y, at.z); combat.revive(actor); actor.dying = false; actor.safe = 1.5; fig.state = 'idle'; player.stamina = player.maxStamina; player.ladder = null; tired = false; prone = false; actor.height = FULL; }
  game.on('restart', () => { lives = p.lives; back.copy(start); good.length = stuck = 0; boosts.clear(); revive(start); actor.safe = 0; fig.object.rotation.y = cam.mode === 'side' ? Math.PI / 2 : Math.PI; dashT = dashWait = slide = air = 0; player.canMove = true; player.riding = null; player.hidden = false; player.slow = 1; game.emit('lives', { lives }); });
  return player;
}
