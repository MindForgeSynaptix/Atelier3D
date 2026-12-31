---
id: navrh-hry
about: Co udělá z pohyblivé scény hru: cíl, rozhodování, obtížnost, stavy hry a zkouška hratelnosti.
when: návrh hry, pravidla, obtížnost, level, úroveň, zábava, žánr, závody, běhání, obrana věže, hádanka, boss, střílečka, plošinovka
---
# Návrh hry

## Než napíšeš kód
Doplň jednu větu: *„Hráč **dělá co**, aby **získal co**, a brání mu **co**.“* Když chybí překážka nebo cíl, je to scéna, ne hra.

1. **Hlavní činnost** (skok, míření, stavění) musí bavit i s kostkami.
2. **Rozhodnutí** aspoň jednou za pár vteřin: riskovat pro minci, nebo jet na jistotu.
3. **Konec a nový pokus** do jedné vteřiny.

## Podle žánru
| Žánr | Musí mít |
|---|---|
| běh | bezpečný začátek, překážky různého tvaru, střídání hustých a volných úseků, zrychlování |
| závody | čitelné zatáčky, místo na chybu, orientační body, znát, že jedu rychle |
| střílečka | nepřátele poznatelné podle obrysu, předzvěst útoku, důvod se hýbat |
| obrana věže | víc dobrých míst, věže s různou úlohou, ohlášená další vlna |
| plošinovka | nejdřív bezpečný skok, pak stejný nad propastí, pak s pohybem |
| hádanka | první ukáže pravidlo, druhá ho potvrdí, třetí překvapí |
| boss | fáze, předzvěst, únik, okno na úder |
| stavění | malá volba s viditelným následkem, zpětné vzetí, uložení |

## Obtížnost
- Nová věc **jedna po druhé**, teprve potom kombinace.
- Prvních 10 vteřin nejde prohrát. Po těžkém úseku volný.
- Zvyšuj rychlost, hustotu a kombinace, ne jen počet životů nepřítele.
- Laditelná čísla měj pohromadě: `const TUNE = { speed: 9, grow: 0.15, gap: 14 }`.
- Náhodná úroveň musí **jít projít**. Vždy nech aspoň jednu volnou cestu a ověř to v kódu, který ji tvoří.

## Stavy
`start → hra → pauza → konec → hra`. Jedna proměnná `state`, ne pět přepínačů.
- **Start:** název a jediná věta, co dělat. Hra se spustí první klávesou.
- **Konec:** výsledek, nejlepší výsledek, „R nebo klepnutí = znovu“.
- **Nový pokus** vrátí úplně vše: polohy, rychlosti, časovače, skóre, efekty.
- Při ztrátě okna pauza.

## Zkouška: je to hra?
- [ ] V první půlminutě hráč něco rozhodl.
- [ ] Hlavní činnost nejde ignorovat a přesto vyhrát.
- [ ] Cíl je jasný bez čtení kódu.
- [ ] Po prohře je vidět **proč**.
- [ ] Odměna něco mění.
- [ ] Nečinný hráč prohraje, snaživý vydrží zřetelně déle.

Zkus ji nástrojem prohlížeče třikrát: **nedělej nic**, **drž jednu klávesu**, **hraj na výhru**. Když nečinnost vydrží stejně dlouho jako hra, obtížnost je jen na oko. Když se skóre nikdy nezmění, cíl je nedosažitelný.

**Výhru dokaž cestou hráče.** Přemístit postavu do cíle nebo nastavit skóre nestačí: přeskočíš tím zavřenou bránu, neviditelnou překážku i soupeře. Přemisťuj nejvýš k věcem, poslední úsek k cíli projdi klávesami.

## Co dál
Pocit z úderů: karta `herni-pocit`. Soupeři: `nepratele-a-chovani`. Ukazatele a uložení: `rozhrani-a-ukladani`. Fyzika: `fyzika-a-hry`.
