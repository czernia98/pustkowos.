# Psy z właścicielami

**Status:** projekt potwierdzony (użytkownik, 22.12.2026) — implementacja
idzie za tym dokumentem 1:1 (wzorzec: `CATS.md`, `RYBAK.md`). **Spec
przygotowana do przekazania innemu agentowi do implementacji** —
implementacja nie jest jeszcze wykonana.

## Intencja

Dwa psy na smyczy, każdy prowadzony przez **nowego spacerowicza** dodanego
na potrzeby tej funkcji (2 nowe osoby, 2 nowe trasy). Psiak podąża za
właścicielem, śle, siada, **szczeka** (na przechodniów, rower, auta,
grzmot szkła) i można go głaskać klawiszem T. Smuga smyczy łącząca
rękę właściciela z psiakiem + szczekanie na osiedlu to główny efekt
immersji — osiedle żyje.

## Właściciele: 2 nowych spacerowiczów

`populateStreets()` tworzy 10 spacerowiczów trasowych (2 trasy parowe ×2
+ 6 samotnych); 8 z nich zostaje potem zamienionych w komuterów
(`districtLife`), a 2 chodzi całą dobę. **Nijak nie obciążamy tych
istniejących** — tworzymy od zera:

- **2 nowe `resident(y)`** o `job==='walk'`, każdy z własną trasą z
  `routeAt(e,s)` (deterministycznie wybierana najbliżej kotwicy) i
  `direction:1` (tam-tam) — dokładna logika tworzenia = samotna gałąż
  pętli w `populateStreets()` (wybór indeksu startowego, omijanie
  `trafficSolid`), wyodrębniona jako nowa publiczna funkcja
  **`addWalker(e,s,coat)`** w `people.js` (patrz Integracja).
- Kotwice (metry e/s, `localMap` → px):
  - **A: (4,83)** → px ≈ (449,411) — **plac / okolice JUBILATKI** (ten sam
    punkt, co `PLAZA` z `GOLEBIE.md` — tu psy szczekają do stada gołębi),
  - **B: (−20,445)** → px ≈ (394,1233) — **okolice NEMO / basenu
    zewnętrznego**.
  - ⚠️ **Do zweryfikowania w edytorze mapy (F2) przed implementacją**:
    `routeAt` musi dla każdej kotwicy znaleźć przejezdny linie ≥18 pkt;
    jakby nie znalazła — przesunąć kotwicę (to 2 konstanty).
- **Kolejność tworzenia (kluczowe):** `addWalker` wywołuje
  `spawnDogOwners()` w `main.js` **po** `populateStreets();districtLife.setup();`
  (linia 4) — nowi spacerowicze trafiają na indeksy **11–12** w
  `residents[]`, **poza** oknem `filter(direction&&job==='walk').slice(0,8)`
  komuterów → są na ulicach **całą dobę** (w dzień i w nocy) i nie
  dostają rozkładu. Gdyby ktoś ich stworzył przed `populateStreets()`,
  wpadaliby do okna komuterów i znikałyby na 12 h — tego nie robimy.
- Pies trzyma **odniesienie do tego samego obiektu** w `residents[]`
  (właściciel = `residents[k]`, bez kopii).

## Populacja psów

| Parametr | Wartość |
|---|---|
| Liczba psów | 2 stałe (max 3) — bez spawnu/despawnu w trakcie gry |
| Rasy | A: średni (0.8 m) — owczarek; B: mały (0.55 m) — pudel/wiener — `size` jako mnożnik segmentów |
| Sierść | A: czarno-brązowa `0x3a2a1e`; B: biało-brązowa `0xd8cdb9` (+ wariant zapasowy żółty `0xb98a45`) |

Każdy pies: `{x,z,dir,owner,coat,size,state,step,tailF,tailP,yip,barkCd}` —
`x,z` w tych samych jednostkach co `residents` (px mapy, `·scale` do metrów).

## Ruch i smycz

- Pies idzie **0.9 m za i 0.45 m bokiem** (strona: `id%2`) właściciela,
  z prędkością = prędkość właściciela (delta pozycji między tickami;
  przy `wait>0` pies zatrzymuje się).
- Smycz: 2 segmenty r→(r+dog)/2→dog, promień 0.012, kolor `0x707075`.
  Punkt ręki: 0.3 m przed właścicielem wzdłuż jego `dir`, wysokość bioder
  (w przybliżeniu — `drawPeople` nie udostępnia punktów rąk, a to wystarcza).
- Rozciąganie smyczy: odległość pies→właściciel > 2.2 m → pies wraca
  (2.2 m = pełne napięcie).

## Maszyna stanów

| Stan | Warunki | Zachowanie |
|---|---|---|
| `follow` | domyślny | podąża; ogon ~4 Hz; **służba**: inny przechodzień (dowolny `resident` ≠ właściciel) **≤7 m** → obrót w jego stronę + **1–3 szczeknięcia** (cooldown `barkCd` 15 s; nie wywołuje `startleWalkers` — osiedle przywykło do psów) |
| `sniff` | właściciel stoi (`wait>0`) | 2–6 s; głowa w dół, małe kroki ≤0.4 m, ogon 2 Hz; służba jak wyżej |
| `sit` | właściciel stoi > 4 s | siedzi przed właścicielem; ogon 3 Hz; po ~8 s znów `sniff` |
| `flee` | zagrożenie: rower ≤6 m, auto ≤5 m, grzmot szkła ≤22 m, gracz biegnący (Shift, v≥2.5) ≤2.5 m | **2–3 szczeknięcia** + 2.5–4 s biegu z dala (maks. 6 m), ogon 12 Hz, uszy pionowo; potem powrót do `follow` |
| `pet` | T ≤1.5 m (patrz niżej) | 3.5 s; siedzi, ogon 12 Hz duży amplitudą, `yip` ×2 |
| `whine` | właściciel `p.down` | siedzi przy ciele (0.5 m), ogon nisko (0.5 Hz), `whimper` co 2.5 s; przy `p.inCar` → `loose` |
| `loose` | właściciel zniknął (usunięty z `residents[]`) | idzie swobodnie 12 s, potem despawn (wzorzec `odchodzi` z kotów) |

Zasada: pies nigdy nie ma stanu `down` — zagrożenia go tylko straszają.
Szczekanie (`bark`) jest **sygnałem** — słychać je z 18 m i rozprasza
gołębie (20 m, `GOLEBIE.md`).

## Głaskanie (T)

- Warunki: pies w stanie `follow`/`sniff`/`sit`, odległość ≤1.5 m,
  `facing>0.5`, nie `fly`/`bike.mounted`/`meal`/`holdingBottle()`/
  `shopFloor`, cooldown 8 s (wzorzec `nearCat`/`petCat` z `cat.js`).
- Efekt: pies w `pet` (3.5 s, yip ×2, ogon 12 Hz).
  **Brak mechanicznego efektu na graczu** — parność z kotem.
- Właściciel (jeśli w ≤3 m, nie `down`, nie w rozmowie) mówi jedną
  deterministycznie losowaną linię przez istniejący `caption` (`#shout`),
  wzorzec `talk.js`:
  - „Proszę, jest łagodny.”
  - „Tylko nie wyciągaj łap, bo już nie będzie co robić.”
  - „Zna panią. Właściwie to on mnie zna, ja tylko trzymam smycz.”
- Smycz podczas `pet` zostaje luźna (pies nie jest ściągnięty).

## Dźwięki (WebAudio, proceduralne, przez fasadę `sound`)

Każdy nowy efekt w `systems/audio/sfx.js` owinięty `safe()`, panorama i
tłumienie jak `meow`/`purr` (dystans do gracza, cutoff 18 m).

| Efekt | Budowa | Parametry |
|---|---|---|
| `bark` (służba: 1–3 / flee: 2–3) | wrzask = szum bandpass 250–1200 Hz + sawtooth 190→130 Hz, 0.07 s; odstęp 0.15 s (służba) / 0.12 s (flee) | gain 0.05, cutoff 18 m |
| `yip` (pet) | sinus 1100→1500 Hz, 0.06 s ×2, odstęp 0.15 s | gain 0.03, cutoff 10 m |
| `whimper` (whine) | sinus 300→250 Hz z AM 8 Hz, 0.4 s; co 2.5 s; **tylko gdy gracz ≤12 m** | gain 0.02, cutoff 12 m |

## Wizualia (≈11 segmentów, `segment()` z grupy rysującej w `bike.js`)

| Element | Segmenty | Uwagi |
|---|---|---|
| tułów | 2 (biodra→grzbiet→przód) | gruby 0.09·size |
| szyja + głowa | 1 + 1 | głowa 0.06·size; przy `sniff`/`pet` głowa nisko; przy służbie głowa obrócona w przechodnia |
| nogi ×4 | 4 | chód sinus 2-fazowy (przód/tył na przemian) z `step` |
| ogon | 1–2 | sinus; częstotliwość/amplituda wg stanu (tabela wyżej) |
| uszy | 2 małe | pionowe w `flee`, na boki w `follow` |

Kulling 115 m (wyjątek `fly` z `eye[1]≥40`) — identycznie jak kot.

## Czego pies NIE robi

- Nigdy nie jest potrącany (rower/auto tylko go straszają — `flee`).
- Nie jest atakowalny: nie trafia do `targetNPC` (ciosy gracza i
  policyjnych go ignorują), nie walczy, nie ucieka od gracza
  (tylko biegnący).
- Szczekanie **nie rusza** innych spacerowiczów (zero `startleWalkers`
  od psów) — nie chcemy łańcuchowych uciech po ulicach.
- Nie zabiera przedmiotów (kijów, grzybów), nie leczy, nie blokuje ruchu
  (bez `area()` — przechodnie i pojazdy go przewiją).
- Nie odchodzi od właściciela (poza `loose` po jego zniknięciu).
- Nie ma efektu na ekonomii, zdrowiu ani statystykach.

## Integracja (per plik)

| Plik | Zmiana |
|---|---|
| `actors/dog.js` | **nowy**: `dogs[]`, `spawnDogOwners()` (2× `addWalker` + 2 psy; wywoływany z `main.js`), `spawnDog(owner,kind,coat)`, `updateDogs(dt)`, `drawDogs(eye,segment)`, `nearDog()`, `petDog()`, `startleDogs(x,z,r)`, `dogBark(x,z)` (do wywołania z `pigeon.js`) |
| `actors/people.js` | **mała zmiana**: hoist `lines`/`clearPoint`/`routeAt` z wnętrza `populateStreets()` na top-level (zachowanie identyczne; `lines` budowane leniwie), nowa publiczna **`addWalker(e,s,coat)`** = samotna gałąż pętli `populateStreets()` (trasa + `direction:1` + omijanie `trafficSolid`), zwraca `resident`. Reszta pliku nietknięta |
| `main.js` | linia 4: `populateStreets();districtLife.setup();spawnDogOwners();` — **`spawnDogOwners()` jest ostatnie** (indeksy 11–12 poza oknem komuterów); `systems[] += dog` (po `cat`); łańcuch KeyT: `petCat()||petDog()||greetWalker()`; helpBar: pies między kotem a przechodniem („Pogłaszcz psa (T)") |
| `bike.js` | linia 90: po `drawCats(eye,segment);` dodać `drawDogs(eye,segment);` — **jedyne** miejsce, gdzie pies jest rysowany |
| `systems/throwing.js` | `breakGlass`: po odłamkach wywołać `startleDogs(x,z,22)` (1 linia) |
| `systems/audio/sfx.js` | `bark`, `yip`, `whimper` (wrappery `safe()` + panorama) |
| `systems/audio.js` | fasada: `sound.bark`, `sound.yip`, `sound.whimper` |
| `tools/developer.js` | przycisk „Pies przy graczu” (spawn `loose` 3 m za graczem) |
| `index.html` | tag `<script src="actors/dog.js?v=…">` — slot po `cat.js` (renumeracja slotów 33–47 w MODULES.md o +1) |
| `docs/MODULES.md` | wiersz `actors/dog.js` (rola, publiczne API, zależności: `people.js`/`bike.js`/`sfx.js`) |

Kolejność ładowania: `people.js` (29) → `talk.js` (30) → `cat.js` (31) →
`dog.js` (32) → `pigeon.js` (33). `dog.js` na top-level **niczego nie
tworzy** (tylko deklaracje) — tworzenie psów i właścicieli dzieje się
w `spawnDogOwners()` z `main.js`, żeby gwarantować kolejność w `residents[]`.

## Parametry do strojenia (konstanty na górze `dog.js`)

| Nazwa | Wartość |
|---|---|
| `DOG_ANCHORS` | `[[4,83],[-20,445]]` (e/s; do zweryfikowania w edytorze) |
| `DOG_COUNT` | 2 (max 3) |
| `LEASH` | 2.2 m |
| `OFFSET` | [0.9 za, 0.45 bok] m |
| `BARK_PASSERBY` / `BARK_COOLDOWN` | 7 m / 15 s (służba; 1–3 wrzaski) |
| `BARK_BIKE` / `BARK_CAR` / `BARK_GLASS` / `BARK_RUN` | 6 / 5 / 22 / 2.5 m (flee; 2–3 wrzaski) |
| `PET_RANGE` / `PET_TIME` / `PET_COOLDOWN` | 1.5 m / 3.5 s / 8 s |
| `SIT_WAIT` / `SNIFF_TIME` | 4 s / 2–6 s |
| `LOOSE_TIME` | 12 s |
| `WHINE_RANGE` | 12 m |

## Weryfikacja

1. `node --check` na `actors/dog.js` i `actors/people.js`.
2. Headless tryb logika (skill `pustkowos-testing`, oś czasu absolutna):
   - start: `residents` rośnie o 2 (nowi właściciele, indeksy 11–12,
     `job==='walk'`, `direction:1`, **`schedule===undefined`** — nie
     trafili do komuterów), `dogs.length===2`,
   - po 3 min symulacji: odległość pies→właściciel ∈ [0.3, 2.4] m
     (smycz nie pęka); właściciele na trasach (koordynaty się zmieniają),
   - **szczekanie**: przechodzień przechodzi 5 m od psa w `follow` →
     `bark` (1–3), cooldown 15 s działa (drugi przechodzień po 5 s —
     cisza),
   - rower jadący 3 m od psa → `flee` + `bark` (2–3), pies wraca do
     `follow` ≤5 s; **stan `down` nigdy nie występuje**,
   - `petDog()` (T przy psie) → stan `pet` 3.5 s, yip, właściciel mówi
     linię (caption), bez `console.error`,
   - noc (`setHour(2)`): oba psy nadal na trasach (właściciele
     nierozkładowi),
   - brak nowych wpisów w konsoli poza istniejącymi.
