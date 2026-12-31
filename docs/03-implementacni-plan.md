# 03 – Implementační plán

Osm fází. Každá končí něčím, co jde vyzkoušet, a podmínkou, bez které se nepokračuje. Rozsah: **S** pár souborů, **M** jedna ucelená část, **L** víc částí, které na sobě závisí.

```mermaid
flowchart LR
    F0[0 Ověření nápadu] --> F1[1 Jádro na webu]
    F1 --> M{Pomáhá to<br/>malému modelu?}
    M -->|ano| F2[2 Vlastní díly<br/>a předání]
    M -->|ne| Z[Upravit karty,<br/>zprávy, díly]
    Z --> F1
    F2 --> F3[3 Blender]
    F2 --> F4[4 Další enginy]
    F3 --> F5[5 Textury a zdroje]
    F4 --> F5
    F3 --> F6[6 Živý Blender]
    F5 --> F7[7 Vydání]
    F6 --> F7
```

Fáze 3 a 4 na sobě nezávisí, pořadí jde prohodit.

---

## Fáze 0 – Ověření nápadu
**Cíl:** levně zjistit, jestli karty a měřená kontrola pomůžou Qwenu, dřív než vznikne server.

| Úkol | Rozsah | Poznámka |
|---|---|---|
| Šest zkušebních zadání a pravidla hodnocení | S | seznam a postup v [05](05-testovani-a-provoz.md#měření-přínosu); napsat **před** prvním během a pak neměnit |
| Běh bez pomoci | S | samotný Golem, oddělený `GOLEM_HOME` |
| Běh s pomocí bez serveru | S | dovednost, karty a `nahled.mjs` spouštěný příkazem |
| Místní kopie knihoven `vendor/` | S | three.js hotové 29. 12. 2026: otisk ověřený proti npm, soubory hlídá test. Ostatní enginy ve fázi 4 |
| Repozitář, `package.json`, licence | S | zveřejněné 31. 12. 2026 |

**Hotovo, když:** jsou uložené výsledky obou běhů a je zapsané rozhodnutí, co v kartách nebo zprávách změnit.

**Stav 29. 12. 2026: podmínka pro fázi 1 je splněná, pomoc vyhrála 8 z 10.** První kolo přínos nepotvrdilo: uživatel naslepo vybral výsledek s pomocí ve 2 případech ze 6. Karty a stavebnice se opravily podle [tabulky příčin](../mereni/README.md) a [druhé kolo](../mereni/kolo2.md) na deseti jiných zadáních dopadlo 8 z 10. Místní kopie three.js přibyla 29. 12. 2026.

---

## Fáze 1 – Jádro na webu
**Cíl:** nástroje `start_project`, `get_card`, `list_parts`, `update_scene`, `check_scene`.

| Soubor | Úkol | Rozsah |
|---|---|---|
| `src/server.ts` | tenká obálka MCP, žádná logika; na stdout jde jen protokol | S |
| `src/project.ts` | založení ze šablony, bezpečné jméno a cesta, uložení a návrat verzí | M |
| `src/scene.ts` | ověření `scene.json` před zápisem, sloučení změn podle `id` | M |
| `src/parts.ts` | přečte `meta` dílů **bez spuštění jejich kódu** (jen jako zápis hodnot) | S |
| `src/cards.ts` | hledání karet podle `id`, kódu chyby a slov z `when` | S |
| `src/preview.ts` | převod z [nahled.mjs](../nastroje/nahled.mjs) a [audit.js](../nastroje/audit.js), složený obrázek 2 × 2 | M |
| `src/report.ts` | zkrácení na tři opravy, řádek `NEXT:`, porovnání s minulou kontrolou | S |

Referenční chování: [runtime.js](../sablony/threejs/src/runtime.js) hlásí stejné kódy chyb, jaké má vracet `update_scene`.

**Hotovo, když:**
- maják vznikne jen voláním nástrojů, bez ručního zásahu do souborů,
- [rozbitá scéna](../nastroje/test-scena/) vrátí všech 9 chyb a zpráva má do 4 tisíc znaků,
- `restore` vrátí scénu i díly přesně do předchozího stavu,
- po ukončení serveru neběží žádný prohlížeč,
- **měření přínosu splní podmínku z [05](05-testovani-a-provoz.md#měření-přínosu)**. Když ne, dál se nestaví a hledá se příčina.

**Stav 29. 12. 2026: postavené, zbývá měření.** První čtyři podmínky hlídají testy ve složce [testy](../testy/) a prošly: maják jen voláním nástrojů, všech 9 chyb ve zprávě do 4 tisíc znaků, přesný návrat verze, žádný prohlížeč po konci ani po zabití serveru. Popisy pěti nástrojů zaberou asi 1 200 tokenů. Skutečný klient Golema (`golem-mcp`) se se serverem spojil a zavolal všech pět nástrojů včetně obrázku. 

**První běh s modelem 29. 12. 2026** (ISTA, oddělený Golem, scéna se schránkou a minigolf, bez porovnání stran): model použil server sám a podle postupu. První kolo odhalilo chyby, které vlastní testy najít nemohly, po opravě se obě zadání zopakovala.

| | první kolo | po opravách |
|---|---|---|
| schránka u cesty | 948 s, 58 volání, 3 chyby; polohy a rozmístění model zapsal ručně do `scene.json` | 553 s, 34 volání, 0 chyb; celá scéna přes `update_scene` |
| minigolf | 665 s, 33 volání; míček na začátku mimo obraz | 791 s, 41 volání; kameru i míček opravil sám, hra jde dohrát |

Každé zadání běželo po opravě jen jednou, čísla proto ukazují jen to, že server funguje, ne jak moc pomáhá.
 Plné měření je 108 běhů, tedy přes den počítání, a rozhoduje o něm uživatel.

---

## Fáze 2 – Vlastní díly a předání
**Cíl:** `preview_part`, `export_project`, větší katalog.

| Úkol | Rozsah |
|---|---|
| ~~Ateliér pro jeden díl s postavou 1,75 m pro měřítko~~ hotové 30. 12. 2026 | S |
| ~~Kontrola smlouvy dílu: `meta`, počátek dole, jména, náhoda jen přes `rng`~~ hotové, navíc krajní hodnoty parametrů | S |
| ~~Vývoz do jednoho HTML a do GLB~~ hotové 30. 12. 2026. ZIP a Vite až ve fázi 4 | M |
| ~~Dalších asi 15 dílů~~ nahradila je knihovna s 1200 věcmi a díly `herd` a `effect`, 30. 12. 2026 | L |

**Knihovna věcí podle seznamu uživatele (29. 12. 2026).** Seznam „3D World Asset Library“ má 1806 položek ve 38 oblastech, přehled je v [10](10-knihovna-veci.md). Podmínka uživatele: nesmí zabírat zbytečné místo. Knihovna proto ukládá návod na tvar, ne modely a textury.

| Vlna | Obsah | Rozsah | Stav |
|---|---|---|---|
| 1 | příroda: 251 druhů, 27 krajin, 4 období, 20 stavů, 15 nových povrchů | L | hotová |
| 2 | předměty a nábytek: nádoby, světla, jídlo, nářadí, táboření, farma | L | hotová 30. 12. 2026 |
| 3 | stavby, cesty a památky: moduly zdí, střech a oken, ploty, ruiny, hřbitov, jeskyně a doly | L | hotová 30. 12. 2026 |
| 4 | zvířata a hmyz: čtyřnožci, ptáci, ryby, plazi, hmyz, kostry | L | hotová 30. 12. 2026, pohyb počítá grafická karta |
| 5 | stroje a vozidla, fantasy a sci-fi, oblečení a zbraně | L | hotová 30. 12. 2026 |
| 6 | voda a efekty: vodopád, peřeje, kaskáda, stopy v terénu, popínavé rostliny | M | hotová 30. 12. 2026 |

Ze seznamu je pokryto 1771 položek, 13 je vynechaných s důvodem a 11 čeká, protože by napovídaly v měření (zastávka, skleník, altán, kolotoč, výtah, vlak, ponorka, ovce). S malým modelem jsou vyzkoušené jen rostliny a krajiny z první vlny.

**Herní systémy podle seznamu uživatele (29. 12. 2026).** Seznam má 807 položek ve 27 oblastech, přehled je v [09](09-herni-prvky.md). Místo jednotlivých věcí vznikl registr komponent: každý systém má závislosti, parametry, funkce a události a zapíná se v `game.setup`.

| Vlna | Systémy | Stav |
|---|---|---|
| 1 | player, camera, world, input, figure, combat, weapons, enemies, objects, items, hud, sound, effects, save | hotové, zkouší je [systemy.test.ts](../testy/systemy.test.ts) |
| 2 | weather, story, progress, vehicle; ukládání stavu světa | hotové, zkouší je [systemy.test.ts](../testy/systemy.test.ts) |
| 3 | ropes, language, debug; ležení, pohled diváka, pomoc s mířením, doplňky zbraní, dozvuk, velká mapa, snazší ovládání, přenášení věcí; tři nové karty | hotové 30. 12. 2026, zkouší je [systemy.test.ts](../testy/systemy.test.ts) |

**Vylepšení z průzkumu 29. 12. 2026**, seřazená podle poměru přínosu a práce:

| Úkol | Proč | Rozsah |
|---|---|---|
| ~~**Zkušební hraní**~~ hotové 30. 12. 2026 v [hrac.js](../nastroje/hrac.js): bez ovládání, klávesy a myš, průchod hrou až k výhře, porovnání nového kola. `NO_PROGRESS` je jen poznámka, náhodné mačkání nic nedokazuje | kontrola nepoznala hru, která nešla vyhrát | M |
| ~~**Splývající plochy:** kód `COPLANAR`~~ hotové | blikání je na snímku málokdy vidět | M |
| ~~**Co se změnilo navíc**~~ hotové | oprava jedné věci často rozbije jinou | S |
| ~~**Pohyb ve třech snímcích**~~ hotové: `motion` a `press` | dnes je vidět jediný okamžik | S |
| ~~**Předloha vedle výsledku**~~ hotové: `reference` | práce podle fotky | S |
| ~~`src/sound.js` a `src/feel.js`~~ | hotové jako systémy `sound` a `effects` | – |
| ~~**Vlastní knihovna dílů**~~ hotové: `export_project` s `format: "part"` | nezačíná se vždy od nuly | M |

Díl `house` je hotový v receptu [vlastni-dil](../recepty/vlastni-dil.md), `portal` v [pocasi-a-portal](../recepty/pocasi-a-portal.md).

**Hotovo, když:** vyvezené HTML běží po otevření dvojklikem bez internetu a každý díl projde `preview_part` s výchozími i krajními parametry bez chyby.

**Stav 30. 12. 2026: hotové.** Obě podmínky hlídá [vyvoz.test.ts](../testy/vyvoz.test.ts), každou věc z knihovny ve všech stupních podrobnosti [scena.test.ts](../testy/scena.test.ts). Místní model nové nástroje ani druhou až šestou vlnu knihovny ještě nezkoušel.

---

## Fáze 3 – Blender
**Cíl:** `run_blender`, `check_model`, `process_model`, `job_status`.

| Soubor | Úkol | Rozsah |
|---|---|---|
| `src/blender.ts` | najít Blender, spustit, vybrat z výpisu jen chybu a řádek | M |
| `src/jobs.ts` | úlohy na pozadí se stavem a zrušením | M |
| `blender/atelier_bl.py` | rozšířit [knihovnu](../sablony/blender/atelier_bl.py) o převody a `process_model` | M |
| `src/guard.ts` | zakázané moduly a volání, `BLOCKED_CODE` | S |
| `src/glb.ts` | komprese a zjednodušení přes glTF Transform, ověření `gltf-validator` | M |

**Stav 31. 12. 2026: hotové a otestované na Blenderu 4.2 i 5.3.1, s ISTA vyzkoušené na jedné úloze ([deník](../mereni/zkouska-nastroju.md)).** Proti plánu: kontrola kódu je v Pythonu ([blender_beh.py](../nastroje/blender_beh.py)), protože tam umí číst skript opravdu a hlídat ho i za běhu. Zjednodušení a zmenšení dělá Blender ([uprav_model.py](../nastroje/uprav_model.py)), glTF Transform ani `gltf-validator` nejsou potřeba. Přibyl díl `model`, který GLB postaví do scény, a šablona `model`. Chybí zkouška na 5.x, ten na počítači není.

K tisku (karta `tisk-3d`): `check_model` s volbou `print` změří uzavřenost, nejmenší tloušťku a převisy, `process_model` uloží STL v milimetrech. Rozsah M.

**Hotovo, když:** [sud.py](../sablony/blender/sud.py) projde přes `process_model` se stejným výsledkem jako dnes, chyba ve skriptu vrátí správný řádek, zrušená úloha po sobě nenechá běžet Blender a testy projdou na 4.2 i na nejnovější verzi 5.x.

---

## Fáze 4 – Další enginy
**Cíl:** `start_project(engine=…)` pro všech osm cílů.

| Úkol | Rozsah |
|---|---|
| ~~Šablony `product`, `game`, `empty` pro three.js podle receptů~~ nahradily je `object`, `game` a recepty | M |
| ~~React Three Fiber: překlad přes esbuild při kontrole, projekt jde otevřít i ve Vite~~ hotové; kontrola typů `tsc` vynechaná, stahovala by další desítky MB a chyby najde překlad a prohlížeč | M |
| ~~Babylon.js, PlayCanvas, A-Frame, CesiumJS; společný `sud.glb` v `assets/` projektu~~ hotové 30. 12. 2026; **místní knihovny čekají na svolení ke stažení** | M |
| ~~Panda3D: založení a hodnocení snímku~~ hotové, **skutečný běh čeká na stažení** (asi 70 MB) | M |

**Hotovo, když:** každá šablona projde `check_scene(offline=true)`. Mapové podklady Cesia jsou výjimka, bez internetu stačí přibalená zeměkoule.

**Stav 31. 12. 2026:** čtyři enginy projdou kontrolou a jdou vyvézt, hlídá to [enginy.test.ts](../testy/enginy.test.ts). React a Panda3D hlídá [react.test.ts](../testy/react.test.ts). Knihovny jsou od 31. 12. ve `vendor/` a testy běží se zavřenou sítí. Panda3D opravdu běžela a udělala snímek. Výjimka: Cesium vyvezené do jednoho HTML si knihovnu bere ze sítě.

---

## Fáze 5 – Textury a zdroje
**Cíl:** `make_texture`, `find_asset`.

| Úkol | Rozsah |
|---|---|
| ~~Bezešvé textury: 24 povrchů a šum; vždy barva, drsnost, normála~~ hotové | M |
| ~~Poly Haven a ambientCG: hledání, stažení, kontrola typu a velikosti~~ hotové | M |
| ~~`LICENCE.md` se vede sama~~ hotové | S |
| Průzkum: model z obrázku na 8GB kartě. Nejdřív ověřit licence, paměť a kvalitu, teprve pak rozhodnout; Hunyuan3D licence v EU nedovoluje | M |

**Hotovo, když:** textura 2 × 2 vedle sebe nemá viditelný šev (rozdíl krajních sloupců a řádků měří test) a stažený model prochází `check_model`.

**Stav 31. 12. 2026:** první polovinu hlídá [zdroje.test.ts](../testy/zdroje.test.ts) pro všechny povrchy. Hledání i stažení je vyzkoušené se skutečným katalogem Poly Haven: bedna prošla kontrolou ve scéně i vývozem. Automatický test má místní napodobení. ZIP z ambientCG ze skutečného serveru stažený nebyl. Model z obrázku se nedělá: vyžadoval by stažení několika gigabajtů vah a 8 GB karty zabírá model Golema.

---

## Fáze 6 – Živý Blender a plný audit
**Cíl:** `blender_live`, plný audit pro Babylon.js a PlayCanvas.

| Úkol | Rozsah |
|---|---|
| ~~[most_blender.py](../nastroje/most_blender.py) v okně: každý krok jde vrátit, dialog nezablokuje server~~ hotové | M |
| ~~Obrázek a popis scény pro model bez zraku~~ hotové, místo snímku okna obrázek ze čtyř stran | S |
| ~~Převod auditu na společný popis objektů~~ vyřešené zrcadlem scény ve three.js, [zrcadlo.js](../nastroje/zrcadlo.js) | L |

**Hotovo, když:** uživatel a Golem udělají v jednom okně střídavě pět úprav a nic se neztratí. Zkouší to uživatel, automaticky to ověřit nejde.

**Stav 31. 12. 2026: hotové, zbývá zkouška s uživatelem.** Bez okna to hlídá [zivy.test.ts](../testy/zivy.test.ts), se skutečným oknem prošly tři kroky a krok zpět na Blenderu 4.2.3. Plný audit pro Babylon.js a PlayCanvas hlídá [enginy.test.ts](../testy/enginy.test.ts).

---

## Fáze 7 – Vydání
| Úkol | Rozsah |
|---|---|
| Balíček: server, `vendor/`, karty, šablony, `NOTICE` se všemi licencemi | M |
| Záznam v `config/modules.toml`, vyzkoušet `node.exe` v `${tools}` a `args` ([04](04-mcp-integrace.md#v-obchodě-s-moduly)) | S |
| Pravidla v Golemovi, jen na výslovný pokyn uživatele | S |
| Instalace na čistém počítači bez Node a bez Blenderu | S |
| README s ukázkami a návod pro uživatele | S |

**Hotovo, když:** po instalaci z obchodu vznikne na čistém počítači scéna z jedné věty a bez Blenderu přijde srozumitelné `BLENDER_NOT_FOUND`.

**Stav 31. 12. 2026: verze 0.1.0 vydaná na GitHubu.** Záznam v obchodě Golema a pravidla v něm čekají na pokyn uživatele.

| Úkol | Stav |
|---|---|
| Balíček | hotový, `node nastroje/balicek.mjs`, 21 MB |
| Obchod | vyzkoušený v oddělené kopii Golema s balíčkem z místní adresy ([04](04-mcp-integrace.md#v-obchodě-s-moduly)) |
| Čistý počítač | napodobený: `node nastroje/over-balicek.mjs` běží bez Node, Blenderu, Pandy a sítě v prostředí; skutečný druhý počítač nezkoušený |
| README a návod | hotové, s obrázky ze zkoušek |
| Scéna z jedné věty | splněno s modelem ISTA v kopii Golema s modulem z obchodu: „Vytvoř 3D scénu: horské jezero za rozbřesku.“ Poprvé za 19 minut, ale projekt vznikl ve složce modulu. Po opravě za 22 minut v `data/atelier3d`, a tam zůstal i po odebrání modulu |

Obě scény ukázaly slabinu: model si pokaždé psal vlastní terén s jezerem a ráno vyšlo slabě. Doplněno týž den: `terrain` umí `lake`, `peaks` a `snow`, světlo `dawn`, karta [hory-a-jezero](../recepty/hory-a-jezero.md). Porost už neroste pod hladinou a pohledy ze stran nekončí uvnitř kopce.

Stejná věta potom znovu s modelem ISTA:

| Pokus | Čas | Kola | Výsledek |
|---|---|---|---|
| před doplněním, první | 1124 s | 59 | funkční, jezero jako kráter |
| před doplněním, druhý | 1329 s | 67 | funkční, vlastní terén, ráno skoro není znát |
| s novým terénem | 283 s | 20 | hory, sníh a ráno dobré, hladina ale skončila na dně; opraveno v modulu |
| po opravě | 159 s | 15 | bez výhrad kromě efektu na hladině, kterou model nesměl použít jako povrch; opraveno, s modelem už nezkoušeno |

Každý pokus běžel jednou, je to známka zlepšení, ne měření.

---

## Zatím ne
- **three.js 0.188:** čeká na `postprocessing`. Změní světla (kovy bez prostředí už nebudou černé) a zruší několik průchodů obrazem, proto znovu projít karty a recepty.
- **Gaussian splats:** three.js je umí jen s `WebGPURenderer`, modul stojí na WebGL.
- **Booleany a navigační síť na webu:** `manifold-3d` (Apache-2.0) a `@recast-navigation` (MIT) přidat, až je bude potřebovat konkrétní recept.

---

## Rizika
| Riziko | Jak se pozná | Co s tím |
|---|---|---|
| Pomoc vede model ke vzhledu a pravidla hry nikdo neprověří | výběr uživatele ve čtvrtém kole | jednou připomenout kolo funkce, a to před kolem detailů; přijde i s drobnými varováními |
| Pomoc vede model ke stručnosti a výsledek je chudší | výběr uživatele ve fázi 0 | hlavní věc psát podrobně, jednou připomenout kolo detailů po prvním `OK` |
| Ochrana nástroje shell v Golemovi nepustí Chrome | zjištěno ve fázi 0 | server MCP vyzkoušet v Golemovi hned na začátku fáze 1; záloha je měření přímo ve stránce přes `browser_open`, jak to dělá [atelier.mjs](../mereni/atelier.mjs) |
| Golem načte vedle modulu i starší návod na 3D | fáze 0, tři úlohy ze šesti | odkazy stejného jména ve složce `skills/` modulu, která musí být v `external_dirs` první |
| Malý model nevolá nástroje a píše si vlastní HTML | záznam běhu ve fázi 0 a 1 | upravit popis dovednosti, `NEXT:` v odpovědích, méně nástrojů |
| Popisy 14 nástrojů zaberou moc kontextu | změřit tokeny popisů ve fázi 1 | sloučit nebo přidávat nástroje až podle potřeby |
| Všechny scény vypadají stejně | šest zadání vedle sebe | víc dílů, palet a světel, náhodné semínko podle zadání |
| Model bez zraku nepozná ošklivý výsledek | porovnat běh s obrázky a bez | delší textový popis kompozice, víc měřených pravidel |
| Kontrola hlásí věci, které jsou záměr | ruční projití všech hlášení ve fázi 1 | `float: true`, úprava auditu, ne vypnutí pravidla |
| Nová verze knihovny něco rozbije | `over-recepty` po každé změně verze | verze jsou pevné, zvedají se jen vědomě |

## Co dělat jako první
1. Závěrečná zkouška s modelem ISTA a zapnutým učením v oddělené kopii Golema.
2. Záznam v obchodě Golema a pravidla pro nástroje, až to uživatel řekne.
