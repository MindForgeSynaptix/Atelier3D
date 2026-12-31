---
id: licence-a-zdroje
about: Odkud brát modely, textury, HDR a zvuky a co licence dovoluje.
when: stáhnout model, textura zdarma, licence, CC0, hdri, poly haven, sketchfab, mixamo, asset
---
# Licence a zdroje

Pořadí: **1. vyrobit z kódu → 2. knihovna modulu → 3. CC0 z internetu → 4. soubor od uživatele.**

**Nástroj:** `find_asset query="wooden crate"` hledá v Poly Haven a ambientCG (anglická slova, typ `model`, `texture` nebo `hdri`), `download` uloží soubor do `assets/` a zapíše ho do `LICENCE.md`. Ber 1K, větší jen na hlavní věc. Model po stažení prohlédni přes `check_model` a zmenši přes `process_model`.

| Zdroj | Co má | Licence | Poznámka |
|---|---|---|---|
| [Poly Haven](https://polyhaven.com/license) | HDR, textury, modely | CC0 | program, který používá jejich API, má uvést „Powered by Poly Haven“ |
| [ambientCG](https://docs.ambientcg.com/license/) | textury, HDR | CC0 | uvedení nepovinné |
| [Kenney](https://kenney.nl/support) | herní sady | CC0 | jednotný styl, výborné pro hry |
| [Quaternius](https://quaternius.com/faq.html) | postavy, příroda, stavby | CC0, některé sady QAL | QAL zakazuje samotný další prodej, ověř u sady |
| Poly Pizza | modely low-poly | u každého jiná | často CC-BY, autora je nutné uvést |
| Sketchfab | vše možné | u každého jiná | stažení chce účet, dodá uživatel |
| Mixamo | postavy a pohyby | podmínky Adobe | chce účet, dodá uživatel; samotné soubory dál nešířit |
| [Natural Earth](https://www.naturalearthdata.com/) | mapové podklady | volné dílo | součást CesiumJS |
| [OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) | mapové dlaždice | ODbL, uvést zdroj | hromadné stahování je zakázané |

## Modely z obrázku (AI)
Modul je nevyrábí. Když takový soubor uživatel dodá: podívej se na licenci **vah i použitých knihoven** (některé nesmí být použité v EU nebo k výdělku), a počítej s hustou sítí bez rozumného UV, upečeným světlem v barvě a špatným měřítkem.

## Pravidla
- **CC0** = cokoli, bez uvedení. **CC-BY** = uvést autora. **CC-BY-NC** = ne pro výdělek. **„Free“ bez licence** = nepoužít.
- K souboru, který jsi nestáhl přes `find_asset`, zapiš do `LICENCE.md`: název, autor, odkaz, licence, datum.
- Neber modely, které napodobují značky, filmy a hry (auta s logem, postavy). Udělej vlastní v podobném duchu.
- Stahuj jen GLB, obrázky a zvuky. Nikdy spustitelné soubory a doplňky do Blenderu z neznámých stránek.
- Modely z různých zdrojů sjednoť (karta `materialy`), jinak scéna vypadá jako slepenec.
- Kód z tutoriálu má také licenci. Sada GLSL [Lygia](https://lygia.xyz/) není volně použitelná pro vše, před použitím ověř podmínky.
