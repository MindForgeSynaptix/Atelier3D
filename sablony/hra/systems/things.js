// Věci z knihovny ve hře: jednotlivě, rozhozené i celé krajiny. Stromy a balvany mají kolizi, tráva a květiny ne.
import { createEffect } from '../things/effect.js';
import { createThings } from '../things/index.js';
export const meta = {
  name: 'things', about: 'Knihovna 1200 věcí: příroda, nábytek, nářadí, jídlo, stavby, vozidla, lidé, oblečení, zvířata, hmyz; hotové krajiny, stáda, voda v pohybu.', needs: ['world'],
  params: { season: { default: 'summer', options: ['spring', 'summer', 'autumn', 'winter'], about: 'období' }, quality: { default: 1, min: 0.3, max: 2, about: 'jak daleko je vidět plný detail; slabší počítač 0.6' }, wind: { default: 1, min: 0, max: 4, about: 'síla větru' } },
  api: {
    'biome(krajina, { radius, density, clear, state })': 'porost po celé podlaze, vyhne se stavbám i začátku hráče; louka, listnaty-les, jehlicnaty-les, poust, savana, bazina, hory, plaz, prales, park, pole…', 'place(jméno, [x, z], { height, state, turn })': 'jedna věc, třeba place("dub", [4, -6]); jméno najde list_parts s českým slovem, třeba query="keř"',
    'scatter(jméno, { count, center, radius, gap, height, state })': 'hodně kusů náhodně', 'herd(jméno, { count, center, radius, speed, shy, pose })': 'zvířata nebo lidé, kteří se sami toulají; shy = na kolik metrů utečou před hráčem, pose "fly" = letí', 'walk(věc, rychlost, dt)': 'nohy jedné živé věci, kterou posouváš sám', 'effect(jev, [x, z], { size, y, turn, color })': 'vodopad, kaskada, pereje, proud-vody, virivka, vodni-kruhy, kapajici-voda, tryskajici-voda, termalni-pramen, gejzir, bubliny, podvodni-proud, prasny-vir, elektricky-vyboj, blesk, padajici-kameni', 'kinds': 'jména všech věcí', 'biomes': 'jména krajin',
  },
};
export function create(game, p) {
  const { THREE, scene, world } = game, lib = createThings({ THREE, scene, quality: p.quality }), waiting = [], V = (x, y, z) => new THREE.Vector3(x, y, z); lib.season = p.season;
  const bump = (kind, x, y, z, k, opts) => { const t = lib.trunk(kind, k, opts); if (!t) return null; const o = new THREE.Object3D(); o.name = lib.info(kind).n; return world.solid(o, { min: V(x - t[0], y - 0.3, z - t[0]), max: V(x + t[0], y + t[1], z + t[0]), kind: lib.info(kind).f === 'rock' ? 'stone' : 'wood' }); };
  const start = () => { const a = game.player?.actor.object.position; return a ? [[a.x, a.z, 3]] : []; }, built = () => world.solids.filter((s) => !s.moving && s.max.y > world.heightAt((s.min.x + s.max.x) / 2, (s.min.z + s.max.z) / 2) + 0.05).map((s) => [(s.min.x + s.max.x) / 2, (s.min.z + s.max.z) / 2, Math.max(s.max.x - s.min.x, s.max.z - s.min.z) * 0.55 + 0.4]);
  const inWall = (x, z, r) => !world.free(x, world.heightAt(x, z) + 0.1, z, r, 1);
  const moving = [];
  const things = {
    kinds: lib.kinds, biomes: lib.biomes, lib,
    place(kind, at, opts = {}) { const x = at[0], z = at.at(-1), y = at.length > 2 ? at[1] : Math.max(world.heightAt(x, z), -1e3), o = lib.make(kind, { ...opts, seed: opts.seed ?? 1 + Math.floor(game.rng() * 999) }); o.position.set(x, y, z); o.rotation.y = opts.turn !== undefined ? (opts.turn * Math.PI) / 180 : game.rng() * 6.28; scene.add(o); const s = opts.solid === false ? null : bump(kind, x, y, z, 1, opts); if (s) { s.object.removeFromParent(); s.object = o; } return o; },
    scatter(kind, { count = 20, center = [0, 0], radius = world.half * 0.9, gap = 1.5, clear = [], ...opts } = {}) {
      waiting.push(() => { const list = [], spots = [], free = [...clear, ...start()]; for (let n = 0; n < count * 25 && list.length < count; n++) { const a = game.rng() * 6.283, d = Math.sqrt(game.rng()) * radius, x = center[0] + Math.cos(a) * d, z = center[1] + Math.sin(a) * d, y = world.heightAt(x, z), k = 0.8 + game.rng() * 0.4; if (!(y > -1e3) || spots.some((q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < gap * gap) || free.some((c) => Math.hypot(x - c[0], z - c[1]) < c[2]) || inWall(x, z, 0.4)) continue; spots.push([x, z, y, k]); list.push(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), game.rng() * 6.283), V(k, k, k))); }
        if (list.length < count) console.warn(`SCATTER_FULL ${kind}: místo jen pro ${list.length} z ${count}. Zmenši gap, nebo zvětši radius.`); if (list.length) lib.spread(kind, list, opts); for (const [x, z, y, k] of spots) bump(kind, x, y, z, k, opts); }); if (game.started) flush(); },
    walk: lib.walk,
    herd(kind, { center = [0, 0], radius = 8, ...opts } = {}) { const h = lib.herd(kind, { center, radius, ...opts, rng: game.rng, heightAt: (x, z) => { const y = world.heightAt(x, z), w = world.water; return typeof w === 'number' && y < w && lib.info(kind).f !== 'fish' ? -1e4 : y; }, free: (x, y, z) => world.free(x, y + 0.15, z, 0.25, 0.6) }); scene.add(h.group); moving.push((t, dt) => h.update(dt, game.player?.actor.object.position)); return h; },
    effect(kind, at, { y, turn = 0, size, color, seed = 1 } = {}) { const x = at[0], z = at.at(-1), fx = createEffect(THREE, kind, { size, color, seed, make: lib.make }); fx.object.position.set(x, y ?? (at.length > 2 ? at[1] : Math.max(world.heightAt(x, z), -1e3)), z); fx.object.rotation.y = (turn * Math.PI) / 180; scene.add(fx.object); moving.push((t) => fx.update(t)); return fx.object; },
    biome(kind, { radius = world.half, center = [0, 0], density = 1, clear = [], ground = true, ...opts } = {}) {
      const land = lib.land(kind); if (ground && world.flat) world.ground(...land.ground);
      waiting.push(() => { const f = lib.biome(kind, { radius: Math.min(radius, world.half || radius), center, density, square: radius >= world.half, clear: [...clear, ...start(), ...built()], heightAt: world.heightAt, water: world.water, ...opts }); for (const s of f.solids) bump(s.d.id, s.x, s.y, s.z, s.scale, opts); }); if (game.started) flush(); },
  };
  const flush = () => { for (const f of waiting.splice(0)) f(); };
  game.on('restart', flush); // až stojí všechny stavby, aby jimi nic neprorostlo
  game.updates.push((t, dt) => { for (const f of moving) f(t, dt); const k = game.weather?.kind; lib.update(t, p.wind * (k === 'storm' ? 2.4 : k === 'rain' || k === 'snow' ? 1.4 : k === 'fog' ? 0.4 : 1)); });
  return things;
}
