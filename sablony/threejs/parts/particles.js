// Déšť, sníh, prach a hvězdy: jeden objekt Points, pohyb počítá grafika. Nikdy jeden mesh na kapku.
export const meta = {
  name: 'particles', about: 'Částice v prostoru: kind = rain, snow, dust nebo stars.', helper: true, noShadow: true,
  params: {
    kind: { default: 'rain', about: 'rain, snow, dust, stars' },
    count: { default: 6000, min: 10, max: 60000, about: 'počet' },
    radius: { default: 25, min: 1, max: 900, about: 'poloměr oblasti v metrech' },
    height: { default: 20, min: 1, max: 600, about: 'výška oblasti' },
    color: { default: '#cfe2f2', about: 'barva' },
    opacity: { default: 0.55, min: 0.02, max: 1, about: 'krytí' },
  },
};
const KIND = { rain: { fall: 16, sway: 0.1, size: 0.05, tall: 9 }, snow: { fall: 1.3, sway: 0.7, size: 0.07, tall: 1 }, dust: { fall: -0.08, sway: 0.5, size: 0.025, tall: 1 }, stars: { fall: 0, sway: 0, size: 0, tall: 1 } };
export function create(THREE, p, rng) {
  const k = KIND[p.kind]; if (!k) throw new Error(`BAD_PARAM: particles.kind „${p.kind}“.\nHint: ${Object.keys(KIND).join(', ')}`);
  const pos = new Float32Array(p.count * 3), rnd = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const a = rng() * Math.PI * 2; rnd[i] = rng();
    if (p.kind === 'stars') { const y = 0.04 + 0.96 * rng(), r = Math.sqrt(1 - y * y); pos.set([Math.cos(a) * r * p.radius, y * p.radius, Math.sin(a) * r * p.radius], i * 3); }
    else { const r = Math.sqrt(rng()) * p.radius; pos.set([Math.cos(a) * r, rng() * p.height, Math.sin(a) * r], i * 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1));
  const uniforms = { uTime: { value: 0 }, uColor: { value: new THREE.Color(p.color) }, uOpacity: { value: p.opacity }, uHeight: { value: p.height }, uFall: { value: k.fall }, uSway: { value: k.sway }, uSize: { value: k.size }, uTall: { value: k.tall } };
  const mat = new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false,
    vertexShader: `attribute float aRnd; uniform float uTime, uHeight, uFall, uSway, uSize, uTall; varying float vR, vPx;
      void main() { vec3 q = position; vR = aRnd;
        if (uFall != 0.0) { q.y = mod(q.y - uTime * uFall * (0.8 + 0.4 * aRnd), uHeight); q.x += sin(uTime * 0.8 + aRnd * 40.0) * uSway; q.z += cos(uTime * 0.6 + aRnd * 70.0) * uSway; }
        vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize == 0.0 ? 1.0 + aRnd * aRnd * 2.5 : max(uTall > 1.0 ? 9.0 : 1.0, uSize * uTall * projectionMatrix[1][1] * 420.0 / -mv.z); vPx = gl_PointSize; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity, uTall, uTime, uSize; varying float vR, vPx;
      void main() { vec2 c = gl_PointCoord - 0.5; float a = uTall > 1.0 ? smoothstep(max(0.5 / uTall, 0.9 / vPx), 0.0, abs(c.x)) * smoothstep(0.5, 0.1, abs(c.y)) : smoothstep(0.5, 0.1, length(c));
        if (uSize == 0.0) a *= 0.65 + 0.35 * sin(uTime * (1.0 + vR * 3.0) + vR * 60.0);
        gl_FragColor = vec4(uColor, a * uOpacity);
        #include <colorspace_fragment>
      }` });
  const points = new THREE.Points(g, mat); points.name = p.kind; points.frustumCulled = false;
  return { object: points, update: (t) => { uniforms.uTime.value = t; } };
}
