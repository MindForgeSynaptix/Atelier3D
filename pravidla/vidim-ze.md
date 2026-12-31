---
id: vidim-ze
about: Co je na obrázku špatně, proč to vzniká a jak to opravit.
when: vypadá divně, černé, bílé, bliká, roztřesené, umělé, plastové, prázdná obrazovka, chybí, neviditelné
---
# Vidím, že…

| Na obrázku | Nejčastější příčina | Oprava |
|---|---|---|
| prázdno | kamera na stejném místě jako objekt, nebo míří jinam | odsunout kameru, `lookAt` |
| vše černé | materiál potřebuje světlo | přidat světlo, prostředí |
| černý jen kov | nemá co odrážet | `scene.environment` |
| černý jen kus modelu | obrácené normály | `clean`, `computeVertexNormals` |
| plocha chybí z jedné strany | vidět je jen líc | `DoubleSide`, nebo otočit |
| vybledlé, mléčné | moc výplňového světla, chybí mapování tónů nebo sRGB | obloha na 0,4, `ACESFilmic`, `colorSpace` |
| přepálené | intenzita ze starého návodu, vysoká expozice | expozice dolů |
| ploché, bez hloubky | jen rovnoměrné světlo, chybí stíny | hlavní světlo ze strany |
| věci plavou nad zemí | chybí stín nebo kontakt | `on`, stíny, zapustit |
| **vypadá jako plast** | drsnost všude 0,5, dokonale ostré hrany | měnit drsnost, zkosit hrany |
| **vypadá prázdně** | chybí střední detaily | karta `textury-a-detaily` |
| vypadá jako hračka | špatné měřítko detailů, široký záběr zblízka | menší okna a vzory, `fov` 35 |
| všechno stejné | kopie bez obměny | jiná velikost, otočení, odstín |
| pruhy na površích | stín na sebe sama | zvýšit `normalBias` |
| zubaté stíny | malá mapa na velkou plochu | zúžit stínovou kameru |
| plochy blikají | leží přesně v sobě, nebo malé `near` | posunout o 1 cm, `near` 0,1 |
| zubaté hrany | vypnuté vyhlazení, efekty bez `samples` | `antialias`, `samples: 4` |
| textura rozmazaná do dálky | chybí anizotropie | `anisotropy = 8` |
| textura roztažená | špatné UV, měřítko po rozbalení | použít měřítko, rozbalit znovu |
| obraz zčerná jen se září nebo v jednom úhlu | shader vrátil neplatné číslo | `pow(max(x, 0.0001), n)`, nedělit nulou |
| záře svítí i na bílé zdi | cíl efektů má jen 8 bitů, nízký práh | `HalfFloatType`, práh 1 |
| myš na části plátna nefunguje | leží nad ním HTML | `pointer-events: none` |
| animace je zpomalená | `getDelta()` voláš víckrát za snímek | jednou, pak stejné `dt` všem |
| kouř má ostré čtverce | zapisuje hloubku | `depthWrite: false` |
| obraz je natažený | po změně okna se neupravil poměr stran | `aspect`, `updateProjectionMatrix` |
| pohyb trhá | nové objekty v každém snímku, bez `delta` | připravit vektory předem |
| postavy se slepily | obyčejný `clone()` kostry | `SkeletonUtils.clone` |
| model je obrovský nebo miniaturní | jiné jednotky (cm, palce) | změřit a přepočítat na metry |
| model leží na zádech | osa Z místo Y | export s Y nahoru |

## Když nevíš
0. Nevíš, která věc to je? `/?co=50,25` vypíše díl, který je v 50 % šířky a 25 % výšky snímku.
1. Zmenši problém: skryj polovinu scény a zkontroluj znovu.
2. Nahraď materiál za `MeshNormalMaterial`. Vidíš tvar? Chyba je ve světle nebo materiálu. Nevidíš? Je v tvaru nebo kameře.
3. Přidej `AxesHelper`, `CameraHelper` nebo `BoxHelper`.
4. Vrať se k poslední dobré verzi (`restore`) a jdi menším krokem.
