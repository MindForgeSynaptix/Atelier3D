# Čtvrté kolo – zabraly opravy a pomáhá modul i většímu modelu?

Zapsáno 30. 12. 2026 **před prvním během**. Pravidla se potom nemění.

## Otázky
1. Zmizely po opravách příčiny z třetího kola (hra bez výhry, nesedící ovládání, hledání chyby naslepo)?
2. Pomáhá modul i modelu Qwen4 Q4, který je přesnější a pomalejší?

## Co je jinak než ve třetím kole
| | Třetí kolo | Čtvrté kolo |
|---|---|---|
| Modul | před opravami | po opravách z 30. 12. |
| Modely | ISTA | ISTA a Qwen4 Q4; Q2 uživatel vynechal |
| Zadání | 6 | 4 záložní ze třetího kola, každé pro oba modely |
| Limit | 40 minut | ISTA 40 minut, Q4 80 minut: s 32 GB RAM píše asi dvakrát pomaleji |
| Složka | `Golem-Mereni3D-kolo3` | `Golem-Mereni3D-kolo4` |

Stejné zůstává: kopie Golema 1.5.1, jeho nastavení a sdílené dovednosti, 120 tahů, oddělený `GOLEM_HOME`, bez paměti a učení, strany se střídají, uživatel vybírá naslepo. Obě strany téhož modelu běží na jednom spuštění serveru, takže mají stejnou rychlost. Zadání jsou z doby před opravami, nikdo je zatím nespustil.

## Zadání
| # ISTA | # Q4 | Zadání | Zkouší |
|---|---|---|---|
| 1 | 5 | zastávka v dešti | noc, odlesky, déšť; knihovna skoro nepomůže |
| 2 | 6 | stánek se zmrzlinou | detail a nápis |
| 3 | 7 | řetízkový kolotoč | plynulý pohyb a ovládání |
| 4 | 8 | ponorka | celá hra s výhrou a prohrou, bez chodící postavy |

## Body zadání
| Zadání | Body |
|---|---|
| zastávka | prosklený přístřešek; lavička; svítící jízdní řád; označník; lampa svítí; mokrá silnice s odlesky; kaluže; déšť; noc; nic se nevznáší; otáčení |
| stánek | pruhovaná markýza; velká kola; pult; čtyři druhy zmrzliny; kornouty; čitelná cedule ZMRZLINA; stolek se slunečníkem; promenáda; nic se nevznáší; otáčení |
| kolotoč | točí se; sedačky na řetízcích; odklon roste s rychlostí; žárovky svítí; plynulý rozjezd; plynulé zastavení; **po zastavení jde znovu rozjet**; večer; otáčení |
| ponorka | šipky; mezerník vynoří; vzduch ubývá a na hladině se doplní; mince; miny berou životy; ukazatele sedí; **dvacet mincí jde posbírat hraním**; prohra; R vrátí vše |

Body ověřuje prohlížeč a zkušební hráč klávesami, stejně pro obě strany. Přemístění postavy do cíle se nepočítá.

## Průběh
| Krok | Co | Odhad |
|---|---|---|
| nanečisto | hra v muzeu, Q4, jen strana s modulem, nepočítá se | 20–60 min |
| etapa 1 | úlohy 1 až 4, ISTA, obě strany | 60–110 min |
| etapa 2 | úlohy 5 až 8, Q4, obě strany | 120–240 min |

Zkouška nanečisto prověří hlavně mříž, která se otevře po splnění úkolu, a skutečnou rychlost Q4. Po ní se smí modul opravit; pak se složka připraví znovu a otisky se přepíšou. Od etapy 1 se nemění nic, `celek.mjs` to hlídá. Do otisku nepatří jen jméno modelu, protože ho mezi etapami mění sám.

**Zastavení po etapě 1:** pokus s modulem nedoběhne v limitu, nevytvoří soubor, nebo Golem ani jednou nezavolá `check_scene`.

**Q4 a limit:** když pokus na limitu skončí, platí to, co do té doby vzniklo. Když limit potká obě strany téže úlohy, dvojice se nepočítá.

## Jak se rozhodne
Rozhoduje výběr uživatele naslepo, každý model zvlášť. „Stejně dobré“ není výhra modulu.

| Výsledek | Co dál |
|---|---|
| u obou modelů aspoň 3 ze 4 a nikde neplatí, že bez modulu věc funguje a s ním ne | další vlna knihovny |
| výběr vyjde, ale něco s modulem nefunguje | nejdřív oprava a zopakování té úlohy |
| u některého modelu 2 a méně | nové vlny nestavět, najít příčiny v záznamech |

Aspoň 3 ze 4 vyjde náhodou asi ve 31 % případů, 8 z 8 v 0,4 %. Čtyři dvojice na model jsou málo na jistotu, jde o směr. Poslední slovo má uživatel.

## Co se navíc zapíše
- Kolikrát kontrola hlásila `PART_ERROR` a kolik kroků oprava trvala.
- Jestli model použil `world.collide` a jestli hru prošel klávesami.
- Co hledal v knihovně a systémech a nenašel.
- Rychlost obou modelů a pokusy, které narazily na limit.

## Známé slabiny
- Zadání psal tentýž, kdo stavěl modul.
- Body kolotoče a ponorky vznikly až po opravách, takže míří na to, co se opravovalo. Platí ale pro obě strany stejně.
- V galerii jdou nejdřív čtyři dvojice jednoho modelu a pak čtyři druhého; která jsou která, uživatel při výběru neví.
- Jeden pokus na stranu.

## Spuštění
```powershell
node mereni/nastroje-zkouska.mjs <složka měření>
node mereni/celek.mjs <kořen Golema> <složka měření> zkouska 7795
```
Potom `etapa1` a `etapa2`. Server modulu musí předtím jednou potvrdit uživatel.

## Deník

**30. 12. 2026, příprava.** Kopie modulu bez modelu prošla (`over-modul.mjs`). Všechny kroky používají stejnou kopii Golema jako třetí kolo: verze 1.5.1 z commitu 17a2dfe, sha256 začíná `bfae4bbbc74b61e1`. Novější démon ani pravidlo `shell-destructive` z commitu d11252f v ní nejsou. Před Q4 musí být zavřený prohlížeč i Golem, volná RAM se zapíše. Model zatím neběžel.

Nástroje `preview_part` a `export_project` vznikly až po přípravě a ve zmrazené kopii nejsou, dovednost v ní je verze 7. Kdyby po zkoušce nanečisto bylo potřeba něco opravit, oprava se udělá i v kopii ve složce měření a otisky se přepíšou; celý novější modul se do ní nekopíruje.

**30. 12. 2026, zkouška nanečisto (muzeum, Q4, jen s modulem).** Server uživatel potvrdil. Před startem byl zavřený prohlížeč i Golem, volné RAM 22,2 GB, po načtení modelu 16,9 GB. Trvala 2 274 s, 64 tahů, 75 volání, 1 chyba, model psal 22 tok/s. Hra je hotová: model ji sám dohrál klávesami přes mříž, která se otevřela po čtyřech obrazech, a vyzkoušel i prohru a `R`. Nic z toho nebrání první etapě, zmrazená kopie se nemění.

Drobnosti k opravě po měření: obrazy na zdi hlásí kontrola jako `FLOATING`, model to správně obešel; `Cannot read properties of undefined (reading 'torch')` neříká, který systém chybí; zkušební hráč nepozná věci, které hra sbírá vlastním kódem podle vzdálenosti.

**30. 12. 2026, etapa 1 (ISTA, 11:05–12:35).** Všech osm pokusů doběhlo v limitu a vytvořilo soubor, s modulem pokaždé zavolal Golem `check_scene`. Čas s modulem / bez: zastávka 648 / 356 s, stánek 801 / 426 s, kolotoč 1 815 / 284 s, ponorka 821 / 229 s.

Zastávka s modulem skončila stavem `Stuck`: model poslal pětkrát po sobě stejné `update_scene`, i když odpověď hlásila „beze změny“, a Golem ho zastavil. Závěrečné shrnutí napsal, ale úlohu sám neukončil. Pravidlo pro zastavení mluví o limitu, souboru a `check_scene`, takže nenastalo. Tenhle výklad vznikl až po výsledku, proto je tu zapsaný. Pokus se neopakuje a počítá se tak, jak skončil.

K opravě po měření: opakované `update_scene` beze změny má místo „Uloženo“ jasně říct, že se nic nestalo a co dělat dál.

Před etapou 2: Golem i prohlížeč zavřené, volné RAM 24,0 GB, grafická karta prázdná.

**Etapa 2, 12:36:** po prvních odpovědích zbývá 1,2 GB volné RAM. Není to únik: `llama-server` má soubor modelu namapovaný (pracovní sada 23 GB, vlastní paměť 9 GB) a údaj 16,9 GB ze zkoušky byl změřený hned po startu. Druhá odpověď běžela 19,7 tok/s, zkouška měla průměr 22.

**30. 12. 2026, etapa 2 (Q4, 12:36–15:48).** Všech osm pokusů je platných a vytvořilo soubor. Čas s modulem / bez: zastávka 4 800 (limit) / 738 s, stánek 1 906 / 735 s, kolotoč 1 365 / 533 s, ponorka 878 / 596 s. Zastávka s modulem narazila na limit 80 minut, platí to, co do té doby vzniklo.

Snímky obou stran bez chyb v konzoli. Galerie je připravená, strany zamíchané, klíč nevypsaný. Odchylka: uživatel z průběžných zpráv ví, že první čtyři dvojice jsou ISTA a další Q4. Strany uvnitř dvojic nezná.

**30. 12. 2026, výběr uživatele naslepo.** ISTA: zastávka bez modulu, stánek, kolotoč a ponorka s modulem (3 : 1). Q4: zastávka, stánek a ponorka s modulem, kolotoč bez modulu (3 : 1). Funkční ověření přišlo až po výběru.

## Výsledek (30. 12. 2026)
| Úloha | Model | Výběr | S modulem | Bez modulu |
|---|---|---|---|---|
| zastávka | ISTA | bez | kamera začíná uvnitř domu: poslední úprava změnila `city` ze 4 na 3 bloky, takže doprostřed místo ulice přišel dům; pak `Stuck` | v pořádku, ale skoro černá |
| stánek | ISTA | s modulem | body splněné na snímcích | body splněné na snímcích |
| kolotoč | ISTA | s modulem | rozjezd, odklon, zastavení i nový rozjezd fungují | totéž, ale skoro černý |
| ponorka | ISTA | s modulem | jde vyhrát (3 semínka ze 3, asi 16 až 45 s) | **nejde vyhrát**: mince leží i mimo dosah do hloubky, dosažitelných vyšlo 16 a 15 z 26; šance na 20 je asi 0,5 % |
| zastávka | Q4 | s modulem | v pořádku, narazila na limit 80 minut | skoro černá |
| stánek | Q4 | s modulem | body splněné na snímcích | body splněné na snímcích |
| kolotoč | Q4 | bez | pohyb i ovládání fungují, ale **sedačky jsou nahoře u ramen a řetízky visí prázdné** | funguje, ale skoro černý |
| ponorka | Q4 | s modulem | jde vyhrát jen při opatrném vynoření; po vynoření až nahoru **se už nepotopí**. Věž, periskop a ploutve zůstaly stát na začátku | **nejde vyhrát**: po vynoření se nedá potopit a pod šest metrů nikdy |

Ponorky hrál stejný zkušební hráč jen klávesami, čas běžel zrychleně. Prohra a `R` fungují u všech čtyř.

**Rozhodnutí podle předem daných pravidel:** výběr vyšel 3 : 1 u obou modelů, ale u zastávky (ISTA) a kolotoče (Q4) bez modulu věc funguje a s ním ne. Platí tedy „nejdřív oprava a zopakování té úlohy“, další vlna knihovny zatím ne. Odpověď na otázku 1: hra bez výhry se vrátila v jiné podobě (nejde se potopit), zmizela jen z části.

## Postřeh uživatele a co říkají záznamy
„S modulem lepší grafika, ale technika pokulhává; bez modulu méně detailů, ale propracovanější. Jako by měl na každé kolo rozpočet tokenů.“ „Jeden dělá tmavé scény a druhý osvětlené.“

- **Pevný rozpočet na celou úlohu není:** s modulem model napsal 266 tisíc tokenů, bez něj 86 tisíc. Rozpočet na jedno přemýšlení ale je (`reasoning_budget = 2048`) a platí pro obě strany stejně.
- **Rozdíl je v tom, jak se práce dělí.** Bez modulu vznikne skoro celá věc jedním zápisem (největší zápis 9 až 18 tisíc znaků). S modulem jde o desítky malých úprav (největší 6 až 11 tisíc) a model čte dvakrát až devětkrát víc textu. Kontrola přitom mluví hlavně o vzhledu a jednou vyzve ke „kolu detailů“; k funkci nevyzývá nic. Že je tohle příčina, je úsudek, ne změřený důkaz.
- **Tma sedí:** čtyři večerní a noční scény bez modulu mají průměrný jas 5 až 10 z 255 a 89 až 97 % plochy skoro černé. S modulem 39 až 74, zastávka ISTA se nepočítá.

## Co opravit
1. Kontrola hlásila věž ponorky jako `FLOATING`, ale mezi 26 podobnými hlášeními o mincích a minách. Model je odbyl všechna. Ve vodě, ve vzduchu a na zdi se to nesmí hlásit po kusech; díl, který zůstal stát, když se zbytek pohnul, má mít vlastní chybu.
2. Před kolem detailů přidat kolo funkce: dohrát hru, zkusit každé ovládání tam i zpátky, zkontrolovat, že díly drží pohromadě.
3. Zkouška hraním tyhle hry pustí dál (ověřeno na obou ponorkách). Má poznat, že se ukazatel postupu za celou dobu nepohnul, a zkusit po každé klávese návrat.
4. `update_scene` beze změny nesmí začínat slovem „Uloženo“.
5. Pohled zakrytý domem ohlásit jako chybu; `city` s lichým počtem bloků má uprostřed dům, napsat to do popisu.
6. Věc, která má viset na konci řetězu, zkontrolovat: prázdné konce řetízků.

## Opravy a zopakování (zapsáno 30. 12. 2026 před během)
**Opraveno:** slučování `FLOATING`, nové kódy `LOOSE_END`, `VIEW_BLOCKED`, `ONE_WAY` a `LEFT_BEHIND`, odpověď „NIC SE NEZMĚNILO“, popis `city`, kolo funkce s kartou `kolo-funkce` a pokyn psát pravidla hry vcelku.

**Co na nevydařených pokusech hlásí teď:** zastávka ISTA `VIEW_BLOCKED`, kolotoč Q4 `LOOSE_END`, ponorka Q4 `ONE_WAY` a věž samostatně jako `FLOATING`. Na 24 starších výsledcích žádný nový kód nehlásí nic navíc.

| Etapa | Model | Úlohy | Limit |
|---|---|---|---|
| `oprava1` | ISTA | zastávka | 40 minut |
| `oprava2` | Q4 | kolotoč, ponorka | 80 minut |

- Běží znovu obě strany, aby výběr zůstal naslepo. Zastávku a kolotoč vyžaduje pravidlo, ponorka je navíc: s modulem se zasekávala, bez něj ale nefungovala také.
- Zadání jsou stejná, kopie Golema i nastavení také. Modul je celá dnešní verze, tedy i se zkouškou hraním, `preview_part`, vývozem a nástroji pro Blender, které kopie ze čtvrtého kola neměla. Rozdíl proto nepůjde připsat jen opravám.
- Opravy vznikly nad těmito úlohami. Úspěch ukáže, že se chyby nevracejí, ne že modul pomáhá jinde.
- **Splněno, když** jde s modulem všechno, co fungovalo bez něj, a u ponorky jde vyhrát i po vynoření až nahoru. Výběr uživatele se zapíše, ale o další vlně rozhoduje funkčnost: přednost ve výběru už čtvrté kolo dalo.

**30. 12. 2026, příprava opakování.** Složka `oprava` je uvnitř složky měření. Golem i jeho nastavení jsou stejné jako ve čtvrtém kole (sha256 začíná `bfae4bbbc74b61e1`); novější `golem.toml` a `default.toml` se nahradily tehdejšími a otisky se přepsaly. Prošly všechny testy a recepty. S modelem zatím neběželo nic, server musí nejdřív potvrdit uživatel.

**30. 12. 2026, opakování proběhlo (19:03–22:03).** Server potvrdil uživatel, před oběma etapami čistý stav, volné RAM 21,6 a 22,9 GB. Všech šest pokusů je platných.

## Výsledek opakování
| Úloha | Model | Výběr naslepo | S modulem | Bez modulu | Čas s / bez |
|---|---|---|---|---|---|
| zastávka | ISTA | stejně dobré | kamera v pořádku, déšť i lampa; limit 40 minut, vitrína přesvícená; mlhu a stromy model smazal | v pořádku, zrcadlová silnice, déšť jen jako tečky | 2 400 (limit) / 1 423 s |
| kolotoč | Q4 | stejně dobré | sedačky visí na koncích řetízků, rozjezd, odklon, zastavení i nový rozjezd fungují | totéž funguje, tmavší | 3 664 / 571 s |
| ponorka | Q4 | s modulem | **rozbitá:** doprava nejde (v kódu chybí šipka) a jedna mince přidá všech dvacet bodů, protože se sebraná neodečte ze seznamu | **prakticky nejde vyhrát:** 45 % mincí je mimo dosah do hloubky, postupně jich tak zůstane všech osm; spočtená šance asi 4 %, zkušební hráč skončil na 19, 12 a 3 | 2 177 / 529 s |

**Podmínka splněná není.** Zastávka a kolotoč už fungují, ponorku nejde poctivě dohrát. Další vlna knihovny zatím ne.

**Co opravy udělaly:** stejné `update_scene` přišlo zase dvakrát, model po odpovědi „NIC SE NEZMĚNILO“ pokračoval a nezasekl se. Kamera v domě ani prázdné řetízky se nevrátily. U ponorky kontrola `ONE_WAY` chybějící pohyb doprava **našla** („po podržení doleva ho nevrátí žádná klávesa“), model to ale dvakrát odbyl jako záměr, protože rada končila „Je-li to záměr, nech to“. Dvacet bodů za minci nenašlo nic a model v závěru tvrdil, že hru poctivě dohrál.

**Co zdržuje:** `DRAW_CALLS` byla první chyba v 10 ze 13 kontrol zastávky a ve čtyřech z devíti kontrol kolotoče, přitom scény běžely na 52 až 81 snímků za vteřinu. Při jejím odstraňování model smazal mlhu a stromy.

## Opravit před dalším kolem
1. `DRAW_CALLS` u plynulé scény jen jako poznámka na konci, ne jako chyba k opravě.
2. Když klávesa posune hráče a opačná nic nedělá, říct přesně to („šipka doprava nic nedělá“) a bez možnosti odbýt to jako záměr.
3. Nová kontrola: jeden sebraný předmět zvedne počítadlo vícekrát.
4. Zkrátit cestu k hotovému dílu: s modulem trvala úloha 1,7 až 6,4krát déle.

## ISTA proti Q4 (stejné čtyři úlohy čtvrtého kola)
| | ISTA | Q4 |
|---|---|---|
| s modulem funguje vše podstatné | 3 ze 4 | 2 ze 4 |
| bez modulu funguje vše podstatné | 3 ze 4 | 3 ze 4 |
| čas s modulem / bez | 68 / 22 minut | 149 / 43 minut |
| zaseknutí / limit | 1 / 0 | 0 / 1 (měl dvojnásobný limit) |
| výběr uživatele pro modul | 3 : 1 | 3 : 1 |

ISTA je na tomhle počítači asi dvakrát rychlejší a chyb udělala nejvýš stejně. Rozdíl jedné úlohy při jednom pokusu na stranu je v mezích náhody, takže doložená je rychlost, ne vyšší kvalita. Výběr naslepo modely proti sobě nestavěl. Opakování se do srovnání nepočítá, každý model v něm měl jiné úlohy.

## Příští kolo (pokyn uživatele z 30. 12. 2026)
Jen ISTA. Nejdřív srovnání bez učení, potom druhé kolo se zapnutým učením v oddělené testovací kopii.

**30. 12. 2026, opravy po opakování.** Hotové jsou všechny čtyři body:
- `DRAW_CALLS` a `NOT_INSTANCED` jsou při 45 a víc snímcích a nejvýš 1 200 vykresleních jen poznámka s větou, ať kvůli tomu model nic nepřepisuje ani nemaže.
- `KEY_DEAD` pozná, že doleva hráč jede a doprava ne; `ONE_WAY` už nenabízí výmluvu na záměr.
- `SCORE_JUMP` je nový: zkušební hráč si ve hře bez postavy dojede pro sebratelnou věc a hlídá počítadlo.
- Drobnosti se mají psát jedním zápisem a od osmé kontroly v pořádku zpráva pošle rovnou na vývoz.

Na rozbité ponorce z opakování hlásí `KEY_DEAD` i `SCORE_JUMP`. Na 10 starších hrách a 13 scénách žádný falešný poplach nových kódů. S modelem opravy neběžely, zkusí je páté kolo (`kolo5.md`).
