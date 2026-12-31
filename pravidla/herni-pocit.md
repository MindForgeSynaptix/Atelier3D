---
id: herni-pocit
about: Aby hra reagovala a údery měly váhu: otřes, zastavení, zmáčknutí, záblesk, s čísly.
when: herní pocit, šťáva, juice, odezva, otřes kamery, náraz, úder, výbuch, nudná hra, animace zásahu, hitstop, vibrace
---
# Herní pocit

Pořadí má smysl, další krok nezachrání předchozí:
1. **Odezva do 0,1 s** po stisku. Nečekej na konec animace.
2. **Rozjezd a dojezd** pohybu hráče.
3. **Okamžik kontaktu:** záblesk, zmáčknutí, krátké zastavení.
4. **Kamera:** otřes, rozšíření záběru.
5. **Zvuk** ve stejném snímku (karta `zvuk`).

## Kolik čeho
| Událost | Otřes | Zastavení | Další |
|---|---|---|---|
| sebrání | 0,15 | – | vyskočí, zvětší se a zmizí za 0,28 s, číslo skóre cukne |
| skok, dopad | 0,2 při dopadu | – | natažení 1,15, při dopadu zmáčknutí 0,85 |
| zásah hráče | 0,4 | 70 ms | záblesk materiálu, zčervenání okraje |
| zničení | 0,3 | 40 ms | úlomky, kouř |
| výbuch | 0,7 | 90 ms | bílý záblesk 0,1 s, záběr +8° |
| zrychlení | – | – | záběr +6°, čáry po stranách |

## Hotové funkce
```js
let trauma = 0, freeze = 0; const tweens = [];
const shake = (n) => { trauma = Math.min(1, trauma + n); }, hitstop = (s) => { freeze = Math.max(freeze, s); };
const tween = (time, f, done) => tweens.push({ t: 0, time, f, done });
const back = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;     // přejede cíl a vrátí se
const squash = (o, y = 0.85) => tween(0.18, (k) => { const s = y + (1 - y) * back(k); o.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); }, () => o.scale.set(1, 1, 1));

function feel(dt) {                                                 // skutečný čas, běží i při zastavení
  freeze = Math.max(0, freeze - dt); trauma = Math.max(0, trauma - 1.4 * dt);
  for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t += dt; w.f(Math.min(1, w.t / w.time)); if (w.t >= w.time) { tweens.splice(i, 1); w.done?.(); } }
}
const wobble = (t, k) => Math.sin(t * 61 + k * 9) * 0.6 + Math.sin(t * 97 + k * 23) * 0.4;
```
- **Otřes** použij jako `trauma ** 2`, malé události tak sotva hnou a velké trhnou. Přičti ho **po** nastavení kamery: `camera.position.x += 0.4 * trauma ** 2 * wobble(t, 1)`. V šabloně hry se kamera pohybuje plynule k cíli, posun proto v dalším snímku zase odečti.
- **Zastavení:** herní krok dostane `freeze > 0 ? 0 : dt`. Kreslení, otřes a zvuk běží dál.
- **Záblesk:** `emissive` musí mít barvu, u černé nepomůže žádná intenzita.
- **Záběr:** po změně `fov` vždy `updateProjectionMatrix()`.

## Čeho je moc
- Otřes pořád, nebo bez ubývání: špatně se dívá a schová hru.
- Zastavení u každé drobnosti: hra působí zasekaně.
- Efekt, který zakryje další rozhodnutí hráče.
- Nejsilnější efekt u sebrání mince. Síla roste s důležitostí.

## Ohled na lidi
```js
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
```
Když platí: bez otřesu, bez blikání, bez změny záběru. Obrazovka nesmí blikat víc než třikrát za sekundu.
