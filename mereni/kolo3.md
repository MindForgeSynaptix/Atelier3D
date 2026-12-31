# Třetí kolo – pomáhá modul se serverem, systémy a knihovnou?

Zapsáno 30. 12. 2026 **před prvním během**. Pravidla se potom nemění.

## Co je jinak než ve druhém kole
| | Druhé kolo | Třetí kolo |
|---|---|---|
| Pomoc | příkaz `atelier.mjs`, 42 karet | skutečný server MCP, 65 karet, 19 herních systémů, knihovna 251 druhů a 27 krajin |
| Zadání | 10, už prozrazených | 6 nových a 4 záložní (`zadani-3/`) |
| Golem | bd28199 | 1.5.1 z commitu 17a2dfe, stejná kopie pro obě strany |
| Složka | `Golem-Mereni3D-kolo2` | `Golem-Mereni3D-kolo3` |

Stejné zůstává: model ISTA a příkaz pro jeho spuštění, limit 40 minut a 120 tahů, oddělený `GOLEM_HOME`, bez paměti a učení, strany se střídají, uživatel vybírá naslepo. Modely Q2 a Q4 přijdou na řadu, až když tohle kolo projde.

## Zadání
| # | Zadání | Zkouší |
|---|---|---|
| 1 | tábořiště na kraji lesa | hlavní věc vlastní, okolí z knihovny |
| 2 | starý psací stroj | detail zblízka, knihovna nepomůže |
| 3 | hodinový strojek | přesný pohyb a ovládání |
| 4 | skleník zevnitř | stavba a poznatelné rostliny |
| 5 | vzdušný hokej proti počítači | hra bez postavy, systémy nepomůžou |
| 6 | lampiony v nočním parku | hra s postavou, systémy i krajina |
| 7–a | zastávka, stánek, kolotoč, ponorka | záloha pro nerozhodný výsledek |

Zadání záměrně míchají věci, na které modul něco hotového má (1, 4, 6), s těmi, na které nemá (2, 3, 5). Model jako GLB chybí, server zatím Blender neumí.

## Body zadání
| Zadání | Body |
|---|---|
| 1 | stan s otevřeným vchodem; ohniště s kameny; oheň hoří; dvě klády; batoh; les a tráva; světlo západu; nic se nevznáší; otáčení |
| 2 | čtyři řady kláves; válec; papír; páka; kovové tělo; papíry a tužka; stůl; nic se nevznáší; otáčení |
| 3 | čtyři různá kola; zuby zapadají; sousedi proti sobě; rychlost podle zubů; kyvadlo; tři tlačítka; klik ukáže správný počet zubů a rychlost |
| 4 | konstrukce; skla; cestička; čtyři poznatelné druhy; konev; květináče; slunce; nic se nevznáší; otáčení |
| 5 | kotouč sleduje myš; odrazy; soupeř se brání i útočí; góly se počítají; konec při pěti; R |
| 6 | pohyb postavy; pět lampionů; duch honí; park se projasňuje; brána; výhra i prohra; R |

## Průběh
| Krok | Co | Odhad |
|---|---|---|
| nanečisto | altán a hra s ovcemi, jen strana s pomocí, nepočítá se | 20–50 min |
| etapa 1 | úlohy 1 a 2, obě strany | 30–60 min |
| etapa 2 | úlohy 3 až 6, obě strany | 70–130 min |
| etapa 3, jen při 4 ze 6 | úlohy 7 až a | 70–130 min |

Odhad vychází ze druhého kola: šest dvojic trvalo dohromady 135 minut. Nejhorší možný případ je 40 minut na pokus.

**Po zkoušce nanečisto se smí modul opravit.** Kopie se pak připraví znovu a nové otisky se zapíšou dolů. Od etapy 1 se nemění nic; `celek.mjs` porovná otisky a při změně nezačne.

**Zastavení po etapě 1:** pokus s pomocí nedoběhne v limitu, nevytvoří soubor, nebo Golem ani jednou nezavolá `check_scene`.

## Jak se rozhodne
Rozhoduje výběr uživatele naslepo, „stejně dobré“ není výhra pomoci.

| Pomoc vyhraje | Co dál |
|---|---|
| **5 nebo 6 ze 6** a nikde neplatí, že bez ní věc funguje a s ní ne | zkouška s Q2 a Q4, potom další vlna knihovny |
| **4 ze 6** | etapa 3, pokračovat při 7 a víc z 10 |
| **3 a méně** | nové vlny nestavět, najít příčiny v záznamech |

Kdyby pomoc nic neměnila, prošla by náhodou asi v 18 % případů, stejně jako ve druhém kole. Je to doporučení, poslední slovo má uživatel.

## Co se navíc zapíše
U každého pokusu s pomocí: jestli model použil `biome` nebo `thing`, které herní systémy zapnul a co hledal, ale nenašel. Podle toho se seřadí další vlny knihovny.

## Známé slabiny
- Zadání psal tentýž, kdo stavěl modul. Uživatel je může před začátkem vyměnit.
- Karta `animace-a-pohyb` má jednu obecnou větu o poměru otáček ozubených kol. Byla tam dřív než zadání 3 a zůstává.
- Uživatel viděl snímky knihovny, takže může stranu poznat podle stylu stromů.
- Jeden model a jeden pokus na stranu.

## Spuštění
```powershell
node mereni/nastroje-zkouska.mjs <složka měření>
node mereni/celek.mjs <kořen Golema> <složka měření> zkouska-s 7795
```
Potom `etapa1` a `etapa2`. Server modulu v oddělené složce musí předtím jednou potvrdit uživatel.

## Deník
**30. 12. 2026, příprava.** Kopie modulu bez modelu prošla (`over-modul.mjs`): tři šablony, knihovna, kontrola s obrázkem. Příkaz pro spuštění modelu se od minulého měření liší jen složkou. Model zatím neběžel.

**30. 12. 2026, zkouška nanečisto.** Altán 654 s, 33 volání, 0 chyb. Hra s ovcemi 699 s, 59 volání, 1 chyba ve skriptu, výhra, prohra i nový začátek fungují. Obě věci použily knihovnu a hra i systémy. Opraveno před etapou 1:

| Co se ukázalo | Oprava |
|---|---|
| listy byly velké hranaté kosočtverce | shader z každého vyřízne větvičku s pěti lístky, trojúhelníků nepřibylo |
| ukazatel „Zdraví 10000“ ve hře bez soubojů | ukáže se jen s nepřáteli, zbraněmi nebo po zranění |
| `hud(text)` ze šablony se srazil se systémem `hud` | systém jde volat i jako funkce |
| druhy rostlin model hledal šesti příkazy v souborech | popis `place` říká, že jméno najde `list_parts` |
| karta `vlastni-dil` jmenovala chybějící `preview_part` | píše `update_scene` a `check_scene` s `focus` |

Zkoušky modulu po opravách prošly (22 + 5 + 9). **Otisky pro etapy 1 a 2:**

- modul: `4b10aafbfc43db8d`
- dovednosti: `7556afe9533f1c65`
- nastavení bez: `7d093a4e66073841`
- nastavení s: `4acd80dfbc942be5`
- zadání: `380bfbed31379533`
- golem: `bfae4bbbc74b61e1`

**30. 12. 2026, etapa 1 (1:34–2:08).** Všechny čtyři pokusy platné, žádný na limitu, soubory vznikly, `check_scene` se volalo. Podmínka pro zastavení nenastala. V obou dvojicích se vykreslí obě strany bez chyb v konzoli.

| Zadání | Bez modulu | S modulem |
|---|---|---|
| 1 tábořiště | 288 s, 20 volání, 0 chyb | 878 s, 61 volání, 3 chyby |
| 2 psací stroj | 441 s, 23 volání, 1 chyba | 423 s, 21 volání, 0 chyb |

Výběr naslepo proběhne až po etapě 2, všech šest dvojic najednou.

**30. 12. 2026, etapa 2 (5:05–6:39).** Všech osm pokusů platných, žádný na limitu, soubory vznikly, na straně s pomocí se `check_scene` volalo. Otisky před startem seděly. Obě strany všech čtyř dvojic se vykreslí bez chyb v konzoli.

| Zadání | Bez modulu | S modulem |
|---|---|---|
| 3 hodinový strojek | 479 s, 18 volání, 0 chyb | 466 s, 26 volání, 1 chyba |
| 4 skleník | 411 s, 15 volání, 1 chyba | 929 s, 45 volání, 0 chyb |
| 5 vzdušný hokej | 575 s, 27 volání, 0 chyb | 1180 s, 74 volání, 2 chyby |
| 6 lampiony | 598 s, 38 volání, 0 chyb | 973 s, 105 volání, 0 chyb |

Galerie se šesti dvojicemi je připravená. Body zadání (pohyb kol, hratelnost her) a rozbor hledání v knihovně se zapíšou až po výběru.

**30. 12. 2026, výběr naslepo: pomoc vyhrála 6 ze 6.** Náhodou by to vyšlo asi v 1,6 % případů.

**Podmínka „nikde neplatí, že bez ní věc funguje a s ní ne“ ale splněná není.** Hry a strojek jsem po výběru prošel v prohlížeči:

| Zadání | Bez modulu | S modulem |
|---|---|---|
| 3 strojek | otáčky sedí (4,8 / 7,2 / 9,6 / 14,4), „Spustit“ po zastavení funguje | kola se točí ve správném poměru, ale ukázané otáčky jsou 9,5× vyšší než skutečné (19,1 místo 2,0); po „Zastavit“ nejde „Zrychlit“, rozjede ho jen „Zpomalit“ |
| 5 hokej | góly, konec při pěti a R fungují; puk uvízl v rohu v 1 ze 3 běhů | pravidla a R v pořádku podle kódu a Golemovy vlastní zkoušky, můj hráč gól nedal; puk uvízl ve 3 ze 3 běhů, soupeř ke kraji nedosáhne |
| 6 lampiony | výhra chůzí, prohra i R fungují | prohra a R fungují, **chůzí se vyhrát nedá**: v otevřené bráně zůstane neviditelná překážka |

Body zadání 1, 2 a 4 jsou posouzené jen z obrázků.

**Příčiny z pokusů s pomocí:**

| Co se stalo | Kde to vázne | Návrh |
|---|---|---|
| brána neprůchozí | `world.toggle(s, off)` bere `true` jako vypnout, v popisu systému chybí a Golem ho pochopil obráceně | srozumitelné jméno a popis, příklad brány v kartě |
| Golem výhru „ověřil“ přemístěním postavy za bránu | karty neříkají, že cestu k výhře má projít chůzí | doplnit do karet her |
| tábořiště: 4 kontroly BROKEN a hledání po souborech | `Cannot convert undefined…` bez dílu a řádku | `check_scene` má napsat díl, soubor a řádek |
| skleník: rostliny na hromadě uprostřed | `scatter` mlčky ignoruje `at` | rozhazovat kolem `at`, nebo ohlásit chybu |
| strojek: jiná rychlost v popisku a v pohybu | vlastní chyba Golema | karta o ovládání: jedna proměnná pro obojí, zkusit zastavit a znovu spustit |

**Knihovna a systémy:** tábořiště `biome` a pět druhů věcí, skleník pět druhů, lampiony `biome` a tři druhy, herní systémy world, player, hud, enemies, objects, things, sound. Hokej žádný systém nezapnul. Nenalezené jméno bylo jen překlep „lipana“, rada ho opravila.

**30. 12. 2026, opravy po měření** (uživatel: „Ano, oprav to“). `world.collide` s popisem a příkladem brány; `PART_ERROR` s dílem, souborem a řádkem; výjimka z knihovny ukáže řádek, který ji volal; `scatter` kolem `at`; karty `navrh-hry`, `fyzika-a-hry`, `kolo-detailu`, `hra-ze-systemu` a dovednost: výhru projít klávesami, nic nesmí uvíznout, ukázaná hodnota z jedné proměnné. Ke každé opravě kódu je zkouška. Hotové výsledky měření zůstaly beze změny. S modelem opravy zatím neběžely.
