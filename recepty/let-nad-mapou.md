---
id: let-nad-mapou
about: Zeměkoule bez účtu: města, letová trasa s letadlem, přílet kamery.
when: mapa, zeměkoule, let, trasa, města, cesta, geografie, vizualizace dat na mapě
engine: cesium
---
# Let nad mapou

```html index.html
<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Let Praha – Reykjavík</title>
<style>html,body,#globus{margin:0;height:100%;overflow:hidden}</style>
<script>window.CESIUM_BASE_URL = './vendor/cesium/Build/Cesium/';</script><script src="./vendor/cesium/Build/Cesium/Cesium.js"></script><link rel="stylesheet" href="./vendor/cesium/Build/Cesium/Widgets/widgets.css"></head>
<body><div id="globus"></div><script type="module">
const C = Cesium; C.Ion.defaultAccessToken = undefined;
const viewer = new C.Viewer('globus', { baseLayer: C.ImageryLayer.fromProviderAsync(C.TileMapServiceImageryProvider.fromUrl(C.buildModuleUrl('Assets/Textures/NaturalEarthII'))),
  baseLayerPicker: false, geocoder: false, animation: false, timeline: false, homeButton: false, sceneModePicker: false, navigationHelpButton: false, infoBox: false, selectionIndicator: false });
const { scene, camera, clock } = viewer, start = C.JulianDate.fromIso8601('2026-06-21T10:00:00Z');

const places = { Praha: [14.42, 50.09], Amsterdam: [4.9, 52.37], Edinburgh: [-3.19, 55.95], Reykjavík: [-21.94, 64.15] }; // vždy délka, šířka
for (const [name, [lon, lat]] of Object.entries(places)) viewer.entities.add({ position: C.Cartesian3.fromDegrees(lon, lat, 2000),
  point: { pixelSize: 11, color: C.Color.fromCssColorString('#ffc45c'), outlineColor: C.Color.fromCssColorString('#3b2a10'), outlineWidth: 2 },
  label: { text: name, font: '600 18px system-ui', style: C.LabelStyle.FILL_AND_OUTLINE, outlineWidth: 4, outlineColor: C.Color.fromCssColorString('#14202e'), pixelOffset: new C.Cartesian2(0, -22) } });

// Trasa: mezi městy po nejkratší cestě, uprostřed úseku nejvýš
const route = new C.SampledPositionProperty(), line = [], stops = Object.values(places).map(([a, b]) => C.Cartographic.fromDegrees(a, b)); let time = 0;
for (let i = 0; i < stops.length - 1; i++) { const g = new C.EllipsoidGeodesic(stops[i], stops[i + 1]);
  for (let k = 0; k <= 30; k++) { if (i && !k) continue; const p = g.interpolateUsingFraction(k / 30), pos = C.Cartesian3.fromRadians(p.longitude, p.latitude, 12000 + Math.sin(Math.PI * k / 30) * 130000); route.addSample(C.JulianDate.addSeconds(start, time++, new C.JulianDate()), pos); line.push(pos); } }
route.setInterpolationOptions({ interpolationDegree: 2, interpolationAlgorithm: C.LagrangePolynomialApproximation });

viewer.entities.add({ polyline: { positions: line, width: 4, arcType: C.ArcType.NONE, material: new C.PolylineGlowMaterialProperty({ color: C.Color.fromCssColorString('#ff7a3d'), glowPower: 0.25 }) } });
const plane = viewer.entities.add({ position: route, orientation: new C.VelocityOrientationProperty(route), // natočí se po směru letu
  box: { dimensions: new C.Cartesian3(130000, 26000, 16000), material: C.Color.WHITE } }); // místo kvádru: model: { uri: './assets/letadlo.glb', minimumPixelSize: 64 }

Object.assign(clock, { startTime: start, currentTime: C.JulianDate.addSeconds(start, 38, new C.JulianDate()), stopTime: C.JulianDate.addSeconds(start, time - 1, new C.JulianDate()), clockRange: C.ClockRange.LOOP_STOP, multiplier: 2, shouldAnimate: true });
scene.globe.enableLighting = false;
camera.setView({ destination: C.Cartesian3.fromDegrees(-2, 30, 3200000), orientation: { heading: 0, pitch: C.Math.toRadians(-52), roll: 0 } });
const off = scene.postRender.addEventListener(() => { if (!scene.globe.tilesLoaded) return; off(); window.__atelier = { ready: true, engine: 'cesium ' + C.VERSION, viewer, stats: () => ({ size: ['zeměkoule'] }), setView: () => {} }; });
</script></body></html>
```

## Rady
- Přílet k místu: `camera.flyTo({ destination: Cartesian3.fromDegrees(lon, lat, výška), duration: 3 })`. Sledování letadla: `viewer.trackedEntity = plane`.
- `EllipsoidGeodesic` dá nejkratší cestu po zemi. Přímka mezi body by šla skrz zeměkouli.
- Data: hodnotu ukaž výškou sloupce, ne jen barvou, a přidej legendu.
- Vlastní mapa jako obrázek: `SingleTileImageryProvider.fromUrl('./assets/mapa.jpg')`, poměr stran 2 : 1.
