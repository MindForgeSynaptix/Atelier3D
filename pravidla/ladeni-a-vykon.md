---
id: ladeni-a-vykon
about: Hledání chyb ve hře, zkušební hraní, měření snímků, paměť, stránka jako aplikace, vlastní systémy a štítky.
when: ladění, debug, konzole, chyba ve hře, kolize nejsou vidět, zasekl se, testování, zkouška hry, fps graf, profilování, paměť roste, memory leak, zátěž, PWA, aplikace, načítání, loading, verze, plugin, vrstvy, layers, štítky, tagy
---
# Ladění, zkoušení a výkon

## Ve hře ze systémů
`debug: {}` v `game.setup`, nebo `?ladeni` za adresou. **F9** ukáže graf snímků, kolize, postavy a cesty. Klávesa pod Esc otevře příkazy.

| Příkaz | K čemu |
|---|---|
| `show nav` | kde se dá projít: zeleně ano, červeně ne |
| `spectator` | volná kamera, hráč stojí |
| `god`, `tp 10 0 5`, `item klic`, `give rifle` | přeskočit na zkoušené místo |
| `speed 0.2`, `step` | zpomalit, po snímku |
| `spawn brute 3`, `stress walker 60` | víc nepřátel, zátěž s měřením |
| `leaks`, `events` | roste paměť? co se dělo |

Vlastní hodnota: `debug.watch('klíče', () => items.count('klic'))`, čára `debug.draw(odkud, kam, '#ff0')`.

## Zkoušení
- `check_scene` hru sám zahraje klávesami a řekne, jestli šla dohrát a co je nedostupné. To je zkouška celku, spusť ji po každé změně.
- Zkouška jednoho pravidla: připrav stav, zavolej, porovnej. `items.give('klic'); if (items.count('klic') !== 1) console.error('klíč se nepřidal');` Chybu z konzole `check_scene` ukáže.
- Stejná náhoda pokaždé: `game.rng()`, ne `Math.random()`. Chyba se pak dá zopakovat.

## Kde se ztrácí čas
1. Zmenši okno na čtvrtinu. Zrychlilo se to → brzdí **grafická karta**: efekty, průhlednost, rozlišení, stíny.
2. Nezrychlilo → brzdí **procesor**: moc vykreslení (`renderer.info.render.calls`), fyzika, hledání cest.
3. Přesně: F12 → Performance → záznam 3 s. Široký žlutý blok je funkce, která to zdržuje.

- Zadní strany se nekreslí samy (`FrontSide`). `DoubleSide` jen na tenké věci.
- Co je mimo záběr, vynechá three.js samo. Co je **za zdí**, ne: skryj místnost `skupina.visible = false`, když hráč není u dveří.
- Kvalita podle rychlosti: průměr nad 22 ms po 2 s → `renderer.setPixelRatio(Math.max(0.75, pomer * 0.85))`, pak vypni stíny. Zpátky až po 10 s pod 12 ms, jinak to kmitá.
- Malé obrázky slož do jednoho (atlas) a posuň `uv`. Jeden materiál = jedno vykreslení.

## Vrstvy a štítky
- Vrstvy three.js: `o.layers.set(1)` a `camera.layers.enable(1)`. Minimapa nebo paprsek tak vidí jen něco.
- Štítek: `o.userData.tag = 'sbiratelne'`, najdeš přes `scene.traverse`.
- Vlastní systém: funkce, která dostane `game`, přidá se do `game.steps` a `game.on(…)`, vrátí svoje rozhraní. Soubory v `systems/` neměň.

## Načítání a hotová hra
- Stahuje se něco? Ukaž pruh: `THREE.DefaultLoadingManager.onProgress = (url, hotovo, celkem) => { pruh.style.width = `${(100 * hotovo) / celkem}%`; }`. Bez stahování pruh nedělej.
- První snímek se seká kvůli překladu materiálů: `await renderer.compileAsync(scene, camera)` před zahájením.
- `export_project` složí hru do jednoho souboru, `format: "app"` do složky, kterou si jde nainstalovat jako aplikaci. Starší verze vrátí `update_scene restore`.
