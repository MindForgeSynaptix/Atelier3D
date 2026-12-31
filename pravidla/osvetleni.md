---
id: osvetleni
about: Světla, stíny, prostředí, expozice a hotové nálady.
when: světlo, osvětlení, stín, shadow, HDR, prostředí, noc, západ slunce, rozbřesk, svítání, studio, tmavá scéna, přepálené
---
# Osvětlení

Světlo rozhoduje o vzhledu víc než modely. Dobře nasvícené kostky vypadají lépe než špatně nasvícený detail.

## Základ, který funguje
```js
renderer.toneMapping = THREE.ACESFilmicToneMapping;      // nebo AgX pro měkčí barvy
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.4;
scene.add(new THREE.HemisphereLight('#bcd9f2', '#8a7a5c', 0.5));             // obloha a odraz od země
const sun = new THREE.DirectionalLight('#fff4e0', 3); sun.position.set(30, 40, 20); sun.castShadow = true;
```
- Poměr hlavního a výplňového světla je asi **4 : 1**. Vyrovnaná světla = plochý obraz.
- Teplé světlo a chladné stíny (nebo naopak) dají hloubku.
- Hlavní světlo dej **ze strany a shora** (výška 30–50°), ne od kamery.
- Obrysové světlo zezadu oddělí předmět od pozadí.
- Samotné `AmbientLight` tvary zploští (`FLAT_LIGHT`).

## Nálady
Ve stavebnici: `"light": "day" | "golden" | "dawn" | "overcast" | "night" | "studio"`.

| Nálada | Slunce | Obloha | Mlha |
|---|---|---|---|
| poledne | bílé, výška 50° | modrá | světle modrá, daleko |
| zlatá hodina, podvečer | `#ffb873`, výška 10–15° | u obzoru broskvová, nahoře modrá | teplá |
| rozbřesk (`dawn`) | `#ffb287`, výška 12°, z boku | růžový pás, nahoře modrá, výplň silnější a chladná | broskvová, blízko |
| pod mrakem | slabé | silná, šedá | šedá, blízko |
| noc | `#9db8ff`, slabé | tmavě modrá | téměř černá; přidej teplá okna a lampy |
| studio | tři plochy: hlavní, výplň, obrys | – | – |

Noc není tma: tmavě modrá, ne černá, a pár teplých bodů.

## Stíny
1. `renderer.shadowMap.enabled = true`, `castShadow` na světle i předmětech, `receiveShadow` na zemi.
2. **Těsný záběr stínové kamery** je důležitější než velká mapa (Z14, M03). Zobraz ho přes `CameraHelper`.
3. Mapa 1024–2048. Stíny jen od jednoho světla, nejvýš od dvou.
4. Pruhy na povrchu → zvyš `normalBias` (asi velikost jednoho bodu mapy). Stín odlepený od předmětu → sniž ho.
5. Nehybná scéna: `shadowMap.autoUpdate = false`.
6. Lampa blíž než 0,5 m od stolu svítí skrz něj: `light.shadow.camera.near = 0.02`.

## Intenzity
Návody starší než r155 mají jiná čísla. Dnes: směrové 2–4, obloha 0,3–0,8, prostředí 0,2–0,6. Bodové světlo a reflektor jsou v kandelách a slábnou s druhou mocninou vzdálenosti: lampička 5–20, pouliční lampa 100–500.

## Barva lamp
| Zdroj | Barva |
|---|---|
| svíčka, oheň | `#ff9329`, kolísá o ±15 % |
| žárovka, lucerna | `#ffc58f` |
| oranžová pouliční lampa | `#ffa045` |
| denní zářivka, obrazovka | `#eaf2ff` |

Co svítí, musí **osvětlit i okolí**: k zářivému tvaru přidej bodové světlo s dosahem (`distance`). Desítky lamp: skutečné světlo jen nejbližším 4–8, ostatní jen září.

## Vybledlé barvy
Podlaha nebo stůl zadané hnědou a na obrazovce skoro bílé (`WASHED_OUT`) znamenají moc světla shora. `RoomEnvironment` svítí silně ze stropu: `environmentIntensity` 0,2, slunce 2–2,6. Barvu materiálu neměň.

## Jas podle snímku
Kontrola měří průměrný jas. V pořádku je zhruba 60–190. `TOO_DARK` → expozice nahoru nebo víc oblohy. `TOO_BRIGHT` → expozice dolů. Nejdřív měň **jednu** hodnotu, a to expozici.

## Záře (bloom)
Svítit má jen to, co je jasnější než 1. Ve stavebnici `"bloom": { "strength": 0.4, "radius": 0.5, "threshold": 1 }` a u lampy `emissiveIntensity` nad 1. Síla nad 1 vypadá jako rozmazané brýle.
