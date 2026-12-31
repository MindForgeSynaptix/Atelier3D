// Jádro hry: stav, události, čas a zapínání systémů. Model tenhle soubor NEMĚNÍ, jen volá:
//   const { player, enemies } = game.setup({ player: { speed: 5 }, enemies: {} });   // na pořadí nezáleží, potřebné systémy se zapnou samy
//   game.on('kill', ({ actor }) => { … });              // systémy se domlouvají událostmi
// Co vznikne PŘED prvním restart(), se při novém kole vrátí do původního stavu. Co vznikne později, při novém kole zmizí.
import * as world from './world.js'; import * as input from './input.js'; import * as camera from './camera.js'; import * as figure from './figure.js';
import * as player from './player.js'; import * as effects from './effects.js'; import * as sound from './sound.js'; import * as hud from './hud.js';
import * as combat from './combat.js'; import * as weapons from './weapons.js'; import * as enemies from './enemies.js'; import * as objects from './objects.js';
import * as items from './items.js'; import * as save from './save.js'; import * as weather from './weather.js'; import * as story from './story.js';
import * as progress from './progress.js'; import * as vehicle from './vehicle.js'; import * as things from './things.js';
import * as ropes from './ropes.js'; import * as language from './language.js'; import * as debug from './debug.js';
export const SYSTEMS = { world, input, camera, figure, player, effects, sound, hud, combat, weapons, enemies, objects, items, save, weather, story, progress, vehicle, things, ropes, language, debug };

const SLOT = { camera: 'cam' }; // game.camera je kamera three.js, systém pohledu je game.cam

export function fail(code, text, hint) { throw new Error(`${code}: ${text}\nHint: ${hint}`); }

/** Doplní výchozí hodnoty, ohlásí překlep a srovná čísla do rozsahu. */
export function readParams(schema, given = {}, who = '') {
  const out = {};
  for (const k of Object.keys(given)) if (!(k in schema)) fail('UNKNOWN_PARAM', `${who} nemá parametr „${k}“.`, `Umí: ${Object.keys(schema).join(', ')}`);
  for (const [k, d] of Object.entries(schema)) {
    let v = given[k] ?? d.default;
    if (typeof d.default === 'number') {
      if (typeof v !== 'number' || !Number.isFinite(v)) fail('BAD_PARAM', `${who}: „${k}“ musí být číslo, přišlo ${JSON.stringify(v)}.`, `Rozsah ${d.min}–${d.max}, výchozí ${d.default}.`);
      const c = Math.min(d.max ?? Infinity, Math.max(d.min ?? -Infinity, v)); if (c !== v) console.warn(`PARAM_CLAMPED ${who}.${k}: ${v} → ${c} (rozsah ${d.min}–${d.max})`); v = c;
    }
    if (Array.isArray(d.options) && !d.options.includes(v)) fail('BAD_PARAM', `${who}: „${k}“ nemůže být „${v}“.`, `Vyber: ${d.options.join(', ')}`);
    out[k] = v;
  }
  return out;
}

export function createGame(base) {
  const bus = new Map(), tweens = [], timers = [], holds = new Set(), loading = []; let frozen = 0, seed = 1, wanted = {};
  const game = {
    ...base, state: 'play', score: 0, time: 0, speed: 1, started: false, paused: false, sight: 1, always: [], actors: new Set(),
    calm: matchMedia('(prefers-reduced-motion: reduce)').matches, fail, readParams,

    /** Náhoda se semínkem: každé kolo je stejné, takže se dá opravovat po krocích. */
    rng() { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
    pick: (list) => list[Math.floor(game.rng() * list.length)], between: (a, b) => a + game.rng() * (b - a),

    on(name, fn) { if (typeof fn !== 'function') fail('BAD_PARAM', `game.on('${name}') potřebuje funkci.`, `game.on('${name}', (e) => { … })`); if (!bus.has(name)) bus.set(name, []); bus.get(name).push(fn); return () => { const l = bus.get(name), i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); }; },
    emit(name, data = {}) { for (const fn of [...(bus.get(name) ?? [])]) fn(data); },

    /** Zapne systémy najednou, na pořadí nezáleží. Vrátí je všechny i s těmi, které se zapnuly samy. */
    setup(plan) {
      for (const n of Object.keys(plan)) if (!SYSTEMS[n]) fail('UNKNOWN_SYSTEM', `Herní systém „${n}“ neznám.`, `Umí: ${Object.keys(SYSTEMS).join(', ')}`);
      const was = wanted; wanted = { ...wanted, ...plan }; for (const n of Object.keys(plan)) if (game[SLOT[n] ?? n] && Object.keys(plan[n] ?? {}).length) game.use(n, plan[n]); // běžel už dřív: srozumitelná chyba
      for (const n of Object.keys(plan)) game.use(n); if (/[?&]ladeni\b/.test(location.search) && !game.debug) game.use('debug'); wanted = was;
      return Object.fromEntries(Object.keys(SYSTEMS).map((n) => [n, game[SLOT[n] ?? n]]));
    },

    use(name, params) {
      const system = SYSTEMS[name], slot = SLOT[name] ?? name; if (!system) fail('UNKNOWN_SYSTEM', `Herní systém „${name}“ neznám.`, `Umí: ${Object.keys(SYSTEMS).join(', ')}`);
      if (game[slot]) { if (params) fail('ALREADY_USED', `Systém „${name}“ už běží, zapnul ho dřívější řádek nebo jiný systém.`, `Napiš všechny systémy do jednoho game.setup({ ${name}: { … }, … }), tam na pořadí nezáleží.`); return game[slot]; }
      if (loading.includes(name)) fail('SYSTEM_LOOP', `Systémy se potřebují dokola: ${[...loading, name].join(' → ')}.`, 'Chyba je v systems/, ne ve tvé hře.');
      loading.push(name); const p = readParams(system.meta.params, params ?? wanted[name] ?? {}, name);
      for (const n of system.meta.needs) game.use(n);
      game[slot] = system.create(game, p) ?? {}; loading.pop(); return game[slot];
    },

    /** Za čas (s) v herním čase; při pauze stojí a nové kolo ho zruší. */
    after(seconds, fn) { const t = { left: seconds, fn }; timers.push(t); return () => { t.fn = null; }; },
    /** Plynulá změna: f dostane 0 → 1. */
    tween(seconds, f, done) { const w = { t: 0, time: Math.max(seconds, 1e-3), f, done }; tweens.push(w); return w; },
    freeze(seconds) { if (!game.calm) frozen = Math.max(frozen, seconds); },
    /** Zastaví hru, dokud někdo drží důvod: menu, brašna, rozhovor. */
    hold(why, on = true) { const was = game.paused; on ? holds.add(why) : holds.delete(why); game.paused = holds.size > 0; if (was !== game.paused) game.emit('pause', { on: game.paused, why }); },
    addScore(n = 1) { game.score += n; game.emit('score', { score: game.score, by: n }); },
    win(text = 'Vyhráno!', note = '') { finish('won', text, note); }, lose(text = 'Konec hry', note = '') { finish('lost', text, note); }, // note = věta pod nadpisem
    restart() {
      seed = 1; tweens.length = timers.length = 0; frozen = 0; holds.clear(); game.paused = false; Object.assign(game, { state: 'play', score: 0, time: 0, speed: 1 });
      game.emit('restart'); game.started = true; game.emit('score', { score: 0, by: 0 }); game.emit('state', { state: 'play', text: '' });
    },
    /** Volá smyčka hry jednou za snímek, vrátí herní čas pro pevné kroky. */
    tick(real) {
      for (const f of game.always) f(real); if (game.paused) return 0;
      for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; if (!w) continue; w.t += real; w.f(Math.min(1, w.t / w.time)); if (w.t >= w.time) { const at = tweens.indexOf(w); if (at >= 0) tweens.splice(at, 1); w.done?.(); } }
      if (frozen > 0) { frozen -= real; return 0; } if (game.state !== 'play') return 0;
      const dt = real * game.speed; game.time += dt;
      for (let i = timers.length - 1; i >= 0; i--) { const t = timers[i]; if (!t) continue; t.left -= dt; if (t.left <= 0 || !t.fn) { timers.splice(timers.indexOf(t), 1); t.fn?.(); } }
      return dt;
    },
  };
  function finish(state, text, note) { if (game.state !== 'play') return; game.state = state; game.emit('state', { state, text, note }); game.emit(state === 'won' ? 'win' : 'lose', { text }); }
  return game;
}
