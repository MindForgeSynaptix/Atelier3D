---
id: cesium
about: CesiumJS bez účtu: souřadnice, vrstvy, modely na zeměkouli, výkon.
when: cesium, ceium, mapa, zeměkoule, glóbus, GPS, souřadnice, terén, let, družice, 3D tiles
engine: cesium
---
# CesiumJS 1.148

Začni `start_project engine="cesium"`. Běží **bez účtu a bez klíče**: podklad Natural Earth II je součástí knihovny.

## Tři věci, které se pletou nejčastěji
1. **Nejdřív délka, pak šířka:** `Cartesian3.fromDegrees(14.42, 50.09, výška)`. Mapy píšou pořadí opačně.
2. **Poloha je od středu Země** v metrech. Nikdy ji nepočítej ručně, vždy přes `fromDegrees`.
3. **Svítí skutečné slunce.** V noci je model černý. Nastav čas: `viewer.clock.currentTime = Cesium.JulianDate.fromIso8601('2026-06-21T10:30:00Z')`.

## Kostra
```js
window.CESIUM_BASE_URL = './vendor/cesium/Build/Cesium/';   // PŘED načtením knihovny, jinak chybí obrázky a pracovní vlákna
const viewer = new Cesium.Viewer('globus', {
  baseLayer: Cesium.ImageryLayer.fromProviderAsync(Cesium.TileMapServiceImageryProvider.fromUrl(Cesium.buildModuleUrl('Assets/Textures/NaturalEarthII'))),
  baseLayerPicker: false, geocoder: false, animation: false, timeline: false });
```

## Co čím
| Záměr | Použij |
|---|---|
| bod, popisek, čára, plocha, válec | `viewer.entities.add({ position, label / polyline / polygon / cylinder })` |
| model GLB na místě | `Cesium.Model.fromGltfAsync({ url, modelMatrix: Transforms.eastNorthUpToFixedFrame(poloha) })` |
| pohyb po trase | `SampledPositionProperty` + hodiny |
| tisíce bodů | `PointPrimitiveCollection`, ne entity |
| přílet kamery | `viewer.camera.flyTo({ destination, orientation: { heading, pitch, roll } })` v radiánech |
| data GeoJSON | `Cesium.GeoJsonDataSource.load(url, { clampToGround: true })` |
| skutečné budovy | 3D Tiles; Google a Cesium ion chtějí klíč uživatele |

## Data
- **Bez klíče:** Natural Earth II (hrubé, vidět od výšky asi 100 km), vlastní obrázek přes `SingleTileImageryProvider`.
- **OpenStreetMap:** jen na běžné prohlížení, viditelné uvedení zdroje, žádné hromadné stahování. Pro offline použití se nehodí.
- **Cesium ion** (satelit, terén, budovy) potřebuje účet a klíč. Založí si ho uživatel a klíč vloží sám. Do projektu ho nezapisuj.

## Výkon a kontrola
- `viewer.scene.requestRenderMode = true` kreslí jen při změně, šetří grafiku.
- Uvedení zdrojů v rohu nech viditelné, vyžaduje ho licence dat.
- Na malou scénu bez skutečné polohy je Cesium zbytečně velké (knihovna má 23 MB). Vezmi three.js.
