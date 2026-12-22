# Pustków Osiedle

Sandbox WebGL2 — bez frameworka, bez buildu, bez zależności. `index.html`
(korzeń repo = korzeń strony) ładuje klasyczne `<script>` z podkatalogów
(world/, systems/, actors/, render/, data/, tools/) w stałej kolejności,
a ich top-level `const`/`let` jest globalne dla całej gry — pliki
odwołują się do siebie bezpośrednio; kolejność ładowania jest jedynym
mechanizmem zależności (brak ES modules — file://).

## Struktura

Zanim zmienisz kod, przeczytaj `docs/MODULES.md`: mapa katalogów,
kolejność ładowania (47 slotów, dwa twarde okna), kontrakty modułów
(`build`/`setup`/`tick`), przepis „jak dodać moduł", pipeline danych
i reguły wydania. Zmiany muszą być zgodne z twardymi zasadami
z sekcji 0 tego dokumentu.

## Odpalenie lokalne

Jeżeli w środowisku jest python3, serwer statyczny z katalogu repo (dostateczny do gry):

```
python3 -m http.server 8090 --bind 0.0.0.0
```

…uruchomiony z korzenia repo, potem `http://localhost:8090/` w przeglądarce
(port: wybierz wolny — `ss -tln`).

Na WSL2 otwórz z przeglądarki po stronie Windows (Chrome/Edge): WSL2 przekierowuje localhost;
gdyby nie łączyło, weź adres z `wsl hostname --port=8090` (PowerShell w Windows).
`file://` też działa (muzyka = natywny MP3 z `assets/`, głosy = wbudowany base64
w `data/voices.js` — brak fetch/CORS), ale na WSL2 wolimy HTTP: nazwa katalogu
repo kończy się kropką, a ścieżki `\\wsl.localhost` tę kropkę zniekształcają.

Edytor mapy: `tools/Edytor.cmd` (zawartość bez zmian — robi `cd /d "%~dp0"`,
więc po przeniesieniu do `tools/` serwuje `tools/` i otwiera `Edytor.html`
w tym samym katalogu).

Klik na płótnie blokuje mysz; sterowania w stopce `index.html`.

## Weryfikacja (Tylko jezeli używasz modelu Qwen, w przeciwnym wypadku nie rób tego)

- `node --check` rekurencyjnie na wszystkich `.js` (pliki gry są w podkatalogach) — składnia.
- Headless (playwright-core + chromium) ma dwa tryby: **logika** (stub GL przez `getContext`,
  oś czasu absolutna) i **zrzuty** (realny GL `--use-angle=swiftshader-webgl`, zmierzone
  zwolnienie czasu gry ~3–33×). Pułapki (martwy serwer, ready-check na `last`/TDZ,
  utrata kontekstu, nigdy patch `WebGL2RenderingContext.prototype`) i gotowy harness:
  **skill `pustkowos-testing`** (`.qwen/skills/`).
- `tick(now)` przyjmuje znacznik rAF jako parametr — wywołanie bez argumentu daje `dt = NaN`,
  a napędzanie czasem względnym (np. `performance.now()+16`) się anuluje (`last=now`)
  — działa tylko oś czasu absolutna.

## Głosy i audio

`tools/makeVoices.ps1` (PowerShell) regeneruje głosy base64 w `data/voices.js`.
`systems/audio.js` to fasada `sound` — każda funkcja publiczna owinięta w `safe()`
(błąd audio wyłącza audio bez łamania gry i loguje `console.error('Audio', …)`);
muzyka i efekty w `systems/audio/music.js` i `systems/audio/sfx.js`.

## Dane (EGiB/GUGiK)

`data/pustkow.osm`, `data/powiat.xml`, `data/grunt.asc`/`data/dachy.asc`
(teren/dachy), `data/budynki.gml`; generowane: `data/geodata.js`,
`data/numery-budynkow.json` (zmienia się katalog, nigdy zawartość ręcznie);
dokumentacja mapy w `docs/MAPA.md`.
