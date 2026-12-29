# MODULES — mapa projektu Pustków Osiedle

## Architektura

Gra jest **vanilla WebGL2**: brak frameworka, brak buildu, brak zależności.
Stronę tworzy jeden dokument `index.html` (korzeń repo = korzeń strony
`czernia98.github.io/pustkowos./`), który ładuje 60 **klasycznych**
`<script src=…>` w stałej kolejności. Każdy plik deklaruje top-level
`const`/`let`/`function`, które są **globalne dla całej gry** — pliki
odwołują się do siebie bezpośrednio po nazwie, a **kolejność ładowania
jest jedynym mechanizmem zależności** (brak importów). `main.js`
(ostatni skrypt) zawiera pętlę gry: input, `reset()`, `valid()` i
rejestr systemów. `file://` jest wspieranym trybem lokalnym — dlatego
bez ES modules (moduły z `file://` się nie ładują) i dlatego audio
używa natywnego `window.Audio` (MP3) + głosów w base64.

## Twarde zasady

1. `index.html` zostaje **w korzeniu repo** (Pages serwowuje korzeń).
2. Tylko **względne** ścieżki w HTML/JS (strona żyje w podkatalogu).
3. **Klasyczne `<script>`, bez ES modules** — zamknięta decyzja (file://);
   nie „naprawiaj" tego na moduły.
4. **Kolejność `<script>` = kolejność zależności.** Zmiana miejsca pliku
   wymaga wpisu w tym dokumencie z uzasadnieniem. Dwa twarde okna —
   tabela kolejności ładowania.
5. **Merge do `main` = publikacja.** Nie ma pipeline'u deploya;
   `Wyslij-mape.cmd` to manualna awaryjna ścieżka (pinned commit).
6. **Pliki generowane** (`data/geodata.js`, `data/voices.js`,
   `data/numery-budynkow.json`) — zmienia się ich katalog, nigdy
   zawartość ręcznie.
7. **Logika gry nie jest przedmiotem refaktorów strukturalnych** —
   ruch deklaracji między plikami i renamenie entry pointów;
   ciała funkcji nie ruszamy.

## Mapa katalogów

| katalog | zawartość |
|---|---|
| **korzeń** | `index.html` (UI + lista `<script>`), `main.js` (pętla gry, rejestr systemów), `gameplay.css`, `AGENTS.md`, `.gitignore` |
| `world/` | `map`, `stadion`, `orlik`, `kosciol`, `district`, `galleryBlocks`, `nemo`, `shops`, `scene` |
| `world/landmarks/` | `fishing394`, `postOffice393`, `market305`, `garages304`, `church298` — jeden plik = jeden budynek (twarde okno, patrz niżej) |
| `data/` | `npcProfiles.js`, **generowane:** `geodata.js`, `voices.js`, `memoryVoices.js`, `numery-budynkow.json`, `Mapa-budynkow.svg/.html`, `indeks-test.html`; **surowe:** `pustkow.osm`, `budynki.gml`, `grunt.asc`, `dachy.asc`; **edycje:** `map-edits.json` |
| `assets/` | wszystkie `.mp3` i `.png` (`burp`, `drone`, `music background`) |
| `actors/` | `npcPopulation`, `trafficLanes`, `cars`, `traffic`, `bike`, `drone`, `hero`, `mother`, `ko`, `people`, `talk`, `cat`, `dog`, `pigeon`, `police`, `ambulance`, `ambulance/crew`, `districtLife`, `neighbours` |
| `systems/` | `daylight`, `store`, `fishing/shop`, `mushrooms`, `batons`, `clock`, `audio`, `audio/music`, `audio/sfx`, `throwing`, `gameplay`, `developer`, `settings`, `bedroom`, `opening`, `estateMemory` |
| `render/` | `faceGenerator`, `npcRenderer`, `shaders`, `renderer`, `minimap` |
| `tools/` | `Twarze.html`, `twarze.js`, `test-npc.cjs`, `editor-server.cjs`, `editor.js`, `editor.css`, `Edytor.cmd`, `Edytor.html`, `Zasieg.html`, `Mapa-6230191.bundle`, `import-map.cjs`, `indeks.cjs`, `makeVoices.ps1`, `makeMemoryVoices.ps1`, `memoryLines.json`, `test-estate-memory.cjs`, `Wyslij-mape.cmd` |
| `docs/` | `MODULES.md`, `RESTRUCTURE.md`, `MAPA.md`, `EDYTOR.md`, `RYBAK.md`, `CATS.md`, `PSY.md`, `GOLEBIE.md` |

`tools/` nie jest serwowane grze — to lokalna infrastruktura (edytor,
pipeline danych, skrypty release). `Edytor.cmd` robi `cd /d "%~dp0"`,
więc zmiana katalogu jest dla niego bezbolowa.

## Kreator twarzy

Otwórz `tools/Twarze.html` bezpośrednio lub z serwera w korzeniu repo.
Wybierz postać, ustaw rolę i wiek, zapisz NPC i użyj „Eksport do gry”.
Zastąp `data/npcProfiles.js` pobranym plikiem i odśwież grę. Lokalny zapis
kreatora nie zmienia gry. JSON v3 przechowuje wygląd, wiek i rolę pod ID
w `fixed` oraz `poolSeed` dla `npcPopulation.pool(seed)`. Import v1/v2
uzupełnia brakujące pola. Puste role fabularne dostają domyślne profile.
Zapisani przechodnie trafiają kolejno do dostępnych miejsc na trasach.

Po `districtLife.setup()` i utworzeniu właścicieli psów `spawnNeighbours()`
dodaje spacerowicza przy Jubilatce i sprzedawcę przy ladzie B394.
`npcRenderer.init()` buduje wspólne bufory trzech poziomów szczegółowości
i teksturę tablicową 128 × 128 z warstwą na NPC oraz rezerwą dla kierowcy
garażu. `drawPeople` przekazuje stawy do `npcRenderer.pose`. Rysowanie
następuje po aktorach przed graczem, z progami 12 i 35 m. Służby zachowują
istniejące mundury. Test danych i geometrii uruchamia `node tools/test-npc.cjs`.

Zachowaj kolejność opcji
przy rozbudowie lub zmień wersję i dodaj migrację. Atlas PNG zawiera
portrety od przodu z ubraniem, 16 × 16 pól po 128 px, wierszami od
lewego górnego rogu. Model 3D powstaje osobno z tych samych cech.

## Kolejność ładowania (60 slotów — stan docelowy)

Pogrubione = pliki nowe. **[OKNO]** = twarde okno: plik **musi** tam być.
Zmiana miejsca istniejącego pliku = błąd (tabela jest 1:1 z historią
kolejności dzisiejszego `index.html`).

| # | plik | rola |
|---|---|---|
| 1 | `world/map.js` | współrzędne na 950 px satelicie; `scale`, `buildings` (stopy OSM) |
| 2 | `data/geodata.js` | **[gen]** GUGiK NMT/NMPT + EGiB + OSM → `district` (bounds, structures, roads, landuse) |
| 3 | `world/stadion.js` | poligony OSM stadionu |
| 4 | `world/orlik.js` | dwa stopy Orlika (boiska) |
| 5 | `world/kosciol.js` | B015 — kościół; origin przy północnym porcie |
| 6 | `world/district.js` | `localMap`, `boundary`, siatka elewacji dzielnicy, `districtRoads`, dispatcher `makeDistrict()`; współdzielone pomocniki (`postPoint`, `garagePoint`, `garages`) |
| 7 | `world/galleryBlocks.js` | B400/B410 — jednotarczowa galeria dwukondygnacyjna |
| 8 | `world/nemo.js` | B020 — Nemo z basenem outdoor |
| 9 | `systems/daylight.js` | lokalna godzina słoneczna w minutach; `districtIllumination`/`districtSky`; `daylight` {setup, tick} |
| 10 | `render/shaders.js` | **[OKNO: po `daylight.js` — łańcuchki GLSL interpolują `${districtIllumination}`/`${districtSky}`; przed `renderer.js` — renderer odnosi się do `vs`/`fs`/`ink`/`quad`]** materiały GLSL (oświetlenie, ink, quad) |
| 11 | `render/renderer.js` | rura WebGL2: `box`, `batches`, shadow FBO, outline pass, `init` + centralna pętla `draw`; **właściciel globalnego `rad=Math.PI/180`** (używany przez pliki ładowane później) |
| 12 | `world/shops.js` | geometria witryn handlowych; fronty face lokalne -Z |
| 13 | `systems/store.js` | logika sklepu (metry od drzwi); `store.tick`; woła `updateFishingShop()` jako **hook** (nie jest to system z rejestru) |
| 14 | `systems/fishing/shop.js` | **logika** sklepu rybnego: `fishSeller`, `atFishingTill`, `greetFishingSeller`, `updateFishingShop`, `buyTent` |
| 15 | `systems/mushrooms.js` | muchomory: `gatherMushroom`, `forageCursor` |
| 16 | `systems/batons.js` | pałka policyjna: `spawnBaton` (upada przy K.O. właściciela), `gatherBaton`, `batons.tick` |
| 17 | `tools/editor.js` | `mapEditor.setup()` czyta dane z `window.psMap` serwera edytora, przez HTTP(S) pobiera `data/map-edits.json` z rewalidacją, a na file:// korzysta z zapisu lokalnego. Znacznik `<!--MAPDATA-->` leży tuż przed skryptem. |
| 18 | `world/landmarks/fishing394.js` | **[OKNO 18–22: buildery są wołane przez `makeDistrict()` w TOP-LEVEL `scene.js` — muszą się wczytać po `editor.js` (`mapEditor.group`) i po `renderer.js` (`box`), przed `scene.js`]** B394 — geometria sklepu rybnego |
| 19 | `world/landmarks/postOffice393.js` | **[OKNO]** B393 — poczta z maszt (393 m) |
| 20 | `world/landmarks/market305.js` | **[OKNO]** B305 — market z muralami |
| 21 | `world/landmarks/garages304.js` | **[OKNO]** B304 — rzęd garaży |
| 22 | `world/landmarks/church298.js` | **[OKNO]** B298 — stary kościół |
| 23 | `world/scene.js` | budowa świata top-level: grunt, drogi, plac, buildings-loop, drzewa, latarnie (**RNG `rand`/`pick` jest własnością tego pliku** — nie zmieniać kolejności), `inside()`, na końcu `makeDistrict()` |
| 24 | `actors/bike.js` | składak: `useBike`, `parkBike`, `ride` (lokalne współrzędne od osi tylnej) |
| 25 | `actors/drone.js` | quad DJI-style pilota z bloku 49: `startDroneView`, `droneRide`, `drone.tick` |
| 26 | `actors/hero.js` | gracz: mesh/pose, `health`/`fight`, `playerCamera`, `makeHero` |
| 27 | `actors/ko.js` | K.O.: `corpseState`, `deathCamera`, `backPrint` (animacja 2.6 s + respawn) |
| 28 | `systems/clock.js` | deklaracja `let townTime` — globalny zegar gry (slot = dawna pozycja deklaracji w `people.js`; inkrement zostaje w `people.tick`) |
| 29 | `render/faceGenerator.js` | wspólne przekroje 3D i rysy twarzy |
| 30 | `data/npcProfiles.js` | zapis ról i ziarna puli z kreatora |
| 31 | `actors/npcPopulation.js` | profil losowania i przypisania przed pierwszym wywołaniem resident |
| 32 | `actors/people.js` | rezydenci: `populateStreets`, `addWalker`, `nearWalker`, `startleWalkers`, `people.tick` (inkrementuje `townTime`), `drawPeople` |
| 33 | `actors/talk.js` | dialogi: `yells`, `protest`, `freeWalker`, `meetWalker`, `greetWalker`, `endConversation` |
| 34 | `actors/cat.js` | koty (dynamiczny spawn, `nextCatSpawn`): `petCat`, `cat.tick` |
| 35 | `actors/dog.js` | psy i właściciele (`people`, `cat`, `bike`), `dogs`, `spawnDogOwners`, `spawnDog`, `nearDog`, `petDog`, `startleDogs`, `dogBark`, `drawDogs`, `dog.tick`. Szczekanie woła `startlePigeons` i fasadę `sound` po załadowaniu skryptów |
| 36 | `actors/pigeon.js` | plac, dachy i tułacze (`district`, `daylight`, `cat`, `dog`, efekty `sfx` przez `sound` w czasie gry), `perches`, `pigeons`, `nearPigeon`, `feedPigeons`, `startlePigeons`, `moveFlock`, `drawPigeons`, `pigeon.setup/tick` |
| 37 | `data/voices.js` | **[gen]** głosy rezydentów w base64 (działa na file://, bez fetch) |
| 38 | `systems/settings.js` | panel ustawień: `preferences` (localStorage), V/N |
| 39 | `systems/audio/music.js` | muzyka background (pętla MP3) + logika V/N |
| 40 | `systems/audio/sfx.js` | efekty: walka (burp, swing, hit), pojazdy, koty, psy, gołębie, syrena, kroki |
| 41 | `systems/audio.js` | **fasada `sound`** (IIFE + `safe()` — błąd audio wyłącza audio bez łamania gry): właściciel trzech `window.Audio`; **API zewnętrzne bez zmian** (`sound.*` z reszty gry) |
| 42 | `systems/throwing.js` | ekwipunek i rzuty (rzucić można tylko pustą butelkę); `throwing` |
| 43 | `systems/gameplay.js` | `gameplay.tick` (meal/interakcje) **i** `gameplay.combat` (walka) — dwa entry pointy, bo w pętli między nimi siedzi `throwing` |
| 44 | `actors/trafficLanes.js` | geometria dróg: `roadPoints`, `lane`, `planPoint`, `drivingLine`, `junctions` (**kod top-level** — musi działać przed `traffic.js`), `junctionLimit` |
| 45 | `actors/cars.js` | `estateCars` buduje 12 modeli aut cywilnych i rysuje je instancyjnie. Po utworzeniu parkingów w `scene.js`, przed przydzieleniem modeli kierowcom w `traffic.js`. |
| 46 | `actors/traffic.js` | runtime/AI ruchu: `traffic.tick`, `carPoint`, `driverTick`, `moveCar`, garaże (`updateGarages`, `garageSwing`), `buildTraffic(eye)` (wołany co klatkę z renderera) |
| 47 | `actors/police.js` | pojedynczy F109 patrolujący pasy; pościg; `officer` w walce |
| 48 | `actors/ambulance/crew.js` | animacja załogi: `stretcherPose`, `rescueWalk`, `crewToRear`, `finishRescue` |
| 49 | `actors/ambulance.js` | karetka: `rescueQueue`, `callAmbulance`, `dispatchEmergency`, `ambulance.tick`, `rescueAtlas` |
| 50 | `actors/districtLife.js` | życie dzielnicy (zegar decyduje o destynacjach): zdarzenia, `districtLife.tick` |
| 51 | `actors/mother.js` | Matka, ok. 50 lat, śliwkowy szlafrok i długie ciemne włosy. Po aktorach, przed panelem. Model wywołuje `makeHero` podczas renderowania, bez osobnego ticka. |
| 52 | `systems/developer.js` | panel dewelopera: teleporty, pory dnia, debug (F2) |
| 53 | `render/minimap.js` | minimapa 2D (`radar` 400×400): `minimap.toggleMap` |
| 54 | `systems/bedroom.js` | Pokój, rekwizyty, pozy i kadry po wczytaniu modeli bohatera i Matki. |
| 55 | `systems/opening.js` | Reżyseria intro po definicji pokoju, przed startem gry. Korzysta z `systems/opening.css`. |
| 56 | `render/npcRenderer.js` | program WebGL2 i animowane siatki po definicjach aktorów, przed init |
| 57 | `data/memoryVoices.js` | **[gen]** teksty i nagrania mieszkańców, przed modułami rozmów o graczu |
| 58 | `actors/neighbours.js` | Krysia i Jadzia, trasy z districtLife, interakcje i modele zakupów |
| 59 | `systems/estateMemory.js` | pamięć mieszkańców, plotki, kasa i dialogi przestrzenne po definicjach aktorów i audio |
| 60 | `main.js` | **pętla gry**: `tick(now)`, input (pointer-lock/klawiatura), `reset()`, `valid()`, rejestr systemów; start `tick(last)` |

## Intro

Przed pierwszym krokiem symulacji `opening.setup()` pokazuje menu. „Start gry” rozpoczyna intro, a „Deweloper” przechodzi prosto na mapę w miejscu zakończenia sceny. Panoramy powstają z bieżącej geometrii mapy. Przy ograniczonym ruchu wyświetla się jeden kadr. Tryb `#edytor` pomija tę ścieżkę. Podczas intro wyłącznie `opening.tick(now)` prowadzi kamerę i dźwięk. Esc i zakończenie sekwencji uruchamiają tę samą funkcję powrotu do gry przed prawą klatką bloku (717, 397).

- 0–13 s obejmuje tytuł i lot do okna. Ostatnie 7 s to wyjście i obrót kamery.
- Wnętrze korzysta z czasu lokalnego `t = clock - 13`. Kadry i animacje zmienia się w `bedroom.pose`, wyposażenie w `bedroom.build`. Renderowanie omija geometrię osiedla i używa osobnego oświetlenia.
- `assets/intro.mp3` cichnie do 30% w momencie obrotu pokrętła. Od 44 s zegar śledzi `assets/matka intro.mp3`. Po zmianie głosu trzeba zmienić obwiednię `lips` (RMS co 40 ms) i dostosować długość dialogu (obecnie 25 s). Przełącznik dźwięku intro nie zapisuje preferencji.

## Kontrakty modułów

`gameReady` w `main.js` kończy się po uruchomieniu gry. `startGame()` czeka na
`mapEditor.setup()` przed tworzeniem tras NPC, inicjalizacją WebGL i menu.
Test obsługi błędów pobierania i kopii mapy uruchamia `node tools/test-map-loading.cjs`.

Moduły z cyklem życia przyjmują formę `const <modul> = { build, setup, tick }`
(z dowolnym podzbiorem). `main.js` przed pierwszym tikem woła **setup**,
a potem co tik iteruje **rejestr** w tej dokładnej kolejności (kolejność
jest nośna — `daylight` przed `districtLife`, `throwing` między `meal`
a `combat`):

| # w pętli | moduł | build | setup (przed pętlą) | tick |
|---|---|---|---|---|
| — | `world/*` + `world/landmarks/*` | top-level `scene.js` (budowla) + `makeDistrict()` (landmarks, okno 18–22) | — | — (rysowane z centralnego `draw` w `renderer.js`) |
| 1 | `systems/daylight` | — | `daylight.setup()` | `daylight.tick(dt)` |
| 2 | `actors/districtLife` | — | `districtLife.setup()` | `districtLife.tick(dt)` |
| 3 | `actors/people` | `populateStreets()` | — | `people.tick(dt)` |
| 3a | `actors/neighbours` | dwie seniorki przed init renderera | `neighbours.setup()` po ławce | `neighbours.tick(dt)` |
| 3b | `systems/estateMemory` | — | `restore()` po daylight.setup, `setup()` po utworzeniu seniorek | `estateMemory.tick(dt)` |
| 4 | `actors/cat` | — (spawn dynamiczny) | — | `cat.tick(dt)` |
| 5 | `actors/dog` | — | `spawnDogOwners()` po `districtLife.setup()`, poza wyborem dojeżdżających | `dog.tick(dt)` |
| 6 | `actors/pigeon` | — | `pigeon.setup()` po pierwszym `reset()` (pozycja gracza) | `pigeon.tick(dt)` |
| 7 | `actors/traffic` | — (`buildTraffic(eye)` co klatkę z `renderer.js`) | — | `traffic.tick(dt)` |
| 8 | `actors/ambulance` | — | — | `ambulance.tick(dt)` |
| 9 | `systems/batons` | — | — | `batons.tick(dt)` |
| 10 | `systems/gameplay` | — | — | `gameplay.tick(dt)` (meal) + `gameplay.combat(dt)` (walka) |
| 11 | `systems/throwing` | — | — | `throwing.tick(dt)` |
| 12 | `systems/store` | — | — | `store.tick(dt)` (wewnątrz: hook `updateFishingShop()`) |
| 13 | `actors/drone` | — | — | `drone.tick(dt)` |

Uwagi:

- **`draw` zostaje centralne w `renderer.js`** — pętla rysuje
  `draw*` (`drawPeople`, `drawAmbulance`, …) w swoim porządku; to
  oddzielny, większy refaktor poza tym PR.
- **`gameplay` ma dwa entry pointy** (`tick` = meal, `combat` = walka),
  bo dzisiejsza pętla woła `updateMeal()`, `updateThrows(dt)`,
  `combatTick(dt)` w tej kolejności — jeden `tick` nie zachowa
  przemiennie.
- **`updateFishingShop()`** to hook wołany z `store.tick`, nie system
  z rejestru (slot 14, logika sklepu rybnego).
- **`townTime`** — deklaracja w `systems/clock.js` (slot 28),
  inkrement `townTime+=dt` w `people.tick` (slot 29) — odwołanie
  między plikami rozwiązuje się w czasie wywołania (oba wczytane
  przed pierwszym tikem).
- **`rad`** — top-level global **właściciela `renderer.js`** (slot 11);
  nie przenosić — pliki ładowane po 11. (fishing, store, developer, …)
  od niego zależą.
- Krzyżowe odwołania po nazwie (`nearBike`, `petCat`, `greetWalker`,
  `callAmbulance`, `spawnBaton`, `shopFloor`, `reportCrime`, …)
  **zostają top-level globalnymi** — każdy moduł enumeruje swoje
  publiczne API w nagłówku pliku.

## Jak dodać moduł

1. **Plik** w właściwym katalogu + nagłówek (rola, publiczne API,
   zależności).
2. **Tag `<script>`** w właściwym slocie — moduł może używać tylko
   globali z plików wczytanych wcześniej; sprawdź twarde okna
   (sekcja kolejność ładowania).
3. **Wpis do rejestru** w `main.js`, jeśli ma `tick`/`draw`
   (dokładna pozycja w tablicy = porządek wywołań).
4. **Wiersz w tabeli** kolejności ładowania w tym dokumencie
   (z uzasadnieniem, jeśli łamie porządek względny).
5. **Weryfikacja:** `node --check` + harness (skill `pustkowos-testing`
   — logika + screenshots; lokalny, w `.qwen/`).

## Pipeline danych

Surowe dane → skrypty → generowane (nigdy edytowane ręcznie;
zmienia się tylko ich katalog):

- `tools/import-map.cjs` — OSM (`data/pustkow.osm`) + DEM
  (`data/grunt.asc`, `data/dachy.asc`) + GML (`data/budynki.gml`)
  → `data/geodata.js`
- `tools/indeks.cjs` — indeks numeracji → `data/numery-budynkow.json`,
  `data/Mapa-budynkow.svg/.html`, `data/indeks-test.html`
- `tools/makeVoices.ps1` — (PowerShell) generuje `data/voices.js`
  (głosy w base64)
- `tools/memoryLines.json` → `tools/makeMemoryVoices.ps1` (Windows PowerShell,
  głosy Microsoft Paulina i Adam, uruchom z korzenia repo) → `data/memoryVoices.js`.
  Pliku wynikowego nie edytuj ręcznie. Audio dekoduje fragmenty na żądanie.
  Test domeny i zgodności nagrań uruchamia `node tools/test-estate-memory.cjs`.

## Reguły wydania

- `main` = publiczna strona (`czernia98.github.io/pustkowos./`).
- **Merge do `main` = publikacja** — nie ma osobnego pipeline'u deploya.
- Rozwój: lokalny serwer (`python3 -m http.server` z korzenia repo,
  albo `tools/Edytor.cmd` → `editor-server.cjs` dla edytora).
- `tools/Wyslij-mape.cmd` — **awaryjny** manualny push pinned commita,
  nie workflow.

## Szczegółowość budynków

Poza edytorem `createSectorMesh` grupuje instancje z `batches[1]` i
`batches[2]` oraz na Wysokich z `batches[0]` w sektory 32 × 32 m.
`sectorView` sprawdza sfery sektorów względem kadru, także podczas zoomu.
Sąsiednie zakresy bufora GPU są rysowane razem, z pominięciem dużych
przerw. Bramy mają osobne miejsce na początku bufora. Po zmianie mapy
sektory są odbudowywane przy następnym użyciu. Edytor i cienie korzystają
z geometrii niezależnej od kadru kamery.

Profile Niskie i Średnie poza edytorem używają `createBuildingLOD` w `render/renderer.js`.
`world/scene.js` i `world/district.js` zapisują zakresy konstrukcji w `buildingSpans`.
Edytor przy każdej odbudowie uzupełnia `mapEditor.facades` o okna i drzwi.
Zakresy są rozłączne i uporządkowane według przesunięcia w `batches[0]`
(początek włącznie, koniec wyłącznie, jednostką jest float, 11 na instancję).

Odległość do sfery sektora 24 × 24 m wyznacza poziom detali z histerezą
przy oddalaniu. Średnie mają progi 50 i 130 m. Niskie mają progi 25, 75
i 180 m. Za ostatnim progiem Niskie zachowują bryły bez okien i drzwi.
Do cieni trafiają
uproszczone konstrukcje ze wszystkich sektorów, także spoza kadru.
Bufor pełnej geometrii pozostaje dostępny dla edytora i profilu Wysokie.
Zmiana mapy unieważnia kopię, a ruch bram aktualizuje obydwa bufory.

## Indeks kolizji i pomiary CPU

`world/scene.js` rejestruje obrócone prostokąty z `area()` w siatkach
o komórkach 6 m. Współrzędne i promień wywołań `solid.hit(x,z,r,y)`
i `clear.hit(x,z,r)` są w jednostkach mapy, wysokość jest w metrach.
`clear` rezerwuje teren podczas budowy świata. Przemalowanie dróg w edytorze
nie zmienia rezerwacji. `solid.addSpecial(test)` rejestruje osobne predykaty
np. bram garaży, sprawdzane na bieżąco. Promienie powyżej 4 dla `solid`
lub 5 dla `clear` uruchamiają pełny skan.

Narzędzia Node uruchamia się z korzenia repo, bez instalowania pakietów.

| Polecenie | Wynik |
|---|---|
| `node tools/test-collisions.cjs` | Izolowany test obu indeksów na obrysach z geodanych |
| `node tools/measure.cjs` | CPU i statystyki wywołań WebGL z indeksem |
| `node tools/measure.cjs --graphics=medium` | Ten sam pomiar dla wybranego profilu (`low`, `medium`, `high`) |
| `node tools/measure.cjs --scan` | Ten sam scenariusz z pełnym skanem, indeks nadal powstaje przy starcie |
| `node tools/measure.cjs --verify` | Porównanie każdego zapytania z pełnym skanem podczas budowy i symulacji |
| `node tools/measure.cjs --profile` | Czasy funkcji i klatek z aktywnym A*, można połączyć z `--scan` |

Porównuj te same scenariusze w osobnych procesach, najlepiej w kilku
powtórzeniach. Stałe ziarno, klawisz W i krok 1/60 s obowiązują dla trzech
kolejnych odcinków po 300 klatek. Pierwszy obejmuje rozgrzewkę. Sprawdź
przemieszczenie gracza i liczbę iteracji A*. Profilowanie dodaje narzut,
a tryb weryfikacji wykonuje obie wersje każdego zapytania. Do porównań
czasu całej klatki używaj przebiegów bez obu tych opcji.

`selfMs` pomija czas innych profilowanych funkcji wywołanych wewnątrz,
`inclusiveMs` go uwzględnia. `heapDelta` to zmiana rozmiaru użytej sterty
w bajtach, zależna również od GC. `uploadBytes` sumuje dane buforów
przekazane przez `bufferData` i `bufferSubData`. WebGL, DOM i Canvas2D są
symulowane. Raster podłoża jest pusty, więc rozmieszczenie roślin może
się różnić od gry. Wyniki nie mierzą czasu GPU ani FPS w przeglądarce.

## Matka

Model pozostaje ukryty do wywołania `mother.place(x,z,dir)` (jednostki mapy, kierunek w radianach). W scenie można ustawić `mother.pose.turn` (obrót głowy w radianach) i `mother.pose.speech` (otwarcie ust 0–1). Po scenie wywołaj `mother.hide()`. Podgląd w panelu dewelopera → Świat → Postacie.
