---
id: spoje-a-lana
about: Klouby, panty, pružiny, lana, řetězy, látky, měkké věci, vrstvy kolizí a další fyzika nad rámec základů.
when: lano, provaz, řetěz, látka, vlajka, závěs, opona, pant, kloub, joint, pružina, spring, kyvadlo, houpačka, cloth, rope, soft body, želé, vrstvy kolizí, maska, kapsle, odpor vzduchu, hustota, ragdoll
---
# Spoje, lana a látky

## Ve hře ze systémů je to hotové
```js
const { ropes } = game.setup({ world: {}, player: {}, ropes: { wind: 0.6 } });
const lano = ropes.rope([0, 4, 0], null, { length: 2, load: bedna });     // břemeno na laně, počátek bedny je v úchytu
ropes.rope([-3, 3, 0], [3, 3, 0], { chain: true, length: 7 });            // prověšený řetěz
ropes.cloth([0, 3, -2], 2, 1.4, { pins: 'left' });                       // vlajka; top = závěs, corners = plachta
ropes.hinge(kridlo, { axis: 'y' });                                       // lítačky, hráč do nich strčí
ropes.hinge(cedule, { axis: 'x', swing: true });                          // visí a houpe se
ropes.soft(sliz);                                                          // zmáčkne se při dopadu
lano.cut();                                                                // přestřihne, bedna spadne
```
Zasažené postavy padají samy (směrem od rány, s dokmitáním).

## Princip lana a látky
Body a mezi nimi pevné délky. V každém kroku: každý bod pokračuje v pohybu a spadne, potom se délky několikrát srovnají.
```js
for (const p of body) { if (p.drzi) continue; const v = p.pos.clone().sub(p.old).multiplyScalar(0.99); p.old.copy(p.pos); p.pos.add(v); p.pos.y -= g * dt * dt; }
for (let n = 0; n < 6; n++) for (const [a, b, delka] of spoje) { d.subVectors(b.pos, a.pos); const f = (d.length() - delka) / d.length() / 2; if (!a.drzi) a.pos.addScaledVector(d, f); if (!b.drzi) b.pos.addScaledVector(d, -f); }
```
- Pevný krok 1/60 s a víc opakování = tužší. Měnit krok podle snímků nejde, lano se rozkmitá.
- Lano o 10–20 % delší než vzdálenost úchytů se hezky prověsí.
- Látka: mřížka 10 × 10 stačí, `side: DoubleSide`, normály přepočítat po každém kroku.

## Pružina
`v += (-tuhost * x - tlumeni * v) * dt; x += v * dt`. Tuhost 120, tlumení 7 = dvakrát se zhoupne. Tlumení `2 * sqrt(tuhost)` = dojede bez překmitu.

## Klouby v Rapieru
`RAPIER.JointData.revolute(bodA, bodB, osa)` pant, `spherical(bodA, bodB)` řetěz nebo rameno, `fixed(…)` svar, `prismatic(…)` píst, `rope(delka, bodA, bodB)` lano. `world.createImpulseJoint(data, telesoA, telesoB, true)`. Meze pantu `joint.setLimits(-1.5, 1.5)`.

## Kdo se s kým sráží
Skupiny jsou 16 bitů „co jsem“ a 16 bitů „s kým se srážím“: `collider.setCollisionGroups((jsem << 16) | sKym)`.

| Skupina | Bit | Sráží se s |
|---|---|---|
| svět | 1 | vším |
| hráč | 2 | svět, nepřítel |
| nepřítel | 4 | svět, hráč, střela |
| střela hráče | 8 | svět, nepřítel |

Bez skupin střela trefí vlastní zbraň. Ve hře ze systémů to řeší `team` a `by`.

## Další hodnoty
- **Kapsle** je nejlepší tvar pro postavu, nezachytí se o hranu schodu.
- **Tlustý paprsek** (posun celého tvaru) místo tenkého: chůze po hraně, rychlé střely. V Rapieru `world.castShape(…)`.
- **Hustota** určí hmotnost z objemu: dřevo 0,6, voda 1, kámen 2,6, ocel 7,8. Pod 1 plave.
- **Odpor vzduchu** `v *= Math.exp(-k * dt)`: kámen 0,01, list 3. Konečná rychlost pádu je `g / k`.
- **Otáčení** má vlastní rychlost i odpor. Bez tlumení 0,5–2 se spadlé věci točí věčně.
