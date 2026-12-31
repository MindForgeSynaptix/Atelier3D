# Druhé kolo – zlepšuje pomoc výsledek?

Zapsáno 29. 12. 2026 **před prvním během**. Pravidla se potom nemění. Zatím nic neběželo.

## Co je jinak než v prvním kole
| | První kolo | Druhé kolo |
|---|---|---|
| Zadání | 6, už prozrazených | 6 nových a 4 záložní (`zadani-2/`) |
| Pomoc | před opravami | po opravách ([co se změnilo](README.md)) |
| Limit | 40 minut, 80 tahů | 40 minut, **120 tahů** pro obě strany; zkušební běh měl za 20 minut 58 tahů |
| Složka | `Golem-Mereni3D` | samostatná `Golem-Mereni3D-kolo2` |

Stejné zůstává: model ISTA, stejná kopie Golema (bd28199, sha256 `bdf7b0509181e023…`), oddělený `GOLEM_HOME`, bez paměti a učení, strany se střídají, uživatel vybírá naslepo.

**Zmrazeno:** pomoc `atelier` 47b1e67d59be42f5, dovednosti 4ae734d7a6ee5003, zadání e4db5b5b798f7456 (začátky otisků). Když se před prvním během něco změní, otisk se přepíše; potom už ne.

## Průběh po etapách
| Etapa | Úlohy | Pokusů | Odhad | Když projde |
|---|---|---|---|---|
| 1 | mlýn, rádio | 4 | 55–85 min | etapa 2 |
| 2 | akvárium, dílna, minigolf, kára | 8 | 110–170 min | výběr uživatele |
| 3, jen při výsledku 4 ze 6 | molo, šachy, krb, asteroidy | 8 | 110–170 min | druhý výběr |

Odhad počítá 7 minut na pokus bez pomoci (změřeno) a 20 až 35 minut s pomocí. To druhé je **odhad**: jediný běh po opravách se do 20 minut nevešel. Nejhorší možný případ je 40 minut na pokus, tedy 8 hodin za etapy 1 a 2. Po etapě 2 ještě asi 10 minut snímky v Chromu.

**Zastavení po etapě 1:** pomoc v některém ze dvou pokusů nedoběhne v limitu, nevytvoří soubor, nebo ji Golem nepoužije (nespustí ani jednou `check`). Pak se dál neměří, hledá se příčina a tyhle dvě úlohy jsou spotřebované. Mezi etapou 1 a 2 se nesmí nic měnit, jinak se začíná znovu.

## Jak se rozhodne
Rozhoduje **výběr uživatele naslepo**. „Stejně dobré“ se nepočítá jako výhra pomoci. Moje body jsou jen vysvětlení, protože uživatel a já jsme se v prvním kole neshodli.

| Pomoc vyhraje | Co dál |
|---|---|
| **5 nebo 6 ze 6** a nikde nedopadla tak, že bez ní věc funguje a s ní ne | pokračovat: začít fázi 1 (server modulu) |
| **4 ze 6** | nerozhodně: etapa 3, pokračovat při **7 a víc z 10**, jinak zastavit |
| **3 a méně** | modul zatím zastavit: server nestavět, do Golema nezapojovat; karty a stavebnice zůstanou uložené |

„Nefunguje“ znamená, že soubor nevznikl, stránka zůstala prázdná nebo skončila chybou, nebo hra nejde dohrát.

Co pravidlo unese: kdyby pomoc ve skutečnosti nic neměnila, prošla by náhodou asi v **18 %** případů. Kdyby vyhrávala v 80 % úloh, projde asi v 86 %. Přísnější jistota by chtěla víc úloh a mnohonásobně víc času. Čas a tokeny se zapíšou, ale nerozhodují.

Výsledek je doporučení, poslední slovo má uživatel.

## Známé slabiny
- Zadání psal tentýž, kdo stavěl pomoc. V kartách se podle hledání slov žádná z úloh nevyskytuje, i tak je lepší, když je před začátkem někdo jiný projde nebo vymění.
- Uživatel už viděl snímky stavebnice (listy stromů, tráva), takže může stranu poznat podle stylu.
- Jeden pokus na stranu, jeden model. Q2 a Q4 patří až do fáze 1.
- Po posledních třech opravách model ještě neběžel. Ukáže to až etapa 1.
- Nová podoba galerie je vyzkoušená jen přes server, ne v prohlížeči.

## Spuštění
```powershell
node mereni/celek.mjs <kořen Golema> <složka měření> etapa1 7795
```
Stejně `etapa2` a `etapa3`. Model se na konci každé etapy sám ukončí a hotové pokusy se při opakování přeskočí. Potom `node mereni/slepe.mjs priprav`, `snimky` a `server`.

## Deník
Zapisuje se průběh, ne kvalita, aby výběr zůstal naslepo.

**Etapa 1, 29. 12. 2026, 11:08–12:00.** Otisky pomoci, dovedností, zadání i Golema před startem souhlasily. Všechny čtyři pokusy doběhly samy.

| Úloha | Bez pomoci | S pomocí |
|---|---|---|
| mlýn | 309 s, 11 tahů | 2005 s, 55 tahů, 7× `check` |
| rádio | 219 s, 8 tahů | 569 s, 28 tahů, 5× `check` |

Podmínky zastavení nenastaly, etapa 2 podle pravidel může začít. Mlýn s pomocí se ale vešel do limitu 2400 s jen těsně. Cizí programy model ukončovat nezkoušel, jen svou vlastní úlohu na pozadí přes `shell_job`.

Před startem přibyla do `spust.mjs` pojistka, která měření zastaví po pokusu o ukončení cizího programu nebo když běží jiný Golem. Model ji nevidí a na zadání ani pomoci nic nemění.

**Etapa 2, 29. 12. 2026, 14:08–15:32.** Otisky pomoci, dovedností a zadání, kopie Golema (bd28199) i příkaz pro spuštění modelu byly stejné jako v etapě 1. Obě etapy běžely na zmrazené kopii, novější sestavení v repozitáři se nepoužilo. Všech osm pokusů doběhlo samo.

| Úloha | Bez pomoci | S pomocí |
|---|---|---|
| akvárium | 245 s, 12 tahů | 1342 s, 44 tahů |
| dílna | 402 s, 15 tahů | 984 s, 38 tahů |
| minigolf | 263 s, 14 tahů | 676 s, 39 tahů |
| kára | 510 s, 20 tahů | 599 s, 27 tahů |

Za obě etapy: bez pomoci 32 minut, s pomocí 103 minut, tedy asi třikrát déle. Žádný pokus o ukončení cizího programu. Všech dvanáct výsledků se v prohlížeči načetlo bez chyb, nejméně 118 snímků za sekundu. Jestli jde minigolf dohrát, se ověří po výběru, stejně na obou stranách.

Galerie je vyzkoušená v prohlížeči (zobrazení, přepínání, ukládání voleb).

## Výsledek po etapě 2
Uživatel vybral naslepo 29. 12. 2026, teprve potom se otevřel klíč. Otisky souborů v galerii odpovídají původním výsledkům podle klíče.

| Úloha | Výběr uživatele |
|---|---|
| mlýn | **s pomocí** |
| rádio | **s pomocí** |
| akvárium | **s pomocí** |
| dílna | **s pomocí** |
| minigolf | bez pomoci |
| kára | stejně dobré (podle pravidel se nepočítá jako výhra) |

**Pomoc vyhrála 4 ze 6, tedy nerozhodně.** Podle pravidel následuje etapa 3 (molo, šachy, krb, asteroidy). Pokračuje se při 7 a víc z 10, pomoc tedy musí vyhrát aspoň 3 ze 4.

S pomocí se nic nerozbilo: všech šest souborů vzniklo a načetlo se bez chyb. Obě verze minigolfu se zahrály stejným postupem (události myši na celých pixelech, okno 1280 × 720): obě šly dohrát na dva údery, počítadlo sedělo a klávesa R začala nové kolo.

V prvním kole to bylo 2 ze 6. Obě kola měla jiná zadání, takže rozdíl nemusí být jen zásluhou oprav.

Do konce etapy 3 se na pomoci, dovednostech ani zadáních nesmí nic měnit.

**Etapa 3, 29. 12. 2026, 18:19–20:02.** Stejná kopie Golema, stejná pomoc, dovednosti i zadání. Všech osm pokusů doběhlo samo a žádný se nepokusil ukončit cizí program.

| Úloha | Bez pomoci | S pomocí |
|---|---|---|
| molo | 571 s, 17 tahů | 1250 s, 38 tahů |
| šachy | 305 s, 9 tahů | 1378 s, 53 tahů |
| krb | 551 s, 16 tahů | 1210 s, 37 tahů |
| asteroidy | 297 s, 17 tahů | 623 s, 46 tahů |

Dohromady bez pomoci 29 minut, s pomocí 74 minut. Všech osm výsledků se načetlo bez chyb. Hratelnost asteroidů se ověřila až po výběru.

## Závěr
| Úloha | Výběr uživatele |
|---|---|
| molo | **s pomocí** |
| šachy | **s pomocí** |
| krb | **s pomocí** |
| asteroidy | **s pomocí** |

**Pomoc vyhrála 8 z 10. Podmínka (7 a víc) je splněná, pravidla doporučují začít fázi 1.** Prvních šest voleb se mezi etapami nezměnilo a soubory v galerii odpovídají klíči.

S pomocí se nic nerozbilo. Oba asteroidy se zahrály stejným postupem, skutečnými stisky kláves při 166 snímcích za sekundu: střelba přidává body, uhnutí stranou funguje, srážky berou životy, po třetí hra skončí a R začne nové kolo.

**Co je potřeba opravit nebo hlídat**
- **Čas:** za všech deset úloh 177 minut s pomocí a 61 minut bez ní, tedy asi třikrát déle.
- **Asteroidy s pomocí:** raketa po srážce bliká, jako by byla chráněná, ale další srážka hned bere další život (v kódu se `invuln` u srážky nekontroluje). V nejhorším případě zmizí tři životy za dvě sekundy. Verze bez pomoci ochranu má. Patří do karty pro hry.
- **Minigolf a kára:** pomoc nevyhrála, důvod uživatel neuváděl.
- **Měřený je jen model ISTA**, jeden pokus na stranu. Qwen4 Q2 a Q4 čekají na fázi 1.
- **Náhoda:** pravidlo jako celek by bez skutečného přínosu prošlo asi v 18 % případů. Je to slušný doklad, ne jistota.

Zmrazení tímto končí, pomoc se zase může měnit.
