---
id: kolo-detailu
about: Co přidat, když stavba sedí, ale scéna vypadá chudě: povrchy, drobnosti, okolí, nálada.
when: detail, detaily, chudé, prázdné, nedodělané, vylepšit, hezčí, hotovo, dokončení, opotřebení, nálada
---
# Kolo detailů

Kontrola pozná rozbitou stavbu, ne chudou scénu. Tohle kolo přijde **vždy po prvním `OK`** a dělá největší rozdíl ve výsledku.

## 1. Hlavní věc: aspoň 6 drobností
| Materiál | Co má skutečná věc |
|---|---|
| dřevo | spáry prken, hřebíky, odřené hrany, suky, šmouhy |
| kámen a zdivo | jednotlivé kameny, spára, mech u země, uražený roh |
| kov | nýty, lemy, šrouby, panty, rez v koutech |
| látka | lem, šev, záhyb |
| stroj, vozidlo | světla, kliky, táhla, zábradlí, číslo nebo nápis |
| nábytek | úchytky, soklová lišta, mezera mezi dvířky |

Drobnosti dělej jako skutečné tvary, když je vidíš zblízka. V dálce stačí kresba.

## 2. Povrchy
Holá barva na velké ploše vypadá jako plast. Použij hotový povrch:
```js
const wall = surface(THREE, 'stone', { color: '#8d877c', size: [3, 1] }); // šířka a výška plochy v metrech
```
Druhy: `wood`, `stone`, `brick`, `tiles`, `plaster`, `soil`, `grass`, `metal`, `fabric`. Léta u `wood` běží vodorovně; na svislý sloupek přidej `material.map.rotation = material.bumpMap.rotation = Math.PI / 2`.

## 3. Okolí: 3 druhy menších věcí
Vyprávějí, kde jsme a kdo tu byl: opřený žebřík, džbán, kniha, bedna, cesta, plot, tráva, spadané listí. Dávej je do skupin po 3 a 5, ne rovnoměrně.

## 4. Nálada podle zadání
Přečti zadání znovu a porovnej se snímkem.
- **Denní doba:** podvečer = `golden`, teplá obloha, dlouhé stíny; ráno = `dawn`. Modrá obloha je poledne.
- **Období:** `season` změní zem, stromy i trávu.
- **Vzdálenost:** hlavní věc zabírá třetinu až polovinu obrazu a nic ji nezakrývá.
- **Text:** popisky čitelné z výchozího pohledu, stránka má vlastní název.

## 5. Co prozradí nedodělek
Stačí jedno a práce ještě není hotová:
- Hlavní věc je kvádr, válec nebo koule bez úprav, jen obarvená nebo svítící.
- Mlha, tma, záře nebo částice zakrývají, že tam nic není.
- Přes půl obrazu je jedna barva bez důvodu.
- Kopie jsou vedle sebe úplně stejné.
- Díly končí ve vzduchu nebo se dvě plochy překrývají (karta `stavby-a-spoje`).
- Ukazatele ve hře zakrývají místo, kde se hraje.

## 6. Ovládání, když nějaké je
- Ukázané číslo a pohyb počítej **z jedné proměnné**. Co je napsané dvakrát, se časem rozejde. Ověř to: změř otočení nebo dráhu za 3 s a porovnej s textem.
- Zkus každé tlačítko dvakrát a v tomhle pořadí: zrychlit, zpomalit, zastavit, **znovu spustit**, zrychlit. Násobení nuly je pořád nula, proto si při zastavení zapamatuj poslední rychlost.
- Nápověda popisuje, co se opravdu děje: tažením se otáčí, kolečkem přibližuje.

Potom jedna kontrola. Když se něco rozbilo, oprav to. **Druhé kolo detailů už nedělej**, předej výsledek.
