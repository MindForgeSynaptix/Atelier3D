---
id: optimalizace
about: Rychlost: vykreslení, instance, textury, stíny, komprese, načítání.
when: pomalé, seká se, fps, výkon, optimalizace, draw calls, instancing, LOD, velikost souboru, telefon
---
# Optimalizace

**Nejdřív změř, pak měň.** `check_scene` ukáže počty. Jedna změna, nové měření.

## Cíle
| | Telefon | Počítač |
|---|---|---|
| vykreslení na snímek | do 100 | do 200–500 |
| trojúhelníky | do 300 tisíc | do 1 milionu |
| textury v paměti | do 128 MB | do 512 MB |
| stahování | do 5 MB | do 20 MB |
| světla se stíny | 1 | 1–2 |

Textura 2048² zabere v paměti asi 22 MB bez ohledu na velikost souboru JPG. Kvůli paměti se vyplatí KTX2.

## Co zrychlí nejvíc
1. **Instance.** Stejný tvar víc než 40× → `InstancedMesh`. V přepisu M02 mělo 10 tisíc kostek 35 snímků za sekundu zvlášť a 120 s instancemi.
2. **Nekreslit neviditelné.** Kostky uvnitř země se vůbec nevytváří (M02). Vzdálené části světa vypni.
3. **Méně materiálů.** Sdílet, slučovat geometrie stejného materiálu (`mergeGeometries`).
4. **Rozlišení.** `setPixelRatio` nejvýš 2, na slabém telefonu 1–1,5.
5. **Stíny.** Menší mapa, těsný záběr, nehybná scéna bez obnovy.
6. **Průhlednost.** Velké překrývající se průhledné plochy (kouř) jsou drahé. Méně, ale větších.
7. **Efekty.** Každý průchod celou obrazovkou stojí. Zastínění a hloubku ostrosti počítej v polovičním rozlišení.
8. **Detail podle vzdálenosti.** `LOD`: plný, třetina, desetina, za hranicí nic.

## Smyčka
- Nevytvářej objekty v každém snímku, uklízeč paměti pak seká.
- V Reactu nic ve `useFrame` neposílej do `setState`.
- Výpočet na stovky objektů rozděl do víc snímků, nebo do Web Workeru.
- Generování světa po kouscích v `requestIdleCallback` (M06).

## Úklid
Odebraný objekt uvolni: `geometry.dispose()`, `material.dispose()`, každá textura `dispose()`. `InstancedMesh.dispose()` také. Jinak paměť roste (M06).

## Soubory GLB
`process_model compress`: **meshopt** pro většinu (rychlé rozbalení), Draco pro nejmenší soubor, textury WebP nebo KTX2, rozměr na polovinu. Draco potřebuje nastavený `DRACOLoader`, meshopt `setMeshoptDecoder`. Ztráta je vidět až pod 10 bitů na souřadnici.

Měření a hledání brzdy je na kartě `ladeni-a-vykon`.

## Klikání do složitých modelů
Pro paprsky do podrobných modelů použij `three-mesh-bvh`, nebo neviditelný jednoduchý tvar.
