---
id: vlastni-dil
about: Jak napsat vlastní díl stavebnice, krok za krokem, s hotovým domkem.
when: nový díl, vlastní tvar, chybí díl, dům, domek, chalupa, budova, create, meta, předmět, hrnek, robot, stroj, vozidlo
---
# Vlastní díl

Hlavní věc scény piš vždy sám a nešetři: 15 až 40 tvarů, klidně 150 řádků. Hotové díly jsou na okolí. Jeden díl = jeden soubor.

## Postup
1. Rozlož předmět na 5–10 velkých tvarů, od největšího.
2. Zapiš rozměry v metrech a co na čem leží.
3. Napiš `meta` s 3–6 parametry, které má smysl měnit.
4. V `create` postav nejdřív jen velké tvary a zavolej `preview_part`: ukáže díl vedle postavy a vyzkouší krajní hodnoty. Pak ho vlož přes `update_scene`.
5. Pak **druhé kolo**: spáry, hřebíky, kování, lemy, kliky, opotřebení. Bez něj vypadá věc jako model z kostek. Díly se mají o kousek prolínat.
   Velkým plochám dej kresbu: `import { surface } from '../src/surfaces.js'` a `surface(THREE, 'stone', { color, size: [šířka, výška] })`.
6. Každému tvaru dej `name`, kontrola ho používá v hlášení.

## Hotový vzor
```js parts/house.js
export const meta = { name: 'house', about: 'Domek se sedlovou střechou, okny, dveřmi a komínem.', params: {
  width: { default: 6.5, min: 3, max: 20, about: 'šířka štítu' }, depth: { default: 8, min: 3, max: 30, about: 'délka' }, floors: { default: 1, min: 1, max: 4, about: 'počet pater' },
  wall: { default: '#e2d5bd', about: 'omítka' }, roof: { default: '#94452f', about: 'střecha' }, lights: { default: 0, min: 0, max: 5, about: 'svítící okna' } } };

export function create(THREE, p, rng) {
  const g = new THREE.Group(), W = p.width, D = p.depth, H = 0.4 + p.floors * 2.7, rise = W * 0.42;
  const mat = (color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
  const plaster = mat(p.wall), wood = mat('#5a4431'), stone = mat('#8a857c'), tiles = mat(p.roof), trim = mat('#efeae0', 0.6);
  const glass = new THREE.MeshStandardMaterial({ color: '#5d7f8f', roughness: 0.12, emissive: '#ffcf87', emissiveIntensity: p.lights });
  const box = (name, w, h, d, x, y, z, m, parent = g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.name = name; parent.add(o); return o; };

  box('sokl', W + 0.16, 0.5, D + 0.16, 0, 0.25, 0, stone);
  const wall = new THREE.Shape([[-W / 2, 0], [W / 2, 0], [W / 2, H], [0, H + rise], [-W / 2, H]].map(([x, y]) => new THREE.Vector2(x, y)));
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(wall, { depth: D, bevelEnabled: false }).translate(0, 0, -D / 2), plaster); body.name = 'zdi'; g.add(body);

  const a = Math.atan2(rise, W / 2), len = Math.hypot(W / 2, rise) + 0.55; // střecha přesahuje zeď
  for (const s of [-1, 1]) { const r = box('strecha', len, 0.16, D + 0.9, s * Math.cos(a) * len / 2, H + rise - Math.sin(a) * len / 2 + 0.07, 0, tiles); r.rotation.z = -s * a; }
  box('hreben', 0.3, 0.14, D + 0.94, 0, H + rise + 0.12, 0, tiles);
  box('komin', 0.6, rise + 0.7, 0.6, W * 0.2, H + (rise + 0.7) / 2, -D * 0.22, stone);

  const window = (x, y, z, turn) => { const w = new THREE.Group(); w.position.set(x, y, z); w.rotation.y = turn; g.add(w);
    box('ram', 1.15, 1.35, 0.14, 0, 0, 0, trim, w); box('sklo', 0.95, 1.15, 0.18, 0, 0, 0, glass, w);
    box('pricka', 0.06, 1.15, 0.2, 0, 0, 0, trim, w); box('parapet', 1.35, 0.08, 0.3, 0, -0.7, 0.06, stone, w); };
  for (let f = 0; f < p.floors; f++) {
    const y = 1.75 + f * 2.7, n = Math.max(1, Math.floor(D / 2.8));
    for (const s of [-1, 1]) { window(s * W * 0.3, y, D / 2, 0); window(s * W * 0.25, y, -D / 2, Math.PI);
      for (let i = 0; i < n; i++) window(s * W / 2, y, -D / 2 + D * (i + 0.5) / n, s * Math.PI / 2); }
  }
  box('zarubne', 1.2, 2.3, 0.16, 0, 1.4, D / 2, trim); box('dvere', 1, 2.15, 0.22, 0, 1.35, D / 2, wood);
  box('schod', 1.7, 0.24, 0.9, 0, 0.12, D / 2 + 0.45, stone);
  return g;
}
```

## Vyzkoušení
```json scene.json
{ "light": "day", "camera": { "from": [15, 8, 19], "look": [0, 2.6, 0], "fov": 36 }, "items": [
  { "id": "louka", "part": "terrain", "seed": 5, "params": { "radius": 60, "height": 1.2, "edge": 0, "low": "#7f9a55" } },
  { "id": "domek", "part": "house", "on": "louka", "at": [0, 0], "rotate": 28, "sink": 0.35 },
  { "id": "stromy", "part": "pine", "on": "louka", "params": { "height": 6 }, "scatter": { "count": 40, "gap": 3, "inside": 26, "avoid": [[0, 0, 8], [9, 12, 11]], "slope": 2 } } ] }
```

## Dává to smysl?
- **Předek a směr:** vozidlo jede předkem od svého nákladu, dveře vedou ven, židle míří ke stolu.
- **Střecha** má hřeben nahoře a okapy dole. Zkontroluj znaménko natočení.
- **Víko, kryt a police** jsou stejně široké jako to, co zakrývají, nebo o kousek širší.
- **Náklad a výplň** se vejdou dovnitř a neprocházejí stěnou.

## Časté chyby
- Střecha neleží na zdi: počítej její střed z **hřebene a délky**, ne odhadem.
- Vnořený díl má polohu vůči rodiči, ne vůči scéně.
- Náhoda přes `Math.random()` změní dílo při každém spuštění. Použij `rng()`.
