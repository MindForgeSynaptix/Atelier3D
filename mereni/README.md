# Fáze 0 – pomůže nadstavba malému modelu?

Zapsáno 28. 12. 2026 **před prvním během**. Po prvním ostrém běhu se zadání ani pravidla nemění; případná oprava chyby v měření se připíše dolů s důvodem.

## Co se porovnává
| Strana | Co má Golem k dispozici |
|---|---|
| **bez** | všechno, co má dnes: soubory, příkazy, prohlížeč, Blender a dovednosti včetně `threejs-scene` a `blender-headless` |
| **s** | totéž a navíc dovednost `atelier-3d` a složku `atelier/` s kartami, stavebnicí a kontrolou scény přes příkaz |

Server MCP ještě není, nástroje proto zastupuje příkaz `node atelier/atelier.mjs …`. Text zadání je na obou stranách stejný a o pomoci nemluví: Golem si ji musí najít sám, jako by to bylo v ostrém provozu.

## Rozsah
- Model ISTA (nyní hlavní model), stejný server a stejné nastavení pro obě strany.
- Šest zadání ze složky `zadani/`, na každou stranu jeden pokus, strany se v pořadí střídají.
- Obě strany používají jednu společnou kopii `golem.exe`, sestavenou z commitu bd28199. Otisk sha256 `bdf7b0509181e02351fc874b15d39797a9ff73c38c5a0a02f4366b0c7b1276c9`, sestaveno 28. 12. 2026 ve 21:44, do konce měření se nemění.
- Limit 40 minut a 80 tahů na pokus. Oddělený `GOLEM_HOME`, bez paměti a bez učení.
- Běžný příkaz `golem -p` v režimu Automaticky, tedy stejně, jako Golem pracuje u uživatele. Model vidí obrázky.
- Tohle je **levná první zkouška**. Tři opakování a modely Q2 a Q4 patří až do fáze 1.
- Zkouška nanečisto používá vlastní zadání `0-zkouska`. Podle ní se smí opravit nástroje a dovednost, do výsledků se nepočítá a její časy neplatí.

## Co se zapisuje
1. Dokončil Golem práci v limitu? Vznikl požadovaný soubor?
2. Běží stránka bez chyb v konzoli, kolik má snímků za sekundu, je obraz neprázdný? Měří `nahled.mjs` stejně pro obě strany.
3. Splněné body zadání podle seznamu níže, ano/ne. Hodnotí se podle snímků a zkoušky ovládání po náhodném přejmenování.
4. Co je lepší: uživatel vybírá z dvojic naslepo.
5. Čas, počet tahů, tokeny a chybná volání nástrojů.
6. Jen u strany **s**: načetl dovednost? Použil stavebnici, karty, kontrolu? Kde se zasekl?

Audit stavby (`FLOATING` a podobně) se **neporovnává**. Potřebuje, aby se stránka ohlásila, a to dělá jen strana s pomocí.

## Body zadání
| Zadání | Body |
|---|---|
| 1 studna | kamenná studna; stříška na sloupcích; vědro na laně; aspoň 3 stromy s podzimním listím; listí na zemi; teplé nízké světlo a stíny; nic se nevznáší; otáčení myší |
| 2 vláček | lokomotiva poznatelná; tři vagonky; každý jiný náklad; kola na správném místě; stojí na stole; vypadá jako dřevěná hračka; nic se nevznáší; otáčení myší |
| 3 soustava | Slunce svítí; osm planet; obíhají; Saturn má prstenec; české popisky čitelné; klik přiblíží planetu; ukáže se informace; jde se vrátit na celek |
| 4 kuchyň | okno a sluneční světlo dovnitř; linka; dřez; sporák; stůl; dvě židle; hrnek, talíř a chléb; nic se nevznáší ani neproniká |
| 5 kuželky | dráha; devět kuželek; míření myší; klik hodí kouli; kuželky padají po nárazu; skóre sedí; počet hodů; R začne nové kolo |
| 6 truhla | GLB jde načíst; poznatelná truhla; vypouklé víko; kovové kování; zámek; rozměry ±20 %; do 10 000 trojúhelníků; díly drží pohromadě |

## Jak se rozhodne
| Výsledek | Co dál |
|---|---|
| **s** je v bodech i ve výběru uživatele lepší aspoň ve 4 zadáních ze 6 a nikde nedopadlo tak, že **bez** funguje a **s** ne | začít fázi 1 |
| Golem pomoc nenašel nebo nepoužil | upravit dovednost, zkusit znovu na **jiných** zadáních |
| pomoc použil a výsledek není lepší | zjistit příčinu ze záznamu, upravit karty a stavebnici, fázi 1 zatím nezačínat |

Šest dvojic je málo na důkaz: i náhodou by 4 a víc ze 6 vyšly asi ve 34 % případů. Rozhoduje se hlavně podle toho, **proč** to dopadlo, důkaz přinese až fáze 1.

## Zkouška nanečisto 28. 12. 2026
První kolo přes `golem eval` ukázalo dvě vady, obě opravené před ostrým měřením:

| Vada | Oprava |
|---|---|
| Golem hlásil „model neumí obrázky“ | `golem eval` obrázky modelu nepředává. Měří se proto přes `golem -p`. |
| Strana **s** pomoc nepoužila, načetla starší `threejs-scene` | Popis dovednosti začíná „Use FIRST for any 3D work“. Výběr ověřuje `vyber.mjs` na sedmi větách, které nejsou v ostrých zadáních. |
| Kontrola scény nespustila Chrome (druhé kolo) | Ochrana nástroje shell Chrome nepustí a zůstává beze změny. Stránku teď pouští `atelier.mjs server`, měří se sama a nález Golem dostane přes svůj `browser_open`. |

**Zmrazeno 28. 12. 2026 před prvním ostrým pokusem:** složka `atelier` 63fa2c8b65105ba8, dovednost 3569469f12e2857d (začátky otisků sha256). Do konce měření se nemění.

Třetí kolo prošlo: strana **s** použila pomoc od začátku do konce, 976 s proti 302 s bez pomoci. Potom se ještě opravila poloha se třemi čísly a přednost kamery zadané ve `scene.json`.

Opravila se i stavebnice: krajina sahá až k obzoru, kamera míří na hlavní věc, chyba z Blenderu ukáže příčinu. Text ostrých zadání ani pravidla hodnocení se nezměnily.

## Ostré měření 28.–29. 12. 2026
Všech 12 pokusů doběhlo samo a v limitu (23:48–1:10), každý vytvořil požadovaný soubor. V žádném z nich Golem neukončil cizí program (hledáno v `udalosti.json`: Stop-Process, taskkill, kill).

Odchylka od pravidel: snímky, plynulost a chyby konzole neměřil `nahled.mjs`, ale `slepe.mjs snimky`. `nahled.mjs` totiž u strany **s** dělá víc pohledů a prozradil by, která to je. Body se zapsaly před otevřením klíče. Úplně naslepo to přesto nebylo: u studny, kuchyně a kuželek stranu prozradil název stránky nebo kód.

## Výsledek (uživatel vybral 29. 12. 2026)
| Zadání | Uživatel vybral | Body s : bez | Vlastní kód s : bez (tisíce znaků) |
|---|---|---|---|
| 1 studna | bez | 7 : 6 | 6,9 : 15,4 |
| 2 vláček | bez | 8 : 8 | 6,4 : 14,9 |
| 3 soustava (pomoc nepoužita) | bez | 7 : 8 | 13,5 : 12,5 |
| 4 kuchyň | **s** | 8 : 7 | 9,3 : 15,7 |
| 5 kuželky | bez | 7 : 7 | 9,6 : 11,5 |
| 6 truhla | **s** | 8 : 7 | 5,9 : 6,7 |

**Výběr uživatele: s 2, bez 4.** Body: s lepší ve třech, dvakrát stejně, jednou horší. Podmínka pro fázi 1 (aspoň 4 ze 6 v obojím) splněná není. Platí třetí řádek tabulky: **fázi 1 zatím nezačínat, upravit karty a stavebnici.** U soustavy platí druhý řádek: Golem pomoc načetl, ale nepoužil, takže ta dvojice o pomoci nic neříká. Šest dvojic také nedokazuje, že pomoc škodí.

Čas celkem s 2542 s, bez 2364 s. Tokeny na vstupu s 3,42 milionu, bez 2,25 milionu. Chybná volání nástrojů s 2, bez 5.

### Proč to tak dopadlo
Důvody výběru uživatel nepsal, první dva řádky jsou proto odhad ze snímků a záznamů. Ostatní jsou přímo v záznamech.

| Příčina | Doklad | Co s tím |
|---|---|---|
| Pomoc vede ke stručnosti, a tím k chudšímu výsledku | U studny a vláčku ani ne polovina vlastního kódu. Dovednost říká „skládej, než začneš psát“, u studny navíc karta „do 80 řádků“. O drobnostech a okolí nemluví skoro nic. | Po `OK` přidat povinné kolo detailů: povrch, drobnosti, okolí. Limit 80 řádků zrušit. |
| Nálada světla je slabá | Studna má „pozdní odpoledne“ s modrou oblohou a sytě zelenou trávou; bez pomoci je obloha teplá, země podzimní a vede tam cesta. | Přepracovat světlo `golden` a barvy podkladu, přidat roční období. |
| Dovednost se načte spolu s `threejs-scene` | U soustavy, kuchyně a kuželek obě naráz. U soustavy pak vyhrál starší návod a z pomoci se nepoužilo nic. | Zákaz uvnitř dovednosti přichází pozdě. Musí být v popisu obou dovedností, nebo má starší dovednost odkazovat na novou. |
| Karta se nenašla kvůli překlepu | U kuželek třikrát `hazici-hra` místo `hazeci-hra`, vždy „Nic nesedí“. | Hledání odolné proti překlepu a srozumitelnější jméno karty. |
| Šablona `kod` přetáčí kameru | `OrbitControls` každý snímek přepsal `lookAt`; u kuželek na tom padla tři kola marných úprav kamery. | Šablona pro hru bez `OrbitControls`. |
| Přesvětlený povrch kontrola nehlásí | Dráha kuželek je skoro bílá. | Přidat do kontroly podíl přepálených bodů. |
| Zrcadlové míření | Kamera u kuželek kouká podél +z, vpravo a vlevo je prohozené (na obou stranách). | Do karty: hraj směrem k −z. |

**Kde pomoc zabrala:** kuchyň a truhla, tedy věci, kde rozhoduje, jestli díly drží pohromadě. Bez pomoci se v kuchyni vznášela deska, hrnek a lžička a víko truhly bylo užší než truhla. Tuhle část zachovat.

Oprava v měření: k soustavě bez pomoci se připletl poslední tah vláčku a uložil se jeho rozhovor. Záznam i součty jsou opravené, `spust.mjs` teď bere jen relaci ze složky daného pokusu. Na výsledky ani na výběr to vliv nemělo.

Další měření po opravách musí být na **jiných** zadáních, tahle už jsou prozrazená.

## Opravy po měření (29. 12. 2026)
| Příčina | Co se změnilo |
|---|---|
| stručnost | pravidlo „skládej, než začneš psát“ nahradilo „okolí skládej, hlavní věc vymodeluj“; limit 80 řádků zrušený; po první čisté kontrole se **jednou** připomene kolo detailů (karta `kolo-detailu`) |
| holé plochy | `src/surfaces.js`: devět povrchů kreslených kódem; nové díly `tree`, `grass`, `path` |
| nálada | `golden` má broskvový obzor, pozadí je obal scény místo tapety, `season` přebarví krajinu |
| zakrytá zem | rovina k obzoru přikrývala prohlubně terénu, teď má uprostřed díru |
| dva návody naráz | dovednosti `threejs-scene` a `blender-headless` v modulu jen odkazují na `atelier-3d` a překryjí ty starší |
| překlep v kartě | hledání snese dva překlepy a jasnou shodu ukáže rovnou |
| kamera a míření | `start hra`: pevná kamera, míření paprskem, hra směrem k −z |
| slepá místa kontroly | nové kódy `WASHED_OUT`, `ROOM_ESCAPE`, `SMALL_LABEL`, `LOOKAT_LOST`, `DEFAULT_TITLE` |

`WASHED_OUT`, `ROOM_ESCAPE` a `LOOKAT_LOST` jsou ověřené na výsledcích z měření, kde ty vady byly, `SMALL_LABEL` na vlastním příkladu. Čtrnáct receptů proběhlo bez chyby, `react-konfigurator` se přeskočil, protože chybí překladač.

### Zkušební běh po opravách (mimo výsledky)
Jeden pokus ISTA na cvičném zadání `0-zkouska`, 29. 12. 2026 v 8:52. Měl ukázat jen to, jestli model opravy použije. Použil: načetl jen `atelier-3d`, vzal díly `path`, `grass` a `tree`, schránku napsal na 7,5 tisíce znaků a udělal kolo detailů. **Do 20 minut ale neskončil**, limit ho uťal po 58 tazích. [Snímek](../docs/obrazky/zkouska-schranka.jpg).

| Kde ztratil čas | Oprava |
|---|---|
| tři kola kvůli planému `DETACHED_PART`: plaňky plotu byly instance a kontrola je neviděla | kusy instancí se počítají jako díly |
| asi 25 tahů pátral, co je tmavý pruh u víka | `?co=<x>,<y>` vypíše díl v daném místě snímku; pravidlo „po dvou pokusech to nech a napiš“ |
| šířku stromu zadal v metrech a o oříznutí čísla se nedozvěděl | `PARAM_CLAMPED` se teď ukáže jako poznámka |

Po těchto třech opravách už model znovu neběžel.

**Jestli opravy pomáhají modelu k hezčímu výsledku, rozhodlo druhé kolo.** Uživatel naslepo vybral pomoc v 8 z 10 úloh (v prvním kole 2 ze 6), podmínka pro fázi 1 je splněná: [výsledky a slabiny](kolo2.md).

## Jak měření spustit
```powershell
node mereni/priprav.mjs <složka měření> <složka měření>/zdroj <sdílené dovednosti> <složka modelů>
```
```powershell
python -X utf8 mereni/server.py <kořen Golema> <složka měření> 7795
```
```powershell
node mereni/spust.mjs <složka měření> http://127.0.0.1:7795
```
Složka `zdroj` je zmrazená kopie nastavení z commitu bd28199. Záznam jednoho pokusu ukáže `node mereni/prepis.mjs <zpravy.json>`.
