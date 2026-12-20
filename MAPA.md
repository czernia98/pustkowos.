# Pustków-Osiedle • dane rozszerzenia

Uruchom index.html. Klawisze 4–7 prowadzą do kościoła, szkoły, stadionu i NEMO. M pokazuje cały teren, R przywraca start.

Dane źródłowe z 20.12.2026 są w katalogu gry. Polecenie `node import-map.cjs` odtwarza geodata.js bez połączenia z internetem.

- [EGiB, powiat dębicki](https://debica.geoportal2.pl/map/geoportal/wfse.php?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ewns:budynki&SRSNAME=urn:ogc:def:crs:EPSG::2180&BBOX=252130,678700,253290,680000,urn:ogc:def:crs:EPSG::2180) – budynki.gml, EPSG 2180. Środek obrysu decyduje o włączeniu do obszaru.
- [GUGiK NMT](https://mapy.geoportal.gov.pl/wss/service/PZGIK/NMT/GRID1/WCS/DigitalTerrainModel?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&FORMAT=image/x-aaigrid&COVERAGE=DTM_PL-EVRF2007-NH&BBOX=678587,252078,680087,253378&CRS=EPSG:2180&RESPONSE_CRS=EPSG:2180&WIDTH=750&HEIGHT=650) – grunt.asc. Dane pobrano co 2 m, do renderowania uśredniono do 4 m.
- [GUGiK NMPT](https://mapy.geoportal.gov.pl/wss/service/PZGIK/NMPT/GRID1/WCS/DigitalSurfaceModel?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&FORMAT=image/x-aaigrid&COVERAGE=DSM_PL-KRON86-NH&BBOX=678587,252078,680087,253378&CRS=EPSG:2180&RESPONSE_CRS=EPSG:2180&WIDTH=750&HEIGHT=650) – dachy.asc. Wysokości przybliżone na podstawie różnicy modeli w różnych układach wysokościowych i z możliwych różnych dat. Drzewa są rozmieszczone proceduralnie.
- [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) – pustkow.osm, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), drogi, sport, parkingi i obrys NEMO. [Wyciąg](https://api.openstreetmap.org/api/0.6/map?bbox=21.501,50.1099,21.5175,50.119).

Początek lokalny to 50.116 N, 21.510 E. Georeferencja istniejącej sceny jest przybliżona. Wewnątrz starego osiedla pozostawiono uprzednio opracowane modele i trasy. Nie potwierdzono każdej elewacji, przeszkody, przejścia, zieleni ani połączeń dróg w terenie. Scena ma charakter poglądowy. Kopia kodu sprzed rozbudowy znajduje się w przed-rozbudowa.zip.