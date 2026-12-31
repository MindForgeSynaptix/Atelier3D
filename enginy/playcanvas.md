---
id: playcanvas
about: PlayCanvas 2: entity a komponenty, materiály, stíny, skripty.
when: playcanvas, pc.Entity, pc.Application, lehká webová hra
engine: playcanvas
---
# PlayCanvas 2.25

Začni `start_project engine="playcanvas"`. Používá se samotný engine bez jejich webového editoru, účet není potřeba.

**Myšlenka:** `Entity` je prázdný uzel. Schopnosti dostane komponentami `camera`, `light`, `render`, `script`, `sound`, `collision`, `rigidbody`.

```js
const box = new pc.Entity('bedna');
box.addComponent('render', { type: 'box', castShadows: true, receiveShadows: true });
const mat = new pc.StandardMaterial();
mat.useMetalness = true; mat.metalness = 0; mat.gloss = 0.2;      // gloss = 1 − drsnost
mat.diffuse = new pc.Color().fromString('#8a5a34'); mat.update();   // bez update() se nic nezmění
box.render.meshInstances[0].material = mat;
box.setPosition(0, 0.5, 0); app.root.addChild(box);
app.on('update', (dt) => box.rotate(0, 30 * dt, 0));                // dt v sekundách, úhly ve stupních
```

## Na čem se to láme (ověřeno v šabloně)
- `material.update()` po každé změně materiálu.
- **Lesk je opačně než drsnost:** `gloss = 1 - roughness`.
- Úhly jsou ve **stupních**, ne v radiánech.
- Mapování tónů se nastavuje **na kameře** (`toneMapping: pc.TONEMAP_ACES`), ne na scéně.
- Odrazy dává `app.scene.envAtlas`. Šablona ho vyrobí z nakresleného obrázku přes `pc.EnvLighting`.
- Stíny: `shadowDistance` drž malé (10–40 m), jinak jsou rozmazané.
- Hra začne až po `app.start()`.
- Směrové světlo svítí ve směru **−Y** entity. Natáčí se přes `setEulerAngles`.

## Načtení modelu
```js
const asset = new pc.Asset('sud', 'container', { url: './assets/sud.glb' });
app.assets.add(asset); app.assets.load(asset);
await new Promise((ok, no) => { asset.ready(ok); asset.once('error', (e) => no(new Error('NOT_LOADED: ' + e))); });
app.root.addChild(asset.resource.instantiateRenderEntity({ castShadows: true }));
```

## Skripty
```js
class Spin extends pc.Script { static scriptName = 'spin'; speed = 30; update(dt) { this.entity.rotate(0, this.speed * dt, 0); } }
app.root.findByName('bedna').addComponent('script').create(Spin, { properties: { speed: 60 } });
```
Starší zápis `pc.createScript` v návodech ještě uvidíš, pro nový kód použij třídu.

## Kontrola
`check_scene` měří totéž co u three.js: usazení, světlo, stíny, odrazy, kameru i pohyb. Pojmenuj každou entitu, jinak zpráva neřekne, která se vznáší. Co je ve vzduchu schválně, označ `entity.tags.add('float')`, oblohu a pomůcky `'helper'`.
