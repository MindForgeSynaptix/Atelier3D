---
id: babylonjs
about: Babylon.js 9: kostra, materiály, stíny, fyzika, rozdíly proti three.js.
when: babylon, babylonjs, BABYLON, havok, ArcRotateCamera
engine: babylonjs
---
# Babylon.js 9.40

Začni `start_project engine="babylon"`. Hodí se na větší hry: má v sobě rozhraní, částice, kolize, inspektor i navigaci.

```js
const engine = new BABYLON.Engine(canvas, true), scene = new BABYLON.Scene(engine);
scene.useRightHandedSystem = true;                       // osy jako glTF a three.js
const camera = new BABYLON.ArcRotateCamera('kamera', 1, 1.2, 5, BABYLON.Vector3.Zero(), scene);
camera.attachControl(canvas, true);
const box = BABYLON.MeshBuilder.CreateBox('bedna', { size: 1 }, scene); box.position.y = 0.5;
const mat = new BABYLON.PBRMetallicRoughnessMaterial('drevo', scene);
mat.baseColor = BABYLON.Color3.FromHexString('#8a5a34').toLinearSpace(); mat.metallic = 0; mat.roughness = 0.8; box.material = mat;
engine.runRenderLoop(() => scene.render()); addEventListener('resize', () => engine.resize());
```

## Na čem se to láme (ověřeno v šabloně)
- **Stíny se neukážou**, dokud světlo nezná rozsah: `sun.autoUpdateExtends = true; sun.shadowMinZ = 0; sun.shadowMaxZ = 30`. A předmět musí být v `shadows.addShadowCaster(mesh)`.
- **Kov je černý** bez `scene.environmentTexture`. Šablona si oblohu kreslí sama, nic nestahuje.
- Barvy z hexa u PBR převeď `.toLinearSpace()`, jinak jsou vybledlé.
- Výchozí osy jsou levotočivé. Bez `useRightHandedSystem` se modely zrcadlí.
- Model s kořenem z GLB má otočení jako kvaternion. Nejdřív nastav `root.rotation = new BABYLON.Vector3(0, a, 0)`, pak úhly fungují.

## Rozdíly proti three.js
| three.js | Babylon.js |
|---|---|
| `scene.add(mesh)` | předá se `scene` při vytvoření |
| `new Mesh(geo, mat)` | `MeshBuilder.CreateBox(...)`, pak `mesh.material` |
| `mesh.visible` | `mesh.setEnabled(false)` |
| `InstancedMesh` | `mesh.createInstance()`, pro tisíce `thinInstanceAdd(matice)` |
| `Raycaster` | `scene.pick(x, y)` nebo `mesh.actionManager` |
| `setAnimationLoop` | `scene.onBeforeRenderObservable.add(...)`, čas `engine.getDeltaTime()` v ms |
| `dispose` zvlášť | `mesh.dispose(false, true)` i s materiálem |

## Fyzika
Havok se načítá zvlášť (`@babylonjs/havok`, soubor WASM):
```js
const plugin = new BABYLON.HavokPlugin(true, await HavokPhysics());
scene.enablePhysics(new BABYLON.Vector3(0, -9.81, 0), plugin);
new BABYLON.PhysicsAggregate(box, BABYLON.PhysicsShapeType.BOX, { mass: 1, restitution: 0.3 }, scene);
```
Modul ji zatím nepřibaluje a v šabloně není vyzkoušená.

## Nástroje
`scene.debugLayer.show()` otevře inspektor, stahuje ho ale z internetu. Na načítání použij `await scene.whenReadyAsync()`.

`check_scene` měří totéž co u three.js: usazení, světlo, stíny, odrazy, kameru i pohyb. Co je ve vzduchu schválně, označ `mesh.metadata = { float: true }`, oblohu a pomůcky `{ helper: true }`. Kameru předej v `window.__atelier.camera`.
