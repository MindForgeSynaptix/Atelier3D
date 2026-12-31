---
id: rozmery
about: Skutečné rozměry běžných věcí v metrech, na nich stojí uvěřitelné měřítko.
when: rozměr, velikost, měřítko, proporce, metry, výška, šířka, jak velký, dveře, schody, auto, strom, poměr
---
# Skutečné rozměry

Než začneš modelovat, zapiš si rozměry. Nejistý odhad porovnej s postavou 1,75 m.

## Lidé a dům
| Věc | Metry |
|---|---|
| dospělý, oči ve stoje | 1,6–1,85; oči 1,5–1,7 |
| sedící, temeno nad podlahou | 1,2–1,35 |
| dveře v bytě | 2,0 × 0,8–0,9; klika ve výšce 1,05 |
| brána, vrata | 2,5–4 × 2,5–3 |
| patro v domě; v zámku | 2,7–3,2; 3,5–5 |
| parapet okna, zábradlí | 0,85–1,0; 0,9–1,1 |
| okno | 1,2 × 1,4 |
| schod: výška, hloubka | 0,15–0,18; 0,27–0,32 |
| nosná zeď, příčka | 0,3–0,5; 0,1–0,15 |
| přesah střechy | 0,3–0,8 |
| kulatý sloup | výška 7–10násobek průměru |

## Nábytek
| Věc | Metry |
|---|---|
| stůl | výška 0,75, deska silná 0,03–0,05 |
| židle | sedák 0,45, opěradlo do 0,9 |
| postel | 2,0 × 0,9 až 1,8, výška 0,45 |
| skříň, police | 2,0–2,2 vysoká, 0,6 hluboká; police 0,3 |
| lampička, hrnek, kniha | 0,45; 0,09; 0,21 × 0,15 × 0,02 |

## Venku
| Věc | Metry |
|---|---|
| cihla, spára | 0,29 × 0,14 × 0,065; 0,01 |
| dlaždice, taška na střeše | 0,3–0,6; 0,25 × 0,4 |
| jízdní pruh, chodník | 3–3,7; 1,5–3 |
| lampa u chodníku, u silnice | 4–5; 8–10 |
| osobní auto | 4,4 × 1,8 × 1,45, kolo 0,65 |
| autobus, tramvaj | 12 × 2,55 × 3; 20–30 × 2,5 × 3,4 |
| vagon osobního vlaku | 25 × 2,8 × 4 |
| listnatý strom, jehličnan, keř | 10–25; 15–40; 1–2,5 |
| plot, lavička | 1–1,8; sedák 0,45, délka 1,5–1,8 |
| tráva: trávník, louka | 0,05; 0,3–0,8 |

Obzor na moři je od očí ve výšce *h* metrů asi 3,6 · √*h* kilometrů daleko.

## Jak to použít
- **Zapiš rozměr jednou** jako konstantu a ostatní z ní počítej: `const DOOR = 2.05, STEP = 0.17`.
- Počet je lepší než natažení: delší plot má **víc latí**, vyšší dům víc pater, ne větší okna.
- Vzor má skutečnou velikost: cihla na domě zůstane 29 cm, i když je dům třikrát větší. U `surface` to hlídá `size` v metrech.
- Vedle hlavní věci dej jednu všem známou (dveře, lavička, postava). Bez ní velikost nejde poznat.

## Záměrná odchylka
- **Hračkový a kreslený styl:** hlava, kola, okna a kliky o 20–60 % větší, vždy stejně u celé scény.
- **Hra:** dveře 2,4 m a chodby od 2 m, jinak se do nich kamera za zády nevejde.
- **Zdálky viděná scéna:** zábradlí, latě a dráty zesil 1,5–2×, jinak v obrazu mizí a blikají.
