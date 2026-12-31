// Kamera: za zády, z očí, shora, z boku, dokola. Otřes, zpětný ráz, přiblížení, houpání a filmové záběry.
export const meta = {
  name: 'camera', about: 'Pohledy third (za zády), first (z očí), top, side, orbit, fixed, spectator (volný let); otřes, přiblížení, filmový záběr, neprojde zdí.', needs: ['input', 'world'],
  params: {
    mode: { default: 'third', about: 'pohled', options: ['third', 'first', 'top', 'side', 'orbit', 'fixed', 'spectator'] }, distance: { default: 6, min: 1, max: 60, about: 'vzdálenost od postavy' }, height: { default: 1.5, min: 0, max: 10, about: 'výška bodu, na který míří' },
    fov: { default: 60, min: 20, max: 110, about: 'zorný úhel' }, smooth: { default: 12, min: 1, max: 60, about: 'jak rychle dohání postavu' }, shoulder: { default: 0, min: -2, max: 2, about: 'posun do strany; se zbraní se sám nastaví na 0.65' }, pitch: { default: 0.28, min: -1.2, max: 1.4, about: 'počáteční sklon' }, bob: { default: true, about: 'houpání při chůzi z očí' },
  },
  api: { 'setMode(jméno)': 'přepne pohled; spectator = kamera létá sama (pohyb, skok nahoru, dřep dolů), hráč stojí', assist: 'pomoc s mířením 0–1', 'shake(0–1)': 'otřes', 'zoom(násobek, čas)': 'přiblížení, 1 = zpět', 'film([{ from, look, time }], hotovo)': 'filmový záběr, hra čeká', yaw: 'směr pohledu v radiánech, 0 = k −z', 'forward()': 'vodorovný směr pohledu' },
};
export function create(game, p) {
  const { THREE, camera, view, input, world } = game, look = new THREE.Vector3(), goal = new THREE.Vector3(), side = new THREE.Vector3(), dir = new THREE.Vector3(), tmp = new THREE.Vector3(), clampPitch = (v) => Math.min(1.45, Math.max(-1.45, v));
  let mode = p.mode, trauma = 0, kick = 0, zoom = 1, zoomTo = 1, zoomRate = 8, reach = p.distance, film = null, fresh = true, bob = 0, p0 = 0;
  const cam = { yaw: 0, pitch: p.pitch, target: null, distance: p.distance, shoulder: p.shoulder, fov: p.fov, assist: 0, get mode() { return mode; } };
  cam.setMode = (m) => { if (!meta.params.mode.options.includes(m)) game.fail('BAD_PARAM', `Pohled „${m}“ neznám.`, `Vyber: ${meta.params.mode.options.join(', ')}`); if ((m === 'spectator') !== (mode === 'spectator')) { input.blocked = m === 'spectator'; if (m === 'spectator') { camera.getWorldDirection(dir); cam.yaw = Math.atan2(-dir.x, -dir.z); p0 = -Math.asin(dir.y); } } const kept = p0; mode = m; view.off = m !== 'fixed'; fresh = true; cam.pitch = m === 'spectator' ? kept : m === 'first' ? 0 : p.pitch; if (input.autoLock) input.lock = m === 'first' || m === 'third' || m === 'spectator'; }; cam.setMode(mode);
  cam.shake = (n = 0.4) => { if (!game.calm) trauma = Math.min(1, trauma + n); }; cam.kick = (n = 0.02) => { kick += n; };
  cam.zoom = (f = 1, time = 0.12) => { zoomTo = f; zoomRate = 3 / Math.max(time, 0.01); };
  cam.forward = (out = new THREE.Vector3()) => (mode === 'third' || mode === 'first' || mode === 'orbit' ? out.set(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)) : out.set(0, 0, -1));
  /** Má pohyb a míření jít podle natočení kamery, nebo podle myši na zemi? */
  Object.defineProperty(cam, 'free', { get: () => mode === 'third' || mode === 'first' || mode === 'orbit' });
  cam.film = (shots, done) => { film = { shots: shots.map((s) => ({ from: new THREE.Vector3(...s.from), look: new THREE.Vector3(...s.look), time: s.time ?? 2, text: s.text })), i: 0, t: 0, done }; input.blocked = true; game.emit('film', { on: true, text: film.shots[0].text }); };
  let lastT = 0; const aimAt = new THREE.Vector3();
  /** Pomoc s mířením: u cíle blízko středu zpomalí pohled a jemně ho dotáhne. */
  function assist(turn, dt) { if (!cam.assist || !cam.free || !game.enemies || !game.weapons?.current) return; let best = null, near = 0.12; camera.getWorldDirection(dir); for (const e of game.enemies.list) { if (!e.alive || e.team === 'player') continue; aimAt.copy(e.object.position).y += e.height * 0.6; const d = aimAt.sub(camera.position).length(); if (d > 45) continue; const w = Math.acos(Math.min(1, aimAt.divideScalar(d).dot(dir))); if (w < near && world.sees(cam.target, e)) { near = w; best = aimAt.clone(); } } if (!best) return;
    turn.x *= 1 - 0.45 * cam.assist; turn.y *= 1 - 0.45 * cam.assist; const dy = Math.atan2(-best.x, -best.z) - Math.atan2(-dir.x, -dir.z), pull = Math.min(1, dt * 3.5 * cam.assist); turn.x -= Math.atan2(Math.sin(dy), Math.cos(dy)) * pull * zoom; turn.y -= (Math.asin(best.y) - Math.asin(dir.y)) * pull * zoom; }
  const wobble = (t, k) => Math.sin(t * 61 + k * 9) * 0.6 + Math.sin(t * 97 + k * 23) * 0.4;
  game.updates.push((t, dt) => {
    trauma = Math.max(0, trauma - 1.4 * dt); zoom += (zoomTo - zoom) * (1 - Math.exp(-zoomRate * dt)); const f = cam.fov / zoom; if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); }
    if (film) { const a = film.shots[film.i], b = film.shots[film.i + 1]; film.t += dt; const k = Math.min(1, film.t / a.time), e = k * k * (3 - 2 * k); camera.position.copy(a.from); look.copy(a.look); if (b) { camera.position.lerp(b.from, e); look.lerp(b.look, e); } camera.lookAt(look);
      if (k >= 1) { film.i++; film.t = 0; const s = film.shots[film.i]; if (!s || (film.i === film.shots.length - 1 && film.shots.length > 1)) { const done = film.done; film = null; input.blocked = false; fresh = true; game.emit('film', { on: false }); done?.(); } else game.emit('film', { on: true, text: s.text }); } return; }
    if (mode === 'spectator') { const turn = input.turn(true), q = input.axis(true), real = Math.min(0.1, t - lastT); lastT = t; cam.yaw -= turn.x; cam.pitch = clampPitch(cam.pitch + turn.y); const cp = Math.cos(cam.pitch), s = (input.down('run', true) ? 24 : 8) * real; dir.set(-Math.sin(cam.yaw) * cp, -Math.sin(cam.pitch), -Math.cos(cam.yaw) * cp); side.set(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)); camera.position.addScaledVector(dir, q.y * s).addScaledVector(side, q.x * s); camera.position.y += ((input.down('jump', true) ? 1 : 0) - (input.down('crouch', true) ? 1 : 0)) * s; camera.lookAt(look.copy(camera.position).add(dir)); return; } lastT = t;
    const a = cam.target; if (mode === 'fixed' || !a) return; const q = a.object.position, turn = input.turn(); assist(turn, dt);
    if (cam.free) { cam.yaw -= turn.x / zoom; cam.pitch = clampPitch(cam.pitch + turn.y / zoom); if (kick > 1e-4) { const k = kick * (1 - Math.exp(-22 * dt)); cam.pitch = clampPitch(cam.pitch - k); kick -= k; } }
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch); dir.set(-Math.sin(cam.yaw) * cp, -sp, -Math.cos(cam.yaw) * cp); // kam se kouká
    if (mode === 'first') { const speed = Math.hypot(a.v.x, a.v.z); if (p.bob && a.grounded && !game.calm) bob += speed * dt * 1.9; camera.position.set(q.x, q.y + a.height * 0.93 + Math.sin(bob * 2) * 0.022 * Math.min(1, speed / 4), q.z); look.copy(camera.position).add(dir); }
    else if (cam.free) { goal.copy(q); goal.y += p.height; if (fresh) look.copy(goal); else look.lerp(goal, 1 - Math.exp(-p.smooth * dt)); side.set(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw));
      tmp.copy(look).addScaledVector(side, cam.shoulder); const back = goal.copy(dir).negate(), hit = world.ray(tmp, back, cam.distance + 0.3, { actors: false }), want = Math.max(0.6, hit ? hit.distance - 0.3 : cam.distance); // zeď kameru přitáhne hned, zpátky jde pomalu
      reach = fresh || want < reach ? want : reach + (want - reach) * (1 - Math.exp(-5 * dt)); camera.position.copy(tmp).addScaledVector(back, reach); camera.lookAt(tmp.addScaledVector(dir, 20)); }
    else { goal.copy(q); goal.y += 0.6; if (fresh) look.copy(goal); else look.lerp(goal, 1 - Math.exp(-p.smooth * 0.5 * dt)); const d = cam.distance; camera.position.copy(look).add(mode === 'top' ? tmp.set(0, d, d * 0.55) : tmp.set(0, d * 0.22, d)); camera.lookAt(look); }
    if (mode === 'first') camera.lookAt(look); fresh = false;
    if (trauma > 0) { const s = trauma ** 2; camera.position.addScaledVector(side.set(1, 0, 0).applyQuaternion(camera.quaternion), 0.35 * s * wobble(t, 1)); camera.position.y += 0.3 * s * wobble(t, 2); camera.rotateZ(0.05 * s * wobble(t, 3)); }
  });
  game.on('restart', () => { if (mode === 'spectator') cam.setMode(p.mode); trauma = kick = 0; zoomTo = zoom = 1; fresh = true; cam.yaw = 0; cam.pitch = mode === 'first' ? 0 : p.pitch; if (film) { film = null; input.blocked = false; game.emit('film', { on: false }); } });
  return cam;
}
