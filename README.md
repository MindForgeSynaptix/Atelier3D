<div align="center">

<img src="assets/atelier3d.svg" alt="Logo Atelier 3D" width="220">

# Atelier 3D

**Popište scénu. Malý model ji postaví, změří a opraví. Všechno na vašem počítači.**

[![CI](https://github.com/MindForgeSynaptix/Atelier3D/actions/workflows/ci.yml/badge.svg)](https://github.com/MindForgeSynaptix/Atelier3D/actions/workflows/ci.yml)
[![Stáhnout](https://img.shields.io/github/v/release/MindForgeSynaptix/Atelier3D?label=st%C3%A1hnout)](https://github.com/MindForgeSynaptix/Atelier3D/releases/latest)
[![Licence](https://img.shields.io/badge/licence-Apache--2.0%20%2B%20GPL--3.0-blue.svg)](#licence)
![Platforma](https://img.shields.io/badge/platforma-Windows%2011-0078D6.svg)
![Node.js](https://img.shields.io/badge/node.js-24%2B-5FA04E.svg)
![MCP](https://img.shields.io/badge/protokol-MCP-23A8FF.svg)

[Ukázky](#ukázky) · [Funkce](#funkce) · [Instalace](#instalace) · [Použití](#použití) · [Agenti](#zapojení-do-agenta) · [Měření](#pomáhá-to) · [Dokumentace](#dokumentace) · [English](#english)

</div>

---

Malé jazykové modely umí napsat 3D scénu, ale nevidí, že se stůl vznáší, světlo je ploché nebo kód používá funkci, která už
v knihovně není. Atelier 3D je MCP server, který jim dá hotové díly, krátké návody a hlavně **kontrolu**: scénu spustí
v prohlížeči, změří ji, vyfotí a řekne, co přesně opravit. Funguje s [Golemem](https://github.com/MindForgeSynaptix/Golem),
Claude Code a dalšími agenty.

## Ukázky

![Horské jezero za rozbřesku, zasněžené štíty a odlesk slunce na hladině](docs/obrazky/jezero.jpg)

*Celé zadání znělo: „Vytvoř 3D scénu: horské jezero za rozbřesku.“ Místní model ISTA na notebooku s 8GB grafickou kartou, necelé
3 minuty. Terén, hory a světlo jsou hotové díly Atelieru, model je vybral a složil. Bez dílu pro jezero a hory trvalo stejné zadání asi 20 minut a dopadlo hůř.*

![Osm scén, které s Atelierem postavil místní model](docs/obrazky/ukazky.jpg)

*Výběr povedených výsledků. Všechny napsal místní model ISTA (Qwen4 35B-A3B ve třech bitech) na notebooku s 8GB grafickou
kartou, každý z krátkého zadání o dvou až čtyřech větách. Minigolf vznikl s tímto serverem, ostatní při měření s jeho
předchůdcem, příkazem `check`, který měl stejný základ karet, dílů a kontroly.*

![Konev z Blenderu, koutek na čtení, konfigurátor lampy v Reactu a přechod v Babylon.js](docs/obrazky/zkouska-nastroju.jpg)

*Stejný model, každý výsledek na první pokus: konev vymodelovaná v Blenderu, koutek se staženým křeslem
([Chinese Armchair](https://polyhaven.com/a/chinese_armchair), CC0), konfigurátor lampy v Reactu a přechod v Babylon.js, který na
tlačítko přepne semafor a chodec přejde. Pátá úloha, hra v Pandě, se nepovedla.*

## Funkce

| Oblast | Co Atelier 3D umí |
|---|---|
| **Kontrola** | Spustí stránku ve skrytém prohlížeči a najde vznášející se a rozpojené díly, ploché světlo, kov bez odrazů, špatné barvy, příliš mnoho vykreslení, zastaralé API i zamrzlou stránku. |
| **Odpovědi pro malý model** | Nejvýš tři opravy, každá s radou, jeden složený obrázek ze čtyř stran a jeden další krok. Celá zpráva zůstane v souboru. |
| **Scény** | Terén, voda, stromy, tráva, skály, cesty, maják, město, stáda, vodopády, jezera, štíty se sněhem a další: 18 dílů, čtyři roční období, šest druhů světla. |
| **Věci a místnosti** | Devět povrchů kreslených kódem (dřevo, kámen, cihly, látka, kov…). Nestahují se žádné textury. |
| **Hry** | 22 hotových systémů, které se zapnou jedním voláním: hráč, kamera, nepřátelé, boj, zbraně, předměty, dveře a pasti, rozhraní, zvuk, efekty, ukládání, počasí, rozhovory a úkoly, dovednosti, vozidla, lana a látky, překlady, ladění. Kontrola vypíše, co hráč na začátku nevidí. [Přehled prvků](docs/09-herni-prvky.md) |
| **Knihovna věcí** | Přes 1 200 druhů: rostliny, kameny, zvířata s pohybem, lidé, nábytek, nádobí, jídlo, stavby, vozidla, sci-fi a fantasy. K tomu 16 vodních a ohnivých jevů a 27 krajin od louky po sopku, ve čtyřech ročních obdobích a 20 stavech (sníh, mech, spálené, padlé). Vše se počítá z kódu: celá knihovna má na disku asi 720 kB a nic nestahuje. |
| **Blender** | S nainstalovaným Blenderem 4.2 nebo novějším modeluje bez okna: vrátí řádek chyby, míry a obrázek, zapeče textury, zjednoduší model, převede formáty a zkontroluje věc pro 3D tisk. |
| **Předání** | Jeden soubor HTML na dvojklik, složka pro web, kterou jde nainstalovat jako aplikaci, nebo model GLB. |
| **Další enginy** | Babylon.js, PlayCanvas, A-Frame, CesiumJS a React Three Fiber se šablonou a stejnou kontrolou jako three.js (u Cesia základní). Hry v Pythonu s Panda3D: šablona, hotové tvary, zkouška klávesami a hodnocení snímku. |
| **Textury a zdroje** | 25 bezešvých povrchů jako soubory, hledání a stažení volných modelů, textur a obloh z Poly Haven a ambientCG se zápisem licence. |
| **Živý Blender** | Práce s uživatelem v jednom okně: každý krok jde vrátit, úpravy člověka agent pozná a nechá být. |
| **Karty** | 71 krátkých návodů: světlo, materiály, stavby, rostliny, rozměry, zvuk, návrh her, 3D tisk, výkon, enginy a 26 receptů s kódem, který jde spustit. |
| **Návrat** | Každá kontrola změněného projektu uloží verzi, vrátit se jde ke dvaceti posledním. |
| **Agenti** | MCP server se čtrnácti nástroji, které zaberou asi 3 400 tokenů, a hotová [dovednost](skills/atelier-3d/SKILL.md). |

Hotové díly, knihovna věcí a herní systémy jsou jen pro [three.js](https://threejs.org/), ale bez internetu běží všechny webové enginy.
Panda3D v balíčku není, hra v Pythonu potřebuje nainstalované [uv](https://docs.astral.sh/uv/).

## Jak práce probíhá

```
zadání ─► šablona ─► karta s návodem ─► kód a díly ─► kontrola v prohlížeči ─► hotovo
                                            ▲                    │
                                            └── nejvýš 3 opravy ◄┘   horší výsledek? návrat k verzi
```

Takhle vypadá odpověď na schválně rozbitou scénu:

```
CHECK 1 | BROKEN | three | 165 fps | 828 trojúhelníků | 68 vykreslení | velikost 14 × 2.4 × 14 m
1. NOT_LOADED: 404: chybi.png
   → Soubor chybí nebo má jinou cestu. Pozor na velká a malá písmena.
2. FLOATING: kostka se vznáší 1.2 m nad „podlaha“.
   → Sniž position.y o 1.2, nebo polohu spočítej z výšky terénu.
…
NEXT: oprav body 1 až 3 a zavolej check_scene.
```

## Požadavky

| | Minimum | Testováno |
|---|---|---|
| Systém | Windows 11 | Windows 11 Pro |
| Node.js | 24 | 24.22 |
| Prohlížeč | Edge nebo Chrome | Chrome 159 |
| Model | umí volat nástroje; lepší je, když vidí obrázky | ISTA (Qwen4 35B-A3B) v Golemovi |
| Internet | není potřeba, webové knihovny jsou součástí modulu; stahují se jen modely a textury, o které si řeknete | |

Server sám nemá žádné další závislosti, nic se do něj nedoinstalovává.

## Instalace

1. **[Stáhněte Atelier 3D](https://github.com/MindForgeSynaptix/Atelier3D/releases/latest)** (soubor `Atelier3D-<verze>.zip`) a rozbalte ho tam, kde má zůstat.
2. Spusťte **`Instalovat.cmd`**.

Instalace zkontroluje Node.js a prohlížeč, chybějící Node.js nabídne doinstalovat a nabídne zapojení do Claude Code. Soubor
není podepsaný, Windows může zobrazit varování SmartScreen: *Další informace → Přesto spustit*.

### Ze zdrojového kódu

```powershell
git clone https://github.com/MindForgeSynaptix/Atelier3D.git
cd Atelier3D
node --test testy/scena.test.ts   # kontrola, že nic nechybí
node nastroje/knihovny.mjs esbuild --ano   # jen pro React: stáhne překladač, 12 MB
```

## Použití

S nástroji pracuje agent, vám stačí běžná věta:

- *„Vytvoř 3D scénu: rybářská chata u jezera na podzim, svítání.“*
- *„Udělej jednoduchou 3D hru, kde vyhýbám loďkou skalám.“*
- *„Postav mi v prohlížeči starou dílnu s lampou nad ponkem.“*

Nejlépe funguje, když řeknete **co**, **styl**, **náladu** a **k čemu to bude**. Další rady jsou v [návodu](docs/06-navod-pro-uzivatele.md).

**Hotový projekt** agent uloží do složky `out` jako jeden HTML soubor. Otevřete ho dvojklikem, internet nepotřebuje a dá se poslat dál. Umí i GLB pro Blender.

Rozpracovaný projekt otevřete přetažením jeho složky na `Otevrit.cmd`, nebo příkazem:

```powershell
node src/open.ts "D:\Projekty\rybarska-chata"
```

U něj dvojklik na `index.html` nestačí, stránka se skládá z více souborů a prohlížeč je z disku nenačte.

| Nástroj | Co dělá |
|---|---|
| `start_project` | založí projekt ze šablony `scene`, `object`, `game` nebo `model`, na přání v jiném enginu |
| `get_card` | vydá návod, recept nebo vysvětlí kód chyby |
| `list_parts` | ukáže hotové díly a jejich parametry |
| `update_scene` | přidá, změní nebo odebere věci ve scéně; vrátí starší verzi |
| `check_scene` | scénu spustí, změří, vyfotí a řekne, co opravit; hru i zahraje |
| `preview_part` | vyzkouší jeden díl na podlaze vedle postavy, i s krajními hodnotami |
| `export_project` | uloží hotovou práci jako jeden HTML soubor, webovou aplikaci nebo model GLB |
| `make_texture` | vyrobí bezešvý povrch jako soubory |
| `find_asset` | najde a stáhne volný model, texturu nebo oblohu a zapíše licenci |
| `run_blender` | spustí skript v Blenderu bez okna, vrátí řádek chyby, míry a obrázek |
| `check_model` | změří GLB, blend, FBX, OBJ nebo STL, i pro 3D tisk |
| `process_model` | zmenší model, zapeče textury, převede formát |
| `blender_live` | pracuje s vámi v otevřeném okně Blenderu |
| `job_status` | počká na dlouhou práci nebo ji zruší |

## Zapojení do agenta

**Claude Code** zapojí instalace. Ručně (cestu změňte podle sebe):

```powershell
claude mcp add atelier3d --scope user -- node "C:\Atelier3D\src\server.ts"
```

**Golem** 1.6.0 a novější si Atelier 3D nainstaluje sám v části *Moduly*, i s dovedností. Ruční zapojení a ostatní programy
popisuje [MCP integrace](docs/04-mcp-integrace.md#zapojení). Při ručním zapojení agentovi připojte i složku
[`skills`](skills/), bez dovednosti si malý model často píše všechno po svém.

## Pomáhá to?

Model ISTA dostal deset zadání dvakrát, jednou s pomocí a jednou bez ní. Autor projektu pak vybíral z dvojic lepší výsledek
naslepo.

| | S pomocí | Bez pomoci |
|---|---|---|
| Lepší výsledek | **8** | 1 |
| Celkový čas | 177 minut | 61 minut |

Jedna dvojice dopadla nerozhodně. První kolo na jiných šesti zadáních přitom vyšlo opačně, 2 : 4, a teprve podle něj se karty
a díly opravily. Hodnotil jeden člověk, každé zadání běželo jednou a pomoc tehdy ještě neměla podobu serveru. Je to slušná
známka přínosu, ne důkaz.

Pozdější kolo už se serverem mělo čtyři zadání na každém ze dvou modelů a dopadlo 3 : 1 pro modul u obou. S modulem byl výsledek
hezčí, bez něj někdy lépe fungovala pravidla hry, proto dnes kontrola nejdřív připomíná funkci a teprve potom vzhled. Nástroje pro
Blender, stahování modelů, React, Babylon.js a Pandu zkoušela ISTA po jedné úloze: čtyři z pěti prošly, hra v Pandě ne.
Celé měření je [ve složce mereni](mereni/README.md).

## Bezpečnost

- Kód od modelu běží jen v prohlížeči s prázdným dočasným profilem, nikdy v procesu serveru.
- Kontrola nepustí stránku na internet. Výjimkou jsou jen knihovny ze sítě jsDelivr v přesně dané verzi, kvůli starším projektům.
- Místní server poslouchá jen na `127.0.0.1` a vydává jen soubory projektu.
- Server zapisuje jen do složky projektu a ukončuje jen prohlížeče, které sám spustil.

## Stav projektu

Scény, věci a malé hry pro web fungují. Známá omezení:

- Testovaný je jen Windows 11 s grafikou NVIDIA.
- Vývoz do GLB nepřenese světla, oblohu ani pohyb. Vyzkoušený je zpětným načtením v three.js.
- Kontrola pozná rozbitou stavbu, ne nevkus. Hru postavenou z hotových systémů umí projít a dohrát, u ostatních her jen zkusí ovládání a nové kolo. Jestli je zábavná a přiměřeně těžká, musíte posoudit vy.
- Jedna scéna trvala malému modelu na testovaném notebooku od 3 do 35 minut, podle toho, kolik si musí napsat sám.
- Nástroje pro Blender jsou vyzkoušené na verzích 4.2 a 5.3.1. Skript v Blenderu má práva uživatele: modul hlídá zápis mimo projekt, síť i spouštění programů, úplná ochrana to ale není.
- Herní systémy, díly a knihovna věcí fungují jen s three.js. Panda3D je nejslabší část, místní model v ní hru bez chyby zatím nedokončil.

## Architektura

```
 agent (Golem, Claude Code)
            │ MCP přes stdio
        server.ts ─► tools.ts
            │
  ┌─────────┼──────────────┬───────────────┐
 karty    díly         scéna a verze     kontrola
 návody   katalog      scene.json        skrytý prohlížeč
 recepty  parametry    20 verzí          měření · snímky · zpráva
```

| Složka | Obsah |
|---|---|
| `src/` | server |
| `pravidla/`, `recepty/`, `enginy/` | karty pro model a zároveň dokumentace |
| `sablony/` | základy projektů, díly, povrchy a herní systémy |
| `nastroje/` | jádro kontroly, zkouška receptů, most do Blenderu |
| `skills/` | dovednost pro agenty |
| `testy/` | testy serveru |
| `mereni/` | měření přínosu |
| `docs/` | návrh a dokumentace |

## Dokumentace

| Téma | Dokumenty |
|---|---|
| Začínáme | [Návod](docs/06-navod-pro-uzivatele.md) · [Příprava prostředí](docs/02-priprava-prostredi.md) |
| Agenti | [MCP integrace](docs/04-mcp-integrace.md) · [Dovednost](skills/atelier-3d/SKILL.md) |
| Pravidla | [Zlatá pravidla](pravidla/zlata-pravidla.md) · [Osvětlení](pravidla/osvetleni.md) · [Materiály](pravidla/materialy.md) · [Kolo funkce](pravidla/kolo-funkce.md) · [Kolo detailů](pravidla/kolo-detailu.md) · [Kódy chyb](pravidla/caste-chyby.md) · [Zastaralé API](pravidla/zastarale-api.md) |
| Recepty | [Vlastní díl](recepty/vlastni-dil.md) · [Ostrov](recepty/ostrov-a-krajina.md) · [Interiér](recepty/interier.md) · [Hra ze systémů](recepty/hra-ze-systemu.md) · [Hra s příběhem](recepty/hra-s-pribehem.md) · [Hra s autem](recepty/hra-s-autem.md) · [Hra s hodem](recepty/hra-hazeni.md) · [Běh](recepty/hra-behani.md) · [Bludiště](recepty/hra-bludiste.md) · [Stavba s okny](recepty/stavba-s-okny.md) · [Doprava](recepty/doprava-po-cestach.md) · [Výrobek na webu](recepty/predvadeni-produktu.md) |
| Enginy | [Jak vybrat](enginy/00-vyber-enginu.md) · [three.js](enginy/threejs.md) · [React Three Fiber](enginy/react-three-fiber.md) · [Babylon.js](enginy/babylonjs.md) · [Blender](enginy/blender.md) |
| Návrh | [Blueprint](docs/01-blueprint.md) · [Plán](docs/03-implementacni-plan.md) · [Herní prvky](docs/09-herni-prvky.md) · [Knihovna věcí](docs/10-knihovna-veci.md) · [Testování](docs/05-testovani-a-provoz.md) · [Postup práce](docs/07-workflow.md) · [Pravidla pro vývoj](CLAUDE.md) |
| Vydání | [Změny](CHANGELOG.md) · [Zdroje](docs/08-zdroje.md) |

## Vývoj

```powershell
node nastroje/karty.mjs                 # karty a odkazy
node nastroje/lint.mjs sablony          # zastaralé API
node --test testy/scena.test.ts         # server bez prohlížeče
node --test testy/prohlizec.test.ts     # se skutečným prohlížečem, jen místně
node --test testy/systemy.test.ts       # herní systémy, jen místně
node nastroje/prvky.mjs                 # přehled herních prvků
node nastroje/veci.mjs                  # knihovna věcí: odkazy a velikost
```

První tři kontroly běží na GitHubu při každé změně větve `main`.

## English

Atelier 3D is an MCP server that helps small local language models build 3D scenes, objects and simple games for the web.
The model gets ready-made parts, short how-to cards and, most importantly, a checker: it opens the page in a hidden browser,
measures the scene, takes pictures from four sides and returns at most three concrete fixes. It finds floating or detached
parts, flat lighting, metal with nothing to reflect, deprecated APIs and frozen pages. The server has no dependencies beyond
Node.js 24 and an installed Edge or Chrome. It is strongest with three.js; Babylon.js, PlayCanvas, A-Frame, CesiumJS and React
Three Fiber have a template and the same checker, and an installed Blender 4.2 or newer adds modelling, baking and 3D print checks.

In a blind comparison on ten tasks, the project's author preferred the assisted result of a 3-bit Qwen4 35B-A3B in eight cases,
at about three times the running time; an earlier round on six other tasks went 2 to 4 against it. Each task ran once, and the
test used a predecessor of this server, a command-line version of the same approach.

To install it on Windows 11, download `Atelier3D-<version>.zip` from the
[latest release](https://github.com/MindForgeSynaptix/Atelier3D/releases/latest), extract it and run `Instalovat.cmd`.
GOLEM 1.6.0 or newer installs it from its module store. The documentation and answers are in Czech; the MCP tool descriptions are in English.

## Licence

Atelier 3D je dostupný pod licencí [Apache 2.0](LICENSE). Soubory pro Blender (`import bpy`) jsou pod
[GPL 3.0 nebo novější](LICENSES/GPL-3.0-or-later.txt), protože používají jeho rozhraní. Podrobnosti jsou v souboru [NOTICE](NOTICE).
Knihovny ve složce `vendor/` mají vlastní licence, přehled je tamtéž.

Scény, které s Atelierem vytvoříte, jsou vaše.
