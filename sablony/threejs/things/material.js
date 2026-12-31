// Jeden materiál pro celou knihovnu: barva z vrcholů, zrno a hrbolky z výpočtu, sníh a mech podle sklonu, vítr. Žádné textury.
const NOISE = /* glsl */`
float tHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
// šum i se směrem, kterým roste: hrbolky pak nejsou kostičkované
vec4 tNoiseD(vec3 x) { vec3 i = floor(x), w = fract(x), u = w * w * (3.0 - 2.0 * w), du = 6.0 * w * (1.0 - w);
  float a = tHash(i), b = tHash(i + vec3(1,0,0)), c = tHash(i + vec3(0,1,0)), d = tHash(i + vec3(1,1,0)), e = tHash(i + vec3(0,0,1)), f = tHash(i + vec3(1,0,1)), g = tHash(i + vec3(0,1,1)), h = tHash(i + vec3(1,1,1));
  float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + g, k6 = a - b - e + f, k7 = -a + b + c - d + e - f - g + h;
  return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z, du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y)); }
float tNoise(vec3 x) { return tNoiseD(x).x; }`;
// Větvička s pěti lístky v jednom kosočtverci: vrací odstín lístku, −1 = díra.
const TWIG = /* glsl */`
float tBlade(vec2 p, vec2 from, vec2 dir, float len, float wide) { vec2 q = p - from; float t = dot(q, dir) / len; if (t <= 0.0 || t >= 1.0) return -1.0; float x = abs(q.x * dir.y - q.y * dir.x), w = wide * sin(3.14159 * pow(t, 0.8)); return x < w ? 1.0 - 0.22 * smoothstep(0.012, 0.0, x) + 0.16 * x / wide : -1.0; }
float tTwig(vec4 leaf) { vec2 p = vec2((leaf.x * 2.0 - 1.0) * 0.36, leaf.y); float s = leaf.w - 0.5, r = -1.0, v;
  v = tBlade(p, vec2(0.0, 0.09 + s * 0.05), vec2(0.6, 0.8), 0.43, 0.1); if (v > 0.0) r = v * 0.92;
  v = tBlade(p, vec2(0.0, 0.14 - s * 0.05), vec2(-0.6, 0.8), 0.4, 0.1); if (v > 0.0) r = v * 0.98;
  v = tBlade(p, vec2(0.0, 0.34 + s * 0.06), vec2(0.5, 0.866), 0.38, 0.092); if (v > 0.0) r = v * 1.06;
  v = tBlade(p, vec2(0.0, 0.39 - s * 0.06), vec2(-0.5, 0.866), 0.35, 0.092); if (v > 0.0) r = v;
  v = tBlade(p, vec2(0.0, 0.48), vec2(0.0, 1.0), 0.52, 0.105); if (v > 0.0) r = v * 1.1;
  return r < 0.0 && abs(p.x) < 0.011 && p.y < 0.6 ? 0.7 : r; }`;
// Zdivo, tašky a prkna podle polohy na věci: x = násobek barvy, y = spára. Z dálky se kresba rozplyne, neblikne.
const WALL = /* glsl */`
vec2 tWall(vec3 p, vec3 n, float kind) { float flatTop = step(0.97, abs(n.y)); vec2 q = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, mix(p.y / sqrt(max(1e-3, 1.0 - n.y * n.y)), abs(n.x) > abs(n.z) ? p.x : p.z, flatTop));
  vec2 size = kind < 12.0 ? vec2(0.25, 0.075) : kind < 16.0 ? vec2(0.62, 0.32) : kind < 20.0 ? vec2(0.2, 0.26) : vec2(3.1, 0.16); vec2 u = q / size; float row = floor(u.y); u.x += fract(row * 0.5) + (kind > 12.0 && kind < 16.0 ? 0.23 * sin(row * 7.3) : 0.0); vec2 id = floor(u), f = fract(u), w = fwidth(q) / size; float far = 1.0 - smoothstep(0.25, 0.7, max(w.x * 0.6, w.y));
  float h = fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.55); vec2 gap = (kind < 12.0 ? vec2(0.01, 0.01) : kind < 16.0 ? vec2(0.016, 0.016) : vec2(0.007, 0.012)) / size, e = smoothstep(gap + w, gap * 0.4, min(f, 1.0 - f)); float line = max(e.x, e.y);
  if (kind > 16.0 && kind < 20.0) return vec2(mix(1.0, (0.8 + 0.3 * h) * (0.72 + 0.36 * smoothstep(0.0, 0.5, f.y)) * (1.0 - 0.3 * e.x), far), line * far);
  return vec2(mix(1.0, mix(0.84 + 0.3 * h, kind < 12.0 ? 1.28 : 0.55, line), far), line * far); }`;
// Živí tvorové: aLook.x nese velikost, aLeaf otočný bod, druh pohybu a fázi (body.js). Pohyb počítá grafická karta, kostra v paměti není.
const BEAST = /* glsl */`
uniform float uBeastGait, uBeastBeat; vec2 bTurn(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
void tBeast(inout vec3 p, inout vec3 n, vec4 leaf, float size, float who) {
  float S = exp2((size * 255.0 - 128.0) / 8.0), kind = floor(leaf.z * 255.0 + 0.5), py = leaf.x * S, pz = (leaf.y * 2.0 - 1.0) * S, t = uThingTime + who * 17.0, b = uBeastBeat + leaf.w * 6.28318, g = uBeastGait;
  if (kind < 15.0) { float a = sin(b) * 0.5 * g, k = max(0.0, cos(b)) * 1.1 * g * smoothstep(0.56, 0.44, p.y / py); vec2 q = bTurn(p.yz - vec2(py * 0.5, pz), k); p.yz = q + vec2(py * 0.5, pz); n.yz = bTurn(n.yz, k); p.yz = bTurn(p.yz - vec2(py, pz), a) + vec2(py, pz); n.yz = bTurn(n.yz, a); }
  else if (kind < 25.0) { float a = sin(b) * 0.55 * g + sin(t * 1.7) * 0.03; p.yz = bTurn(p.yz - vec2(py, pz), a) + vec2(py, pz); n.yz = bTurn(n.yz, a); }
  else if (kind < 35.0 || kind > 85.0) { float d = sign(p.x), o = abs(p.x) / S, f = kind > 85.0 ? 70.0 : 3.0 + leaf.w * 22.0, a = d * (sin(t * f - o * 1.4) * (kind > 85.0 ? 0.75 : 0.55) + 0.12) * (0.55 + 0.45 * o); p.xy = bTurn(p.xy - vec2(0.0, py), a) + vec2(0.0, py); n.xy = bTurn(n.xy, a); }
  else if (kind < 45.0) { float o = max(0.0, pz - p.z) / S + max(0.0, py - p.y) * 0.4 / S, a = sin(t * (1.6 + 4.0 * leaf.w) - o * 2.0) * leaf.w * min(1.0, o * 4.0); p.xz = bTurn(p.xz - vec2(0.0, pz), a) + vec2(0.0, pz); n.xz = bTurn(n.xz, a); }
  else if (kind < 55.0) { float a = sin(t * 0.9) * 0.045 + sin(uBeastBeat * 2.0) * 0.05 * g, c = sin(t * 0.41) * 0.16 * (1.0 - min(g, 1.0) * 0.6); p.yz = bTurn(p.yz - vec2(py, pz), a) + vec2(py, pz); n.yz = bTurn(n.yz, a); p.xz = bTurn(p.xz - vec2(0.0, pz), c) + vec2(0.0, pz); n.xz = bTurn(n.xz, c); }
  else if (kind < 65.0) { float o = clamp((pz - p.z) / S * 0.6, 0.0, 1.4), w = sin(o * 7.0 - t * (3.0 + g * 5.0)) * S * 0.16 * leaf.w * (0.12 + o); p.x += w; }
  else if (kind < 75.0) { float o = clamp((py - p.y) / S, 0.0, 1.0), k = 1.0 + 0.16 * sin(t * 2.2 - o * 3.0) * (0.4 + o); p.xz *= k; }
  else { float a = sin(b) * 0.38 * g, l = max(0.0, cos(b)) * 0.16 * g; p.xz = bTurn(p.xz - vec2(0.0, pz), a * sign(p.x)) + vec2(0.0, pz); p.y += abs(p.x) * l; }
}`;
const isBeast = 'aLeaf.z > 0.02 && aLeaf.z < 0.49';
/** Stín se hýbe stejně jako tělo. */
export function beastShadow(THREE, uniforms) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aLook, aLeaf; uniform float uThingTime;${BEAST}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n  if (${isBeast}) { vec3 dull = vec3(0.0, 1.0, 0.0); vec3 at = modelMatrix[3].xyz;\n#ifdef USE_INSTANCING\n    at = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz;\n#endif\n    tBeast(transformed, dull, aLeaf, aLook.x, uBeastWho + fract(at.x * 0.37 + at.z * 0.73)); }`).replace('uniform float uBeastGait,', 'uniform float uBeastWho, uBeastGait,'); }; m.customProgramCacheKey = () => 'veci-stin-1'; return m; }
export function thingMaterial(THREE, shared = null) {
  const uniforms = { uThingTime: { value: 0 }, uThingWind: { value: 1 }, uThingNear: { value: 0.8 }, ...shared, uBeastGait: { value: 0 }, uBeastBeat: { value: 0 }, uBeastWho: { value: 0 } }, m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, metalness: 0 }); m.name = 'veci';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aLook, aCover, aLeaf; uniform float uThingTime, uThingWind, uBeastWho; varying vec4 vLook, vCover, vLeaf; varying vec3 vThing, vUpT, vAx, vAy, vFace; varying float vTint;' + BEAST)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
  bool beast = ${isBeast}; vec3 beastAt = position; if (beast) { vec3 at = modelMatrix[3].xyz;
#ifdef USE_INSTANCING
    at = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz;
#endif
    tBeast(beastAt, objectNormal, aLeaf, aLook.x, uBeastWho + fract(at.x * 0.37 + at.z * 0.73)); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  transformed = beastAt; vec3 root = modelMatrix[3].xyz; mat3 turn = mat3(modelMatrix);
#ifdef USE_INSTANCING
  root = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz; turn = turn * mat3(instanceMatrix);
#endif
  vLook = aLook; if (beast) vLook.x = 0.0; vCover = aCover; vLeaf = aLeaf; vThing = position; vFace = normal; vUpT = normalize(turn * objectNormal); vAx = normalize(turn[0]); vAy = normalize(turn[1]);
  vTint = 0.86 + 0.28 * fract(sin(dot(root.xz, vec2(12.9898, 78.233))) * 43758.5453);
  { float gust = sin(uThingTime * 1.3 - dot(root.xz, vec2(0.21, 0.13))) * 0.6 + 0.4, tremble = sin(uThingTime * 5.1 + dot(position, vec3(7.0, 3.0, 9.0)));
    vec3 push = vec3(0.85, -0.08, 0.5) * (gust + tremble * 0.13) * vLook.x * uThingWind; transformed += push * turn / max(dot(turn[0], turn[0]), 1e-6); } // aLook.x = výchylka v metrech`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vLook, vCover, vLeaf; uniform float uThingNear; varying vec3 vThing, vUpT, vAx, vAy, vFace; varying float vTint;${NOISE}${TWIG}${WALL}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  if (vViewPosition.z < uThingNear && (vLook.x > 0.0 || uThingNear > 1.0) && vThing.y > 0.7) discard; // listí těsně před kamerou nezakryje celý obraz\n  float twig = 1.0; { float far = smoothstep(0.1, 0.2, length(fwidth(vLeaf.xy))); if (vLeaf.z > 0.5 && far < 1.0) { twig = tTwig(vLeaf); if (twig < 0.0) { if (far < 0.5) discard; twig = 0.85; } twig = mix(twig, 1.0, far); } } // z dálky zůstává list plný, jinak by koruna jiskřila a řídla')
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec3 grainS = vLook.z > 0.75 ? vec3(17.0, 2.6, 17.0) : vLook.z > 0.25 ? vec3(2.6, 17.0, 17.0) : vLook.z > 0.1 ? vec3(17.0, 17.0, 2.6) : vec3(9.0), grainP = vThing * grainS; vec4 n1 = vec4(0.0), n2 = vec4(0.0); if (vLook.w > 0.01) { n1 = tNoiseD(grainP); n2 = tNoiseD(grainP * 2.7); } float seen = 1.0 - smoothstep(0.25, 0.9, max(length(dFdx(grainP)), length(dFdy(grainP)))); // z dálky by zrno jiskřilo
  float grain = vLook.w > 0.01 ? (n1.x * 0.62 + n2.x * 0.38 - 0.5) * seen : 0.0, spot = vLook.w > 0.01 ? tNoise(vThing * 1.3) - 0.5 : 0.0;
  diffuseColor.rgb *= twig * vTint * (1.0 + (grain * 1.1 + spot * 0.5) * vLook.w);
  float seam = 0.0; if (vLook.z > 0.03 && vLook.z < 0.095) { vec2 w = tWall(vThing, normalize(vFace), vLook.z * 255.0); diffuseColor.rgb *= w.x; seam = w.y; }
  float cover = vCover.a > 0.003 ? smoothstep(0.0, 0.22, vUpT.y * 0.62 + 0.4 + (tNoise(vThing * 5.0) - 0.5) * 0.5 - (1.0 - vCover.a) * 1.15) : 0.0; diffuseColor.rgb = mix(diffuseColor.rgb, vCover.rgb * (0.92 + grain * 0.25), cover);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(vLook.y, 0.9, cover);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n#ifdef USE_COLOR_ALPHA\n  metalnessFactor = clamp(1.0 - vColor.a / 0.4, 0.0, 1.0) * (1.0 - cover);\n#endif')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR_ALPHA\n  if (vColor.a > 0.45 && vColor.a < 0.95) totalEmissiveRadiance += vColor.rgb * (0.95 - vColor.a) / 0.45 * 1.1;\n#endif')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
  normal = normalize(vNormal); nonPerturbedNormal = normal; // rub listu neztmavne
  if (vLook.w > 0.01) { vec3 g = (n1.yzw * 0.62 + n2.yzw * 1.03) * grainS * 0.034 * vLook.w * seen, gv = mat3(viewMatrix) * (vAx * g.x + vAy * g.y + cross(vAx, vAy) * g.z); normal = normalize(normal - (gv - dot(gv, normal) * normal)); }`);
  };
  m.customProgramCacheKey = () => 'veci-7';
  return Object.assign(m, { uniforms });
}
