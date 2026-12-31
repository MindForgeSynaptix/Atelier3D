---
id: efekty-obrazu
about: Hloubka ostrosti, zastínění koutů, odrazy, rozmazání pohybem, odlesky objektivu, chvění vzduchu, paprsky v mlze a čtyři světelné doplňky.
when: hloubka ostrosti, DoF, bokeh, motion blur, SSAO, GTAO, ambient occlusion, SSR, odrazy, FXAA, vyhlazení, lens flare, odlesk objektivu, chvění vzduchu, horko, zkreslení, volumetric, mlha s paprsky, SDF, kaskádové stíny, CSM, kontaktní stín, reflection probe, light probe, odrazová sonda
engine: three
---
# Efekty celého obrazu

Každý průchod stojí čas. Nejdřív světlo a materiály, potom **nejvýš dva** z těchhle.

```js
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new GTAOPass(scene, camera, innerWidth, innerHeight));                     // tmavší kouty
composer.addPass(new BokehPass(scene, camera, { focus: 6, aperture: 0.0015, maxblur: 0.008 })); // ostro v 6 m
composer.addPass(new OutputPass());                                                         // vždy poslední
// ve smyčce composer.render() místo renderer.render(…), při změně okna composer.setSize(…)
```

| Efekt | Čím | Kdy ano |
|---|---|---|
| zastínění koutů | `GTAOPass`, `.blendIntensity` 0,6–1 | interiér, stavby |
| hloubka ostrosti | `BokehPass`; `focus` = vzdálenost kamery od hlavní věci | snímek produktu, filmový záběr; ne při hraní |
| odrazy z obrazu | `SSRPass({ renderer, scene, camera, width, height })` | mokrá podlaha; rovné zrcadlo raději `Reflector` |
| rozmazání pohybem | `AfterimagePass(0.8)` nechá stopu | sen, zásah; vypnout při `prefers-reduced-motion` |
| vyhlazení hran | `samples: 4` výše; `FXAAPass()` až za `OutputPass` | slabý telefon |

Odlesk slunce: `Lensflare` a `LensflareElement(textura, velikost, vzdálenost)` z `objects/Lensflare.js`, přidej ke světlu. Dva až čtyři prvky, malé.

**Chvění horkého vzduchu a zkreslení:** vlastní `ShaderPass`, který čte obraz posunutě: `texture2D(tDiffuse, vUv + maska * 0.004 * vec2(sin(vUv.y * 60.0 + t * 5.0), 0.0))`. Maska jen nad ohněm nebo silnicí.

**Paprsky v mlze:** levně otevřený kužel se sčítáním barev (karta `efekty-a-shadery`). Skutečná mlha po krocích je drahá, 16–32 kroků a poloviční rozlišení.

**SDF (tvar jako vzdálenost):** kulatý roh `length(max(abs(p) - b, 0.0)) - r`. Hodí se na ostré ikony a tvary, které se slévají. Pro slévání v síti je `MarchingCubes`.

Výpočty na kartě (compute) umí jen WebGPU. Ve WebGL je nahradí pohyb počítaný ve vertex shaderu.

## Světlo navíc
- **Dlouhý výhled a ostré stíny:** `CSM` z `csm/CSM.js`: `new CSM({ camera, parent: scene, cascades: 3, maxFar: 120, lightDirection })`, každému materiálu `csm.setupMaterial(m)`, ve smyčce `csm.update()`. Do 40 m stačí jedno světlo, které jde s hráčem.
- **Kontaktní stín** pod malou věcí: průhledná kruhová plocha s přechodem z černé do ztracena, 1 cm nad zemí. Skoro zdarma.
- **Odraz místnosti:** `const rt = new THREE.WebGLCubeRenderTarget(256); const oko = new THREE.CubeCamera(0.1, 50, rt);` postav doprostřed, jednou `oko.update(renderer, scene)` a `kov.envMap = rt.texture`.
- **Barva okolí z místa:** `scene.add(await LightProbeGenerator.fromCubeRenderTarget(renderer, rt))` z `lights/LightProbeGenerator.js`; síla 0,5.
