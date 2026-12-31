# 02 – Příprava prostředí

## Co je potřeba
| Program | Verze | K čemu | Vyzkoušeno |
|---|---|---|---|
| **Node.js** | 24 LTS nebo 26 LTS | server, kontrola, nástroje | 24.22.3 |
| **Chrome nebo Edge** | aktuální | spuštění a snímky scény | Chrome 159 |
| **Blender** | 4.2 LTS a novější | modely, pečení | 4.2.3 |
| **uv** | 0.12+ | jen pro Panda3D | 0.12.17 |
| **ffmpeg** | libovolná | jen pro skládání ukázek v dokumentaci | |

Na používání modulu stačí Node.js a prohlížeč. Blender a ostatní jsou jen pro vývoj.

## Vyzkoušení toho, co už je hotové
Spouští se ze složky modulu.

Kontrola ukázkové scény a snímky:
```powershell
node nastroje/nahled.mjs sablony/threejs --out nahledy
```
Kontrola šablony jiného enginu. Místo `babylonjs` jde napsat `playcanvas`, `aframe` nebo `cesium`:
```powershell
node nastroje/nahled.mjs sablony --page babylonjs/index.html --out nahledy/babylonjs
```
Tyhle čtyři šablony si berou společný model z `sablony/modely`, proto se spouští ze složky `sablony`. Nástroj `start_project` ho musí zkopírovat do projektu.

Kontrola kódu na zastaralé API:
```powershell
node nastroje/lint.mjs sablony
```
Podrobný model → jednoduchý model s pečenými texturami:
```powershell
& "C:\Program Files\Blender Foundation\Blender 4.2\blender.exe" -b --factory-startup --python-exit-code 1 -P sablony/blender/sud.py -- nahledy/sud
```
Spuštění kódu ze všech receptů:
```powershell
node nastroje/over-recepty.mjs --out nahledy/recepty
```
`nahledy/` jsou jen zkušební výstupy, dají se kdykoli smazat.

Kontrola karet a odkazů:
```powershell
node nastroje/karty.mjs
```

| Proměnná | Význam |
|---|---|
| `ATELIER_BROWSER` | cesta k prohlížeči, když není na obvyklém místě |
| `ATELIER_BLENDER` | cesta k Blenderu |
| `ATELIER_ESBUILD` | cesta k `esbuild.exe`, když není ve `vendor/esbuild` |
| `ATELIER_PANDA` | Python s Panda3D, když není ve `vendor/panda3d` |

Knihovny webových enginů jsou ve `vendor/` a internet nepotřebují. Chybí jen překladač pro React (esbuild, 5 MB) a Panda3D (70 MB). Co se stáhne, odkud a kolik to má, vypíše:
```powershell
node nastroje/knihovny.mjs
```
Teprve `--ano` stahuje, například `node nastroje/knihovny.mjs esbuild panda --ano`. Panda potřebuje `uv` a Python 3.13. Každý soubor má předem daný otisk ([knihovny.json](../nastroje/knihovny.json)), při neshodě se nic neuloží.

## Struktura složky
```
Atelier3D/
├─ README.md            rozcestník
├─ CLAUDE.md            pokyny pro AI, která bude modul psát
├─ docs/                návrh, plán, testy, návod
├─ pravidla/            karty: jak se co dělá správně
├─ enginy/              karty: jednotlivé enginy
├─ recepty/             karty: hotové postupy s kódem
├─ sablony/             spustitelné základy projektů
├─ src/                 server MCP
├─ testy/               testy serveru
├─ nastroje/            kontrola v prohlížeči, kontrola kódu, zkouška receptů
├─ mereni/              měření přínosu: zadání, nástroje, výsledky
├─ scripts/             instalace
└─ skills/atelier-3d/   dovednost pro Golema a Claude Code
```

## Balíček k vydání
`node nastroje/balicek.mjs` ho vyrobí do `dist/`: vezme soubory připravené v gitu, přidá překladač pro React, zkontroluje, že v nich není jméno ani cesta z tohoto počítače, a vypíše otisk. Vedle uloží hotový záznam do obchodu. Nic nezveřejní.

| Část | Rozbalené |
|---|---|
| knihovny ve `vendor/` a překladač | asi 51 MB |
| server, karty, šablony, dokumentace | asi 5 MB |
| **ZIP** | **asi 21 MB** |
| `node.exe` 24.22.3, stahuje ho obchod zvlášť | 94 MB |

Panda3D (200 MB) v balíčku není. Zkouška balíčku: `node nastroje/over-balicek.mjs`.

## Zásady pro vývoj
- Verze knihoven jsou pevné a měnit se smí jen po úspěšném `over-recepty`.
- Spuštěné prohlížeče a Blendery po zkoušce vždy ukončit.
- Zkoušky s modelem jen v odděleném `GOLEM_HOME`, aby se Golem z měření nic nenaučil.
- Neměřit souběžně s jinou těžkou prací.
