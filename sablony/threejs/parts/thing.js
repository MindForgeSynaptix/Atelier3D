import { createThings } from '../things/index.js';
// Jedna věc z knihovny: strom, keř, květina, kámen, houba, kláda… Jméno najdeš přes list_parts query="buk".
export const meta = {
  name: 'thing', about: 'Věc z knihovny přírody podle jména: stromy, keře, květiny, trávy, kameny, houby, dřevo. Jedna i stovky přes scatter.',
  params: {
    kind: { default: 'dub', about: 'jméno věci; hledej česky, třeba list_parts query="jehličnan"' },
    height: { default: 0, min: 0, max: 60, about: 'výška v metrech, 0 = přirozená' },
    season: { default: '', about: 'spring, summer, autumn, winter; prázdné = podle scény' },
    state: { default: 'new', about: 'new, snow, frost, moss, lichen, dust, mud, ash, wet, dry, dead, burnt, old, broken, fallen, trampled, buds, seeds, green' },
    color: { default: '', about: 'vlastní barva listí nebo kamene' }, color2: { default: '', about: 'druhá barva' },
  },
};
export function create(THREE, p, rng, { scene, season, shared }) {
  const things = (shared.things ??= createThings({ THREE, scene })), o = { season: p.season || season, state: p.state, height: p.height || undefined, color: p.color || undefined, color2: p.color2 || undefined, seed: 1 + Math.floor(rng() * 1e4) };
  return { object: things.make(p.kind, o), spread: (matrices, name) => things.spread(p.kind, matrices, { ...o, name }).group, update: (t) => things.update(t) };
}
