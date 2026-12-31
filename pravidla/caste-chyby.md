---
id: caste-chyby
about: Význam kódů z kontroly scény a modelu a přesná oprava.
when: COPLANAR, blikání, WASHED_OUT, SMALL_LABEL, ROOM_ESCAPE, LOOKAT_LOST, FLOATING, DETACHED_PART, NOTHING_BELOW, EMPTY_SCENE, NOT_LOADED, SHADER_ERROR, TOO_DARK, TOO_BRIGHT, UNREACHABLE, RESTART_BROKEN, INPUT_DEAD, CONTROLS_MIRRORED, IDLE_WINS, VIEW_BLOCKED, kód chyby
---
# Kódy z kontroly

Opravuj shora: **nejdřív běh, pak stavba, světlo, kamera, nakonec výkon.**

## Běh
| Kód | Oprava |
|---|---|
| `JS_ERROR` | oprav ten řádek; „is not a constructor“ bývá zastaralé API nebo chybějící import |
| `PART_ERROR` | oprav řádek dílu, který zpráva uvádí; ostatní nech být |
| `PART_FAILED` | soubor dílu má chybu zápisu, řádek ukáže `node --check parts/<jméno>.js` |
| `NOT_LOADED` | špatná cesta nebo jméno; velikost písmen rozhoduje |
| `SHADER_ERROR` | shader se nepřeložil, objekt není vidět; `#include` na začátek řádku, čísla s tečkou |
| `DEFAULT_TITLE` | dej stránce vlastní název |
| `NO_CANVAS`, `NO_HOOK` | stránka nic nevykreslila, nebo se neohlásila přes `window.__atelier` |
| `EMPTY_IMAGE` | kamera míří jinam, chybí světlo, nebo se nevolá `render` |

## Stavba
| Kód | Oprava |
|---|---|
| `EMPTY_SCENE` | chybí `scene.add`, nebo se model ještě nenačetl |
| `NAN_GEOMETRY`, `NAN_TRANSFORM` | dělení nulou nebo `undefined` ve výpočtu |
| `FLOATING` | sniž `y` o uvedené číslo, nejlépe použij `on`; díl jiné věci přidej do její skupiny; co létá nebo plave schválně, dostane `userData.float = true` |
| `NOTHING_BELOW` | posuň nad zem, nebo povol vznášení (`float: true`) |
| `PARAM_CLAMPED` | číslo je mimo rozsah dílu, rozsahy ukáže `list_parts`; šířka stromu je podíl výšky, ne metry |
| `DETACHED_PART` | přisuň díl k ostatním, ať se prolínají o 1–3 % |
| `COPLANAR` | dvě plochy v jedné rovině blikají: jednu posuň o 1–2 cm |
| `LOOSE_END` | závěs má dole prázdno: zavěšená věc patří na `y = -delka` |
| `NO_NORMALS` | `geometry.computeVertexNormals()` |
| `NOT_INSTANCED` | přes `scatter` nebo `InstancedMesh` |

## Zkušební hraní
| Kód | Oprava |
|---|---|
| `UNREACHABLE` | cestu zavírá uvedená překážka: po úkolu `world.collide(brana, false)`, posunout křídla nestačí |
| `ONE_WAY`, `LEFT_BEHIND`, `SCORE_JUMP` | hráč uvízne, díl nejede s ním, bod se počítá víckrát: karta `kolo-funkce` |
| `CONTROLS_MIRRORED` | otoč znaménko; vpravo +x, dopředu −z |
| `INPUT_DEAD`, `KEY_DEAD` | `addEventListener` na `window`, čti `e.code`; nebo chybí druhý směr pohybu |
| `RESTART_BROKEN` | vrať jmenované věci v `game.on('restart', …)` |
| `IDLE_WINS`, `IDLE_LOSES` | výhra nesmí platit hned; na začátku klid |

## Světlo a barvy
| Kód | Oprava |
|---|---|
| `NO_LIGHT`, `FLAT_LIGHT` | směrové světlo ze strany a slabá obloha |
| `SHADOW_NEAR` | lampa svítí skrz stůl: `shadow.camera.near = 0.02` |
| `NO_SHADOWS`, `SHADOWMAP_OFF` | `shadowMap.enabled`, `castShadow`, `receiveShadow` |
| `METAL_WITHOUT_ENV` | nastav `scene.environment` |
| `HALF_METAL` | kov je 1, nekov 0 |
| `COLORSPACE` | barevné textury sRGB, datové bez |
| `TOO_DARK`, `TOO_BRIGHT`, `OVEREXPOSED` | měň nejdřív jen expozici, po 20 % |
| `WASHED_OUT` | uber `environmentIntensity` a slunce, barvu nech |
| `FLAT_IMAGE`, `ONE_COLOR` | víc kontrastu, paleta 3–5 barev |

## Kamera
| Kód | Oprava |
|---|---|
| `CAMERA_AWAY`, `OUT_OF_FRAME` | zamiř na uvedený střed |
| `CAMERA_INSIDE`, `VIEW_BLOCKED` | posuň ji na volné místo; `city` s lichým počtem bloků má dům uprostřed |
| `TOO_SMALL` | přibliž na uvedenou vzdálenost |
| `LOOKAT_LOST` | u `OrbitControls` měň `controls.target`, ne `camera.lookAt` |
| `ROOM_ESCAPE` | omez `maxDistance` a úhly otáčení |
| `SMALL_LABEL` | větší popisky, `sizeAttenuation = false` |
| `FAR_CLIP`, `DEPTH_RANGE` | uprav `far` a `near` |

## Výkon
`SLOW`, `DRAW_CALLS`, `TRIANGLES`, `MANY_SHADOW_LIGHTS` → karta `optimalizace`. `EXTERNAL` → stáhni soubor do `vendor/` nebo `assets/`.

## Model v Blenderu
Karta `blender-kody`.

Hlášení je rada. Když je věc záměr, nech ji a uživateli to řekni.
