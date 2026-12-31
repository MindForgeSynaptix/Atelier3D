# 07 – Pracovní postupy

Pořadí, kterým postupují profesionální tvůrci, převedené do kroků pro malý model. Krátká verze je v [dovednosti](../skills/atelier-3d/SKILL.md), tady je celá.

## 1. Hlavní smyčka

```mermaid
flowchart LR
    A[Zadání] --> B[Rozmyslet<br/>styl, paleta, měřítko]
    B --> C[Hrubé tvary]
    C --> K{check_scene}
    K -->|chyba| O[Oprav 1–3 body]
    O --> K
    K -->|OK| D[Další fáze]
    D --> K
    D -->|všechny fáze hotové| V[Předání]
    O -.->|horší než předtím| R[restore]
    R --> K
```

| Fáze | Co se dělá | Co se ještě nedělá | Hotovo, když |
|---|---|---|---|
| **0 Zadání** | styl, paleta, hlavní objekt, kde se dívá kamera | – | jde to říct dvěma větami |
| **1 Hrubé tvary** | rozmístění, velikosti, jednobarevné bloky | detaily, textury | silueta je čitelná |
| **2 Tvary** | správné obrysy, díly drží pohromadě | textury | `FLOATING` a `DETACHED_PART` jsou nula |
| **3 Světlo** | nálada, stíny, obloha | efekty | jas 60–190, je vidět hloubka |
| **4 Materiály** | látky, drsnost, paleta | drobnosti | kov, dřevo a kámen se poznají |
| **5 Detaily** | hrany, nepravidelnost, drobnosti u hlavního objektu | pozadí | zblízka to nevypadá prázdně |
| **6 Pohyb a efekty** | animace, částice, záře | – | nic neruší hlavní objekt |
| **7 Výkon** | instance, komprese | – | cíle z karty `optimalizace` |
| **8 Předání** | vývoz, licence, popis | – | uživatel ví, jak to otevřít |

**Světlo je před materiály záměrně.** Materiál se nedá posoudit ve špatném světle.

### Pravidla smyčky
- Jedna fáze = jedna až tři změny a kontrola.
- Opravuje se nejvýš pětkrát po sobě. Potom se předá, co je, a řekne se, co zbylo.
- Zhoršení se nevylepšuje. Vrátí se předchozí verze a zkusí se menší krok.
- Hotové věci se nemění, pokud o to uživatel nepožádal.

## 2. Scéna nebo krajina na webu
1. `start_project(engine="threejs")`, `get_card("ostrov-a-krajina")`, `list_parts`.
2. Terén a voda přes `update_scene`, kontrola.
3. Hlavní objekt přes `on`. Když díl chybí, karta `vlastni-dil` a `preview_part`.
4. Rozmístění (`scatter`) od velkých věcí k malým, s volným místem kolem hlavního objektu.
5. Světlo a kamera. Zkus dvě nálady a vyber podle snímku.
6. `export_project`: jeden HTML soubor do `out/`.

## 3. Samostatný model
1. Rozměry a seznam dílů. Neznámý předmět si nejdřív popiš: co je dole, co na čem stojí, z čeho to je.
2. Hranatý nebo kulatý předmět → Blender skriptem (`blender-predmet`). Organický → `blender-organicky-tvar`.
3. Hrubý tvar, náhled. Potom hrany, potom materiály.
4. `check_model`: rozměry, díry, normály, UV.
5. Podle účelu:

| Účel | Co udělat navíc |
|---|---|
| web a hra | jednoduchý model, pečení detailu, komprese |
| obrázek | víc vzorků, scéna se světly, hloubka ostrosti |
| 3D tisk | uzavřený tvar, tloušťka stěn, STL v milimetrech |
| Unity, Unreal, Godot | GLB, počátek dole, jeden materiál na model |

## 4. Podrobný model → hra
Podrobný tvar → jednoduchý tvar na stejném místě → UV → pečení → kontrola → GLB. Celé v [sud.py](../sablony/blender/sud.py), hodnoty v kartě `uv-a-peceni`. Pečení běží na pozadí přes `process_model`.

## 5. Hra
1. **Jedna věta:** co hráč dělá, čeho chce dosáhnout, co mu brání.
2. Kostky místo modelů. Ovládání a kolize (`hrac-a-pohled`, `hra-hazeni`).
3. Cíl, konec, nové kolo jednou klávesou.
4. Teprve teď modely, světlo a zvuk.
5. Odezva na každou akci: obraz, zvuk, pohyb.
6. Zkouška ovládání: kontrola scény pozná, že hra běží, ne že jde hrát. Zkus ji ovládat nástroji prohlížeče, nebo požádej uživatele.

## 6. Společná práce v Blenderu
1. `blender_live(action="open")`. Uživatel vidí okno a může se hýbat pohledem.
2. Jeden krok, `look`, krátká věta uživateli.
3. Uživatel upraví, co chce, a řekne „pokračuj“. Model se nejdřív podívá (`look`), nic nepředpokládá.
4. Každý krok jde vrátit `Ctrl+Z`.
5. Sochání a jemné tahy dělá uživatel. Model připraví symetrii, rozlišení a vysvětlí štětec (karta `sculpting`).

## 7. Úprava cizího kódu nebo modelu
1. Nejdřív `check_scene` nebo `check_model` **bez úprav**. Zapiš, co nefungovalo už předtím.
2. `check_scene(quick=true)` najde zastaralé API. Starý projekt posouvej po deseti verzích, ne najednou.
3. Změň jen to, o co uživatel žádal.
4. Porovnej snímek před a po.

## 8. Podle obrázku
1. Popiš obrázek slovy: hlavní tvary, poměry, světlo (odkud, jak tvrdé), 4 barvy.
2. Nejdřív nastav **kameru** stejně jako na obrázku, pak teprve stav.
3. Porovnávej v pořadí obrys → poměry → světlo → barvy → detail.
4. Model bez zraku tohle neumí. Řekni to a požádej o popis.

## 9. Co se ptát uživatele
Zeptej se nejvýš jednou a jen na to, co mění výsledek: **k čemu to bude**, **styl**, **kde se to spustí**. Všechno ostatní zvol a napiš, co jsi zvolil. Nejasné zadání „udělej hezkou scénu“ = low-poly, zlatá hodina, jeden výrazný objekt.
