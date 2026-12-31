---
id: textury-a-detaily
about: Mapy, opakování, barevný prostor, kreslené textury z kódu a detaily, které prodávají měřítko.
when: textura, normal map, bump, parallax, atlas, displacement, opakování, detail, vzor, anisotropy, colorSpace, realističnost
---
# Textury a detaily

## Mapy a co znamenají
| Mapa | Obsah | Barevný prostor |
|---|---|---|
| `map` | barva **bez** stínů a odlesků | sRGB |
| `emissiveMap` | co svítí | sRGB |
| `normalMap` | drobné nerovnosti, fialový obrázek | žádný |
| `roughnessMap`, `metalnessMap` | drsnost v zeleném, kov v modrém kanálu | žádný |
| `aoMap` | zastínění koutů, červený kanál | žádný |
| `displacementMap` | skutečný posun, potřebuje hodně dílků | žádný |

```js
const load = (file, color) => { const t = loader.load(file); if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); t.anisotropy = 8; return t; };
```
- Špatný barevný prostor = vybledlé barvy, nebo nesmyslné světlo (`COLORSPACE`).
- **Opakování nastav stejně na všech mapách** jednoho materiálu (Z17).
- `anisotropy` 8 zaostří podlahu v dálce (Z14).
- Normálová mapa z OpenGL a DirectX se liší zeleným kanálem. Když jsou hrby vyduté naopak, `normalScale.y = -1`.
- Posun podle mapy se na webu většinou nevyplatí, vezmi normálovou mapu (R10).
- Hloubka bez trojúhelníků (cihly, spáry): `bumpMap` nebo normálová mapa. Posun obrazu podle úhlu (parallax) three.js hotový nemá, u webu se obejdeš bez něj.
- Do Blenderu a jiných enginů: `make_texture kind="brick" color="#9c4a36" color2="#d8d4c8"` uloží barvu, drsnost a normálu bez švu. Ve three.js stačí `surface(…)`.
- Atlas: víc malých obrázků v jednom, `uv` posunuté na výřez, okolo každého 4 body okraje, jinak prosvítá soused.
- Velikost: opakovaný povrch 1K, hlavní objekt 2K. Formát WebP nebo KTX2.

## Textura z kódu
Nic se nestahuje a vzor sedí na míru. Příklady ve stavebnici: okna města (`parts/city.js`), obláček kouře (`parts/smoke.js`).
```js
const c = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }), g = c.getContext('2d');
// … kreslení g.fillRect, přechody, tečky se semínkem …
const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
```
Aby se vzor opakoval bez švu, co přesahuje pravý okraj, nakresli znovu vlevo; totéž nahoře a dole.

Pixelové textury: `magFilter = THREE.NearestFilter`, jinak se rozmažou (M03).

## Detaily, které dělají rozdíl
1. **Měřítko:** dveře, okna, schody, zábradlí, klika. Bez nich není poznat, jestli je dům velký.
2. **Hrany:** zkosení a světlejší ošoupání na hranách.
3. **Styk se zemí:** kámen, tráva nebo hlína u paty, předmět mírně zapuštěný.
4. **Kouty:** tmavší spáry (AO), prach a mech dole.
5. **Nepravidelnost:** velikost ±20 %, natočení, odstín ±5 %, občas kus chybí.
6. **Shluky:** věci v přírodě nejsou rovnoměrně. Dělej skupiny po 3 a 5 a mezi nimi volno.
7. **Příběh:** pootevřené dveře, opřený žebřík, světlo v okně.

Detail patří tam, kam se člověk dívá: u hlavního objektu 70 % času, v pozadí skoro nic.
