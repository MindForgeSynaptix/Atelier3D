# 05 – Testování a provoz

## Co spustit a kdy
| Kdy | Příkaz | Co má vyjít |
|---|---|---|
| změna serveru (`src/`) | `node --test testy/scena.test.ts` | 24 zkoušek, asi 15 sekund |
| totéž, ve skutečném prohlížeči | `node --test testy/prohlizec.test.ts` | 15 zkoušek, asi minuta |
| změna herních systémů (`sablony/hra/systems/`) | `node --test testy/systemy.test.ts` | 6 zkoušek, asi 40 sekund: hřiště se vším, počasí a vozidla, příběh a postup, dohraná hra z receptu |
| změna `sablony/threejs/things/` nebo `katalog.json` | `node nastroje/veci.mjs --zapis` | `V POŘÁDKU`, knihovna do 1 MB |
| změna `sablony/hra/prvky.json` nebo popisu systému | `node nastroje/prvky.mjs --zapis` | `V POŘÁDKU` |
| změna textu nebo karty | `node nastroje/karty.mjs` | `V POŘÁDKU` |
| změna kódu v šablonách | `node nastroje/lint.mjs sablony` | žádný nález |
| změna jádra nebo dílů | `node nastroje/nahled.mjs sablony/threejs` | bez chyb, jen `EXTERNAL` |
| totéž, další scény | přidat `--page "index.html?scene=mesto"` nebo `kostky` | bez chyb |
| změna šablony jiného enginu | `node nastroje/nahled.mjs sablony --page babylonjs/index.html`, stejně `playcanvas`, `aframe`, `cesium` | bez chyb |
| změna auditu | `node nastroje/nahled.mjs nastroje/test-scena` | všech 9 vložených chyb, viz níže |
| změna receptu nebo verze knihovny | `node nastroje/over-recepty.mjs --out <složka>` | žádná chyba, snímky **prohlédnout** |
| změna `zrcadlo.js` nebo šablon ostatních enginů | `node --test testy/enginy.test.ts` | 6 zkoušek, asi minuta; potřebuje internet |
| změna `react.ts`, `panda.ts` nebo `libraries.ts` | `node --test testy/react.test.ts` | 6 zkoušek, půl minuty; React chce `ATELIER_ESBUILD` nebo `vendor/esbuild` |
| vydání, změna šablon nebo `vendor/` | `node nastroje/balicek.mjs`, potom `node nastroje/over-balicek.mjs` | 10 zkoušek na rozbaleném balíčku, asi půl minuty, bez internetu |
| změna dílu `terrain`, `water`, `biome` nebo `runtime.js` | `node --test testy/krajina.test.ts` | 4 zkoušky, asi 15 sekund: starý terén beze změny, břeh a hladina jezera, nic pod vodou |
| změna `knihovny.mjs` | `node --test testy/knihovny.test.ts` | 3 zkoušky, hned, bez internetu |
| změna textur nebo stahování | `node --test testy/zdroje.test.ts` | 6 zkoušek, asi 10 sekund, bez internetu |
| změna mostu do Blenderu | `node --test testy/zivy.test.ts` | 1 zkouška, asi 7 sekund, bez okna |
| změna `atelier_bl.py`, `src/model.ts` nebo skriptů pro Blender | `node --test testy/blender.test.ts` | 8 zkoušek, asi dvě minuty; bez Blenderu se většina přeskočí |
| totéž | `sud.py` a `rozbity_model.py` v Blenderu | 728 trojúhelníků; 7 kódů |

`over-recepty` pouští nejvýš tři zkoušky naráz. Recept v Reactu se přeskočí, když není nastavené `ATELIER_ESBUILD`, recepty pro Blender, když se Blender nenajde. Přeskočené není prošlé.

### Schválně rozbitá scéna
Musí ohlásit: `NOT_LOADED`, `FLOATING`, `DETACHED_PART`, `FLAT_LIGHT`, `METAL_WITHOUT_ENV`, `COLORSPACE`, `FAR_CLIP`, `NOT_INSTANCED`, `TOO_DARK`. Navíc hlásí `HALF_METAL` a `EXTERNAL`.

Když se zmírní pravidlo kvůli planému poplachu, musí tahle scéna dál najít všechno.

### Co doplnit s novým nástrojem
1. Zkouška správného volání, překlepu v parametru a cesty mimo projekt.
2. Zkouška, že odpověď má do 4 tisíc znaků a končí řádkem `NEXT:`.
3. Zkouška, že po chybě i po vypršení času nezůstal běžet prohlížeč ani Blender.

---

## Měření přínosu
Jediná otázka: **udělá malý model s modulem lepší věc než bez něj?**

### Zadání
Šest zadání, která **nejsou v receptech**. Nesmí se pro ně napsat karta ani díl, jinak se měří opsání.

| # | Zadání | Zkouší |
|---|---|---|
| 1 | Studna se stříškou na návsi, podzim, pozdní odpoledne | skládání a nálada |
| 2 | Dřevěný vláček se třemi vagonky na stole | vlastní díly, měřítko |
| 3 | Sluneční soustava s popisky, jde na planetu kliknout | pohyb, ovládání |
| 4 | Kuchyňský kout s oknem a snídaní | interiér, světlo |
| 5 | Kuželky: míření myší, skóre, nové kolo | hra, fyzika |
| 6 | Stará truhla jako GLB do hry | model, textury |

Nezávislá kontrola navíc je `web-app/threejs-island`, která v Golemovi už je. Její prohlížečová část dnes schválně končí „neověřeno“; [nahled.mjs](../nastroje/nahled.mjs) by ji uměl doplnit.

### Postup
1. Oddělený `GOLEM_HOME`, vypnuté učení a paměť. Golem se z měření nesmí nic naučit.
2. Před začátkem ověřit, že neběží zapomenutý `llama-server`, Golem ani jiná těžká práce.
3. Modely: Qwen4 Q2, Qwen4 Q4 a ISTA. Každé zadání třikrát s modulem a třikrát bez něj, stejný časový limit.
4. Zadání s modulem a bez něj střídat, ať se počítač neohřívá jen pro jednu stranu.
5. Výsledky přejmenovat náhodně a uživatel vybírá z dvojic lepší, aniž ví, který je který.

Fáze 0 je menší: jeden model, jeden pokus na stranu. Její zadání, pravidla a nástroje jsou ve složce [mereni](../mereni/README.md).

### Co se měří
| Údaj | Jak |
|---|---|
| běží bez chyby | `nahled.mjs`, stejný pro obě strany |
| splněné body zadání | předem sepsaný seznam ke každému zadání, ano/ne |
| závažné chyby stavby | jen podle snímků; audit potřebuje `window.__atelier`, které stránka bez modulu nemá, takže čísla porovnat nejde |
| co je hezčí | slepý výběr z dvojic |
| kroky, čas, tokeny | ze záznamu běhu |

### Kdy je to úspěch
Pro každý model zvlášť:
- s modulem běží bez chyby **aspoň tolik** scén jako bez něj **a**
- uživatel dá s modulem přednost **aspoň ve 13 z 18 dvojic**.

Při házení mincí by 13 a víc z 18 vyšlo jen asi v 5 % případů. Opakování stejného zadání na sobě trochu závisí, takže je to orientační hranice, ne důkaz. Výsledek se zapíše, i když vyjde špatně, a hranice se zpětně neposouvá.

---

## Co kontrola nepozná
`OK` znamená „nic měřitelného není rozbité“, ne „je to hezké“.

| Nepozná | Kdo to musí ohlídat |
|---|---|
| chybějící věc ze zadání | model podle seznamu, uživatel |
| špatný poměr velikostí (kočka větší než dům) | snímky, postava 1,75 m |
| nudnou kompozici, nesourodé barvy | snímky, karta `styl-a-barvy` |
| předměty zapadlé příliš hluboko do sebe | snímky ze stran |
| vznášení u instancí | snímky; `scatter` je na povrch pokládá sám |
| dotek šikmých a kulatých tvarů přesně | měří se obaly, výsledek je odhad |
| jestli animace vypadá přirozeně | uživatel; kontrola vidí jen okamžiky |
| jestli jde dohrát hra s vlastními pravidly, jestli je zábavná a přiměřeně těžká | zkouška nástroji prohlížeče, uživatel; hry z hotových systémů projde zkušební hráč |
| zvuk, dotyk, skutečný telefon, brýle | uživatel |
| rychlost na slabším počítači | měří se jen na tomto; naměřené číslo bývá strop obnovovací frekvence |
| detaily v Cesiu | jen základní kontrola |
| cokoli kromě snímku v Panda3D | uživatel |

---

## Provoz
- **Procesy.** Prohlížeč běží s dočasným profilem a po kontrole se ukončí. Blender bez okna taky, i když někdo zabije server: hlídá si, jestli ještě žije. Otevřený Blender patří uživateli, modul ho nikdy nezavírá.
- **Paměť grafické karty.** Kontrola kreslí jen pár sekund. Pečení a obrázky běží na procesoru, aby nepřipravily model o paměť.
- **Současná práce.** Jeden Blender bez okna najednou, další čeká ve frontě. Kontroly scény nejvýš tři.
- **Místo na disku.** V `.atelier/` zůstává posledních 20 verzí, starší se mažou. Smí se mazat jen obsah téhle složky.
- **Záznamy.** Server píše na stderr a do `.atelier/`. Do stdout nikdy, tudy jde protokol MCP.

### Když něco nejde
| Příznak | Příčina a řešení |
|---|---|
| Golem používá starší dovednost `threejs-scene` | složka `skills` modulu není v `external_dirs` první; při shodě jména vyhrává první |
| `BROWSER_NOT_FOUND` | chybí Chrome i Edge, nebo jsou jinde: nastav `ATELIER_BROWSER` |
| scéna je v kontrole v pořádku, uživatel vidí prázdno | otevřel `index.html` ze složky; moduly potřebují server nebo vývoz do jednoho HTML |
| kontrola skončí po čekání | scéna nenastavila `window.__atelier.ready`, často kvůli nenačtenému modelu |
| Blender skončí hned | chyba ve skriptu; přepínač `--python-exit-code 1` ji ohlásí, řádek je ve zprávě |
| pečená textura je černá | vypnuté UV, obrácené normály nebo malá vzdálenost paprsku, karta `uv-a-peceni` |
| vše je pomalé | běží zároveň jazykový model na procesoru; zmenšit vzorky a rozlišení |
