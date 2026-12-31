---
id: efekty-a-shadery
about: Částice, kouř, paprsky, shadery GLSL a TSL, průchody obrazem.
when: shader, efekt, částice, kouř, oheň, déšť, portál, godrays, bloom, TSL, WebGPU, postprocessing, neon
engine: three
---
# Efekty a shadery

## Hotové ve stavebnici
`particles` (déšť, sníh, prach, hvězdy), `smoke` (kouř, pára, mlha), `water` (vlny), `boids` (hejno), světelný paprsek v `lighthouse`, záře `bloom`.

## Jak se co dělá
| Efekt | Princip |
|---|---|
| déšť, sníh | jeden objekt `Points`, pohyb ve vertex shaderu; nikdy mesh na kapku (Z06, Z12) |
| kouř, oblaka | 20–60 průhledných obláčků, pomalé otáčení, růst a slábnutí, `depthWrite: false` (Z05) |
| portál, mlhovina | totéž do kruhu, uvnitř dvě až tři barevná bodová světla (Z05, Z10) |
| blesk | bodové světlo, náhodná síla v krátkých dávkách (Z06) |
| kužel světla | otevřený kužel, sčítání barev, slábne směrem od zdroje (R26) |
| neon | `emissiveIntensity` 2–6 a záře |
| stopa za předmětem | pás z posledních poloh, `Trail` z drei |
| hologram | průhlednost podle úhlu pohledu (fresnel), pohyblivé pruhy |
| rozpad | `if (noise < progress) discard`, světlý okraj |

**Efekt má tři části:** předzvěst (0,1–0,3 s se něco stahuje nebo rozsvěcí), úder (1–3 snímky, nejjasnější) a dozvuk (0,5–2 s kouř, úlomky, chladnutí). Samotný úder vypadá jako bliknutí. Jednorázový efekt vypustí vše najednou, trvalý rovnoměrně v čase.

## Shader: co vědět
- `uniform` se mění přes `.value`. `varying` nese hodnotu z vertexu do fragmentu.
- `smoothstep` měkký přechod, `step` tvrdý, `mix` míchání, `fract(uv * 5.0)` opakování, `mod` smyčka v čase.
- `pow` a `sqrt` jen z kladných čísel, `normalize` ne z nuly. Jediný neplatný bod se září roztáhne na celý černý obraz.
- Desetinná čísla **vždy s tečkou** (`1.0`), jinak se shader nepřeloží.
- `#include <…>` musí být **první na řádku**. Jinak ho three.js nenajde a objekt se tiše nekreslí. Kontrola to hlásí jako `SHADER_ERROR`.
- Na konec vlastního `ShaderMaterial` patří `#include <tonemapping_fragment>` a `#include <colorspace_fragment>`, jinak barvy nesedí se zbytkem.
- Chceš-li jen ohnout hotový materiál, použij `onBeforeCompile` (vzor `parts/water.js`). Světla a stíny zůstanou. Funguje jen s `WebGLRenderer`.

## Průchody obrazem
Pořadí: `RenderPass` → záře → ostatní → **`OutputPass`** nakonec. Vykresluje `composer.render()`, ne `renderer.render()` (Z11). Vyhlazení hran: cíl se `samples: 4`.

Balíček `postprocessing` 6.39.6 podporuje three.js jen do verze 0.187. Proto je v modulu pevně 0.187.0.

## TSL a WebGPU (pokročilé)
- `import * as THREE from 'three/webgpu'; import { uv, time, mix, color } from 'three/tsl'`. Nemíchat s `import … from 'three'`, vzniknou dvě kopie knihovny.
- Uzly se zapisují do materiálu: `material.colorNode`, `positionNode`, `emissiveNode` na `MeshStandardNodeMaterial`.
- `uniform(1)` vytvoř jednou (v Reactu `useMemo`) a měň `.value` (R24).
- Obrazové efekty staví `RenderPipeline` (dříve `PostProcessing`).
- `onBeforeCompile` a `ShaderMaterial` tady nefungují.
- Pro malý model platí: **zůstaň u WebGL**, dokud uživatel výslovně nechce WebGPU.
