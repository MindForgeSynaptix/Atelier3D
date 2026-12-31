---
id: geometrie-a-mesh
about: Jak stavět tvary, topologie, počty trojúhelníků, normály, hrany.
when: geometrie, mesh, topologie, polygon, vertex, boolean, bevel, tvar, modelování
---
# Geometrie a mesh

## Jak tvar vzniká
| Tvar předmětu | Postup | three.js | Blender |
|---|---|---|---|
| kulatý podle osy (sud, váza, věž, kolo) | obrys otočený kolem osy | `LatheGeometry` | `at.lathe` |
| stejný průřez (zeď, písmeno, profil) | vytažení | `ExtrudeGeometry` | Solidify, extrude |
| podél křivky (kabel, potrubí, zábradlí) | tažení | `TubeGeometry` | křivka s bevel |
| hranatý (dům, nábytek) | kvádry a sražené hrany | `BoxGeometry`, `RoundedBoxGeometry` | kvádr + `at.bevel` |
| organický (kámen, tělo) | posun bodů šumem | `IcosahedronGeometry` + posun | sculpting, remesh, displace |
| krajina | výšková mapa | `PlaneGeometry` + výška | displace |

Nejdřív obrys (silueta), pak plochy, nakonec drobnosti. Předmět musí být poznat i jako černý stín.

## Počty trojúhelníků
| Věc | Web, telefon | Web, počítač | Obrázek z Blenderu |
|---|---|---|---|
| drobnost v pozadí | 50–300 | do 1 000 | bez omezení |
| předmět | 300–2 000 | 2–10 tisíc | bez omezení |
| hlavní objekt, postava | 5–15 tisíc | 20–60 tisíc | bez omezení |
| celá scéna | do 300 tisíc | do 1 milionu | paměť |

Válec: 12 stran v dálce, 24–32 běžně, 48–64 zblízka. Tenká tyč do 2,5 cm stačí s 10–14. Víc bodů patří na obrys a tam, kde se tvar ohýbá, ne na rovné plochy.

**Co se vyplatí modelovat:** jeden bod obrazu má u předmětu asi `2 * d * tan(fov / 2) / výška obrazu` metrů. Detail pod 1 bod jen bliká, 3–10 bodů stačí nakreslit, nad 10 bodů má být skutečný tvar.

## Pravidla
- **Čtyřúhelníky** pro vše, co se bude ohýbat, vyhlazovat nebo sochat. U pevných věcí nevadí trojúhelníky.
- **Uzavřený tvar:** každá hrana patří dvěma plochám. Jinak selže boolean, tisk i pečení.
- **Normály ven.** Díra nebo černé místo = obrácená normála (`FLIPPED_NORMALS`).
- **Sražené hrany** 0,5–2 % velikosti. Ostrá hrana ve skutečnosti neexistuje a nechytá světlo. Kování 2 mm, deska a police 4 mm, trám a kámen 7–13 mm, čalounění 4–5 cm. Stejný poloměr na všem smaže měřítko.
- **Hladké a hranaté stínování:** hladké na oblinách, hrany nad 40° nech ostré. Osmiboký válec má mezi stranami 45°, proto při tomhle prahu zhranatí: přidej strany, nebo zvedni práh nad 360 / počet stran. Hranaté všude je styl low-poly, musí být záměr.
- **Použij měřítko** (`apply_all`) před zkosením, UV, pečením a exportem (R27).
- **Počátek dole uprostřed**, ať se předmět snadno posadí na zem.
- **Boolean** nech na konec, potom `clean`. V Blenderu řešič `EXACT`.
- **Rozměr, který sdílí dva díly, zapiš jednou** a oba z něj počítej. Dvakrát opsané číslo se po první změně rozejde.
- Rovina je vidět jen z přední strany. Pro listy a papír nastav oboustranný materiál (Z03).
- Posun bodů ve vertex shaderu nebo podle mapy potřebuje **dost dílků** roviny (Z17).

## Časté chyby
Popraskaný tvar = stejný bod je v geometrii víckrát a každý se posunul jinak. Posun počítej z polohy bodu, ne z pořadí (vzor `parts/rock.js`).
