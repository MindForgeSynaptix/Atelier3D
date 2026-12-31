# 06 – Návod pro uživatele

Platí pro verzi 0.1.0. Weby staví hlavně s three.js, na přání i s Babylon.js, PlayCanvas, A-Frame nebo CesiumJS. Co bude umět dál, je v [plánu](03-implementacni-plan.md).

## Jak si říct o výsledek
Stačí běžná věta. Nejlíp fungují čtyři údaje: **co**, **styl**, **nálada** a **k čemu to bude**.

| Slabé zadání | Lepší zadání |
|---|---|
| Udělej hezkou scénu | Low-poly rybářská vesnice u moře, západ slunce, na web |
| Vymodeluj židli | Dřevěná jídelní židle, opěradlo z pěti příček, na stránku, kde s ní jde otáčet |
| Udělej hru | Hra v prohlížeči: loďka se vyhýbá skalám, šipky, skóre za čas |
| Oprav to | Loďka je moc malá a voda moc tmavá, zbytek nech |

Co neřekneš, to Golem zvolí a napíše ti, co zvolil.

## Co se dá chtít
| Chci | Příklad |
|---|---|
| scénu nebo krajinu | „Vytvoř 3D scénu: horské jezero za rozbřesku.“ |
| hru | „Udělej jednoduchou 3D hru, kde sbírám mince a skáču po střechách.“ |
| výrobek na web | „Ukaž tuhle lahev na stránce, ať jde měnit barva.“ |
| místnost | „Obývák 5 × 4 metry, velké okno vlevo, večerní světlo.“ |

## Jak práce probíhá
1. Golem založí projekt a ukáže hrubé rozmístění.
2. Přidává tvary, světlo, materiály a detaily. Po každém kroku scénu zkontroluje.
3. Můžeš ho kdykoli zastavit a říct, co změnit. Mluv o **jedné nebo dvou věcech naráz**.
4. „Vrať to, předtím to bylo lepší“ funguje. Každá kontrola uloží verzi.
5. Na konci dostaneš cestu k výsledku a seznam toho, co se nepovedlo nebo nejde ověřit.

## Kde je výsledek
Ve složce, se kterou agent pracuje, v podsložce se jménem projektu. Když je to složka samotného Golema nebo je modul nainstalovaný z obchodu, tak v `data/atelier3d/<jméno>`; odebrání modulu výsledky nesmaže. Chcete-li je jinde, řekněte agentovi kam.

**Hotový výsledek** je v podsložce `out` jako jeden HTML soubor. Otevřete ho dvojklikem, funguje bez internetu a můžete ho komukoli poslat. Když tam není, napište: „Vyvez to do jednoho souboru.“ Pro Blender řekněte: „Vyvez to jako GLB.“ Pro vlastní web nebo telefon: „Vyvez to jako aplikaci,“ složku pak nahrajte na web s adresou https.

**Rozpracovaný projekt:** přetáhněte jeho složku na `Otevrit.cmd` ve složce Atelieru, nebo napište:
```powershell
node src/open.ts "D:\Projekty\muj-projekt"
```
Dvojklik na `index.html` tady nestačí. Stránka se skládá z více souborů a prohlížeč je z disku nenačte. Na webový server ji nahrajte celou, kromě složky `.atelier`, ve které jsou starší verze a snímky z kontrol.

## Blender
Když máte Blender 4.2 nebo novější, agent v něm umí modelovat bez okna. Stačí říct třeba:

- „Vymodeluj v Blenderu petrolejovou lampu a ulož ji jako GLB.“
- „Udělej držák na sluchátka pro 3D tisk, šířka stolu je 25 mm.“
- „Tenhle model má moc trojúhelníků, zmenši ho pro hru.“ Soubor dejte do složky `assets` projektu.

Výsledek je ve složce `out` projektu, skript v `blender`. Dlouhou práci zrušíte větou „Zruš to“. Skript běží s vašimi právy. Modul mu nedovolí psát mimo projekt, na internet ani spouštět programy, je to ale zábrana proti omylům, ne úplná ochrana.

U věcí na tisk kontrola měří stěny, převisy a uzavřenost. Pevnost ani bezpečnost neposoudí.

### Společně v jednom okně
Řekněte: „Otevři to v Blenderu, budeme to dělat spolu.“ Agent dělá malé kroky a vy můžete mezi nimi cokoli upravit rukou, vaše změny pozná a nechá být.

- `Ctrl+Z` vrátí celý poslední krok agenta.
- Když něco zrovna přesouváte nebo máte otevřený dialog, agent počká.
- Okno zavíráte vy. Práci si uložte přes `Ctrl+S`; poslední stav je pro jistotu i v `.atelier/zive/posledni.blend`.

### První model vlastníma rukama: hrnek
Kurzor myši měj nad 3D oknem.

1. Smaž krychli: klikni na ni, `X`, potvrď.
2. `Shift+A` → Mesh → Cylinder. Vlevo dole rozbal panel a nastav Radius `0.04` a Depth `0.09`.
3. Klávesa `,` na číselné klávesnici přiblíží pohled na hrnek.
4. `Tab` zapne úpravy, `3` výběr ploch. Klikni na horní plochu.
5. `I`, posuň myší, klikni. Vznikl okraj hrnku.
6. `E`, napiš `-0.082`, `Enter`. Vznikl vnitřek.
7. `2` přepne na hrany. `Alt` a klik na horní okraj vybere celou obvodovou hranu, `Ctrl+B` a malý pohyb myší ji zaoblí.
8. `Tab` ukončí úpravy. Pravé tlačítko → Shade Auto Smooth.
9. Ucho: `Shift+A` → Mesh → Torus, Major Radius `0.025`, Minor Radius `0.005`. Otoč ho `R` `X` `90` a posuň `G` `X` tak, aby se zanořil do stěny.
10. Vpravo záložka Material → New. Base Color zvol barvu, Roughness `0.3`.
11. File → Export → glTF 2.0 uloží `.glb`.

Další klávesy jsou v kartě [blender](../enginy/blender.md), sochání v kartě [sculpting](../pravidla/sculpting.md).

## Volné modely a textury z internetu
„Najdi volný model dřevěné bedny.“ Agent hledá v Poly Haven a ambientCG, obojí je zdarma i pro prodej (CC0). Soubory uloží do projektu a zapíše do `LICENCE.md`. K hledání je potřeba internet, k hotové stránce už ne.

## Licence
- Co vznikne z dílů a povrchů Atelieru, je vaše.
- Vlastní soubory z internetu si ohlídejte. „Zdarma ke stažení“ neznamená „smím to použít“. Podrobnosti jsou v kartě [licence-a-zdroje](../pravidla/licence-a-zdroje.md).

## Co nečekat
- Realistickou lidskou postavu nebo tvář.
- Fotorealistickou scénu na první pokus. Malý model umí stylizované věci výrazně líp.
- Velkou hru. Zvládne malou ucelenou hru, větší jen po částech.
- Přesné strojírenské výkresy. Na ty jsou programy CAD.

## Časté otázky
**Potřebuju Blender?** Ne.

**Potřebuju internet?** Ne. Projekt má knihovnu u sebe ve složce `vendor`. Internet potřebují starší projekty, hledání volných modelů a Cesium vyvezené do jednoho souboru.

**Stránka je po otevření prázdná.** Nejspíš jste otevřeli `index.html` dvojklikem. Použijte `Otevrit.cmd`, nebo soubor ze složky `out`.

**Trvá to dlouho.** Nejdéle trvá samotné přemýšlení modelu, na notebooku s 8GB kartou od 3 do 35 minut na scénu. Řekněte „stačí hrubá verze“.
