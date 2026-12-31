---
id: uv-a-peceni
about: UV rozbalení a pečení textur z podrobného modelu nebo ze světla do obrázků.
when: UV, unwrap, bake, pečení, normálová mapa, lightmap, texel, šev, procedurální materiál
engine: blender
---
# UV a pečení

**Proč:** web a hry nerozumí uzlům Blenderu (šum, vlny, přechody). Co není obrázek nebo číslo v Principled BSDF, to export do GLB ztratí. Pečení z toho udělá obrázky (R27, R28).

## Dva druhy pečení
| | PBR pečení | Pečení světla |
|---|---|---|
| Co je v obrázku | barva, drsnost, kov, normály, AO | hotový vzhled i se stíny |
| Scéna | světla se hýbou, předmět se používá víckrát | nehybný interiér, kulisa |
| Materiál ve three.js | `MeshStandardMaterial` | `MeshBasicMaterial`, bez světel |
| Nevýhoda | potřebuje světla za běhu | nic se nesmí pohnout |

Nejhezčí výsledek dá spojení: upečené prostředí + PBR postava v něm.

## Bez skriptu
`process_model action="bake" path="vaza.blend" triangles=1500 texture_size=1024` udělá z podrobného modelu jednoduchý s obrázky. Vlastní jednoduchý model: `path` je on, `high` podrobný. Záře a průhlednost se nepečou.

## Postup ve skriptu
1. `at.apply_all(o)`: měřítko a modifikátory. Bez toho jsou UV ostrůvky různě velké.
2. `at.clean(o)`: sloučit body, normály ven. Smazat plochy, které nikdy nikdo neuvidí.
3. `at.unwrap(low, margin=0.012)`: nic se nesmí překrývat.
4. Podrobný model na **stejném místě** jako jednoduchý.
5. `at.bake(low, high=[...], size=1024, cage=0.03)`.
6. `check_model` a náhled. Teprve pak export.

Vzor celého postupu: `sablony/blender/sud.py` (11 496 → 728 trojúhelníků).

## Hodnoty
| Věc | Hodnota |
|---|---|
| Rozlišení | drobnost 512, předmět 1024, hlavní objekt 2048, místnost 4096 |
| Okraj (margin) | 8 px pro 1K, 16 px pro 2K a 4K, při prosakování 24 |
| Vzorky | barva a normály 1–4, AO 16–64, světlo 256–1024 |
| Klec (cage) | o trochu víc než největší vzdálenost obou modelů, obvykle 1–5 % velikosti |
| Zkouška | nejdřív 512 px a málo vzorků, plné rozlišení až nakonec |

## Chyby a léčba
| Vidíš | Příčina | Oprava |
|---|---|---|
| černé skvrny v normálách | klec je malá, paprsek netrefil | zvětši `cage` o polovinu |
| cizí tvary v textuře | klec je velká, trefila sousední díl | zmenši ji, nebo peč díly zvlášť |
| tenké čáry na švech | malý okraj | větší `margin` |
| hranaté přechody v normálách | jednoduchý model je hranatě stínovaný | `at.smooth(low, 50)` |
| kovová barva je černá | pečení „Diffuse“ kov nezná | peč přes vyzařování, `at.bake` to dělá |
| pečení hlásí chybu bez obrázku | aktivní uzel není obrázek | `at.bake` ho nastaví |
| model svítí dvakrát | upečené světlo + Principled + světla | Background nebo Emission, případně `MeshBasicMaterial` |

Po změně geometrie se musí péct znovu. Po změně barvy stačí upéct jen barvu, UV přitom neměň. Pečení světla odšumuj až na konci celý obrázek, ne po objektech (R27).
