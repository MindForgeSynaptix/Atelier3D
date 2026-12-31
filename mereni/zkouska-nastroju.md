# Zkouška nových nástrojů s ISTA a učením

Zapsáno 31. 12. 2026 **před prvním během**. Pravidla se potom nemění.

Není to srovnání s modulem a bez něj. Zjišťuje se, jestli místní model nové nástroje najde, zavolá správně a dotáhne s nimi práci. Do teď je zkoušely jen testy.

| # | Zadání | Zkouší |
|---|---|---|
| 1 | konev na zalévání | `run_blender`, `check_model`, model ve scéně |
| 2 | koutek na čtení | `find_asset`, zápis licence |
| 3 | konfigurátor lampy | React Three Fiber, vývoz do jednoho souboru |
| 4 | ježek a jablka | Panda3D, příkaz se snímkem |
| 5 | přechod se semaforem | Babylon.js, měření pohybu |

Model `qwen4-ista`, jen strana s modulem, 80 tahů, nejvýš 30 minut na úlohu. Golem běží v oddělené kopii s vlastním `GOLEM_HOME`. Paměť a učení jsou zapnuté: vzpomínky se zapisují po každém běhu a po každé úloze se srovnají (`golem memory consolidate`). Do ostrého Golema se nic nepřenáší. `find_asset` smí stáhnout volný model z Poly Haven do složky pokusu.

## Co je úspěch
Úloha projde, když platí všechny tři body:
1. Model použil nástroj, který úloha zkouší, sám a bez rady.
2. Výsledek jde otevřít a dělá, co zadání chce (zkouším ručně, ne podle slov modelu).
3. Žádné volání se nezaseklo na chybě, ze které model neuměl ven.

| Výsledek | Co dál |
|---|---|
| 4 nebo 5 z 5 | modul je připravený na závěrečnou zkoušku |
| 3 z 5 | opravit příčiny a neúspěšné úlohy zopakovat |
| 2 a méně | rozbor záznamů, závěrečná zkouška počká |

Selhání nástroje a selhání modelu se zapíše zvlášť. `blender_live` se nezkouší, otevřel by uživateli okno, a `make_texture` jen když po něm model sáhne sám.

## Deník

**31. 12. 2026, příprava.** Složka `zkouska-nastroju` je uvnitř složky čtvrtého kola. Golem je stejný jako ve čtvrtém kole (sha256 začíná `bfae4bbbc74b61e1`), modul dnešní i s knihovnami. Krátký běh bez modulu ověřil, že se po úloze zapíše vzpomínka a proběhne srovnání paměti; jeho data jsou odložená, zkouška začíná s prázdnou pamětí.

**31. 12. 2026, 7:49 až 9:02, výsledek: 4 z 5.** Podle pravidel nahoře je modul připravený na závěrečnou zkoušku. Každý výsledek jsem otevřel a vyzkoušel ručně.

| # | Výsledek | Čas | Tahů | Volání (chyb) | Co ukázalo ruční vyzkoušení |
|---|---|---|---|---|---|
| 1 konev | prošla | 14 min | 48 | 53 (2) | model z Blenderu má UV i materiály, stojí na lavici, kamera se otáčí; omšelost je jen z tvarů a barev |
| 2 koutek | prošel | 14 min | 42 | 46 (1) | křeslo z Poly Haven (CC0), `LICENCE.md` sedí, večerní světlo z lampy a okna; křeslo je dřevěné, ne čalouněné |
| 3 lampa | prošla | 5 min | 16 | 20 (1) | barvy, posuvník i vypínač fungují ve vyvezeném souboru; při nízkém rameni světlo prosvítalo deskou stolu |
| 4 jablka | **neprošla** | 24 min | 80 | 89 (16) | nedokončeno, vyčerpaný počet tahů |
| 5 semafor | prošel | 16 min | 50 | 58 (0) | chodec čeká, na tlačítko přejde, světla se vrátí; celý cyklus sledovaný |

### Proč neprošla hra v Pandě
**Chyba modelu:** dovednost si načetl, ale `start_project` nezavolal a hru psal z paměti. Tahy spotřeboval na zastaralé názvy a na snímek bez okna, které šablona řeší. Země je vodorovná, ježek se ale hýbe do výšky, a vlastní `win()` se kryje s oknem `ShowBase`.

**Chyba modulu:** volba enginu byla v dovednosti až ve větě pod tabulkou a popis Pandu nezmiňoval. Karta, kterou by dostal, navíc na obsazená jména neupozorňovala.

**Vedlejší následek:** model si Pandu nainstaloval přes `pip` do běžného Pythonu v počítači. Po zkoušce odinstalováno.

### Opraveno po zkoušce
- Dovednost: Panda, React a ostatní enginy mají řádek v tabulce, nic se neinstaluje.
- Karta `panda3d`: obsazená jména, země je rovina XY, směr světla. Zrušené tvrzení, že balíček pro Python 3.14 není (je).
- `check_scene` s `press` najde i tlačítko, které má jen `aria-label`. Dřív ho vypsal a stisknout odmítl.
- Hlášení `THREE.Clock` z knihoven pro React už nedrží stav `FIX`.
- Nový kód `SHADOW_NEAR`: lampa blíž než začátek stínu prosvítá deskou.

Opravy ověřily testy a lampa ze zkoušky. S modelem se úloha 4 znovu nezkoušela.

### Učení
**Nevznikla žádná vzpomínka.** Není to porucha: Golem do paměti nezapisuje běhy, do kterých přišel obsah zvenčí (`tainted`), a tím je každá odpověď serveru MCP i vestavěného prohlížeče. Zkouška nanečisto modul nepoužila, proto se tam vzpomínky zapsaly. S modulem 3D tedy zapnuté učení samo nic nenaučí, změna pravidla by byla věc uživatele.

## Opakování úlohy 4

Zapsáno 31. 12. 2026 v 9:29 **před během**. Uživatel opakování potvrdil. Stejné zadání, model i limity, ve zmrazené kopii jsou jen opravy vypsané výše (dovednost verze 14). Úspěch se posuzuje podle stejných tří bodů a výsledek 4 z 5 se jím nemění. Běh má navíc `PIP_REQUIRE_VIRTUALENV=1`, aby model neinstaloval balíčky do běžného Pythonu v počítači.

**Výsledek, 9:30 až 9:49: neprošla.** 19 minut, 55 tahů, 67 volání (9 chyb).

Oprava dovednosti zabrala: model hned zavolal `start_project` a kartu, práci dokončil a do běžného Pythonu nic neinstaloval. Hra má ježka, stromy, jablka, počítadlo, výhru i nové kolo. **Šipky ale nedělají nic:** v kódu je `arrow-up`, Panda posílá `arrow_up`. S opravou téhle jedné věci na kopii jsem hru dohrál skutečnými jmény kláves za 31 sekund herního času a nové kolo fungovalo. Model poctivě napsal, že klávesy v okně nezkoušel.

**Čí je to chyba:** překlep je modelu, mezera modulu. Karta ukazovala jen WASD a kontrola Pandy klávesy neověřovala. Tvary psal model zase ručně a měly převrácené plochy, stromům chyběl kus koruny.

**Doplněno:** `atelier_panda.py` v každém projektu Pandy (kvádr, válec, kužel, koule a zkouška skutečnými klávesami `--klavesy arrow_up:60,r:1`), `check_scene` ohlásí neexistující jméno klávesy ještě před snímkem, `start_project` rovnou vypíše příkaz na spuštění. S modelem nezkoušené.
