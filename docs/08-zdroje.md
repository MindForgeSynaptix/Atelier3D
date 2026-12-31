# 08 – Zdroje

## Přepisy tutoriálů
Podkladem bylo 78 videí v pěti seznamech na YouTube a sedm samostatných návodů, přepsaných [Transcriptou](https://github.com/MindForgeSynaptix/Transcripta). Pravidla na ně odkazují značkou, například (R28).

| Značka | Seznam | Videí | K čemu posloužil |
|---|---|---|---|
| **Z01–Z17** | Three.js Tutorial for Beginners (Red Stapler) | 17 | základy, kouř, déšť, paprsky, lak, osvětlení |
| **R01–R29** | Three.js / React Three Fiber Tutorials (Wawa Sensei) | 29 | R3F, pečení, fyzika, shadery, responzivita |
| **M01–M11** | Learn to Build Minecraft with Three.js | 11 | instance, úseky světa, kolize, kopání |
| **S01–S15** | Building a SimCity Clone with Three.js | 15 | stavba hry, výběr myší, simulace, doprava |
| **D01–D06** | Three.js Developer Course (JavaScript Mastery) | 6 | 3D v běžném webu v Reactu |
| **Y1–Y6** | samostatné návody Wael Yasmina: kopie GLB s animací, GLSL, odrazy s fyzikou, předměty na kliknutí, hledání materiálů, výběr políčka | 6 | načítání modelů, klikání do mřížky, fyzika |
| **F1** | Panda3D s RenderPipeline (Fr5ctal) | 1 | čemu se u Panda3D vyhnout |

Číslo je pořadí videa v seznamu.

### Jak důkladně jsou zpracované
- **Celé přečtené:** Z01–Z17, R03, R06, R13, R14, R19, R21, R24–R28.
- **Po vybraných technických pasážích:** M01–M10, S01–S15, zbytek R, z D jen části o 3D. Tyhle přepisy mají dohromady desítky hodin a většinu tvoří opisování kódu nebo web bez 3D.
- **Přidané 29. 12. 2026:** Y1–Y6 a F1. Dalších pět návodů od Waela Yasminy mělo přepis prázdný, takže v pravidlech nejsou.
- **Bez obsahu:** M11 je jen upoutávka, R17 skoro prázdný.

### Co je ve videích zastaralé
Pravidla přebírají **postup**, ne kód. Nejčastější rozdíly: `THREE.Geometry`, skripty bez modulů, `sRGBEncoding`, `RGBELoader`, intenzity světel před r155, JSON export z Blenderu, `THREE.Clock`. Celý seznam je v [pravidla/zastarale-api.md](../pravidla/zastarale-api.md).

Přepisy jsou cizí dílo a v repozitáři **nejsou**. Děkujeme jejich autorům.

## Dokumentace
| Téma | Odkaz |
|---|---|
| three.js, příručka a přechod mezi verzemi | [manual](https://threejs.org/manual/), [Migration Guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide) |
| React Three Fiber, drei | [docs.pmnd.rs](https://r3f.docs.pmnd.rs/), [drei](https://drei.docs.pmnd.rs/) |
| Babylon.js | [doc.babylonjs.com](https://doc.babylonjs.com/) |
| PlayCanvas | [developer.playcanvas.com](https://developer.playcanvas.com/) |
| A-Frame | [aframe.io/docs](https://aframe.io/docs/) |
| CesiumJS, práce bez internetu | [cesium.com/learn](https://cesium.com/learn/cesiumjs-learn/), [Offline Guide](https://github.com/CesiumGS/cesium/tree/main/Documentation/OfflineGuide) |
| Blender, Python a změny verzí | [docs.blender.org/api](https://docs.blender.org/api/current/), [Release notes](https://developer.blender.org/docs/release_notes/) |
| Oficiální Blender MCP | [projects.blender.org](https://projects.blender.org/lab/blender_mcp) |
| Panda3D | [docs.panda3d.org](https://docs.panda3d.org/1.10/python/index) |
| Úpravy GLB | [glTF Transform](https://gltf-transform.dev/), [glTF Validator](https://github.com/KhronosGroup/glTF-Validator) |
| MCP pro TypeScript | [typescript-sdk](https://github.com/modelcontextprotocol/typescript-sdk) |

## Výzkum
U prací jsou přečtené jen souhrny, ne celé texty.

| Práce | Co z ní plyne |
|---|---|
| [3DCodeBench](https://arxiv.org/abs/2606.01057) | chyby v API a rozpojené díly jsou hlavní slabina |
| [The Observability Gap](https://arxiv.org/abs/2603.26942) | jen obrázek ke zpětné vazbě nestačí |
| [VIGA](https://arxiv.org/abs/2601.11109) | smyčka kód → obraz → kontrola |
| [BlenderGym](https://arxiv.org/abs/2504.01786) | vyplatí se vylepšovat i ověřování |
| [Code4Scene](https://arxiv.org/abs/2609.36777) | nejslabší je rozmístění v prostoru; třetina oprav, které splnily zadání, zároveň změnila něco navíc |
| [SceneAgent](https://arxiv.org/abs/2611.17821) | schválené postupy uložené k opakovanému použití zlepšují úplnost scény |
| [Agentic Artifact Creation](https://arxiv.org/abs/2608.28122) | po změně znovu ověřit i to, čeho se změna netýkala |
| [3Dify](https://arxiv.org/abs/2510.04536) | uživatel vybírá z více návrhů a systém se výběr učí |
| [BlenderLLM](https://arxiv.org/abs/2412.14203), [Code-as-Room](https://arxiv.org/abs/2605.18451) | další směry, pro první verzi nepoužité |

## Podobné sady návodů
Prošly se 29. 12. 2026 jako inspirace. Text ani kód z nich převzatý není, postupy a hodnoty jsou přepsané vlastními slovy.

| Sada | Licence | K čemu posloužila |
|---|---|---|
| [threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills) | MIT | karty `herni-pocit`, `navrh-hry`, `rozhrani-a-ukladani`; nápad na zkušební hraní |
| [Threejs-Awesome-Graphics-Agent-Skills](https://github.com/scottstts/Threejs-Awesome-Graphics-Agent-Skills) | MIT | karty `stavby-a-spoje`, `rostliny-a-vitr`, `podle-predlohy`, `rozmery`; nápad na hledání splývajících ploch |
| [awesome-3d-skills](https://github.com/zhuyansen/awesome-3d-skills) | – | přehled a srovnání. Velký model v něm zvládl jednoduchou scénu i bez nástrojů, ty ho hlavně zrychlily. O malých modelech to nic neříká. |

Další prameny nových karet: [automatické přehrávání zvuku](https://developer.chrome.com/blog/web-audio-autoplay), [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices), [omezení pohybu](https://web.dev/learn/accessibility/motion), [Blender 5.2, Python](https://developer.blender.org/docs/release_notes/5.2/python_api/), [stav RenderPipeline](https://discourse.panda3d.org/t/manual-on-renderpipeline/29631), [pokyny three.js pro jazykové modely](https://threejs.org/docs/llms.txt). Rozměry a hodnoty pro tisk v kartách `rozmery` a `tisk-3d` jsou obecné znalosti bez jednoho zdroje, výtisk je neověřil.

## Licence použitých součástí
| Součást | Verze | Licence |
|---|---|---|
| three.js | 0.187.0 | MIT |
| React Three Fiber, drei | 9.8.2, 10.7.9 | MIT |
| React | 19.3.1 | MIT |
| Babylon.js | 9.40.0 | Apache-2.0 |
| PlayCanvas | 2.25.0 | MIT |
| A-Frame | 1.8.0 | MIT |
| CesiumJS | 1.148.1 | Apache-2.0 |
| Panda3D, simplepbr | 1.10.16, 0.13.1 | BSD-3-Clause |
| glTF Transform | 4.5.1 | MIT |
| Blender | 4.2 a novější | GPL, instaluje si ho uživatel |

Ve `vendor/` jsou three.js, Babylon.js, PlayCanvas, A-Frame, CesiumJS a React s Fiberem a drei. Otisky jsou v `vendor/otisky.json`, licence vedle knihoven a v [NOTICE](../NOTICE). esbuild (0.28.2, MIT) a Panda3D v repozitáři nejsou, stáhne je `nastroje/knihovny.mjs`. glTF Transform modul nepoužívá, je jen doporučený. Tenhle přehled není právní rada.
