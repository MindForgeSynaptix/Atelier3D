---
id: zastarale-api
about: Co se ve starých návodech píše jinak než dnes, po enginech.
when: zastaralé, deprecated, starý návod, is not a constructor, is not a function, verze, migrace
long: true
---
# Zastaralé API

Soubor je vygenerovaný z `nastroje/zastarale-api.json` (`node nastroje/karty.mjs --zapis`). Ručně ho neupravuj.
Stejná pravidla hlídá `check_scene quick`. Nástroj `get_card` vrací jen část pro engine projektu.

## three.js
| Od verze | Co je špatně | Dnes |
|---|---|---|
| r125 | THREE.Geometry už neexistuje. | BufferGeometry a attributes.position (setXYZ, needsUpdate = true) |
| r144 | Názvy …BufferGeometry byly zrušené. | BoxGeometry, PlaneGeometry … (bez slova Buffer) |
| r152/r162 | Vlastnost encoding byla nahrazená. | texture.colorSpace = THREE.SRGBColorSpace; renderer.outputColorSpace je správně už sám |
| r148/r161 | Skripty bez modulů už se nevydávají. | import map: three → build/three.module.js, three/addons/ → examples/jsm/ |
| r180 | RGBELoader se jmenuje HDRLoader. | import { HDRLoader } from 'three/addons/loaders/HDRLoader.js' |
| r113 | THREE.Math se jmenuje MathUtils. | THREE.MathUtils.degToRad(…) |
| r123–r125 | Funkce ze starých návodů už neexistuje. | matrix.copy(m).invert(); applyMatrix4(); computeVertexNormals(); GLTFLoader |
| r155–r165 | Přepínač starých světel byl zrušen. Intenzity z návodů před r155 jsou jiné. | řádek smaž; směrové světlo 2–4, bodové a reflektor v kandelách (desítky až stovky) |
| r183 | Clock je zastaralý. | const timer = new THREE.Timer(); v cyklu timer.update(now); timer.getDelta(); timer.getElapsed() |
| r182 | PCFSoftShadowMap je zrušený. | PCFShadowMap (výchozí), je už měkký |
| r187 | Mapování CubeUV bylo odstraněné. | PMREMGenerator a scene.environment |
| r183 | PostProcessing se jmenuje RenderPipeline. | import { RenderPipeline } from 'three/webgpu' |
| r181 | Asynchronní varianty WebGPURenderer jsou zastaralé. | await renderer.init(); pak renderer.render() a renderer.compute() |
| r188 | Tenhle průchod v r188 zmizel (HBAOPass už v r160). | OutputPass místo GammaCorrection; zastínění přes balíček n8ao nebo GTAONode s WebGPURenderer |
| r188 | LightProbe přestal svítit. | scene.environment |
| r169 | TransformControls už není objekt scény. | scene.add(transformControls.getHelper()) |
| r163 | TextGeometry: parametr height se jmenuje depth. | { font, size, depth } |
| r187 | Vlastnost je rozdělená na dvě. | iridescenceThicknessMinimum a iridescenceThicknessMaximum |
| – | Funguje jen s balíčkovačem. | three/addons/… funguje všude |
| – | Nepevná verze three.js: scéna se časem sama rozbije. | three@0.187.0 |
| r187 | Rozsah duhové vrstvy má dvě samostatné vlastnosti. | iridescenceThicknessMinimum a iridescenceThicknessMaximum |
| r186 | SimplifyModifier.modify() vrací Promise. | await new SimplifyModifier().modify(geometry, count) |

## React Three Fiber
| Od verze | Co je špatně | Dnes |
|---|---|---|
| – | setState uvnitř useFrame překresluje React v každém snímku. | měň ref.current přímo; do stavu zapisuj jen při události |
| v9 | Typy prvků se ve verzi 9 přesunuly. | import type { ThreeElements } from '@react-three/fiber'; ThreeElements['group'] |
| v8 | Vlastnost Canvas z verze 7 a starší. | smaž ji, správa barev je zapnutá vždy |
| – | HTML značka uvnitř <Canvas>. | obal ji do <Html> z drei, nebo ji dej vedle Canvasu |

## Babylon.js
| Od verze | Co je špatně | Dnes |
|---|---|---|
| v5 | Staré továrny tvarů. | BABYLON.MeshBuilder.CreateBox('jmeno', { size: 1 }, scene) |
| v7 | Starší načítání se zpětným voláním. | await BABYLON.ImportMeshAsync(url, scene) nebo LoadAssetContainerAsync |

## PlayCanvas
| Od verze | Co je špatně | Dnes |
|---|---|---|
| v1.40 | Komponenta model je zastaralá. | addComponent('render', { type: 'box', material }) |
| v2 | Mapování tónů se přesunulo na kameru. | camera.addComponent('camera', { toneMapping: pc.TONEMAP_ACES }) |
| v2 | shininess (0–100) je zrušené. | material.gloss (0–1), pak material.update() |

## A-Frame
| Od verze | Co je špatně | Dnes |
|---|---|---|
| 1.5 | Vlastnost byla přejmenovaná. | xr-mode-ui="enabled: true" |
| – | Stará verze A-Frame. | aframe@1.8.0 |

## CesiumJS
| Od verze | Co je špatně | Dnes |
|---|---|---|
| 1.107 | Načítání přes readyPromise bylo odstraněné. | await …Async: baseLayer: ImageryLayer.fromProviderAsync(…), Terrain.fromWorldTerrain(), Model.fromGltfAsync(…), Cesium3DTileset.fromUrl(…) |
| – | Přístupový klíč zapsaný v kódu. | klíč patří uživateli do místního nastavení, nebo použij podklady bez účtu |

## Blender
| Od verze | Co je špatně | Dnes |
|---|---|---|
| 4.1 | Auto Smooth a calc_normals() byly zrušené. | at.smooth(o, 40), nebo ostré hrany e.smooth = False |
| 4.0 | Vstup Principled BSDF má nový název. | Specular IOR Level, Emission Color, Subsurface Weight, Transmission Weight, Coat Weight, Coat Roughness, Sheen Weight |
| 4.0–4.2 | Starý export a import byl odstraněný. | bpy.ops.wm.obj_export, wm.stl_export, wm.ply_export (a …_import) |
| 4.2/5.0 | Název EEVEE se liší: 4.2–4.5 BLENDER_EEVEE_NEXT, od 5.0 BLENDER_EEVEE. | at.EEVEE z pomocné knihovny |
| 5.0 | Přímý přístup ke křivkám akce v 5.0 zmizel. | obj.keyframe_insert(…); křivky přes bpy_extras.anim_utils.action_ensure_channelbag_for_slot (5.0+) |
| 4.0 | Vstupy skupiny uzlů se zakládají jinak. | group.interface.new_socket('Jméno', in_out='INPUT', socket_type='NodeSocketFloat') |
| 4.2–4.3 | Přepínač starého EEVEE už neexistuje. | záře v kompozitoru (Glare); odrazy: scene.eevee.use_raytracing |
| 5.0 | Modul bgl byl odstraněný. | modul gpu |
| 5.2 | Vstupy modifikátoru Geometry Nodes už nejsou vlastní vlastnosti. | do 5.1 modifier["Socket_2"] = 5.0, od 5.2 modifier.properties.inputs.Socket_2.value = 5.0; vyber podle bpy.app.version |
| 5.0 | Kompozitor má v 5.0 jiný vstup. | 4.2–4.5: scene.use_nodes = True a scene.node_tree; od 5.0 scene.compositing_node_group |
| 5.0 | Rychlý boolean se jmenuje FLOAT. | solver=at.BOOL_FAST, pro čistý výsledek 'EXACT' |
| 4.0 | Předání kontextu slovníkem bylo zrušené. | with bpy.context.temp_override(…): bpy.ops… |
| – | Skript pro model nemá sahat na systém ani na síť. | smaž to; soubory ukládej jen do at.out_dir() |

## Panda3D
| Od verze | Co je špatně | Dnes |
|---|---|---|
| – | Taková klávesa v Pandě není, hra ji neuslyší. | arrow_up, arrow_down, arrow_left, arrow_right; puštění má na konci -up (arrow_up-up) |
| 1.10 | Starý způsob spuštění. | class Game(ShowBase) a Game().run() |
| – | setShaderAuto() přepíše materiály ze simplepbr. | smaž setShaderAuto() |
