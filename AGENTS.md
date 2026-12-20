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

## Weryfikacja

- `node --check *.js` — składnia wszystkich plików gry.
- Headless: playwright-core + chromium `--use-gl=swiftshader`. Pełna scena to ~0,7 s rendera
  na tej maszynie — testy funkcjonalne nie czekają w czasie rzeczywistym: zastąp metody
  `WebGL2RenderingContext` stubami no-op (`checkFramebufferStatus` → `FRAMEBUFFER_COMPLETE`),
  napędżaj `tick(performance.now())` ręcznie i wymień `requestAnimationFrame` wewnątrz partii wywołań.
- `tick(now)` przyjmuje znacznik rAF jako parametr — wywołanie bez argumentu daje `dt = NaN`.

## Głosy i audio

`makeVoices.ps1` (PowerShell) regeneruje głosy base64 w `voices.js`.
Każda funkcja publiczna `audio.js` jest owinięta w `safe()` — błąd audio wyłącza audio
bez łamania gry i loguje `console.error('Audio', …)`.

## Dane (EGiB/GUGiK)

`pustkow.osm`, `powiat.xml`, `grunt.asc`/`dachy.asc` (teren/dachy), `numery-budynkow.json`,
`budynki.gml`; dokumentacja mapy w `MAPA.md`.
