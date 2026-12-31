---
name: atelier-3d
description: "Use FIRST for any 3D work: scene, model, game, three.js, Blender, GLB. Ready parts, recipes, scene checker. CZ: 3D scéna, 3D model, 3D hra, vymodeluj."
version: 2
origin: human
---
# 3D scény, modely a hry přes Atelier 3D

Jediný návod na 3D. V pracovní složce je `atelier/`: hotové díly, karty s postupy a kontrola, která scénu změří. Ovládá se příkazem v `shell` ze složky projektu. Soubory uvnitř `atelier/` nečti ani neměň, od toho jsou příkazy.

| Chci | Příkaz |
|---|---|
| krajinu nebo místo venku | `node atelier/atelier.mjs start scena` |
| místnost, stůl, věc zblízka, vlastní pohyb | `node atelier/atelier.mjs start kod` |
| hru | `node atelier/atelier.mjs start hra` |
| model pro Blender | `node atelier/atelier.mjs start blender` |
| radu, recept, význam kódu chyby | `node atelier/atelier.mjs karta <téma>` |
| hotové díly na okolí | `node atelier/atelier.mjs dily`, podrobně `dily <jméno>` |
| pustit stránku (jednou na začátku) | `node atelier/atelier.mjs server`, nástroj `shell` s `background: true` |
| zkontrolovat kód a uložit verzi | `node atelier/atelier.mjs check` |
| **vidět a změřit scénu** | `browser_open` na adresu, kterou vypíše `check`, `wait_s` 5 |
| vrátit starší verzi | `node atelier/atelier.mjs vrat <číslo>` |
| spustit skript v Blenderu | `node atelier/atelier.mjs blender blender/model.py` |

Karty píšou o nástrojích `get_card`, `list_parts`, `check_scene`, `run_blender`. To jsou příkazy `karta`, `dily`, `check` s `browser_open`, `blender`. `update_scene` znamená upravit `scene.json`.

**Jedna kontrola = `check` a hned `browser_open`.** Vrátí snímek a v konzoli řádky `KONTROLA …` s tím, co opravit. Stránku neotvírej jako soubor, bez serveru zůstane prázdná.

## Pravidla

1. **Okolí skládej, hlavní věc vymodeluj.** Na ni dej většinu práce: 15 až 40 tvarů a povrchy přes `surface(…)`. Krátký kód tu není výhoda.
2. **Po každé části `check` a `browser_open`.**
3. **Oprav, co kontrola hlásí,** a zkontroluj znovu. Když se výsledek zhorší, vrať se.
4. **Když stavba sedí, udělej jedno kolo detailů** (`karta kolo-detailu`). Kontrola ho připomene. Bez něj práce není hotová.
5. **Polohu nehádej.** Věc posaď přes `on`. Rozměry v metrech: člověk 1,75, dveře 2, stůl 0,75.
6. **Než napíšeš kód, vezmi si kartu.** API se mění a z paměti ho napíšeš zastaralé.
7. **Projdi zadání bod po bodu** nad snímkem, hlavně denní dobu, období a náladu. Věc zblízka ukáže `?pohled=<její id>`.
8. **Divná věc na snímku?** Zeptej se `?co=<x>,<y>` v procentech šířky a výšky, vypíše jméno dílu a barvu. Neskrývej díly jeden po druhém. Když to na dva pokusy neopravíš, nech to a napiš to na konci.
9. Na konci napiš, co vzniklo a co zůstalo nedodělané.

## Postup: scéna
1. Jednou větou styl, nálada, hlavní objekt, 4 barvy.
2. `start scena`, `dily`, `karta` s nejbližším receptem. Ve `scene.json` nastav `title`, `light` a `season`.
3. Podklad a hlavní objekt: `karta vlastni-dil` a napiš `parts/<jméno>.js`. `check`.
4. Okolí přes `scatter`: stromy, tráva, cesta. Světlo a kamera. `check`.
5. Kolo detailů, poslední `check`.

Místnost, stůl nebo věc zblízka: `start kod` a `karta interier`.

## Postup: hra
`start hra`, `karta hra-hazeni` nebo `karta hrac-a-pohled`. Nejdřív ovládání, cíl a nové kolo, pak vzhled a kolo detailů. Hraje se směrem k −z a kamera se mění jen přes `view`. Kontrola nepozná, jestli jde hra hrát: vyzkoušej ji klikáním. Na konci server ukonči přes `shell_job`.

## Postup: model
`start blender`, `karta blender-predmet` (oblé tvary `blender-organicky-tvar`). Skript po částech, po každé ho spusť. Drobnosti přidej až na sedící tvar. Hotový soubor zkopíruj tam, kam ho uživatel chce.
