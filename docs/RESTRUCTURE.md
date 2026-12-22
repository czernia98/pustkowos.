# Plan restrykturyzacji — Pustków Osiedle

> **Status:** plan zatwierdzony w całości (włącznie z krokami oznaczonymi „opcjonalnie").
> Wykonanie = **jeden PR** na gałęzi `kuba-struktura` (z `main` = 95f565e),
> cztery kroki jako osobne commity (sekcja 6).
>
> **Główny cel: ZERO zmiany zachowania gry.** Całość to przeniesienia plików,
> standaryzacja punktów wejścia i dokumentacja. Każdy commit musi zostawiać grę
> w pełni działającą — PR jest bisectowalny, a każdy krok można wycofać osobno.

---

## 0. Po co i czego nie wolno złamać

**Dziś:** ~35 plików w korzeniu, 33 tagi `<script>` + jedna inline-pętla gry
w `index.html`, ~130 globalnych identyfikatorów powiązanych wyłącznie
kolejnością ładowania. Największe pliki: `district.js` (~695), `renderer.js`
(~609), `traffic.js` (~422), `audio.js` (~364), `fishing.js` (~362),
`people.js` (~358), `ambulance.js` (~356), `hero.js` (~339).

**Cel struktury:**
1. jeden dokument (`docs/MODULES.md`), z którego deweloper i agent AI
   orientują się w projekcie bez czytania kodu;
2. dodawanie nowego modułu **bez edycji centralnej pętli** (rejestr systemów
   w `main.js`);
3. jeden plik = jedna odpowiedzialność (budynek, system, warstwa renderu)
   — 30–250 linii zamiast 350–700, więc praca nad jednym elementem nie
   wymaga ciągnięcia reszty pliku do kontekstu;
4. wszystkie te trzy rzeczy **przetrwają** ograniczenia GitHub Pages.

**Twarde zasady** (naruszenie = krok nie do merge):
1. `index.html` zostaje **w korzeniu repo** — Pages serwowuje korzeń repo
   jako korzeń strony (`czernia98.github.io/pustkowos./`).
2. Tylko **względne** ścieżki w HTML/JS (strona żyje w podkatalogu).
3. **Klasyczne `<script>`, bez ES modules** — Pages by je obsłużył, ale
   udokumentowany lokalny workflow `file://` (Chrome/Edge) modułów z
   `file://` nie załaduje. Decyzja zamknięta; zapisana w MODULES.md, żeby
   nikt (w tym agent) nie „naprawiał" tego na moduły.
4. **Kolejność `<script>` = kolejność zależności.** Zmiana miejsca pliku
   wymaga wpisu w tym dokumencie z uzasadnieniem. Dwa twarde okna —
   sekcja 2.2.
5. **Merge do `main` = publikacja.** Nie ma osobnego pipeline deploya;
   `Wyslij-mape.cmd` to manualna awaryjna ścieżka (pinned commit), nie workflow.
6. **Pliki generowane** (`data/geodata.js`, `data/voices.js`,
   `data/numery-budynkow.json`) — zmienia się ich katalog, nigdy zawartość
   ręcznie.
7. **Logika gry nie jest przedmiotem zmian.** Kroki 2–4 nie edytują ciał
   funkcji — przenoszą deklaracje między plikami (i renomeniują entry
   points w kroku 3).

---

## 1. Krok 1 — Dokumentacja (`docs/`)

### 1.1 `docs/MODULES.md` (nowy)
Mapa projektu dla ludzi i agentów. Zawartość:
- architektura jednym akapitem: globalny namespace, klasyczne skrypty,
  brak buildu, `index.html` jako korzeń strony;
- mapa katalogów (sekcja 2.1) z rolą każdego katalogu;
- **pełna kolejność ładowania** (sekcja 2.2) z jedną linijką roli na plik
  i zaznaczonymi twardymi oknami;
- tabele kontraktów modułów (sekcja 3) — które moduły mają
  `build`/`setup`/`tick`/`draw` i w jakiej kolejności `main.js` je woła;
- **„Jak dodać moduł"** — przepis w 5 krokach:
  1. plik w właściwym katalogu + nagłówek (rola, publiczne API, zależności);
  2. tag `<script>` w właściwym slocie — moduł może używać tylko globali
     z plików wczytanych wcześniej (okna z sekcji 2.2);
  3. wpis do rejestru systemów w `main.js`, jeśli ma `tick`/`draw`;
  4. wiersz w tabeli kolejności ładowania w tym dokumencie;
  5. weryfikacja: `node --check` + harness (skill `pustkowos-testing`).
- pipeline danych: surowe dane (`data/`) → skrypty
  (`tools/import-map.cjs`: OSM + DEM + GML → `data/geodata.js`;
  `tools/indeks.cjs` → `data/numery-budynkow.json`,
  `data/Mapa-budynkow.svg/.html`, `data/indeks-test.html`;
  `tools/makeVoices.ps1` → `data/voices.js`) → generowane (nigdy ręcznie);
- reguły wydania: `main` = publiczna strona, merge = publikacja,
  lokalny serwer do rozwoju, `Wyslij-mape.cmd` = awaryjny ręczny push.

### 1.2 `AGENTS.md`
- nowa sekcja **„Struktura"**: wskaźnik — *zanim zmienisz kod, przeczytaj
  `docs/MODULES.md`: mapa katalogów, kolejność ładowania, kontrakty,
  przepis na dodanie modułu. Zmiany muszą być zgodne z twardymi zasadami
  z sekcji 0 tego dokumentu.*
- aktualizacja sekcji „Odpalenie lokalne" pod nowe katalogi
  (`Edytor.cmd` idzie do `tools/` — zawartość .cmd bez zmian, bo robi
  `cd /d "%~dp0"`).

**Zysk:** wejście do projektu przez jeden dokument; agent nie zgaduje
konwencji. **Ryzyko:** zerowe (brak kodu).

---

## 2. Krok 2 — Katalogi i `main.js`

### 2.1 Docelowa mapa katalogów

| katalog | zawartość |
|---|---|
| **korzeń** | `index.html`, `main.js`, `gameplay.css`, `AGENTS.md`, `.gitignore` |
| `world/` | `map`, `stadion`, `orlik`, `kosciol`, `district`, `galleryBlocks`, `nemo`, `shops`, `scene` |
| `world/landmarks/` | `fishing394`, `postOffice393`, `market305`, `garages304`, `church298` (krok 4) |
| `data/` | generowane: `geodata.js`, `voices.js`, `numery-budynkow.json`, `Mapa-budynkow.svg/.html`, `indeks-test.html`; surowe: `*.osm`, `*.asc`, `*.gml`; `map-edits.json` (przeniesione z korzenia) |
| `assets/` | wszystkie `.mp3` i `.png` (burp, drone, music background, mapy, tekstury) |
| `actors/` | `trafficLanes`, `traffic`, `bike`, `drone`, `hero`, `ko`, `people`, `talk`, `cat`, `police`, `ambulance`, `ambulance/crew`, `districtLife` |
| `systems/` | `daylight`, `store`, `fishing/shop`, `mushrooms`, `batons`, `clock`, `audio`, `audio/music`, `audio/sfx`, `throwing`, `gameplay`, `developer` |
| `render/` | `shaders`, `renderer`, `minimap` |
| `tools/` | `editor-server.cjs`, `editor.js`, `Edytor.cmd`, `Edytor.html`, `import-map.cjs`, `indeks.cjs`, `makeVoices.ps1`, `Wyslij-mape.cmd` |
| `docs/` | `MODULES.md`, `RESTRUCTURE.md`, `CATS.md` |

### 2.2 Docelowa kolejność ładowania (stan końcowy PR, krok 4 wliczony)

Pogrubione = pliki nowe. **[OKNO]** = twarde okno — plik **musi** tam być
(nie można go ani przesunąć wcześniej, ani później).

```
 1  world/map.js
 2  data/geodata.js
 3  world/stadion.js
 4  world/orlik.js
 5  world/kosciol.js
 6  world/district.js
 7  world/galleryBlocks.js
 8  world/nemo.js
 9  systems/daylight.js
10  render/shaders.js            ← nowe [OKNO: po daylight.js — łańcuchki GLSL
                                   interpolują ${districtIllumination}/${districtSky};
                                   przed renderer.js — renderer odnosi się do vs/fs/ink/quad]
11  render/renderer.js
12  world/shops.js
13  systems/store.js
14  systems/fishing/shop.js      ← logika sklepu (stary slot fishing.js)
15  systems/mushrooms.js
16  systems/batons.js
    ── <!--MAPDATA--> (pozycja bez zmian, między batons a editor) ──
17  tools/editor.js
18  world/landmarks/fishing394.js   ← geometria (stary fishing.js) [OKNO:
19  world/landmarks/postOffice393.js  buildery są wołane przez makeDistrict()
20  world/landmarks/market305.js      wywoływany z TOP-LEVEL scene.js, więc muszą
21  world/landmarks/garages304.js     wczytać się: po editor.js (mapEditor.group)
22  world/landmarks/church298.js      i po renderer.js (box), przed scene.js]
23  world/scene.js
24  actors/bike.js
25  actors/drone.js
26  actors/hero.js
27  actors/ko.js                 ← nowe (K.O. z hero.js)
28  systems/clock.js             ← nowe (townTime; slot = dawnia pozycja deklarzacji
                                   w people.js — deklarzacja zostaje na tym samym
                                   miejscu względem reszty: przed people.js)
29  actors/people.js
30  actors/talk.js               ← nowe (dialogi z people.js)
31  actors/cat.js
32  data/voices.js
33  systems/settings.js
34  systems/audio/music.js       ← nowe
35  systems/audio/sfx.js         ← nowe
36  systems/audio.js             ← fasada `sound`, API zewnętrzne bez zmian
37  systems/throwing.js
38  systems/gameplay.js
39  actors/trafficLanes.js       ← nowe (geometria: roadPoints/planPoint/junctions…;
                                   wczytuje się przed traffic.js — `junctions` to
                                   kod top-level z dzisiejszego traffic.js)
40  actors/traffic.js
41  actors/police.js
42  actors/ambulance/crew.js     ← nowe (animacja załogi z ambulance.js)
43  actors/ambulance.js
44  actors/districtLife.js
45  systems/developer.js
46  render/minimap.js
47  main.js                      ← nowy (dawniej inline <script> w index.html)
```

Pozycje względne wszystkich dotychczasowych plików są **identyczne**
(zweryfikowano 1:1); nowe pliki wchodzą w opisanych slotach.

### 2.3 `main.js` (wyciągnięcie pętli gry)
- Ostatni inline-`<script>` z `index.html` (pętla `tick(now)`, input
  pointer-lock/klawiatura, `reset()`, `valid()`, stan gracza
  `x/z/y/yaw/pitch/keys/fly/stamina`, check `#edytor`, start `tick(last)`)
  jedzie do `main.js` — bez zmian treści.
- W `index.html` zostaje: linia `onerror` (przed skryptami), znacznik
  `<!--MAPDATA-->` (między `batons` a `editor`), markup UI, link do
  `gameplay.css` i lista 47 tagów `<script>`.

### 2.4 Drobne poprawki towarzyszące (każda kilka linii; pełna weryfikacja §5)

| plik | zmiana | powód |
|---|---|---|
| `tools/editor-server.cjs` | regex nazwy: dopuszcza podkatalogi, **zakazuje `..`** (normalizacja ścieżki + check przed `path.join`); `map-edits.json` → `data/map-edits.json` (względem `__dirname`); route PUT `data/map-edits.json` | serwer obsługuje dziś tylko nazwy płaskie (regex `^[\w .-]+$` odrzuca `/`) — po przeniesieniu plików do katalogów zaserwowałby 404 dla wszystkich; **jedyny krok w całym PRze, który dodaje nową logikę** — i dotyczy tylko narzędzia lokalnego, nie gry |
| `tools/editor.js` | `fetch('/map-edits.json')` → `fetch('data/map-edits.json')` | PUT na nowe miejsce (wywoływane tylko gdy `boot`/`window.psMap` istnieje, czyli lokalnie przez serwer; na Pages `boot` jest undefined → localStorage/file-picker, bez zmian) |
| `tools/Edytor.html` | redirect `index.html#edytor` → `../index.html#edytor` | plik idzie do `tools/` (uruchamiany stamtąd przez `Edytor.cmd`, który robi `cd /d "%~dp0"`) |
| `systems/audio.js` + `audio/music.js`, `audio/sfx.js` | `new window.Audio('burp.mp3')` → `'assets/burp.mp3'` itd. (3 nazwy: burp, drone, music background) | assety idą do `assets/` |
| `tools/import-map.cjs` | wejścia z `data/`, wyjście `data/geodata.js` (wywoływane z korzenia repo) | pipeline bez zmian logiki |
| `tools/indeks.cjs` | `Function(...)` dostaje `world/map.js`, `data/geodata.js`, `world/stadion.js`, `world/district.js`; wyjścia → `data/` (`numery-budynkow.json`, `Mapa-budynkow.svg/.html`, `indeks-test.html`) | jak wyżej; `districtRoads()` zostaje w `world/district.js`, więc źródła się zgadzają |
| `tools/makeVoices.ps1` | wyjście `voices.js` → `data/voices.js` | jak wyżej |
| `.qwen/skills/pustkowos-testing` (**tylko lokalnie, nie wchodzą do PR** — katalog jest w `.gitignore`) | korekta ścieżek harnessa pod nowe katalogi | weryfikacja wykonawcy |

### 2.5 Zyski / ryzyka kroku 2

**Zysk:** korzeń z ~35 plików → 4 pliki + 9 katalogów; pętla gry ma nazwę i
adres; narzędzia (edytor, pipeline) odseparowane od gry; wszystkie dane
(surowe, generowane, edycje) w jednym `data/`.

**Ryzyko: niskie.** Same przeniesienia + jedna nowa logika (regex serwera
edytora — narzędzie lokalne). Błędy są **głośne**, nie ciche: złamana ścieżka
= strona nie się ładuje (baner `onerror` / harness ReferenceError).
Weryfikacja: harness (logika + screenshots), curl editor-servera (GET
podkatalogów, PUT, iniekcja `psMap`, negatyw `../`), test `file://`,
po merge: live URL.

---

## 3. Krok 3 — Kontrakt modułów

**Zakres (celowo zawężony):** standaryzujemy **punkty wejścia cyklu życia**,
nie wszystkie krzyżowe odwołania.

### 3.1 Forma modułu
Każdy moduł z cyklem życia dostaje obiekt z opcjonalnymi metodami:

```js
const <modul> = { build(){...}, setup(){...}, tick(dt){...} };
```

### 3.2 Rejestr w `main.js`
Dzisiejsze wywołania z pętli (w tej dokładnej kolejności — **zachowujemy ją
1:1**, bo kolejność jest nośna, np. `daylight` przed `districtLife`,
`meal`/`combat` w `gameplay` po `throwing`):

| dziś (wywołanie) | docelowo (moduł) |
|---|---|
| `daylight.tick(dt)` | `daylight` (obiekt, bez zmian — do rejestru) |
| `districtLife.tick(dt)` | `districtLife` (obiekt, bez zmian — do rejestru) |
| `updatePeople(dt)` | `people.tick` |
| `updateCats(dt)` | `cat.tick` |
| `updateTraffic(dt)` | `traffic.tick` |
| `updateAmbulance(dt)` | `ambulance.tick` |
| `updateBatons()` | `batons.tick(dt)` (sygnatura ujednolicona; `dt` może być nieużywane) |
| `updateMeal()` + `combatTick(dt)` | `gameplay.tick` (obie sekwencyjnie, w dzisiejszej kolejności) |
| `updateThrows(dt)` | `throwing.tick` |
| `updateStore()` | `store.tick` |
| `updateDrone(dt)` | `drone.tick` |

Pętla w `main.js`: `const systems=[daylight,districtLife,people,cat,traffic,
ambulance,batons,gameplay,throwing,store,drone]; … for(const s of systems)
s.tick?.(dt)`. Nowa feature = 1 plik + 1 pozycja w tablicy.

### 3.3 Co zostaje globalne
Krzyżowe odwołania po nazwie (`nearBike`, `nearDrone`, `petCat`,
`greetWalker`, `callAmbulance`, `spawnBaton`, `shopFloor`, `reportCrime`,
`nearWalker`, `startleWalkers` …) **zostają top-level globalnymi** —
każdy moduł enumeruje swoje publiczne API w nagłówku, a MODULES.md trzyma
tabelę zależności. Pętla `draw` **zostaje w `renderer.js`** (centralne
`draw*` nie ruszamy — to oddzielny, większy refaktor; poza tym PRze).

**Zysk:** hub gry (`main.js`) jest czytelny (lista systemów zamiast 12
rozproszonych wywołań), dodanie modułu = 1 linia, agent odnajdzie cykl
życia modułu w jednym miejscu. **Ryzyko: niskie–średnie, mechaniczne** —
~12 modułów zmienia nazwę entry pointa; jedyny caller to `main.js`,
typo = głośny ReferenceError przy pierwszym ticku (harness), kolejność
wywołań bez zmian → zero zmiany zachowania.

---

## 4. Krok 4 — Rozbijanie dużych plików

### 4.0 Zasady wspólne
- **Tylko przeniesienia** — nie edytujemy ciał funkcji; jedyna zmiana w
  pliku źródłowym = usunięcie przeniesionych deklarzacji + aktualizacja
  nagłówka.
- **Okna kolejności** (§2.2): buildery wołane przez `makeDistrict()`
  (top-level `scene.js`) muszą leżeć między `editor.js` a `scene.js`;
  `shaders.js` między `daylight.js` a `renderer.js`.
- **Pomocniki współdzieleni zostają w pliku-właścicielu**:
  `district.js` trzyma `postAngle/postPoint/postCorner`,
  `garageAngle/garagePoint` (używane przez kilka landmarków),
  `garages` (tablica — konsumowana przez `garageSwing` w `traffic.js`
  i `syncGarageDoors` w `renderer.js`).
- **Determinizm RNG:** buildery zużywają `rand()` w kolejności narzuconej
  przez `makeDistrict()` — czyste przeniesienie deklarzacji **nie zmienia
  kolejności wywołań** → zrzuty ekranu po kroku muszą być **pikselowo
  identyczne** (tak to weryfikujemy, §5).
- Każdy podkrok = osobny commit, osobna weryfikacja.

### 4.1 `world/district.js` (~695) → `world/landmarks/`

| nowy plik | co przenosimy |
|---|---|
| `landmarks/postOffice393.js` | `postOffice393`, `plaque`, `pane` (lokalne) |
| `landmarks/market305.js` | `market305`, `marketArtwork` |
| `landmarks/garages304.js` | `garageShell`, `garageRow304` (tablica `garages` zostaje w `district.js`) |
| `landmarks/church298.js` | `oldChurch298`, `chapelPoster` |

**Zostaje w `district.js` (~230 linii):** `localMap`, `boundary`,
`heightGrid`, `elevation`, `worldH`, `fixedLevel`, `land/roofVertices`,
`buildGround`, `postAngle/postPoint/postCorner`, `garageAngle/garagePoint`,
`districtRoads`, `paintPostAccess`, `sportsSurfaces`, `roof`,
`makeDistrict()` (dispatcher po `district.structures`).

**Zysk:** B393 (flagowy budynek) i każdy inny landmark = plik 30–150 linii;
edycja jednego budynku bez 695 linii kontekstu; `makeDistrict` staje się
czytelną „listą zabudowy dzielnicy"; mniejsze konflikty merge (dwóch
agentów na różnych budynkach = różne pliki); 1:1 z ADR-ami (`post-office-b393`,
`market-b305`).

**Ryzyko: niskie.** Pułapki: (a) okno edycji (18–22) — udokumentowane,
błąd = głośny ReferenceError przy ładowaniu `scene.js`; (b) pomocniki
współdzielone — zostają we właścicielu; (c) RNG — kolejność wywołań
niezmienna (§4.0). Weryfikacja: screenshots 4 landmarków + panorama.

### 4.2 `render/renderer.js` (~609) → `render/shaders.js`
- **Do `shaders.js`:** łańcuchki GLSL `vs`, `fs`, `ink`, `quad`
  (`fs` interpoluje `${districtIllumination}`, `ink` `${districtSky}` —
  oba z `daylight.js` → slot 10, między `daylight` a `renderer`).
- **Zostaje:** `netBatch`, `gl`, `batches`, `box`, `program`, `init`
  (meshes, shadow FBO, outline pass, `syncGarageDoors`) — ~350 linii.

**Zysk:** GLSL (materiały, oświetlenie, efekty — najbardziej „tune'owane"
kawałek gry) oddzielony od rurki GL; edycja materiału nie ryzykuje kodu
FBO/outlines; ~600 linii shaderów to przeglądowalny czysty tekst.
**Ryzyko: bardzo niskie** — ruch łańcuchów; ten sam tekst → identyczny
wynik (weryfikacja pikselowa panoramy + sceny nocnej).

### 4.3 `actors/traffic.js` (~422) → `actors/trafficLanes.js`
- **Do `trafficLanes.js` (slot 39, wczytuje się pierwszy):** `roadPoints`,
  `lane`, `planPoint`, `drivingLine`, `junctions` (**kod top-level** —
  musi być w pliku, który działa wcześniej), `junctionLimit`.
- **Zostaje (runtime/AI):** `traffic`, `dispatch`, `carPoint`, `localCar`,
  `trafficSolid`, `outOfCar`, `walkDriver`, `driverTick`, `moveCar`,
  `garageCar`/`garageExit`/`updateGarages`/`garageSwing`,
  `updateTraffic`, `buildTraffic`.

**Zysk:** ~422 → 2×~210; czytelna linia „gdzie auto *może* jechać"
(geometria, testowalna izolowanie) vs „jak auto *jeździ*" (AI);
praca nad zachowaniem kierowcy bez geometrii w kontekście.
**Ryzyko: niskie–średnie.** Jedyna uwaga: `junctions` top-level —
rozwiązane slotem (39 przed 40). Weryfikacja: headless ruch (auto na
ulicach, wjazd do garażu) + screenshot ruchu.

### 4.4 `systems/fishing.js` (~362) → `systems/fishing/shop.js` + `world/landmarks/fishing394.js`
- **`fishing/shop.js` (stary slot 13, logika sklepu):** `atFishingTill`,
  `fishSeller`, `fishingMessage`, `greetFishingSeller`,
  `updateFishingShop`, `buyTent`.
- **`landmarks/fishing394.js` (okno 18–22, geometria):** `FISH_O`, `FISH_R`,
  `fishingWorld`, `fishingLocal`, `fishingFloor`, `originalShopFloor`,
  `fishingBlocked`, `fishingMural`, `fishing394`, `fishingGarage`,
  `fishingInterior`, `fishingCounter`, `fishingTent`, `fishRacks`, `fishTill`.
- Krzyżowe odwołania (np. `shop.js` → `fishingWorld`) rozwiązują się
  w czasie wywołania — oba pliki wczytane przed pierwszym tickiem.

**Zysk:** B394 (drugi flagowiec) dzielony na „jak wygląda" i „jak działa";
logika sklepu testowalna bez geometrii. **Ryzyko: niskie** (jak 4.1).

### 4.5 `actors/people.js` (~358) → `actors/talk.js` + `systems/clock.js`
- **`talk.js` (slot 30, dialogi = treść):** `yells`, `protest`,
  `freeWalker`, `meetWalker`, `greetWalker`, `endConversation`.
- **`clock.js` (slot 28):** deklaracja `townTime` (najczęściej cytowany
  global w projekcie; inkrement zostaje tam, gdzie dziś jest).
- **Zostaje w `people.js`:** `residents`, `resident`, `walk`,
  `populateStreets`, `cashier`, `nearWalker`, `startleWalkers`,
  `updatePeople`, `checkImpacts`, `drawPeople`, `pilot`.

**Zysk:** dialogi oddzielone od silnika NPC (dodawanie rozmów bez
dotkania pętli `update`); globalny zegar ma własny, nazwany plik.
**Ryzyko: bardzo niskie** (slot deklarzacji `townTime` bez zmian).

### 4.6 `actors/hero.js` (~339) → `actors/ko.js`
- **`ko.js` (slot 27):** `corpseState`, `deathCamera`, `backPrint`
  (animacja K.O. — osobny spec; por. docs: K.O. corpse death animation).
- **Zostaje:** mesh/pose bohatera, `makeHero`, `playerCamera`.

**Zysk:** spec K.O. (2.6 s animacja + respawn) = spójny plik 1:1;
mesh bohatera oddzielony od sekwencji śmierci.
**Ryzyko: bardzo niskie** (wołane w runtime z `gameplay`/`main`).

### 4.7 `actors/ambulance.js` (~356) → `actors/ambulance/crew.js`
- **`crew.js` (slot 42):** `stretcherPose`, `rescueWalk`, `crewToRear`,
  `finishRescue` (animacja załogi).
- **Zostaje:** `rescueQueue`, `callAmbulance`, `dispatchEmergency`,
  `emergencyNetwork`, `updateAmbulance`, `rescueAtlas`, `drawAmbulance`.

**Zysk:** flow K.O. → karetka → respawn (główna spec) rozpisany na
„dystrybucja" i „animacja". **Ryzyko: niskie.** Weryfikacja: pełny
headless K.O. → karetka → respawn.

### 4.8 `systems/audio.js` (~364) → `systems/audio/{music,sfx}.js` + fasada
- **`audio/music.js`:** pętla background, logika V/N (wybór/ton).
- **`audio/sfx.js`:** efekty (`sound.combat` — burp, gulp, swing, hit…).
- **`audio.js` (fasada):** `safe()` + interfejs `sound` — **API
  zewnętrzne bez zmian** (reszta gry woła `sound.*` i nie wie, co w środku).

**Zysk:** najbardziej „delikatny" moduł (asynchronia + `safe()`) rozpisany
na granicy muzyka/efekty; `window.Audio` dotyka tylko fasada.
**Ryzyko: średnie (subiektywne, nie mechaniczne)** — regresja audio może
być cicha; stąd: izolacja za fasadą, test ręczny (V/N, sfx walki, burp),
i osobny commit, który wycofuje się **sam** bez reszty PR.

### 4.9 Co daje krok 4 (podsumowanie zysków)
1. **Okno kontekstu:** 350–700 linii/plik → 30–250 — agent/deweloper
   pracuje nad jednym elementem bez reszty pliku;
2. **Plik = spec:** `ko.js` jest specem K.O., `crew.js` specem ratunku,
   `postOffice393.js` specem B393 — 1:1 z ADR-ami, łatwiejsze kody review;
3. **Mniejsze konflikty merge** (osobne pliki = osobne edycje);
4. **Jawne szwy:** gdzie kończy się geometria i zaczyna AI, gdzie
   dialog, gdzie rura GL — następna feature nie zgaduje.

### 4.10 Czy jest zagrożenie zepsucia logiki projektu / działania gry?

**Logika gry (fizyka, AI, mechaniki, RNG) nie jest w żadnym kroku
modyfikowana** — kroki 2–4 to ruch deklaracji między plikami i
standaryzacja nazw entry pointów. Realne, **techniczne** ryzyka:

| # | ryzyko | jak się przejawia | ochrona |
|---|---|---|---|
| 1 | **Kolejność ładowania** — dwa twarde okna (landmarks: `editor`→`scene`; shaders: `daylight`→`renderer`) | błąd = **głośny** ReferenceError/TDZ przy ładowaniu pliku, nie cicha zła logika | okna zapisane w §2.2 i MODULES.md; harness łapie przy pierwszym ticku |
| 2 | **Renaming entry points (krok 3)** | typo w odwołaniu = ReferenceError przy **pierwszym ticku** | `node --check` + harness; kolejność wywołań w rejestrze = dzisiejsza, 1:1 |
| 3 | **RNG determinizm** | zmiana kolejności wywołań `rand()` zmieniłaby rozmieszczenie drzew/budynków | czyste przeniesienie deklarzacji tej samej funkcji = ta sama kolejność wywołań; **weryfikacja: zrzuty pikselowo identyczne** |
| 4 | **Audio (4.8)** | jedyny kanał cichej regresji (asynchronia, subiektywny odbiór) | izolacja za nienaruszoną fasadą `sound`; test ręczny; osobny commit = osobny rollback |
| 5 | **Nowa logika** — regex editor-servera (krok 2) | nie dotyczy gry; najgorsze = lokalny edytor nie działa | testy curl (GET podkatalogi, PUT, negatyw `..`); serwer lokalny, nie na Pages |

**Werdykt:** scenariusza „zmiana zachowania wycieknie na produkcję
nieodczuwalnie" **nie ma** — wszystkie tryby awarii kroków 2–4 są głośne
(strona się nie ładuje / ReferenceError) albo odizolowane (audio, osobny
commit). Merge do `main` (publiczna strona) następuje dopiero po pełnym
§5; PR jest bisectowalny, więc ewentualny regression odnajduje się do
jednego commita i wycofuje go, nie ruszając `main`.

---

## 5. Weryfikacja (per krok i per PR)

1. **`node --check`** wszystkich `.js` (składnia) — po każdym commicie.
2. **Harness logika** (playwright, stub GL, **oś czasu absolutna** —
   `tick(now)` bez argumentu daje `dt=NaN`; ready-check przez `last`,
   nie `tick`) — łapie ReferenceError/TDZ. Skill: `pustkowos-testing`
   (lokalny, w `.qwen/`).
3. **Harness screenshots** (realny GL, `--use-angle=swiftshader-webgl`;
   gra zwalnia tam ~3–33×) — porównanie **pikselowe** przed/po:
   panorama dzielnicy, B393, B305, garaże B304, kościół, B394, noc
   (oświetlenie — ważno dla 4.2), ruch drogowy, K.O. → karetka, sklep.
4. **editor-server (curl):** GET `index.html` (iniekcja `window.psMap`
   przy znaczniku), GET z podkatalogów (`world/map.js`, `data/geodata.js`),
   PUT `data/map-edits.json` (200 + hash; 409 przy zły `If-Match`),
   negatyw: GET `../x` → 404.
5. **Smoke `file://`** (przeglądarka Windows na WSL2) — twarde zasady 1–3
   muszą działać lokalnie (muzyka = MP3, głosy = base64, brak fetch/CORS).
6. **Po merge (live):** `https://czernia98.github.io/pustkowos./` —
   dzielnica się ładuje, F2 otwiera edytor (na Pages: localStorage),
   flow K.O., sklep; porównanie z pre-merge screenshotami.

Kolejność obowiązkowa per commit: 1 → 2 → (3 dla kroków dotykających
wygląd/logikę) → (4 dla kroku 2) → merge dopiero po 5 i 6.

---

## 6. Kolejność commitów w PR (jeden PR, gałąź `kuba-struktura`)

| # | commit | zawartość |
|---|---|---|
| 1 | `docs: MODULES.md — mapa modułów, kolejność, kontrakty` | krok 1.1 |
| 2 | `docs: AGENTS.md — sekcja Struktura, ścieżki lokalne` | krok 1.2 |
| 3 | `refactor: main.js — pętla gry wyciągnięta z index.html` | krok 2.3 (jeszcze w korzeniu) |
| 4 | `tools: editor-server — podkatalogi, map-edits.json do data/` | **przed** ruchem katalogów (krok 2.4); bez niego commit 5 zostawiałby edytor złamany |
| 5 | `refactor: katalogi world/data/assets/actors/systems/render/tools` | krok 2.1+2.4 (wraz z ścieżkami audio, pipeline, Edytor.html, harness lokalny) |
| 6 | `refactor: kontrakty {build,setup,tick,draw} + rejestr w main.js` | krok 3 |
| 7 | `refactor: district.js → landmarks/ (393, 305, 304, 298)` | 4.1 |
| 8 | `refactor: renderer.js → shaders.js` | 4.2 |
| 9 | `refactor: traffic.js → trafficLanes.js` | 4.3 |
| 10 | `refactor: fishing.js → shop.js + fishing394.js` | 4.4 |
| 11 | `refactor: people.js → talk.js + clock.js; hero.js → ko.js` | 4.5 + 4.6 |
| 12 | `refactor: ambulance.js → ambulance/crew.js` | 4.7 |
| 13 | `refactor: audio.js → music/sfx + fasada sound` | 4.8 (osobny rollback) |
| 14 | `chore: usuń orfanowane assety` (**opcjonalny — można wykluczyć z PR**) | `orlik-top.png` (1 MB, zero odwołań) i `l3hrja-sound-of-flying-drone_02-166962.mp3` (5.7 MB, surowe źródło `drone.mp3`; w razie potrzeby odzyskane z historii git) — razem ~6.7 MB lżejsze repo |

Każdy commit: gra musi działać (§5). Jeśli któryś commit nie przejdzie
weryfikacji → rollback tylko tego commita, reszta PR stoi.

---

## Decyzje implementatora

Sesja implementująca (2026-12-22). Użytkownik poprosił o autonomiczną
implementację całego planu; pytania wymagające decyzji zapisano poniżej
z odpowiedziami udzielonymi przez implementatora. Brak pytań blokujących
— plan był wystarczająco określony; poniższe punkty to rozstrzygnięcia
szczegółów, które plan zostawiał otwarte. Zasady twarde §0 nie zostały
złamane: `index.html` w korzeniu, tylko ścieżki względne, klasyczne
`<script>`, kolejność wg §2.2, pliki generowane tylko przenoszone,
kroki 2–4 = ruch deklaracji bez zmiany ciał funkcji. Wszystkie 14 commitów
używa dokładnych komunikatów z tabeli §6.

**Q1. Commit 1 — zakres `MODULES.md` poza tabelą §2.1.**
Plan §2.1 opisuje `tools/` i `docs/` wycinkowo. Czy dokumentacja ma
pokryć pełne drzewo?
**A1.** Tak — `tools/` obejmuje dodatkowo `editor.css`,
`Mapa-6230191.bundle`, `Zasieg.html`; `docs/` dodatkowo `MAPA.md`,
`EDYTOR.md`, `RYBAK.md`. Mapa projektu ma być kompletna, nie tylko
kopią tabeli planu.

**Q2. Commit 6 — rejestr systemów: ilustrowana tablica §3.2 zmienia
kolejność ticków.**
W oryginale `updateThrows(dt)` siedzi **pomiędzy** `updateMeal()` a
`combatTick(dt)`; tablica §3.2 (`gameplay` przed `throwing`) nie
zachowa tego jednym `tick`. Jak zaimplementować rejestr?
**A2.** Pętla nad 7-elementową tablicą
`[daylight, districtLife, people, cat, traffic, ambulance, batons]` +
jawny ogon: `gameplay.tick(); throwing.tick(dt); gameplay.combat(dt);
store.tick(); drone.tick(dt);` — kolejność ticków 1:1 z oryginałem
(kolejność jest nośna; patrz §3.2). Tam gdzie nazwa modułu to już
globalny obiekt-stan (`traffic`, `batons`, `ambulance`, `drone`,
`throwing`), `tick` przywieszono do istniejącego obiektu (przypisanie
właściwości); nowe obiekty tylko dla `gameplay` (`{tick, combat}`) i
`store` (`{tick}`).

**Q3. Commit 10 — pre-existing failure `tools/indeks.cjs`.**
`node tools/indeks.cjs` był łamany już **przed** PR (`fishingWorld is
not defined` — narzędzie ładuje tylko 4 pliki world, bez modułu
fishing). Czy naprawić?
**A3.** Nie — commit 10 zaktualizował ścieżki narzędzia do nowych
lokalizacji, ale istniejący błąd pozostawia bez zmian (narzędzie
pomocnicze; fix jest poza zakresem planu).

**Q4. Commit 12 — gdzie zostają `rescueDistance`/`rescueRoads`/
`rescueStage`?**
**A4.** W `ambulance.js` — `rescueDistance` jest współdzielone z
`traffic.js` i `districtLife.js`; właściciel globala bez zmian.
`crew.js` = 4 czyste deklaracje funkcji (`rescueWalk`, `stretcherPose`,
`crewToRear`, `finishRescue`) — zero side-effectów przy ładowaniu,
więc kolejność względem `ambulance.js` jest dowolna (Q5c).

**Q5. Commit 13 — granice i mechanika splitu audio.**
§4.8 jest niedookreślone ("pętla background, logika V/N").
**A5.**
a. **De-IFF fasady:** `const sound=(()=>{…})();` → zwykły klasyczny
skrypt; końcowe `return {…}` staje się top-level `const sound={…}`
(klasyczny skrypt nie może `return`-ować). Fasada odnosi się do
globali z `music.js`/`sfx.js` (obiekt API na końcu pliku), więc
**ładowana jest ostatnia**: `music.js` (slot 34) → `sfx.js` (35) →
`audio.js` (36) — zgodnie z §2.2.
b. **Podział:** reguła "window.Audio dotyka tylko fasada" ma
pierwszeństwo — instancja `music` (`new window.Audio('assets/music
background.mp3')`), jej volume/ducking (`syncMusic`), handler V/N
(`controls`) i `show()` zostają w fasadzie. `music.js` = `jet` +
`timer` (cykady, ptaki, lot odrzutowca, rampa poziomu drona) +
`droneSound`; `sfx.js` = `combat`, `vehicle`, koty, dialogi
(`speak/converse/chat/protestSfx`), syreny i `update`. Ciało
`update(dt,metres)` nie jest rozcinane.
c. **Zgodność kolejności `index.html` z tabelą §2.2** — poprawa dwóch
odchyleń wcześniejszych commitów, dokonana w tym samym commicie 13
(ostatnim, który edytuje `index.html`): `crew.js` przed `ambulance.js`
(42/43) i okno landmarków `fishing394 → postOffice393 → market305 →
garages304 → church298` (18–22). Obie permutacje są bezpieczne przy
ładowaniu (same deklaracje funkcji; jedyny top-level side-effect
okna — wrap `shopFloor` w `fishing394.js` — zostaje w obu
kolejnościach po `store.js` (slot 13) i przed top-level buildem
`scene.js` (slot 23)). Commit 13 pozostaje samowycofywalny: revert
przywraca stan zweryfikowany commitem 12.
d. **Jedyna realna kolizja nazw** po de-IFF: `protest` (audio) vs
top-level `function protest(p)` w `actors/talk.js` → `protestSfx` w
`sfx.js`; API bez zmian (`sound.protest` = `safe(protestSfx)`).
Audyt 66 nazw promowanych na globalne (45 plików): pozostałe 6
kandydatów (`side`, `hud`, `gain`, `begin`, `show`, `distance`)
okazały się lokalami funkcji lub nazwami prywatnymi innych IIFE —
bez przemian.
e. **Kosmetyka:** de-indent usuwa 1-spacowy poziom bazy IIFE;
`audio.js` zostaje bez końcowego newlinera (jak przed splitem), nowe
pliki z newline; pliki mają wzajemnie odwołujące się
nagłówki-komentarze.

**Q6. Commit 14 — plan oznacza go jako opcjonalny.**
Czy wykonać?
**A6.** Tak — zgodnie z poleceniem (implementacja całego planu)
włączony. Przed `git rm` zweryfikowano zero odwołań w kodzie
(`orlik-top.png` — tylko w tabelach §2.1/MODULES; `l3hrja…mp3` —
tylko w tabeli §6); po usunięciu zaktualizowano listy `assets/`
w obu dokumentach.

**Q7. Weryfikacja (metoda, nie odchylenie).**
Po każdym commicie: `node --check` (rekursywnie), Mode A (stub GL,
oś czasu absolutna) z wartościami identycznymi do bazy, Mode B
(swiftshader, niebo zamarznięte): 7 deterministycznych zrzutów
bit-identyczne (zawsze), 6 stochastycznych w przedziale jittera
(04/09 potwierdzone A/B na tym samym kodzie — jitter jest własny
dla swiftshadera, nie zmianą). Dźwięku nie da się zweryfikować
headless → commit 13 wymaga **ręcznego testu** (V/N, sfx walki,
burp) — §4.8/§5.

**Q8. Forma zapisu decyzji.**
**A8.** Niniejsza sekcja jako 15. commit (docs-only) — tabela 14
commitów z §6 zostaje nienaruszona i każdy z nich bisectowalny.
