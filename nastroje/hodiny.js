// Hodiny pro zkušební hraní. Vkládají se do stránky dřív než její kód.
// Do atelierClock.take() běží všechno normálně. Potom čas posouvá jen atelierClock.step(), takže minuta hry trvá asi vteřinu.
(() => {
  const W = window, real = { raf: W.requestAnimationFrame.bind(W), set: W.setTimeout.bind(W), now: performance.now.bind(performance), date: Date.now() - performance.now() };
  const frames = new Map(), timers = new Map(); let mine = false, t = 0, id = 1e6, seed = 1;
  const now = () => (mine ? t : real.now()), run = (f, ...a) => { try { f(...a); } catch (e) { reportError(e); } };
  performance.now = now; Date.now = () => Math.round(real.date + now());
  Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  W.requestAnimationFrame = (f) => { const n = ++id; frames.set(n, f); if (!mine) real.raf((ts) => { if (!mine && frames.delete(n)) run(f, ts); }); return n; };
  W.cancelAnimationFrame = (n) => { frames.delete(n); };
  const fire = (n) => { const x = timers.get(n); if (!x) return; if (x.every) x.at += Math.max(4, x.every); else timers.delete(n); run(x.f, ...x.args); if (x.every && !mine && timers.has(n)) arm(n, x); };
  const arm = (n, x) => real.set(() => { if (!mine) fire(n); }, Math.max(0, x.at - real.now()));
  const timer = (every) => (f, ms = 0, ...args) => { const n = ++id, wait = Math.max(0, Number(ms) || 0), x = { f: typeof f === 'function' ? f : () => {}, args, at: now() + wait, every: every ? Math.max(4, wait) : 0 }; timers.set(n, x); if (!mine) arm(n, x); return n; };
  W.setTimeout = timer(false); W.setInterval = timer(true); W.clearTimeout = W.clearInterval = (n) => { timers.delete(n); };
  W.atelierClock = {
    now, take() { t = real.now(); mine = true; }, seed(n) { seed = n; }, real: real.now,
    async step(dt) {
      t += dt * 1000;
      for (let guard = 0; guard < 200; guard++) { let next = null; for (const [n, x] of timers) if (x.at <= t && (!next || x.at < next[1].at)) next = [n, x]; if (!next) break; fire(next[0]); }
      const list = [...frames.values()]; frames.clear(); for (const f of list) run(f, t);
      await null; await null; // sliby hry se vyřídí mezi snímky
    },
  };
})();
