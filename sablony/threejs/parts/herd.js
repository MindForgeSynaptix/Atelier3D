import { createThings } from '../things/index.js';
// Stádo, hejno nebo chodci: živé věci z knihovny, které se samy toulají, nohy jim jdou podle ujeté dráhy.
export const meta = {
  name: 'herd', about: 'Zvířata, ryby, hmyz nebo lidé, kteří se sami pohybují. Jméno najdeš přes list_parts query="kůň".', helper: true,
  params: {
    kind: { default: 'srnec', about: 'jméno zvířete nebo člověka z knihovny' }, count: { default: 6, min: 1, max: 60, about: 'počet' }, radius: { default: 8, min: 0.2, max: 200, about: 'poloměr, kde se toulají' },
    speed: { default: 0, min: 0, max: 30, about: 'metrů za sekundu, 0 = přirozená' }, height: { default: 0, min: 0, max: 100, about: 'letci a ryby: výška nad zemí, 0 = přirozená' }, fly: { default: false, about: 'true = letí (ptáci, hmyz)' }, size: { default: 1, min: 0.05, max: 20, about: 'násobek velikosti' }, color: { default: '', about: 'barva srsti nebo oblečení' },
  },
};
export function create(THREE, p, rng, { scene, shared }) {
  const things = (shared.things ??= createThings({ THREE, scene })); let herd = null, last = 0;
  return { place: (surface, at) => { herd = things.herd(p.kind, { count: Math.round(p.count), center: at, radius: p.radius, speed: p.speed, height: p.height || undefined, pose: p.fly ? 'fly' : undefined, size: p.size, color: p.color || undefined, heightAt: surface.heightAt, rng }); return herd.group; }, update: (t) => { const dt = Math.min(0.1, Math.max(0, t - last)); last = t; herd?.update(dt); things.update(t); } };
}
