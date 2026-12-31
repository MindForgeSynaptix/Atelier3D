---
id: threejs
about: three.js 0.187: kostra, důležité třídy, moduly, na co si dát pozor.
when: three.js, threejs, WebGLRenderer, scéna na webu, canvas
engine: threejs
---
# three.js 0.187

**Výchozí cesta:** šablona `sablony/threejs`. Měň `scene.json` a `parts/`, jádro `src/runtime.js` nech být.

## Kostra pro volný kód
```html
<script type="importmap">{ "imports": { "three": "./vendor/three/build/three.module.js", "three/addons/": "./vendor/three/examples/jsm/" } }</script>
<script type="module">
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#b7c7d3');
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.4;
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 200); camera.position.set(4, 3, 6);
const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true;
const sun = new THREE.DirectionalLight('#fff0d8', 3); sun.position.set(4, 7, 3); sun.castShadow = true; scene.add(sun);
const updates = []; // funkce (t, dt) volané v každém snímku
const output = { draw: () => renderer.render(scene, camera) }; // efekty si vykreslení nahradí
// … objekty …
const timer = new THREE.Timer(); timer.connect(document);
renderer.setAnimationLoop((now) => { timer.update(now); const dt = Math.max(0, Math.min(timer.getDelta(), 0.1)); for (const f of updates) f(timer.getElapsed(), dt); controls.update(); output.draw(); });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
window.__atelier = { ready: true, engine: 'three', THREE, scene, camera, renderer, controls }; // pro check_scene
</script>
```

## Kde co je
| Potřeba | Import |
|---|---|
| načíst GLB | `three/addons/loaders/GLTFLoader.js` |
| HDR | `three/addons/loaders/HDRLoader.js` |
| uložit GLB | `three/addons/exporters/GLTFExporter.js` |
| sloučit geometrie | `three/addons/utils/BufferGeometryUtils.js` |
| zaoblený kvádr | `three/addons/geometries/RoundedBoxGeometry.js` |
| pohled z očí | `three/addons/controls/PointerLockControls.js` |
| obloha | `three/addons/objects/Sky.js` |
| klon postavy | `three/addons/utils/SkeletonUtils.js` |

## Pozor
- Soubor otevřený dvojklikem nenačte moduly ani modely. Potřebuje místní server (`check_scene` ho má), nebo `export_project html`.
- Jeden objekt má jednoho rodiče. Druhé `add` ho přesune, na kopii použij `clone()`.
- Rotace jsou v **radiánech**: `THREE.MathUtils.degToRad(90)`.
- Po `scene.add` platí `matrixWorld` až po vykreslení, nebo po `updateMatrixWorld(true)`.
- Změna atributu geometrie chce `needsUpdate = true` a nové normály.
- Verze 0.188 zrušila několik průchodů obrazem (SSAO, SAO, GTAO, SSR, TAA) a změnila světla. Zůstaň na 0.187.
- Model ze souboru: karta `nacitani-modelu`.
