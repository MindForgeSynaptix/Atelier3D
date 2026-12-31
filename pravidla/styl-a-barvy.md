---
id: styl-a-barvy
about: Volba výtvarného stylu a palety barev, aby scéna držela pohromadě.
when: styl, barvy, paleta, low poly, realistické, kreslené, pixel, voxel, vzhled, ošklivé
---
# Styl a barvy

Vyber styl **před** první položkou scény a drž ho všude. Míchání stylů prozradí amatéra rychleji než jednoduché tvary.

| Styl | Tvary | Materiál | Světlo | Pro malý model |
|---|---|---|---|---|
| **low-poly** | málo ploch, hranaté stínování | jedna barva, drsnost 0,9 | silné slunce, barevné stíny | nejjistější volba |
| **kostičky** | jen kvádry | barva nebo pixelová textura | jednoduché | velmi snadné |
| **hračka / makety** | oblé hrany, zjednodušené tvary | plast, drsnost 0,4 | studio, měkké stíny | dobré |
| **kreslený** | čisté tvary, obrysy | `MeshToonMaterial` | jedno světlo | dobré |
| **starší 3D hry** | málo ploch, textury 64–128 px | bez vyhlazení textur | upečené | dobré |
| **realistický** | detail, zkosení, nepravidelnost | celé sady textur | HDR prostředí | těžké, drž se malého záběru |

Když uživatel styl neřekne, vezmi **low-poly**, u produktu **studio**.

## Paleta v pěti krocích
1. Vyber převládající barvu podle nálady (les zelená, poušť okrová, noc modrá).
2. Přidej dvě sousední odstínem do 40°.
3. Přidej jednu protější, jen na hlavní objekt.
4. Všem sniž sytost na 25–60 % a jas drž mezi 15 a 90 %.
5. Zapiš je jednou jako seznam a používej jen je.

| Nálada | Barvy |
|---|---|
| pobřeží | `#2f6f7e` `#e8d9b5` `#6f8f4e` `#8a7d6d` + `#c8452f` |
| podzimní les | `#5b4a32` `#8c6a3f` `#b5792f` `#4d5a3a` + `#d9a441` |
| noční město | `#141a2a` `#2b3550` `#5d6680` `#8d929b` + `#ffcf87` |
| poušť | `#d9b382` `#b9804f` `#8a5a3c` `#e9d8b6` + `#3f7f86` |
| zima | `#e9f0f5` `#a9bccb` `#5f7688` `#3d4a55` + `#d1603d` |
| laboratoř | `#dfe3e6` `#aab3ba` `#59636d` `#2a3037` + `#35c2b0` |

## Kontrola
- Zmenši snímek na nehet. Je hlavní objekt pořád poznat? Když ne, chybí kontrast jasu.
- Převeď ho v duchu do šedi. Barvy, které mají stejný jas, splynou.
- Stíny nejsou černé, mají barvu oblohy. Světla nejsou bílá, mají barvu slunce.
