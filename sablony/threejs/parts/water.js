// Hladina: vlny počítá grafika přímo ve vertex shaderu, normály jsou odvozené přesně, takže se voda správně leskne.
export const meta = {
  name: 'water', about: 'Moře nebo jezero s vlnami. Loďku, leknín nebo kruhy na vodě polož přes "on" na ni.', helper: true, noShadow: true,
  params: {
    size: { default: 3000, min: 2, max: 6000, about: 'strana čtverce v metrech' },
    waves: { default: 0.16, min: 0, max: 2, about: 'výška vln v metrech' },
    speed: { default: 1, min: 0, max: 4, about: 'rychlost' },
    color: { default: '#1f6f86', about: 'barva hloubky' },
    opacity: { default: 0.86, min: 0.2, max: 1, about: 'krytí' },
  },
};
export function create(THREE, p) {
  const seg = 220, g = new THREE.PlaneGeometry(1, 1, seg, seg).rotateX(-Math.PI / 2), pos = g.attributes.position;
  // síť je hustá uprostřed a řídká na obzoru
  for (let i = 0; i < pos.count; i++) for (const a of ['X', 'Z']) { const v = pos['get' + a](i) * 2; pos['set' + a](i, Math.sign(v) * Math.pow(Math.abs(v), 2.2) * p.size / 2); }
  g.computeBoundingSphere();
  const uniforms = { uTime: { value: 0 }, uWaves: { value: p.waves } };
  const mat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.16, metalness: 0, transparent: p.opacity < 1, opacity: p.opacity });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float uTime, uWaves;
      vec3 wave(vec2 q) { // x, y = sklon, z = výška
        vec3 r = vec3(0.0); vec2 d[4]; float k[4], a[4];
        d[0] = vec2(0.94, 0.34); d[1] = vec2(-0.42, 0.91); d[2] = vec2(0.67, -0.74); d[3] = vec2(-0.97, -0.24);
        k[0] = 0.45; k[1] = 0.8; k[2] = 1.7; k[3] = 3.1; a[0] = 0.5; a[1] = 0.28; a[2] = 0.14; a[3] = 0.08;
        float fade = 1.0 / (1.0 + dot(q, q) * 0.0004);
        for (int i = 0; i < 4; i++) { float f = dot(d[i], q) * k[i] + uTime * (0.8 + 0.5 * k[i]); r.z += a[i] * sin(f); r.xy += a[i] * k[i] * d[i] * cos(f); }
        return r * uWaves * fade;
      }`)
      .replace('#include <beginnormal_vertex>', 'vec3 w = wave(position.xz); vec3 objectNormal = normalize(vec3(-w.x, 1.0, -w.y));')
      .replace('#include <begin_vertex>', 'vec3 transformed = position + vec3(0.0, w.z, 0.0);');
  };
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'hladina';
  return { object: mesh, heightAt: () => 0, radius: 25, water: true, update: (t) => { uniforms.uTime.value = t * p.speed; } };
}
