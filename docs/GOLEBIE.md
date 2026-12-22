# Gołębie na placu i dachach

**Status:** projekt potwierdzony (użytkownik, 22.12.2026) — implementacja
idzie za tym dokumentem 1:1 (wzorzec: `CATS.md`, `RYBAK.md`). **Spec
przygotowana do przekazania innemu agentowi do implementacji** —
implementacja nie jest jeszcze wykonana.

## Intencja

Kilkunastu gołębi w dwóch grupach: **stacjonarne** (plac + dachy) i
**5 tułaczy, które podążają za graczem** (okrąg 40 m; poza nim znikają po
15 s i respawnują za graczem). W nocy całe stado nocuje na dachach.
Gracz, rower, auta, roztrzaskane butelki i szczekające psy rozproszą
stadko — gołębie startują z turbotem i przesiadają się na inny peron.
Klawisz T przy kłusującym gołębiu „karmi” stadko (flavor, bez kosztu).
Gołębie to sygnał, że osiedle ma środek życia, nie tylko krawędzie.

## Populacja

Dwie grupy, łącznie **22 gołębie**:

**A — stacjonarna (17, stała, bez spawnu/despawnu):**

| Parametr | Wartość |
|---|---|
| Liczba | 9 na ziemi (plac) + 8 na dachach |
| Dzień (`daylight.night<0.4`) | 9 na placu, 8 na dachach |
| Noc (`daylight.night>0.6`) | **wszyscy A + B na dachach** (plac i okolicy gracza puste) |
| Przejście | pojedyncze loty 0.1–0.5 s od siebie (nie synchronizowany tłum); okno 60 s na przejście całej grupy |

**B — tułacze (5, podąża za graczem):**

| Parametr | Wartość |
|---|---|
| Liczba | 5 — każdy z **innym** wariantem wyglądu (5 różnych z palety 7) |
| Spawn startowy | 5 osobników na przejezdnej ziemi 8–20 m od gracza (6 prób, wzorzec `catPoint`) |
| Zachowanie | kotwica = losowy punkt 6–18 m od gracza (przelot co 20–40 s); kłusuje/`peck` dookoła — jak grupa A, ale kotwica idzie z graczem |
| **Despawn** | poza **okręgiem 40 m wokół gracza** nieprzerwanie **15 s** → stan `leave`: start, 2.5 s lotu prosto, usunięcie z `pigeons[]` |
| **Respawn** | gdy `B<5` i dzień → 1 osobnik co **12 s** (8–20 m za graczem, w kierunku odwróconym od `dir`) |
| Noc | dołączają do noclegu: lat na najbliższy peron dachowy (perony A mogą się dzielić — 3 gołębie na punkcie), `roost` do świtu, potem wracają w tryb tułacza |

Każdy gołąb: `{x,z,y,dir,perch,target,state,flap,peckAt,turnAt,coat,group,away}` —
`x,z` w px mapy, `y` w metrach (absolutna wysokość stóp); `group` A/B,
`away` = czas nieprzerwanego bycia poza okręgiem 40 m (grupa B).

## Perony

**Plac** (ziemia): stały kotwica `PLAZA=[450,410]` (px satelity) — centrum
placu osiedla (polilinia w `map.js` z komentarzem „Inner verge, square”
(polinomia 288,463 → 424,414 → 553,376). **Do zweryfikowania w edytorze mapy
przed implementacją** (F2; musi być przejezdne, bez `solid`). 12 punktów
peronowych: deterministycznie (seed 8211, wzorzec `scatterMushrooms`)
równomiernie w promieniu 4.5 m, filtrowane `inside && !solid.hit(.,.,.3,1)`.

**Dachy**: źródło `district.structures` (pola `{p,H,kind}`, metry e/s;
`localMap` → px; absolutna wysokość stóp = `H + elevation(centrum) + 0.06`).
Filtr:
- `p.length===4` (prostokąt — perony wewnątrz, margines 0.8 m od krawędzi),
- `kind==='m'||kind==='h'` (wykluczone: `t`=drzewa, `i`, `k`, `s`, `p`, `b`, `pool`),
- `H` ∈ [5.5, 14.5] (parapety + dachówki, bez nizinnych blaszaków i wież),
- centrum poza strefą starego osiedla (ten sam warunek co `makeDistrict`:
  `!(e>-106&&e<140&&s>-68&&s<138)`),
- wyłączone osobne landmarki o `p.length===4`: `fishing394` (−461.75,336.65) i
  `postOffice393` (−471.3,374.25) — mają własne dachy z `roof()` niestandardowym.

Z listy bierzemy **4 dachy najbliższe placu** (dystans centroidu do `PLAZA`),
po 2 perony na dachu (seed 8211) = 8 peronów dachowych.
Stare osiedle (budynki z `map.js`) — **świadomie poza zakresem** (faza II,
jeśli poprosi).

## Maszyna stanów

| Stan | Peron | Zachowanie |
|---|---|---|
| `peck` | ziemia | głowa w dół 0.25–0.8 s, w górze 0.3–1.2 s; małe kroki (≤1 m w 3 s) do peronu; co 3–7 s `coo` |
| `perch` | dach | stoi; co 1–4 s obrót głowy; co 6–15 s *preen* (głowa w skrzydło, 1 s) |
| `roost` | dach, noc | całkowicie nieruchomo, głowa pod skrzydło |
| `fly` | w powietrzu | łuk paraboliczny do `target`: 1.2–2.5 s, 8–10 m/s, skrzydła 12 Hz; przy lądowaniu `flap`, potem `peck`/`perch` |
| `scatter` | start | impuls 1.5 m/s w górę + `fly` do losowego peronu (z ziemi: dach lub inny punkt ziemi 3–6 m dalej; z dachu: dach lub plac) — opóźnienie 0–0.8 s od wyzwalacza |
| `leave` | grupa B, despawn | tylko tułacze: start z miejsca, **lot prosto** (bez łuku) 2.5 s pod kątem ~30°, potem usunięcie z `pigeons[]`; `away` (licznik poza okręgiem) resetuje się na 0 |

Po lądowaniu 1 s bez kolejnego startu (immunitet, jak kot).

## Startle (sprawdzane w `tick` gołębia — zero zmian w `bike.js`/`traffic.js`)

| Źródło | Promień | Uwagi |
|---|---|---|
| gracz biegnący (Shift, v≥2.5) | 3.0 m | |
| gracz idący | 1.2 m | |
| rower (jeden, `bike.mounted`) | 8 m | |
| auta (`traffic`) | 5 m | najbliżej |
| roztrzaskana butelka (`throwing.breakGlass`) | 25 m | wywołanie z `throwing.js` |
| szczekanie psa (`dog.js`) | 20 m | wzajemna interakcja: `startlePigeons(x,z,20)` przy `bark` |

Wszyscy gołębie w promieniu startują (kaskada 0–0.8 s). Gołębie w `roost`
startają tylko na auto/rower/butelkę (nie na gracza idącego — nocą nikt nie
spaceruje tak blisko dachów; gracz-bieg i butelka już liczą się).

## Karmienie (T)

- Warunki: **najbliższy** gołąb naziemny w stanie `peck` (obie grupy) ≤2 m
  od gracza; nie `fly`/`bike.mounted`/`meal`/`holdingBottle()`/`shopFloor`;
  cooldown 10 s.
- Efekt: **3–5 najbliższych** gołębi naziemnych w `peck` (mieszanie A+B)
  podchodzą do gracza (1.2 m) w 2–4 s, kłusują 6 s, `coo` co 1–2 s.
  **Zero kosztu** (brak przedmiotu, brak efektu mechanicznego) — parność z
  głaskaniem kota, jak uzgodniono.
- Łańcuch KeyT w `main.js`: `petCat()||petDog()||feedPigeons()||greetWalker()`;
  helpBar: „Nakarm gołębie (T)” — po psie, przed przechodniem.

## Dźwięki (WebAudio, proceduralne, przez fasadę `sound`)

| Efekt | Budowa | Parametry |
|---|---|---|
| `coo` | sinus 190→140 Hz z vibrato 6 Hz, 0.45 s | gain 0.025, cutoff 14 m, panorama |
| `flap` | szum bandpass 300–900 Hz, 0.35 s | gain 0.04, **tylko gdy lądowanie/start ≤18 m od gracza**, cutoff 18 m |

## Wizualia (≈8 segmentów, `segment()` z grupy rysującej w `bike.js`)

| Element | Segmenty | Uwagi |
|---|---|---|
| tułów | 1 | gruby 0.06; warianty szarości: `0x6b7280`, `0x8a8f98`, `0x5d646e` |
| szyja + głowa | 1 + 1 | + **krótki segment szyi w odcieniu `0x2e6e63`** (zielonkawy połysk) |
| dziób | 1 (0.015) | ciemny `0x3a3a35` |
| ogon | 1–2 cienkie | lekko rozłożone; w locie poziomo |
| nogi | 2 (0.02) | tylko w `peck`/`perch`/`roost`; w `fly`/`scatter` ukryte |
| skrzydła | 2 | w spoczynku przylegają; w locie: sinus ±0.9 rad @12 Hz, faza przeciwna do lewa/prawa |

Kulling 115 m (wyjątek `fly`, `eye[1]≥40`). Gołębie na dachu widać z daleka —
to celowe (sygnał życia osiedla).

## Czego gołąb NIE robi

- Brak kolizji z graczem i pojazdami (przechodni; rower/auto go nie uderzy —
  tylko startle).
- Nie jest atakowalny (ciosy/rower nie powodują `down`; gracz nie może
  go „zbić” do przedmiotu).
- Brak *flocking* (Boids) — każdy gołąb działa sam; kaskada startli daje
  wystarczający efekt stada przy 22 osobnikach.
- Nie opuszcza osiedla, nie lata na radar, nie zostawia śladów, nie ma
  dźwięku dziobania (too granular). Tułacze (B) opuszczają *miejscę* tylko
  razem z graczem — po nim, nie przed nim.
- Nocą plac i okolicy gracza są puste — bez wyjątków.

## Integracja (per plik)

| Plik | Zmiana |
|---|---|
| `actors/pigeon.js` | **nowy**: `perches` (plac + dachy z `district.structures`), `pigeons[]`, `updatePigeons(dt)`, `drawPigeons(eye,segment)`, `nearPigeon()`, `feedPigeons()`, `startlePigeons(x,z,r)` |
| `main.js` | `systems[] += pigeon` (po `dog`); łańcuch KeyT: `…||feedPigeons()||greetWalker()`; helpBar |
| `bike.js` | linia 90: po `drawDogs(eye,segment);` dodać `drawPigeons(eye,segment);` |
| `systems/throwing.js` | `breakGlass`: `startlePigeons(x,z,25)` (1 linia; `startleDogs` z `PSY.md` obok) |
| `systems/audio/sfx.js` | `coo`, `flap` (wrappery `safe()` + panorama) |
| `systems/audio.js` | fasada: `sound.coo`, `sound.flap` |
| `tools/developer.js` | przycisk „Stado na dachu” (przesiadka wszystkich na perony dachowe) + „Stado na placu” |
| `index.html` | tag `<script src="actors/pigeon.js?v=…">` — slot po `dog.js` (renumeracja slotów o +1 względem MODULES.md) |
| `docs/MODULES.md` | wiersz `actors/pigeon.js` (rola, publiczne API, zależności: `district.js`/`daylight.js`/`sfx.js`) |
| `world/district.js` | **bez zmian** — perony dachowe czytają `district.structures` |

Kolejność: `district.js` (20) → … → `dog.js` (32) → `pigeon.js` (33).

## Parametry do strojenia (konstanty na górze `pigeon.js`)

| Nazwa | Wartość |
|---|---|
| `GROUND_COUNT` / `ROOF_COUNT` | 9 / 8 (grupa A) |
| `WANDER_COUNT` | 5 (grupa B; 5 różnych `coat` z palety 7) |
| `WANDER_R` / `WANDER_OUT` / `WANDER_RESPAWN` | okrąg 40 m / 15 s poza nim / respawn co 12 s (dzień) |
| `WANDER_ANCHOR` / spawn startowy | kotwica 6–18 m od gracza (przelot co 20–40 s) / 8–20 m |
| `PLAZA` | `[450,410]` px (do zweryfikowania w edytorze) |
| `PLAZA_R` | 4.5 m |
| `ROOF_H_MIN` / `ROOF_H_MAX` | 5.5 / 14.5 m |
| `ROOF_MARGIN` / `ROOF_PERCHS` | 0.8 m / 2 na dachu (4 dachy) |
| `S_STARTLE` (bieg / spacer / rower / auto / szkło / szczek) | 3.0 / 1.2 / 8 / 5 / 25 / 20 m |
| `FLIGHT` | 8–10 m/s, 1.2–2.5 s (`leave`: 2.5 s prosto) |
| `FEED_RANGE` / `FEED_COUNT` / `FEED_TIME` / cooldown | 2 m / 3–5 / 6 s / 10 s |
| `NIGHT_ON` / `NIGHT_OFF` | `daylight.night` >0.6 / <0.4 (obie grupy) |
| seed peronów | 8211 (wspólny z `scatterMushrooms`) |

## Weryfikacja

1. `node --check` na `actors/pigeon.js`.
2. Headless tryb logika (skill `pustkowos-testing`, oś czasu absolutna):
   - `pigeons.length===22` (17 A + 5 B); tułacze B: 5 **różnych** `coat`,
     wszyscy w promieniu 20 m od gracza na starcie,
   - tułacze podążają: po przejściu gracza 100 m każdy B jest ≤45 m
     (40 + margines lotu),
   - **despawn**: gracz ucieka 100 m — każdy B poza okręgiem 40 m przez 15 s
     → `leave` (lot 2.5 s) → usunięcie; w ciągu kolejnych 12 s respawn
     za graczem (8–20 m),
   - po przejściu w noc (`setHour(2)`) wszystkie `y` ≥ najniższy peron
     dachowy − 0.5 (plac i okolicy gracza puste); po przejściu w dzień (12)
     ≥9 A na ziemi, B wracają za gracza,
   - 17 peronów A: 12 na placu (w promieniu 4.5 m od `PLAZA`) + 8 na
     dachach (dystans centroidu do placu < 300 m; wszystkie `H` w filtrze),
   - rower 3 m od kłusujących → wszystkie w promieniu 8 m w `fly`/`scatter`,
     po ≤6 s z powrotem w `peck`/`perch`,
   - `feedPigeons()` (T na placu i T przy tułaczym stadzie) → 3–5 gołębi
     w ≤1.2 m, 6 s, bez `console.error`,
   - brak zmian `district.js`/`bike.js` (tylko linia 90), brak `console.error`
     przez 5 min symulacji.
