---
id: kamera-a-kompozice
about: Záběr, ohnisko, ovládání kamery, čitelnost scény, přizpůsobení telefonu.
when: kamera, záběr, kompozice, fov, orbit, pohled, telefon, responsivní, pozadí
---
# Kamera a kompozice

## Záběr
- **Hlavní objekt zabírá třetinu až polovinu obrazu.** Méně hlásí kontrola jako `TOO_SMALL`.
- Úhel záběru (`fov`): předmět 25–35, scéna 40–50, hra 60–75. Široký úhel zblízka tvary zkřiví.
- Hlavní věc na průsečíku třetin, ne vždy uprostřed. Obzor ne přesně v polovině.
- **Tři plány:** něco vpředu, hlavní objekt, pozadí. Dají hloubku.
- Výška kamery: oči 1,6 m = přirozené, nízko = mohutné, shora 30–45° = přehled a strategie.
- Pozadí má být méně kontrastní a méně syté než hlavní objekt. Pomůže mlha v barvě oblohy, která zároveň schová okraje světa (M06).
- Na předváděcí snímek natoč předmět ze tří čtvrtin, ne přímo zepředu.

## Nastavení
- `near` co největší (0,1), `far` jen tak daleko, jak je vidět. Obrovský poměr = blikající plochy.
- Kamera a předmět na stejném místě = prázdný obraz (Z02).
- `OrbitControls`: `enableDamping`, `maxPolarAngle` pod 90°, ať kamera neleze pod zem (R07, D06), nejmenší a největší vzdálenost.
- Při změně okna uprav `aspect`, `updateProjectionMatrix()` a velikost rendereru.

## Plynulý pohyb
```js
const k = 1 - Math.exp(-5 * dt);           // stejné na 60 i 144 Hz
camera.position.lerp(target, k);
```
- Kamera hráče sleduje cíl se zpožděním, nikdy není pevně přilepená.
- Průlet: `CatmullRomCurve3` a poloha podle posunu stránky, zvlášť bod, kam se kamera dívá.
- Přechod mezi místy 0,8–1,5 s s rozjezdem a dojezdem.

## Telefon a různé obrazovky (R13)
- Nejdřív zkus na výšku. Hlavní objekt se musí vejít na šířku: buď zvětši `fov`, nebo oddal kameru.
- Místo pevných čísel měřítko: `clamp(innerWidth / 1920, 0.5, 1.2)`.
- Stejné zlomové šířky pro HTML i 3D.
- `setPixelRatio(Math.min(devicePixelRatio, 2))`. Telefony mají 3 a kreslily by devětkrát víc.
- Ovládání: dotyk a velká tlačítka, ne jen klávesy.

## Barva obrazu
Efekty jen jemně: vinětace 0,2–0,4, zrno 0,03–0,06, barevná vada 0,0005. Když si efektu všimneš hned, je ho moc.
