---
id: rozhrani-a-ukladani
about: Ukazatele, menu, dotyk, gamepad, uložení hry a přístupnost.
when: mapa, překlad, jazyk, angličtina, titulky, nápověda, HUD, rozhraní, menu, tlačítko, skóre, ukazatel, uložit, načíst, localStorage, dotyk, mobil, telefon, gamepad, ovladač, přístupnost, pauza
---
# Rozhraní a ukládání

Text a tlačítka dělej v **HTML nad plátnem**, ne jako 3D objekty. Jsou ostré, čitelné a fungují s klávesnicí.

## Rozložení
| Místo | Co tam patří |
|---|---|
| vlevo nahoře | úkol, vlna, čas |
| vpravo nahoře | skóre, peníze, pauza, zvuk |
| dole v rozích | dotykové ovládání |
| nahoře uprostřed | krátké oznámení, zmizí samo |
| střed | **nic**, tam se hraje |

- Obal přes celou obrazovku má `pointer-events: none`, jen tlačítka `auto`. Jinak přestane fungovat myš ve hře.
- Měnící se čísla: `font-variant-numeric: tabular-nums` a pevná šířka, ať text neposkakuje.
- Životy a palivo raději obrázkem nebo pruhem než slovem.
- Text aspoň 16 px, s tmavým podkladem. Čitelný na světlé i tmavé části obrazu.
- Zapisuj jen při změně, ne v každém snímku.

## Dotyk
```js
canvas.style.touchAction = 'none';
stick.addEventListener('pointerdown', (e) => { stick.setPointerCapture(e.pointerId); /* … */ });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(n, release);
```
Bez `pointercancel` zůstane směr zaseknutý. Tlačítka aspoň 44 px, ne u samého okraje: `padding: env(safe-area-inset-bottom)`. Klávesnice i dotyk mění **stejné proměnné** (`input.left`), hra nepozná rozdíl.

## Gamepad
`navigator.getGamepads()` čti v každém snímku. Osy pod 0,15 ber jako nulu. `gamepad.vibrationActuator?.playEffect('dual-rumble', { duration: 150, strongMagnitude: 0.5, weakMagnitude: 0.3 })`.

## Uložení
```js
const KEY = 'moje-hra', VERSION = 1;
const save = (data) => { try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, ...data })); } catch { /* plno nebo zakázáno */ } };
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return d?.v === VERSION ? d : null; } catch { return null; } };
```
- Ukládej **obyčejná data**: semínko světa, polohu a jen to, co hráč změnil. Svět se ze semínka vytvoří znovu (M08).
- Nikdy neukládej objekty three.js.
- Po načtení data ověř, uživatel je mohl upravit.
- Ulož po důležité události a při `visibilitychange`, ne v každém snímku.
- Úložiště patří k adrese stránky. Na jiném portu je prázdné.

## Pro každého
- Vše jde ovládat klávesnicí a je vidět, které tlačítko je vybrané.
- Plátno má `role="img"` a `aria-label` s jednou větou, co na něm je.
- Barva není jediný rozdíl: přidej tvar nebo nápis.
- `prefers-reduced-motion`: bez otřesů a samovolného otáčení.
- Důležitý zvuk má i obrazovou podobu.

## Ve hře ze systémů
`hud: { minimap: true, map: true, title: 'Název', credits: ['Hudba: …'] }` má menu, velkou mapu (N), stránku O hře, nápovědu u tlačítek i snazší ovládání (jedna ruka, přepínání místo držení, pomoc s mířením). Jazyky: `language: { words: { en: { 'Najdi klíč': 'Find the key' } } }`, angličtina rozhraní je hotová, chybějící věty vypíše `language.missing()`.

## Fotka scény
Nejdřív vykresli, hned potom přečti: `renderer.render(scene, camera); canvas.toBlob(…)`. Ve stejném kroku není `preserveDrawingBuffer` potřeba.
