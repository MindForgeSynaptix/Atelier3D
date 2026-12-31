---
id: pocasi-a-portal
about: Bouřka, sníh, kouř a zářící portál: hotové díly a vlastní efekt shaderem.
when: počasí, bouřka, blesk, sníh, déšť, portál, magie, kouř, oheň, atmosféra, mlha
---
# Počasí a portál

**V herním projektu** (`template: "game"`) je počasí hotové: `weather: { kind: 'rain', time: 20 }`, viz `list_parts query="weather"`. Tahle karta je pro scény z dílů.

**Z hotových dílů:** `particles` (`rain`, `snow`, `dust`, `stars`) a `smoke`. Přízemní mlha je `smoke` s malou `height`, velkým `width` a nízkým krytím.

```js parts/portal.js
export const meta = { name: 'portal', about: 'Kamenný oblouk s vířící energií.', params: {
  radius: { default: 1.6, min: 0.3, max: 12, about: 'vnitřní poloměr' }, color: { default: '#ff8a2b', about: 'barva energie' }, power: { default: 2.2, min: 0, max: 8, about: 'jas' }, speed: { default: 0.6, min: 0, max: 4, about: 'rychlost víru' } } };

export function create(THREE, p, rng) {
  const g = new THREE.Group(), R = p.radius, n = 15, stone = new THREE.MeshStandardMaterial({ color: '#77736d', roughness: 0.95, flatShading: true });
  for (let i = 0; i < n; i++) { // klenba z nepravidelných kvádrů
    const a = (i / n) * Math.PI * 2, o = new THREE.Mesh(new THREE.BoxGeometry(R * 0.36, R * 0.5, R * (0.34 + rng() * 0.12)), stone);
    o.position.set(Math.sin(a) * R * 1.12, R * 1.25 - Math.cos(a) * R * 1.12, 0); o.rotation.set(rng() * 0.1, rng() * 0.12, a + (rng() - 0.5) * 0.12); o.name = `kamen${i}`; g.add(o);
  }
  const base = new THREE.Mesh(new THREE.BoxGeometry(R * 2.4, R * 0.24, R * 1.3), stone); base.position.y = R * 0.1; base.name = 'podstavec'; g.add(base);

  const uniforms = { uTime: { value: 0 }, uColor: { value: new THREE.Color(p.color) }, uPower: { value: p.power } };
  const swirl = new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime, uPower; uniform vec3 uColor;
      float hash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float r = length(vUv), turn = uTime + 3.5 * (1.0 - r); mat2 m = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)); vec2 q = m * vUv * 3.0;
        float n = noise(q) * 0.6 + noise(q * 2.3 + 4.0) * 0.3 + noise(q * 5.0) * 0.1, ring = smoothstep(0.35, 0.95, r) * smoothstep(1.0, 0.94, r);
        float glow = pow(n, 2.2) * 1.6 + ring * (0.5 + n);
        gl_FragColor = vec4(uColor * glow * uPower, glow * smoothstep(1.0, 0.96, r));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 64), swirl); disc.position.y = R * 1.25; disc.name = 'energie'; disc.userData.helper = true; g.add(disc);
  const light = new THREE.PointLight(p.color, 30 * p.power * R, R * 12); light.position.set(0, R * 1.25, R * 0.6); g.add(light);
  return { object: g, update: (t) => { uniforms.uTime.value = t * p.speed; light.intensity = 30 * p.power * R * (0.85 + 0.15 * Math.sin(t * 7) * Math.sin(t * 3.1)); } };
}
```
```json scene.json
{ "light": "night", "bloom": { "strength": 0.35, "radius": 0.6, "threshold": 1 }, "camera": { "from": [4.5, 2.6, 9], "look": [0, 2, 0], "fov": 38 }, "items": [
  { "id": "zem", "part": "terrain", "seed": 8, "params": { "radius": 22, "height": 1.4, "edge": 0, "low": "#4c5648", "mid": "#46543f" } },
  { "id": "portal", "part": "portal", "on": "zem", "at": [0, 0], "sink": 0.12 },
  { "id": "kameny", "part": "rock", "on": "zem", "params": { "size": 0.8 }, "scatter": { "count": 26, "gap": 0.9, "inside": 11, "avoid": [[0, 0, 2.6], [2, 4, 3]], "slope": 2, "scale": [0.4, 1.8] } },
  { "id": "mlha", "part": "smoke", "at": [0, 0.3, 0], "params": { "count": 40, "width": 9, "height": 0.9, "size": 5, "opacity": 0.09, "speed": 0.05, "wind": 0.6 } } ] }
```

## Vlastní efekt
- Energie, oheň a plazma: šum + otáčení podle poloměru + sčítání barev (`AdditiveBlending`). Skutečné světlo do okolí dodá `PointLight`.
- Přesvícená barva (nad 1) spustí záři. Bez `bloom` vypadá jen světle.
- **Blesk** (Z06): `light.intensity = Math.random() > 0.97 ? 800 : light.intensity * 0.85` ve smyčce, světlo vysoko nad mraky. Hrom se opozdí o vteřinu. Prudké blikání ztlum při `prefers-reduced-motion`.
- **Sníh:** `particles` s `kind: "snow"`, světlo `overcast`, bílé `low` a `mid` u terénu.
