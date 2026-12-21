# Pustków-Osiedle • dane rozszerzenia

Uruchom index.html. Klawisze 4–7 prowadzą do kościoła, szkoły, stadionu i NEMO. M pokazuje cały teren, R przywraca start.

Dane źródłowe z 20.12.2026 są w katalogu gry. Polecenie `node import-map.cjs` odtwarza geodata.js bez połączenia z internetem.
## Uruchomienie

Otwórz `index.html` w przeglądarce z obsługą WebGL 2. Kliknij w okno gry, żeby sterować kamerą i włączyć dźwięk. Gra działa bez instalowania pakietów i bez kompilacji.

## Sterowanie

| Klawisz | Działanie |
| --- | --- |
| WASD, mysz | Ruch i rozglądanie się |
| Shift | Bieg |
| E | Wsiadanie na rower lub zsiadanie |
| I, 1–3 | Plecak i przedmioty |
| O | Ustawienia |
| F, Q/E | Tryb lotu i zmiana wysokości |
| M, R | Panorama i powrót na start |
| 4, 5, 6, 7 | Kościół, szkoła, stadion, NEMO |
| H | Orlik |

## Pliki

Gra to pojedynczy katalog bez procesu budowania. Skrypty wczytują się w kolejności z `index.html`: dane → modele osiedla → renderer → gra → ruch uliczny → pętla główna.

- **index.html** – główny skrypt: interfejs (HUD, plecak, ustawienia, panel sklepu) i cała pętla gry — `tick()`, obsługa klawiatury i myszy (ruch, rower, lot, ciosy).
- **developer.js** – panel dewelopera w ustawieniach, teleporty, narzędzia do testowania świata i zdarzeń.
- **renderer.js** – renderer WebGL2: szablony GLSL, partie instancji (`box()`), mapa cieni 4096², sloty tekstur (ulice, szyldy, NEMO, market) i rysowanie klatki z cel-shadingiem i obrysem.
- **scene.js** – scena świata: kolizje (`solid[]`, `clear[]`, `inside()`, `area()`), raster terenu z drogami i parkingami z autami, drzewa i trawy; wywołuje `makeDistrict()`.
- **map.js** – plan starego osiedla: obrysy budynków, drogi, ścieżki, alejki i 26 miejsc parkingowych — używany do kolizji gracza i ruchu.
- **geodata.js** – dane: obiekt `district` z obrysami budynków (EGiB), siatką wysokości 316×270 (GUGiK NMT/NMPT) oraz drogami i zielenią z OSM.
- **galleryBlocks.js** – wspólny model B400 i B410 z galeriami wejściowymi, schodami, oknami i kolizjami.
- **district.js** – budowa osiedla: `elevation()`, teren (`buildGround()`), wszystkie budynki z OSM, drzewa, market JUBILATKA (`market305()`), stary kościół (`oldChurch298()`), tablice.
- **kosciol.js** – szczegółowy model dużego kościoła B015: parametryczny dach, łukowe okna, latarnia, nisza pomnikowa; wysokość stopni wejścia.
- **nemo.js** – kompleks basenów NEMO: budynki, zakrzywiony dach, przeszklenia oraz duży basen zewnętrzny z lustrem wody i kolizją.
- **orlik.js** – kort Orlika: pola tenisowe i koszykarskie z atlasem linii, ogrodzenie z bramkami, bramki, ławki i oświetlenie.
- **stadion.js** – kwartał sportowy: bank i ośrodek zdrowia z obrysów OSM, panele fotowoltaiczne, płot stadionu z bramą i tablicami, plakat wejściowy NEMO.
- **shops.js** – fronty sklepów: JUBILATKA (szyldy, boksy InPost, stragan) i Żabka (szyldy, wierzby, loggie, schody); wywołuje `buildStore()`.
- **store.js** – wnętrze Żabki: półki, lodówki, kasjerka i dwaj klienci na trasie, zakup przy kasie (piwo, wafel) i HUD sklepu.
- **people.js** – NPC: spacerowicze, osoby na ławkach, piwo, telefon, mechanicy; protest i upadek przy potrąceniu; proceduralne rysowanie ciał.
- **traffic.js** – AI aut: linie jezdni, ruch na drogach, wjazd i wyjazd z parkingu, rezerwacja skrzyżowań, reakcja na zator i kierowcy, którzy wysiadają i zaczynają walczyć.
- **police.js** – policja: patrol z dwoma funkcjonariuszami, zgłoszenia przestępstw, pościg (A* na siatce 44 cm), aresztowanie i walka z graczem.
- **hero.js** – gracz: kamera (trzecioosobowa z ochroną przed wchodzeniem w ściany, pierwszoosobowa), proceduralna postać, animacje (chód, jazda, jedzenie, boks).
- **bike.js** – rower: model (kola, rama, podnożnik), wsiadanie i zsiadanie, fizyka — prędkość, skręt, wywrotka, kolizje.
- **gameplay.js** – mechanika gracza: plecak (10 slotów, szybkie 1–3), zdrowie, jedzenie, ciosy w kombinacjach, blokowanie, pointer lock.
- **gameplay.css** – style HUD i okien dialogowych (plecak, ustawienia, sklep).
- **audio.js** – dźwięk proceduralny: graf WebAudio, kroki próbkowane z rasteru terenu, łańcuch i pedały roweru, syrena, głosy z panoramowaniem, ptaki i odrzutowce, ochrona przed błędami.
- **voices.js** – dane: tablica klipsów głosowych (base64 WAV) — protesty i rozmowy NPC.
- **music background.mp3** – pętla muzyczna w tle.
- **README.md** – ten dokument.

## Publikacja

Umieść zawartość tego folderu w katalogu głównym repozytorium. Zachowaj nazwy plików, w tym spację w `music background.mp3`. Aby udostępnić grę przez GitHub Pages, wybierz w Settings → Pages publikację z gałęzi zawierającej grę i katalogu `/ (root)`.

Przed publiczną publikacją sprawdź uprawnienia do udostępniania muzyki i pozostałych zasobów. Ten pakiet nie nadaje im nowej licencji.

## Dane mapy

Gra wczytuje gotowy plik `geodata.js`. Surowe dane i narzędzia do ponownego generowania terenu pozostały w projekcie roboczym.

- [EGiB, powiat dębicki](https://debica.geoportal2.pl/map/geoportal/wfse.php?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ewns:budynki&SRSNAME=urn:ogc:def:crs:EPSG::2180&BBOX=252130,678700,253290,680000,urn:ogc:def:crs:EPSG::2180) – budynki.gml, EPSG 2180. Środek obrysu decyduje o włączeniu do obszaru.
- [GUGiK NMT](https://mapy.geoportal.gov.pl/wss/service/PZGIK/NMT/GRID1/WCS/DigitalTerrainModel?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&FORMAT=image/x-aaigrid&COVERAGE=DTM_PL-EVRF2007-NH&BBOX=678587,252078,680087,253378&CRS=EPSG:2180&RESPONSE_CRS=EPSG:2180&WIDTH=750&HEIGHT=650) – grunt.asc. Dane pobrano co 2 m, do renderowania uśredniono do 4 m.
- [GUGiK NMPT](https://mapy.geoportal.gov.pl/wss/service/PZGIK/NMPT/GRID1/WCS/DigitalSurfaceModel?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&FORMAT=image/x-aaigrid&COVERAGE=DSM_PL-KRON86-NH&BBOX=678587,252078,680087,253378&CRS=EPSG:2180&RESPONSE_CRS=EPSG:2180&WIDTH=750&HEIGHT=650) – dachy.asc. Wysokości przybliżone na podstawie różnicy modeli w różnych układach wysokościowych i z możliwych różnych dat. Drzewa są rozmieszczone proceduralnie.
- [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) – pustkow.osm, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), drogi, sport, parkingi i obrys NEMO. [Wyciąg](https://api.openstreetmap.org/api/0.6/map?bbox=21.501,50.1099,21.5175,50.119).

Początek lokalny to 50.116 N, 21.510 E. Georeferencja istniejącej sceny jest przybliżona. Wewnątrz starego osiedla pozostawiono uprzednio opracowane modele i trasy. Nie potwierdzono każdej elewacji, przeszkody, przejścia, zieleni ani połączeń dróg w terenie. Scena ma charakter poglądowy. Kopia kodu sprzed rozbudowy znajduje się w przed-rozbudowa.zip.