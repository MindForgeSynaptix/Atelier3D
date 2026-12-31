---
id: fyzika-a-hry
about: Fyzika, kolize, ovládání hráče, smyčka hry, doladění.
when: hra, fyzika, kolize, rapier, skok, hráč, ovládání, skóre, gravitace, náraz, raycast
---
# Fyzika a hry

## Nejdřív hratelnost
1. Pohyb kostky po podlaze. 2. Kolize. 3. Cíl a prohra. 4. Teprve pak vzhled. Když není zábava s kostkami, modely to nezachrání.

## Oddělené vrstvy
| Vrstva | Obsah | Jak často |
|---|---|---|
| stav hry | pozice, skóre, mapa; obyčejná data | při události |
| simulace | fyzika, pravidla | pevný krok 1/60 s |
| zobrazení | meshe podle stavu | každý snímek |

Data a meshe drž zvlášť a propoj je **jedním místem**, které zobrazení obnoví. Mesh měň, jen když se změnila data, ne při každém kroku (S04).

## Pevný krok
```js
let rest = 0;
function tick(dt) { rest += Math.min(dt, 0.1); while (rest >= STEP) { simulate(STEP); rest -= STEP; } }
```
Bez něj hráč na pomalém počítači propadne podlahou a na rychlém se třese (M05).

## Knihovna, nebo vlastní kolize
- Házení, stavění, auta → **Rapier** (`@dimforge/rapier3d-compat`, v R3F `@react-three/rapier`).
- Chůze po kostkách nebo rovině → stačí vlastní: najdi blízké kostky, nejbližší bod, posuň hráče po ose s **nejmenším** překryvem a zruš rychlost v tom směru (M05).

### Rapier (R09, R21)
- Těleso: `fixed` stojí, `dynamic` padá, `kinematicPosition` hýbe kód (výtah, plošina).
- Tvar kolize drž jednoduchý: kvádr, koule, kapsle, `hull`. `trimesh` jen pro nehybný terén.
- Hráč je kapsle se zamčeným otáčením.
- Senzor (`sensor`) hlásí průchod a nebrzdí: koš, cílová čára, sebrání mince.
- Skok jen na zemi: krátký paprsek dolů, ne podle výšky.
- Rychlé střely: zapni CCD, jinak proletí zdí.
- Při vrácení na start vynuluj rychlost i otáčení.
- Polohu dynamického tělesa měň **na tělese**, ne na meshi. Mesh ji jen kopíruje.
- Odraz je vlastnost dvojice: míč 0,8 na betonu, v písku 0,1.
- Skóre nepočítej uvnitř hlášení o srážce, jeden dotek přijde víckrát. Zapiš si ho a zpracuj po kroku.
- V R3F obal funkce pro kolize do `useCallback`, jinak se těleso vytvoří znovu.

## Nic nesmí uvíznout
- Co se kutálí nebo klouže, skončí jednou v koutě. Když tam na to hráč ani soupeř nedosáhne, hra stojí.
- Meze soupeře počítej z velikosti hřiště a obou poloměrů, ne odhadem: musí dosáhnout ke každé stěně.
- Pojistka: když se věc 2 s skoro nehne, postrč ji ke středu nebo začni novou rozehrávku.
- Zkouška: nech hru minutu běžet a sleduj, jestli se věc pořád hýbe.

## Míření a klikání
- Myš převeď na rozsah −1 až 1, výška je opačně: `y = -(clientY / h) * 2 + 1`.
- U InstancedMesh vrací paprsek `instanceId`. Matici instance násob polohou rodiče (M07).
- Objekty, které se mají přeskočit (voda, efekty), dej do jiné vrstvy (`layers`, M08).
- Pohyb myši počítej nejvýš jednou za snímek (S08).

## Životy a ochrana po srážce
Po srážce dej hráči 1,5 s ochrany a **srážky během ní opravdu přeskoč**. Samotné blikání nestačí, tři životy by zmizely za dvě sekundy.
```js
guard -= dt; player.visible = guard <= 0 || Math.floor(time * 12) % 2 === 0;
if (guard <= 0 && hit) { lives--; guard = 1.5; }
```

## Šťáva, která hru prodá (R03, R21)
Každá akce má tři odezvy: **obraz** (otřes 0,1 s, částice), **zvuk** (3–4 varianty, náhodná výška) a **pohyb** (zvětšení a návrat). Přidej skóre s animací, rychlý restart klávesou `R` a první tři sekundy bez textu.

Čísla a hotový kód: karta `herni-pocit`. Cíl a obtížnost: `navrh-hry`.

## Ladicí pomůcky
Obrysy kolizí, vypsaná poloha, zpomalení času (M04, M05).
