import { createThings } from '../things/index.js';
import { BIOMES } from '../things/species.js';
// Celá krajina jedním řádkem: stromy, podrost, kameny a drobnosti ve správném poměru. Barvu a kresbu země předá terénu.
const land = (kind) => { let b = BIOMES[kind]; for (let n = 0; b?.like && n < 5; n++) b = { ...BIOMES[b.like], ...b, like: BIOMES[b.like].like }; return b; };
export const ground = (p, season) => { const g = p?.state === 'snow' || (p?.season || season) === 'winter' ? ['snow', '#e6ecf2'] : land(p?.kind ?? 'louka')?.ground; return g && { kind: g[0], low: g[1], mid: g[1] }; };
export const meta = {
  name: 'biome', about: 'Hotová krajina: louka, les, poušť, savana, bažina, hory, pláž, prales, park, jeskyně… Vyhne se ostatním věcem ve scéně.',
  params: {
    kind: { default: 'louka', about: 'jméno krajiny' },
    radius: { default: 24, min: 3, max: 200, about: 'poloměr v metrech, nejvýš jako terén' },
    density: { default: 1, min: 0.1, max: 3, about: 'hustota' },
    clear: { default: 0, min: 0, max: 100, about: 'volný kruh uprostřed v metrech, místo pro hlavní věc' },
    season: { default: '', about: 'spring, summer, autumn, winter; prázdné = podle scény' }, state: { default: 'new', about: 'snow, frost, dry, wet, burnt…' },
  },
};
export function create(THREE, p, rng, { scene, season, shared }) {
  const things = (shared.things ??= createThings({ THREE, scene })), seed = 1 + Math.floor(rng() * 1e4);
  return { update: (t) => things.update(t), place: (surface, at, taken, name, water = null) => things.biome(p.kind, { name, center: at, radius: Math.min(p.radius, surface.radius), density: p.density, clear: [...taken, [...at, p.clear]], heightAt: surface.heightAt, water, season: p.season || season, state: p.state, seed }).group };
}
