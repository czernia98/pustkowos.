# Pustków Osiedle

Sandbox WebGL2 — bez frameworka, bez buildu, bez zależności. Wszystkie pliki w korzeniu repo;
`index.html` ładuje zwykłe `<script>` w kolejności (map.js → geodata.js → … → gameplay.js → traffic.js → police.js),
a ich top-level `const`/`let` jest globalne dla całej gry — pliki odwołują się do siebie bezpośrednio.

## Odpalenie lokalne

Jeżeli w środowisku jest python3, serwer statyczny z katalogu repo (dostateczny do gry):

```
python3 -m http.server 8090 --bind 0.0.0.0
```

…uruchomiony z korzenia repo, potem `http://localhost:8090/` w przeglądarce
(port: wybierz wolny — `ss -tln`).

Na WSL2 otwórz z przeglądarki po stronie Windows (Chrome/Edge): WSL2 przekierowuje localhost;
gdyby nie łączyło, weź adres z `wsl hostname --port=8090` (PowerShell w Windows).
`file://` też działa (muzyka = natywny MP3, głosy = wbudowany base64 w `voices.js` — brak fetch/CORS),
ale na WSL2 wolimy HTTP: nazwa katalogu repo kończy się kropką, a ścieżki `\\wsl.localhost` tę kropkę zniekształcają.

Klik na płótnie blokuje mysz; sterowania w stopce `index.html`.

## Weryfikacja (Tylko jezeli używasz modelu Qwen, w przeciwnym wypadku nie rób tego)

- `node --check *.js` — składnia wszystkich plików gry.
- Headless (playwright-core + chromium) ma dwa tryby: **logika** (stub GL przez `getContext`,
  oś czasu absolutna) i **zrzuty** (realny GL `--use-angle=swiftshader-webgl`, zmierzone
  zwolnienie czasu gry ~3–33×). Pułapki (martwy serwer, ready-check na `last`/TDZ,
  utrata kontekstu, nigdy patch `WebGL2RenderingContext.prototype`) i gotowy harness:
  **skill `pustkowos-testing`** (`.qwen/skills/`).
- `tick(now)` przyjmuje znacznik rAF jako parametr — wywołanie bez argumentu daje `dt = NaN`,
  a napędzanie czasem względnym (np. `performance.now()+16`) się anuluje (`last=now`)
  — działa tylko oś czasu absolutna.

## Głosy i audio

`makeVoices.ps1` (PowerShell) regeneruje głosy base64 w `voices.js`.
Każda funkcja publiczna `audio.js` jest owinięta w `safe()` — błąd audio wyłącza audio
bez łamania gry i loguje `console.error('Audio', …)`.

## Dane (EGiB/GUGiK)

`pustkow.osm`, `powiat.xml`, `grunt.asc`/`dachy.asc` (teren/dachy), `numery-budynkow.json`,
`budynki.gml`; dokumentacja mapy w `MAPA.md`.
