---
id: rostliny-a-vitr
about: Stromy, keře, květiny a tráva, které nevypadají jako lízátka, a vítr, který neteče.
when: strom, větve, listí, keř, květina, tráva, les, louka, příroda, rostlina, vítr, břečťan, palma, zahrada
---
# Rostliny a vítr

**Hotové:** přes 250 rostlin a 27 krajin (karta `knihovna-veci`, hledej `list_parts query="buk"`). Vlastní strom piš, jen když je hlavní věcí scény a v knihovně není.

## Druh se pozná podle obrysu
| Druh | Obrys | Větve |
|---|---|---|
| dub, lípa | široká kulatá koruna | 3–4 silné, klikaté, dělí se |
| topol, cypřiš | úzký sloup | krátké, strmě nahoru |
| smrk, jedle | kužel | patra po 0,3–0,6 m, konce svěšené |
| borovice | holý kmen, plochá koruna | pár silných, jehličí v chomáčích |
| bříza, vrba | řídká, konce visí | tenké, dlouhé |
| palma | kmen bez větví | 15–30 zakřivených listů, staré visí dolů |
| keř | nízká kupa | víc stonků přímo ze země |

## Větvení
- **Tloušťka:** průřezy větví dají dohromady průřez kmene. Pro *n* stejných větví `r = rKmen * Math.sqrt(1 / n)`.
- Začátek větve zasuň do rodiče, jinak je vidět mezera. Další větev otoč o **137,5°**.
- Kmen se dole rozšiřuje a kořeny mizí v zemi. Nahoře se rozdělí, nekončí jako uříznutý kůl.
- Tenké větve se prohýbají dolů, špičky míří ke světlu.
- V koruně musí být **díry**, kterými je vidět obloha.

## Listy
Listy patří na konce větví, ne na povrch koule. Normály natoč od středu koruny ven, strom se pak stínuje jako celek (vzor `parts/tree.js`). Barva: dvě až tři blízké, dole a uvnitř tmavší.

## Tráva
- Stéblo je zakřivený pásek, u země tmavší, nahoře světlejší. Pod ním hlína v podobné barvě, ne jasná zelená.
- Rozmísťuj trsy a mezi ně řidší místa. Na cestě, pod keřem a u zdi tráva neroste stejně.
- Květina má stonek, listy, střed a prohnuté okvětní lístky. Míchej poupata a rozkvetlé.

## Obměna
Výška ±20 %, náklon do 4°, jiné semínko a odstín. Dva stejné stromy vedle sebe nikdy.

## Vítr
1. **U země a v místě připojení se nic nehýbe.** Výchylka roste s druhou mocninou vzdálenosti: `sway * (s / L) ** 2`.
2. Rozkmit podle **délky rostliny**, ne podle výšky ve světě. Jinak strom na kopci létá o metry.
3. Kmen se ohne jako celek nejvýš o 1 % výšky. Vlna běžící po kmeni vypadá jako chaluha.
4. Poryv jde krajinou jedním směrem: fáze z polohy, `Math.sin(t * 1.4 - (x * dir.x + z * dir.z) * 0.35)`.
5. Smrk se sotva hne, tráva a bříza hodně. List se třepe o centimetry.
6. Když vítr nejde udělat dobře, nech rostliny stát.

## Časté chyby
| Vidíš | Oprava |
|---|---|
| zelená koule na tyči | listy na větve, díry v koruně |
| listy krouží jako tornádo | společný směr, ne náhodná fáze u každého |
| větve prorůstají zdí | při sázení použij `avoid`, větev zkrať |
| vzdálený les je tmavší | stejný materiál i normály pro blízké a vzdálené |
