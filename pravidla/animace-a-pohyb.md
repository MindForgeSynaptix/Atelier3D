---
id: animace-a-pohyb
about: Pohyb v čase, plynulost, postavy z Mixama, morph targety, přechody.
when: animace, pohyb, postava, mixamo, skinned, kostra, lerp, tween, useFrame, chůze
---
# Animace a pohyb

## Čas
- Vždy násob `delta`. Bez něj je hra na 144Hz obrazovce víc než dvakrát rychlejší.
- `delta` omez na 0,1 s, jinak po přepnutí karty všechno poskočí.
- Přibližování: `x += (cil - x) * (1 - Math.exp(-rychlost * dt))`. Rychlost 5 je měkká, 12 svižná (R07).
- Vlnění: `Math.sin(t * rychlost + posun)`. Každému objektu jiný `posun`, ať se nehýbou stejně.
- `THREE.Clock` je zastaralý, použij `THREE.Timer`.
- V hlavní smyčce nic nevytvářej (`new Vector3`). Pomocné vektory si připrav předem.

## Zásady živého pohybu
| Zásada | Příklad |
|---|---|
| rozjezd a dojezd | nic nezačíná ani nekončí naráz |
| příprava | před skokem se přikrčí |
| přesah | dveře se dovřou, kousek přejedou a vrátí se |
| dozvuk | vlasy, plášť a anténa dobíhají |
| oblouky | ruce a hlavy se nehýbou po přímce |
| nestejnost | listí každé trochu jinak |

Délky: odezva na klik 0,1–0,2 s, přechod 0,3–0,6 s, pohyb kamery 0,8–1,5 s.

## Postavy
- GLB s klipy: `mixer = new THREE.AnimationMixer(model)`, `mixer.update(dt)` v každém snímku.
- Přepnutí klipu: `next.reset().fadeIn(0.3).play(); last.fadeOut(0.3)`. Tvrdé přepnutí škubne (R02).
- Víc postav ze stejného modelu: `SkeletonUtils.clone(model)`. Obyčejný `clone()` kostru nesdílí správně a postavy zmizí nebo se slepí.
- Každá kopie má vlastní `AnimationMixer`, všem dej stejné `dt` z jednoho měření za snímek (Y1).
- Rychlost chůze slaď s klipem, jinak nohy kloužou. Klip chůze má být na místě („in place“).
- Mixamo: pro další klipy stačí stahovat „without skin“ (R22). Vyžaduje účet Adobe, soubor dodá uživatel.
- Chůze a běh podle rychlosti: oba klipy hrají naráz, `chuze.setEffectiveWeight(1 - k)`, `beh.setEffectiveWeight(k)`, délky srovnej přes `timeScale`. Horní polovina těla zvlášť: z klipu nech jen stopy paží.
- Klip z jiné kostry: `SkeletonUtils.retargetClip(cil, zdroj, klip, { names })`, `names` spojí jména kostí. Póza v klidu musí být u obou stejná.
- Výraz obličeje: morph targety, plynule přes `lerp`, mrkání každých 2–5 s náhodně (R08, R22).
- Avatary VRM potřebují vlastní `update(dt)` v každém snímku (R22).

## Pohyb bez klipů
- Ohebné věci (vlajka, list, ocas) přes kosti z kódu: karta `ohyb-kostmi`.
- Kolo se otočí o `ujetá dráha / poloměr`. Jiné číslo je vidět jako klouzání.
- Ozubená kola: poměr otáček je opačný než poměr zubů a sousedi se točí proti sobě.
- Mechanismus prohlédni v krajních polohách i uprostřed, jestli se díly neprotnou.
- Auto natoč podle směru jízdy, ne naopak (karta `doprava-po-cestach`).

## Blender
- Nejjistější napříč verzemi: `o.location = …; o.keyframe_insert("location", frame=1)`.
- `action.fcurves` v Blenderu 5.0 už není. Od 4.4 mají akce sloty: po ručním přiřazení nastav i `action_slot`.
- Do GLB jdou klipy z akcí. Procedurální pohyb a řidiče nejdřív zapeč do snímků.
