// Zkušební hráč (nastroje/hrac.js): dohratelnou hru dohraje, u rozbité řekne proč. Falešný poplach je chyba stejně jako přehlédnutí.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { connect } from './klient.ts';

let c: Awaited<ReturnType<typeof connect>>;
before(async () => { c = await connect(); });
after(() => c.close());
async function play(project: string, code: string): Promise<string> {
  await c.call('start_project', { name: project, template: 'game' }); const f = join(c.work, project, 'index.html');
  await writeFile(f, (await readFile(f, 'utf8')).replace(/\/\/ … hra …/, () => code)); const r = await c.call('check_scene', { project }); assert.ok(r.text.length <= 4000); return r.text;
}
const GATE = (open: string) => `const { world, objects } = game.setup({ world: { floor: 40 }, player: { at: [0, 0, 6] }, objects: {}, hud: {} }); let rozsviceno = 0;
  world.block(-10.8, 0, -8, 18.4, 3, 0.4, { name: 'plot' }); world.block(10.8, 0, -8, 18.4, 3, 0.4, { name: 'plot' }); const kridla = world.block(0, 0, -8, 3.2, 2.5, 0.12, { kind: 'wood', name: 'brána', solid: false }), brana = world.solid(kridla), lampy = [];
  for (const [x, z] of [[-6, 0], [6, 2]]) { const l = add(new THREE.CylinderGeometry(0.1, 0.1, 2).translate(0, 1, 0), new THREE.MeshStandardMaterial({ color: '#333' }), 'lampa'); l.position.set(x, 0, z); world.solid(l); lampy.push(l); objects.interact(l, { text: 'Rozsvítit', once: true, action: () => { l.material.emissive.set('#fc8'); rozsviceno++; hud('Lampy ' + rozsviceno); if (rozsviceno === 2) { kridla.visible = false; ${open} } } }); }
  world.zone([0, -14], 1.5, { enter: () => { if (rozsviceno === 2) game.win('Utekl jsi'); } }); game.on('restart', () => { rozsviceno = 0; hud('Lampy 0'); kridla.visible = true; for (const l of lampy) l.material.emissive.set('#000'); });`;
const OWN = (move: number, reset: string) => `const hrac = add(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#c33' }), 'hrac'), cil = add(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#3c3' }), 'cil'); add(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#777' }), 'zem'); cil.position.set(0, .5, -8); hrac.position.set(0, .5, 0); let body = 0; help('WASD pohyb, R znovu'); const kresli = () => hud('Body ' + body);
  restart = () => { ${reset} kresli(); }; steps.push((dt) => { if (keys.has('KeyA')) hrac.position.x -= ${move} * dt; if (keys.has('KeyD')) hrac.position.x += ${move} * dt; if (keys.has('KeyW')) hrac.position.z -= 4 * dt; if (keys.has('KeyS')) hrac.position.z += 4 * dt; const b = Math.floor(Math.hypot(hrac.position.x, hrac.position.z)); if (b > body) { body = b; cil.visible = false; kresli(); } });`;

describe('zkušební hráč', { concurrency: 3 }, () => {
  test('bránu otevře splněný úkol a hra jde dohrát', async () => { const t = await play('brana', GATE('world.collide(brana, false);')); assert.match(t, /hru dohrál klávesami[^\n]*použil E 2×/, t); assert.match(t, /Klávesa R vrátí hru na začátek/); assert.match(t, /NEXT: (hra jde dohrát|Stavba|get_card)|KOLO DETAILŮ/); assert.doesNotMatch(t, /UNREACHABLE|RESTART_BROKEN|INPUT_DEAD|MIRRORED/); });
  test('zavřenou bránu pozná a řekne, co stojí v cestě', async () => { const t = await play('zavreno', GATE('')); assert.match(t, /\| FIX \|/); assert.match(t, /UNREACHABLE: Hráč se nedostane k cíli na \[0, -14\][^\n]*„brána“/, t); });
  test('nepřátele porazí střelbou i mečem', async () => {
    const arm = (w: string, more = '') => `const { enemies, weapons } = game.setup({ world: { floor: 40 }, player: {}, ${more} weapons: {}, enemies: {}, hud: {} }); weapons.give('${w}'); enemies.spawn('walker', [5, -8]); game.on('kill', () => { if (!enemies.alive) game.win('Hotovo'); });`;
    const [a, b] = await Promise.all([play('strelba', arm('pistol')), play('mec', arm('sword', "camera: { mode: 'third' },"))]); for (const t of [a, b]) assert.match(t, /hru dohrál klávesami[^\n]*porazil 1/, t);
  });
  test('vlastní hra v pořádku: žádný poplach', async () => { const t = await play('vlastni', OWN(4, 'hrac.position.set(0, .5, 0); body = 0; cil.visible = true;')); assert.match(t, /Reaguje na: W S A D/, t); assert.match(t, /Klávesa R vrátí/); assert.doesNotMatch(t, /RESTART_BROKEN|MIRRORED|DEAD|IDLE/, t); });
  test('kdo vyjede na kraj a neumí zpátky, uvízl; díl mimo skupinu zůstane stát', async () => {
    const balon = (sink: string, parent: string) => `const g = new THREE.Group(); g.name = 'balon'; g.userData.float = true; scene.add(g); add(new THREE.SphereGeometry(.8), new THREE.MeshStandardMaterial({ color: '#c33' }), 'obal', g); add(new THREE.BoxGeometry(.5, .4, .5).translate(0, -.9, 0), new THREE.MeshStandardMaterial({ color: '#963' }), 'kos', ${parent}); add(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#777' }), 'zem'); g.position.y = 2; scene.getObjectByName('kos').position.y += ${parent === 'g' ? 0 : 2}; help('šipky, mezerník stoupá');
      restart = () => g.position.set(0, 2, 0); steps.push((dt) => { const p = g.position; if (keys.has('ArrowLeft')) p.x -= 4 * dt; if (keys.has('ArrowRight')) p.x += 4 * dt; if (keys.has('ArrowUp')) p.z -= 9 * dt; if (keys.has('ArrowDown')) p.z += 2 * dt; p.y += (keys.has('Space') ? 4 : ${sink} ? -1 : 0) * dt; p.y = Math.min(8, Math.max(2, p.y)); });`;
    const [bad, good] = await Promise.all([play('uvizl', balon('p.y < 7.9', 'scene')), play('balon', balon('p.y > 2', 'g'))]);
    assert.match(bad, /ONE_WAY: Po podržení klávesy „mezerník“ se „balon“ posune o [\d.]+ m nahoru/, bad); assert.match(bad, /LEFT_BEHIND[^\n]*zůstane na místě: kos/, bad); assert.equal(bad.match(/ONE_WAY/g)!.length, 1, bad); assert.doesNotMatch(good, /ONE_WAY|LEFT_BEHIND/, good); assert.match(good, /KOLO FUNKCE/, good);
  });
  test('doprava nejede a jedna mince dá všechny body; správná verze mlčí', async () => {
    const sber = (right: string, take: string) => `const hrac = add(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#c33' }), 'hrac'), mince = []; add(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#777' }), 'zem'); let body = 0; const vse = []; for (let i = 0; i < 12; i++) vse.push(add(new THREE.SphereGeometry(.3), new THREE.MeshStandardMaterial({ color: '#fc3' }), 'mince' + i));
      restart = () => { hrac.position.set(0, .5, 0); body = 0; mince.length = 0; vse.forEach((m, i) => { scene.add(m); m.position.set(-6 + (i % 6) * 2.4, .3, i < 6 ? -4 : 4); mince.push(m); }); hud('Mince 0 / 10'); };
      steps.push((dt) => { const p = hrac.position; if (body >= 10) return; if (keys.has('ArrowLeft')) p.x -= 4 * dt; if (${right}) p.x += 4 * dt; if (keys.has('ArrowUp')) p.z -= 4 * dt; if (keys.has('ArrowDown')) p.z += 4 * dt; for (let i = mince.length - 1; i >= 0; i--) if (mince[i].position.distanceTo(p) < 1) { scene.remove(mince[i]); ${take} body++; hud('Mince ' + body + ' / 10' + (body >= 10 ? ' Vyhrál jsi' : '')); if (body >= 10) return; } });`;
    const [bad, good] = await Promise.all([play('jednou', sber('false', '')), play('sbira', sber("keys.has('ArrowRight')", 'mince.splice(i, 1);'))]);
    assert.match(bad, /KEY_DEAD: Klávesa „doprava“ s „hrac“ nepohne, „doleva“ ano/, bad); assert.match(bad, /SCORE_JUMP: Jedna sebraná věc \(„mince\d+“\)/, bad); assert.doesNotMatch(bad, /Klávesa „D“/, bad);
    assert.doesNotMatch(good, /KEY_DEAD|SCORE_JUMP|ONE_WAY/, good); assert.match(good, /dojel pro „mince\d+“ a počítadlo stouplo o 1\./, good);
  });
  test('obrácené ovládání a nové kolo, které nic nevrátí', async () => { const t = await play('obracene', OWN(-4, '')); assert.match(t, /CONTROLS_MIRRORED[^\n]*„D“/, t); assert.match(t, /RESTART_BROKEN[^\n]*„Body \d+“ místo „Body 0“[^\n]*„hrac“ je o [\d.]+ m jinde/, t); });
  test('hra, která nereaguje a vyhraje se sama', async () => { const t = await play('mrtva', `add(new THREE.BoxGeometry(3, 3, 3).translate(0, 1.5, -3), new THREE.MeshStandardMaterial({ color: '#c33' }), 'hrac'); add(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#777' }), 'zem'); let t = 0; help('Pohyb šipkami'); updates.push((_, dt) => { t += dt; if (t > 9) hud('Vyhrál jsi!'); });`); assert.match(t, /IDLE_WINS/, t); assert.match(t, /INPUT_DEAD/, t); });
  test('chyba, která nastane až při hraní, má řádek; zaseknutá hra kontrolu nezastaví', async () => {
    const [a, b] = await Promise.all([play('pad', `game.setup({ world: {}, player: {}, items: {}, hud: {} }); game.items.place('mince', [3, 0]); game.on('pickup', () => { neni.nic(); });`), play('zasek', `game.setup({ world: {}, player: {}, hud: {} }); game.on('jump', () => { for (;;); });`)]);
    assert.match(a, /JS_ERROR: Při zkušebním hraní: ReferenceError: neni is not defined \(index\.html:48\)/, a); assert.match(b, /PAGE_HUNG: Při zkušebním hraní/, b);
  });
});
