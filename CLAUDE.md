# CLAUDE.md – Atelier 3D

Modul pro Golema: MCP server, se kterým i malý místní model vytvoří 3D scénu, model nebo malou hru. **Stav: verze 0.1.0 vydaná 31. 12. 2026.** Server má čtrnáct nástrojů: web (three.js a pět dalších enginů), Blender a Panda3D. Výsledky měření jsou v `mereni/`.

## Kde je co
- Návrh a rozhodnutí: `docs/01-blueprint.md`. Drž se ho, odchylky zapiš níže do „Rozhodnutí“.
- Pořadí prací a podmínky: `docs/03-implementacni-plan.md`.
- Nástroje, parametry, kódy chyb: `docs/04-mcp-integrace.md`.
- Testy, měření přínosu a hranice kontroly: `docs/05-testovani-a-provoz.md`.
- Znalosti pro model: `pravidla/`, `enginy/`, `recepty/`. Jsou zároveň dokumentace, nic neopisuj jinam.
- Dovednost: `skills/atelier-3d/SKILL.md`. Při změně nástroje nebo kódu ji uprav taky.

## Pravidla
- Komunikuj a dokumentaci piš česky, identifikátory v kódu anglicky. Popisy nástrojů MCP anglicky.
- **Na stdout nikdy nepiš**, je to kanál MCP. Záznamy na stderr.
- `server.ts` je tenká obálka, logika patří do modulů pod ním.
- **Kód od modelu (díly, skripty) nespouštěj v procesu serveru.** Díly běží v prohlížeči, skripty v Blenderu.
- Zapisuj jen do složky projektu. Cesty ověř po převodu na skutečnou cestu.
- Knihovny mají pevné verze (`docs/08-zdroje.md`). Zvednout je smíš jen s úspěšným `over-recepty`.
- Karta má nejvýš 4 000 znaků, recept 5 500. Každý kód v receptu se musí spustit.
- `pravidla/zastarale-api.md` je vygenerovaný soubor. Měň `nastroje/zastarale-api.json` a spusť `node nastroje/karty.mjs --zapis`.
- Soubory s `import bpy` jsou pod GPL-3.0-or-later, ostatní Apache-2.0. Nemíchej je.
- Pro zadání z měření přínosu nepiš karty, díly ani recepty.
- Přepisy videí (složka `Tutoriály/`, mimo git) neměň a nevydávej, jsou to cizí díla.
- Do souborů nepatří cesty, jména ani e-maily z konkrétního počítače.

## Před odevzdáním
```
node --test testy/scena.test.ts
node --test testy/prohlizec.test.ts
node --test testy/systemy.test.ts
node --test testy/vyvoz.test.ts
node --test testy/hrac.test.ts
node --test testy/krajina.test.ts
node --test testy/blender.test.ts
node --test testy/zivy.test.ts
node --test testy/zdroje.test.ts
node --test testy/enginy.test.ts
node --test testy/react.test.ts
node --test testy/knihovny.test.ts
node --test testy/porovnani.test.ts
node nastroje/karty.mjs
node nastroje/prvky.mjs
node nastroje/veci.mjs
node nastroje/lint.mjs sablony
node nastroje/nahled.mjs sablony/threejs
node nastroje/nahled.mjs nastroje/test-scena
node nastroje/over-recepty.mjs --out <složka mimo projekt>
```
Rozbitá scéna musí dál hlásit všech 9 chyb. Snímky z receptů si prohlédni, čísla nestačí. Ukonči po sobě prohlížeče a Blendery.

## Stav
- [x] Příprava: návrh, karty, recepty, šablony, jádro kontroly
- [x] F0 ověření nápadu (8 z 10), místní three.js a repozitář (zveřejněný 31. 12. 2026)
- [ ] F1 jádro na webu (hotové a otestované), měření přínosu s ISTA 6 ze 6; čtvrté kolo s ISTA a Q4 i opakování proběhlo, podmínka opakování nesplněná: ponorka s modulem je rozbitá (`mereni/kolo4.md`)
- [x] F2 vývoz, zkouška dílu, tři vlny herních systémů a šest vln knihovny (s modelem jen první vlna obou)
- [x] F3 Blender (testy prošly na 4.2 i 5.3.1, s modelem jedna povedená úloha)
- [x] F4 všechny enginy s místními knihovnami, testy běží se zavřenou sítí, s modelem prošly React a Babylon.js, hra v Pandě ne (`mereni/zkouska-nastroju.md`)
- [x] F5 textury a zdroje (stažení z Poly Haven ověřené skutečným souborem)
- [ ] F6 živý Blender a plný audit hotové, zbývá zkouška s uživatelem v okně
- [x] F7 vydání 0.1.0 na GitHubu; záznam v obchodě Golema a pravidla v něm čekají na uživatele

## Rozhodnutí
Základní rozhodnutí D1–D12 jsou v návrhu, kapitola 11. Další sem s datem:
- 2026-12-28: `three` zůstává na 0.187.0, protože `postprocessing` 6.39.6 podporuje jen nižší verze než 0.188.
- 2026-12-28: Chyba překladu shaderu má vlastní kód `SHADER_ERROR`. Objekt jinak jen tiše zmizí.
- 2026-12-28: Opora se v auditu přenáší dotykem kvádrů (podlaha → zeď → strop, obraz). Bez toho kontrola posílala model „opravovat“ správně postavené místnosti.
- 2026-12-28: `at.save(path)` bere cestu k souboru `.blend`, ne složku.
- 2026-12-29: Server nemá žádnou závislost. Protokol MCP je napsaný ručně v `server.ts`, stačí na něj pár zpráv.
- 2026-12-29: `meta` dílu se čte ze souboru jako zápis hodnot (`readLiteral`), nespouští se. Proto v něm nesmí být výpočet ani volání.
- 2026-12-29: Prohlížeč se ovládá rourou (`--remote-debugging-pipe`), ne portem. Nikdo jiný se k němu nepřipojí a s koncem serveru skončí.
- 2026-12-29: Projekty vznikají ve složce, se kterou Golem pracuje. Když je to složka samotného Golema (`ATELIER_GOLEM`), v `data/atelier3d`. `ATELIER_PROJECTS` má přednost.
- 2026-12-29: Verze se uloží, jen když se kód od minula změnil, a drží se jich 20. Hlídá se jen kód; `assets/` a poznámky `restore` nemění.
- 2026-12-29: `check_scene` nemá `offline`. Internet je vypnutý vždy, projdou jen knihovny z cdn.jsdelivr.net v přesné verzi. Od přidání `vendor/` se to týká jen ostatních enginů a starších projektů.
- 2026-12-29: Při vývoji bývá modul zapojený v Golemovi přímo z pracovní složky. Rozbitá změna v `src/` nebo `skills/` se projeví hned, proto před koncem práce vždy pusť testy.
- 2026-12-29: Odkaz `blender-headless` ve `skills/` není. Server zatím Blender neumí, na ten má Golem vlastní dovednost. Vrátí se s fází 3.
- 2026-12-29: Popis nástroje musí vyjmenovat **všechna** pole i u vnořených položek. llama.cpp podle něj omezuje, co model smí napsat, a nevyjmenované pole nikdy nepřijde. Hlídá to test.
- 2026-12-29: `folder` s prázdnou složkou = projekt přímo v ní. Model jinak hotové soubory přesouval a ztratil verze.
- 2026-12-29: Pohledy zleva, zprava a shora drží vzdálenost hlavní kamery. Podle velikosti celé scény byla u krajiny hlavní věc jen tečka.
- 2026-12-29: U hry zpráva vypíše, co na začátku není vidět. Je to poznámka, ne chyba: ozdoby mimo obraz vadit nemusí.
- 2026-12-29: Hlášení ze souboru, který stránka nenačetla, je jen informace.
- 2026-12-29: Vydání je odložené, nejdřív se dokončí program. README, licence, instalace i testy pro GitHub jsou připravené, před vydáním doplň, co přibylo.
- 2026-12-29: Přibylo 12 pravidel a 5 receptů z dalších přepisů, veřejných sad návodů a vlastních znalostí. Postupy jsou přepsané vlastními slovy, zdroje v `docs/08-zdroje.md`. Vylepšení nástrojů z průzkumu jsou v plánu ve fázi 2.
- 2026-12-29: Herní systémy jsou v `sablony/hra/systems/`. Každý soubor má `meta` (jen pevné hodnoty: `about`, `needs`, `params`, `api`) a `create(game, p)`; stav vrací do začátku v `game.on('restart')`. Co vzniklo před prvním restartem (`initial`), se obnoví, ostatní zmizí. Systém `camera` je v `game.cam`, protože `game.camera` je kamera three.js. Kód modelu běží v bloku `{ }`, aby si mohl pojmenovat proměnné stejně jako šablona. Po změně spusť `testy/systemy.test.ts`.
- 2026-12-29: `weather` upravuje shader materiálů stojících věcí (mokro, sníh); co se hýbe, má `userData.float` a zůstává beze změny. Obloha se netónuje, protože three.js míchá mlhu až po tónování. Světlo za hry nepřidávej, scéna se zasekne: připrav ho předem s nulovou silou.
- 2026-12-29: `story` a okna v `hud` drží hru přes `game.hold('menu')`. Konec pauzy maže zapamatované stisky, jinak E, které zavřelo rozhovor, ho hned otevře.
- 2026-12-29: Stav světa ukládá část `svet` v `save.js`: nová věc v `objects` s trvalým stavem potřebuje `reset` i `load`.
- 2026-12-29: `docs/09-herni-prvky.md` vyrábí `nastroje/prvky.mjs` z `sablony/hra/prvky.json`. Prvek připiš ke kartě, jen když ho karta opravdu popisuje.
- 2026-12-29: Knihovna věcí (`sablony/threejs/things/`) ukládá návod na tvar, ne tvar: generátory a jedna tabulka `species.js`, žádné textury ani modely. Celá složka smí mít nejvýš 1 MB, hlídá to `nastroje/veci.mjs`. Uživatel chce knihovnu bez zbytečného místa na disku.
- 2026-12-29: Všechny věci sdílejí jeden materiál `veci`. Jeho uniform `uThingNear` schová listí těsně před kamerou; kontrola ho v bočních pohledech zvětší, jinak by v lese skončila v koruně.
- 2026-12-29: `docs/10-knihovna-veci.md` vyrábí `nastroje/veci.mjs` z `katalog.json`. Zadání z měření přínosu mají cíl „až po měření“ a hotová věc pro ně nesmí vzniknout.
- 2026-12-29: Díl s `place` (krajina) se staví až po ostatních, aby se jim vyhnul. Díl s `ground` určí barvu a kresbu terénu, dokud ji terén nemá v `params`.
- 2026-12-29: `vendor/three` je nezměněná kopie z npm bez částí pro WebGPU. Ručně ji neupravuj, test hlídá otisky z `vendor/otisky.json`. Projekt dostane jen soubory, které jeho kód používá (`src/libraries.ts`); šablonám v modulu ji půjčí `serve.ts`.
- 2026-12-30: Překážku vypíná a zapíná `world.collide(s, on)`, `true` = drží. Původní `toggle(s, off)` nebyl v popisu a model ho pochopil obráceně, takže hra nešla vyhrát. Každá funkce, kterou má model volat, patří do `meta.api`.
- 2026-12-30: Výjimka se hlásí řádkem v kódu projektu, ne v `vendor/`, `systems/` ani `things/` (`guilty` v `preview.ts`, `lineOf` v `runtime.js`). Po chybě se `NO_HOOK` nehlásí, model by opravoval následek.
- 2026-12-30: `scatter` sází kolem `at`. Dřív ho mlčky ignoroval.
- 2026-12-29: Server ukončuje jen prohlížeče, které sám spustil, nikdy podle jména programu.
- 2026-12-30: Vývoz do HTML dává moduly do import mapy jako `blob:` a jména přepisuje na `@/cesta`; `fetch` a `src` obsluhuje vložený kód. Soubor se před uložením otevře z disku a cokoli mimo něj je chyba, protože na tomhle počítači by chybějící soubor vedle ležel a nic by se nepoznalo.
- 2026-12-30: `preview_part` staví díl skutečným `buildScene`, ne vlastní cestou. `PARAM_DEAD` se hlásí, jen když stavba parametr vůbec nečte: rychlost nebo vlny změnu tvaru neudělají a šlo by o falešný poplach.
- 2026-12-30: Funkce `studio`, `boot` a `convert` běží v prohlížeči, server je posílá jako text. Nesmí používat nic zvenku.
- 2026-12-30: `check_scene` hru zahraje (`nastroje/hrac.js`). Poplach smí dělat jen z jistoty, zbytek patří do poznámky: falešný poplach model opravuje tak dlouho, až něco rozbije. Každá změna v `hrac.js` se zkouší i na hrách v pořádku (`testy/hrac.test.ts`, recepty `hra-*`).
- 2026-12-30: `hodiny.js` nahrazuje časovače a náhodu ve stránce jen při kontrole hry. Dokud se nezavolá `take()`, běží čas normálně. `objects.spots` a `items.ground` čte jen zkušební hráč, do `meta.api` nepatří.
- 2026-12-30: Blender: skript od modelu pouští `nastroje/blender_beh.py`. Hlídá ho kontrola kódu, `sys.addaudithook` a obalené `bpy.ops`; co Blender zapisuje sám z C (třeba `image.save`), hlídané není. Nikde netvrď, že je to pískoviště.
- 2026-12-30: Náhled modelu se fotí v prohlížeči z GLB, ne v Cycles: je to za tři vteřiny a ukáže i to, co by se na webu ztratilo (`NOT_BAKED`).
- 2026-12-30: Nástroj čeká na Blender nejvýš 45 s, potom vrátí `JOB`. Golem má na volání limit 120 s, pokud nastavení neřekne jinak.
- 2026-12-30: Dovednost `blender-headless` se nevrací, postup pro Blender je součást `atelier-3d`.
- 2026-12-30: Kolo funkce (`functionRound` v `report.ts`) přijde jednou před kolem detailů, když je stránka hra nebo má tlačítka. Od druhé kontroly i s varováními: hra ve vodě čistou kontrolu mít nemusí a připomínka by nikdy nepřišla.
- 2026-12-30: `FLOATING` slučuje víc než tři věci stejného jména do jednoho řádku. Dřív se mezi 26 mincemi a minami ztratila věž ponorky, která chybou opravdu byla.
- 2026-12-30: `ONE_WAY` a `LEFT_BEHIND` hledá zkušební hráč jen u hry bez `game.player`. Hráčova věc je ta, kterou hýbou aspoň dvě klávesy a žádná jiná stejně často; jinak mlčí.
- 2026-12-30: `LOOSE_END` pozná závěs podle jména dílu, `VIEW_BLOCKED` se neměří u hry. Vyzkoušeno na 24 výsledcích měření bez falešného poplachu.
- 2026-12-30: Další měření jen s modelem ISTA (pokyn uživatele): nejdřív srovnání bez učení, potom druhé kolo s učením v oddělené kopii Golema.
- 2026-12-30: Počet vykreslení je chyba, jen když scéna není plynulá (pod 45 snímků) nebo jich je přes 1 200. Jinak model kvůli němu mazal stromy a přepisoval hotové díly.
- 2026-12-30: Rada u kódu, který našel jistou chybu, nesmí končit „je-li to záměr, nech to“. Model tím odbyl chybějící šipku.
- 2026-12-30: `SCORE_JUMP` hlídá jen počítadlo tvaru „x / y“ a jen nárůst v několika snímcích za sebou, aby mince za pět bodů poplach nedělala.
- 2026-12-30: Vlastní knihovna dílů (`src/library.ts`) je jediné místo mimo projekt, kam modul zapisuje. Díl v ní smí používat jen three.js, `surfaces.js` a `things/`, aby fungoval v každém projektu.
- 2026-12-30: Předměty z `things/made.js` a dalších tabulek se píší jako krátký zápis tvarů, ne kód. Pohyb zvířat a lidí počítá vertex shader, takže stovka kusů stojí jedno vykreslení. Při vývozu do GLB se pohyb, kov a svit ztratí.
- 2026-12-30: Stádo má `userData.helper`, jinak kontrola hlásila létající ptáky jako `FLOATING`.
- 2026-12-30: Herní systémy `ropes`, `language` a `debug` jsou samostatné, `debug` se zapne i adresou `?ladeni`. Texty rozhraní v `hud.js` jdou přes `loc()`, nový text připiš i do anglického slovníku v `language.js`.
- 2026-12-30: `export_project` s `format: "app"` přidá k jednomu HTML popis aplikace a service worker. Jeho verze je otisk stránky, takže nový vývoz starou kopii v prohlížeči nahradí.
- 2026-12-31: Babylon.js a PlayCanvas se neměří vlastním auditem, ale na zrcadle scény ve three.js (`nastroje/zrcadlo.js`). Nové pravidlo v `audit.js` tak platí všude; má-li rada jinou podobu, připiš ji do `atelierHints`.
- 2026-12-31: Nástrojů je čtrnáct a víc jich nebude. Limit popisů se zvedl z 10 200 na 13 000 znaků.
- 2026-12-31: `find_asset` stahuje jen z adres v `HOSTS`. Testy mají místní napodobení katalogu a z internetu nic neberou. `enginy.test.ts` a `react.test.ts` běží se zavřenou sítí (`ATELIER_BEZ_SITE=1`), když jsou knihovny ve `vendor/`.
- 2026-12-31: Zábrany pro Blender jsou v `nastroje/blender_hlidka.py`, společné pro běh bez okna i živý. Okno živého Blenderu patří uživateli: modul ho nikdy nezavře a jeho nastavení nemění.
- 2026-12-31: `blender_live` neposílá snímek okna. Uvítací obrazovka na něm ukazovala jména cizích souborů.
- 2026-12-31: Karty tvrdily, že `preview_part`, `run_blender` a další hotové nástroje „v téhle verzi chybí“. Seznam `MISSING` v `cards.ts` je pryč. Kola měření do 30. 12. 2026 s tím běžela.
- 2026-12-31: React jde jen s místní kopií (`vendor/react`, `vendor/esbuild`). Síť esm.sh je za `ATELIER_REACT_ZE_SITE=1` jen pro testy, bere si k balíčkům další bez pevné verze.
- 2026-12-31: `check_scene` nikdy nespouští Python z projektu Panda3D. Běží bez ptaní a obešla by schvalování příkazů.
- 2026-12-31: Knihovny stahuje jen `nastroje/knihovny.mjs --ano` a jen podle otisků v `knihovny.json`. Seznam měň s novou verzí knihovny, `--ano` patří uživateli. `vendor/esbuild` a `vendor/panda3d` jsou mimo git.
- 2026-12-31: Blender 5 má operátory jako objekty z C, hlídka zápisu se na ně věší přes `_op_create_function`, na Blender 4 přes `_BPyOpsSubModOp`. U neznámé verze spouštěč schválně skončí chybou. Zkouška na jiné verzi: `ATELIER_BLENDER=<cesta>` a `blender.test.ts`, `zivy.test.ts`.
- 2026-12-31: Zkouška nástrojů s ISTA: 4 z 5, podrobnosti v `mereni/zkouska-nastroju.md`. Engine jiný než three.js má v dovednosti vlastní řádek tabulky; ve větě pod ní ho model přehlédl.
- 2026-12-31: Hlášení `THREE.Clock` a `PCFSoftShadowMap` z konzole se zahazují, dělají je knihovny pro React. Vlastní kód hlídá `zastarale-api.json`.
- 2026-12-31: Panda má pomůcky v `sablony/panda3d/atelier_panda.py`, kopírují se do projektu. Klávesy se zkouší jen přes `press`, který jména ověří v `ButtonRegistry`. Zkouška přes `game.keys[…]` překlep ve jménu nepozná.
- 2026-12-31: Balíček k vydání dělá `nastroje/balicek.mjs` ze souborů připravených v gitu a přidá `vendor/esbuild`. Panda3D v něm není. Obchod dostane Node 24.22.3, stejný, na kterém běží testy.
- 2026-12-31: Obchod spouští server s pracovní složkou modulu, a tu odebrání smaže. Projekt proto uvnitř modulu nikdy nevznikne (`home()`) a odpovědi v tom případě dávají úplnou cestu (`here()`). `over-balicek.mjs` server spouští stejně jako obchod.
- 2026-12-31: Jezero, štíty a sníh jsou parametry dílu `terrain`, ne nový díl; s výchozími hodnotami musí terén zůstat bajt po bajtu stejný, hlídají to otisky v `testy/krajina.test.ts`.
