---
id: materialy
about: PBR materiály: hodnoty drsnosti a kovu pro běžné látky, odrazy, sklo, lak.
when: materiál, PBR, roughness, metalness, kov, sklo, dřevo, lak, odraz, lesk, povrch
---
# Materiály

PBR materiál má tři hlavní čísla: **barva**, **drsnost** (0 zrcadlo, 1 matné), **kov** (0, nebo 1).

## Tabulka látek
| Látka | Barva | Drsnost | Kov | K tomu |
|---|---|---|---|---|
| dřevo surové | `#8a5a34` | 0,75–0,9 | 0 | kresba podél vláken |
| dřevo lakované | `#7a4522` | 0,3–0,45 | 0 | clearcoat 0,5 |
| kámen, beton | `#8d8a84` | 0,85–0,95 | 0 | normálová mapa |
| cihla | `#9c5441` | 0,9 | 0 | spáry světlejší |
| omítka | `#d9d2c5` | 0,95 | 0 | velmi jemný šum |
| železo, ocel | `#8f9194` | 0,3–0,5 | 1 | škrábance v drsnosti |
| zlato | `#ffc45c` | 0,15–0,35 | 1 | |
| měď | `#e08a63` | 0,25–0,4 | 1 | |
| rez | `#7a4326` | 0,95 | **0** | rez není kov |
| plast | libovolná | 0,35–0,55 | 0 | |
| guma | `#222222` | 0,85–0,95 | 0 | nikdy čistě černá |
| látka | libovolná | 0,9–1 | 0 | `sheen` 0,3–1 |
| kůže (člověk) | `#c98f72` | 0,45–0,6 | 0 | |
| voda | `#1f6f86` | 0,02–0,15 | 0 | průhlednost, vlny |
| sklo | `#ffffff` | 0–0,1 | 0 | `transmission: 1, ior: 1.5, thickness` |
| autolak | libovolná | 0,4–0,5 | 0,9 | `clearcoat: 1, clearcoatRoughness: 0.1` |
| sníh | `#eef3f7` | 0,8 | 0 | |
| listí, tráva | `#4f7a3a` | 0,7–0,9 | 0 | oboustranné |

Barvy drž mezi `#1c1c1c` a `#f0f0f0`. Čistá černá a bílá ve skutečnosti nejsou a zabijí světlo i stín.

## Pravidla
- **Kov potřebuje co odrážet.** Bez `scene.environment` je černý (`METAL_WITHOUT_ENV`).
- **Drsnost nesmí být všude stejná.** Změna o ±0,1 (otisky, ošoupání) udělá víc než detail v barvě.
- **Jeden materiál na látku**, sdílený mezi objekty. Šetří to vykreslení a drží vzhled pohromadě.
- **Modely z různých zdrojů sjednoť:** projdi materiály a nastav společnou drsnost, kov a posun barev k paletě (R03).
- Autolak (Z16): normálová mapa vloček se silou 0,15 a hustým opakováním pod čirým lakem.
- Sklo přes `transmission` je drahé (scéna se kreslí dvakrát). Na malé okno stačí `opacity: 0.3` a nízká drsnost.
- Svítící materiál: `emissive` + `emissiveIntensity` nad 1. Sám okolí neosvětlí, přidej k němu bodové světlo.
- Průhledné věci: `depthWrite: false` u kouře a paprsků, jinak se navzájem vyříznou.

## Který materiál ve three.js
| Potřeba | Materiál |
|---|---|
| téměř vše | `MeshStandardMaterial` |
| lak, sklo, látka, perleť | `MeshPhysicalMaterial` |
| upečené světlo, neon, obloha | `MeshBasicMaterial` |
| kreslený vzhled | `MeshToonMaterial` |
| tisíce objektů na slabém telefonu | `MeshLambertMaterial` |
