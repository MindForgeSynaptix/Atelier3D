// Zkušební hráč. Spouští ho kontrola hry, potřebuje hodiny.js. Vrací { issues, notes, won }.
// 1) nic nedělá  2) zkusí klávesy a myš  3) hru projde: předměty, místa na E, cíle; bez postavy mačká náhodně  4) po R porovná začátek.
// Poplach dělá jen z toho, co je jisté. Neví-li, napíše to do poznámky.
window.atelierPlay = async function (hook, budget = 14000) {
  const clock = window.atelierClock, { THREE, scene, camera, renderer, game = null } = hook, issues = [], notes = [], began = clock.real(), out = { issues, notes, won: false, played: false };
  const add = (code, text, hint) => issues.push({ level: 'warning', code, text, hint }), left = () => budget - (clock.real() - began), r1 = (v) => Math.round(v * 10) / 10, canvas = renderer.domElement;
  const cast = renderer.render; renderer.render = (s, c) => { s.updateMatrixWorld(); if (!c.parent) c.updateMatrixWorld(); }; // kreslit netřeba, polohy ano
  clock.take();
  const wait = async (s, each) => { for (let i = 0, n = Math.max(1, Math.round(s * 60)); i < n; i++) { if (left() < 0) return false; if (each && (await each(i / 60)) === false) return true; await clock.step(1 / 60); } return true; };

  // ---------- vstupy, stejné události jako od člověka ----------
  const KEY = { Space: ' ', ShiftLeft: 'Shift', Escape: 'Escape', Enter: 'Enter' }, held = new Set();
  const send = (type, code) => { const key = KEY[code] ?? (code.startsWith('Arrow') ? code : code.replace(/^(Key|Digit)/, '').toLowerCase()); (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true })); };
  const down = (c) => { if (!held.has(c)) { held.add(c); send('keydown', c); } }, up = (c) => { if (held.delete(c)) send('keyup', c); }, free = () => { for (const c of [...held]) up(c); };
  const tap = async (c, s = 0.1) => { down(c); await wait(s); up(c); };
  const mouse = (type, x, y, buttons = 0) => { for (const kind of ['pointer', 'mouse']) canvas.dispatchEvent(new (kind === 'pointer' ? PointerEvent : MouseEvent)(kind + type, { clientX: x * innerWidth, clientY: y * innerHeight, button: 0, buttons, bubbles: true, cancelable: true, pointerType: 'mouse' })); };
  const click = async (x, y) => { mouse('move', x, y); mouse('down', x, y, 1); await wait(0.1); mouse('up', x, y); canvas.dispatchEvent(new MouseEvent('click', { clientX: x * innerWidth, clientY: y * innerHeight, bubbles: true })); };

  const drag = async (x, y, dx, dy) => { mouse('move', x, y); mouse('down', x, y, 1); for (let i = 1; i <= 4; i++) { await wait(0.05); mouse('move', x + (dx * i) / 4, y + (dy * i) / 4, 1); } await wait(0.05); mouse('up', x + dx, y + dy); };

  // ---------- co je vidět ----------
  const text = () => document.body.innerText.replace(/[ \t]+/g, ' ').trim(), WON = /vyhr[áa]l|v[íi]t[ěe]z|v[ýy]hra|gratul|you win|victory/gi, LOST = /prohr[áa]l|prohra|konec hry|game over/gi, times = (t, re) => (t.match(re) ?? []).length;
  const act = game?.player?.actor, world = game?.world; let clockT = 0;
  const step = async (s, each) => { const from = clock.now(); const ok = await wait(s, async (t) => { if (act) act.safe = 9; return each?.(t); }); clockT += (clock.now() - from) / 1000; return ok; };
  let calm = ''; // text na začátku, v nápovědě bývá „kdo vyhraje“
  const state = () => { if (game && game.state !== 'play') return game.state; const t = text(); return times(t, WON) > times(calm, WON) ? 'won' : times(t, LOST) > times(calm, LOST) ? 'lost' : 'play'; };
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), ours = (o) => { for (let x = o; x; x = x.parent) if (x === scene) return true; return false; };
  const pose = () => { const m = new Map(); let n = 0; scene.updateMatrixWorld(true); camera.updateMatrixWorld(); const put = (o, on) => { o.matrixWorld.decompose(p, q, s3); m.set(o, [p.x, p.y, p.z, q.x, q.y, q.z, q.w, on ? 1 : 0]); };
    const walk = (o, on) => { on &&= o.visible; if ((o.isMesh || o.isGroup) && !o.isInstancedMesh && n++ < 4000) put(o, on); for (const c of o.children) walk(c, on); }; walk(scene, true); put(camera, true); return m; };
  const far = (a, b) => Math.max(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), Math.min(1, 2 * (1 - Math.abs(a[3] * b[3] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6]))) ** 0.5 * 0.5);
  const root = (o) => { while (o.parent && o.parent !== scene) o = o.parent; return o; }, name = (o) => { for (let x = o; x && x !== scene; x = x.parent) if (x.name) return x.name; return o.type; };

  // ---------- nabídky a nové kolo ----------
  const buttons = () => [...document.querySelectorAll('button, [role=button]')].filter((b) => !b.disabled && b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden');
  const start = async () => { for (let i = 0; i < 3; i++) { const b = buttons().find((x) => /^\W*(hr[áa]t|hraj|start|za[čc][íi]t|spustit|play|nov[áa] hra)/i.test(x.textContent.trim())); if (!b) return; b.click(); await wait(0.1); } };
  const again = async () => { free(); if (game?.weapons && game.state === 'play') { game.lose('Zkouška'); await wait(1.2); } mouse('move', 0.5, 0.5); clock.seed(7); await tap('KeyR', 0.05); await start(); await wait(0.25); };
  const still0 = (t) => { const g = t.match(/[^\n|]*?(\d+)\s*\/\s*(\d+)/); return g && text().includes(g[0]) && g[1] !== g[2] ? ` „${g[0].trim().slice(-40)}“ se nepohnulo, ověř, že se to dá splnit.` : ''; };
  const lines = (t) => t.split('\n').map((x) => x.trim()).filter((x) => x && !/rekord|nejlep|best|fps/i.test(x));

  try {
    // ---------- 1) bez ovládání ----------
    mouse('move', 0.5, 0.5); clock.seed(7); await wait(0.2); await start(); await wait(0.25); calm = text(); const first = pose();
    let when = 0; await wait(15, (t) => { when = t; return Math.round(t * 60) % 15 || state() === 'play'; });
    const idle = state(); if (idle === 'won') add('IDLE_WINS', `Hra se vyhraje sama za ${r1(when)} s, bez jediné klávesy.`, 'Podmínka výhry platí hned, nebo ji splní někdo jiný než hráč.');
    if (idle === 'lost' && when < 3) add('IDLE_LOSES', `Hráč prohraje už za ${r1(when)} s, než stihne cokoli udělat.`, 'Dej hráči na začátku klid, nebo nepřítele dál.');
    await again(); calm = text(); const a = pose(), begin = lines(text()); await wait(2.5); const b = pose(), breeds = [...b.keys()].some((o) => !a.has(o)); // hra sama přidává věci, nové věci pak nic neznamenají
    const still = new Set([...a.keys()].filter((o) => b.has(o) && far(a.get(o), b.get(o)) < 0.005 && first.has(o)));
    if (state() !== 'play') { add('RESTART_BROKEN', `Po klávese R zůstává konec hry („${text().split('\n').find((l) => (l.match(WON) ?? l.match(LOST))) ?? state()}“).`, game ? 'Vlastní stav vracej v game.on(\'restart\', () => { … }).' : 'Funkce restart musí vrátit i příznak konce hry.'); return out; }

    // ---------- 2) klávesy a myš ----------
    const works = [], deltas = {}, change = (x, y, quiet) => [...y].filter(([o, v]) => x.has(o) && quiet.has(o) && (far(x.get(o), v) > 0.04 || x.get(o)[7] !== v[7])).map(([o]) => o);
    const probe = async (label, act, stop = () => {}) => {
      const p0 = pose(), t0 = lines(text()).join('|').replace(/\d/g, ''); await wait(0.25); const p1 = pose(), quiet = new Set([...p1.keys()].filter((o) => p0.has(o) && far(p0.get(o), p1.get(o)) < 0.01)); if (game?.player) quiet.add(game.player.actor.object);
      await act(); await wait(0.45); const p2 = pose(), born = !breeds && [...p1.keys()].every((o) => p0.has(o)) ? [...p2.keys()].filter((o) => !p1.has(o)) : [], hit = change(p1, p2, quiet), said = lines(text()).join('|').replace(/\d/g, '') !== t0; stop(); await wait(0.35); if (hit.length || born.length || said) works.push(label); deltas[label] = { hit, p1, p2 }; if (state() !== 'play') await again();
    };
    for (const [label, code] of [['W', 'KeyW'], ['S', 'KeyS'], ['A', 'KeyA'], ['D', 'KeyD'], ['nahoru', 'ArrowUp'], ['dolů', 'ArrowDown'], ['doleva', 'ArrowLeft'], ['doprava', 'ArrowRight'], ['mezerník', 'Space'], ['E', 'KeyE']]) await probe(label, () => down(code), () => up(code));
    await probe('myš', async () => { for (const x of [0.4, 0.3, 0.2]) { mouse('move', x, 0.6); await wait(0.1); } }); await probe('klik', () => click(0.5, 0.55)); await probe('tažení', () => drag(0.5, 0.55, 0.03, 0.2));
    if (!works.length) { // tahá se možná za konkrétní věc: zkusí šest nejmenších na obrazovce
      const small = [...pose().keys()].filter((o) => o.isMesh && o.visible).map((o) => { o.geometry.computeBoundingSphere(); const v = o.getWorldPosition(new THREE.Vector3()), size = o.geometry.boundingSphere.radius; v.project(camera); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, z: v.z, size }; }).filter((v) => v.z < 1 && v.x > 0.05 && v.x < 0.95 && v.y > 0.05 && v.y < 0.8).sort((x, y) => x.size - y.size).slice(0, 6);
      for (const v of small) if (!works.length) { await probe('klik', () => click(v.x, v.y)); await probe('tažení', () => drag(v.x, v.y, 0.03, 0.18)); }
    } mouse('move', 0.5, 0.5);
    const arrows = ['nahoru', 'dolů', 'doleva', 'doprava'], wasd = ['W', 'S', 'A', 'D'], any = (l) => l.some((k) => works.includes(k));
    if (!works.length) add('INPUT_DEAD', 'Hra nereaguje na nic: W, S, A, D, šipky, mezerník, E, myš, klik ani tažení.', 'Posluchač patří na window (addEventListener), stav kláves čti v každém snímku.');
    else { if (/šipk/i.test(calm) && !any(arrows)) add('KEY_DEAD', 'Nápověda slibuje šipky, ale hra na ně nereaguje.', 'Kódy jsou ArrowUp, ArrowDown, ArrowLeft, ArrowRight.'); if (/wasd/i.test(calm) && !any(wasd)) add('KEY_DEAD', 'Nápověda slibuje WASD, ale hra na ně nereaguje.', 'Čti e.code: KeyW, KeyA, KeyS, KeyD.');
      notes.push(`Reaguje na: ${[...(any(wasd) ? [wasd.filter((k) => works.includes(k)).join(' ')] : []), ...(any(arrows) ? ['šipky'] : []), ...works.filter((k) => !wasd.includes(k) && !arrows.includes(k))].join(', ')}.${/mezern/i.test(calm) && !works.includes('mezerník') ? ' Mezerník z nápovědy na začátku nic neudělal.' : ''}`); }
    const own = game?.player ? null : await oneWay();
    // strana na obrazovce: vpravo je vpravo, dopředu je od kamery
    const side = new THREE.Vector3(), ahead = new THREE.Vector3(); camera.matrixWorld.extractBasis(side, s3, ahead); ahead.negate().setY(0).normalize();
    for (const [plus, minus, axis, what] of [['D', 'A', side, 'vpravo'], ['doprava', 'doleva', side, 'vpravo'], ['W', 'S', ahead, 'dopředu'], ['nahoru', 'dolů', ahead, 'dopředu']]) {
      const x = deltas[plus], y = deltas[minus]; if (!x || !y || ahead.lengthSq() < 0.5) continue;
      const go = (d, o) => { const u = d.p1.get(o), v = d.p2.get(o); return (v[0] - u[0]) * axis.x + (v[1] - u[1]) * axis.y + (v[2] - u[2]) * axis.z; }, set = new Set(x.hit.filter((o) => o !== camera).map(root)), one = game?.player ? game.player.actor.object : set.size === 1 ? [...set][0] : null; // víc věcí = jede svět, ne hráč
      if (!one || !x.p1.has(one) || !x.p2.has(one) || !y.p2.has(one)) continue; const u = go(x, one), v = go(y, one);
      if (u < -0.12 && v > 0.12 && !issues.some((i) => i.code === 'CONTROLS_MIRRORED' && i.text.includes(what))) add('CONTROLS_MIRRORED', `Ovládání je obráceně: „${plus}“ posune „${name(one)}“ opačně, než má být ${what}.`, what === 'vpravo' ? 'Otoč znaménko u pohybu do strany.' : 'Dopředu je směr od kamery, v šabloně −z.');
    }

    // ---------- 3) hraní ----------
    if (own) await seek(own);
    await again(); clock.seed(11); const t0 = text(), walkable = act && world && !['side'].includes(game.cam?.mode) && Math.abs(world.heightAt(act.object.position.x, act.object.position.z) - act.object.position.y) < 0.6 && !game.player.riding;
    out.played = true;
    if (!walkable || !(await explore())) {
      const codes = ['KeyW', 'KeyA', 'KeyD', 'KeyS', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'Space'], rnd = Math.random;
      for (let n = 0; n < 50 && state() === 'play' && left() > 3000; n++) { free(); down(codes[Math.floor(rnd() * codes.length)]); if (rnd() < 0.5) mouse('move', 0.15 + rnd() * 0.7, 0.3 + rnd() * 0.5); if (rnd() < 0.4) await (rnd() < 0.5 ? click(0.2 + rnd() * 0.6, 0.35 + rnd() * 0.4) : drag(0.3 + rnd() * 0.4, 0.4 + rnd() * 0.2, rnd() * 0.3 - 0.15, rnd() * 0.3 - 0.05)); await step(0.6); } free();
      const end = state(), changed = lines(text()).join('|') !== lines(t0).join('|'); out.won = end === 'won';
      notes.push(end === 'won' ? `Zkušební hráč mačkal náhodně a za ${Math.round(clockT)} s vyhrál. Není hra moc lehká?` : end === 'lost' ? `Zkušební hráč mačkal náhodně a za ${Math.round(clockT)} s prohrál.` : `Zkušební hráč mačkal ${Math.round(clockT)} s náhodně, konec nenastal${changed || game?.score ? '' : ' a na obrazovce se nezměnil žádný údaj'}.${out.gained ? '' : still0(t0)}`);
    }

    // ---------- 4) nové kolo ----------
    if (left() > 500) {
      await again(); const c = pose(), now = lines(text()), wrong = [];
      if (state() !== 'play') wrong.push('hra zůstala skončená');
      const num = (l) => l.replace(/\d+/g, '#'), odd = now.filter((l) => !begin.includes(l) && /\d/.test(l) && /\p{L}{2}/u.test(l) && begin.some((k) => num(k) === num(l) && k.match(/\d+/g).some((v, i) => Math.abs(v - l.match(/\d+/g)[i]) > 1))); if (odd.length) wrong.push(`ukazatel „${odd[0].slice(0, 60)}“ místo „${begin.find((k) => num(k) === num(odd[0])).slice(0, 60)}“`);
      const where = new Set(), herd = new Map(), spot = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]), turned = (u, v) => Math.abs(u[3] * v[3] + u[4] * v[4] + u[5] * v[5] + u[6] * v[6]) < 0.93; // asi 43°
      for (const o of scene.children) herd.set(o.name, (herd.get(o.name) ?? 0) + 1); // kulisy, kterých je víc stejných, se můžou přesouvat
      const same = (o, u, v) => u[7] === v[7] && (herd.get(name(root(o))) >= 4 || (spot(u, v) < 0.25 && (root(o) === act?.object || !turned(u, v))));
      for (const o of still) { const u = a.get(o), v = c.get(o); if (!o.name && !root(o).name) continue; const gone = !ours(o); if (gone ? [...c].some(([x, w]) => x !== o && x.name === o.name && far(u, w) < 0.05) : v && same(o, u, v)) continue; if (!gone && !v) continue; where.add(`„${name(root(o))}“ ${gone ? 'chybí' : u[7] !== v[7] ? (v[7] ? 'je navíc vidět' : 'není vidět') : spot(u, v) >= 0.25 ? `je o ${r1(spot(u, v))} m jinde` : 'je jinak otočené'}`); }
      wrong.push(...[...where].slice(0, 4)); if (wrong.length) add('RESTART_BROKEN', `Nové kolo klávesou R nezačne jako první: ${wrong.join('; ')}${where.size > 4 ? ` a dalších ${where.size - 4}` : ''}.`, game ? 'Vlastní věci vrať na začátek v game.on(\'restart\', () => { … }).' : 'Funkce restart musí vrátit polohy, viditelnost i počítadla.');
      else notes.push('Klávesa R vrátí hru na začátek.');
    }
  } catch (e) { notes.push(`Zkušební hraní skončilo dřív: ${String(e?.stack ?? e).slice(0, 260)}`); } finally { free(); renderer.render = cast; }
  if (left() < 0) notes.push('Na zkušební hraní nezbyl čas, hra počítá moc pomalu.');
  return out;

  // ---------- hra bez postavy: kam se dostanu, odtud se dostanu i zpátky ----------
  // Hráčova věc je ta, kterou hýbou aspoň dvě klávesy (víc než se hýbe sama). Každou klávesu podrží 4 s, pak počká a zkusí ostatní.
  async function oneWay() {
    const CODES = { mezerník: 'Space', nahoru: 'ArrowUp', dolů: 'ArrowDown', doleva: 'ArrowLeft', doprava: 'ArrowRight', W: 'KeyW', S: 'KeyS', A: 'KeyA', D: 'KeyD' }, votes = new Map(), by = new Map(), moved = new Map(), at = (o) => o.getWorldPosition(new THREE.Vector3());
    const things = () => new Map(scene.children.filter((o) => (o.isMesh || o.isGroup) && !o.isInstancedMesh).map((o) => [o, o.position.clone()]));
    await again(); for (const k in CODES) { if (state() !== 'play') await again(); const u = things(); await wait(0.3); const v = things(); down(CODES[k]); await wait(0.3); up(CODES[k]); const w = things(); await wait(0.1); moved.set(k, [v, w, u]);
      for (const [o, x] of w) if (u.has(o) && v.has(o) && x.clone().sub(v.get(o)).sub(v.get(o).clone().sub(u.get(o))).length() > 0.12) { votes.set(o, (votes.get(o) ?? 0) + 1); by.set(o, [...(by.get(o) ?? []), k]); } }
    const drive = {}, slides = []; const [me, n] = [...votes].sort((x, y) => y[1] - x[1])[0] ?? []; if (!me || n < 2 || [...votes.values()].filter((v) => v === n).length > 1) return; // víc věcí najednou = jede svět
    const keys = by.get(me), box = (o) => new THREE.Box3().setFromObject(o), dead = new Set();
    for (const k of keys) { const [v, w, u] = moved.get(k); if (!v.has(me) || !w.has(me) || !u.has(me)) continue; drive[CODES[k]] = w.get(me).clone().sub(v.get(me)).divideScalar(0.3); slides.push(v.get(me).clone().sub(u.get(me)).divideScalar(0.3)); }
    // doleva jede, doprava ne: zkouší se z místa, kde na druhou stranu volno prokazatelně je
    for (const [one, two] of [['doleva', 'doprava'], ['A', 'D']]) { if (keys.includes(one) === keys.includes(two) || left() < 7500) continue; const [k, x] = keys.includes(one) ? [one, two] : [two, one];
      await again(); if (!ours(me)) break; const rest = at(me); await wait(0.5); const from = at(me), slip = from.clone().sub(rest).multiplyScalar(2); down(CODES[k]); await wait(0.7); up(CODES[k]); await wait(0.3); const to = at(me), way = to.clone().sub(from).sub(slip).setY(0), go = way.length(); if (go < 0.4 || state() !== 'play') continue; way.normalize();
      const run = async (c) => { const a = at(me); if (c) down(c); await wait(0.6); if (c) up(c); return at(me).sub(a).dot(way); }, alone = await run(null), tried = await run(CODES[x]); if (state() !== 'play' || !ours(me)) continue;
      if (alone > -0.1 * go && tried > alone - 0.1 * go) { dead.add(k); add('KEY_DEAD', `Klávesa „${x}“ s „${name(me)}“ nepohne, „${k}“ ano. Hráč jede jen na jednu stranu.`, `V pohybu chybí druhý směr: (keys.has('${CODES[x]}') ? 1 : 0) a proti němu (keys.has('${CODES[k]}') ? 1 : 0). Tohle není záměr, zadání chce ovládání do obou stran.`); } }
    for (const k of keys.filter((x) => x.length > 1 || !keys.includes({ W: 'nahoru', S: 'dolů', A: 'doleva', D: 'doprava' }[x])).slice(0, 5)) {
      if (dead.has(k)) continue; if (left() < 6500) break; await again(); if (!ours(me)) break;
      const rest = at(me); await wait(0.5); const from = at(me), drift = from.clone().sub(rest).multiplyScalar(2), mine = box(me), big = mine.getSize(new THREE.Vector3()).length();
      const touching = scene.children.filter((o) => o !== me && o.visible && (o.isMesh || o.isGroup) && !o.isInstancedMesh && !o.userData.float && !o.userData.helper).map((o) => [o, box(o), at(o)]).filter(([, b]) => !b.isEmpty() && b.getSize(new THREE.Vector3()).length() < big && b.intersectsBox(mine));
      down(CODES[k]); await wait(4, () => state() === 'play'); up(CODES[k]); if (state() !== 'play' || !ours(me)) continue;
      const to = at(me), move = to.clone().sub(from), long = move.length(); if (long < Math.max(0.6, big * 0.3)) continue;
      const lost = touching.filter(([o, , v]) => ours(o) && o.visible && at(o).distanceTo(v) < 0.02); if (lost.length && long > big && !issues.some((i) => i.code === 'LEFT_BEHIND')) add('LEFT_BEHIND', `Když se „${name(me)}“ pohne, zůstane na místě: ${[...new Set(lost.map(([o]) => name(o)))].slice(0, 5).join(', ')}. Na začátku se ho to přitom dotýká.`, 'Patří-li to k němu, přidej to do jeho skupiny (skupina.add), ne do scény.');
      const axis = ['x', 'y', 'z'].sort((u, v) => Math.abs(move[v]) - Math.abs(move[u]))[0]; if (drift[axis] * move[axis] > 0.2 * Math.abs(move[axis])) continue; // jede tam i samo
      const enough = Math.min(0.35, Math.max(0.4, big * 0.3) / Math.abs(move[axis])); let back = 0; const look = () => { back = Math.max(back, (to[axis] - at(me)[axis]) / move[axis]); return back < enough && state() === 'play' && ours(me); };
      await wait(3, look); for (const other of [...Object.values(CODES), 'ShiftLeft', 'ControlLeft', 'KeyQ', 'KeyE', 'KeyC']) { if (!look() || other === CODES[k]) continue; down(other); await wait(1.2, look); up(other); }
      if (back < enough && state() === 'play' && ours(me) && !(await wait(0.05), state() !== 'play')) add('ONE_WAY', `Po podržení klávesy „${k}“ se „${name(me)}“ posune o ${r1(Math.abs(move[axis]))} m ${axis === 'y' ? (move.y > 0 ? 'nahoru' : 'dolů') : 'jedním směrem'} a zpátky ho nevrátí žádná klávesa ani čekání.`, 'Hráč tu uvízne. Zkontroluj podmínky na krajích (hladina, strop, okraj) a dej mu cestu zpátky. Omezení na kraji světa to nevysvětlí: zkoušely se všechny klávesy a žádná ho neodvezla.');
    }
    await again(); return { me, drive, drift: slides.sort((x, y) => x.length() - y.length())[slides.length >> 1] ?? new THREE.Vector3() };
  }

  // ---------- hra bez postavy: dojede pro sebratelnou věc a hlídá počítadlo ----------
  // Sebratelné je to, čeho je víc stejných samostatných věcí. Jede jen po osách, na které má klávesy; kam nemůže, tam nic netvrdí.
  async function seek({ me, drive, drift }) {
    const at = (o) => o.getWorldPosition(new THREE.Vector3()), size = (o) => new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).length(), counts = () => [...text().matchAll(/(\d+)\s*\/\s*(\d+)/g)].map((m) => [+m[1], +m[2]]); if (!Object.keys(drive).length || !counts().length) return;
    await again(); if (!ours(me)) return; const big = size(me), herds = () => { const m = new Map(); for (const o of scene.children) { if (o === me || !o.visible || !(o.isMesh || o.isGroup) || o.isInstancedMesh) continue; let g = null; o.traverse((x) => { g ??= x.isMesh ? x.geometry.uuid : null; }); const k = o.name.replace(/[\d_-]+$/, '') || g; if (k) m.set(k, [...(m.get(k) ?? []), o]); } return [...m].filter(([, l]) => l.length >= 4 && size(l[0]) < big * 1.5); };
    const nice = /minc|coin|hv[ěe]zd|star|krystal|gem|perl|jablk|ovoce|bod|mi[čc]/i, list = herds().sort((x, y) => nice.test(y[0]) - nice.test(x[0]) || size(x[1][0]) - size(y[1][0])).slice(0, 3), limit = Math.max(3500, left() * 0.45), pulls = [...Object.values(drive), drift], way = (g) => ['x', 'y', 'z'].every((a) => Math.abs(g[a]) < 0.8 || pulls.some((d) => d[a] * g[a] > 0 && Math.abs(d[a]) > 0.15));
    for (const [kind, all] of list) { for (let n = 0; n < 3; n++) {
      if (left() < limit) return; if (state() !== 'play') await again(); if (!ours(me)) return;
      const goal = all.filter((o) => ours(o) && o.visible && way(at(o).sub(at(me)))).sort((x, y) => at(x).distanceTo(at(me)) - at(y).distanceTo(at(me)))[n]; if (!goal) break;
      let last = counts(), ups = 0, sum = 0, first = -1, seen = new Map(all.map((o) => [o, at(o)])), taken = 0; const title = name(goal) === goal.type ? kind.slice(0, 20) : name(goal);
      await step(12, async (t) => { const now = counts(); let rise = 0; for (let i = 0; i < Math.min(now.length, last.length); i++) if (now[i][1] === last[i][1] && now[i][0] > last[i][0]) rise = Math.max(rise, now[i][0] - last[i][0]);
        if (rise) { ups++; sum += rise; if (first < 0) first = t; } last = now.length ? now : last; if (first >= 0 && t - first > 0.5) return false; if (first < 0 && state() !== 'play') return false; if (!ours(me)) return false;
        const p0 = at(me), g = at(goal).sub(p0); for (const c in drive) { const d = drive[c], s = d.length(); (first < 0 && s > 0.05 && g.dot(d) / s > Math.max(0.12, s * 0.04) ? down : up)(c); } });
      free(); for (const [o, v] of seen) if (!ours(o) || !o.visible || at(o).distanceTo(v) > Math.max(2, big)) taken++;
      if (ups >= 4 && taken <= 1) { add('SCORE_JUMP', `Jedna sebraná věc („${title}“) přidala na počítadle ${sum} místo 1, ${ups}× za sebou${state() === 'won' ? ', a hra se tím hned vyhrála' : ''}.`, 'Sebranou věc hned vyřaď ze seznamu (seznam.splice(i, 1)), nebo ji přeskoč, když už sebraná je. scene.remove ji ze seznamu neodebere, takže se počítá v každém snímku znovu.'); await again(); return; }
      if (sum) { out.gained = true; notes.push(`Zkušební hráč dojel pro „${title}“ a počítadlo stouplo o ${sum}.`); await again(); return; }
    } }
  }

  // ---------- průchod hrou s postavou ----------
  async function explore() {
    const hero = act.object, CELL = 0.5, R = 0.34, seen = new Map(), log = { items: 0, used: 0, zones: 0, kills: 0 }, locked = /zam[čc]|chyb[íi]|pot[řr]eb|nejd[řr][íi]v|locked/i; let told = '', round = 0, progress = true;
    game.on('notify', ({ text: t }) => { told = t; }); game.on('pickup', () => { log.items++; progress = true; }); game.on('kill', () => { log.kills++; progress = true; });
    const at = (o) => { const v = new THREE.Vector3(); o.getWorldPosition(v); return v; };
    const targets = () => [
      ...(game.items?.ground ?? []).filter((e) => !e.taken && e.g.visible).map((e) => ({ id: e, kind: 'předmět', name: e.d.title ?? e.d.name, pos: e.g.position, near: 0.5 })),
      ...(game.objects?.spots ?? []).filter((t) => !t.off && t.object.visible).map((t) => ({ id: t, kind: 'místo na E', name: name(t.object), pos: at(t.object), near: t.reach * 0.75, use: t })),
      ...world.zones.filter((z) => !z.off && z.enter).map((z) => ({ id: z, kind: 'cíl', name: '', pos: new THREE.Vector3(z.x, z.y ?? world.heightAt(z.x, z.z), z.z), near: z.radius * 0.6, zone: z })),
    ];
    // dosažitelná místa: rozlévání po půlmetrové mřížce; metrová by prosákla tenkou brankou
    const half = Math.min(world.half || 60, 70), key = (i, j) => i * 4096 + j; let tooBig = false;
    const flood = () => {
      const s = [Math.round(hero.position.x / CELL), Math.round(hero.position.z / CELL)], prev = new Map([[key(...s), null]]), list = [s], ok = new Map(); tooBig = false;
      const open = (i, j) => { const k = key(i, j); let v = ok.get(k); if (v === undefined) { const x = i * CELL, z = j * CELL, y = world.heightAt(x, z); v = Math.abs(x) < half && Math.abs(z) < half && y > -1e6 && world.free(x, y + 0.37, z, R, 1.2) ? y : null; ok.set(k, v); } return v; };
      for (let n = 0; n < list.length; n++) { if (n > 90000) { tooBig = true; break; } const [i, j] = list[n], y = world.heightAt(i * CELL, j * CELL); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a, j + b); if (prev.has(k)) continue; const h = open(i + a, j + b); if (h === null || Math.abs(h - y) > 0.7) continue; prev.set(k, [i, j]); list.push([i + a, j + b]); } }
      const route = (t) => { let best = null, d = Infinity; const c = [Math.round(t.pos.x / CELL), Math.round(t.pos.z / CELL)], n = Math.ceil(Math.max(t.near, 0.6) / CELL); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const k = key(c[0] + a, c[1] + b); if (!prev.has(k)) continue; const x = Math.hypot((c[0] + a) * CELL - t.pos.x, (c[1] + b) * CELL - t.pos.z); if (x < d && x <= Math.max(t.near, 0.6)) { d = x; best = [c[0] + a, c[1] + b]; } } if (!best) return null; const path = []; for (let x = best; x; x = prev.get(key(...x))) path.push([x[0] * CELL, x[1] * CELL]); return path.reverse(); };
      return { route };
    };
    const steer = (dx, dz) => { const f = new THREE.Vector3(); if (game.cam.free) { game.cam.yaw = Math.atan2(-dx, -dz); down('KeyW'); return; } game.cam.forward(f); const l = Math.hypot(dx, dz) || 1, y = (dx * f.x + dz * f.z) / l, x = (-dx * f.z + dz * f.x) / l; (y > 0.38 ? down : up)('KeyW'); (y < -0.38 ? down : up)('KeyS'); (x > 0.38 ? down : up)('KeyD'); (x < -0.38 ? down : up)('KeyA'); };
    const settle = async () => { for (let i = 0; i < 25 && game.paused && state() === 'play'; i++) { const bs = buttons(), talk = bs.filter((b) => !/nastaven|settings|ulo[žz]|zp[ěe]t/i.test(b.textContent)); if (game.hud?.open === 'talk' && talk.length) talk[0].click(); else { await tap('Escape', 0.05); if (game.paused && talk.length) talk[0].click(); } await wait(0.1); } if (game.player.riding) await tap('KeyE', 0.1); };
    const walk = async (path, t) => {
      let i = 0, best = Infinity, stuck = 0; const done = () => (t.zone ? t.zone.inside || Math.hypot(hero.position.x - t.pos.x, hero.position.z - t.pos.z) < Math.min(0.4, t.near) : t.use ? game.objects.nearest === t.use || Math.hypot(hero.position.x - t.pos.x, hero.position.z - t.pos.z) < Math.max(0.35, t.near * 0.6) : t.id.taken); let arrived = false;
      await step(Math.min(60, 4 + path.length * CELL * 0.8), async () => { if (game.paused) await settle(); if (state() !== 'play' || (arrived = done())) return false; const h = hero.position; while (i < path.length - 1 && (Math.hypot(path[i][0] - h.x, path[i][1] - h.z) < 0.35 || (i + 1 < path.length && world.clear(h, { x: path[Math.min(i + 6, path.length - 1)][0], z: path[Math.min(i + 6, path.length - 1)][1] })))) i += Math.hypot(path[i][0] - h.x, path[i][1] - h.z) < 0.35 ? 1 : Math.min(6, path.length - 1 - i);
        const last = i >= path.length - 1, x = last ? t.pos.x : path[i][0], z = last ? t.pos.z : path[i][1], d = Math.hypot(x - h.x, z - h.z) + (path.length - i) * CELL; steer(x - h.x, z - h.z); if (d < best - 0.05) { best = d; stuck = 0; } else if ((stuck += 1 / 60) > 2.5) return false; }); free(); return arrived || done();
    };
    if (!targets().length && !(game.weapons?.current && game.enemies?.alive)) return false; // nemá kam jít, zkusí to náhodně
    let lost = [];
    for (; round < 8 && progress && state() === 'play' && left() > 3500; round++) {
      progress = false; const tried = new Set(); lost = [];
      for (let n = 0; n < 60 && state() === 'play' && left() > 3500; n++) {
        const map = flood(), list = targets().filter((t) => !tried.has(t.id) && !seen.get(t.id)); if (!list.length) break;
        const ways = list.map((t) => [t, Math.abs(t.pos.y - world.heightAt(t.pos.x, t.pos.z)) > 2 ? 'high' : map.route(t)]), can = ways.filter(([, w]) => Array.isArray(w)).sort((x, y) => (x[0].zone ? 1 : 0) - (y[0].zone ? 1 : 0) || x[1].length - y[1].length);
        lost = ways.filter(([, w]) => w === null).map(([t]) => t); if (!can.length) break; const [t, path] = can[0]; tried.add(t.id);
        const before = lines(text()).join('|'), poses = t.use ? pose() : null; if (!(await walk(path, t))) continue; if (state() !== 'play') break;
        if (t.use) { told = ''; await tap('KeyE', 0.1); await step(0.4); await settle(); const after = pose(), did = lines(text()).join('|') !== before || [...after].some(([o, v]) => o !== camera && root(o) !== hero && poses.has(o) && far(poses.get(o), v) > 0.02); if (did && !locked.test(told)) { seen.set(t.id, true); log.used++; progress = true; } }
        else if (t.zone) { log.zones++; await step(0.2); await settle(); if (lines(text()).join('|') !== before && !locked.test(told)) seen.set(t.id, true); }
      }
      if (state() === 'play' && game.weapons?.current && game.enemies?.alive) await fight();
      if (state() === 'play') await step(1.5);
    }
    free(); const end = state(), did = [log.items && `sebral ${log.items}×`, log.used && `použil E ${log.used}×`, log.zones && `došel k cíli ${log.zones}×`, log.kills && `porazil ${log.kills}`].filter(Boolean).join(', '); out.won = end === 'won';
    if (end === 'won') return notes.push(`Zkušební hráč hru dohrál klávesami za ${Math.round(clockT)} s: ${did || 'došel do cíle'}. Hrál nezranitelný, obtížnost neposuzuje.`);
    notes.push(`Zkušební hráč hru nedohrál${end === 'lost' ? `, za ${Math.round(clockT)} s prohrál` : ` ani za ${Math.round(clockT)} s`}: ${did || 'nic nesebral ani nepoužil'}.${game.enemies?.alive ? ` Zbývá nepřátel: ${game.enemies.alive}.` : ''}${game.vehicle ? ' Řídit vozidla neumí.' : ''}`);
    if (end === 'play' && lost.length && !tooBig) for (const t of lost.slice(0, 2)) {
      // co stojí v cestě: nejmenší z blízkých překážek, bez které by se tam došlo
      const gap = (s) => Math.hypot(Math.max(s.min.x - t.pos.x, 0, t.pos.x - s.max.x), Math.max(s.min.z - t.pos.z, 0, t.pos.z - s.max.z)), wide = (s) => (s.max.x - s.min.x) + (s.max.z - s.min.z); let wall = null;
      for (const s of world.solids.filter((x) => !x.off).sort((x, y) => gap(x) - gap(y)).slice(0, 14)) { if ((wall && wide(s) >= wide(wall)) || left() < 1500) continue; s.off = true; if (flood().route(t)) wall = s; s.off = false; }
      wall &&= wall.object;
      add('UNREACHABLE', `Hráč se nedostane k ${t.kind === 'cíl' ? 'cíli' : t.kind === 'předmět' ? `předmětu „${t.name}“` : `místu na E „${t.name}“`} na [${r1(t.pos.x)}, ${r1(t.pos.z)}], ani když udělá všechno ostatní${wall ? `. Cestu zavírá ${name(wall) === wall.type ? 'překážka' : `„${name(wall)}“`} na [${r1(at(wall).x)}, ${r1(at(wall).z)}]` : ''}.`, 'Má se to otevřít až po splnění úkolu? Zkontroluj podmínku a world.collide(překážka, false). Jinak posuň cíl nebo překážku.');
    }
    return true;
    async function fight() {
      for (let k = 0; k < 40 && game.enemies.alive && state() === 'play' && left() > 3500; k++) {
        const foe = game.enemies.list.filter((e) => e.alive && e.team !== 'player').sort((x, y) => x.object.position.distanceTo(hero.position) - y.object.position.distanceTo(hero.position))[0], W = game.weapons, able = (x) => x.melee || !x.mag || x.ammo + x.left > 0, best = W.list.findIndex((x) => !x.melee && able(x)); if (!foe) return;
        const pick = best >= 0 ? best : W.list.findIndex(able); if (pick < 0) return; W.select(pick); const w = W.current;
        const reach = w.melee ? w.melee * 0.8 : 8, d = () => Math.hypot(foe.object.position.x - hero.position.x, foe.object.position.z - hero.position.z), way = d() > reach || !world.sees(act, foe) ? flood().route({ pos: foe.object.position, near: 1 }) : null; let i = 0;
        await step(4, async () => { if (game.paused) await settle(); if (!foe.alive || state() !== 'play') return false; const h = hero.position, f = foe.object.position; if (d() > reach || !world.sees(act, foe)) { if (!way) return false; while (i < way.length - 1 && Math.hypot(way[i][0] - h.x, way[i][1] - h.z) < 0.6) i++; steer(way[i][0] - h.x, way[i][1] - h.z); return; }
          for (const c of ['KeyW', 'KeyA', 'KeyD']) up(c); (!w.melee && d() < 3 ? down : up)('KeyS'); // se zbraní na dálku couvá
          if (game.cam.free) { const c = camera.position, near = d() < 1.2; game.cam.yaw = Math.atan2((near ? h : c).x - f.x, (near ? h : c).z - f.z); game.cam.pitch = Math.max(-0.4, Math.min(1.2, Math.atan2(c.y - f.y - foe.height * 0.6, Math.hypot(c.x - f.x, c.z - f.z)))); } else { const v = f.clone().setY(0).project(camera); mouse('move', (v.x + 1) / 2, (1 - v.y) / 2); } game.input.press('fire', false); game.input.press('fire', true); });
        game.input.press('fire', false); up('KeyS');
      }
    }
  }
};
