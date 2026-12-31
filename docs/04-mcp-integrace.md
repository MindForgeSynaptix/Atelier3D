# 04 – Nástroje MCP a zapojení do Golema

## Zásady
1. **Málo nástrojů, jasná jména.** Čtrnáct je strop. Malý model se ve větším počtu ztrácí.
2. **Popisy anglicky a krátce.** Golem popis zkrátí na 1 000 znaků. Výstupy jsou jazykem uživatele.
3. **Nejdřív fakta, pak obrázek.** Text musí stačit i modelu, který nevidí.
4. **Výstup do 4 tisíc znaků.** Celá zpráva je v souboru. Golem ořízne odpověď na 30 tisíc znaků.
5. **Každá odpověď končí řádkem `NEXT:`** s jedním konkrétním krokem.
6. **Chyba = kód, věta, rada:** `UNKNOWN_PARAM: les: díl „pine“ nemá parametr „size“. Hint: Umí: height, width, layers`.
7. **Obrázky** jako PNG nebo JPEG ve výsledku MCP. Golem je předá modelu, který vidí, nejvýš deset; modul posílá jeden složený.

## Přehled
| Nástroj | Co dělá | Spouští kód | Fáze |
|---|---|---|---|
| `start_project` | založí projekt ze šablony | ne | 1 |
| `get_card` | vydá pravidlo, recept nebo postup | ne | 1 |
| `list_parts` | katalog dílů s parametry | ne | 1 |
| `update_scene` | přidá, změní, odebere položku scény; vrátí starší verzi | ne | 1 |
| `check_scene` | zkontroluje, změří a vyfotí scénu | stránku v prohlížeči | 1 |
| `preview_part` | vyzkouší jeden díl na točně | stránku v prohlížeči | 2 |
| `run_blender` | spustí skript v Blenderu bez okna | **ano** | 3 |
| `check_model` | změří GLB nebo `.blend` a vyfotí ho | ne | 3 |
| `process_model` | zjednodušení, UV, pečení, komprese | ne (vlastní kód modulu) | 3 |
| `make_texture` | bezešvé textury: cihly, dřevo, kámen, látka, šum | ne | 5 |
| `find_asset` | hledá a stáhne modely, textury a HDR s licencí CC0 | ne | 5 |
| `blender_live` | práce v otevřeném Blenderu | **ano** | 6 |
| `export_project` | jeden HTML soubor, aplikace na web, GLB, nebo díl do knihovny | stránku v prohlížeči | 2 |
| `job_status` | stav dlouhé úlohy, umí ji i zrušit | ne | 3 |

---

## Popis nástrojů
Hotových je všech čtrnáct nástrojů, jejich popis odpovídá kódu v [tools.ts](../src/tools.ts). Všechny popisy mají dohromady méně než 13 000 znaků (asi 3 400 tokenů), hlídá to test.

### `start_project`
| Parametr | Typ | Výchozí | Poznámka |
|---|---|---|---|
| `name` | str | – | jméno složky; diakritika a mezery se převedou |
| `template` | str | `scene` | `scene` = krajina z dílů, `object` = místnost nebo věc, `game` = hra, `model` = model v Blenderu |
| `folder` | str | nová podsložka v pracovní složce | prázdná složka = projekt přímo v ní, do plné přibude podsložka |
| `engine` | str | `three` | `babylon`, `playcanvas`, `aframe`, `cesium`, `react`, `panda`; mají jednu šablonu se světlem, stíny, odrazy a ukázkovým modelem; `panda` k ní přidá `atelier_panda.py` s tvary a zkouškou klávesami |

Vrací cestu, seznam souborů s poznámkou, co se mění a co ne, a doporučené karty.

### `get_card`
| Parametr | Typ | Poznámka |
|---|---|---|
| `query` | str | slova, `id` karty nebo kód chyby (`FLOATING`, `METAL_WITHOUT_ENV`) |

Přesná shoda vrátí celou kartu. Jinak nejvýš pět návrhů s jednou větou.

### `list_parts`
`query` nepovinné. Vrací jméno, popis, parametry s rozsahem a krátký příklad. Díly projektu jsou první, potom vlastní knihovna uživatele. Hledá i mezi 1200 věcmi, a to jménem („buk“) i skupinou („ptáci“).

Celá krajina je díl `biome`, jedna věc `thing`, stádo nebo hejno `herd`, vodní a ohnivé jevy `effect`.

V projektu ze šablony `game` vrací místo dílů herní systémy. `query` může být jméno systému (parametry, funkce, události) nebo prvek, i česky: „dveře“, „minimap“. U prvku, který modul nemá, řekne, jestli je v kartě, přibude, nebo nebude.

### `update_scene`
| Parametr | Typ | Poznámka |
|---|---|---|
| `project` | str | vynechaný = poslední použitý |
| `set` | list | položky; stejné `id` přepíše jen uvedená pole |
| `remove` | list[str] | `id` položek |
| `light`, `season`, `camera`, `fog`, `bloom`, `title` | | nastavení scény |
| `restore` | int | vrátí scénu i díly do stavu z kontroly číslo N |

Kontroluje typy, jména dílů, rozsahy a pořadí povrchů **ještě před zápisem**. Chybný návrh se nezapíše celý, takže scéna nezůstane napůl.

Proč vlastní nástroj, když model umí psát soubory: v dlouhém JSON malý model snadno poškodí závorky. Tady posílá jen změnu.

### `check_scene`
| Parametr | Typ | Výchozí | Poznámka |
|---|---|---|---|
| `project` | str | poslední použitý | |
| `views` | int 1–6 | 4 | počet pohledů |
| `quick` | bool | false | jen kontrola kódu, bez spuštění |
| `focus` | str | – | jedna věc zblízka |
| `point` | [x, y] | – | co je v tom místě obrázku, v procentech |
| `motion` | bool | false | tři snímky po vteřině a seznam, co se pohnulo a kam |
| `press` | str | – | k `motion`: text nebo `aria-label` tlačítka, nebo klávesa, kterou podrží |
| `reference` | str | – | obrázek z projektu, složí se vedle výsledku; bez bodování |

Po opravě zpráva vypíše i věci, které se od minulé verze změnily, aniž byly na řadě.

Babylon.js a PlayCanvas se měří na zrcadle scény ve three.js ([zrcadlo.js](../nastroje/zrcadlo.js)): zkopírují se tvary, polohy, světla, barvy a kamera a pustí se na ně stejný audit. Rady jsou v řeči daného enginu. U Cesia se měří jen chyby, plynulost a obrázek. React se před kontrolou přeloží do `dist/app.js` a měří se celý, chyby ukazují na soubor v `src/`. Skript pro Panda3D kontrola nespouští, protože běží bez ptaní: napíše příkaz, agent ho pustí přes oprávnění Golema a modul ohodnotí snímek.

Internet je při kontrole vypnutý vždy. Projekt má knihovny ve vlastní složce `vendor/`: `start_project` a `check_scene` do ní doplní z modulu jen to, co kód opravdu používá. Z cdn.jsdelivr.net projdou jen knihovny v přesné verzi, kvůli starším projektům.

```
CHECK 3 | FIX | three | 165 fps | 828 triangles | 68 draw calls | size 14 × 2.4 × 14 m
1. FLOATING: kostka se vznáší 1.2 m nad „podlaha“. → Sniž position.y o 1.2
2. DETACHED_PART: stul: uletela-noha se nedotýká zbytku. → Přisuň ji
3. METAL_WITHOUT_ENV: 1 kov nemá co odrážet. → Nastav scene.environment
(+4 menší, celé v .atelier/03/report.json)
[obrázek 2 × 2: hlavní, zleva, zprava, shora]
NEXT: oprav bod 1 až 3 jedním update_scene, pak zavolej check_scene znovu.
```
Stav je `OK`, `FIX` (jsou upozornění) nebo `BROKEN` (scéna neběží). Verze se uloží, když se kód od minulé kontroly změnil; drží se jich 20. Když je počet problémů vyšší než minule, odpověď nabídne `restore`. Po páté kontrole bez zlepšení vyzve k předání výsledku i s popisem toho, co zůstalo.

### `preview_part`
`part`, nepovinně `params` a `project`. Díl postaví stejné jádro jako ve scéně, na podlaze vedle postavy 1,75 m (u věcí do metru vedle kostky 10 cm). Cesty a porost dostanou terén. Vrací stav, rozměry, nejvýš tři opravy a obrázek ze čtyř stran. Funguje jen v projektu ze šablony `scene`.

Každý číselný parametr zkusí na nejmenší a největší hodnotě, potom všechny najednou:

| Kód | Co našel |
|---|---|
| `PARAM_BREAKS` | na kraji rozsahu díl spadne, má v bodech NaN nebo nic nevznikne |
| `PARAM_DEAD` | parametr je v `meta`, ale stavba ho nečte |
| `NO_RANGE` | parametr nemá `min` a `max` |
| `NOT_REPEATABLE` | stejné semínko dá pokaždé něco jiného, bývá to `Math.random()` |
| `NOT_ON_GROUND`, `BELOW_GROUND`, `OFF_CENTER` | počátek dílu není dole uprostřed |

### `run_blender`
| Parametr | Typ | Výchozí | Poznámka |
|---|---|---|---|
| `script` | str | `model.py` | soubor v `blender/` |
| `timeout_s` | int | 300 | 10 až 1800, potom se Blender ukončí |
| `project` | str | poslední | jakýkoli projekt; knihovna `atelier_bl.py` se do něj doplní sama |

Skript pouští [blender_beh.py](../nastroje/blender_beh.py): zkontroluje kód, spustí ho, změří scénu a při chybě vrátí jen typ, řádek, jeho text a radu. Vzniklý GLB se vyfotí v prohlížeči, takže je vidět, jak bude vypadat ve webu. Když skript nic neuloží, vyfotí se dočasný vývoz. Soubory jdou do `out/`, ve webovém projektu do `assets/`. Před během se uloží verze.

Zábrany: zakázané moduly a operátory před spuštěním, za běhu hlídaný zápis a čtení mimo projekt, spouštění programů a síť. Blender dostane jen nejnutnější proměnné prostředí a běží s `--factory-startup --offline-mode --disable-autoexec`. **Chrání to před omyly, není to pískoviště.**

### `check_model`
`path` ke GLB, glTF, `.blend`, FBX, OBJ, STL nebo PLY v projektu. Trojúhelníky, rozměry, materiály, textury, normály, UV, rozpojené díly, velikost textur v paměti, animace a čtyři pohledy. `print` přidá kontrolu pro tisk: uzavřenost, počet těles, nejtenčí stěnu, převisy, podstavu a míry v mm. Soulad s normou glTF se neověřuje, jen že model načte three.js.

### `process_model`
| `action` | Co udělá | Hlavní parametry |
|---|---|---|
| `lowpoly` | zjednodušení, vypíše největší odchylku od původního tvaru | `triangles`, jinak čtvrtina |
| `bake` | podrobný model → jednoduchý + textury; s `high` se peče na vlastní jednoduchý model v `path` | `triangles`, `high`, `texture_size` |
| `unwrap` | automatické UV | – |
| `compress` | menší textury ve WebP | `texture_size` |
| `convert` | mezi GLB, STL (mm), OBJ a FBX; načte i `.blend` a PLY | `format` |

Původní soubor se nikdy nepřepisuje, výsledek dostane příponu (`sud.lowpoly.glb`) a uloží se, až když ho three.js načte.

### `make_texture`
`kind` (24 povrchů ze stavebnice a `noise`), `color` = průměrná barva, `color2` = spáry a praskliny, `size` 256 až 2048, `seed`, `name`. Do `assets/` uloží `<name>_color.png`, `_rough.png` a `_normal.png` (zelená nahoru, jako glTF), poradí, jak je v daném enginu použít, a ukáže čtyři kusy vedle sebe. Počítá se v Node.js, bez prohlížeče.

### `find_asset`
`query` anglicky, `type` (`model`, `texture`, `hdri`), `download` (id), `resolution` (`1k`). Hledání nic nestahuje. Stažený soubor jde do `assets/<id>/` a zapíše se do `LICENCE.md`.

Stahuje se jen z pevně daných adres, nejvýš 80 MB. Kontroluje se velikost, u Poly Haven i otisk MD5, a jestli obsah odpovídá příponě. Ze ZIPu se berou jen textury. Nic staženého se nespouští. Služba Poly Haven chce u programů uvedení „Powered by Poly Haven“ a vlastní hlavičku `User-Agent` bez osobních údajů.

### `blender_live`
`action`: `open` (otevře okno, s `file` rovnou i model), `run` (krátký kód, proměnné zůstávají), `look` (seznam objektů, co od minula změnil uživatel, obrázek ze čtyř stran), `close` (ukončí most, okno nechá otevřené).

Každé `run` je jeden krok zpět, i nepovedené. Před ním se uloží kopie scény do `.atelier/zive/`, na soubor uživatele se nesahá. Když uživatel něco táhne nebo má otevřený dialog, krok počká 20 s a pak vrátí `BUSY`, aniž by se později provedl. Skript hlídají stejné zábrany jako u `run_blender`. Snímek okna se nedělá, ukázal by i to, co modelu nepatří. Most poslouchá jen na 127.0.0.1 a chce jednorázový klíč.

### `export_project`
| `format` | Co vznikne | Jak se ověří |
|---|---|---|
| `html` (výchozí) | `out/<projekt>.html`: knihovna, díly, modely, obrázky i zvuky uvnitř, asi od 2,5 MB | otevře se ze souboru v prohlížeči bez internetu; co by chtěl z disku vedle, je chyba |
| `glb` | `out/<projekt>.glb`, s `item` jen jedna věc s počátkem v nule | načte se zpátky, musí sedět rozměr i počet trojúhelníků |
| `app` | `out/<projekt>-aplikace/`: stránka, popis aplikace, ikona a soubor, který ji uloží pro běh bez internetu | zkouška jako u `html`; instalace jde jen z adresy https |
| `part` | díl `item` v knihovně uživatele | `preview_part`; díl nesmí potřebovat jiné soubory projektu |

Vlastní knihovna je jediné místo mimo projekt, kam modul zapisuje: s Golemem `data/atelier3d-dily`, jinak `~/.atelier3d/dily`, nebo `ATELIER_LIBRARY`. Kód dílu se tam jen kopíruje, nespouští.

S chybou se nevyveze nic a starší vývoz zůstane, jedině s `force`. Do HTML se nevejde projekt nad 80 MB. Knihovny z internetu uvnitř nejsou, zpráva na ně upozorní. Do GLB nejdou světla, obloha, popisky ani pohyb a věci z knihovny v něm ztratí kov a svit; kopie se rozepíšou na obyčejné sítě se společnou geometrií, protože rozšíření pro instance neumí každý program. U Cesia zůstane knihovna na cdn.jsdelivr.net a zpráva na to upozorní.

### `job_status`
`job_id` (bez něj poslední úloha), `cancel`. Každé volání čeká nejvýš 45 s. Blender běží vždy jeden, další úlohy čekají ve frontě. Zrušené volání nástroje úlohu ukončí, konec serveru taky, i když ho někdo zabije.

---

## Kódy chyb
| Kód | Význam | Co má model udělat |
|---|---|---|
| `PROJECT_NOT_FOUND`, `PAGE_NOT_FOUND` | projekt nebo stránka chybí | `start_project`, zkontrolovat jméno |
| `UNKNOWN_THING`, `UNKNOWN_BIOME`, `UNKNOWN_STATE`, `UNKNOWN_SEASON` | knihovna věcí takové jméno nemá; ohlásí se před zápisem i s podobnými jmény | `list_parts` s českým nebo anglickým slovem |
| `NOT_ALIVE`, `UNKNOWN_EFFECT` | `herd` dostal věc, která nežije; `effect` nezná jev | jméno z rady |
| `UNKNOWN_PART`, `BAD_PART`, `PART_FAILED` | díl neexistuje, porušuje smlouvu, nejde načíst | `list_parts`; opravit soubor dílu |
| `PART_ERROR` | díl spadl při stavbě nebo nic nevrátil; zpráva uvede díl, id, soubor a řádek, i když výjimka vznikla uvnitř three.js | opravit ten řádek |
| `UNKNOWN_PARAM`, `BAD_PARAM` | překlep nebo špatný typ | použít jména z rady |
| `UNKNOWN_SURFACE` | `on` míří na neexistující povrch | terén dát v seznamu dřív |
| `UNKNOWN_LIGHT`, `UNKNOWN_SEASON` | neznámé světlo nebo období | vybrat z nabídky |
| `NOT_READY` | stránka má chyby, vývoz se neuložil | opravit je, nebo `force` |
| `NO_PARTS` | projekt není postavený z dílů | `check_scene` s `focus` |
| `TOO_BIG` | projekt je na jeden soubor moc velký | zmenšit vypsané soubory |
| `UNSUPPORTED`, `EXPORT_FAILED` | GLB z téhle stránky nejde, nebo nevyšel přesně | vyvézt HTML, nebo jednu věc přes `item` |
| `UNKNOWN_ID`, `EMPTY_SCENE`, `NOTHING_TO_DO` | změna nemá na čem pracovat | použít `id` z rady |
| `EXISTS`, `BAD_NAME`, `NO_SCENE`, `NO_VERSION` | projekt už je, špatné jméno, projekt bez `scene.json`, neznámá verze | řídit se radou |
| `BAD_JSON`, `PAGE_HUNG`, `BLOCKED_NETWORK` | poškozený soubor, nekonečná smyčka, pokus o internet | opravit poslední změnu |
| `INTERNAL` | chyba modulu | zkusit jednou znovu, říct uživateli |
| `SCATTER_FULL` | rozmístění se nevešlo celé | menší `gap`, širší `height` a `slope` |
| `PARAM_CLAMPED` | číslo mimo rozsah se srovnalo | jen upozornění |
| `BROWSER_NOT_FOUND`, `BROWSER_START_FAILED` | chybí Chrome i Edge | říct uživateli |
| `BLENDER_NOT_FOUND` | Blender není nainstalovaný | říct uživateli, neinstalovat |
| `BLENDER_ERROR` | skript spadl | opravit uvedený řádek |
| `BLOCKED_CODE` | zakázaný modul nebo volání | napsat to bez něj, neobcházet |
| `OUTSIDE_PROJECT` | cesta mimo projekt | použít cestu uvnitř |
| `TIMEOUT` | běželo příliš dlouho | zmenšit rozlišení, vzorky nebo počty |
| `BLENDER_CRASHED` | Blender spadl bez výsledku | vrátit poslední změnu |
| `CANCELLED`, `UNKNOWN_JOB` | úloha je zrušená, nebo neexistuje | řídit se radou |
| `FILE_NOT_FOUND`, `BAD_FORMAT`, `BAD_MODEL`, `MODEL_FAILED` | soubor modelu chybí, má neznámou příponu, je prázdný, nebo ho nejde zpracovat | soubor z rady, `check_model` |
| `BUSY` | Blender má otevřený dialog, uživatel něco táhne, nebo se počítá | požádat uživatele, počkat |
| `NOT_OPEN` | živý Blender není otevřený nebo ho uživatel zavřel | `blender_live action="open"` |
| `NO_REACT` | chybí překladač nebo knihovny pro React | říct uživateli, vzít three.js |
| `NO_PANDA` | v počítači není Panda3D ani `uv` | nabídnout hru pro prohlížeč |
| `BUILD_FAILED`, `UNKNOWN_PACKAGE` | React nejde přeložit, kód chce cizí balíček | opravit místo ve zprávě |
| `NO_INTERNET` | katalog volných souborů není dostupný | vystačit s vlastními tvary |
| `UNKNOWN_SURFACE_KIND` | takový povrch není | vybrat z rady |

### Zkušební hraní
Hru (`kind: 'game'`) bez chyby `check_scene` ještě zahraje, přidá to 5 až 15 vteřin. Čas ve stránce posouvá [hodiny.js](../nastroje/hodiny.js) a nic se nekreslí, takže minuta hry trvá asi vteřinu. [hrac.js](../nastroje/hrac.js) potom:

1. nechá hru 15 s běžet bez ovládání,
2. zkusí W, S, A, D, šipky, mezerník, E, myš, klik a tažení,
3. projde hru z hotových systémů: předměty, místa na E, zóny, nepřátele. Hraje nezranitelný, obtížnost neposuzuje. Jinou hru mačká 30 s náhodně,
4. po klávese R porovná začátek s prvním kolem.

| Kód | Co našel |
|---|---|
| `UNREACHABLE` | k předmětu, místu na E nebo cíli nevede cesta ani po splnění všeho ostatního; řekne, která překážka ji zavírá |
| `INPUT_DEAD`, `KEY_DEAD` | hra nereaguje vůbec, nebo ne na klávesy z nápovědy; u hry bez postavy i když doleva jede a doprava ne |
| `SCORE_JUMP` | hra bez postavy: jedna sebraná věc přidá na počítadle „x / y“ body v několika snímcích za sebou |
| `CONTROLS_MIRRORED` | „doprava“ jede doleva, „dopředu“ dozadu |
| `RESTART_BROKEN` | nové kolo nevrátí věci, viditelnost nebo ukazatele |
| `ONE_WAY` | hra bez postavy: po podržení klávesy hráč dojede na kraj a zpátky ho nevrátí nic |
| `LEFT_BEHIND` | díl, který se hráče na začátku dotýkal, zůstal stát, když se hráč pohnul |
| `IDLE_WINS`, `IDLE_LOSES` | hra se vyhraje sama, nebo hráč hned prohraje |

Nejistá zjištění jsou jen poznámka na řádku „Zkušební hraní“. Neumí řídit vozidla, skákat po plošinách ani cizí pravidla hry.

Kódy z auditu (`FLOATING`, `TOO_DARK` …) jsou v [pravidla/caste-chyby.md](../pravidla/caste-chyby.md).

---

## Zapojení

### Golem
Do místního souboru `config/mcp.local.json` ve složce Golema (cestu změňte podle sebe):
```json
{ "mcpServers": { "atelier3d": { "command": "node", "args": ["C:/Atelier3D/src/server.ts"], "env": { "ATELIER_GOLEM": "${golem}" }, "timeout_s": 600 } } }
```
Do `config/local.toml` přidejte dovednost. Seznam nahrazuje výchozí, nechte v něm proto i složky, které už máte. Atelier dejte před ostatní, při shodě jména vyhrává první:
```toml
[skills]
external_dirs = ["C:/Atelier3D/skills", "../ProjectHermes/shared_skills"]
```
Nový server ještě potvrďte. Potvrzuje se celý soubor, po každé jeho změně znovu:
```powershell
golem mcp trust
```

### Claude Code
```powershell
claude mcp add atelier3d --scope user -- node "C:\Atelier3D\src\server.ts"
```
Dovednost patří do `%USERPROFILE%\.claude\skills\atelier-3d`, instalace tam udělá odkaz.

### Ostatní programy
Kterýkoli program, který umí MCP přes stdio, potřebuje příkaz `node` a jeden parametr, úplnou cestu k `src/server.ts`.

| Proměnná | Význam |
|---|---|
| `ATELIER_PROJECTS` | složka, kam se zakládají projekty; jinak pracovní složka programu. Když je to složka modulu (tak ho spouští obchod), jdou do `data/atelier3d` v Golemovi, bez Golema do `Atelier3D` ve složce uživatele |
| `ATELIER_LIBRARY` | složka s uloženými díly |
| `ATELIER_BROWSER` | cesta k prohlížeči, když není na obvyklém místě |
| `ATELIER_GOLEM` | složka Golema; projekty z ní jdou do `data/atelier3d` |

### V obchodě s moduly
Návrh záznamu do `config/modules.toml`. Velikosti a otisk doplní `node nastroje/balicek.mjs`, hotový záznam uloží vedle balíčku do `dist/`.
```toml
[atelier3d]
name = "Atelier 3D"
about = "Z popisu vytvoří 3D model, scénu nebo malou hru. Sám výsledek změří, prohlédne a opraví."
version = "0.1.0"
homepage = "https://github.com/MindForgeSynaptix/Atelier3D"
license = "Apache-2.0 AND GPL-3.0-or-later"
download = 0          # doplnit
disk = 0              # doplnit
program = "Atelier3D"
skills = "skills"
output = "data/atelier3d"
examples = [
  "Vytvoř 3D scénu: ",
  "Vymodeluj v Blenderu: ",
  "Udělej jednoduchou 3D hru, kde ",
  "Zmenši tenhle model pro web: ",
]

[[atelier3d.file]]    # balíček modulu včetně knihoven
# url, size, sha256 doplnit z vydání
path = "data/modules/atelier3d"
unzip = true
license = "Apache-2.0 AND GPL-3.0-or-later"

[[atelier3d.file]]    # samotný Node, bez instalátoru
url = "https://nodejs.org/dist/v24.22.3/win-x64/node.exe"
size = 93944648
sha256 = "86fc4785327db5f5c7558dc6156c543b433c313e813a222e088086222ab4afa6"
path = "data/modules/tools/node.exe"
license = "MIT"

[atelier3d.mcp]
name = "atelier3d"
command = "${tools}/node.exe"
args = ["${module}/src/server.ts"]
timeout_s = 600

[atelier3d.env]
ATELIER_GOLEM = "${golem}"
```
Žádný instalační krok není potřeba, knihovny i překladač pro React jsou v balíčku. Panda3D v prvním vydání není: 200 MB kvůli jednomu enginu se nevyplatí stahovat každému. Kdo má v počítači `uv`, tomu poběží i tak, ostatním to modul řekne.

> Vyzkoušeno 31. 12. 2026 v oddělené kopii Golema, balíček i Node se stahovaly z místní adresy: `golem module install atelier3d` proběhl, připojilo se 14 nástrojů a dovednost, server běží na `${tools}/node.exe`. Zkouška s modelem odhalila, že obchod spouští server ze složky modulu a projekt vznikl uvnitř ní; opraveno, projekty jdou do `data/atelier3d`. Po vydání zbývá zkusit stažení z GitHubu.

### Pravidla v Golemovi
Nástroje MCP se bez pravidla ptají. Návrh k rozhodnutí uživatele, **soubory v `config/policy` se mění jen na jeho výslovný pokyn**:

| Nástroje | Návrh | Důvod |
|---|---|---|
| `start_project`, `get_card`, `list_parts`, `update_scene`, `check_scene`, `preview_part`, `check_model`, `process_model`, `make_texture`, `export_project`, `job_status` | povolit | čtou karty a píší jen do složky projektu |
| `find_asset` | povolit s označením cizího obsahu (`taints = true`) | stahuje z internetu |
| `run_blender`, `blender_live` | nechat ptát se | spouští Python s právy uživatele; v režimu Automaticky se Golem neptá, stejně jako u příkazů |

`check_scene` a `preview_part` spouští JavaScript od modelu, ale v prohlížeči s prázdným profilem, bez přístupu k souborům a s vypnutým internetem.
