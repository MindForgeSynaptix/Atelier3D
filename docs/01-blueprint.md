# 01 – Blueprint: Atelier 3D

> Zadání běžnou řečí → hotový 3D model, scéna nebo hra. I s malým modelem, který by to sám od nuly nenapsal.
> Jeden MCP server, jedna dovednost, víc enginů. „Atelier 3D“ je pracovní název.

Stav 31. 12. 2026: **postavené jsou fáze 1 až 6** se všemi čtrnácti nástroji, chybí React Three Fiber, Panda3D a místní knihovny ostatních enginů. Ve třetím kole měření vyhrál modul naslepo 6 ze 6, co přibylo potom, místní model ještě nezkoušel. Pořadí prací je v [03-implementacni-plan.md](03-implementacni-plan.md).

---

## 1. Cíl a rozsah

### Co modul dělá
1. Založí projekt ze šablony, která se rovnou spustí.
2. Nechá model skládat scénu z hotových dílů a parametrů, místo aby psal stovky řádků.
3. Když díl chybí, vede model k napsání jednoho malého dílu podle pevné smlouvy a vyzkouší ho zvlášť.
4. Scénu spustí na pozadí, **změří ji** a vrátí snímky i seznam konkrétních chyb s návodem k opravě.
5. Pro Blender spouští skripty bez okna, nebo řídí otevřený Blender spolu s uživatelem.
6. Peče textury, zjednodušuje a převádí modely, hlídá licence a předá výsledek (HTML, GLB, `.blend`, projekt).

### Co záměrně nedělá
- **Negeneruje modely neuronovou sítí** (text → mesh). Na 8 GB VRAM by se to s jazykovým modelem nevešlo a výsledek se špatně upravuje. Může přijít později jako volitelný díl.
- **Nenahrazuje Blender ani herní engine.** Používá je.
- **Nezakládá účty a nestahuje z míst, která je vyžadují** (Sketchfab, Mixamo, Cesium ion). Takový soubor dodá uživatel.
- **Nehodnotí krásu sám.** Měří, co se změřit dá. Vkus zůstává na modelu, který vidí snímky, a hlavně na uživateli.

### Požadavky
| # | Požadavek | Jak je splněn |
|---|---|---|
| P1 | Malý model (Qwen4 Q2/Q4, ISTA) dosáhne lepšího výsledku než bez modulu | stavebnice, krátké karty, měřená zpětná vazba; přínos se měří ([05](05-testovani-a-provoz.md)) |
| P2 | První viditelný výsledek hned | šablona se spustí bez úprav, kontrola scény trvá do 10 s |
| P3 | three.js, React Three Fiber, Babylon.js, PlayCanvas, A-Frame, CesiumJS, Blender, Panda3D | jedna smlouva, osm šablon, společný formát GLB |
| P4 | Funguje bez internetu | knihovny jsou součástí modulu, scéna je načítá místně |
| P5 | Nebere grafickou paměť modelu | Blender počítá na procesoru, prohlížeč kreslí jen při kontrole |
| P6 | Nic nerozbije | každá kontrola uloží verzi, jde se vrátit |
| P7 | Bezpečné | zápis jen do složky projektu, spouštění kódu hlídají oprávnění Golema |

---

## 2. Z čeho návrh vychází

| Zjištění | Zdroj | Důsledek v návrhu |
|---|---|---|
| Kód od modelů selhává hlavně na **neshodě s verzí API**; i povedené vykreslení mívá **vznášející se a rozpojené díly** | [3DCodeBench](https://arxiv.org/abs/2606.01057) | pevné verze, [kontrola zastaralého API](../pravidla/zastarale-api.md), měření kontaktu dílů |
| Oprava jen podle obrázku nevede k cíli: agent měl **0 % úplných scén**, dokud nedostal informace o vnitřním stavu | [The Observability Gap](https://arxiv.org/abs/2603.26942) | kontrola vrací čísla a jména objektů, ne jen snímek |
| Smyčka napiš → vykresli → prohlédni výrazně zlepší výsledek i bez trénování (BlenderBench +124,7 % proti jednomu pokusu) | [VIGA](https://arxiv.org/abs/2601.11109) | `check_scene` je středem postupu |
| Kvalitu brzdí i samotné ověřování, vyplatí se do něj investovat | [BlenderGym](https://arxiv.org/abs/2504.01786) | dvojí kontrola: měřená a obrazová |
| Zkušený tvůrce přirovnal AI k **o něco lepšímu juniorovi**: pomůže přesné zadání, malé kroky, přesná chyba a technická příčina | přepis R25 ([zdroje](08-zdroje.md)) | karty s postupy, jeden krok = jeden viditelný výsledek |
| Posledních 20 % detailů udělá ve výsledku obrovský rozdíl a zabere tolik času jako prvních 80 % | přepis R03 | samostatné fáze detailů a světla v [postupu](07-workflow.md) |
| Nejslabší je u všech modelů **rozmístění v prostoru**; třetina oprav, které splnily zadání, změnila i něco navíc | [Code4Scene](https://arxiv.org/abs/2609.36777) | měřené spoje a rozměry; po opravě ohlásit, co se pohnulo navíc ([plán](03-implementacni-plan.md)) |

Výzkum pracoval s většími modely. Že stejný přístup pomůže i Qwenu Q2 na notebooku s 8GB kartou, je **předpoklad**. První zkouška ve fázi 0 ho nepotvrdila (uživatel dal přednost výsledku s pomocí ve 2 případech ze 6), viz [mereni](../mereni/README.md). Druhé kolo po opravách dopadlo 8 z 10 pro pomoc (jen model ISTA), viz [kolo2](../mereni/kolo2.md).

---

## 3. Jak nadstavba pomáhá slabému modelu

1. **Skládat, ne psát.** Scéna je krátký JSON s díly a parametry. Ukázkový [maják na útesu](../sablony/threejs/scene.json) má 6 položek a vznikne z něj 160 tisíc trojúhelníků se světlem, stíny a vodou.
2. **Jádro řeší to, co se nejčastěji kazí.** Světla, stíny, odrazy pro kovy, barevný prostor, záběr kamery a posazení na zem. Model to nemůže pokazit, protože to nepíše.
3. **Jeden díl = jedna krátká funkce.** Vlastní tvar má do 80 řádků, pevnou smlouvu a zkouší se sám.
4. **Měřené chyby s lékem.** Ne „vypadá to divně“, ale „kostka se vznáší 1,2 m nad podlahou, sniž `position.y` o 1,2“.
5. **Jen tři opravy najednou.** Kontrola řadí problémy podle závažnosti. Seznam dvaceti věcí malý model zahltí.
6. **Karta místo příručky.** Rada má do 4 tisíc znaků (recept s kódem do 5,5 tisíce) a přijde, až když je potřeba.
7. **Každý výsledek říká další krok** (`next_step`). U Transcripty se osvědčilo, že připomínka na konci výstupu je pro slabý model nutná.
8. **Návrat k lepší verzi.** Když oprava zhorší výsledek, vrátí se předchozí stav.
9. **Stejné semínko = stejná scéna.** Opravuje se jedna věc a zbytek zůstane na místě.

### Tři úrovně práce
| Úroveň | Model píše | Kdy | Riziko |
|---|---|---|---|
| **1 Skládání** | `scene.json` | výchozí cesta | nízké |
| **2 Vlastní díl** | jednu funkci `create()` | v katalogu nic vhodného není | střední |
| **3 Volný kód** | cokoli v projektu | hry, vlastní efekty, jiné enginy | vysoké, drží ho jen kontrola |

Dovednost vede model od 1 k 3 a na vyšší úroveň pouští až s důvodem.

---

## 4. Architektura

```mermaid
flowchart TD
    U[Uživatel] --> G[Golem + malý model]
    G <-->|MCP přes stdio| S[atelier3d server<br/>Node]
    S --> K[Karty<br/>pravidla, recepty, enginy]
    S --> P[Projekt na disku<br/>scene.json, parts/, src/]
    P --> R[Kontrola scény<br/>prohlížeč bez okna]
    R --> A[Audit: čísla a chyby]
    R --> I[Snímky 2 × 2]
    A --> S
    I --> S
    S --> BH[Blender bez okna<br/>skript, pečení, export]
    S <-->|127.0.0.1 + klíč| BL[Otevřený Blender<br/>most]
    BH --> GLB[(GLB)]
    BL --> GLB
    GLB --> P
    P --> E[Výstup: HTML, GLB, .blend, projekt]
```

### Vrstvy
| Vrstva | Soubor (návrh) | Úkol | Základ už existuje |
|---|---|---|---|
| Rozhraní | `server.ts` | nástroje MCP, tenká obálka | – |
| Projekty | `project.ts` | šablony, verze, cesty | [sablony/](../sablony/) |
| Stavebnice | `runtime.js`, `parts/` | sestavení scény z popisu | [runtime.js](../sablony/threejs/src/runtime.js), 13 dílů, [povrchy](../sablony/threejs/src/surfaces.js) |
| Kontrola kódu | `lint.ts` | zastaralé API a typické chyby | [lint.mjs](../nastroje/lint.mjs), 50 pravidel |
| Kontrola scény | `preview.ts`, `audit.js` | spuštění, měření, snímky | [nahled.mjs](../nastroje/nahled.mjs), [audit.js](../nastroje/audit.js) |
| Blender | `blender.ts`, `atelier_bl.py` | spouštění, pečení, kontrola modelu | [atelier_bl.py](../sablony/blender/atelier_bl.py), [audit_blend.py](../nastroje/audit_blend.py) |
| Živý Blender | `bridge.py` | společná práce v okně | [most_blender.py](../nastroje/most_blender.py) |
| Znalosti | `cards.ts` | hledání a výdej karet | [pravidla/](../pravidla/), [recepty/](../recepty/), [enginy/](../enginy/) |
| Úlohy | `jobs.ts` | pečení a delší výpočty na pozadí | vzor v Transcriptě |

### Složka projektu
```
<projekt>/
├─ index.html          vstup, model nemění
├─ scene.json          popis scény, úroveň 1
├─ parts/              díly, úroveň 2
├─ src/                jádro a vlastní kód, úroveň 3
├─ assets/             modely, textury, zvuky + LICENCE.md
├─ blender/            skripty a .blend
├─ sablony/hra/systems/ hotové herní systémy (registr komponent)
├─ vendor/             místní kopie knihoven
├─ out/                hotové výstupy
└─ .atelier/           zprávy z kontrol, snímky, historie verzí
```
Výchozí místo je `data/atelier3d/<jméno>` v Golemovi. Uživatel může zadat jinou složku.

---

## 5. Popis scény `scene.json`

```json
{
  "light": "golden",
  "camera": { "from": [34, 15, 44], "look": [-2, 6, 0], "fov": 38 },
  "items": [
    { "id": "ostrov", "part": "terrain", "params": { "radius": 24, "height": 5 } },
    { "id": "majak", "part": "lighthouse", "on": "ostrov", "at": [-9, 0], "rotate": 40 },
    { "id": "les", "part": "pine", "on": "ostrov", "scatter": { "count": 60, "gap": 1.5, "height": [1.2, 12] } }
  ]
}
```

| Pole | Význam |
|---|---|
| `light` | vyladěné světlo: `day`, `golden`, `dawn`, `overcast`, `night`, `studio` |
| `season` | barvy země, stromů a trávy: `spring`, `summer`, `autumn`, `winter` |
| `camera` | nepovinné; bez něj se scéna zarámuje sama |
| `items[].part` | jméno dílu z `parts/` |
| `items[].params` | jen parametry, které díl zná; překlep skončí srozumitelnou chybou, číslo mimo rozsah se srovná a ohlásí |
| `items[].on` + `at: [x, z]` | posadí díl na povrch, výšku dopočítá jádro |
| `items[].at: [x, y, z]` | volná poloha, když `on` chybí |
| `items[].scatter` | rozmístí kopie: `count`, `gap`, `inside`, `center`, `height`, `slope`, `scale`, `avoid`, `seed`; středem je `at`, nebo `center`; bez `inside` vyjde kruh podle počtu a rozestupu; vznikne z nich jeden InstancedMesh |
| `items[].seed`, `rotate`, `scale`, `sink`, `float` | semínko náhody, otočení ve stupních, zvětšení, zapuštění, smí být ve vzduchu |

### Smlouva dílu
```js
export const meta = { name: 'rock', about: 'Balvan.', params: { size: { default: 1.2, min: 0.1, max: 20, about: 'šířka v metrech' } } };
export function create(THREE, p, rng) { /* … */ return mesh; }   // nebo { object, update(t, dt), heightAt(x, z), radius }
```
- Počátek je dole uprostřed, rozměry jsou v metrech, osa Y míří nahoru.
- Náhoda jen přes `rng`. Každý mesh má jméno, protože ho kontrola používá v hlášení.
- `heightAt` dělá z dílu povrch, na který se dá sázet. `update` animuje.
- Stejnou smlouvu má díl v Blenderu: `meta` a `create(p, rng)` vrací objekt.

---

## 6. Enginy a míra podpory

| Engine | Úroveň 1 | Úrovně 2–3 | Kontrola | Hodí se na |
|---|---|---|---|---|
| **three.js** | ano | ano | plný audit | výchozí pro web, malé hry, ukázky |
| **Blender** | díly v Pythonu | ano | plný audit modelu | modely, sculpting, pečení, obrázky |
| **React Three Fiber** | přes GLB | ano | plný audit | 3D uvnitř aplikace v Reactu |
| **A-Frame** | přes GLB | ano | plný audit (uvnitř je three.js) | VR a rychlé scény v HTML |
| **Babylon.js** | přes GLB | ano | základní | hry s hotovou fyzikou a editorem |
| **PlayCanvas** | přes GLB | ano | základní | hry pro telefon, malé stahování |
| **CesiumJS** | přes GLB | ano | základní | zeměkoule, mapy, skutečná místa |
| **Panda3D** | přes GLB | ano | jen snímek | hry v Pythonu na počítači |

**GLB je společná měna.** Díl z three.js i model z Blenderu se uloží do GLB a načte všude. Vyzkoušeno: stejný `sud.glb` se zobrazil v pěti webových enginech beze změny. Stavebnice se proto píše jen jednou.

Základní kontrola = chyby konzole, chybějící soubory, plynulost, jas a kontrast snímku a údaje, které stránka sama ohlásí přes `window.__atelier.stats()`. Tu dostane jen CesiumJS. Babylon.js a PlayCanvas mají plný audit přes zrcadlo scény ([zrcadlo.js](../nastroje/zrcadlo.js)).

Jak vybrat: [enginy/00-vyber-enginu.md](../enginy/00-vyber-enginu.md).

---

## 7. Kontrola scény

1. **Kód** (`lint`, pod 1 s): zastaralé API podle [zastarale-api.json](../nastroje/zastarale-api.json). Hlásí jen to, co se opravdu používá, komentáře přeskakuje.
2. **Běh** (do 10 s): stránka běží v Chromu nebo Edgi bez okna s dočasným profilem. Zachytí výjimky, chyby konzole a nenačtené soubory.
3. **Audit** (pod 0,1 s): objekty, trojúhelníky, vykreslení, vznášení, rozpojené díly, světla, kovy bez odrazů, barevný prostor, ořez kamery, opakování bez instancí.
4. **Snímky:** hlavní záběr a až pět pohledů kolem. Modul je složí do jednoho obrázku 2 × 2, aby šetřil kontext.
5. **Zpráva:** nejvýš tři nejdůležitější opravy, zbytek jen počtem. Celá zpráva zůstane v `.atelier/`.

Hranice toho, co audit pozná, jsou v [05-testovani-a-provoz.md](05-testovani-a-provoz.md#co-kontrola-nepozná).

---

## 8. Blender

| Režim | Jak | K čemu |
|---|---|---|
| **Bez okna** | `blender -b --factory-startup -P skript.py` | modely, pečení, export, obrázky; výchozí |
| **Živý** | most v otevřeném Blenderu | uživatel vidí každý krok, může sám upravovat, vrátit se přes Ctrl+Z |
| **Ruční** | model radí, uživatel kliká | sochání štětcem, jemné úpravy; návod v [enginy/blender.md](../enginy/blender.md) |

Živý most poslouchá jen na `127.0.0.1`, má náhodný port a jednorázový klíč a odmítá požadavky z webových stránek. Existuje i [oficiální Blender MCP](https://projects.blender.org/lab/blender_mcp). Potřebuje ale Blender 5.1 a novější, na počítači je 4.2, a je psaný pro velké modely. Modul s ním počítá jako s volitelnou alternativou.

Verze Blenderu se liší víc, než se zdá: 5.0 přejmenovala EEVEE, zrušila `action.fcurves` a změnila kompozitor. Rozdíly drží na jednom místě `atelier_bl.py`.

---

## 9. Znalosti

- **Karty** jsou soubory v `pravidla/`, `recepty/` a `enginy/`. Každá má hlavičku `id`, `about`, `when`, případně `engine`. Nástroj `get_card` je najde podle slov i podle kódu chyby.
- **Jeden zdroj pravdy.** Dokumentace pro člověka a podklady pro model jsou tytéž soubory.
- **Vlastní znalosti z videí.** Přepisy jsou zpracované do pravidel, ne vložené celé. Co se ke kterému pravidlu vztahuje, je v [08-zdroje.md](08-zdroje.md). Ve videích je i zastaralý kód, ten je označený.

---

## 10. Bezpečnost

| Riziko | Opatření |
|---|---|
| Skript v Blenderu má práva uživatele | nástroje, které spouští kód, mají v Golemovi oprávnění jako spouštění příkazů; návrh pravidel je v [04](04-mcp-integrace.md#pravidla-v-golemovi) |
| Kód sáhne mimo projekt | kontrola zakázaných modulů. **Je to zábrana proti omylům, ne pískoviště**, a dokumentace to musí říkat |
| Stránka pošle data ven | prohlížeč při kontrole běží s prázdným profilem a pustí jen místní server; starší projekt smí vzít knihovnu z jsdelivr v přesné verzi |
| Cizí stránka ovládne most | jen `127.0.0.1`, klíč, odmítnutá hlavička `Origin` |
| Závadný soubor `.blend` | otevírá se s `--factory-startup` a `--disable-autoexec` |
| Stažené modely a textury | pevný seznam zdrojů s licencí CC0, kontrola typu a velikosti; `LICENCE.md` se vede sám |
| Text v modelu nebo v kartě se tváří jako pokyn | obsah souborů je podklad, ne příkaz; stojí to v dovednosti |

---

## 11. Rozhodnutí

| # | Rozhodnutí | Proč | Zvažované jinak |
|---|---|---|---|
| D1 | Server je v **Node** (TypeScript bez sestavení, Node ho spustí přímo) | web, audit, úprava GLB i balení jsou v JavaScriptu; stačí jeden `node.exe` | Python jako u Transcripty: potřeboval by Python **i** Node |
| D2 | Prohlížeč se ovládá **přímo přes CDP** a použije se nainstalovaný Chrome nebo Edge | vyzkoušeno, 0 závislostí, nic se nestahuje | Playwright: desítky MB navíc a vlastní prohlížeč |
| D3 | Prostřední vrstva je **popis scény**, ne přímo kód | malý model spolehlivě vyplní parametry, ne 500 řádků | jen šablony kódu: chyby se vrací |
| D4 | **GLB** jako výměnný formát | jediný formát, který umí všech osm cílů | FBX, OBJ, USD |
| D5 | Hlavní web je **three.js 0.187.0** s WebGL | 0.188 zrušila část průchodů a balíček `postprocessing` 6.39.6 ji zatím nepodporuje | 0.188; WebGPU, který je zatím jen v pokročilých receptech |
| D6 | Knihovny jsou **přibalené**, bez `npm install` u uživatele | funguje bez internetu, stejné verze všude | npm při instalaci |
| D7 | R3F se překládá přes **esbuild** a mapu importů | vyzkoušeno, stačí jeden program; projekt jde vyvézt i jako běžný Vite | plný Vite v modulu |
| D8 | Blender se **nepřibaluje** | má přes 300 MB a licenci GPL, uživatel ho má; modul ho jen najde | volitelné stažení, možné později |
| D9 | Pečení a vykreslování na **procesoru** | grafickou paměť drží jazykový model | GPU jako volba, když je model vypnutý |
| D10 | Audit nedává body, jen problémy | body by model začal honit místo kvality | skóre 0–100 |
| D11 | Vše kolem Blenderu (soubory s `import bpy`) pod **GPL-3.0-or-later**, zbytek **Apache-2.0** | Blender žádá u sdílených skriptů licenci slučitelnou s GPL; oddělený proces drží hranici čistou | jedna licence pro vše |
| D12 | Panda3D je **volitelná** součást | potřebuje Python a asi 65 MB; web pokryje většinu zadání | součást základu |

---

## 12. Co je vyzkoušené a co ne

Vyzkoušeno 28. 12. 2026 na jednom počítači (Windows 11, RTX 4060 Laptop, Chrome 159, Node 24, Blender 4.2.3):

| Co | Výsledek |
|---|---|
| Stavebnice three.js, 10 dílů | tři scény (maják, noční město, kostky) běží bez chyb; maják 156 snímků za sekundu, celá kontrola se 4 pohledy 9,5 s |
| 25 receptů | kód z každého se spustil, 23 v prohlížeči a 2 v Blenderu; u šesti her a ukázek prošlo i ovládání |
| Nové hry (29. 12. 2026) | zahrál je automat: nečinný hráč v obou prohraje, v bludišti jde vyhrát, v běhu vydržel přes 280 m; nový pokus vrátí vše |
| knihovna věcí (29. 12. 2026) | všech 251 druhů se nakreslilo bez chyby, nejpomalejší tvar vznikl za desítky milisekund; ve hře drží kolize, volné místo i nové kolo. Malý model ji ještě nezkoušel |
| 19 herních systémů (29. 12. 2026) | automat prošel hřiště se vším (pohyb, věci, šest druhů nepřátel, vlny, ukládání, nové kolo), odjel závod na dvě kola, splnil úkoly z rozhovoru a dohrál tři hry z receptů do vítězství; místní model je zatím nezkoušel |
| Doprava | 12 aut jezdilo 40 s bez zaseknutí, ve dvou okamžicích se dvě auta v zatáčce lehce dotkla |
| Audit na schválně rozbité scéně | našel všech 9 vložených chyb; zdi, stropy a obrazy na zdi už planě nehlásí |
| Kontrola zastaralého API | 11 nálezů v kódu ze starých videí, žádný planý poplach v šablonách |
| Šablony Babylon.js, PlayCanvas, A-Frame, CesiumJS, R3F | běží bez chyb, model GLB je vidět |
| Blender: podrobný model → pečení → GLB | 11 496 → 728 trojúhelníků, 35 s, GLB 2,1 MB |
| Audit modelu v Blenderu | našel všech 7 vložených chyb |
| Nástroje pro Blender (30. 12. 2026) | skript, kontrola, pečení, zjednodušení, převod, zrušení i díl `model` ve scéně prošly na 4.2.3; místní model je nezkoušel |
| Most do Blenderu | vyzkoušený **bez okna**: spouštění, paměť proměnných, číslo řádku chyby, odmítnutí bez klíče |

**Nevyzkoušené:** Panda3D (knihovna není stažená), Blender 5.x, most s otevřeným oknem, kontrola typů v šabloně R3F. Jak dopadl přínos pro malý model a MCP server, je v [plánu](03-implementacni-plan.md).

---

## 13. Otevřené otázky

1. **Blender 5.2 LTS** vedle 4.2: přinesl by export meshopt a AVIF. Modul ale poběží i se 4.2.
2. **Oprávnění** pro `run_blender`: spouští Python s právy uživatele. Návrh je v [04](04-mcp-integrace.md#pravidla-v-golemovi).
