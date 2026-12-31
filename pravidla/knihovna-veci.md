---
id: knihovna-veci
about: 1200 hotových věcí bez stahování: příroda, zvířata, lidé, nábytek, stavby, vozidla, jídlo, sci-fi, 27 krajin a 16 vodních a ohnivých jevů.
when: zvíře, pták, ryba, stádo, hejno, nábytek, stavba, auto, jídlo, postava, vodopád, gejzír, asset, assety, knihovna, věc, příroda, biom, krajina, les, louka, poušť, savana, bažina, prales, druh stromu, květina, houba, kámen, balvan, sníh na stromech, mech, spálený, padlý strom, velikost, místo na disku
---
# Knihovna věcí

**Než začneš něco modelovat, hledej:** `list_parts query="buk"`, nebo celou skupinu `query="ptáci"`. Hledá česky i anglicky a rovnou vrátí, co napsat. Nic nestahuj. Hlavní věc scény přesto vymodeluj sám, knihovna je na okolí.

## Kde ji použít
| Projekt | Celá krajina | Jedna věc |
|---|---|---|
| scéna | díl `biome` | díl `thing`, stovky přes `scatter` |
| hra | `things.biome('louka')` | `things.place('dub', [4, -6])`, `things.scatter(…)` |
| předmět | – | `import { createThings } from './things/index.js'`, pak `scene.add(createThings({ THREE, scene }).make('hrib'))` |

## Krajiny
louka, listnaty-les, jehlicnaty-les, brezovy-haj, tajga, tundra, prales, bambusovy-les, mangrovy, poust, savana, step, vresoviste, horska-louka, hory, bazina, breh-reky, plaz, stredomori, sopka, koralovy-utes, jeskyne, fantasy-les, temny-les, mimozemska, park, pole.

Krajina sama přebarví zem, vyhne se ostatním věcem ve scéně a nepostaví strom před kameru. Stavbu, postavu a světlo přidej ty.

## Zvířata, stáda a jevy
| Chci | Scéna | Hra |
|---|---|---|
| stádo, hejno, davy | díl `herd`: `kind`, `count`, `radius`, `fly` | `things.herd('krava', { count: 8, radius: 6, shy: 4 })`, `shy` = na kolik metrů utečou |
| jedno zvíře, které jde | – | `things.walk(objekt, [[x, z], …])` |
| vodopád, gejzír, bubliny, blesk | díl `effect` s `kind` | `things.effect('vodopad', [0, -8], { size: 4 })` |

Zvířata a lidé se hýbou sami: chodí, mávají křídly, plavou. Jevy: vodopad, kaskada, pereje, proud-vody, virivka, vodni-kruhy, kapajici-voda, tryskajici-voda, termalni-pramen, gejzir, bubliny, podvodni-proud, prasny-vir, elektricky-vyboj, blesk, padajici-kameni.

## Jedna věc, mnoho podob
- **Období:** `season` = spring, summer, autumn, winter. Ve scéně ho nastav pro celou scénu, ve hře u systému `things`.
- **Stav:** `state` = snow, frost, moss, lichen, dust, mud, ash, wet, dry, dead, burnt, old, broken, fallen, trampled, buds, seeds, green.
- **Rozměr a barva:** `height` v metrech, `color`, `color2`. Bez nich platí skutečná velikost druhu.
- Každý kus má jiné semínko, dva stejné vedle sebe nevzniknou.

## Skladba, která vypadá přirozeně
1. Jedna krajina přes celý terén.
2. Volné místo uprostřed (`clear`) pro hlavní věc.
3. Jeden až tři solitéry zvlášť: velký dub, balvan, padlý kmen.
4. Shluk drobností u nich: houby, kapradí, spadané listí.

Dvě krajiny přes sebe nedávej, dej je vedle sebe s menším `radius`.

## Proč to nezabírá místo
Celá knihovna má na disku asi 720 kB, protože ukládá **návod na tvar, ne tvar**. Tvar vznikne za pár milisekund, až je potřeba, a všechny kusy ho sdílejí. Textury nemá žádné, zrno i mech počítá grafická karta.

Když věc v knihovně není, zkus v tomto pořadí:
1. **Vlastní díl z kódu** (karta `vlastni-dil`). Stačí skoro vždy.
2. **Vlastní model z Blenderu** v GLB s kompresí, do 2 MB na věc.
3. **Cizí model** s volnou licencí, jen na přání uživatele a jen do projektu.

## Rychlost
Blízko je plný tvar, dál jednodušší, nejdál nejhrubší. Když se scéna seká, sniž `density` krajiny na 0.6, ve hře `quality` na 0.6. Až potom ubírej stromy.

## Chyby
| Hlášení | Co s tím |
|---|---|
| UNKNOWN_THING | hledej přes `list_parts` |
| NOT_ALIVE | stádo jde udělat jen ze zvířat a lidí |
| UNKNOWN_EFFECT | vyber jev ze seznamu nahoře |
| UNKNOWN_BIOME | vyber krajinu ze seznamu nahoře |
| UNKNOWN_STATE, UNKNOWN_SEASON | anglické slovo ze seznamu nahoře |
| SCATTER_FULL | zmenši `gap`, nebo zvětši plochu |
| UNDER_WATER | na břeh, nebo `on` díl `water` |
