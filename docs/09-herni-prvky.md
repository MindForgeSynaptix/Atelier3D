# 09 – Herní prvky

Soubor vyrábí `node nastroje/prvky.mjs --zapis` z [prvky.json](../sablony/hra/prvky.json), neupravuj ho ručně.

Vychází ze seznamu, který 29. 12. 2026 dodal uživatel. Každý prvek má jedno ze čtyř míst:

| Kde | Kolik | Co to znamená |
|---|---|---|
| Hotový systém | 489 | zapne se v `game.setup({ … })`, model ho nepíše |
| Karta | 241 | postup, podle kterého ho model napíše |
| Ještě není | 0 | přibude, tučně je skupina, ve které |
| Nebude | 77 | s důvodem |

Celkem 807 položek ve 27 oblastech. Některé prvky jsou v seznamu ve více oblastech.

## Hotové systémy

| Systém | Umí | Sám si zapne |
|---|---|---|
| `player` | Hráč s pohybem, skokem, výdrží, životy a místem návratu. Pohled určuje systém camera. | world, input, figure, camera, combat |
| `camera` | Pohledy third (za zády), first (z očí), top, side, orbit, fixed, spectator (volný let); otřes, přiblížení, filmový záběr, neprojde zdí. | input, world |
| `world` | Podlaha, překážky, kolize, gravitace, paprsek, hledání cesty, spouštěcí zóny, voda, házené předměty. | – |
| `hud` | Celé rozhraní hry: zdraví, výdrž, náboje, skóre, úkol, zaměřovač, minimapa a velká mapa (N), zprávy, pauza (Esc), nastavení s hlasitostí, klávesami, jazykem a snazším ovládáním, brašna, obchod, konec hry. | input, sound |
| `enemies` | Nepřátelé walker, runner, brute, shooter, bomber, boss a spojenec ally; hlídkují, vidí a slyší, najdou cestu, útok předem ohlásí. Umí vlny. | world, figure, combat, player |
| `weapons` | Hotové zbraně pistol, rifle, shotgun, sniper, launcher, blaster, staff, sword; nabíjení R, míření pravým tlačítkem, granát G, přepínání 1–5. | player, combat, input, camera, effects, sound |
| `combat` | Zdraví, štít, brnění, poškození, střely a výbuchy pro hráče i nepřátele; zásah sám blikne, zazní a odhodí. | world, effects, sound |
| `objects` | Dveře, bedna, výbušný sud, páka, nášlapné tlačítko, plošina, žebřík, bodáky, odrazová plocha, portál, záchytný bod, louč, cedule, přenášení věcí a vlastní interakce klávesou E. | world, player, input, effects, sound, combat |
| `items` | Předměty ve světě i v brašně (I): mince, lektvary, klíče, suroviny, vybavení; kořist, výroba, obchod, peníze. | world, player, effects, sound, combat |
| `weather` | Střídání dne a noci, obloha, mraky, déšť, sníh, bouřka s blesky, mlha, písečná bouře, vítr, louže a sníh na zemi; déšť klouže a v noci nepřátelé vidí hůř. | world, effects, sound |
| `things` | Knihovna 1200 věcí: příroda, nábytek, nářadí, jídlo, stavby, vozidla, lidé, oblečení, zvířata, hmyz; hotové krajiny, stáda, voda v pohybu. | world |
| `story` | Neutrální postavy a rozhovory s volbami, úkoly s kroky a odměnou, deník (J), stránky k přečtení, tajná místa, rady, příznaky příběhu a více konců. | world, player, figure, objects, hud, input, sound, effects |
| `progress` | Zkušenosti a úrovně, povolání, strom dovedností (K), schopnosti na F, V, B s manou, úspěchy, denní výzva, statistiky a tabulka nejlepších výsledků. | player, combat, hud, input, sound, effects |
| `vehicle` | Auto, terénní vůz, nákladní vůz a motokára, do kterých hráč nastoupí (E): odpružení, smyk, nárazy, světla, zvuk motoru; závod s branami, koly a časem. | world, player, input, camera, objects, combat, effects, sound |
| `sound` | Zvuky kroků, skoku, střelby, zásahů, sebrání, prostředí a hudba podle nálady; hlasitost, ztlumení M. | – |
| `effects` | Jiskry, prach, kouř, oheň, výbuch, voda, kouzlo, úlomky, stopy střel, rázová vlna, otisky, rozplynutí. | – |
| `figure` | Postavička s klouby a pohyby: stání, chůze, běh, skok, pád, dřep, ležení, plavání, úder, míření, zásah, smrt. | – |
| `input` | Akce místo kláves: klávesnice, myš, gamepad, dotyk, změna kláves, zapamatovaný stisk. | – |
| `save` | Uložení a načtení hry do prohlížeče i se stavem světa (sebrané věci, otevřené dveře, poražení nepřátelé), sloty, automatické ukládání u záchytného bodu, záloha. | player |
| `debug` | Ladění: F9 graf snímků, kolize, cesty a stav nepřátel; konzole s příkazy; kamera diváka; hlídání paměti; zátěžová zkouška. | world, input |
| `language` | Více jazyků: slovník česká věta → překlad, volba v nastavení, angličtina rozhraní je hotová. | – |
| `ropes` | Lana a řetězy s břemenem, vlajky a závěsy, vrata a cedule na pantech, měkké věci, které se zhoupnou nebo zmáčknou. | world |

Stav hry, události, čas a pravidla nového kola drží jádro `game`. Ukázka celé hry je v kartě [hra-ze-systemu](../recepty/hra-ze-systemu.md), parametry a funkce vypíše `list_parts query="player"`.

## Ovládání

| Kde | Prvky |
|---|---|
| Hotový systém | **player**: Player Controller, Character Controller, Sprint System, Walk / Run System, Crouch System, Jump System, Double Jump, Dash / Dodge, Slide, Swimming Controller, Flying Controller, Prone System<br>**camera**: First-Person Controller (FPS), Third-Person Controller (TPS), Camera Controller, Camera Sensitivity<br>**input**: Input Manager, Keyboard Input, Mouse Input, Gamepad Input, Touch Controls, Input Mapping, Key Binding / Rebinding, Mouse Sensitivity, Cursor Management, Input Buffering, Input Smoothing<br>**weapons**: Aim Controller, ADS (Aim Down Sights)<br>**objects**: Climbing Controller, Interaction Controller<br>**vehicle**: Vehicle Controller |

## Postavy

| Kde | Prvky |
|---|---|
| Hotový systém | **player**: Player Character, Main Character, Character Stamina, Character Respawn, Character States<br>**progress**: Character Energy, Character Classes, Character Mana, Character Level, Character Experience (XP), Character Progression<br>**enemies**: NPC (Non-Player Character), Enemy Characters, Boss Characters, Companion Characters, Friendly Units, Hostile Units, Character Behavior, Character Spawn System, Character Archetypes<br>**story**: Neutral Characters<br>**figure**: Character Model, Character Mesh, Character Skeleton, Character Rig, Character Root, Character Hierarchy, Character Customization, Character Skins<br>**combat**: Character Health, Character Stats, Character Attributes, Character Death<br>**items**: Character Equipment, Character Inventory |

## Animace

| Kde | Prvky |
|---|---|
| Hotový systém | **figure**: Rigging, Forward Kinematics (FK), Animation Controller, Animation State Machine, Animation Blending, Animation Transitions, Animation Layers, Procedural Animation, Hand Animation, Weapon Animation, Idle Animation, Walking Animation, Running Animation, Sprint Animation, Jump Animation, Falling Animation, Landing Animation, Climbing Animation, Swimming Animation, Attack Animation, Hit Reaction, Death Animation, Interaction Animation, Physics-Based Animation, Ragdoll Physics<br>**weapons**: Reload Animation<br>**objects**: Object Animation<br>**camera**: Cinematic Animation |
| Karta | **animace-a-pohyb**: Skeletal Animation, Root Motion, Environmental Animation, Cloth Animation, Animation Blend Trees, Animation Retargeting<br>**ohyb-kostmi**: Bone Animation, Skinning, Inverse Kinematics (IK)<br>**rostliny-a-vitr**: Hair Animation |
| Nebude | **potřebuje snímání herce, použij hotový soubor GLB**: Motion Capture, Facial Animation, Finger Animation, Eye Tracking, Lip Sync |

## Fyzika a kolize

| Kde | Prvky |
|---|---|
| Hotový systém | **world**: Physics Engine, Collision Detection, Collision Resolution, Collision Meshes, Bounding Boxes (AABB), Bounding Spheres, Box Colliders, Sphere Colliders, Raycasting, Line Tracing, Rigid Body Physics, Static Bodies, Dynamic Bodies, Kinematic Bodies, Gravity System, Mass, Friction, Restitution, Linear Velocity, Forces, Impulses, Water Physics, Buoyancy<br>**combat**: Projectile Physics<br>**effects**: Destruction Physics<br>**vehicle**: Vehicle Physics, Wheel Physics, Suspension<br>**ropes**: Joints, Constraints, Spring Physics, Rope Physics, Soft Body Physics, Cloth Physics<br>**figure**: Ragdoll Physics |
| Karta | **fyzika-a-hry**: Mesh Colliders, Convex Colliders<br>**spoje-a-lana**: Collision Layers, Collision Masks, Collision Groups, Capsule Colliders, Shape Casting, Density, Air Resistance, Drag, Angular Velocity |
| Nebude | **v prohlížeči na běžné kartě moc pomalé**: Fluid Simulation |

## Geometrie

| Kde | Prvky |
|---|---|
| Karta | **geometrie-a-mesh**: 3D Models, Static Meshes, Procedural Meshes, Vertices, Edges, Faces, Normals, Tangents, Mesh Deformation, Polygon Count<br>**styl-a-barvy**: Low Poly Models<br>**sculpting**: High Poly Models<br>**nacitani-modelu**: Skeletal Meshes, Mesh Optimization<br>**optimalizace**: LOD (Level of Detail)<br>**uv-a-peceni**: UV Mapping, UV Unwrapping |

## Materiály a textury

| Kde | Prvky |
|---|---|
| Hotový systém | **effects**: Decals |
| Karta | **materialy**: Materials, PBR Materials, Standard Materials, Physical Materials, Surface Properties, Material Instances, Material Variations, Subsurface Scattering, Transparency, Refraction, Reflection, Emissive Materials, Metallic, Roughness, Specular, Opacity Maps<br>**efekty-a-shadery**: Shaders, Shader Graph, Tessellation<br>**textury-a-detaily**: Texture Mapping, Albedo / Base Color, Normal Maps, Roughness Maps, Metallic Maps, Height Maps, Displacement Maps, Emission Maps, Specular Maps, Detail Maps, Texture Compression, Procedural Textures, Displacement Mapping, Parallax Mapping, Texture Atlases<br>**uv-a-peceni**: Ambient Occlusion, Ambient Occlusion Maps |
| Nebude | **malým hrám v prohlížeči nepomůže**: Texture Streaming |

## Osvětlení a stíny

| Kde | Prvky |
|---|---|
| Karta | **osvetleni**: Directional Light, Point Light, Spot Light, Area Light, Ambient Light, Hemisphere Light, Emissive Lighting, Dynamic Lighting, Static Lighting, Environment Lighting, HDR Lighting, Light Attenuation, Shadow Mapping, Soft Shadows, Hard Shadows, Real-Time Shadows, Shadow Bias, Shadow Resolution<br>**uv-a-peceni**: Baked Lighting, Baked Shadows, Ambient Occlusion, Global Illumination (GI)<br>**efekty-a-shadery**: Volumetric Lighting, Light Shafts, God Rays, Light Scattering<br>**efekty-obrazu**: Cascaded Shadow Maps, Contact Shadows, Reflection Probes, Light Probes, Screen Space Ambient Occlusion (SSAO) |
| Nebude | **potřebuje výkonný herní engine**: Ray-Traced Shadows |

## Kamera

| Kde | Prvky |
|---|---|
| Hotový systém | **camera**: First-Person Camera, Third-Person Camera, Cinematic Camera, Fixed Camera, Follow Camera, Orbit Camera, Camera Collision, Camera Constraints, Camera Smoothing, Camera Interpolation, Camera Shake, Camera Recoil, Camera Bobbing, Camera Zoom, Field of View (FOV), Camera Occlusion, Camera Switching, Camera Transitions, Cinematic Camera Rails, Screen Shake, Free Camera, Spectator Camera |
| Karta | **efekty-obrazu**: Depth of Field (DoF), Motion Blur, Lens Effects |

## Svět a prostředí

| Kde | Prvky |
|---|---|
| Hotový systém | **world**: World Boundaries, Navigation Areas, Lakes<br>**objects**: Interactive Environment, Destructible Environment, Checkpoints, Props<br>**enemies**: Spawn Points<br>**story**: Hidden Areas, Secret Locations, Environmental Storytelling<br>**things**: Bridges, Rivers, Waterfalls |
| Karta | **proceduralni-svet**: World Generation, Terrain Generation, Procedural Generation, World Streaming, World Partitioning, Caves, Terrain Sculpting<br>**navrh-hry**: Level Design, Map Design, Safe Zones<br>**ostrov-a-krajina**: Landscape, Mountains, Valleys, Oceans, Rocks, Environmental Assets<br>**rostliny-a-vitr**: Vegetation, Trees, Grass, Environmental Animation<br>**stavby-a-spoje**: Buildings, Architecture, Exterior Design<br>**interier**: Interior Design<br>**doprava-po-cestach**: Roads |

## Umělá inteligence

| Kde | Prvky |
|---|---|
| Hotový systém | **enemies**: AI Controller, AI Perception, AI Senses, Vision System, Hearing System, Detection System, Awareness System, State Machines, Finite State Machines (FSM), Steering Behaviors, Obstacle Avoidance, Squad AI, Enemy Patrol System, Enemy Combat AI, Enemy Search System, Enemy Alert System, Enemy Flee System, Companion AI, Boss AI, Dynamic Difficulty<br>**world**: Navigation Mesh (NavMesh), Pathfinding, A* Algorithm |
| Karta | **nepratele-a-chovani**: Dijkstra Algorithm, Hierarchical State Machines, Utility AI, Crowd Simulation, Behavior Trees, Procedural Decision Making |
| Nebude | **hra běží bez modelu, rozhovory jsou napsané předem**: NPC Dialogue AI<br>**do malé hry zbytečné, stavy stačí**: Goal-Oriented Action Planning (GOAP), Reinforcement Learning |

## Herní mechaniky

| Kde | Prvky |
|---|---|
| Hotový systém | **player**: Movement Mechanics, Stamina System, Respawn System<br>**combat**: Combat System, Melee Combat, Ranged Combat, Hit Detection, Damage System, Health System, Armor System, Shield System, Healing System<br>**weapons**: Weapon System, Shooting Mechanics, Aiming System, Object Throwing, Magic System<br>**enemies**: Stealth System, Detection Mechanics<br>**objects**: Interaction System, Checkpoint System, Fast Travel, Object Manipulation<br>**items**: Object Pickup, Inventory System, Equipment System, Crafting System, Resource Management, Loot System, Trading System, Economy System<br>**save**: Save / Load System<br>**story**: Quest System, Mission System, Dialogue System<br>**progress**: Skill System, Ability System, Progression System, Achievement System, Reward System |
| Karta | **navrh-hry**: Game Rules, Core Gameplay Loop, Puzzle System<br>**mesto-a-simulace**: Building System |

## Zbraně a boj

| Kde | Prvky |
|---|---|
| Hotový systém | **weapons**: Weapon Manager, Weapon Inventory, Weapon Switching, Weapon Classes, Weapon Upgrades, Weapon Recoil, Weapon Spread, Weapon Accuracy, Weapon Reload, Weapon Fire Modes, Muzzle Flash, Shell Ejection, Grenade System, Melee Weapons, Weapon Attachments<br>**combat**: Projectile System, Hitscan System, Bullet Physics, Bullet Impact, Bullet Penetration, Explosion System, Hitboxes, Hurtboxes, Damage Multipliers, Critical Hits, Headshots, Armor Penetration, Stagger System, Knockback, Death System<br>**effects**: Bullet Trails |
| Nebude | **modul drží mírný styl bez krve**: Gore / Dismemberment |

## Rozhraní

| Kde | Prvky |
|---|---|
| Hotový systém | **hud**: Main Menu, Pause Menu, Settings Menu, HUD (Heads-Up Display), Health Bar, Stamina Bar, Mana Bar, Shield Bar, Ammo Counter, Crosshair, Hit Marker, Damage Indicator, Compass, Minimap, Inventory UI, Equipment UI, Mission Objectives, Interaction Prompts, Notifications, Popups, Context Menus, Confirmation Dialogs, Progress Bar, Settings Sliders, Key Binding UI, Accessibility UI, Subtitles, Pause Overlay, Game Over Screen, Victory Screen, Tooltips, Credits Screen, World Map<br>**story**: Quest Log, Dialogue UI<br>**progress**: Skill Tree UI, Scoreboard |
| Karta | **ladeni-a-vykon**: Loading Screen |

## Zvuk

| Kde | Prvky |
|---|---|
| Hotový systém | **sound**: Audio Manager, Sound Effects (SFX), Background Music, Ambient Sounds, Environmental Audio, Character Sounds, Footsteps, Weapon Sounds, Explosion Sounds, Impact Sounds, UI Sounds, Spatial Audio, 3D Audio, Positional Audio, Stereo Audio, Audio Attenuation, Audio Filters, Dynamic Music, Adaptive Audio, Audio Mixing, Audio Bus, Volume Controls, Reverb, Echo |
| Karta | **zvuk**: Occlusion, Audio Streaming, Surround Sound |
| Nebude | **hlas musí dodat uživatel jako soubor**: Voice Acting, Dialogue Audio, Voice Over, Lip Sync Integration |

## Efekty

| Kde | Prvky |
|---|---|
| Hotový systém | **effects**: Particle System, Particle Emitters, Smoke, Fire, Sparks, Dust, Debris, Explosions, Water Splashes, Magic Effects, Energy Effects, Muzzle Flash, Bullet Impact Effects, Shockwaves, Trails, Decals, Hit Effects, Death Effects, Dissolve Effects<br>**hud**: Screen Effects<br>**weather**: Lightning Effects<br>**weapons**: Weapon Trails |
| Karta | **pocasi-a-portal**: Rain Effects, Snow Effects, Fog Effects<br>**efekty-a-shadery**: Chromatic Aberration, Bloom, Color Grading, Screen Space Effects, Particle Collisions<br>**efekty-obrazu**: Distortion, Heat Haze, Lens Flare |
| Nebude | **modul drží mírný styl bez krve**: Blood Effects |

## Počasí a čas

| Kde | Prvky |
|---|---|
| Hotový systém | **weather**: Day / Night Cycle, Time System, Sun Position, Moon Position, Dynamic Sky, Clouds, Storms, Lightning, Thunder, Sandstorms, Weather Transitions, Weather Effects on Gameplay, Wet Surface System, Snow Accumulation, Puddles |
| Karta | **pocasi-a-portal**: Rain, Snow, Fog, Mist<br>**rostliny-a-vitr**: Wind, Wind-Driven Vegetation<br>**efekty-a-shadery**: Skybox, Sky Dome, Water Simulation |
| Nebude | **v prohlížeči na běžné kartě moc pomalé**: Volumetric Clouds |

## Logika a stavba hry

| Kde | Prvky |
|---|---|
| Hotový systém | **game**: Game Manager, Game State Manager, Component System, Entity Manager, Event System, Event Bus, Message System, Gameplay Framework, Game Loop, Update Loop, Fixed Update, Delta Time, Time Manager, State Management, Configuration System, Modular Architecture, Dependency Management<br>**effects**: Object Pooling<br>**world**: Trigger System<br>**objects**: Interaction Framework<br>**save**: Data Serialization<br>**debug**: Debug Tools, Logging System |
| Karta | **prechod-scen**: Scene Manager, Level Manager<br>**nacitani-modelu**: Resource Manager, Asset Manager<br>**ladeni-a-vykon**: Plugin System, Layer System, Tag System |
| Nebude | **do malé hry zbytečné, události a systémy stačí**: Entity Component System (ECS), Scripting System |

## Příběh

| Kde | Prvky |
|---|---|
| Hotový systém | **story**: Story, Main Plot, Side Stories, Lore, World Building, Characters Backstories, Environmental Storytelling, Dialogue Trees, Dialogue Choices, Branching Narratives, Quest Chains, Main Quests, Side Quests, Mission Briefings, Journals, Codex, Narrative Events, Story Flags, Multiple Endings<br>**camera**: Cutscenes, Cinematics<br>**items**: Collectibles, Item Descriptions |

## Hra více hráčů

| Kde | Prvky |
|---|---|
| Nebude | **vyžaduje server na internetu a účty hráčů**: Networking System, Client-Server Architecture, Dedicated Servers, Peer-to-Peer, Network Manager, Network Replication, State Synchronization, Client Prediction, Server Reconciliation, Interpolation, Lag Compensation, Hit Validation, Matchmaking, Lobby System, Party System, Team System, Chat System, Voice Chat, Player Authentication, Anti-Cheat, Server Browser, Leaderboards, Cross-Play, Cross-Platform Progression, Connection Management, Reconnection System |

## Ekonomika a postup

| Kde | Prvky |
|---|---|
| Hotový systém | **items**: Currency, Shops, Trading, Item Rarity, Loot Tables, Drop Rates, Crafting Resources<br>**weapons**: Upgrades, Weapon Progression<br>**progress**: Experience Points, Leveling, Skill Points, Skill Trees, Unlockable Content, Achievements, Challenges, Daily Missions, Rewards, Character Progression, Statistics |
| Nebude | **placený obsah a žebříčky potřebují server**: Battle Pass, Leaderboards |

## Ukládání dat

| Kde | Prvky |
|---|---|
| Hotový systém | **save**: Save System, Load System, Auto Save, Manual Save, Save Slots, Checkpoint Saves, Inventory Serialization, Data Validation, Backup System, Save Versioning, Data Migration, Progress Tracking, World State Serialization<br>**hud**: Game Settings, User Preferences |
| Nebude | **vyžaduje server na internetu**: Cloud Saves, Player Profiles, Database Integration |

## Výkon

| Kde | Prvky |
|---|---|
| Hotový systém | **effects**: Object Pooling |
| Karta | **optimalizace**: Frustum Culling, LOD System, Mesh Instancing, GPU Instancing, Batching, Draw Call Optimization, Memory Management, Garbage Collection, Shader Optimization, Frame Time Analysis, Frame Rate Management, Dynamic Resolution, Resolution Scaling, Multithreading, Parallel Processing<br>**nacitani-modelu**: Async Loading, Compression, Asset Streaming<br>**proceduralni-svet**: Level Streaming<br>**ladeni-a-vykon**: Occlusion Culling, Backface Culling, Adaptive Quality, CPU Profiling, GPU Profiling |
| Nebude | **malým hrám v prohlížeči nepomůže**: HLOD, Texture Streaming, Network Optimization |

## Přístupnost

| Kde | Prvky |
|---|---|
| Hotový systém | **input**: Remappable Controls, Hold / Toggle Controls, One-Handed Controls<br>**hud**: Subtitle Options, Subtitle Size, Color Contrast, UI Scaling, Text Scaling, Audio Subtitles, Reduced Motion, Camera Shake Toggle, Visual Indicators, Accessibility Presets<br>**enemies**: Difficulty Settings<br>**camera**: Aim Assist |
| Karta | **rozhrani-a-ukladani**: Screen Reader Support, Colorblind Modes |

## Zkoušení

| Kde | Prvky |
|---|---|
| Hotový systém | **debug**: Collision Debugging, Physics Debugging, Animation Debugging, AI Debugging, Debug Console, Debug Overlay, Frame Time Graph, Hitbox Visualization, NavMesh Visualization, Physics Visualization, Memory Leak Detection, Stress Testing |
| Karta | **caste-chyby**: Error Logging, Regression Testing, Performance Testing, Functional Testing, FPS Counter<br>**navrh-hry**: Gameplay Testing, Playtesting<br>**ladeni-a-vykon**: Automated Testing, Integration Testing, Unit Testing |
| Nebude | **patří k vydání velké hry, ne do stavebnice**: Compatibility Testing, Network Debugging, Crash Reporting, Bug Tracking, Telemetry |

## Platforma a vydání

| Kde | Prvky |
|---|---|
| Hotový systém | **input**: Controller Compatibility, Platform Detection |
| Karta | **threejs**: WebGL, Browser Compatibility, Desktop Compatibility<br>**efekty-a-shadery**: WebGPU<br>**zvuk**: Web Audio API<br>**rozhrani-a-ukladani**: Mobile Compatibility, Fullscreen Mode, Window Management<br>**optimalizace**: Web Workers<br>**ladeni-a-vykon**: Resolution Support, Asset Bundling, Build Pipeline, Progressive Web App, Version Management |
| Nebude | **řeší obchod, kde hru vydáš**: Game Updates, Patch System, Installation System, Launcher, Platform SDK Integration |

## Pokročilá grafika

| Kde | Prvky |
|---|---|
| Hotový systém | **effects**: Destruction Simulation |
| Karta | **materialy**: Physically Based Rendering (PBR)<br>**threejs**: Forward Rendering, MSAA<br>**efekty-a-shadery**: SMAA, GPU Particles<br>**geometrie-a-mesh**: Procedural Geometry<br>**sculpting**: Dynamic Mesh Decimation<br>**animace-a-pohyb**: Procedural Animation<br>**uv-a-peceni**: Global Illumination<br>**efekty-obrazu**: Compute Shaders, Screen Space Reflections (SSR), FXAA, Volumetric Rendering, Signed Distance Fields |
| Nebude | **potřebuje výkonný herní engine**: Deferred Rendering, Forward+, Clustered Rendering, Ray Tracing, Path Tracing, Temporal Anti-Aliasing (TAA), Temporal Upscaling, FSR, DLSS, Distance Field Shadows, Virtual Texturing<br>**v prohlížeči na běžné kartě moc pomalé**: Real-Time Fluid Simulation |

## Často zapomínané

| Kde | Prvky |
|---|---|
| Hotový systém | **combat**: Hit Feedback<br>**effects**: Interaction Feedback, Decal Manager, Destruction Manager<br>**camera**: Camera Director<br>**enemies**: Spawn Director, Difficulty Director<br>**sound**: Footstep System<br>**world**: Surface Detection, Trigger Manager<br>**objects**: World Interaction<br>**save**: World Persistence<br>**story**: Hint System<br>**weather**: Material Interaction<br>**player**: Anti-Stuck System, Checkpoint Validation<br>**language**: Localization, Content Management |
| Karta | **herni-pocit**: Game Feel<br>**prechod-scen**: Screen Transitions<br>**navrh-hry**: Tutorial System |
| Nebude | **malá hra nesmí nic posílat ven**: Telemetry |
