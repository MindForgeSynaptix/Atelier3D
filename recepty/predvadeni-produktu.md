---
id: predvadeni-produktu
about: Výrobek na webu: studio, změna barev, natáčení, posun stránky, telefon.
when: produkt, výrobek, konfigurátor, e-shop, prezentace, auto, lak, studio, landing page, scroll
---
# Předvádění výrobku

Klid kolem, jeden předmět, tři měkká světla, jemný stín. Pozadí o kus tmavší nebo světlejší než výrobek.

```js main.js
scene.background = new THREE.Color('#c3c9cd'); renderer.toneMappingExposure = 0.9; sun.intensity = 1.6; scene.environmentIntensity = 0.75;
const paint = new THREE.MeshPhysicalMaterial({ color: '#8c1d2b', metalness: 0.9, roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.08 }); // autolak
const chrome = new THREE.MeshStandardMaterial({ color: '#d5d8da', metalness: 1, roughness: 0.12 }), rubber = new THREE.MeshStandardMaterial({ color: '#202124', roughness: 0.85 });

const lathe = (pts, mat, name) => { const o = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 96), mat); o.name = name; o.castShadow = o.receiveShadow = true; return o; };
const product = new THREE.Group(); product.name = 'termoska'; scene.add(product);
product.add(lathe([[0, 0], [0.36, 0], [0.4, 0.03], [0.4, 0.1]], rubber, 'podstavec'),
  lathe([[0.4, 0.09], [0.42, 0.13], [0.42, 1.5], [0.4, 1.6], [0.31, 1.74], [0.3, 1.8]], paint, 'telo'),
  lathe([[0.3, 1.79], [0.325, 1.8], [0.325, 1.85], [0.3, 1.86]], chrome, 'krouzek'),
  lathe([[0.3, 1.85], [0.3, 2.08], [0.27, 2.12], [0, 2.12]], rubber, 'vicko'));

const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#aeb4b8', roughness: 0.6 })); floor.receiveShadow = true; floor.name = 'podlaha'; scene.add(floor);
scene.fog = new THREE.Fog('#c3c9cd', 7, 18); // podlaha splyne s pozadím, není vidět okraj

// Barvy: plynulý přechod, ne skok
const target = paint.color.clone(), bar = document.createElement('div'); bar.style.cssText = 'position:fixed;bottom:24px;left:50%;translate:-50% 0;display:flex;gap:12px';
for (const [name, color] of [['Vínová', '#8c1d2b'], ['Petrolejová', '#0f5560'], ['Písková', '#b59a6d']]) {
  const b = document.createElement('button'); b.title = name; b.ariaLabel = name; b.style.cssText = `width:44px;height:44px;border-radius:50%;border:3px solid #fff;background:${color};cursor:pointer`; b.onclick = () => target.set(color); bar.append(b);
}
document.body.append(bar);

// Záběr: na úzkém telefonu se kamera oddálí, aby se výrobek vešel na šířku
const fit = () => { const narrow = Math.max(1, 0.9 / camera.aspect); camera.position.set(1.9, 1.75, 4.2).multiplyScalar(narrow); controls.target.set(0, 1.05, 0); };
fit(); addEventListener('resize', fit);
Object.assign(controls, { enablePan: false, minDistance: 3, maxDistance: 9, maxPolarAngle: Math.PI * 0.52, autoRotate: !matchMedia('(prefers-reduced-motion: reduce)').matches, autoRotateSpeed: 0.8 });
controls.addEventListener('start', () => { controls.autoRotate = false; }); // uživatel převzal ovládání
updates.push((t, dt) => paint.color.lerp(target, 1 - Math.exp(-6 * dt)));
```

## Rady
- **Lak** potřebuje co odrážet. Nejhezčí odlesk dají dlouhé úzké plochy světla (zářivky nad výrobkem).
- Odlesk veď po hraně výrobku. Otáčej prostředím (`scene.environmentRotation.y`), ne výrobkem.
- Výměna dílů: všechny varianty v jednom GLB a přepínat `visible`. Vzor stolu je v přepisu R07, postavy v R08.
- Posun stránkou: plátno `position: fixed`, průběh `scrollY / (výška − okno)`, kamera se k cíli přibližuje plynule. Text zůstává v HTML kvůli čtečkám a vyhledávačům.
- Tlačítka aspoň 44 px, popis v `aria-label`, animace vypnout při `prefers-reduced-motion`.
- Než se model načte, ukaž obrázek výrobku, ne prázdné plátno.
