# Změny

## 0.1.0 – 31. 12. 2026

- MCP server se čtrnácti nástroji. Nemá žádnou závislost, stačí mu Node.js.
- Kontrola scény měří, co z obrázku není poznat: vznášející se a rozpojené díly, ploché světlo, kov bez odrazů, zastaralé API, zamrzlou stránku. Vrátí nejvýš tři věci k opravě a jeden obrázek se čtyřmi pohledy.
- U hry vypíše, co hráč na začátku nevidí, a sama ji zkusí zahrát: pozná mimo jiné zavřenou cestu, mrtvé klávesy, místo, ze kterého se hráč nedostane zpátky, a předmět, který se započítá víckrát.
- Před leštěním vzhledu připomene kolo funkce: hra a věc s tlačítky musí nejdřív fungovat.
- 22 hotových herních systémů: hráč, kamera, nepřátelé, boj, zbraně, předměty, dveře a pasti, rozhraní, zvuk, efekty, ukládání, počasí a denní doba, příroda, rozhovory a úkoly, zkušenosti a dovednosti, vozidla, lana a látky, překlady, ladění. Zapnou se jedním `game.setup`.
- Přehled 807 herních prvků: 730 jich je v systémech nebo na kartách, u ostatních je důvod, proč ne.
- Kontrola umí pohyb ve třech snímcích, předlohu vedle výsledku, blikající plochy v jedné rovině a vypíše, co se od minula změnilo navíc.
- Vývoz do jednoho HTML, do složky pro web, kterou jde nainstalovat jako aplikaci, a do GLB. Povedený díl jde uložit pro další projekty.
- Blender bez okna: skript s kontrolou, měření modelu, pečení, zjednodušení, převody a zkouška pro 3D tisk.
- Knihovna věcí: přes 1 200 druhů (rostliny, zvířata, lidé, nábytek, stavby, vozidla, jídlo a další), 16 vodních a ohnivých jevů a 27 krajin počítaných z kódu, čtyři období a 20 stavů. Na disku má asi 720 kB, nic se nestahuje. Hledá se česky i anglicky přes `list_parts`.
- Knihovny three.js, Babylon.js, PlayCanvas, A-Frame, CesiumJS a React jsou součástí modulu, stavba běží bez internetu.
- Zrušená kontrola skončí hned, dřív modul ještě 5 sekund čekal na zavřený prohlížeč.
- Návrat ke kterékoli z posledních 20 verzí projektu.
- Terén s jezerem, štíty a sněhem, světlo rozbřesku s ranní oblohou a mlhou. Pod hladinou neroste nic suchozemského.
- 71 karet: 36 pravidel, 9 enginů a 26 receptů s kódem, který se dá spustit.
- Tři šablony: scéna z dílů, místnost nebo věc, hra. 18 hotových dílů a 24 povrchů kreslených kódem.
- Babylon.js, PlayCanvas, A-Frame, CesiumJS a React Three Fiber: šablona, kontrola a vývoz. Panda3D: šablona, hotové tvary, zkouška klávesami a hodnocení snímku.
- Bezešvé textury jako soubory a volné modely, textury a oblohy z Poly Haven a ambientCG i se zápisem licence.
- Živý Blender: práce s uživatelem v jednom okně.
- Dovednost pro Golema a Claude Code.
- Instalace jedním souborem `Instalovat.cmd`, hotové projekty otevírá `Otevrit.cmd`.
