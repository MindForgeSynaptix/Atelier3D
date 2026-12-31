---
id: zlata-pravidla
about: Dvanáct pravidel, která platí vždy a v každém enginu.
when: začátek práce, co dodržet, nevím jak začít
---
# Zlatá pravidla

1. **Nejdřív hrubé tvary, detaily až nakonec.** Pořadí: rozmístění → velké tvary → světlo → materiály → detaily → efekty.
2. **Po každém kroku spusť `check_scene`.** Jeden krok = jeden viditelný výsledek. Nepiš celou scénu najednou.
3. **Okolí skládej, hlavní věc vymodeluj.** Na okolí vezmi hotové díly (`list_parts`). Hlavní věci dej většinu práce a vlastní, podrobný díl.
4. **Skutečné rozměry v metrech.** Dveře 2 m, stůl 0,75 m, člověk 1,75 m, sud 0,9 m, strom 5–20 m, patro 3 m.
5. **Každá věc na něčem stojí.** Polohu nehádej, použij `on`. Díly jednoho předmětu se mají mírně prolínat (1–3 % velikosti).
6. **Tři světla, ne deset.** Jedno hlavní se stíny, slabá obloha, prostředí pro odrazy.
7. **Kov je 1, nekov 0.** Vzhled dolaď drsností. Kov bez prostředí je černý.
8. **Paleta 3 až 5 barev.** Jedna převažuje (60 %), druhá doplňuje (30 %), výrazná jen zvýrazňuje (10 %). Čistě syté barvy vypadají lacině.
9. **Nic není dokonalé.** Sraž hrany, měň velikost, natočení i odstín o pár procent. Náhoda jen se semínkem.
10. **Opakované věci jako instance.** Víc než 40 stejných objektů = InstancedMesh.
11. **Pevné verze a aktuální API.** Kód ze starých videí nejdřív zkontroluj (`check_scene quick`).
12. **Neopravuj, co je v pořádku.** Měň jen to, co hlásí kontrola nebo co chce uživatel. Když se výsledek zhorší, vrať se (`restore`).

## Kdy skončit
Kontrola hlásí `OK`, **proběhlo kolo detailů** (karta `kolo-detailu`), na snímcích sedí všechno ze zadání a uživatel dostal cestu k výsledku. Po páté opravě bez zlepšení předej, co máš, a poctivě napiš, co zůstalo.
