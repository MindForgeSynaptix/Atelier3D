---
id: vr-galerie
about: Galerie v prohlížeči i s brýlemi: sál, obrazy, světla, popisky na kliknutí.
when: VR, galerie, výstava, muzeum, virtuální prohlídka, aframe, brýle, quest
engine: aframe
---
# Galerie ve VR

```html index.html
<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Galerie</title><script src="./vendor/aframe/dist/aframe-v1.8.0.min.js"></script>
<script>
// Obraz: vytvoří plátno z kódu, rám, světlo a popisek. Vlastní obrázek: obraz="src: ./assets/foto.jpg; nazev: Moře"
AFRAME.registerComponent('obraz', { schema: { nazev: {}, src: {}, barvy: { default: '#2f6f7e,#e8d9b5,#c8452f' }, semeno: { default: 1 } },
  init() {
    const el = this.el, add = (tag, attrs, parent = el) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); parent.appendChild(e); return e; };
    add('a-box', { width: 1.72, height: 1.22, depth: 0.05, position: '0 0 0.025', color: '#2a2723', roughness: 0.5, shadow: '' });
    const pic = add('a-plane', { width: 1.6, height: 1.1, position: '0 0 0.056', material: 'roughness: 0.9', class: 'klik' });
    if (this.data.src) pic.setAttribute('material', 'src', this.data.src); else pic.addEventListener('loaded', () => { const m = pic.getObject3D('mesh').material; m.map = this.paint(); m.needsUpdate = true; });
    const card = add('a-entity', { position: '0 -0.95 0.05', visible: false }); add('a-plane', { width: 1.3, height: 0.24, color: '#f4efe5' }, card);
    add('a-text', { value: this.data.nazev, align: 'center', color: '#23262b', width: 3.4, position: '0 0 0.01', negate: false, font: 'mozillavr' }, card);
    pic.addEventListener('click', () => card.setAttribute('visible', !card.getAttribute('visible')));
    const spot = add('a-entity', { light: 'type: spot; angle: 32; penumbra: 0.7; intensity: 9; distance: 6; color: #fff1da', position: '0 1.5 1.9' }), aim = add('a-entity', { position: '0 0 0' }); spot.addEventListener('loaded', () => { const l = spot.getObject3D('light'); l.target = aim.object3D; });
  },
  paint() {
    const T = AFRAME.THREE, c = Object.assign(document.createElement('canvas'), { width: 800, height: 550 }), g = c.getContext('2d'), col = this.data.barvy.split(','); let s = this.data.semeno * 7919; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = col[1]; g.fillRect(0, 0, 800, 550); for (let i = 0; i < 16; i++) { g.fillStyle = col[i % 3]; g.globalAlpha = 0.35 + r() * 0.5; g.beginPath(); r() < 0.5 ? g.arc(r() * 800, r() * 550, 30 + r() * 130, 0, 7) : g.rect(r() * 700, r() * 480, 40 + r() * 260, 14 + r() * 120); g.fill(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  } });
AFRAME.registerComponent('hlaseni', { init() { this.el.addEventListener('loaded', () => setTimeout(() => { const s = this.el; window.__atelier = { ready: true, engine: 'three', THREE: AFRAME.THREE, scene: s.object3D, camera: s.camera, renderer: s.renderer }; }, 1500)); } });
</script></head><body>
<a-scene hlaseni background="color: #1c1d20" renderer="toneMapping: ACESFilmic; exposure: 1" reflection="" shadow="type: pcf" cursor="rayOrigin: mouse" raycaster="objects: .klik">
  <a-box id="podlaha" position="0 -0.05 0" width="9" height="0.1" depth="7" color="#7d6a55" roughness="0.55" shadow="receive: true"></a-box>
  <a-box position="0 1.75 -3.55" width="9" height="3.5" depth="0.1" color="#ded8cc" roughness="0.95"></a-box><a-box position="-4.55 1.75 0" width="0.1" height="3.5" depth="7" color="#d6cfc2" roughness="0.95"></a-box><a-box position="4.55 1.75 0" width="0.1" height="3.5" depth="7" color="#d6cfc2" roughness="0.95"></a-box>
  <a-entity obraz="nazev: Pobrezi; semeno: 3" position="-2.6 1.65 -3.5"></a-entity><a-entity obraz="nazev: Podzim; semeno: 5; barvy: #5b4a32,#d9a441,#8c3f2a" position="0 1.65 -3.5"></a-entity><a-entity obraz="nazev: Noc; semeno: 8; barvy: #141a2a,#5d6680,#ffcf87" position="2.6 1.65 -3.5"></a-entity>
  <a-box id="lavice" position="0 0.225 0.2" width="1.8" height="0.45" depth="0.45" color="#4a3a2c" roughness="0.7" shadow></a-box>
  <a-entity light="type: hemisphere; color: #fff6ea; groundColor: #6d5f50; intensity: 1.1"></a-entity><a-entity light="type: directional; intensity: 0.8; castShadow: true; shadowCameraLeft: -5; shadowCameraRight: 5; shadowCameraTop: 5; shadowCameraBottom: -5" position="2 5 4"></a-entity>
  <a-entity id="hrac" position="0 0 3.2"><a-camera position="0 1.6 0"></a-camera><a-entity laser-controls="hand: right" raycaster="objects: .klik"></a-entity></a-entity>
</a-scene></body></html>
```

## Rady
- Obrazy ve výšce očí: střed 1,6 m, mezi nimi aspoň 0,8 m, uličky 1,5 m.
- Písmo A-Frame neumí českou diakritiku. Popisky s háčky nakresli na plátno jako obraz, nebo je dej do HTML.
- Bodové světlo na každý obraz je drahé. Nad šest obrazů světlo upeč nebo ho namaluj do textury stěny.
- Pohyb ve VR řeš skokem na místo. Plynulá chůze dělá části lidí nevolno.
