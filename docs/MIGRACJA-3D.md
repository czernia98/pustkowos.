# Pustków Osiedle — czy warto zmieniać silnik 3D?

Stan [d6059d7](https://github.com/czernia98/pustkowos./tree/d6059d7) z main. Analiza statyczna kodu i kontraktów. Nie ma tu pomiarów FPS ani obietnicy przyspieszenia.

**Moja decyzja na dziś — zachować symulację JS i działający WebGL2.** Jeśli celem są ładniejsze modele, zacząć od Blendera i jednego auta. Jeśli problemem jest płynność, najpierw zmierzyć osobno symulację, przygotowanie geometrii i GPU. Jeśli celem jest łatwiejsze dodawanie animowanych modeli przez kolejne osoby, przetestować Three.js. Pełny port na surowe WebGPU zostawiłbym na moment, kiedy pomiary uzasadnią utrzymywanie własnego renderera.

## Ile tokenów zarezerwować

Poniżej budżet **jednego nowego przeglądu i planu dla wybranej ścieżki**, bez implementacji. To estymacja, a nie odczyt zużycia tej rozmowy. Tokeny to jednostki tekstu wejściowego i wyjściowego. Rozliczenie pieniężne zależy od modelu, taryfy i pamięci podręcznej.

|Zakres|Wejście, tys. tokenów|Raport, tys.|Łącznie, tys.|
|---|---:|---:|---:|
|Rozpoznanie przez indeks symboli i wybrane fragmenty|35–65|5–10|40–75|
|Pełna lektura ręcznego kodu gry, plan Blender → obecna gra|165–245|8–15|173–260|
|Ta sama lektura, plan Three.js z mapą materiałów i integracji|175–260|12–20|187–280|
|Ta sama lektura, plan WebGPU z układami buforów i przebiegami|185–280|15–25|200–305|

Podstawa szacunku na tej rewizji to 57 skryptów w index.html. Po odjęciu dwóch generowanych plików i dodaniu HTML oraz dwóch CSS zostaje 58 plików, ok. 530 kB w lokalnej kopii. Przy 2,5–3,5 bajta na token zwartego JS, GLSL i tekstu wychodzi ok. 151–212 tys. tokenów na pojedynczy odczyt. Reszta wejścia to dokumentacja, próbki danych, powroty do zależności i projekt techniczny. Różnice między planami są założeniem o głębokości analizy. Pełny audyt narzędzi offline i testów wymaga osobnego doliczenia ich kodu. Przy dzieleniu pracy na sesje rośnie koszt ponownego czytania.

**Praktyczny budżet na dokładny plan Three.js to ok. 250 tys. tokenów.** Nie sumowałbym trzech wierszy przy wspólnym przeglądzie. Wystarczy raz opracować inwentarz. Samo data/voices.js to 4,48 MB base64, a data/geodata.js kolejne 429 kB. Dla migracji czytać generator, schemat, zakresy i konsumentów. Wklejanie całych głosów mogłoby pochłonąć miliony tokenów bez informacji o renderowaniu.

## Co tak naprawdę wybieramy

|Droga|Co zyskujemy|Największy koszt|Kiedy wygrywa|
|---|---|---|---|
|Blender → obecny WebGL2|Kontrola sylwetki, UV, rigów i detali. Mała zmiana dla gracza|Konwerter, spójność materiałów, utrzymanie punktów zaczepienia|Najszybsza próba poprawy jednego modelu|
|Three.js WebGLRenderer|Gotowe kamery, hierarchie, animacje i narzędzia do glTF. Można adaptować GLSL|Pakowanie biblioteki, odtworzenie własnych przebiegów, narzut wielu obiektów|Najłatwiejsza z pełnych wymian warstwy 3D dla zespołu pracującego na modelach|
|Three.js WebGPURenderer|Jedna warstwa dla WebGPU i awaryjnego WebGL2|Materiały w TSL, nowy postprocessing, testy obu backendów|Gdy WebGPU jest celem i akceptujemy bibliotekę|
|Własne WebGPU|Pełna kontrola pamięci, komend i obliczeń równoległych|WGSL, obsługa urządzenia, zasobów, diagnostyki i osobnego fallbacku|Gdy na docelowych urządzeniach koszt wysyłania pracy lub selekcji widoczności rzeczywiście dominuje|

[WebGPU](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API) wymaga bezpiecznego kontekstu i dostępnego adaptera. Sprawdzać inicjalizację na HTTPS, localhost i osobno file://. Obsłużyć brak urządzenia i jego utratę. [Three.js WebGPURenderer](https://threejs.org/manual/pages/webgpurenderer) potrafi użyć WebGL2, ale nie obsługuje ShaderMaterial, RawShaderMaterial ani onBeforeCompile. Port GLSL do Three WebGL nie przejdzie automatycznie do Three WebGPU. Przy pewnej decyzji o WebGPU od razu prototypować TSL.

[Blender i eksport glTF](https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html) dostarczają siatki, tekstury, kości, kształty i klipy. Gra nadal potrzebuje środowiska wykonawczego. Proceduralne materiały wypalić do map lub odtworzyć w shaderach. Ograniczenia rigów wypalić w animacji, jeśli nie będą liczone w JS. Eksport całego osiedla jako jednej sceny utrudni edycję, selekcję sektorów i aktualizacje geodanych.

**Warunek wdrożenia** zgodnie z [MODULES.md](MODULES.md) to klasyczne skrypty, względne adresy, korzeń Pages i file://. Typowy import modułów Three oraz pobieranie GLB przez HTTP zmienia ten kontrakt. Do próby przygotować offline przypiętą wersję biblioteki z potrzebnymi dodatkami jako jeden klasyczny skrypt i model jako lokalne dane JS. Alternatywą jest jawna decyzja o zmianie zasad projektu. Nawet gotowy pakiet Three wprowadza zależność. Najmniejsza ingerencja to konwersja siatki offline do tablic obecnej gry bez biblioteki w przeglądarce.

## Inwentarz i sposób przeniesienia

Jednostką jest odrębny model, generator albo zachowanie. Grupuję instancje i warianty budowane tym samym algorytmem. Numery wszystkich brył ewidencyjnych są w [indeksie](../data/numery-budynkow.json). Inwentarz opiera się na przeglądzie modułów i wybranych fragmentów kodu, bez ręcznego oglądania każdej instancji. Kolumna Three zakłada WebGLRenderer. Dla WebGPURenderer zachować organizację sceny i zastąpić własny GLSL przez TSL. W kolumnie Blender podaję zakres pracy autora assetów. „JS” oznacza zachowanie działania w grze, bez przenoszenia go do pliku modelu.

### Świat i modele miejsc

Źródła w [world](../world), [landmarks](../world/landmarks), [edytorze](../tools/editor.js) i [opisie mapy](MAPA.md).

|Obiekt|Jak działa i co łatwo zepsuć|WebGPU|Three.js|Blender|
|---|---|---|---|---|
|Mapa bazowa i granica|map.js i district.js łączą plan w skali 0,44 m z metrami wschód/południe. inside ogranicza ruch|Przeliczyć raz przed zapisem pozycji|Jedna funkcja mapy na Vector3|Metry, lokalny początek, test osi po eksporcie|
|Import EGiB, OSM, wysokości i numeracja|import-map.cjs i indeks.cjs wiążą obrysy, dachy i identyfikatory. Ręczna zmiana generatu zginie|Czytać ten sam wynik w JS|Zachować ID w userData|Importować referencyjny obrys, eksportować tylko zamiennik po ID|
|Teren i wysokości|buildGround i elevation, lokalne poziomowanie schodów i boisk. Stopy muszą trafiać w grunt|Statyczne bufory trójkątów, próbki wysokości nadal CPU|BufferGeometry i to samo elevation|Fragment referencyjny do osadzania budynków|
|Drogi, chodniki, place, dojazdy i nawierzchnie sportowe|Canvas2D malowany warstwami, jeden piksel na skrzyżowaniu. Zmiany edytora wymagają odświeżenia|Kopiować raster po repaint|CanvasTexture z kontrolą osi V|Projektować wzory nawierzchni, przebieg w JS|
|Bryły dzielnicy i dachy|makeDistrict generuje elewacje. roof dzieli wklęsłe rzuty na trapezy, żeby nie zakryć dziedzińców|Bufory sektorów i osobne dachy|Scalić nieruchome trójkąty sektorami|Ręcznie tylko nietypowe dachy|
|Bloki typowe, pary, okna i drzwi|scene.js powiela kondygnacje i grupy edytora. Kolejność wiąże detale z LOD|Instancje z ID grupy|InstancedMesh na sektor i typ|Moduł fasady z początkiem na ścianie|
|Blok 49|block49 i pane49 mają własny rytm okien, klatki i punkty ważne dla intro i pilota|Osobne zakresy detali|Grupa z kotwicami okna i wyjścia|Odtworzyć segment i sprawdzić kadr z intro|
|B400 i B410|galleryBlocks, galerie dwóch kondygnacji, drzwi, kwiaty i rośliny zależne od lokalnego frontu|Wspólne moduły i transformacje|Instancje galerii i donic|Jeden segment galerii z wariantami|
|B020 Nemo i basen|Skrzydła, przeszklenia, napisy i odrębna powierzchnia wody|Rozdzielić bryłę, atlas i wodę|Oddzielny materiał tafli|Niecka i bryła, płaszczyzna wody osobno|
|B015 duży kościół|kosciol.js składa łuki i trójkąty, churchGround zmienia poziom schodów|Siatka indeksowana, wysokość w JS|BufferGeometry, osobna strefa stopni|Model naw z pomierzonym profilem wejścia|
|B298 stary kościół|church298, okulus i plakat kaplicy. Istotna orientacja grafiki|Osobne UV plakatu|Materiał z atlasem|Wymodelować otwór i wydzielić pole plakatu|
|B393 poczta i ogród|postPoint wiąże maszt, tablicę, szyby, dojazd, sosny i żywopłoty|Jedna lokalna rama i instancje zieleni|Group z osobną zielenią|Poczta i maszt wokół lokalnego zera|
|B305 market|marketArtwork maluje mural dopasowany do ściany|Przenieść współrzędne atlasu|CanvasTexture na wybranych ścianach|UV pod oryginalną grafikę|
|B304 i garaż przy B394|Powtarzane boksy, ruch bram i przejazd auta zależą od tej samej pozycji|Aktualizować zakres bramy także w LOD|Ruchome skrzydło poza scaloną halą|Oddzielić skrzydła i osie ruchu|
|B394 sklep rybny|Mural, regały, kartony, namiot i lada. fishingLocal, Floor i Blocked definiują przejścia|Statyczne partie i atlas, kolizje JS|Grupa wnętrza z punktami kasy|Zestaw regałów, lada, namiot i znaczniki przejść|
|Fronty handlowe|shops.js odwraca lokalne osie, łączy szyldy, schody, szyby i automat paczkowy|Zachować znak osi przy generacji UV|Lokalna grupa frontu i atlas|Moduły skierowane ku −Z|
|Żabka i wyposażenie|store.js mierzy od drzwi, półki mają własne blokady. Towary powtarzane gęsto|Instancje towarów i regałów|Scalić półkę, powtarzać segmenty|Półka z uproszczonymi rzędami produktów|
|Stadion i otoczenie|sportsQuarter, dachy kopertowe, ogrodzenia, wejście, znaki i rzędy paneli z punktów zdjęcia|Scalić dachy, instancjonować słupki i panele|Partie według materiału i sektora|Wzorce dachu, bramy i panelu|
|Orlik|Dwa boiska, wyrównanie, linie atlasu, bariery i siatki. Ryzyko migotania z daleka|Osobny przebieg siatek|Geometria murawy i materiał siatki bez zapisu głębi|Segment ogrodzenia, uproszczona siatka z alfą|
|Drzewa, krzewy, ogrody|rand i pick oraz clear sterują rozstawem. Inna kolejność losowań zmienia świat|Zamrozić listę instancji po generacji|Partie osobno dla gatunków i sektorów|Kilka sylwetek i prostsze poziomy detalu|
|Ławki i latarnie|Grupy edytora z części box. Punkt świecenia ma odpowiadać kloszowi|Rozdzielić instancje i dane światła|Instancje z mapą ID do źródeł|Prefabrykaty z punktem lampy|

### Postacie, ruch i zdarzenia

Źródła w [actors](../actors), [generatorze twarzy](../render/faceGenerator.js), [rendererze NPC](../render/npcRenderer.js) i [kreatorze](../tools/twarze.js).

|Obiekt|Jak działa i co łatwo zepsuć|WebGPU|Three.js|Blender|
|---|---|---|---|---|
|Gracz i kamera|hero.js składa trójkąty z przekrojów na CPU, wysyła aktywny fragment tablicy 400 tys. floatów. Widoczność ciała zmienia kadr|Najpierw dynamiczny bufor, potem stała siatka i kości|Dynamiczna BufferGeometry, później SkinnedMesh|Rig z kalibracją kamery, bioder i dłoni|
|Dłonie i przedmioty|Butelka, muchomor i pałka zmieniają chwyt. batonElbow wyznacza łokieć|Macierze chwytu z JS|Węzeł dłoni i korekta łokcia|Punkty chwytu i długości kończyn|
|K.O. i nadruk|corpseState obraca wokół bioder, upadek z roweru dodaje łuk. deathCamera i backPrint muszą się zgadzać|Przekazać pozę i teksturę nadruku|Sterować kością główną i kamerą z zegara gry|Klip upadku w miejscu, UV bluzy, trajektoria JS|
|Matka|mother.build korzysta z makeHero. Pasma włosów, szlafrok, obrót i mowa zależą od sceny|Wspólny bufor bohatera i parametr ust|Kość głowy i morph target ust|Włosy, szlafrok i kształt otwartych ust|
|Kreator, zapis i populacja|Twarze.html, npcProfiles i npcPopulation. JSON v3, migracje, role, ziarno i kolejność opcji decydują o tożsamości|Zachować generator JS i ID warstwy|Cache profili po ID, ten sam import|Warianty o stabilnych nazwach, bez losowania w eksporcie|
|Rysy, oczy, ciało i ubrania|faceGenerator tworzy przekroje 3D i portret 2D z tych samych cech. Atlas portretów nie zastępuje głowy|Bufory indeksów i tablica tekstur twarzy|BufferGeometry i DataArrayTexture|Dodatki lub kształty bazowe, zachować parametry cech|
|Animacja tłumu|npcRenderer ma stałe siatki, aktualizuje macierze kości, warstwy 128², progi 12 i 35 m oraz rezerwę kierowcy|Paleta kości w storage, indeks postaci i LOD|Własny shader palety dla tłumu, pojedynczy rig do prób|Trzy zgodne siatki, wspólne osie stawów|
|Przechodnie i sąsiedzi|people próbkuje trasy, dodaje role i reaguje na zagrożenia oraz potrącenia. people.tick przesuwa townTime|Wysyłać widoczne pozy, aktualizować wszystkich w JS|Oddzielić symulację od widoczności Group|Cykle chodu i reakcji w miejscu|
|Dojazdy i A*|districtLife wybiera cele wg pory, generator path rozkłada wyszukiwanie na kroki. Korzysta też kierowca garażu|Zostawić generator CPU|Pozycje wynikowe do sceny|Znaczniki wejść, graf w JS|
|Rozmowy i protesty|talk blokuje i zwalnia spacerowicza, dobiera kwestie i podpowiedzi|JS i projekcja etykiet wspólną kamerą|Vector3.project i DOM|Gest rozmowy bez czasu dialogu|
|Koty|Dynamiczny spawn, sen, spacer, głaskanie, ucieczka i sprawdzanie uderzeń|Instancje części sterowane stanem|Wspólny model i klipy stanów|Rig, sen i ruch ogona|
|Psy i opiekunowie|dogHeel wiąże drogę psa z człowiekiem. Szczekanie płoszy ptaki, dochodzą głaskanie i strach|Pozy z JS, wspólne siatki|Osobne transformacje psa i opiekuna|Kroki i szczekanie, dystans w JS|
|Gołębie|Dachy, plac i tułacze, noclegi, karmienie, dziobanie, rozproszenie i lot grupy|Instancje z fazą skrzydeł|InstancedMesh z atrybutem fazy|Skrzydła z osią, wariant siedzący|
|Składak|bikePoint od tylnej osi, łuki i odcinki ramy, parkowanie, jazda i pozycja rowerzysty|Stała rama i macierze części|Hierarchia od tylnej osi|Osie kół, korby, siodełko i chwyty|
|Dron i pilot|Zawis, przechył, wirniki, ślizg po przeszkodzie, wysokość 1,5–40 m, cięcie kamery i kwestie zależne od lotu|Macierze kadłuba i wirników, widok z JS|Kamera na osobnym węźle stabilizacji|Kadłub, cztery osie i mocowanie kamery|
|Auta cywilne|cars.js buduje z wymiarów nadwozia, szyb, obręczy i palet 12 wariantów. Przód −Z, pasażer +X|Siatka na wariant, instancje z kolorem|InstancedMesh na wariant i materiał|Modelować po jednym pod rozstaw osi z tabeli|
|Pasy i skrzyżowania|trafficLanes przesuwa linie, przycina trasy i ogranicza wjazd, traffic próbkuje kierunek przed i za autem|Trasy CPU, bufor pozycji|Przenieść setPose bez zmiany interpolacji|Pomocnicze krzywe do sprawdzenia skrajni|
|Parking, bramy i kierowcy|Sekwencja dojścia, wejścia, wyjazdu i garageSwing. trafficSolid używa lokalnych obrysów|Aktualizacja auta i bramy z jednego stanu|Kotwica drzwi i osobny pivot bramy|Zaznaczyć wejście i obrys, sterowanie JS|
|Radiowóz F109 i patrol|Wspólne pasy ruchu, dwóch funkcjonariuszy, widoczność przestępstwa, wyjście i oznaczenia|Atlas, sygnały i pozy osobno|Grupa drzwi i załogi, logika widzenia JS|Karoseria z UV oznaczeń i mundury|
|Karetka i dyspozytornia|rescueQueue, emergencyNetwork i dispatchEmergency koordynują dojazd, atlas i sygnały|Transformacja pojazdu, atlas i światła|Grupa z punktem tylnych drzwi|Bryła z miejscem na nosze|
|Ratownicy, poszkodowany i nosze|crew.js koordynuje marsz, stretcherPose i powrót do tyłu karetki|Jedna poza noszy jako baza wszystkich macierzy|Wspólna rama dla uchwytów i pacjenta|Uchwyty, poza leżąca, korekta rąk w JS|
|Pożar mieszkania lub auta|districtLife wiąże źródło z fasadą albo pojazdem, wysyła strażaków i wóz, rysuje węże i zmienia moc ognia|Dynamiczne odcinki węży i parametr ognia|Aktualizowana linia lub rura i materiał efektu|Wóz, mundur, prądownica i przyłącza|
|Awaria i remont|Para przy samochodzie i czasowe zajęcie drogi modyfikują ruch oraz blokady|Instancje barier, para w osobnym efekcie|Grupa zdarzenia z pulą efektów|Elementy robót i uszkodzeń|
|Kłótnia i interwencja|Scenariusz zajmuje aktorów, zmienia etapy i HUD, po zakończeniu przywraca role|JS, przesyłać tylko pozy|Przełączać gesty stanem zdarzenia|Klipy gestów, decyzje w JS|

Warianty samochodów do sprawdzenia z [cars.js](../actors/cars.js) to BMW E36, BMW E46, Volkswagen Golf IV, Volkswagen Passat B5 kombi, Audi A4 B5, Fiat 126p, Fiat Seicento, Daewoo Lanos, Opel Astra G, Daewoo Matiz, Mercedes W210 i Volkswagen Transporter T4. Szczególnie przydatne do testu skrajni są krótki 126p i długi W210. Każdy zachowuje własne wymiary, także gdy dostanie wspólny uproszczony model z daleka.

### Rozgrywka, interfejs i reżyseria

Źródła w [main.js](../main.js), [systems](../systems), [minimapie](../render/minimap.js) i [tools](../tools).

|Obiekt|Jak działa i co łatwo zepsuć|WebGPU|Three.js|Blender|
|---|---|---|---|---|
|Start, reset, wejście i zegary|gameReady czeka na mapę. Pointer lock, klawiatura i tick(now) sterują symulacją. Intro przejmuje czas|Dodać oczekiwanie na urządzenie, jedna pętla|Jedna pętla z tym samym znacznikiem czasu|Tylko długości klipów w sekundach|
|Ruch, skok i kolizje|valid, solid i clear, obrócone prostokąty w komórkach 6 m, osobne predykaty bram. Poziom w jednostkach mapy, wysokość w metrach|Zostawić zapytania CPU|Zachować indeks także po zmianie siatek|Eksport pomocniczych obrysów i punktów podłogi|
|Plecak, jedzenie i energia|10 slotów, ikony SVG, wybór, HP i kondycja. Prince Polo, piwo, VOLT, butelka, namiot, muchomor, pałka|DOM bez zmian|DOM i wizualizacja przedmiotu w dłoni|Modele widoczne z bliska, ikony zachować|
|Zakupy w Żabce|atTill i purchase oraz obsługa klientów wiążą pozycję z rozmową i plecakiem|JS, pozycja od drzwi|Znacznik kasy pod shopWorld|Punkt obsługi i kolejki|
|Sprzedawca B394|store.tick wywołuje updateFishingShop, powitanie i zakup namiotu zależą od lady|Zachować wywołanie wewnątrz store|Powiązać sprzedawcę z ID i ladą|Miejsce postaci oraz ekspozycja|
|Muchomory i wizja|Rozsiew, celowanie, zebranie i visionAge łączą obiekt świata z efektem obrazu|Instancje i parametry pełnego ekranu|Instancje oraz własny pass|Kapelusz i trzon, efekt w grze|
|Pałki|Upadek po K.O. policjanta, zebranie, podświetlenie i walka zależą od właściciela|Jedno ID stanu, osobny bufor świateł|Wspólna siatka dla ziemi i dłoni|Pivot rękojeści i poza na ziemi|
|Rzut butelką i szkło|Zoom, wypuszczenie z prędkością 19, podkroki ceil(dt×240), testy gruntu, aut i ludzi, odłamki|Trafienie CPU, instancje odłamków|Pula siatek, zachować podkroki|Butelka i kilka odłamków|
|Walka i obrażenia|Blok, seria, kopnięcie stojącego lub leżącego, dystans od buta, odrzut, trafienie na ekranie. Kolejność posiłek → rzut → walka|Okna trafień JS, wysłać pozę i efekt|Miks klipów podporządkować czasowi trafienia|Klipy bez przesunięcia postaci, kotwica buta|
|Menu i intro|opening.js prowadzi panoramę, lot do okna, tytuł, wyjście, pominięcie i ograniczony ruch|Jeden widok wg fazy, DOM nad nim|Ścieżka kamery według istniejących funkcji|Opcjonalna prewizualizacja lotu na kopii mapy|
|Sypialnia|bedroom.build tworzy parkiet, ściany, łóżko, koc, plakaty, grzejnik, okno, szafkę, wieżę, biurko, fotel, CRT, lampkę i klawiaturę. Własne światło|Statyczny bufor pokoju zamiast wysyłania tła co klatkę|Osobna Scene z tym samym wyjściem postprocessingu|Najlepszy kandydat na kompletny mały zestaw wnętrza|
|Choreografia pokoju|pose łączy dłonie, przedmioty, pokrętło, szufladę, drzwiczki i kadry. Lokalny czas od 13 s, głos od 44 s, obwiednia ust co 40 ms|Macierze wg jednego czasu audio|Ustawiać czas klipu absolutnie, korekta dłoni|Oddzielne osie mebli, kształty ust, klipy z markerami|
|Muzyka i głosy|Fasada safe izoluje błędy. MP3, głosy base64 z makeVoices.ps1, ściszanie intro i dialogi|Zachować audio niezależne od utraty GPU|Nie tworzyć drugiego zegara audio|Tylko markery synchronizacji|
|Efekty przestrzenne|Kroki, walka, auta, klakson, syreny, przelot, dron i głosy zwierząt zależą od pozycji i zdarzeń|Pozycja słuchacza z JS|Sprawdzić zgodność osi słuchacza i kamery|Punkty emisji przy modelach|
|Minimapa, HUD i ustawienia|Radar Canvas2D 400², znaczniki, celownik, komunikaty, FPS, profile i skala obrazu|Oddzielić rozmiar render target od CSS|Jawny rozmiar bufora, projekcja do CSS|Bez eksportu|
|Panel F2|Teleporty, podgląd Matki, czas i debug pozwalają odtworzyć ujęcia|Dodać statystyki buforów|Dodać liczniki renderer.info|Zachować nazwy obiektów do podglądu|
|Edytor i zapis mapy|Ray, wybór grup, obrót, duplikacja, ścieżki, historia, import, eksport, odbudowa. Opublikowana kopia i szkic mają różne klucze|ID niezależne od przesunięć bufora, zachować wybór CPU|Mapować instanceId na ID grupy po przebudowie|Eksportować lokalne elementy, nadpisania pozostawić w JSON|

### Własna grafika i wydajność

Najważniejsze pliki to [renderer.js](../render/renderer.js), [shaders.js](../render/shaders.js), [daylight.js](../systems/daylight.js) i [settings.js](../systems/settings.js). Bezpośrednie użycia gl. obejmują też npcRenderer, hero, bike, drone i cars. Wymiana samego draw pozostawi zależności WebGL w aktorach.

|Obiekt|Jak działa i co łatwo zepsuć|WebGPU|Three.js|Blender|
|---|---|---|---|---|
|box i partie instancji|11 floatów zawiera XYZ, rozmiar, RGB, obrót i typ T. Poziom dodawany przez fixedLevel lub elevation. X i Z względem 470 i 310|Zachować krok 44 B jako vertex buffer z krokiem instance. Dla storage osobno sprawdzić wyrównanie vec3|InstancedBufferGeometry z dotychczasowym układem|Siatkę wzorca centrować tak jak box|
|LOD budynków|Sektory 24 m, histereza, zakresy floatów buildingSpans i facades. Średnie 50/130 m, Niskie 25/75/180 m, Wysokie i edytor pełne|Najpierw ta sama selekcja CPU, później ewentualnie compute i indirect|Partie sektorów, bez osobnego LOD dla każdego okna|Rozdzielić bryłę, detal i okna, dostarczyć uproszczone wersje|
|Materiały kodowane T|GLSL interpretuje typy, pozycję i kolory rastra. M.in. kostka sześciokątna, beton, zebra na pochyłości B393, ryflowana blacha|Spisać gałęzie T i przenieść do WGSL z próbkami referencyjnymi|RawShaderMaterial z dopasowaniem atrybutów i uniformów|Wypalić tylko lokalne wzory. Znaczenie kanałów zachować|
|Atlasy i napisy|streets, lettering, graffiti, rescueSheet, policeSheet, civicSheet, nemoSheet, orlikAtlas, entranceAtlas, marketAtlas, chapelSheet i fishingSheet mają różne projekcje|Grupować tekstury według użycia, sprawdzić limity i filtrowanie|CanvasTexture, jawna przestrzeń barw i flipY|UV z marginesami między polami|
|Słońce, niebo i lampy|Minuty słoneczne sterują fazami i kodem wstawianym do GLSL. Tablice na 12 lamp, 4 reflektory, 3 sygnały i źródło ognia|Wspólny bufor klatki z kierunkami i parametrami|Wspólne uniformy zamiast osobnego światła na latarnię|Sprawdzić materiały o świcie i nocą, bez wypalania słońca|
|Cienie|Oddzielny bufor głębi i kierunek cienia. Uproszczone bryły również spoza kadru. Zmiana profilu zmienia rozmiar|Depth pass i sampler porównujący, przeliczyć głębię do 0…1|Własny render target głębi i lista obiektów rzucających cień|Proste zamknięte bryły do cieni|
|Woda i siatki|waterTime, mieszanie po graczu, siatki T 60 i 63 bez zapisu głębi|Dwa stany zapisu głębi i jawna kolejność|Wydzielone przebiegi z depthWrite dla odpowiednich grup|Oddzielne powierzchnie przezroczyste|
|Kontur i niebo|Dwa wyjścia koloru oraz głębia. surface koduje normalną i maskę w alfie. ink odtwarza kierunek widoku i krawędzie zależnie od jakości|MRT i trójkąt pełnoekranowy, kontrola znaku Y i głębi|Wielowyjściowy render target z DepthTexture i własny pass|Zachować normalne i ostre krawędzie, kontur w grze|
|Poświaty i wizja|Dwie tablice po cztery projekcje, zoom rzutu i visionAge współdzielą końcowy shader. Intro i edytor wyłączają poświaty|Ujednolicić projekcję CPU z kamerą GPU|Wspólna macierz kamery i uniformy efektu|Znaczniki środka przedmiotu|
|Zmiany jakości i odświeżanie|Skala bufora, cienie i obrys współpracują z resize, refresh unieważnia LOD i minimapę|Odtworzyć zależne widoki i bind groups, zwolnić poprzednie zasoby|Zmieniać rozmiary celów i wywoływać dispose po wymianie|Budżet liczby materiałów i tekstur na wariant|

## Plan wykonania z możliwością wycofania

1. **Ustalić punkt odniesienia.** Zachować rewizję, ustawienia, rozdzielczość wewnętrzną, urządzenie, przeglądarkę, pozycje i godzinę. [measure.cjs](../tools/measure.cjs) symuluje GL i DOM, więc nadaje się do oceny CPU, A*, przesyłanych bajtów i liczby wywołań. Nie mierzy pracy karty. Pusty raster może zmienić roślinność. W prawdziwej grze osobno mierzyć czas symulacji, budowy geometrii, wysyłania komend i GPU, gdy dostępne są zapytania czasowe.
2. **Pierwszy mały PR z modelem.** Fiat 126p ma w cars.js 3,05 × 1,38 × 1,34 m, rozstaw osi 1,84 m i promień opony 0,255 m. Utworzyć model w metrach, sprawdzić po eksporcie przód −Z i stronę pasażera +X. Zapisać w repo źródło, skrypt konwersji i wynik. Po konwersji zweryfikować granice siatki, kolor lakieru, normalne, styki opon, cień i położenie kierowcy. Przełącznik wybiera nową siatkę lub dotychczasową funkcję mesh dla tego samego ID. Nie modyfikować toru jazdy. Jeśli to spełnia cel wizualny, kolejne modele można dodawać bez portu.
3. **Przy potrzebie wymiany renderera oddzielić dane od wywołań GL.** Zachować kolejność skryptów daylight → shaders → renderer i editor → landmarki → scene, globalne rad i kolejność RNG. Zdefiniować wejścia widoku jako dane stałe po budowie, zmiany po edycji i dane jednej klatki. Do pierwszych należą teren, partie i atlasy. Do drugich zakresy bram, fasad i raster. Do trzecich kamera, światła, macierze kości, pojazdy i efekty. Nie kopiować całego świata w każdej klatce. Pierwszym odbiorcą tych danych ma być obecny WebGL2.
4. **Próba porównawcza na tej samej scenie.** renderer.js już na początku wywołuje canvas.getContext('webgl2'). Do prototypu użyć oddzielnego canvas albo wybrać backend przed pobraniem kontekstu. Uruchomić osobno ten sam odcinek przy B393 i garażach, z autem, NPC i zachodem słońca. Kolejno wdrożyć bryły, raster, cień, MRT i kontur. Porównać też normalne i głębię przed końcowym efektem. Jeśli biblioteka jest dopuszczalna, zacząć od Three. Jeżeli własne WebGPU jest priorytetem, zastąpić ten etap bezpośrednio portem WGSL.
5. **Dopiero po próbie rozszerzyć zakres.** Kolejność to świat i edytor, auta i służby, tłum, gracz z przedmiotami, zwierzęta, dron, intro i sypialnia. Każda zmiana ma zachowywać poprzednią ścieżkę do porównania. Testować brak adaptera, utratę urządzenia i powrót do menu bez drugiej pętli animacji. Na Pages sprawdzić ścieżki w podkatalogu oraz osobno lokalny start offline.

### Jak odczytać wyniki

Proponowany eksperyment obejmuje rozgrzewkę i trzy przejazdy po 60 s na każdym profilu na słabszym i docelowym komputerze. Porównywać medianę oraz p95 czasu klatki, liczbę wywołań rysowania, bajty aktualizacji, pamięć i czas do menu. P95 to czas, w którym mieści się 95% klatek. Dla celu 60 FPS budżet to 16,7 ms, dla 30 FPS około 33,3 ms. CPU i GPU mogą pracować równolegle, więc ich czasów nie należy mechanicznie dodawać.

|Co pokazuje pomiar|Co zrobić najpierw|
|---|---|
|Spadek rozdzielczości wyraźnie pomaga|Sprawdzić osobno ink, cienie i koszt wypełnienia MRT. Zachować niższą rozdzielczość efektu jako opcję|
|Droga jest budowa bohatera lub pokoju i zapis wierzchołków|Wydzielić statyczne wyposażenie i przesyłać tylko zmienne pozy|
|Dominuje A*, ruch albo sprawdzanie kolizji|Zoptymalizować pracę CPU i harmonogram zapytań. Wymiana API nie zmieni tych funkcji|
|Dominuje obsługa licznych komend po stronie CPU|Sprawdzić rozmiar partii i aktualizacje zakresów, potem porównać WebGPU na identycznych danych|
|Przybywa pamięci po każdej edycji lub zmianie profilu|Prześledzić cykl życia buforów, tekstur i celów renderowania przed dalszym portem|

Przykładowy próg decyzji dla portu motywowanego wydajnością to poprawa p95 o co najmniej 15% na słabszym sprzęcie przy tej samej jakości i braku regresji funkcjonalnych. To proponowane kryterium projektu, bez prognozy wyniku. Przy celu artystycznym mierzyć też czas od zmiany siatki do działającego modelu w grze.

### Próby odbiorowe do przyszłego portu

- Przejść od bloku 49 do sklepu, minąć schody kościoła, kupić produkt i namiot. Sprawdzić podłogę, kolizje półek, kasę i pozycję dłoni.
- Przelecieć dronem nad sektorami w obie strony. Porównać progi LOD, stabilność cieni spoza kadru, taflę Nemo i siatki Orlika.
- Otworzyć garaż przy zmianie LOD, śledzić kierowcę, przejazd patrolu i odbiór poszkodowanego. Sprawdzić, czy przejezdność odpowiada obrazowi.
- Porównać tę samą twarz z kreatorem z bliska i po zmianie LOD. Sprawdzić rozmowę, psa przy opiekunie, reakcję gołębi i ucieczkę kota.
- Rzucić butelką przy różnym tempie klatek, zebrać pałkę i muchomor, sprawdzić wizję, upadek z roweru i reset.
- Zmienić drogę i okno w edytorze, cofnąć i wczytać zapis. Sprawdzić identyfikatory, minimapę, cień i brak zmian w plikach generowanych.
- Odtworzyć i pominąć intro, sprawdzić usta Matki, pokrętło, wyjście pod tę samą klatkę oraz działanie bez dźwięku.

**Najmniej ryzykowna kolejność inwestycji** to jeden model z Blendera, pomiar, a potem decyzja o bibliotece lub własnym WebGPU. Najcenniejsza część obecnej gry to powiązania między mapą, zachowaniem mieszkańców, kolizjami i obrazem. Zachowanie ich w jednej symulacji pozwala zmieniać wygląd etapami.
