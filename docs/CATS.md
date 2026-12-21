# CATS.md — Koty

**Status:** projekt potwierdzony 21.12.2026, **niezaimplementowany**.
Dokument jest pełną specyfikacją funkcji; implementacja idzie za nim 1:1,
chyba że najpierw poprawi się ten plik.

## 1. Intencja

Koty to **życie ambientowe** gry z **jedną interakcją taktylną (głaskanie)**.
Nie mają historii, właściciela ani skutków mechanicznych dla gracza —
towarzyszą *okolicy* gracza: pojawiają się blisko niego, chodzą, śpią,
uciekają i znikają, gdy odejdzie. W grze nie ma obecnie żadnych zwierząt —
kot to nowa klasa encji (wzorce: NPC z `people.js`, kolizje roweru z
`checkImpacts()`, ambient z `audio.js`).

## 2. Populacja i spawn

- Globalna tablica `cats[]`, **maks. 4 koty** jednocześnie.
- Uzupełnianie do 4 **co 5 s** (do 6 prób ważności punktu na spawn;
  niepowodzenie = pominięcie, kolejna próba za 5 s).
- Na starcie gry (F5) spawn **od razu 4 kotów** — świeża populacja przy
  każdym załadowaniu; **bez zapisu** (spójnie z brakiem systemu zapisu).
- **Punkt spawnu:** losowy kąt, **r = 200·rand()** (równomiernie *w promieniu*,
  nie w powierzchni — ~20% punktów wypada w 40 m od gracza), względem pozycji
  gracza. Metry → jednostki świata przez `scale` (`.44`): 200 m ≈ 454 jednostki.
- **Ważność punktu** (wzorzec `clear()` z `districtLife.js:9`, mniejszy
  promień kota):
  `inside(X,Z) && !solid.some(t=>t(X,Z,0.4,0.9)) && !parkedCars.some(c=>hyp(c−P)·scale<2.2)`
  — punkt może leżeć na trawie, ścieżce albo drodze; nie w murze i nie w aucie.
- **Kolor przydzielany przy spawnie (parametr do strojenia):**
  2 ryse, 1 czarny, 1 biały/śmietankowy.

## 3. Znikanie

Kot prowadzi flagę `engaged` = gracz był przy nim min. raz **<12 m**.

| Warunek | Efekt |
| --- | --- |
| `engaged`, obecna odległość >12 m | kot wchodzi w stan **odchodzi** |
| stan **odchodzi** | idzie prosto od gracza, 1,6 m/s, bez ścieżkowania |
| **odchodzi** i odległość >40 m **lub** 10 s od startu odchodu | kot **usuwany** |
| nigdy `engaged` i odległość >**250 m** | usunięcie ciche (w tej odległości nikt go i tak nie widzi) |

## 4. Maszyna stanów

Kot **nie podąża za graczem** — krąży wokół własnej kotwicy (punktu spawnu).

| Stan | Czas / wejście | Zachowanie |
| --- | --- | --- |
| **sen** | dzień 20–50 s, noc 8–20 s → spacer | kłębek; noc = więcej aktywności |
| **spacer** | cel = losowy ważny punkt w **12 m** od kotwicy; pauzy 1–4 s | 1,1 m/s (dzień) / 1,4 (noc); **nocą miaukanie co 6–14 s** |
| **ucieczka** | rower (gracza) **<6 m**, auto z ruchu **<4 m**, **biegnący** gracz (Shift) **<3 m** | 3,8 m/s prosto od zagrożenia, 2,5–4 s → spacer (spokojne podejście gracza *nie* płoszy — to pozwala głaskać) |
| **odchodzi** | patrz §3 | — |
| **potrącony** | patrz §5 | — |
| **głaszkany** | patrz §6 | — |

## 5. Potrącenie rowerem

- Funkcja `checkCatImpacts()` wywoływana z `bike.js` **przy obu istniejących
  wywołaniach `checkImpacts()`** (bike.js:128 i bike.js:162).
- Warunki (lustrzane względem `checkImpacts()`, people.js:181):
  `bike.mounted`, `bike.speed ≥ 1,05 m/s`, `bike.air ≤ 0,3`,
  kot nie jest nietykalny i nie leży.
- Geometria: projekcja na kierunek roweru jak w `checkImpacts()`;
  okno kota: **wzdłuż −0,5…+0,8 m, w poprzek ±0,45 m** (kot chudszy od
  człowieka — 0,57 m).
- Skutek: kot → **pada 1,5 s, yowl** (miaw dłuższe i głośniejsze),
  wstaje → **ucieczka 6 s**; **rower NIE traci prędkości**
  (u człowieka: ×0,46); **bez zgłoszenia na policję, bez walki, bez śmierci**;
  kot **nietykalny 30 s** (u człowieka analog to 6,2 s).

## 6. Głaskanie

- Klawisz **T** (ten sam, co „Zagadnij przechodnia”): jeśli gracz jest
  **≤1,5 m** od kota w stanie sen/spacer (nie ucieczka/odchodzi/potrącony,
  nie nietykalny) → **3,5 s** głaskania: klęk, głowa w górę, ogon w górę,
  dźwięk = **mruczenie + 1 miau**.
- Po zakończeniu → sen; **cooldown 10 s** przed kolejnym głaskaniem.
- **Zero efektu mechanicznego** dla gracza (nie rusza HP/stamina/plecak) —
  czysty flavor.
- Help-bar: „T · Pogłaskaj kota” (priorytet wiersza: rybak > butelka do
  rzutu > **kot** > przechodzień).

## 7. Wygląd

Proceduralne rury w **tym samym buforze segmentów** co `drawPeople()`
(`drawCats(eye,segment)` wołane obok niej w module bike.js) —
zero nowej infrastruktury renderowania.

- **~11 segmentów:** tułów (L 0,55 m, r 0,09 m, kłąb 0,28 m), szyja+głowa
  (0,16 m), 2 uszy (0,05 m), **ogon = 3 segmenty po 0,1 m kołysane sinusem**
  (częstotliwość wg stanu: sen 0,8 / spacer 1,2 / ucieczka 4 Hz),
  4 nogi (L 0,28 m, r 0,025 m, fazy chodu).
- **Pozycje:** kłębek (sen) / chód (spacer, odchodzi) / bieg (ucieczka) /
  klęk z ogonem w górę (głaszkany) / płasko (potrącony).
- **Kolory (parametr do strojenia):** rudy `0xcf8a3f`, czarny `0x24211e`,
  biały/śmietankowy `0xd8d1c3`.
- **Kulisy jak u ludzi:** nie rysowany, gdy oko jest **>115 m** od kota
  (wyjątek: lot, `eye[1] ≥ 40`).

## 8. Dźwięk

Proceduralny WebAudio (wzorce z `audio.js`), **panowanie + tłumienie jak
ambient** (cutoff ~16 m). **Dwie warstwy:**

- **Wysoka — miau** (`sound.meow(x,z,loud)`): sinus
  **380→720 Hz (0,12 s) → 720→460 Hz (0,28 s)**, jitter ±10% na wywołanie,
  gain bazowy 0,05 (yowl: ×1,5, dłuższy). Okazje: nocny spacer, spłoszenie
  (ucieczka), potrącenie (yowl), głaskanie (1×).
- **Basowa (niskie midy) — mruczenie** (`sound.purr(x,z,dur)`):
  nosiciel **150 Hz** modulowany amplitudowo **25 Hz**, 3,5 s, gain 0,03.
  Tylko podczas głaskania.

Obie funkcje wychodzą z modułu `audio.js` owinięte w `safe()` jak reszta API.

## 9. Integracja z istniejącymi plikami

| Plik | Zmiana |
| --- | --- |
| `cat.js` (**nowy**) | cała logika: `cats[]`, `updateCats(dt)`, `drawCats(eye,segment)`, `checkCatImpacts()`, `petCat()`, `nearCat()` |
| `index.html` | `<script src="cat.js">` **za `people.js`** (linia 41); `updateCats(dt)` **za `updatePeople(dt)`** w `tick()`; KeyT (linia 74): `petCat() \|\| greetWalker()`; help-bar (linia 106): `nearCat()` przed `nearWalker()` |
| `bike.js` | `checkCatImpacts()` przy 2 wywołaniach `checkImpacts()`; `drawCats(eye,segment)` po `drawPeople(eye,segment)` |
| `audio.js` | funkcje `meow`/`purr` + wpisy w zwracanym obiekcie modułu |
| `developer.js` | przycisk **„Kot przy graczu”**: spawn 2 m od gracza; przy pełnym limicie re-spawnuje najdalszego kota |

Kot **nie** trafia do `solid[]` (gracz przez niego przechodzi), nie jest
do podniesienia i nie jest utrwalany po F5.

## 10. Czego kot NIE robi

- nie podąża za graczem,
- nie umiera i nie jest ofiarą przestępstwa (brak zgłoszenia, brak policji),
- nie ma wpływu mechanicznego na gracza,
- nie ma tożsamości (imienia, właściciela) ani zapisu.

## 11. Parametry do strojenia

Kolory i ich rozkład (2 ryse / 1 czarny / 1 biały), częstotliwości i gany
dźwięku, czasy snu, progi płoszenia (6/4/3 m), szybkości (1,1/1,4/3,8/1,6 m/s),
okno potrącenia (−0,5…+0,8 / ±0,45 m), cooldown 10 s, promienie 12/40/250 m,
krok próbkowania 5 s, limit 4.

## 12. Weryfikacja (po implementacji)

- `node --check *.js` — składnia.
- Headless **tryb logiki** (skill `pustkowos-testing`): populacja 4 po starcie,
  uzupełnianie co 5 s, przejścia stanów, znikanie 40 m (engaged) i 250 m
  (niewidoczny), potrącenie (rower nie traci prędkości, yowl, 30 s nietykalności),
  T = głaskanie, przycisk w panelu dewelopera.

## Załącznik — kluczowe zwroty projektu

| Punkt | Rozstrzygnięcie |
| --- | --- |
| Rola | ambient + głaskanie; bez historii i właściciela |
| Liczba | 2 → **4** koty (limit jednoczesny) |
| Teren | „stare osiedle” → **wszędzie, w 200 m** od gracza |
| Punkt spawnu | najbliższa kotwica → **losowy punkt gdziekolwiek w 200 m** |
| Rozkład losowania | równomiernie w powierzchni → **równomiernie w promieniu** (r = 200·rand) |
| Znikanie dalekich | żywotność 90 s → **usunięcie >250 m** (engaged zostaje przy 12/40 m) |
| Obliczenia | 5 s / 200 m = pomijalne (2–4 koty ≈ kilkanaście segmentów w buforze i kilka testów co 5 s) |
