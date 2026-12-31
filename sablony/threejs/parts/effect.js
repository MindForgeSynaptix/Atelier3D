import { createEffect } from '../things/effect.js';
import { createThings } from '../things/index.js';
// Voda a jevy v pohybu z knihovny: vodopád, fontána, vír, bubliny, blesk…
export const meta = {
  name: 'effect', about: 'Voda a jevy v pohybu: vodopad, kaskada, pereje, proud-vody, virivka, vodni-kruhy, kapajici-voda, tryskajici-voda, termalni-pramen, gejzir, bubliny, podvodni-proud, prasny-vir, elektricky-vyboj, blesk, padajici-kameni.', helper: true, noShadow: true,
  params: { kind: { default: 'vodopad', about: 'jméno jevu' }, height: { default: 0, min: 0, max: 80, about: 'výška v metrech, zvětší celý jev; 0 = přirozená' }, color: { default: '', about: 'vlastní barva vody nebo prachu' } },
};
export function create(THREE, p, rng, { scene, shared }) {
  const things = (shared.things ??= createThings({ THREE, scene })), fx = createEffect(THREE, p.kind, { size: p.height, color: p.color, seed: 1 + Math.floor(rng() * 999), make: things.make });
  const object = new THREE.Group(); object.add(fx.object); fx.object.position.y = 0.1; // hladina nad terénem
  return { object, update: (t) => fx.update(t) };
}
