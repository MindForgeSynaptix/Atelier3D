---
id: aframe
about: A-Frame 1.8: 3D a VR v HTML, komponenty, ovládání.
when: aframe, a-frame, a-scene, VR, virtuální realita, WebXR, headset
engine: aframe
---
# A-Frame 1.8

Začni `start_project engine="aframe"`. Scéna je HTML, uvnitř běží three.js, proto funguje plný audit.

```html
<a-scene background="color: #c9d6df" renderer="toneMapping: ACESFilmic">
  <a-assets><a-asset-item id="sud" src="./assets/sud.glb"></a-asset-item></a-assets>
  <a-entity light="type: directional; intensity: 3; castShadow: true" position="4 7 3"></a-entity>
  <a-entity light="type: hemisphere; color: #dce8f2; groundColor: #7a6f60; intensity: 1"></a-entity>
  <a-plane rotation="-90 0 0" width="30" height="30" color="#8f8a80" shadow="receive: true"></a-plane>
  <a-entity gltf-model="#sud" position="0 0 -3" shadow></a-entity>
  <a-entity id="hrac"><a-camera position="0 1.6 0"></a-camera></a-entity>
</a-scene>
```

## Pravidla
- Vlastní světla nahradí výchozí. Stačí přidat jedno a výchozí zmizí.
- Úhly jsou ve **stupních**, míry v metrech, dopředu je −Z.
- Kameru **nikdy neposouvej přímo**, ve VR ji ovládá hlava. Posouvej obalovou entitu (`#hrac`).
- Vlastní chování = komponenta registrovaná **před** `<a-scene>`:
```js
AFRAME.registerComponent('otaceni', { schema: { rychlost: { default: 20 } },
  tick(t, dt) { this.el.object3D.rotation.y += AFRAME.THREE.MathUtils.degToRad(this.data.rychlost) * dt / 1000; } });
```
- V `tick` měň `object3D`, ne `setAttribute`. Druhá cesta je mnohem pomalejší.
- Čas v `tick` je v **milisekundách**.
- Používej `AFRAME.THREE`, nenačítej druhou kopii three.js.
- Doplňky od komunity často stojí na staré verzi. Ověř, že podporují 1.8.

## VR
- Tlačítko pro vstup přidá A-Frame samo. Headset potřebuje **HTTPS** nebo localhost.
- 72–90 snímků za sekundu a **dvě oči**: počítej s polovinou trojúhelníků a do 100 vykreslení.
- Hráče neotáčej ani nezrychluj plynule, je z toho nevolno. Přesun skokem (teleport), otáčení po 30°.
- Texty aspoň 2 m daleko, výška písma nejméně 4 cm na 2 metry.
- Ovladače: `<a-entity laser-controls="hand: right" raycaster="objects: .klik"></a-entity>` a na předmětech `class="klik"`.

VR režim s brýlemi není vyzkoušený, šablona běžela jen na obrazovce.
