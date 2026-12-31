---
id: kolo-funkce
about: Jak ověřit, že hra nebo ovládání opravdu funguje, dřív než se začne leštit vzhled.
when: funkce, nefunguje, ovládání, zasekne, uvízne, nejde vyhrát, tlačítko, ověřit, vyzkoušet, dohrát, ONE_WAY, LEFT_BEHIND, LOOSE_END, KEY_DEAD, SCORE_JUMP
---
# Kolo funkce

Přijde **jednou, před kolem detailů**. Hezká věc, která se zasekne, je horší než prostá, která funguje. Zkoušej ji zvenku jako člověk, klávesami a klikáním. Přepsat polohu nebo skóre z konzole nic nedokáže.

## 1. Pravidla napiš vcelku
Pohyb, cíl, konec a nové kolo patří do jednoho souvislého kusu kódu. Když jimi projdeš najednou, uvidíš, co si odporuje. Vzhled přidávej až k hotovým pravidlům.

## 2. Tam i zpátky
| Zkus | Musí platit |
|---|---|
| držet každou klávesu, až se pohyb zastaví o kraj | jiná klávesa nebo čekání hráče vrátí |
| vyjet úplně nahoru a dolů | nezůstane tam viset |
| zapnout, vypnout, **znovu zapnout** | podruhé to jde stejně jako poprvé |
| prohrát a dát `R` | začátek je stejný jako poprvé |

Častá past je podmínka přesně na kraji. Poloha se ořízne na `MAX`, ale klesání platí jen pod `MAX - 0.05`, takže se nikdy nespustí:
```js
if (y > MIN && y < MAX - 0.05) v = -1; // ŠPATNĚ: na MAX už neklesá
if (y > MIN) v = -1;                   // správně: o kraje se postará clamp
```

## 3. Jde splnit cíl?
- **Dosah:** vypiš si, kam se hráč dostane v každé ose. Všechno, co se má sebrat, musí ležet uvnitř. Pohybuje-li se jen v rovině, musí být v téže rovině i cíle.
- **Počet:** dosažitelných věcí je aspoň tolik, kolik chce výhra, nebo se doplňují.
- **Jedna věc = jeden bod:** sebranou hned vyřaď ze seznamu, jinak se počítá v každém kroku znovu a první mince vyhraje hru:
```js
for (let i = mince.length - 1; i >= 0; i--) if (mince[i].position.distanceTo(hrac.position) < 1) { scene.remove(mince[i]); mince.splice(i, 1); body++; }
```
- **Čas a zásoby:** stačí na cestu tam i zpátky.
- Dohraj hru jednou až do výhry a jednou do prohry.

## 4. Drží to pohromadě?
- Díl patří do skupiny věci, se kterou se hýbe. V šabloně je to čtvrtý parametr: `add(tvar, material, 'jmeno', skupina)`. Bez něj zůstane stát ve scéně.
- Co visí na laně nebo řetězu, má `position.y = -delka`. Závěs i zavěšená věc jsou v jedné skupině s počátkem v místě zavěšení, jinak se při výkyvu rozejdou.
- Podívej se zblízka i **za pohybu**, ne jen v klidu.

## 5. Kódy
| Kód | Co udělat |
|---|---|
| `ONE_WAY` | hráč uvízne na kraji: oprav podmínku, viz výš |
| `KEY_DEAD` | do jedné strany hráč nejede: doplň chybějící směr |
| `SCORE_JUMP` | jedna věc přidá víc bodů: chybí `splice` |
| `LEFT_BEHIND` | díl přidej do skupiny věci, která odjela |
| `LOOSE_END` | zavěšenou věc posuň na konec závěsu |

Co nesedí, oprav a dej `check_scene`. Potom přijde kolo detailů.
