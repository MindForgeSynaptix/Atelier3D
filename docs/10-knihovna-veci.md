# 10 – Knihovna věcí

Soubor vyrábí `node nastroje/veci.mjs --zapis` z [katalogu](../sablony/threejs/things/katalog.json) a [tabulky druhů](../sablony/threejs/things/species.js), neupravuj ho ručně.

Podklad je seznam „3D World Asset Library“, který 29. 12. 2026 dodal uživatel, s jednou podmínkou: **knihovna nesmí zabírat zbytečné místo.**

## Stav

| Kde | Položek |
|---|---|
| Hotová věc | 1369 |
| Krajina | 48 |
| Jev v pohybu | 14 |
| Povrch | 73 |
| Stav | 25 |
| Období | 4 |
| Díl scény | 41 |
| Herní systém | 143 |
| Karta s postupem | 54 |
| Až po zkoušce modelu | 11 |
| Vynecháno | 13 |

Celkem 1795 položek v 38 oblastech, pokryto 1771 (99 %). Knihovna teď umí 1234 druhů, 27 krajin, 20 stavů a 4 období.

## Jak je udržená malá

1. **Ukládá se návod, ne tvar.** Rostliny, kameny, zvířata a lidi počítají generátory z čísel v tabulce. Vyrobené věci (nábytek, domy, stroje) mají krátký zápis dílů, vysvětluje ho začátek `made.js`. Nový druh je jeden řádek, ne soubor.
2. **Žádné textury.** Barva je ve vrcholech, zrno, mech, sníh, prach, kov, záře i pohyb nohou a křídel počítá jeden společný materiál na grafické kartě.
3. **Tvar vznikne, až je potřeba,** a všechny kusy ho sdílejí. Druhy, které scéna nepoužije, nestojí nic.
4. **Tři stupně detailu** podle vzdálenosti, drobnosti se daleko nekreslí vůbec.
5. **Strop hlídá test:** celá složka smí mít nejvýš 1 MB a jen soubory `.js` a `.json`.

| Srovnání | Velikost |
|---|---|
| celá knihovna na disku | méně než 800 kB |
| tvary lesa s 19 tisíci kusy v paměti karty | asi 5 MB |
| jedna textura 4096² v paměti karty | asi 89 MB |
| jeden materiál ze skenu (barva, normály, drsnost, zastínění, výška) ve 4096² | asi 450 MB |

Grafická karta s 8 GB musí zároveň unést jazykový model, proto se cesta stažených skenů nehodí ani pro disk, ani pro paměť.

Rychlost změřená 29. 12. 2026 na RTX 4060 Laptop v okně 1100 × 620, krajina o poloměru 42 m, vždy jedna stránka: listnatý les 100, jehličnatý 76, pšeničné pole 71 a louka 167 snímků za sekundu.

### Odkud smí věc pocházet
| Pořadí | Zdroj | Strop | Kdy |
|---|---|---|---|
| 1 | generátor v knihovně | desítky kB na celou skupinu | vždy, když to jde |
| 2 | vlastní model z Blenderu, GLB s kompresí | 2 MB na věc | tvar, který z kódu nejde udělat dobře |
| 3 | cizí model s volnou licencí | podle projektu | jen na přání uživatele, uloží se do projektu, ne do modulu |

## Co z doporučení zadání platí a co se upravilo

| Zadání chtělo | Jak to je tady |
|---|---|
| věrné materiály (barva, normály, drsnost…) | barva a drsnost ve vrcholech, hrbolky počítá shader; velké plochy mají kresbu ze `surfaces.js` |
| několik úrovní detailu | tři, přepínají se samy podle vzdálenosti a velikosti věci |
| kolizní tvary | strom, balvan, nábytek a stavba mají kolizi ve hře, tráva, květiny a zvířata ne |
| varianty (nový, starý, mokrý, zasněžený…) | `state` a `season`, jde je použít na každý druh |
| barevné a velikostní varianty | `color`, `color2`, `height`, každý kus má jiné semínko |
| skládání z částí | `biome` skládá krajinu z druhů, vyrobená věc se skládá z dílů i z jiných věcí |
| složky podle kategorií | jedna tabulka; místo procházení složek se hledá přes `list_parts` |
| popis každé věci v JSON | řádek tabulky: jméno, výška, generátor, kdy kvete, zda má kolizi, zda roste ve vodě |
| čtyři vrstvy (věci, materiály, sestavy, svět) | věci `things`, materiály `surfaces`, svět `biome`; sestavy skládá zápis `@ jméno` v `made.js` |

## Zvířata, hmyz a lidé

Tělo je hladký tvar vytažený podél páteře. Nohy, křídla, ocas i vlnění hýbe grafická karta podle značek ve vrcholech, takže animace nestojí na disku nic. `things.walk(věc, rychlost, dt)` drží krok s ujetou dráhou, `things.herd` (ve scéně díl `herd`) pustí celé stádo. `pose: "fly"` je letící pták nebo hmyz, `pose: "sit"` sedící člověk, `pose: "lie"` ležící zvíře.

## Jevy v pohybu

`vodopad` padající voda s pěnou a mlhou, `kaskada` tři stupně s jezírky, `pereje` dravý proud mezi kameny, teče k +z, `proud-vody` klidný potok, teče k +z, `virivka` vodní vír, `vodni-kruhy` kruhy na hladině, `kapajici-voda` kapky z výšky a kruhy pod nimi, `tryskajici-voda` proudy fontány, patří na věc fontana, `termalni-pramen` tyrkysové jezírko s párou, `gejzir` sloup vody, který se vrací, `bubliny` stoupající bubliny, `podvodni-proud` tažené částice pod vodou, k +z, `prasny-vir` točící se sloup prachu, `elektricky-vyboj` oblouk mezi dvěma body, size = délka, `blesk` úder z oblohy s větvemi, `padajici-kameni` kameny se valí ze svahu. Ve scéně díl `effect`, ve hře `things.effect`.

## Co chybí schválně

Položky „vynecháno“ jsou zadání, na kterých se měří přínos modulu (vlak, ponorka, altán, kolotoč, výtah, skleník, zastávka, ovce), a tři drobnosti bez užitku. `list_parts` u nich pošle na kartu [vlastni-dil](../recepty/vlastni-dil.md).

## Jak přidat druh

1. Najdi v `species.js` nejpodobnější a přidej řádek: `'habr': { like: 'buk', n: 'Habr', h: 15, … }`. Zapiš jen to, co je jiné.
2. Jméno je bez háčků, s pomlčkou. `h` je skutečná výška v metrech.
3. V katalogu ji zapiš pod `věc: habr`.
4. `node nastroje/veci.mjs --zapis` a testy.

Vyrobená věc patří do `items.js`, `builds.js`, `machines.js` nebo `extras.js`, zvíře do `animals.js`, člověk a oděv do `people.js`. Nový generátor má smysl, až když se podobá aspoň pěti položkám. Jinak je to vlastní díl v projektu.

## Druhy

**Stromy (45):** `dub`, `dub-zimni`, `buk`, `briza`, `javor-mlec`, `javor-klen`, `javor-babyka`, `lipa`, `jasan`, `jilm`, `olse`, `topol`, `osika`, `vrba`, `habr`, `kastan`, `oresak`, `akat`, `jerab`, `tresen`, `sakura`, `jablon`, `hrusen`, `svestka`, `oliva`, `akacie`, `prales`, `bonsaj`, `smrk`, `jedle`, `modrin`, `borovice`, `borovice-cerna`, `tis`, `cedr`, `sekvoje`, `cypris`, `palma-kokosova`, `palma-datlova`, `bananovnik`, `bambus`, `kaktus`, `kaktus-koule`, `magicky-strom`, `proklety-strom`

**Keře (27):** `ker`, `ker-ridky`, `ker-trnity`, `ker-poustni`, `ker-horsky`, `zivy-plot`, `zimostraz`, `liska-ker`, `bez-cerny`, `sipek`, `hloh`, `trnka`, `jalovec`, `kosodrevina`, `boruvka`, `brusinka`, `rakytnik`, `angrest`, `rybiz`, `malinik`, `ostruzinik`, `vres`, `rododendron`, `azalka`, `hortenzie`, `tavolnik`, `macchie`

**Květiny a byliny (65):** `sedmikraska`, `kopretina`, `hermanek`, `pampeliska`, `pampeliska-odkvetla`, `cekanka`, `vlci-mak`, `pryskyrnik`, `chrpa`, `bodlak`, `jetel`, `zvonek`, `stovik`, `rebricek`, `trezalka`, `materidouska`, `kokoska`, `vikev`, `slez`, `divizna`, `svazenka`, `jitrocel`, `kapradina`, `kapradina-mala`, `stavel`, `sasanka`, `konvalinka`, `plicnik`, `lesni-jahodnik`, `prvosenka`, `kopytnik`, `mata`, `medunka`, `bazalka`, `oregano`, `tymian`, `levandule`, `rozmaryn`, `salvej`, `kopriva`, `pelynek`, `kozlik`, `kostival`, `plevel`, `ruze`, `tulipan`, `narcis`, `hyacint`, `pivonka`, `begonie`, `petunie`, `muskat`, `orchidej`, `lilie`, `slunecnice`, `kosatec`, `kosatec-zluty`, `chryzantema`, `leknin`, `stulik`, `plovouci-rostlina`, `blatouch`, `agave`, `sukulent`, `obri-list`

**Trávy, obilí a řasy (33):** `trava`, `lipnice`, `kostrava`, `jilek`, `psarka`, `sverep`, `ovsik`, `tomka`, `medynek`, `bezkolenec`, `smelek`, `horska-trava`, `stepni-trava`, `savanova-trava`, `poustni-trava`, `pampova-trava`, `ostrice`, `trtina`, `rakos`, `orobinec`, `psenice`, `jecmen`, `zito`, `oves`, `plavun`, `puskvorec`, `vodni-trava`, `morska-trava`, `chaluha`, `kelp`, `rasy`, `vodni-mech`, `mech`

**Kameny (32):** `kamen`, `balvan`, `balvan-hranaty`, `balvan-kulaty`, `plochy-kamen`, `oblazky`, `sterk`, `bile-kameny`, `cerne-kameny`, `zula`, `piskovec`, `vapenec`, `bridlice`, `cedic`, `rula`, `mramor`, `kremenec`, `slepenec`, `travertin`, `obsidian`, `lava-kamen`, `koralovy-kamen`, `skalni-stena`, `skalni-previs`, `skalni-oblouk`, `skalni-vez`, `skalni-sloup`, `sut`, `balvanove-pole`, `stalagmit`, `stalaktit`, `stalagnat`

**Krystaly (4):** `krystal-skala`, `kremen`, `ametyst`, `mimozemsky-krystal`

**Houby (11):** `hrib`, `kozak`, `kremenac`, `muchomurka`, `bedla`, `liska-houba`, `krehutka`, `holubinka`, `houby-drobne`, `choros`, `magicka-houba`

**Dřevo a plody (22):** `mangrovove-koreny`, `klacky`, `siska`, `siska-borova`, `zaludy`, `kastany`, `bukvice`, `orechy`, `kokos`, `kmen`, `kmen-duty`, `kmen-brezovy`, `naplavene-drevo`, `parez`, `parez-stary`, `vyvrat`, `koreny`, `vetev`, `vetev-zelena`, `hromada-vetvi`, `polena`, `stipane-drevo`

**Drobnosti na zemi (9):** `okrehek`, `lisejnik`, `spadane-listi`, `hromada-listi`, `spadane-jehlici`, `okvetni-listky`, `kura`, `drevena-drt`, `triska`

**Korály (3):** `koral`, `koral-vejir`, `koral-mozkovec`

**Nábytek (42):** `zidle`, `stul`, `jidelni-stul`, `pracovni-stul`, `lavice`, `barova-zidle`, `stolicka`, `kreslo`, `gauc`, `pohovka`, `postel`, `matrace`, `nocni-stolek`, `komoda`, `skrinka`, `satni-skrin`, `regal`, `knihovna`, `barovy-pult`, `vitrina`, `kamna`, `litinova-kamna`, `radiator`, `rolety`, `zrcadlo`, `ram-obrazu`, `nastenne-hodiny`, `stolni-lampa`, `stojaci-lampa`, `lustr`, `svetelna-dekorace`, `kvetinac`, `vaza`, `dekorativni-sochy`, `kniha`, `knihy`, `casopisy`, `papiry`, `sesit`, `pero`, `tuzka`, `psaci-potreby`

**Nádobí a jídlo (44):** `talir`, `miska`, `hrnek`, `sklenice`, `pohar`, `dzban`, `dzban-s-napojem`, `konvice`, `pribor`, `noze`, `prkenko`, `hrnec`, `panev`, `kotlik`, `kosik`, `lahev`, `lahve`, `chleb`, `pecivo`, `jablko`, `jablka`, `hruska`, `pomeranc`, `banany`, `hrozny`, `bobule`, `ovoce`, `zelenina`, `maso`, `ryby`, `syr`, `vejce`, `vajicka`, `brambory`, `mrkev`, `cibule`, `cesnek`, `dyne`, `meloun`, `pytel-mouky`, `koreni`, `susene-byliny`, `zapalky`, `zapalovac`

**Drobnosti (43):** `krabice`, `krabice-otevrena`, `pytel`, `bedna`, `sud`, `kovova-bedna`, `prepravka`, `kanystr`, `sklenena-nadoba`, `keramicka-nadoba`, `hlinena-nadoba`, `kontejner-skladovaci`, `hodiny`, `vahy`, `zamek`, `notebook`, `pocitac`, `monitor`, `klavesnice`, `mys-pocitacova`, `telefon`, `tablet`, `fotoaparat`, `aktovka`, `batoh`, `krosna`, `kabelka`, `penezenka`, `bryle`, `hodinky`, `sluchatka`, `mapa`, `plakat`, `odpadky`, `papirky`, `plastove-obaly`, `lahev-pet`, `plechovka`, `nedopalky`, `rozbite-dlazdice`, `opustene-predmety`, `vlajka`, `banner`

**Světla (15):** `svicka`, `svicky`, `svicen`, `olejova-lampa`, `petrolejova-lampa`, `lucerna`, `plynova-lampa`, `kahan`, `kovarska-vyhen`, `neon`, `svetelna-trubice`, `poulicni-lampa`, `zahradni-lampa`, `svetelny-retez`, `pochoden`

**Nářadí a farma (22):** `lopata`, `ryc`, `hrabe`, `vidle`, `motyka`, `kosa`, `srp`, `sekera`, `kladivo`, `naradi-stojan`, `kompost`, `hromada-sena`, `balik-slamy`, `balik-sena`, `slama`, `krmitko`, `napajecka`, `vodni-zlab`, `vedro`, `konev`, `kolecko`, `zebrik`

**Táboření (31):** `stan`, `turisticky-stan`, `vojensky-stan`, `plachta`, `pristresek`, `spaci-pytel`, `karimatka`, `hamaka`, `varic`, `kempingova-lampa`, `baterka`, `celovka`, `kompas`, `gps`, `dalekohled`, `lahev-na-vodu`, `termoska`, `jidelni-nadoba`, `rybarsky-prut`, `rybarska-sit`, `past`, `skladaci-zidle`, `skladaci-stul`, `lano`, `karabina`, `nuz`, `multitool`, `lekarnicka`, `survival-box`, `prenosny-generator`, `solarni-nabijecka`

**Pobřeží (15):** `musle`, `musle-smes`, `snek-ulita`, `pisecny-hrad`, `slunecnik`, `platne-lehatko`, `osuska`, `plazovy-stan`, `zachranny-kruh`, `kotva`, `bojka`, `pristavni-pilire`, `rybarsky-kos`, `lodni-vrak`, `pristavni-jerab`

**Stavební díly (17):** `okno`, `okno-svitici`, `okno-rozbite`, `dvere`, `dvere-vyvracene`, `vrata`, `vrata-posuvna`, `komin`, `balkon`, `arkady`, `zabradli`, `zed`, `zidka`, `zed-prasklina`, `zed-zricena`, `strecha-propadla`, `strop-zriceny`

**Ploty a zábrany (23):** `plot`, `plot-kovovy`, `plot-kovany`, `plot-dratovy`, `pletivo`, `ohrada`, `ohradnik`, `plutek`, `brana`, `zavora`, `zabrana-mobilni`, `silnicni-zabrana`, `svodidla`, `betonova-zabrana`, `vojenska-bariera`, `pytle-s-piskem`, `barikada`, `ostnaty-drat`, `ziletkovy-drat`, `sloupek`, `kuzel`, `mrize`, `protivybuchova-bariera`

**Ulice a parky (45):** `lavicka`, `odpadkovy-kos`, `kontejner-odpad`, `postovni-schranka`, `telefonni-budka`, `verejne-hodiny`, `hydrant`, `parkovaci-automat`, `semafor`, `dopravni-znacka`, `znacka-stop`, `billboard`, `reklamni-stojan`, `informacni-tabule`, `vlajkovy-stozar`, `automat-napoje`, `automat-jizdenky`, `verejne-toalety`, `venkovni-sprcha`, `fontana`, `socha`, `postava-kamen`, `socha-andela`, `socha-rytire`, `socha-panovnika`, `pomnik`, `obelisk`, `pametni-deska`, `dekorativni-sloup`, `truhlik`, `pergola`, `zahradni-stul`, `zahradni-zidle`, `houpacka`, `prolezacka`, `piskoviste`, `skluzavka`, `zahradni-oblouk`, `zahradni-brana`, `obrubnik`, `kanalova-vpust`, `poklop`, `kanalizacni-roura`, `silnicni-znaceni`, `silnice`

**Mosty a tunely (8):** `most`, `most-dreveny`, `lavka`, `most-zriceny`, `nadjezd`, `tunel`, `podchod`, `metro`

**Domy a hospodářství (19):** `domek`, `chalupa`, `dum-opusteny`, `dum-vyhorely`, `dum-zatopeny`, `dum-zarostly`, `zricena-budova`, `kovarna`, `hostinec`, `staj`, `stodola`, `sypka`, `chlev`, `kurnik`, `kravin`, `silo`, `silazni-jama`, `garaz`, `sklad`

**Hrad a církev (15):** `cimburi`, `hradba`, `vez`, `strazni-vez`, `brana-hradni`, `basta`, `hrad`, `pevnost`, `zricenina`, `vez-zborena`, `kaple`, `kostel`, `klaster`, `radnice`, `trziste`

**Městské budovy (17):** `obchodni-centrum`, `supermarket`, `restaurace`, `hotel`, `nemocnice`, `skola`, `univerzita`, `tovarna`, `tovarna-znicena`, `cerpaci-stanice`, `parkovaci-dum`, `stadion`, `letiste`, `nadrazi`, `ruiny-mesta`, `vybombardovana-oblast`, `opustena-vesnice`

**Hřbitov a starověk (24):** `nahrobek`, `nahrobni-kamen`, `hrob`, `sarkofag`, `krypta`, `mauzoleum`, `hrobka`, `kriz-kamenny`, `kriz-dreveny`, `sloup`, `sloup-zlomeny`, `chram`, `ruiny-anticke`, `recka-socha`, `pyramida`, `pyramida-stupnova`, `sfinga`, `kamenny-kruh`, `dolmen`, `oltar`, `relief`, `freska`, `mozaika`, `napis-stary`

**Jeskyně a doly (18):** `jeskynni-tunel`, `jeskynni-chodba`, `jeskynni-sin`, `jeskynni-strop`, `skalni-komora`, `krapnikova-stena`, `podzemni-reka`, `ruda-zelezo`, `ruda-med`, `ruda-zlato`, `ruda-stribro`, `ruda-diamanty`, `dulni-koleje`, `dulni-vozik`, `dulni-vyztuha`, `dulni-vytah`, `krumpac`, `drevena-podpera`

**Skryté a ovládací (7):** `terminal`, `trezor`, `skrys`, `truhlice`, `zasuvka-stolu`, `ventil`, `ovladaci-panel`

**Silniční vozidla (14):** `kolo-auta`, `auto`, `auto-sportovni`, `dodavka`, `minibus`, `autobus`, `kamion`, `motocykl`, `skutr`, `jizdni-kolo`, `elektrokolo`, `ctyrkolka`, `tank`, `obrnene-vozidlo`

**Pracovní stroje (10):** `traktor`, `kombajn`, `buldozer`, `bagr`, `autojerab`, `vysokozdvizny-vozik`, `jerab-vezovy`, `pluh`, `seci-stroj`, `sklizec`

**Kolejová vozidla (2):** `tramvaj`, `metro-souprava`

**Letadla (13):** `letadlo-osobni`, `letadlo-dopravni`, `stihacka`, `bombarder`, `vrtulnik`, `vrtulnik-zachranny`, `vrtulnik-bily`, `vrtulnik-vojensky`, `dron`, `bezpilotni-letoun`, `vetron`, `balon`, `vzducholod`

**Lodě (13):** `lodka`, `kanoe`, `kajak`, `motorovy-clun`, `plachetnice`, `rybarska-lod`, `nakladni-lod`, `kontejnerova-lod`, `tanker`, `vyletni-lod`, `jachta`, `trajekt`, `letadlova-lod`

**Průmysl (39):** `generator`, `elektromotor`, `motor-spalovaci`, `turbina`, `cerpadlo`, `kompresor`, `potrubi`, `koleno-potrubi`, `priruba`, `nadrz`, `tlakova-nadoba`, `kotel`, `ventilator`, `vzduchotechnika`, `klimatizace`, `transformator`, `rozvadec`, `elektricky-panel`, `jistic`, `kabel`, `kabelovy-svazek`, `zasuvka`, `vypinac`, `elektromer`, `baterie`, `akumulator`, `solarni-panel`, `vetrna-turbina`, `dopravni-pas`, `robot-prumyslovy`, `cnc`, `soustruh`, `vrtacka`, `svarecka`, `prumyslova-pec`, `paletovy-regal`, `paleta`, `sud-chemie`, `skladovaci-nadrz`

**Zbraně a výstroj (17):** `mec`, `luk`, `kuse`, `kopi`, `ostep`, `stit`, `stit-kulaty`, `nabojnice`, `pouzdro-zbran`, `nocni-videni`, `takticka-svitilna`, `balisticka-vesta`, `vojenska-bedna`, `munice`, `radiostanice`, `radar`, `maskovaci-sit`

**Fantasy (24):** `plovouci-kameny`, `magicke-runy`, `runovy-kamen`, `obetni-kamen`, `kouzelna-kniha`, `grimoar`, `svitek`, `kouzelny-mec`, `artefakt`, `amulet`, `talisman`, `magicky-prsten`, `lahvicky`, `alchymie`, `magicka-fontana`, `letajici-ostrov`, `krystalova-jeskyne`, `draci-vejce`, `draci-kosti`, `socha-gryf`, `magicka-lucerna`, `duch`, `spektralni-objekt`, `fantom`

**Sci-fi (25):** `vesmirna-lod`, `kosmicka-stanice`, `pristavaci-modul`, `raketa`, `satelit`, `vesmirny-rover`, `exoskelet`, `laserova-vez`, `datovy-terminal`, `konzole`, `futuristicky-monitor`, `senzor`, `reaktor`, `energeticke-jadro`, `plazmova-baterie`, `generator-stitu`, `kryokomora`, `laborator`, `biologicka-nadrz`, `vzduchovy-uzaver`, `skafandr`, `kyslikova-nadrz`, `vzorky`, `mimozemska-vejce`, `mimozemske-hnizdo`

**Zvířata v lese (27):** `jelen`, `lan`, `kolouch`, `srnec`, `srna`, `danek`, `muflon`, `divoke-prase`, `sele`, `liska`, `vlk`, `rys`, `medved`, `jezevec`, `kuna`, `lasice`, `tchor`, `vydra`, `bobr`, `zajic`, `kralik`, `veverka`, `jezek`, `mys`, `hrabos`, `plch`, `netopyr`

**Zvířata v horách a na stepi (28):** `kamzik`, `kozorozec`, `kozel-horsky`, `ovce-tlustoroha`, `svist`, `puma`, `snezny-leopard`, `yak`, `horsky-zajic`, `lev`, `lvice`, `tygr`, `leopard`, `gepard`, `slon`, `zirafa`, `zebra`, `nosorozec`, `hroch`, `tapir`, `hyena`, `sakal`, `buvol`, `bizon`, `velbloud`, `velbloud-dvouhrby`, `lama`, `alpaka`

**Opice, vačnatci a pandy (8):** `opice`, `gorila`, `simpanz`, `orangutan`, `panda`, `koala`, `lenochod`, `klokan`

**Zvířata na farmě (20):** `pes`, `ovcak`, `jezevcik`, `kocka`, `kocka-cerna`, `kun`, `kun-bily`, `ponik`, `osel`, `krava`, `byk`, `tele`, `koza`, `prase`, `slepice`, `kohout`, `kure`, `kachna`, `husa`, `krocan`

**Ptáci (35):** `holub`, `krepelka`, `orel`, `jestrab`, `kane`, `sokol`, `sova`, `vyr`, `havran`, `vrana`, `straka`, `sojka`, `datel`, `strakapoud`, `zluna`, `sykora`, `modrinka`, `kos`, `drozd`, `cervenka`, `spacek`, `jiricka`, `rorys`, `bazant`, `koroptev`, `labut`, `volavka`, `cap`, `lednacek`, `pelikan`, `tucnak`, `plamenak`, `papousek`, `papousek-zeleny`, `kolibrik`

**Plazi a obojživelníci (19):** `uzovka`, `zmije`, `kobra`, `krajta`, `hroznys`, `jesterka`, `gekon`, `chameleon`, `leguan`, `varan`, `zelva`, `aligator`, `krokodyl`, `zaba`, `ropucha`, `rosnicka`, `mlok`, `mlok-skvrnity`, `axolotl`

**Ryby (25):** `kapr`, `stika`, `candat`, `sumec`, `pstruh`, `pstruh-duhovy`, `losos`, `okoun`, `lin`, `plotice`, `cejn`, `uhor`, `jeseter`, `tunak`, `treska`, `zralok`, `rejnok`, `manta`, `mecoun`, `klaun`, `murena`, `pirana`, `delfin`, `kosatka`, `velryba`

**Mořští tvorové (18):** `tulen`, `lachtan`, `mroz`, `chobotnice`, `olihen`, `sepie`, `meduza`, `morsky-konik`, `krab`, `humr`, `langusta`, `rak`, `kreveta`, `hvezdice`, `morsky-jezek`, `morska-okurka`, `koralovy-polyp`, `morska-zelva`

**Hmyz a drobní bezobratlí (57):** `motyl`, `motyl-modry`, `belasek`, `otakarek`, `mura`, `vcela`, `cmelak`, `vosa`, `srsen`, `moucha`, `komar`, `vazka`, `sidelko`, `jepice`, `svetluska`, `sarance`, `kobylka`, `mravenec`, `mravenec-cerny`, `brouk`, `strevlik`, `mandelinka`, `slunecko`, `chrobak`, `zlatohlavek`, `nosorozik`, `rohac`, `svab`, `cvrcek`, `stenice`, `blecha`, `ves`, `termit`, `stinka`, `mnohonozka`, `stonozka`, `pavouk`, `tarantule`, `stir`, `stir-cerny`, `kliste`, `roztoc`, `snek`, `hlemyzd-pasko`, `slimak`, `zizala`, `pijavice`, `housenka`, `kukla`, `larva`, `cerv`, `hejno-much`, `hmyz-na-kvetu`, `hmyz-na-listu`, `hmyz-na-kmeni`, `hmyz-na-hladine`, `bruslarka`

**Kosti a pozůstatky (27):** `lebka-lidska`, `lebka-zvirete`, `lebka-jelena`, `lebka-vlka`, `lebka-medveda`, `lebka-kone`, `lebka-skotu`, `lebka-ptaci`, `kostra-hada`, `zebra-kosti`, `pater`, `kosti`, `kosti-koncetiny`, `kostra-cloveka`, `kostra-zvirete`, `rohy`, `parohy`, `kly`, `zuby`, `kozesina`, `peri`, `ptaci-hnizdo`, `hnizdo-velke`, `skorapky`, `trus`, `mrsina`, `mrsina-rozlozena`

**Hnízda a úkryty (13):** `mraveniste`, `termitiste`, `krtinec`, `vosi-hnizdo`, `vceli-ul`, `vceli-hnizdo`, `pavucina`, `pavuci-kokon`, `nora`, `doupe`, `brloh`, `hlemyzd`, `krunyr-kraba`

**Lidé (37):** `muz`, `zena`, `dite`, `divka`, `dospivajici`, `stary-muz`, `stara-zena`, `kovar`, `farmar`, `lovec`, `rybar`, `policista`, `lekar`, `zdravotnik`, `mechanik`, `delnik`, `vedec`, `pilot`, `kapitan-letadla`, `namornik`, `poutnik`, `mag`, `knez`, `mnich`, `zebrak`, `zlodej`, `rytir`, `strazny`, `vojak`, `hasic`, `slechtic`, `kral`, `kralovna`, `princezna`, `kosmonaut`, `potapec`, `robotnik-v-ochrannem-obleku`

**Hlava a tělo (8):** `hlava`, `hlava-zeny`, `hlava-jizva`, `hlava-pihy`, `hlava-vousy`, `ruka`, `chodidlo`, `tetovana-postava`

**Oblečení (21):** `tricko`, `kosile`, `mikina`, `svetr`, `bunda`, `kabat`, `plast`, `tunika`, `saty`, `plesove-saty`, `sukne`, `kalhoty`, `kratasy`, `leginy`, `uniforma`, `pracovni-odev`, `vojenska-uniforma`, `zimni-obleceni`, `plastenka`, `ochranny-oblek`, `saty-krale`

**Obuv (10):** `kotnikove-boty`, `vysoke-boty`, `kozene-boty`, `holinky`, `tenisky`, `sandaly`, `pantofle`, `lyzarske-boty`, `pracovni-obuv`, `rytirske-boty`

**Zbroj a ochrana (13):** `kozena-zbroj`, `krouzkova-zbroj`, `platova-zbroj`, `helma`, `prilba`, `rukavice`, `natepniky`, `chranice-kolen`, `chranice-ramen`, `plynova-maska`, `ochranne-bryle`, `respirator`, `takticka-vesta`

**Doplňky (19):** `opasek`, `pouzdro`, `taska`, `sala`, `satek`, `klobouk`, `slameny-klobouk`, `kloboucek-maga`, `cepice`, `ksiltovka`, `koruna`, `diadem`, `nahrdelnik`, `nausnice`, `prsten`, `naramek`, `slunecni-bryle`, `kravata`, `zastera`

**Plodiny a záhony (14):** `kukurice`, `repka`, `brambory-rostlina`, `cukrova-repa`, `dyne-rostlina`, `zeli-rostlina`, `salat-rostlina`, `mrkev-rostlina`, `zahon`, `radek-zeleniny`, `vinna-reva`, `vinice`, `chmel`, `chmelnice`

**Popínavé rostliny (13):** `popinava-rostlina`, `brectan-na-zdi`, `popinava-ruze`, `popinavy-ker`, `visici-liany`, `liany-s-kvety`, `pobrezni-liany`, `liana-kolem`, `strom-popinavy`, `strom-s-lianami`, `strom-s-dutinou`, `strom-s-hnizdem`, `dutina`

**Stopy v terénu (6):** `stopy-lidske`, `stopy-bose`, `stopy-tlap`, `stopy-kopyt`, `zvireci-stezka`, `koleje-v-blate`

**Poškozené věci (3):** `roztrhana-latka`, `rozbita-elektronika`, `hromada-trosek`

**Krajiny (27):** `louka` Louka, `listnaty-les` Listnatý les, `jehlicnaty-les` Jehličnatý les, `brezovy-haj` Březový háj, `tajga` Tajga, `tundra` Tundra, `prales` Tropický prales, `bambusovy-les` Bambusový les, `mangrovy` Mangrovy, `poust` Poušť, `savana` Savana, `step` Step, `vresoviste` Vřesoviště, `horska-louka` Horská louka, `hory` Hory, `bazina` Bažina, `breh-reky` Břeh řeky, `plaz` Pláž, `stredomori` Středomoří, `sopka` Sopečná krajina, `koralovy-utes` Korálový útes (pod vodou), `jeskyne` Jeskyně, `fantasy-les` Kouzelný les, `temny-les` Temný prokletý les, `mimozemska` Mimozemská krajina, `park` Park, `pole` Pšeničné pole

## Celý seznam

### Tráva a nízká vegetace

| Kde | Položky |
|---|---|
| Hotová věc | **trava**: Krátké zelené stéblo, Dlouhé zelené stéblo, Široké stéblo, Zakřivené stéblo, Zkroucené stéblo, Malý řídký trs, Hustý trs, Vysoký trs, Nízký trs, Divoký nepravidelný trs, Přerostlý trs, Trs luční trávy, Vysoká tráva<br>**kostrava**: Tenké jemné stéblo, Úzké stéblo, Okrasný trs, Kostřava<br>**trava (state trampled)**: Poléhavé stéblo, Zlomené stéblo, Pošlapaná tráva<br>**trava (state dry)**: Suché stéblo, Žluté stéblo, Suchý trs<br>**trava (state dead)**: Hnědé stéblo<br>**trava (state frost)**: Namrzlé stéblo, Zmrzlá tráva<br>**trava (state wet)**: Mokré stéblo, Stéblo s rosou<br>**ovsik**: Stéblo se semenným klasem, Ovsík<br>**trava (state snow)**: Stéblo pokryté sněhem, Tráva pod sněhem<br>**tomka**: Trs lesní trávy, Tomka<br>**horska-trava**: Trs horské trávy, Vysokohorské trávy<br>**ostrice**: Trs mokřadní trávy, Ostřice<br>**trtina**: Trs pobřežní trávy, Třtina<br>**stepni-trava**: Trs stepní trávy, Suchomilné trávy<br>**poustni-trava**: Trs pouštní trávy<br>**lipnice**: Lipnice<br>**jilek**: Jílek<br>**psarka**: Psárka<br>**sverep**: Sveřep<br>**medynek**: Medyněk<br>**bezkolenec**: Bezkolenec<br>**smelek**: Smělek<br>**rakos**: Rákos<br>**orobinec**: Orobinec<br>**pampova-trava**: Pampová tráva<br>**trava (state burnt)**: Spálená tráva |
| Krajina | **louka**: Luční porost, Hustá louka, Travnatý svah, Travnatá mez, Tráva s pampeliškami, Tráva s drobnými květy, Tráva s plevelem<br>**louka (density 0.4)**: Řídká louka<br>**louka (clear 6)**: Travnatá mýtina<br>**park**: Posekaná tráva |
| Povrch | **grass**: Travní koberec |
| Díl scény | **path**: Travnatý okraj cesty |

### Byliny, květiny a drobné rostliny

| Kde | Položky |
|---|---|
| Hotová věc | **sedmikraska**: Sedmikráska<br>**pampeliska**: Pampeliška<br>**vlci-mak**: Vlčí mák, Rozkvetlá rostlina<br>**chrpa**: Chrpa<br>**kopretina**: Kopretina<br>**zvonek**: Zvonek<br>**jetel**: Jetel<br>**bodlak**: Bodlák<br>**pryskyrnik**: Pryskyřník<br>**stovik**: Šťovík<br>**rebricek**: Řebříček<br>**trezalka**: Třezalka<br>**cekanka**: Čekanka<br>**materidouska**: Mateřídouška<br>**kokoska**: Kokoška<br>**vikev**: Vikev<br>**slez**: Sléz<br>**divizna**: Divizna<br>**svazenka**: Svazenka<br>**jitrocel**: Jitrocel<br>**kapradina**: Kapradina<br>**plavun**: Plavuň<br>**kapradina-mala**: Mechová kapradina<br>**stavel**: Šťavel<br>**sasanka**: Sasanka<br>**konvalinka**: Konvalinka<br>**plicnik**: Plicník<br>**lesni-jahodnik**: Lesní jahodník<br>**brusinka**: Brusinka<br>**boruvka**: Borůvka<br>**vres**: Vřes<br>**prvosenka**: Prvosenka<br>**kopytnik**: Kopytník<br>**tomka**: Lesní tráva<br>**mata**: Máta<br>**medunka**: Meduňka<br>**levandule**: Levandule<br>**rozmaryn**: Rozmarýn<br>**salvej**: Šalvěj<br>**bazalka**: Bazalka<br>**tymian**: Tymián<br>**oregano**: Oregano<br>**hermanek**: Heřmánek<br>**kopriva**: Kopřiva<br>**pelynek**: Pelyněk<br>**kozlik**: Kozlík<br>**kostival**: Kostival<br>**bez-cerny**: Bez černý<br>**vlci-mak (state green)**: Zelená rostlina bez květu<br>**vlci-mak (state buds)**: Rostlina s poupaty<br>**pampeliska-odkvetla**: Odkvetlá rostlina<br>**vlci-mak (state dead)**: Uschlá rostlina<br>**vlci-mak (state broken)**: Zlomená rostlina<br>**vlci-mak (state seeds)**: Rostlina se semeny<br>**vlci-mak (state wet)**: Rostlina pokrytá rosou, Rostlina po dešti<br>**vlci-mak (state snow)**: Rostlina pod sněhem |
| Krajina | **listnaty-les**: Lesní byliny |

### Keře a hustá vegetace

| Kde | Položky |
|---|---|
| Hotová věc | **ker**: Malý listnatý keř, Velký listnatý keř, Hustý keř, Rozložitý keř, Divoký keř, Opadavý keř, Bažinný keř<br>**ker-ridky**: Řídký keř<br>**zimostraz**: Kulovitý keř, Ořezaný keř, Stálezelený keř, Zimostráz<br>**ker-trnity**: Trnitý keř<br>**ker (state dry)**: Suchý keř<br>**ker (state dead)**: Uschlý keř<br>**kosodrevina**: Jehličnatý keř<br>**rybiz**: Bobulovitý keř, Rybíz<br>**rododendron**: Kvetoucí keř, Rododendron<br>**angrest**: Ovocný keř, Angrešt<br>**ker-poustni**: Pouštní keř<br>**ker-horsky**: Horský keř<br>**bez-cerny**: Bez černý<br>**liska-ker**: Líska<br>**sipek**: Šípek<br>**hloh**: Hloh<br>**trnka**: Trnka<br>**jalovec**: Jalovec<br>**boruvka**: Borůvčí<br>**brusinka**: Brusinka<br>**rakytnik**: Rakytník<br>**malinik**: Maliník<br>**ostruzinik**: Ostružiník<br>**vres**: Vřes<br>**hortenzie**: Hortenzie<br>**tavolnik**: Tavolník<br>**popinavy-ker**: Popínavý keř |

### Stromy

| Kde | Položky |
|---|---|
| Hotová věc | **dub**: Dub letní, Koruna, Listová koruna<br>**dub-zimni**: Dub zimní<br>**buk**: Buk lesní<br>**briza**: Bříza bělokorá<br>**javor-mlec**: Javor mléč<br>**javor-klen**: Javor klen<br>**javor-babyka**: Javor babyka<br>**lipa**: Lípa<br>**jasan**: Jasan<br>**jilm**: Jilm<br>**olse**: Olše<br>**topol**: Topol<br>**vrba**: Vrba<br>**osika**: Osika<br>**habr**: Habr<br>**kastan**: Kaštan<br>**oresak**: Ořešák<br>**akat**: Akát<br>**jerab**: Jeřáb<br>**tresen**: Třešeň<br>**jablon**: Jabloň<br>**hrusen**: Hrušeň<br>**svestka**: Švestka<br>**smrk**: Smrk, Jehličnatá koruna<br>**jedle**: Jedle<br>**borovice**: Borovice lesní<br>**borovice-cerna**: Borovice černá<br>**modrin**: Modřín<br>**tis**: Tis<br>**cedr**: Cedr<br>**sekvoje**: Sekvoje<br>**cypris**: Cypřiš<br>**jalovec**: Jalovec<br>**dub (state dead)**: Mrtvý strom<br>**dub (state dry)**: Suchý strom<br>**vyvrat**: Vyvrácený strom, Vývrat s kořeny<br>**dub (state broken)**: Zlomený strom, Strom poškozený bleskem<br>**kmen-duty**: Dutý strom<br>**dub (state burnt)**: Ohořelý strom<br>**dub (state fallen)**: Pokácený strom<br>**dub (state moss)**: Strom s mechem<br>**dub (state lichen)**: Strom s lišejníky<br>**smrk (state snow)**: Strom pokrytý sněhem<br>**kmen**: Kmen<br>**koreny**: Kořenový systém, Povrchové kořeny<br>**parez**: Pařez<br>**vetev**: Větev, Silná větev, Tenká větev, Suchá větev<br>**vetev-zelena**: Odlomená koruna<br>**spadane-listi**: Listy jednotlivě<br>**spadane-jehlici**: Jehličí jednotlivě<br>**kura**: Kůra, Kůra odloupnutá<br>**strom-popinavy**: Strom s popínavými rostlinami<br>**strom-s-lianami**: Strom s visícími liánami<br>**strom-s-dutinou**: Strom s dutinou<br>**strom-s-hnizdem**: Strom s hnízdem<br>**dutina**: Dutina |

### Kameny, skály a geologické objekty

| Kde | Položky |
|---|---|
| Hotová věc | **oblazky**: Drobné oblázky, Hladké oblázky, Kulaté kameny, Říční kamínky, Mořské oblázky<br>**sterk**: Ostré kamínky, Štěrkové kameny<br>**plochy-kamen**: Ploché kameny, Plochý balvan<br>**bile-kameny**: Bílé kameny<br>**cerne-kameny**: Černé kameny<br>**krystal-skala**: Barevné minerální kameny<br>**kremen**: Křemenné úlomky, Křemen<br>**balvan-kulaty**: Kulatý balvan<br>**balvan-hranaty**: Hranatý balvan, Rozpraskaný balvan<br>**balvan**: Erodovaný balvan<br>**rula**: Zvlněný kámen, Rula<br>**lava-kamen**: Porézní kámen, Sopečná hornina<br>**balvan (state moss)**: Mechem porostlý kámen<br>**balvan (state lichen)**: Lišejníkem porostlý kámen<br>**balvan (state wet)**: Mokrá skála<br>**balvan (state snow)**: Zasněžená skála<br>**skalni-stena**: Skalní stěna, Skalní útes, Skalní hřeben, Skalní masiv<br>**skalni-previs**: Skalní převis<br>**skalni-oblouk**: Skalní oblouk<br>**skalni-vez**: Skalní věž<br>**skalni-sloup**: Skalní sloup<br>**sut**: Skalní sesuv, Suťové pole<br>**balvanove-pole**: Balvanové pole<br>**zula**: Žula<br>**piskovec**: Pískovec<br>**vapenec**: Vápenec<br>**bridlice**: Břidlice<br>**cedic**: Čedič<br>**mramor**: Mramor<br>**kremenec**: Křemenec<br>**slepenec**: Slepenec<br>**travertin**: Travertin<br>**obsidian**: Obsidián<br>**koralovy-kamen**: Koralový kámen |
| Krajina | **jeskyne**: Skalní jeskyně |
| Karta s postupem | **proceduralni-svet**: Skalní soutěska, Skalní průrva, Skalní amfiteátr |

### Půda, písek a povrchy terénu

| Kde | Položky |
|---|---|
| Hotová věc | **stopy-bose (#a88a5c)**: Písečné stopy |
| Povrch | **soil (#4a3a2a)**: Černozem, Humus, Ornice, Rašelina<br>**soil (#7a5c3c)**: Hnědá půda<br>**litter (#97805a)**: Lesní půda<br>**soil (#9a6a44)**: Jílovitá půda<br>**sand (#b89a6a)**: Písčitá půda<br>**gravel (#8f8a80)**: Kamenitá půda, Štěrkovitá půda, Štěrk, Drcený kámen, Kamenná drť<br>**soil (#a08560)**: Suchá půda<br>**cracked (#b8955a)**: Praskající půda, Vyschlé bahno<br>**mud (#5f5238)**: Mokrá půda, Bahnitá půda, Bláto, Bahno<br>**soil (#8d8f92)**: Zmrzlá půda, Zmrzlé bahno<br>**snow (#eef2f6)**: Zasněžená půda, Sníh<br>**soil (#6b6865)**: Popelová půda, Popel, Sopečný prach<br>**sand (#d9b57c)**: Jemný písek, Hrubý písek, Suchý písek, Pobřežní písek, Pouštní písek, Písečné vlny<br>**sand (#efe6d4)**: Bílý písek, Sůl<br>**sand (#d8aa55)**: Zlatý písek, Žlutý písek<br>**sand (#b5613a)**: Červený písek<br>**sand (#38363a)**: Černý vulkanický písek<br>**sand (#9c8159)**: Mokrý písek<br>**gravel (#2e2d2f)**: Uhlí<br>**ice (#a8d0e0)**: Led<br>**snow (#b9c0c4)**: Rozbředlý sníh |
| Díl scény | **terrain**: Duny, Písečné hřebeny |

### Mechy, lišejníky, houby a lesní podrost

| Kde | Položky |
|---|---|
| Hotová věc | **mech**: Zelený mech<br>**mech (state dry)**: Suchý mech<br>**balvan (state moss)**: Mech na kameni<br>**kmen (state moss)**: Mech na kmeni<br>**parez (state moss)**: Mech na pařezu<br>**lisejnik**: Lišejník šedý, Lišejník žlutý, Lišejník zelený<br>**houby-drobne**: Drobné lesní houby, Houbové kolonie<br>**hrib**: Hřib<br>**kozak**: Kozák<br>**kremenac**: Křemenáč<br>**muchomurka**: Muchomůrka<br>**bedla**: Bedla<br>**liska-houba**: Liška<br>**krehutka**: Křehutka<br>**holubinka**: Holubinka<br>**choros**: Choroš, Dřevokazné houby<br>**spadane-jehlici**: Spadané jehličí<br>**spadane-listi**: Spadané listí<br>**klacky**: Lesní větvičky<br>**kura**: Kůra<br>**zaludy**: Žaludy<br>**bukvice**: Bukvice<br>**siska**: Šišky<br>**kastany**: Kaštany<br>**orechy**: Ořechy |
| Povrch | **moss (#6f8a45)**: Hustý mechový koberec<br>**moss (#8a9184)**: Plísně |

### Voda a vodní prostředí

| Kde | Položky |
|---|---|
| Hotová věc | **rasy**: Mořské řasy<br>**chaluha**: Chaluhy<br>**vodni-trava**: Vodní rostliny<br>**leknin**: Lekníny<br>**okrehek**: Okřehek<br>**vodni-mech**: Vodní mech<br>**naplavene-drevo**: Potopené kmeny<br>**koral**: Korály<br>**lodni-vrak**: Potopené objekty<br>**musle-smes**: Mušle<br>**fontana**: Fontána |
| Krajina | **breh-reky**: Řeka, Potok, Rákos<br>**bazina**: Bažina, Mokřad<br>**koralovy-utes**: Korálový útes, Podvodní skály |
| Jev v pohybu | **termalni-pramen**: Termální pramen<br>**vodni-kruhy**: Vodní kruhy<br>**proud-vody**: Proud vody<br>**vodopad**: Vodopád<br>**kaskada**: Kaskáda<br>**pereje**: Peřeje<br>**virivka**: Vířivka<br>**podvodni-proud**: Podvodní proud<br>**bubliny**: Bubliny<br>**kapajici-voda**: Kapající voda |
| Povrch | **sand**: Písečné dno<br>**gravel**: Kamenité dno<br>**mud**: Bahnité dno |
| Díl scény | **water**: Oceán, Moře, Jezero, Rybník, Horské jezero, Laguna, Podzemní jezero, Ledovcové jezero, Zatopený lom, Klidná vodní hladina, Vlnící se hladina, Malé vlny, Velké vlny, Oceánské vlny, Pěna na hladině<br>**smoke**: Vodní mlha |
| Herní systém | **effects**: Vodní tříšť, Vodní kapky, Šplouchnutí<br>**weather**: Mokrá plocha, Kaluž |

### Vodní rostliny a pobřežní vegetace

| Kde | Položky |
|---|---|
| Hotová věc | **leknin**: Leknín – list, Leknín – květ<br>**leknin (state buds)**: Leknín – poupě<br>**koreny**: Leknín – kořen<br>**rakos**: Rákos – jednotlivý, Rákos – trs<br>**orobinec**: Orobinec<br>**vodni-trava**: Vodní tráva<br>**vodni-mech**: Vodní mech<br>**okrehek**: Okřehek<br>**stulik**: Stulík<br>**kosatec-zluty**: Kosatec žlutý<br>**puskvorec**: Puškvorec<br>**blatouch**: Blatouch<br>**ostrice**: Pobřežní ostřice<br>**morska-trava**: Mořská tráva<br>**chaluha**: Chaluhy<br>**kelp**: Kelp<br>**rasy**: Mořské řasy<br>**koral-vejir**: Korálové rostliny<br>**mangrovove-koreny**: Mangrovové kořeny<br>**plovouci-rostlina**: Plovoucí rostliny<br>**rakytnik**: Pobřežní keře<br>**olse**: Pobřežní stromy<br>**naplavene-drevo**: Naplavené větve<br>**pobrezni-liany**: Pobřežní liány |

### Zvířata a volně žijící živočichové

| Kde | Položky |
|---|---|
| Hotová věc | **jelen**: Jelen<br>**lan**: Laň<br>**kolouch**: Kolouch<br>**srnec**: Srnec<br>**srna**: Srna<br>**danek**: Daněk<br>**muflon**: Muflon<br>**divoke-prase**: Divoké prase<br>**sele**: Prasečí selata<br>**liska**: Liška<br>**vlk**: Vlk<br>**rys**: Rys<br>**medved**: Medvěd<br>**jezevec**: Jezevec<br>**kuna**: Kuna<br>**lasice**: Lasice<br>**tchor**: Tchoř<br>**vydra**: Vydra<br>**bobr**: Bobr<br>**zajic**: Zajíc<br>**kralik**: Králík<br>**veverka**: Veverka<br>**jezek**: Ježek<br>**mys-pocitacova**: Myš<br>**hrabos**: Hraboš<br>**plch**: Plch<br>**netopyr**: Netopýr<br>**kamzik**: Kamzík<br>**kozorozec**: Kozorožec<br>**svist**: Svišť<br>**kozel-horsky**: Kozel horský<br>**ovce-tlustoroha**: Ovce tlustorohá<br>**puma**: Puma<br>**snezny-leopard**: Sněžný leopard<br>**yak**: Yak<br>**horsky-zajic**: Horský zajíc<br>**lev**: Lev<br>**tygr**: Tygr<br>**leopard**: Leopard<br>**gepard**: Gepard<br>**slon**: Slon<br>**zirafa**: Žirafa<br>**zebra**: Zebra<br>**nosorozec**: Nosorožec<br>**hroch**: Hroch<br>**krokodyl**: Krokodýl<br>**opice**: Opice<br>**gorila**: Gorila<br>**simpanz**: Šimpanz<br>**orangutan**: Orangutan<br>**panda**: Panda<br>**klokan**: Klokan<br>**koala**: Koala<br>**lenochod**: Lenochod<br>**tapir**: Tapír<br>**hyena**: Hyena<br>**sakal**: Šakal<br>**buvol**: Buvol<br>**bizon**: Bizon<br>**velbloud**: Velbloud<br>**lama**: Lama<br>**alpaka**: Alpaka<br>**pes**: Pes<br>**kocka**: Kočka<br>**kun**: Kůň<br>**ponik**: Poník<br>**osel**: Osel<br>**krava**: Kráva<br>**byk**: Býk<br>**tele**: Tele<br>**koza**: Koza<br>**prase**: Prase<br>**slepice**: Slepice<br>**kohout**: Kohout<br>**husa**: Husa, Husy<br>**krocan**: Krůta<br>**holub**: Holub<br>**krepelka**: Křepelka<br>**jestrab**: Jestřáb<br>**kane**: Káně<br>**sokol**: Sokol<br>**vyr**: Výr<br>**havran**: Havran<br>**straka**: Straka<br>**sojka**: Sojka<br>**zluna**: Žluna<br>**kos**: Kos<br>**drozd**: Drozd<br>**cervenka**: Červenka<br>**jiricka**: Jiřička<br>**rorys**: Rorýs<br>**spacek**: Špaček<br>**bazant**: Bažant<br>**koroptev**: Koroptev<br>**labut**: Labuť<br>**volavka**: Volavka<br>**lednacek**: Ledňáček<br>**pelikan**: Pelikán<br>**tucnak**: Tučňák<br>**plamenak**: Plameňák<br>**kolibrik**: Kolibřík<br>**uzovka**: Užovka<br>**zmije**: Zmije<br>**kobra**: Kobra<br>**krajta**: Krajta<br>**hroznys**: Hroznýš<br>**jesterka**: Ještěrka<br>**gekon**: Gekon<br>**chameleon**: Chameleon<br>**leguan**: Leguán<br>**varan**: Varan<br>**zelva**: Želva<br>**aligator**: Aligátor<br>**zaba**: Žába<br>**ropucha**: Ropucha<br>**rosnicka**: Rosnička<br>**mlok**: Mlok<br>**mlok-skvrnity**: Salamandr, Mlok skvrnitý<br>**axolotl**: Axolotl<br>**kapr**: Kapr<br>**stika**: Štika<br>**candat**: Candát<br>**sumec**: Sumec<br>**pstruh**: Pstruh<br>**losos**: Losos<br>**okoun**: Okoun<br>**lin**: Lín<br>**plotice**: Plotice<br>**cejn**: Cejn<br>**uhor**: Úhoř<br>**jeseter**: Jeseter<br>**tunak**: Tuňák<br>**treska**: Treska<br>**zralok**: Žralok<br>**rejnok**: Rejnok<br>**mecoun**: Mečoun<br>**klaun**: Klaun očkatý<br>**murena**: Muréna<br>**pirana**: Piraňa<br>**pstruh-duhovy**: Pstruh duhový<br>**delfin**: Delfín<br>**velryba**: Velryba<br>**kosatka**: Kosatka<br>**tulen**: Tuleň<br>**lachtan**: Lachtan<br>**mroz**: Mrož<br>**chobotnice**: Chobotnice<br>**olihen**: Oliheň<br>**sepie**: Sépie<br>**meduza**: Medúza<br>**morsky-konik**: Mořský koník<br>**krab**: Krab<br>**humr**: Humr<br>**langusta**: Langusta<br>**kreveta**: Kreveta<br>**hvezdice**: Hvězdice<br>**morsky-jezek**: Mořský ježek<br>**morska-okurka**: Mořská okurka<br>**koralovy-polyp**: Korálový polyp<br>**morska-zelva**: Mořská želva<br>**kachna**: Kachna<br>**orel**: Orel<br>**sova**: Sova<br>**vrana**: Vrána<br>**datel**: Datel<br>**sykora**: Sýkora<br>**cap**: Čáp<br>**papousek**: Papoušek |
| Díl scény | **boids**: Vlaštovka, Racek, Sardinka |
| Vynecháno | **úloha (modelu)**: Ovce, Beran |

### Hmyz a drobní bezobratlí

| Kde | Položky |
|---|---|
| Hotová věc | **motyl**: Motýl<br>**mura**: Můra<br>**vcela**: Včela<br>**cmelak**: Čmelák<br>**vosa**: Vosa<br>**srsen**: Sršeň<br>**moucha**: Moucha<br>**komar**: Komár<br>**vazka**: Vážka<br>**jepice**: Jepice<br>**svetluska**: Světluška<br>**sarance**: Saranče<br>**kobylka**: Kobylka<br>**mravenec**: Mravenec<br>**brouk**: Brouk<br>**strevlik**: Střevlík<br>**mandelinka**: Mandelinka<br>**slunecko**: Slunéčko sedmitečné<br>**chrobak**: Chrobák<br>**nosorozik**: Nosorožík<br>**rohac**: Roháč<br>**svab**: Šváb<br>**cvrcek**: Cvrček<br>**stenice**: Štěnice<br>**blecha**: Blecha<br>**ves**: Veš<br>**termit**: Termit<br>**stinka**: Stínka<br>**mnohonozka**: Mnohonožka<br>**stonozka**: Stonožka<br>**pavouk**: Pavouk<br>**tarantule**: Tarantule<br>**stir**: Štír<br>**kliste**: Klíště<br>**roztoc**: Roztoč<br>**snek**: Šnek<br>**slimak**: Slimák<br>**zizala**: Žížala<br>**pijavice**: Pijavice<br>**housenka**: Housenka<br>**kukla**: Kukla<br>**larva**: Larva, Hmyzí larvy v půdě<br>**cerv**: Červ<br>**hmyz-na-listu**: Hmyz na listu<br>**hmyz-na-kmeni**: Hmyz na kmeni<br>**hmyz-na-kvetu**: Hmyz na květu<br>**hmyz-na-hladine**: Hmyz na hladině<br>**vcela (pose fly)**: Hmyz v letu<br>**hejno-much**: Hmyzí roj<br>**mraveniste**: Mraveniště<br>**vosi-hnizdo**: Vosí hnízdo<br>**vceli-ul**: Včelí úl<br>**pavucina**: Pavučina<br>**pavuci-kokon**: Pavoučí kokon |

### Kostry, lebky a organické pozůstatky

| Kde | Položky |
|---|---|
| Hotová věc | **lebka-lidska**: Lidská lebka<br>**lebka-zvirete**: Zvířecí lebka<br>**lebka-jelena**: Jelení lebka<br>**lebka-vlka**: Lebka vlka<br>**lebka-medveda**: Lebka medvěda<br>**lebka-kone**: Lebka koně<br>**lebka-skotu**: Lebka skotu<br>**lebka-ptaci**: Ptačí lebka<br>**kostra-hada**: Hadí kostra<br>**zebra-kosti**: Žebra<br>**pater**: Páteř<br>**kosti-koncetiny**: Končetiny<br>**kosti**: Jednotlivé kosti<br>**kostra-cloveka**: Kompletní lidská kostra<br>**kostra-zvirete**: Kompletní zvířecí kostra<br>**rohy**: Zvířecí rohy<br>**parohy**: Parohy<br>**kly**: Kly<br>**zuby**: Zuby<br>**kozesina**: Zvířecí kožešina<br>**peri**: Peří<br>**ptaci-hnizdo**: Hnízdo<br>**vejce**: Vejce<br>**skorapky**: Rozbité skořápky<br>**trus**: Zvířecí trus<br>**mrsina**: Mršina<br>**mrsina-rozlozena**: Rozložené organické pozůstatky |

### Dřevo, větve a přírodní organické objekty

| Kde | Položky |
|---|---|
| Hotová věc | **vyvrat**: Celý padlý strom<br>**dub (state fallen)**: Čerstvě pokácený strom<br>**kmen (state old)**: Starý padlý strom, Rozpadlý kmen<br>**kmen (state broken)**: Rozlomený kmen<br>**kmen-duty**: Dutý kmen<br>**naplavene-drevo**: Naplavené dřevo<br>**vetev**: Suchá větev<br>**vetev-zelena**: Zelená větev<br>**hromada-vetvi**: Větvový svazek, Hromada větví<br>**klacky**: Tenké klacíky<br>**kmen**: Silné klády<br>**polena**: Polena<br>**stipane-drevo**: Naštípané dřevo<br>**triska**: Dřevěné třísky<br>**drevena-drt**: Piliny, Dřevěná drť<br>**kura**: Kůra, Odpadlá kůra<br>**koreny**: Kořenové systémy, Odhalené kořeny<br>**parez**: Pařez<br>**parez-stary**: Starý pařez, Rozpadlý pařez<br>**siska**: Šiška smrková<br>**siska-borova**: Šiška borovicová<br>**zaludy**: Žalud<br>**bukvice**: Bukvice<br>**kastany**: Kaštan<br>**orechy**: Ořech<br>**kokos**: Kokos<br>**spadane-listi**: Suché listy, Spadané listí<br>**hromada-listi**: Hromada listí |

### Architektura a stavební objekty

| Kde | Položky |
|---|---|
| Hotová věc | **hrad**: Středověký hrad<br>**pevnost**: Pevnost<br>**vez**: Kamenná věž<br>**strazni-vez**: Strážní věž<br>**hradba**: Hradby<br>**brana-hradni**: Brána<br>**basta**: Bašta<br>**zricenina**: Zřícenina<br>**chalupa**: Vesnická usedlost<br>**kovarna**: Kovárna<br>**hostinec**: Hostinec<br>**staj**: Stáj<br>**sypka**: Sýpka<br>**kaple**: Kaple<br>**kostel**: Kostel<br>**klaster**: Klášter<br>**radnice**: Radnice<br>**trziste**: Tržiště<br>**obchodni-centrum**: Obchodní centrum<br>**supermarket**: Supermarket<br>**restaurace**: Restaurace<br>**hotel**: Hotel<br>**nemocnice**: Nemocnice<br>**skola**: Škola<br>**univerzita**: Univerzita<br>**tovarna**: Továrna<br>**sklad**: Sklad<br>**garaz**: Garáž<br>**cerpaci-stanice**: Čerpací stanice<br>**parkovaci-dum**: Parkovací dům<br>**stadion**: Stadion<br>**letiste**: Letiště<br>**nadrazi**: Nádraží<br>**metro**: Metro<br>**tunel**: Tunel<br>**zricena-budova**: Zřícená budova<br>**zed-zricena**: Zřícená zeď<br>**zed-prasklina**: Prasklá zeď<br>**strecha-propadla**: Propadlá střecha<br>**okno-rozbite**: Rozbité okno<br>**dvere-vyvracene**: Vyvrácené dveře<br>**vez-zborena**: Zbořená věž<br>**dum-opusteny**: Opuštěný dům<br>**dum-vyhorely**: Vyhořelý dům<br>**dum-zatopeny**: Zatopená budova<br>**dum-zarostly**: Zarostlá budova<br>**most-zriceny**: Zřícený most<br>**tovarna-znicena**: Zničená továrna<br>**vybombardovana-oblast**: Vybombardovaná oblast<br>**ruiny-mesta**: Ruiny města<br>**opustena-vesnice**: Opuštěná vesnice<br>**komin**: Komíny<br>**balkon**: Balkony<br>**arkady**: Arkády<br>**plot**: Ploty<br>**plutek**: Branky<br>**zidka**: Zdi a zídky<br>**nahrobek**: Hřbitov |
| Povrch | **brick**: Cihlová zeď<br>**stone**: Kamenná zeď<br>**concrete (#b5b2aa)**: Betonová zeď<br>**wood**: Dřevěná zeď, Podlahy<br>**plaster**: Omítnutá zeď, Stropy<br>**roof (#a8492c)**: Střešní tašky, Šindele<br>**metal**: Plechová střecha |
| Díl scény | **city**: Mrakodrap |
| Karta s postupem | **stavba-s-okny**: Kamenný dům, Dřevěná chalupa, Rodinný dům, Panelový dům, Bytový dům, Vila, Kancelářská budova, Okna, Dveře, Zárubně, Parapety<br>**stavby-a-spoje**: Základy, Sloupy, Pilíře, Nosníky, Trámy, Schody, Zábradlí, Oblouky, Klenby<br>**interier**: Schodiště |
| Až po zkoušce modelu | Mlýn |

### Interiérové vybavení a nábytek

| Kde | Položky |
|---|---|
| Hotová věc | **kreslo**: Křeslo<br>**gauc**: Gauč<br>**pohovka**: Pohovka<br>**postel**: Postel<br>**matrace**: Matrace<br>**nocni-stolek**: Noční stolek<br>**komoda**: Komoda<br>**satni-skrin**: Šatní skříň<br>**regal**: Regál<br>**pracovni-stul**: Pracovní stůl<br>**lavice**: Lavice<br>**skrinka**: Skříňka<br>**barovy-pult**: Barový pult<br>**barova-zidle**: Barová židle<br>**jidelni-stul**: Jídelní stůl<br>**vitrina**: Vitrína<br>**litinova-kamna**: Kamna<br>**radiator**: Radiátor<br>**rolety**: Rolety<br>**zrcadlo**: Zrcadlo<br>**ram-obrazu**: Rám obrazu<br>**nastenne-hodiny**: Nástěnné hodiny<br>**stolni-lampa**: Stolní lampa<br>**lustr**: Lustr<br>**svetelna-dekorace**: Světelná dekorace<br>**kvetinac**: Květináč<br>**vaza**: Váza<br>**dekorativni-sochy**: Dekorativní sochy<br>**casopisy**: Časopisy<br>**papiry**: Dokumenty, Papíry<br>**psaci-potreby**: Psací potřeby<br>**knihy**: Knihy |
| Povrch | **fabric**: Závěs |
| Karta s postupem | **interier**: Stůl, Židle, Knihovna, Police, Koberec, Obraz, Stojací lampa |
| Až po zkoušce modelu | Truhla, Kuchyňská linka, Kuchyňský ostrůvek, Krb |

### Drobné předměty a dekorace

| Kde | Položky |
|---|---|
| Hotová věc | **hrib**: Houby<br>**orechy**: Ořechy<br>**talir**: Talíře<br>**miska**: Misky<br>**hrnek**: Hrnky<br>**sklenice**: Sklenice<br>**dzban**: Džbány<br>**konvice**: Konvice<br>**pribor**: Příbory<br>**noze**: Nože<br>**prkenko**: Prkénka<br>**hrnec**: Hrnec<br>**panev**: Pánev<br>**kotlik**: Kotlík<br>**kosik**: Košík<br>**krabice**: Krabice, Kartonová krabice<br>**pytel**: Pytel<br>**lahve**: Láhve<br>**svicky**: Svíčky<br>**lucerna**: Lucerny<br>**zapalky**: Zápalky<br>**zapalovac**: Zapalovače<br>**hodiny**: Hodiny<br>**vahy**: Váhy<br>**zamek**: Zámky<br>**chleb**: Chléb<br>**pecivo**: Pečivo<br>**zelenina**: Zelenina<br>**maso**: Maso<br>**ryby**: Ryby<br>**syr**: Sýr<br>**vajicka**: Vejce<br>**bobule**: Bobule<br>**hrozny**: Hrozny<br>**jablka**: Jablka<br>**hruska**: Hrušky<br>**pomeranc**: Pomeranče<br>**banany**: Banány<br>**brambory**: Brambory<br>**mrkev**: Mrkev<br>**cibule**: Cibule<br>**cesnek**: Česnek<br>**dyne**: Dýně<br>**meloun**: Meloun<br>**dzban-s-napojem**: Džbány s nápoji<br>**pytel-mouky**: Pytle mouky<br>**koreni**: Koření<br>**susene-byliny**: Sušené byliny<br>**notebook**: Notebook<br>**pocitac**: Počítač<br>**monitor**: Monitor<br>**klavesnice**: Klávesnice<br>**mys-pocitacova**: Myš<br>**telefon**: Telefon<br>**tablet**: Tablet<br>**fotoaparat**: Fotoaparát<br>**kniha**: Kniha<br>**sesit**: Sešit<br>**pero**: Pero<br>**tuzka**: Tužka<br>**aktovka**: Aktovka<br>**krosna**: Batoh<br>**kabelka**: Kabelka<br>**penezenka**: Peněženka<br>**bryle**: Brýle<br>**hodinky**: Hodinky<br>**sluchatka**: Sluchátka<br>**papiry**: Dokumenty<br>**mapa**: Mapy<br>**plakat**: Plakáty<br>**kovova-bedna**: Kovová bedna<br>**prepravka**: Plastová přepravka<br>**kanystr**: Kanystr<br>**sklenena-nadoba**: Skleněná nádoba<br>**keramicka-nadoba**: Keramická nádoba<br>**hlinena-nadoba**: Hliněná nádoba<br>**kontejner-skladovaci**: Skladovací kontejner<br>**ovoce**: Ovoce |
| Herní systém | **objects**: Bedna, Sud, Barely, Dřevěná bedna<br>**items**: Klíče |
| Karta s postupem | **vlastni-dil**: Lahve |
| Až po zkoušce modelu | Truhla, Pokladnice |

### Technické objekty, stroje a průmysl

| Kde | Položky |
|---|---|
| Hotová věc | **generator**: Generátor<br>**elektromotor**: Elektromotor<br>**motor-spalovaci**: Spalovací motor<br>**turbina**: Turbína<br>**cerpadlo**: Čerpadlo<br>**kompresor**: Kompresor<br>**ventil**: Ventil<br>**potrubi**: Potrubí<br>**koleno-potrubi**: Koleno potrubí<br>**priruba**: Příruba<br>**nadrz**: Nádrž<br>**tlakova-nadoba**: Tlaková nádoba<br>**kotel**: Kotel<br>**radiator**: Radiátor<br>**ventilator**: Ventilátor<br>**vzduchotechnika**: Vzduchotechnika<br>**klimatizace**: Klimatizace<br>**transformator**: Transformátor<br>**rozvadec**: Rozvaděč<br>**elektricky-panel**: Elektrický panel<br>**jistic**: Jistič<br>**kabel**: Kabel<br>**kabelovy-svazek**: Kabelový svazek<br>**zasuvka**: Zásuvka<br>**vypinac**: Vypínač<br>**elektromer**: Elektroměr<br>**baterie**: Baterie<br>**akumulator**: Akumulátor<br>**solarni-panel**: Solární panel<br>**vetrna-turbina**: Větrná turbína<br>**autojerab**: Jeřáb<br>**dopravni-pas**: Dopravní pás<br>**robot-prumyslovy**: Průmyslový robot<br>**cnc**: CNC stroj<br>**soustruh**: Soustruh<br>**vrtacka**: Vrtačka<br>**svarecka**: Svářečka<br>**komin**: Komín<br>**prumyslova-pec**: Průmyslová pec<br>**paletovy-regal**: Regál<br>**paleta**: Paleta<br>**sud-chemie**: Sud s chemikáliemi<br>**skladovaci-nadrz**: Skladovací nádrž |
| Vynecháno | **úloha (modelu)**: Výtah |

### Vozidla a dopravní prostředky

| Kde | Položky |
|---|---|
| Hotová věc | **auto-sportovni**: Sportovní automobil<br>**dodavka**: Dodávka<br>**kamion**: Kamion<br>**autobus**: Autobus<br>**minibus**: Minibus<br>**motocykl**: Motocykl<br>**skutr**: Skútr<br>**jizdni-kolo**: Kolo<br>**elektrokolo**: Elektrokolo<br>**ctyrkolka**: Čtyřkolka<br>**traktor**: Traktor<br>**kombajn**: Kombajn<br>**buldozer**: Buldozer<br>**bagr**: Bagr<br>**autojerab**: Jeřáb<br>**vysokozdvizny-vozik**: Vysokozdvižný vozík<br>**tramvaj**: Tramvaj<br>**metro-souprava**: Metro<br>**tank**: Tank<br>**obrnene-vozidlo**: Obrněné vozidlo<br>**letadlo-osobni**: Osobní letadlo<br>**letadlo-dopravni**: Dopravní letadlo<br>**stihacka**: Stíhačka<br>**bombarder**: Bombardér<br>**vrtulnik**: Vrtulník<br>**vrtulnik-zachranny**: Vrtulník záchranný<br>**vrtulnik-vojensky**: Vrtulník vojenský<br>**dron**: Dron<br>**bezpilotni-letoun**: Bezpilotní letoun<br>**vetron**: Větroň<br>**balon**: Horkovzdušný balón<br>**vzducholod**: Vzducholoď<br>**kanoe**: Kanoe<br>**kajak**: Kajak<br>**motorovy-clun**: Motorový člun<br>**plachetnice**: Plachetnice<br>**rybarska-lod**: Rybářská loď<br>**nakladni-lod**: Nákladní loď<br>**vyletni-lod**: Výletní loď<br>**jachta**: Jachta<br>**trajekt**: Trajekt<br>**letadlova-lod**: Letadlová loď<br>**tanker**: Ropný tanker<br>**kontejnerova-lod**: Nákladní kontejnerová loď |
| Herní systém | **vehicle**: Osobní automobil, Terénní automobil, SUV, Pickup, Nákladní automobil |
| Až po zkoušce modelu | Veslice |
| Vynecháno | **úloha (modelu)**: Vlak, Ponorka |

### Cesty, infrastruktura a městský mobiliář

| Kde | Položky |
|---|---|
| Hotová věc | **obrubnik**: Obrubník<br>**kanalova-vpust**: Kanalizační vpust<br>**poklop**: Poklop kanálu<br>**kanalizacni-roura**: Kanalizační potrubí<br>**lavka**: Lávka<br>**tunel**: Tunel<br>**podchod**: Podchod<br>**nadjezd**: Nadjezd<br>**zabradli**: Zábradlí<br>**svodidla**: Silniční svodidla<br>**dopravni-znacka**: Dopravní značky<br>**semafor**: Semafor, Dopravní světla<br>**poulicni-lampa**: Pouliční lampa<br>**parkovaci-automat**: Parkovací automat<br>**lavicka**: Lavička<br>**odpadkovy-kos**: Odpadkový koš<br>**kontejner-odpad**: Kontejner na odpad<br>**postovni-schranka**: Poštovní schránka<br>**telefonni-budka**: Telefonní budka<br>**verejne-hodiny**: Veřejné hodiny<br>**sloupek**: Parkovací sloupek<br>**hydrant**: Hydrant<br>**kuzel**: Dopravní kužel<br>**silnicni-zabrana**: Zábrany<br>**billboard**: Reklamní billboard<br>**silnicni-znaceni**: Značení na silnici<br>**most**: Most |
| Povrch | **asphalt (#6a6c70)**: Asfaltová silnice<br>**concrete (#a8a59c)**: Betonová silnice, Chodník<br>**cobble (#8a8680)**: Dlážděná cesta, Kamenná dlažba |
| Díl scény | **path**: Polní cesta, Lesní cesta, Štěrková cesta |
| Herní systém | **objects**: Vývěsní štít |
| Vynecháno | **úloha (modelu)**: Autobusová zastávka, Zastávkový přístřešek |

### Zbraně, vojenská technika a vybavení

| Kde | Položky |
|---|---|
| Hotová věc | **luk**: Luk<br>**kuse**: Kuše<br>**sekera**: Sekera<br>**kladivo**: Kladivo<br>**kopi**: Kopí<br>**stit**: Štít<br>**ostep**: Oštěp<br>**nabojnice**: Nábojnice<br>**pouzdro**: Pouzdro<br>**dalekohled**: Dalekohled<br>**nocni-videni**: Noční vidění<br>**takticka-svitilna**: Taktická svítilna<br>**balisticka-vesta**: Balistická vesta<br>**vojenska-bedna**: Vojenská bedna<br>**munice**: Munice v bednách<br>**radiostanice**: Radiostanice<br>**radar**: Radar<br>**vojensky-stan**: Vojenský stan<br>**maskovaci-sit**: Maskovací síť<br>**pytle-s-piskem**: Pytle s pískem<br>**barikada**: Barikáda<br>**ostnaty-drat**: Ostnatý drát<br>**protivybuchova-bariera**: Protivýbuchová bariéra |
| Herní systém | **weapons**: Pistole, Revolver, Samopal, Útočná puška, Odstřelovací puška, Brokovnice, Kulomet, Meč, Dýka, Granát, Munice, Zásobník, Optika, Puškohled<br>**figure**: Helma, Přilba, Batoh |
| Vynecháno | **samotný (nepotřebuje)**: Tlumič |

### Fantasy, magie a nadpřirozené objekty

| Kde | Položky |
|---|---|
| Hotová věc | **krystal-skala**: Magické krystaly<br>**ametyst**: Svítící krystaly<br>**magicka-houba**: Magické houby<br>**magicky-strom**: Začarované stromy<br>**proklety-strom**: Prokleté stromy<br>**plovouci-kameny**: Plovoucí kameny<br>**magicke-runy**: Magické runy<br>**runovy-kamen**: Runové kameny<br>**oltar**: Oltáře<br>**obetni-kamen**: Obětní kameny<br>**kouzelna-kniha**: Kouzelné knihy<br>**grimoar**: Grimoáry<br>**svitek**: Magické svitky<br>**kouzelny-mec**: Kouzelné meče<br>**artefakt**: Artefakty<br>**amulet**: Amulety<br>**talisman**: Talismany<br>**magicky-prsten**: Magické prsteny<br>**lahvicky**: Lahvičky<br>**alchymie**: Alchymistické vybavení<br>**magicka-fontana**: Magické fontány<br>**letajici-ostrov**: Létající ostrovy<br>**krystalova-jeskyne**: Krystalové jeskyně<br>**draci-vejce**: Dračí vejce<br>**draci-kosti**: Dračí kosti<br>**socha-gryf**: Sochy mytických bytostí<br>**magicka-lucerna**: Magické lucerny<br>**spektralni-objekt**: Spektrální objekty<br>**duch**: Duchové<br>**fantom**: Fantomové objekty |
| Krajina | **fantasy-les**: Svítící rostliny |
| Herní systém | **objects**: Portály, Magické brány<br>**weapons**: Kouzelné hůlky, Magické hole<br>**items**: Lektvary |
| Karta s postupem | **pocasi-a-portal**: Magické kruhy, Energetické bariéry |

### Sci-fi, futuristické a vesmírné objekty

| Kde | Položky |
|---|---|
| Hotová věc | **magicka-houba**: Mimozemské houby<br>**mimozemsky-krystal**: Mimozemské krystaly<br>**vesmirna-lod**: Vesmírná loď<br>**kosmicka-stanice**: Kosmická stanice<br>**pristavaci-modul**: Přistávací modul<br>**raketa**: Raketa<br>**satelit**: Satelit<br>**vesmirny-rover**: Vesmírný rover<br>**exoskelet**: Mechanický exoskelet<br>**laserova-vez**: Laserová věž<br>**datovy-terminal**: Datový terminál<br>**konzole**: Konzole<br>**futuristicky-monitor**: Futuristický monitor<br>**senzor**: Senzor<br>**reaktor**: Reaktor<br>**energeticke-jadro**: Energetické jádro<br>**plazmova-baterie**: Plazmová baterie<br>**generator-stitu**: Generátor štítu<br>**kryokomora**: Kryokomora<br>**laborator**: Laboratorní zařízení<br>**biologicka-nadrz**: Biologická nádrž<br>**vzduchovy-uzaver**: Vzduchový uzávěr<br>**skafandr**: Vesmírný skafandr<br>**kyslikova-nadrz**: Kyslíková nádrž<br>**vzorky**: Vzorky mimozemských organismů<br>**mimozemska-vejce**: Mimozemská vejce<br>**mimozemske-hnizdo**: Mimozemská hnízda |
| Krajina | **mimozemska**: Mimozemské rostliny |
| Herní systém | **figure**: Robot, Android<br>**weapons**: Futuristická zbraň, Energetická puška<br>**objects**: Teleport |
| Karta s postupem | **efekty-a-shadery**: Holografický projektor, Holografický displej, Silové pole |

### Světelné zdroje a dekorativní osvětlení

| Kde | Položky |
|---|---|
| Hotová věc | **svicka**: Svíčka<br>**svicen**: Svícen<br>**olejova-lampa**: Olejová lampa<br>**petrolejova-lampa**: Petrolejová lampa<br>**lucerna**: Lucerna<br>**plynova-lampa**: Plynová lampa<br>**kahan**: Kahan<br>**litinova-kamna**: Kamna<br>**kovarska-vyhen**: Kovářská výheň<br>**neon**: Neonový nápis<br>**svetelna-trubice**: Světelná trubice<br>**poulicni-lampa**: Pouliční lampa<br>**zahradni-lampa**: Zahradní lampa<br>**svetelny-retez**: Dekorativní světelné řetězy |
| Díl scény | **lighthouse**: Maják |
| Herní systém | **objects**: Pochodeň<br>**effects**: Táborák, Ohniště |
| Karta s postupem | **osvetleni**: Žárovka, LED světlo, Světelný panel, Reflektor, Podvodní světlo, Nouzové světlo, Výstražné světlo, Magické světlo, Energetické světlo |
| Až po zkoušce modelu | Krb |

### Částice a environmentální efekty

| Kde | Položky |
|---|---|
| Jev v pohybu | **prasny-vir**: Prachové víry<br>**elektricky-vyboj**: Elektrické výboje<br>**padajici-kameni**: Padající kamení<br>**bubliny**: Bubliny |
| Díl scény | **particles**: Prachové částice, Prach ve vzduchu, Pyl, Semena ve větru, Světelné částice, Podvodní sediment<br>**smoke**: Mlžné částice, Pára, Opar, Sopečný popel |
| Herní systém | **effects**: Poletující listí, Padající listí, Padající jehličí, Vodní kapky, Kouř, Jiskry, Žhavé uhlíky, Popel, Plameny, Magické částice, Energetické částice, Tříštící se sklo, Exploze, Vodní sprška<br>**weather**: Sněhové vločky, Sněhová vánice, Déšť, Mrholení, Déšť se šikmým větrem, Hustá mlha, Blesky, Písečná bouře |

### Poškozené, opotřebované a zničené varianty assetů

| Kde | Položky |
|---|---|
| Hotová věc | **triska**: Dřevěné třísky<br>**dvere-vyvracene**: Rozbité dveře<br>**okno-rozbite**: Rozbité okno<br>**strop-zriceny**: Zřícený strop<br>**zed-zricena**: Zřícená stěna<br>**roztrhana-latka**: Roztržený, Roztrhaná látka<br>**stul (state broken)**: Zničený nábytek<br>**rozbita-elektronika**: Rozbitá elektronika<br>**auto (state broken)**: Poškozené vozidlo |
| Stav | **new**: Nový<br>**old**: Používaný, Opotřebovaný, Zchátralý, Rozpadlý<br>**broken**: Prasklý, Rozbitý, Rozlomený, Zničený<br>**rust**: Zkorodovaný, Zrezivělý<br>**mud**: Zašpiněný, Zablácený<br>**dust**: Zaprášený<br>**burnt**: Ohořelý, Vyhořelý, Spálené objekty<br>**wet**: Zatopený<br>**snow**: Zasněžený<br>**frost**: Namrzlý<br>**moss**: Mechem porostlý, Zarostlý |
| Herní systém | **effects**: Rozbité sklo, Skleněné střepy, Betonové úlomky, Cihlová suť, Kovové úlomky |
| Karta s postupem | **kolo-detailu**: Poškrábaný, Promáčknutý |

### Dekorativní prvky prostředí

| Kde | Položky |
|---|---|
| Hotová věc | **lisejnik**: Lišejníky<br>**plevel**: Plevel v prasklinách<br>**koreny**: Kořeny ve zdech<br>**odpadky**: Odpadky<br>**papirky**: Papírky<br>**plastove-obaly**: Plastové obaly<br>**plechovka**: Plechovky<br>**lahve**: Lahve<br>**nedopalky**: Cigaretové nedopalky<br>**rozbite-dlazdice**: Rozbité dlaždice<br>**opustene-predmety**: Opuštěné předměty<br>**vlajka**: Vlajky<br>**banner**: Bannery<br>**pavucina**: Pavučiny<br>**ptaci-hnizdo**: Ptačí hnízda<br>**vosi-hnizdo**: Vosí hnízda<br>**vceli-ul**: Včelí úly<br>**mraveniste**: Mraveniště<br>**termitiste**: Termitiště<br>**nora**: Zvířecí nory<br>**doupe**: Doupata<br>**brloh**: Brlohy<br>**strom-s-dutinou**: Hnízdní dutiny<br>**krtinec**: Krtince<br>**popinava-rostlina**: Popínavé rostliny<br>**visici-liany**: Visící liány<br>**zvireci-stezka**: Zvířecí stezky<br>**stopy-tlap**: Otisky tlap<br>**stopy-lidske (#b4c6d6)**: Stopy ve sněhu<br>**stopy-lidske**: Stopy v blátě, Lidské stopy |
| Povrch | **mud (#5f5238)**: Bláto na povrchu |
| Stav | **moss**: Mechové fleky |
| Herní systém | **weather**: Kaluže<br>**objects**: Cedule, Značky |
| Karta s postupem | **kolo-detailu**: Skvrny, Praskliny v betonu<br>**textury-a-detaily**: Staré plakáty, Graffiti, Nálepky |

### Lidské postavy a civilní NPC

| Kde | Položky |
|---|---|
| Hotová věc | **dite**: Dítě<br>**dospivajici**: Dospívající postava<br>**stary-muz**: Starší člověk<br>**kovar**: Kovář<br>**farmar**: Farmář<br>**lovec**: Lovec<br>**rybar**: Rybář<br>**policista**: Policista<br>**lekar**: Lékař<br>**zdravotnik**: Zdravotník<br>**mechanik**: Mechanik<br>**vedec**: Vědec<br>**pilot**: Pilot<br>**namornik**: Námořník<br>**poutnik**: Poutník<br>**mag**: Mág<br>**knez**: Kněz<br>**zebrak**: Žebrák<br>**zlodej**: Zloděj<br>**rytir**: Rytíř<br>**slechtic**: Šlechtic<br>**kral**: Král<br>**kralovna**: Královna<br>**hlava**: Oči, Oční víčka, Obočí, Nos, Uši, Ústa<br>**hlava-zeny**: Zuby, Účesy<br>**hlava-vousy**: Vousy, Vousy různých délek, Pleš<br>**ruka**: Prsty<br>**chodidlo**: Chodidla<br>**tetovana-postava**: Tetování<br>**hlava-jizva**: Jizvy, Mateřská znaménka<br>**hlava-pihy**: Pihy |
| Herní systém | **figure**: Mužská postava, Ženská postava, Atletická postava, Hubená postava, Robustní postava, Vysoká postava, Malá postava, Civilista, Hlava, Obličej, Vlasy, Ruce, Nohy, Tělesné varianty, Varianty kůže<br>**story**: Vesničan, Obchodník<br>**enemies**: Strážný, Voják, Bandita |
| Vynecháno | **v (vidět)**: Jazyk |

### Oblečení, obuv a doplňky

| Kde | Položky |
|---|---|
| Hotová věc | **mikina**: Mikina<br>**svetr**: Svetr<br>**bunda**: Bunda<br>**kabat**: Kabát<br>**plast**: Plášť<br>**tunika**: Tunika<br>**saty**: Šaty<br>**sukne**: Sukně<br>**kratasy**: Kraťasy<br>**leginy**: Legíny<br>**uniforma**: Uniforma<br>**pracovni-odev**: Pracovní oděv<br>**vojenska-uniforma**: Vojenská uniforma<br>**zimni-obleceni**: Zimní oblečení<br>**plastenka**: Nepromokavé oblečení<br>**ochranny-oblek**: Ochranný oblek<br>**kotnikove-boty**: Kotníkové boty<br>**vysoke-boty**: Vysoké boty<br>**kozene-boty**: Kožené boty<br>**holinky**: Holínky<br>**tenisky**: Tenisky<br>**sandaly**: Sandály<br>**pantofle**: Pantofle<br>**lyzarske-boty**: Lyžařské boty<br>**pracovni-obuv**: Pracovní obuv<br>**rytirske-boty**: Rytířské boty<br>**kozena-zbroj**: Kožená zbroj<br>**krouzkova-zbroj**: Kroužková zbroj<br>**platova-zbroj**: Plátová zbroj<br>**rukavice**: Rukavice<br>**natepniky**: Nátepníky<br>**chranice-kolen**: Chrániče kolen<br>**chranice-ramen**: Chrániče ramen<br>**stit**: Štíty<br>**plynova-maska**: Plynové masky<br>**ochranne-bryle**: Ochranné brýle<br>**respirator**: Respirátory<br>**takticka-vesta**: Taktické vesty<br>**opasek**: Opasek<br>**pouzdro**: Pouzdro<br>**taska**: Taška<br>**sala**: Šála<br>**satek**: Šátek<br>**klobouk**: Klobouk<br>**koruna**: Koruna<br>**diadem**: Diadém<br>**nahrdelnik**: Náhrdelník<br>**nausnice**: Náušnice<br>**prsten**: Prsten<br>**naramek**: Náramek<br>**bryle**: Brýle<br>**skafandr**: Skafandr<br>**hodinky**: Hodinky |
| Herní systém | **figure**: Tričko, Košile, Kápě, Kalhoty, Boty, Přilby, Batoh, Čepice, Masky |

### Zemědělství, farma a hospodářství

| Kde | Položky |
|---|---|
| Hotová věc | **psenice**: Pšenice<br>**jecmen**: Ječmen<br>**zito**: Žito<br>**oves**: Oves<br>**slunecnice**: Slunečnice<br>**kompost**: Kompost<br>**hromada-sena**: Hromada sena, Seno<br>**balik-slamy**: Balík slámy<br>**balik-sena**: Balík sena<br>**slama**: Sláma<br>**vidle**: Vidle<br>**hrabe**: Hrábě<br>**lopata**: Lopata<br>**motyka**: Motyka<br>**ryc**: Rýč<br>**kosa**: Kosa<br>**srp**: Srp<br>**krmitko**: Krmítko<br>**napajecka**: Napáječka<br>**vodni-zlab**: Vodní žlab<br>**kurnik**: Kurník<br>**chlev**: Chlév<br>**staj**: Stáj<br>**ohrada**: Ohradník<br>**kravin**: Kravín<br>**silazni-jama**: Silážní jáma<br>**silo**: Silo<br>**pluh**: Pluh<br>**seci-stroj**: Secí stroj<br>**sklizec**: Sklízecí stroj<br>**kukurice**: Kukuřice<br>**repka**: Řepka<br>**brambory-rostlina**: Brambory<br>**cukrova-repa**: Cukrová řepa<br>**dyne-rostlina**: Dýně<br>**zahon**: Zeleninové záhony<br>**vinice**: Vinice<br>**chmelnice**: Chmelnice |
| Krajina | **pole**: Pole, Řádky plodin<br>**park**: Ovocný sad |
| Povrch | **soil (#6a4c32)**: Zorané pole, Brázdy |
| Vynecháno | **úloha (modelu)**: Skleník |

### Táboření, přežití a outdoor vybavení

| Kde | Položky |
|---|---|
| Hotová věc | **polena**: Dřevo na oheň<br>**stan**: Stan<br>**turisticky-stan**: Turistický stan<br>**vojensky-stan**: Vojenský stan<br>**plachta**: Plachta<br>**pristresek**: Přístřešek<br>**spaci-pytel**: Spací pytel<br>**karimatka**: Karimatka<br>**hamaka**: Hamaka<br>**varic**: Vařič<br>**kempingova-lampa**: Kempingová lampa<br>**baterka**: Baterka<br>**celovka**: Čelovka<br>**kompas**: Kompas<br>**mapa**: Mapa<br>**gps**: GPS navigace<br>**dalekohled**: Dalekohled<br>**krosna**: Batoh<br>**lahev-na-vodu**: Láhev na vodu<br>**termoska**: Termoska<br>**jidelni-nadoba**: Jídelní nádoba<br>**rybarsky-prut**: Rybářský prut<br>**rybarska-sit**: Rybářská síť<br>**past**: Past<br>**skladaci-zidle**: Skládací židle<br>**skladaci-stul**: Skládací stůl<br>**karabina**: Karabina<br>**sekera**: Sekera<br>**nuz**: Nůž<br>**multitool**: Multitool<br>**lekarnicka**: Lékárnička<br>**survival-box**: Survival box<br>**prenosny-generator**: Přenosný generátor<br>**solarni-nabijecka**: Solární nabíječka<br>**lano**: Lano |
| Herní systém | **effects**: Táborák, Ohniště |

### Podzemí, jeskyně a doly

| Kde | Položky |
|---|---|
| Hotová věc | **skalni-stena**: Jeskynní stěna<br>**stalaktit**: Stalaktit<br>**stalagmit**: Stalagmit<br>**stalagnat**: Stalagnát, Jeskynní sloup<br>**krystal-skala**: Krystalová formace, Drahokamy<br>**sut**: Zával, Sesunutá hornina<br>**jeskynni-strop**: Jeskynní strop<br>**jeskynni-tunel**: Jeskynní tunel<br>**jeskynni-chodba**: Úzká chodba<br>**jeskynni-sin**: Velká jeskynní síň<br>**skalni-komora**: Skalní komora<br>**podzemni-reka**: Podzemní řeka<br>**krapnikova-stena**: Krápníková stěna<br>**ruda-stribro**: Minerální žíla, Stříbro<br>**ruda-zelezo**: Ložisko rudy, Železná ruda<br>**ruda-zlato**: Zlato<br>**ruda-med**: Měděná ruda<br>**ruda-diamanty**: Diamanty<br>**dulni-koleje**: Důlní koleje<br>**dulni-vozik**: Důlní vozík<br>**dulni-vyztuha**: Důlní výztuhy<br>**dulni-vytah**: Důlní výtah<br>**krumpac**: Důlní nářadí<br>**drevena-podpera**: Dřevěné podpěry |
| Krajina | **jeskyne**: Jeskynní podlaha |
| Povrch | **gravel (#2e2d2f)**: Uhlí |
| Díl scény | **water**: Jeskynní jezírko |
| Herní systém | **objects**: Důlní žebřík, Důlní lampy |

### Hřbitovy, památky a historické objekty

| Kde | Položky |
|---|---|
| Hotová věc | **skalni-sloup**: Megalit, Menhir<br>**nahrobek**: Náhrobek<br>**nahrobni-kamen**: Náhrobní kámen<br>**hrob**: Hrob<br>**sarkofag**: Sarkofág<br>**krypta**: Krypta<br>**mauzoleum**: Mauzoleum<br>**hrobka**: Hrobka<br>**kriz-kamenny**: Kamenný kříž<br>**kriz-dreveny**: Dřevěný kříž<br>**socha-andela**: Socha anděla<br>**socha-rytire**: Socha rytíře<br>**socha-panovnika**: Socha panovníka<br>**socha**: Kamenná socha<br>**pomnik**: Pomník<br>**obelisk**: Obelisk, Egyptský obelisk<br>**pametni-deska**: Pamětní deska<br>**sloup**: Sloup, Římské sloupy<br>**oltar**: Starověký oltář<br>**chram**: Starověký chrám<br>**ruiny-anticke**: Antické ruiny<br>**recka-socha**: Řecké sochy<br>**pyramida**: Pyramidy<br>**sfinga**: Sfinga<br>**kamenny-kruh**: Kamenné kruhy<br>**dolmen**: Dolmen<br>**relief**: Starověké reliéfy<br>**freska**: Fresky<br>**mozaika**: Mozaiky<br>**napis-stary**: Staré nápisy |
| Povrch | **marble (#e8e4de)**: Kamenné desky |

### Nábytek a vybavení veřejných prostor

| Kde | Položky |
|---|---|
| Hotová věc | **lavicka**: Parkové lavičky<br>**fontana**: Fontány<br>**socha**: Sochy<br>**truhlik**: Květináče<br>**dekorativni-sloup**: Dekorativní sloupy<br>**pergola**: Zahradní pergoly<br>**zahradni-stul**: Zahradní stoly<br>**zahradni-zidle**: Zahradní židle<br>**houpacka**: Houpačky<br>**prolezacka**: Prolézačky<br>**piskoviste**: Pískoviště<br>**skluzavka**: Skluzavky<br>**odpadkovy-kos**: Odpadkové koše<br>**verejne-toalety**: Veřejné toalety<br>**venkovni-sprcha**: Venkovní sprchy<br>**telefonni-budka**: Telefonní budky<br>**automat-napoje**: Automat na nápoje<br>**automat-jizdenky**: Automat na jízdenky<br>**informacni-tabule**: Informační tabule<br>**reklamni-stojan**: Reklamní stojany<br>**silnicni-zabrana**: Zábrany<br>**vlajkovy-stozar**: Vlajkové stožáry |
| Vynecháno | **úloha (modelu)**: Altány, Kolotoče, Zastávky |

### Podnebné a klimatické varianty assetů

| Kde | Položky |
|---|---|
| Krajina | **hory**: Alpská krajina<br>**tundra**: Tundra<br>**tajga**: Tajga<br>**jehlicnaty-les**: Jehličnatý prales<br>**listnaty-les**: Listnatý prales<br>**prales**: Deštný prales<br>**bambusovy-les**: Bambusový les<br>**mangrovy**: Mangrovový les<br>**plaz**: Pobřežní útesy, Korálové ostrovy<br>**step**: Travnaté stepi, Prérie<br>**vresoviste**: Vřesoviště<br>**horska-louka**: Vysokohorské louky<br>**tundra (state snow)**: Ledovcová krajina, Polární krajina<br>**jeskyne**: Podzemní ekosystém<br>**mimozemska**: Mimozemská krajina<br>**fantasy-les**: Fantasy les<br>**temny-les**: Temný prokletý les |
| Stav | **dry**: Sucho<br>**frost**: Mráz |
| Období | **spring**: Jaro<br>**summer**: Léto<br>**autumn**: Podzim<br>**winter**: Zima |
| Herní systém | **weather**: Déšť, Bouřka, Mlha, Sníh<br>**things**: Silný vítr |

### Zahrady, parky a okrasná vegetace

| Kde | Položky |
|---|---|
| Hotová věc | **zivy-plot**: Živý plot<br>**balvanove-pole**: Skalnička, Skalka<br>**jablon**: Zahradní strom<br>**bonsaj**: Bonsaj<br>**azalka**: Okrasný keř, Azalka<br>**ruze**: Růže<br>**tulipan**: Tulipán<br>**narcis**: Narcis<br>**hyacint**: Hyacint<br>**pivonka**: Pivoňka<br>**hortenzie**: Hortenzie<br>**rododendron**: Rhododendron<br>**begonie**: Begonie<br>**petunie**: Petúnie<br>**muskat**: Muškát, Pelargonie<br>**orchidej**: Orchidej<br>**lilie**: Lilie<br>**slunecnice**: Slunečnice<br>**kosatec**: Kosatec<br>**chryzantema**: Chryzantéma<br>**levandule**: Levandulový záhon<br>**balvan**: Zahradní kámen<br>**fontana**: Zahradní fontána<br>**zahradni-oblouk**: Zahradní oblouk<br>**pergola**: Pergola<br>**zahradni-brana**: Zahradní brána |
| Krajina | **park**: Trávník, Okrasný záhon, Květinový záhon |
| Díl scény | **water**: Zahradní jezírko |

### Ploty, ohraničení a bariéry

| Kde | Položky |
|---|---|
| Hotová věc | **zivy-plot**: Živý plot<br>**plot**: Dřevěný plot<br>**plot-kovovy**: Kovový plot<br>**plot-kovany**: Kovaný plot<br>**plot-dratovy**: Drátěný plot<br>**pletivo**: Pletivo<br>**ohrada**: Dřevěná ohrada<br>**ohradnik**: Elektrický ohradník<br>**vojenska-bariera**: Vojenská bariéra<br>**betonova-zabrana**: Betonové zátarasy<br>**pytle-s-piskem**: Pytle s pískem<br>**ostnaty-drat**: Ostnatý drát<br>**ziletkovy-drat**: Žiletkový drát<br>**zabrana-mobilni**: Mobilní zábrany<br>**sloupek**: Sloupky<br>**zavora**: Závory<br>**brana**: Brány<br>**vrata**: Vjezdová vrata<br>**vrata-posuvna**: Posuvná vrata<br>**mrize**: Mříže |
| Povrch | **stone**: Kamenná zídka<br>**brick**: Cihlová zeď<br>**concrete (#b5b2aa)**: Betonová zeď |
| Herní systém | **objects**: Bezpečnostní dveře |

### Dekorativní vodní a pobřežní objekty

| Kde | Položky |
|---|---|
| Hotová věc | **koral**: Korál<br>**naplavene-drevo**: Naplavené dřevo<br>**rasy**: Mořské řasy<br>**oblazky**: Plážové kameny, Oblázky<br>**musle-smes**: Mušle<br>**pisecny-hrad**: Písečné hradby<br>**slunecnik**: Plážový slunečník<br>**platne-lehatko**: Plážové lehátko<br>**osuska**: Plážová osuška<br>**plazovy-stan**: Plážový stan<br>**zachranny-kruh**: Záchranný kruh<br>**kotva**: Kotva<br>**lano**: Lodní lano<br>**bojka**: Bójka<br>**pristavni-pilire**: Přístavní pilíře<br>**rybarska-sit**: Rybářské sítě<br>**rybarsky-kos**: Rybářské koše<br>**pristavni-jerab**: Přístavní jeřáb<br>**lodni-vrak**: Rozbité lodní vraky<br>**hlemyzd**: Hlemýžď<br>**hvezdice**: Mořská hvězdice<br>**krunyr-kraba**: Krabí krunýř |
| Díl scény | **terrain**: Písečné duny<br>**lighthouse**: Maják |
| Herní systém | **objects**: Lodní sudy |
| Až po zkoušce modelu | Přístavní molo |

### Skryté a interaktivní objekty

| Kde | Položky |
|---|---|
| Hotová věc | **terminal**: Terminály<br>**trezor**: Trezory<br>**skrys**: Skryté schránky<br>**truhlice**: Otevíratelné kontejnery<br>**zasuvka-stolu**: Interaktivní zásuvky<br>**ventil**: Ventily<br>**ovladaci-panel**: Ovládací panely |
| Herní systém | **objects**: Dveře, Zamčené dveře, Tajné dveře, Posuvné dveře, Automatické dveře, Brána, Výtah, Žebřík, Poklop, Pasti, Mechanické pasti, Tlakové desky, Spínače, Páky, Tlačítka, Zamykací mechanismy, Aktivátory, Teleporty, Zničitelné objekty, Rozbitné nádoby, Vypínače světel<br>**items**: Sběratelské předměty, Klíče, Karty<br>**world**: Posuvné objekty, Zvedatelné objekty, Házetelné objekty |
| Karta s postupem | **interier**: Schodiště |
| Až po zkoušce modelu | Pokladnice |
