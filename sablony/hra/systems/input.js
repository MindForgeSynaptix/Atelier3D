// Ovládání: klávesnice, myš, gamepad i dotyk mění stejné akce, hra nepozná rozdíl.
export const meta = {
  name: 'input', about: 'Akce místo kláves: klávesnice, myš, gamepad, dotyk, změna kláves, zapamatovaný stisk.', needs: [],
  params: {
    lock: { default: 'auto', about: 'zamknout myš po kliknutí; auto = jen u pohledu z očí a za zády', options: ['auto', true, false] }, sensitivity: { default: 1, min: 0.1, max: 4, about: 'citlivost pohledu' }, invert: { default: false, about: 'obrátit svislý pohled' },
    touch: { default: 'auto', about: 'dotykové ovládání: auto, on, off', options: ['auto', 'on', 'off'] }, keys: { default: {}, about: 'vlastní klávesy, třeba { jump: ["KeyK"] }' },
  },
  api: { 'down(akce)': 'je držená?', 'pressed(akce)': 'právě stisknutá (jednou, pamatuje si ji 0,12 s)', 'axis()': '{ x, y } pohyb −1 až 1, y = dopředu', 'preset(jméno)': 'both, left nebo right: rozložení kláves pro jednu ruku', 'bind(akce, kód klávesy)': 'změní klávesu a zapamatuje si ji', 'press(akce, true/false)': 'stisk z kódu nebo tlačítka' },
};
const KEYS = { forward: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], jump: ['Space'], run: ['ShiftLeft'], crouch: ['KeyC'], prone: ['KeyZ'], dash: ['KeyQ'], fire: ['Mouse0'], aim: ['Mouse2'], reload: ['KeyR'],
  use: ['KeyE'], throw: ['KeyG'], bag: ['KeyI', 'Tab'], next: ['KeyX'], mute: ['KeyM'], map: ['KeyN'], lookleft: [], lookright: [], journal: ['KeyJ'], skills: ['KeyK'], skill1: ['KeyF'], skill2: ['KeyV'], skill3: ['KeyB'], horn: ['KeyH'], pause: ['Escape', 'KeyP'], slot1: ['Digit1'], slot2: ['Digit2'], slot3: ['Digit3'], slot4: ['Digit4'], slot5: ['Digit5'] };
// jedna ruka: pohyb, otáčení i akce na jedné straně klávesnice, myš není potřeba
const HAND = { left: { forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', lookleft: 'KeyQ', lookright: 'KeyE', jump: 'Space', use: 'KeyF', fire: 'KeyR', aim: 'KeyT', reload: 'KeyG', run: 'ShiftLeft', crouch: 'KeyC', dash: 'KeyX', next: 'KeyV', throw: 'KeyB', bag: 'Tab', prone: 'KeyZ', skill1: 'Digit6', skill2: 'Digit7', skill3: 'Digit8' }, right: { forward: 'KeyI', back: 'KeyK', left: 'KeyJ', right: 'KeyL', lookleft: 'KeyU', lookright: 'KeyO', jump: 'Space', use: 'KeyH', fire: 'Enter', aim: 'KeyP', reload: 'KeyY', run: 'ShiftRight', crouch: 'KeyN', dash: 'KeyM', next: 'Comma', throw: 'Period', bag: 'Backspace', prone: 'KeyB', journal: 'Digit9', skills: 'Digit0', map: 'Digit8', mute: 'Digit7' } };
const PAD = { jump: 0, dash: 1, reload: 2, use: 3, aim: 6, fire: 7, throw: 4, next: 5, bag: 8, pause: 9, run: 10, crouch: 11 };
export function create(game, p) {
  const { renderer } = game, canvas = renderer.domElement, held = new Set(), forced = new Set(), stamp = new Map(), map = {}, look = { x: 0, y: 0 }, stick = { x: 0, y: 0 }, pad = { on: new Set(), x: 0, y: 0 }, store = `ovladani:${location.pathname}`; let clock = 0;
  const load = () => { try { return JSON.parse(localStorage.getItem(store)) ?? {}; } catch { return {}; } }, own = load();
  for (const k of new Set([...Object.keys(KEYS), ...Object.keys(p.keys)])) map[k] = [own[k] ?? p.keys[k] ?? KEYS[k]].flat().filter((c) => typeof c === 'string');
  const input = { map, look, sensitivity: p.sensitivity, invert: p.invert, locked: false, blocked: false, lock: p.lock === true, autoLock: p.lock === 'auto', toggle: false, smooth: 0 }, latched = new Set(), LATCH = ['run', 'crouch', 'aim'], soft = { x: 0, y: 0 };
  const hit = (code) => { for (const [a, list] of Object.entries(map)) if (list.includes(code)) { stamp.set(a, clock); if (input.toggle && LATCH.includes(a) && !game.paused) latched.has(a) ? latched.delete(a) : latched.add(a); game.emit('press', { action: a }); } };
  const active = (a) => forced.has(a) || pad.on.has(a) || (input.toggle && LATCH.includes(a) ? latched.has(a) : map[a]?.some((c) => held.has(c)));
  const quiet = () => input.blocked || game.paused || game.state !== 'play';
  input.down = (a, always = false) => (always || !quiet()) && !!active(a); // always = i při zastaveném ovládání (kamera diváka)
  input.pressed = (a, within = 0.12) => { if (quiet() || clock - (stamp.get(a) ?? -9) > within) return false; stamp.delete(a); return true; };
  input.axis = (always = false) => { if (!always && quiet()) return { x: 0, y: 0 }; let x = (active('right') ? 1 : 0) - (active('left') ? 1 : 0) + stick.x + pad.x, y = (active('forward') ? 1 : 0) - (active('back') ? 1 : 0) + stick.y + pad.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return { x, y }; };
  /** Vrátí pohyb pohledu od minula a vynuluje ho. */
  input.turn = (always = false) => { const out = { x: look.x * input.sensitivity, y: look.y * input.sensitivity * (input.invert ? -1 : 1) }; look.x = look.y = 0; if (input.smooth > 0) { soft.x += out.x; soft.y += out.y; const k = 1 - input.smooth * 0.85; out.x = soft.x * k; out.y = soft.y * k; soft.x -= out.x; soft.y -= out.y; } return !always && quiet() ? { x: 0, y: 0 } : out; };
  input.bind = (a, code) => { if (!map[a]) game.fail('UNKNOWN_ACTION', `Akci „${a}“ neznám.`, `Umí: ${Object.keys(map).join(', ')}`); for (const l of Object.values(map)) { const i = l.indexOf(code); if (i >= 0) l.splice(i, 1); } map[a] = [code]; try { localStorage.setItem(store, JSON.stringify({ ...load(), ...Object.fromEntries(Object.entries(map).filter(([k, l]) => l.join() !== (KEYS[k] ?? []).join())) })); } catch { /* úložiště je zakázané */ } };
  input.preset = (hand) => { if (hand !== 'both' && !HAND[hand]) game.fail('BAD_PARAM', `Rozložení „${hand}“ neznám.`, 'Umí: both, left, right'); input.resetKeys(); if (hand !== 'both') for (const [a, c] of Object.entries(HAND[hand])) if (map[a]) input.bind(a, c); };
  input.resetKeys = () => { for (const k in KEYS) map[k] = [...KEYS[k]]; try { localStorage.removeItem(store); } catch { /* nic */ } };
  input.press = (a, on = true) => { if (on) { if (!forced.has(a)) { forced.add(a); stamp.set(a, clock); game.emit('press', { action: a }); } } else forced.delete(a); };
  /** Jméno klávesy pro nápovědu: „E“, „mezerník“. */
  input.label = (a) => { const c = map[a]?.[0] ?? ''; return { Space: 'mezerník', Mouse0: 'levé tlačítko', Mouse2: 'pravé tlačítko', ShiftLeft: 'Shift', ShiftRight: 'pravý Shift', Escape: 'Esc', Comma: 'čárka', Period: 'tečka' }[c] ?? c.replace(/^(Key|Digit|Arrow)/, ''); };
  input.release = () => { held.clear(); forced.clear(); latched.clear(); stick.x = stick.y = 0; };
  addEventListener('keydown', (e) => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (!e.repeat) { held.add(e.code); hit(e.code); } });
  addEventListener('keyup', (e) => held.delete(e.code)); addEventListener('blur', input.release); // jinak klávesa zůstane viset
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; held.add(`Mouse${e.button}`); hit(`Mouse${e.button}`); if (input.lock && !input.locked && !game.paused && game.state === 'play') canvas.requestPointerLock?.()?.catch?.(() => {}); });
  addEventListener('pointerup', (e) => held.delete(`Mouse${e.button}`)); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (!quiet()) game.emit('wheel', { by: Math.sign(e.deltaY) }); }, { passive: false });
  document.addEventListener('pointerlockchange', () => { const was = input.locked; input.locked = document.pointerLockElement === canvas; if (was && !input.locked && !game.paused && game.state === 'play') game.emit('press', { action: 'pause' }); }); // Esc odemkne myš a rovnou otevře menu
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' && (input.locked || e.buttons & 2)) { look.x += e.movementX * 0.0024; look.y += e.movementY * 0.0024; } });
  game.on('pause', ({ on }) => { stamp.clear(); /* E, které zavřelo okno, ho nesmí hned otevřít */ if (on) { input.release(); document.exitPointerLock?.(); } }); game.on('state', ({ state }) => { if (state !== 'play') document.exitPointerLock?.(); });

  // ---------- dotyk: vlevo páčka, vpravo pohled a tlačítka ----------
  if (p.touch === 'on' || (p.touch === 'auto' && matchMedia('(pointer: coarse)').matches)) {
    canvas.style.touchAction = 'none'; const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:auto 0 0;height:190px;pointer-events:none;padding-bottom:env(safe-area-inset-bottom);touch-action:none'; document.body.append(box);
    const round = (css, text = '') => { const b = document.createElement('div'); b.textContent = text; b.style.cssText = `position:absolute;display:grid;place-items:center;border-radius:50%;background:#0f141c80;border:2px solid #ffffff60;color:#fff;font:600 15px system-ui;pointer-events:auto;touch-action:none;user-select:none;${css}`; box.append(b); return b; };
    const pad = round('left:24px;bottom:24px;width:130px;height:130px'), knob = round('left:62px;bottom:62px;width:54px;height:54px;pointer-events:none;background:#ffffff50');
    const drag = (e) => { const r = pad.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = -y / l; knob.style.transform = `translate(${stick.x * 45}px, ${-stick.y * 45}px)`; };
    pad.addEventListener('pointerdown', (e) => { pad.setPointerCapture(e.pointerId); drag(e); }); pad.addEventListener('pointermove', (e) => { if (pad.hasPointerCapture(e.pointerId)) drag(e); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, () => { stick.x = stick.y = 0; knob.style.transform = ''; });
    for (const [a, text, css] of [['jump', 'Skok', 'right:24px;bottom:24px;width:76px;height:76px'], ['fire', 'Akce', 'right:112px;bottom:40px;width:66px;height:66px'], ['use', 'Vzít', 'right:32px;bottom:112px;width:58px;height:58px']]) { const b = round(css, text); b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); input.press(a); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => input.press(a, false)); }
    let last = null; canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') last = [e.pointerId, e.clientX, e.clientY]; }); canvas.addEventListener('pointermove', (e) => { if (last?.[0] === e.pointerId) { look.x += (e.clientX - last[1]) * 0.005; look.y += (e.clientY - last[2]) * 0.005; last = [e.pointerId, e.clientX, e.clientY]; } });
  }
  game.always.push((dt) => { clock += dt; look.x += ((active('lookright') ? 1 : 0) - (active('lookleft') ? 1 : 0)) * 2.1 * dt; const g = [...(navigator.getGamepads?.() ?? [])].find((x) => x?.connected); if (!g) return; const dead = (v) => (Math.abs(v) < 0.15 ? 0 : v); pad.x = dead(g.axes[0] ?? 0); pad.y = -dead(g.axes[1] ?? 0); look.x += dead(g.axes[2] ?? 0) * 2.6 * dt; look.y += dead(g.axes[3] ?? 0) * 1.8 * dt;
    for (const [a, i] of Object.entries(PAD)) { const on = !!g.buttons[i]?.pressed; if (on && !pad.on.has(a)) { stamp.set(a, clock); game.emit('press', { action: a }); } on ? pad.on.add(a) : pad.on.delete(a); } });
  input.rumble = (ms = 150, power = 0.5) => { if (!game.calm) for (const g of navigator.getGamepads?.() ?? []) g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: power, weakMagnitude: power * 0.6 })?.catch?.(() => {}); };
  return input;
}
