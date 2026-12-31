# Páté kolo – jen ISTA: nejdřív bez učení, potom s ním

Zapsáno 30. 12. 2026 **před prvním během**. Pravidla se potom nemění.

> **Odložené 30. 12. 2026, neběželo.** Uživatel chce nejdřív dodělaný modul a dál zkoušet jen model ISTA se zapnutým učením.

## Otázky
1. Funguje s modulem po opravách všechno, co funguje bez něj, a je výsledek hezčí?
2. Zkrátil se čas s modulem?
3. Zlepší se Golem na podobných úlohách, když se předtím učil ze svých pokusů?

## Část A: srovnání bez učení
| # | Zadání | Zkouší |
|---|---|---|
| 1 | pekárna za svítání | nálada, detail, čitelný nápis |
| 2 | prosklený výtah | ovládání se stavy, díly držící u sebe |
| 3 | papírové letadélko | hra bez postavy, výhra a prohra |
| 4 | číšník v kavárně | hra s postavou a vlastními pravidly |

Model `qwen4-ista`, stejná kopie Golema 1.5.1 a stejné nastavení jako ve čtvrtém kole, oddělený `GOLEM_HOME`, bez paměti a učení, 120 tahů. Limit je 60 minut (ve čtvrtém kole 40): zastávka s modulem limit vyčerpala a kolo má ukázat i hotový výsledek. Obě strany běží, strany se střídají, uživatel vybírá naslepo. Zadání nikdo předem nespustil a žádná karta, recept ani díl pro ně nevznikl. Uživatel čas neví, dokud nevybere.

### Body zadání
| Zadání | Body |
|---|---|
| pekárna | výloha se sklem; chleby, rohlíky a koláče; teplé světlo uvnitř; čitelné PEKÁRNA; lavička; kolo opřené o zeď; dlažba; svítání; nic se nevznáší; otáčení |
| výtah | čtyři patra; lana a protizávaží, které jede proti kabině; každé tlačítko dojede do svého patra; plynulý rozjezd i zastavení; dveře se otevřou jen v patře; ukazatel sedí; druhá jízda funguje |
| letadélko | všechny čtyři směry; hvězdy se započítají po jedné; komíny a dráty berou životy; patnáct hvězd jde posbírat hraním; prohra; `R` vrátí vše |
| kavárna | chůze; vyzvednutí u baru; správný a špatný stůl; čísla stolů čitelná; čas; šest objednávek jde roznést; prohra časem; `R` vrátí vše |

### Jak se rozhodne
| Výsledek | Co dál |
|---|---|
| ve výběru aspoň 3 ze 4 pro modul a nikde neplatí, že bez modulu věc funguje a s ním ne | část B a další vlna knihovny |
| výběr vyjde, ale něco s modulem nefunguje | oprava a zopakování té úlohy, část B potom |
| 2 a méně | příčiny v záznamech, část B počká |

„Stejně dobré“ není výhra modulu. Čas se porovná s poměrem, který měla ISTA ve čtvrtém kole (s modulem 1,8 až 6,4krát déle, medián 2,7); zlepšení je, když medián klesne pod 2.

## Část B: s učením
Připraví se až po části A, aby se opravy z ní nemíchaly do učení. V **oddělené testovací kopii** Golema, z ostrého Golema se nic nebere a nic se do něj nevrací.

1. Zapne se paměť a učení. Podkladem jsou záznamy pokusů s modulem z části A.
2. `golem skill trace` z nich udělá dovednost a `golem memory consolidate` vzpomínky. Obojí se vypíše. Naučenou dovednost schvaluje uživatel, dřív se nepoužije.
3. Čtyři nová zadání podobného druhu poběží dvakrát, obakrát s modulem: jednou s naučeným, jednou bez něj. Výběr je zase naslepo.

Zadání pro část B se zapíšou před učením a model je předtím neuvidí. Splněno, když naučená strana vyhraje aspoň 3 ze 4 a nic přitom nepřestane fungovat; jinak se naučené nepoužije. Přepsat naučené do ostrého Golema smí jen na výslovný pokyn uživatele.

## Známé slabiny
- Zadání psal tentýž, kdo stavěl modul.
- Čtyři dvojice jsou málo na jistotu, aspoň 3 ze 4 vyjde náhodou asi ve 31 % případů.
- Jeden pokus na stranu.
- Limit je delší než ve čtvrtém kole, časy se proto srovnávají jen poměrem obou stran.

## Deník

**30. 12. 2026, příprava.** Složka `kolo5` je uvnitř složky čtvrtého kola. Golem i nastavení jsou stejné (sha256 začíná `bfae4bbbc74b61e1`), modul je dnešní verze po opravách. Suchý běh (`JEN_PLAN`) prošel. Server musí nejdřív potvrdit uživatel, model neběžel.
