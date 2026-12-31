---
id: prechod-scen
about: Plynulý přechod mezi dvěma scénami shaderem, bez načítání stránky.
when: přechod, transition, rozplynutí, dvě scény, menu do hry, render target, mix
engine: threejs
---
# Přechod mezi scénami

Obě scény se vykreslí do obrázků a shader je smíchá podle průběhu 0–1 (R14, R15).

```js main.js
function makeWorld(back, ground, color, shape) {
  const s = new THREE.Scene(); s.background = new THREE.Color(back); s.environment = scene.environment; s.environmentIntensity = 0.5;
  const light = sun.clone(); light.castShadow = true; light.shadow.normalBias = 0.02; s.add(light);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: ground, roughness: 0.95 })); floor.receiveShadow = true; floor.name = 'podlaha';
  const hero = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color, roughness: 0.35 })); hero.position.y = 1.25; hero.castShadow = true; hero.name = 'predmet'; hero.userData.float = true; s.add(floor, hero);
  return { s, hero, target: new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType }) };
}
const worlds = [makeWorld('#f0b48a', '#c98660', '#2f6f7e', new THREE.TorusKnotGeometry(0.62, 0.22, 160, 24)), makeWorld('#1d2b44', '#33476b', '#ffc45c', new THREE.IcosahedronGeometry(1, 1))];

const uniforms = { uA: { value: worlds[0].target.texture }, uB: { value: worlds[1].target.texture }, uK: { value: 0 }, uAspect: { value: 1 } };
const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform sampler2D uA, uB; uniform float uK, uAspect;
    float hash(vec2 q) { return fract(sin(dot(q, vec2(41.3, 289.1))) * 45758.5453); }
    float noise(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec2 p = vUv * vec2(uAspect, 1.0); float n = noise(p * 5.0) * 0.7 + noise(p * 14.0) * 0.3;
      float edge = uK * 1.3 - 0.15, m = 1.0 - smoothstep(edge - 0.08, edge + 0.08, n);           // rozpouštění podle šumu
      vec3 color = mix(texture2D(uA, vUv).rgb, texture2D(uB, vUv).rgb, m);
      color += vec3(1.0, 0.55, 0.2) * smoothstep(0.1, 0.0, abs(n - edge)) * step(0.001, uK) * step(uK, 0.999); // žhavý okraj
      gl_FragColor = vec4(color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
screen.frustumCulled = false; screen.name = 'platno'; screen.userData.helper = true;
const stage = new THREE.Scene(); stage.add(screen); // plátno má vlastní scénu, aby se nekreslilo samo do sebe

const size = new THREE.Vector2(), resize = () => { renderer.getDrawingBufferSize(size); for (const w of worlds) w.target.setSize(size.x, size.y); uniforms.uAspect.value = size.x / size.y; };
resize(); addEventListener('resize', resize);
let goal = 0; addEventListener('click', () => { goal = 1 - goal; });

output.draw = () => { // místo jedné scény: obě do obrázků a výsledek na plátno
  worlds.forEach((w, i) => { if (uniforms.uK.value === 1 - i) return; renderer.setRenderTarget(w.target); renderer.render(w.s, camera); }); // scénu, která není vidět, nekresli
  renderer.setRenderTarget(null); renderer.render(stage, camera);
};
updates.push((t, dt) => { for (const w of worlds) w.hero.rotation.y += dt * 0.4; const k = uniforms.uK; k.value = Math.abs(goal - k.value) < 0.002 ? goal : THREE.MathUtils.damp(k.value, goal, 3, dt); });
uniforms.uK.value = 0.5; goal = 0.5; // na ukázku uprostřed; ve hře začni od 0
camera.position.set(3, 2.2, 5); controls.target.set(0, 1, 0);
queueMicrotask(() => { window.__atelier.scene = worlds[0].s; }); // kontrola měří první svět
```

## Rady
- Mapování tónů a sRGB dělej **jen jednou**, až na plátně. Do obrázku se kreslí syrová data, proto `HalfFloatType`.
- Jednodušší varianty: prolnutí (`m = uK`), setření (`step(vUv.x, uK)`), kruh (`length(p - střed)`).
- Během přechodu se kreslí dvakrát. Na telefonu zmenši oba obrázky na polovinu.
- Druhou scénu načti předem, jinak se přechod zasekne.
