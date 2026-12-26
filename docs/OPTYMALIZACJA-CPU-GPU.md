# Płynny Pustków na słabszym CPU i GPU

Analiza gałęzi feature/new-3d-model przy [00a3b61](https://github.com/czernia98/pustkowos./tree/00a3b61). Zakres obejmuje grę WebGL2 w przeglądarce. To przegląd kodu i obliczenia na podstawie formatów danych. Nie wykonano pomiarów sprzętowych. Kolejność poniżej uwzględnia ryzyko, koszt wdrożenia i liczbę graczy, którym dana zmiana może pomóc. Nie jest rankingiem zmierzonych czasów.

## Decyzja na start

**Zostać przy WebGL2 i najpierw poprawić obecną grę.** Na laptopie ze zintegrowaną grafiką procesor i GPU korzystają ze wspólnej pamięci. Mniej pracy przy tworzeniu i przesyłaniu danych może pomóc obu. Przejście na inne API nie usunie przeliczania pozy niewidocznej postaci ani wyszukiwania drogi w JavaScripcie. Porównanie technologii zawiera [raport migracyjny](MIGRACJA-3D.md).

Proponuję cel podstawowy **stabilne 30 FPS na słabszym laptopie** i opcjonalne 60 FPS tam, gdzie jest zapas. Przy 30 FPS na klatkę przypada 33,3 ms, przy 60 FPS 16,7 ms. Średnia 40 FPS może ukryć regularne zatrzymania na 100 ms. Dlatego pierwszym kryterium będzie czas najwolniejszych klatek.

|Kolejność|Zmiana do osobnego wdrożenia|Spodziewany efekt|Nakład i ryzyko|Sygnał powodzenia|
|---|---|---|---|---|
|1|Rejestr czasów klatek i powtarzalna trasa|Wiadomo, co faktycznie ogranicza sprzęt|Mały, niski|Porównywalne wyniki z kilku przebiegów|
|2|Bezpieczniejszy pierwszy start i opcjonalny profil Oszczędny|Mniej pikseli i niższe wymagania pamięci od pierwszego kadru|Mały, niski|Lepszy p95 na dużym ekranie, czytelny HUD|
|3|Wczesna selekcja NPC i zapis położenia aut na postoju|Mniej obliczeń CPU przy ulicy i obracaniu kamery|Mały do średniego, ryzyko znikania modeli|Mniej wywołań pose i elevation bez różnicy w obrazie|
|4|Wielokrotne użycie tablic do wysyłania instancji|Mniej krótkotrwałych alokacji i skoków czasu klatki|Średni, możliwe oczekiwanie na GPU|Mniej pauz GC i niższy p99|
|5|Zależnie od pomiaru wybrać A*, LOD, oświetlenie lub kontury|Zmniejszenie dominującego kosztu konkretnej sceny|Średni do dużego|Zysk w scenie problemowej i brak regresji w pozostałych|

**Najprostsza pomoc już teraz** to wybrać Niskie w ustawieniach. Na ekranie 1920 × 1080 oznacza to 1344 × 756. Jeśli zmiana z Wysokich pomaga, warto osobno sprawdzić skalę obrazu, cienie i LOD. Zmiana profilu rusza wszystkie trzy naraz i nie rozstrzyga, który element odpowiada za poprawę.

## 1. Co już jest sprawne i gdzie pozostaje koszt

[Ustawienia](../systems/settings.js), [pętla gry](../main.js) i [renderer](../render/renderer.js) definiują poniższe profile. Rozmiar zależy od wymiarów okna w pikselach CSS, bez dodatkowego mnożenia przez devicePixelRatio.

|Profil|Skala osi|Piksele względem pełnego okna|Mapa cienia|Krok aktualizacji w minutach gry|Sąsiedzi dla konturu|Progi LOD budynków|
|---|---:|---:|---:|---:|---|---|
|Niskie|0,70|49%|1024²|18|2, głębia|25, 75, 180 m|
|Średnie|0,85|72,25%|2048²|12|4, głębia|50, 130 m|
|Wysokie, domyślne|1,00|100%|4096²|6|4, głębia, kolor i normalne|Pełna geometria|

Gra już grupuje bryły i auta w instancje, ma indeks kolizji z komórkami 6 m, osobne szczegóły NPC, sektorowy LOD budynków z histerezą, buforowane cienie i pauzę symulacji w panelach. Zachować te mechanizmy jako punkt odniesienia. Szczególnie ważne jest rozróżnienie między obniżeniem **stałego kosztu** każdej klatki a usunięciem **pojedynczych przycięć** podczas odświeżenia cieni, zmiany sektorów czy szukania trasy.

### Ile pamięci zajmuje samo rysowanie

Dwa cele RGBA8 i głębia DEPTH_COMPONENT24 dają orientacyjnie 12 bajtów na piksel przy założeniu 4 bajtów fizycznej pamięci na głębię. Tak samo liczę teksturę cienia. MiB oznacza 1 048 576 bajtów. Wartości pomijają bufor prezentacji, zasoby sterownika, dodatkowe kopie i wyrównanie. Są szacunkiem wielkości zasobów, bez przeliczenia na FPS.

|Okno 1920 × 1080|Obraz wewnętrzny|Kolor, normalne i głębia|Cień|Razem|
|---|---|---:|---:|---:|
|Wysokie|1920 × 1080|23,7 MiB|64 MiB|87,7 MiB|
|Średnie|1632 × 918|17,1 MiB|16 MiB|33,1 MiB|
|Niskie|1344 × 756|11,6 MiB|4 MiB|15,6 MiB|
|Propozycja Oszczędny|1152 × 648|8,5 MiB|1 MiB przy 512²|9,5 MiB|

Na oknie 3840 × 2160 nawet Niskie dają około 4,06 mln pikseli, prawie dwa razy więcej niż pełne 1080p. Dlatego sam mnożnik skali nie wystarcza. **Limit łącznej liczby pikseli** działa także na monitorach panoramicznych.

Osobną pozycją jest [podłoże](../world/scene.js) 4096². Dla RGBA8 to 64 MiB na poziom bazowy i około 85,3 MiB z pełnym łańcuchem mipmap. Canvas źródłowy i ewentualny odczyt danych mogą wymagać kolejnych kopii. Niskie pozostawiają rozmiar tej tekstury. Po redukcji rozdzielczości obrazu to nadal duży pojedynczy zasób.

## 2. Słaby GPU i wspólna pamięć

### Pierwszy start i profil Oszczędny

W [settings.js](../systems/settings.js) domyślne graphics to high. Dla nowego użytkownika bez zapisu zaproponowałbym Średnie z możliwością wyboru Oszczędnego przed wejściem na mapę. Jeżeli wybór następuje dopiero po init, trzeba ustalić bezpieczny profil jeszcze przed alokacją cieni. Zachować każde prawidłowe ustawienie użytkownika, w tym Wysokie. Obsłużyć nieudaną alokację celu przez jednokrotny powrót do lżejszego profilu i czytelny komunikat.

Proponowane parametry do próby, bez zmiany obecnych profili w pierwszym eksperymencie.

- Skala 0,60 i limit 1280 × 720 pikseli łącznie. Dla szerokości W i wysokości H stosować mniejszą z wartości 0,60 oraz √(921600 / (W × H)). Dla małych okien ustalić minimalną czytelną rozdzielczość na podstawie testu napisów i celowania. Zachować proporcje i pełną rozdzielczość interfejsu HTML.
- Początkowo zachować LOD Niskich i dwie próbki sąsiadów. Osobno przetestować cień 512². Jeśli pojawiają się niestabilne krawędzie na całym osiedlu, wrócić do 1024². Przy sporadycznym skoku zbadać również liczbę brył w przebiegu cienia.
- Opcjonalny limit 30 FPS przy równym tempie prezentacji. Sam limit ograniczy zużycie energii na szybkich scenach. Nie przyspieszy klatki trwającej 45 ms. Na ekranach o odświeżaniu innym niż wielokrotność 30 sprawdzić rytm prezentacji.
- Dopisać opcję w [index.html](../index.html), sprawdzić odczyt preferencji, zmianę rozmiaru, parametry światła i listę dozwolonych profili w [measure.cjs](../tools/measure.cjs). Zachować klasyczne skrypty i działanie file://.

### Adaptacyjna rozdzielczość bez ciągłego przełączania profili

Uruchomić dopiero po próbie ze stałą skalą. W trybie Auto sterować wyłącznie skalą obrazu. Każda zmiana rozmiaru powoduje ponowną alokację trzech tekstur w rendererze. Przełączanie całego profilu dodatkowo zmienia cienie i LOD.

1. Przed włączeniem limitera zmierzyć dwie skale w porównywalnym ujęciu. Jeśli niższa nie poprawia czasu pracy, zatrzymać automatyczne obniżanie jakości.
2. Jako punkt startowy dla 30 FPS przyjąć przedział skali 0,55–0,85, krok 0,05. Po dwóch kolejnych oknach po 2 s z p95 powyżej 37 ms zejść o krok. Podnieść dopiero po 8 s z p95 pracy poniżej 27 ms. Ograniczyć zmiany do jednej na 4 s.
3. Przy aktywnym ograniczeniu FPS odstęp między prezentacjami obejmuje czekanie. Do podnoszenia jakości użyć wiarygodnego czasu pracy GPU lub krótkiej próby bez limitu. Bez takiego sygnału pozostać przy ustawieniu ręcznym.
4. Wyłączyć zbieranie próbek podczas utraty widoczności, zmiany rozmiaru, paneli, intro i edycji. Odróżnić krótką pauzę od trwałego przeciążenia. Sprawdzić położenie celownika, projekcję podświetleń i grubość konturu.

### Kontur, woda i koszt zapisu pikseli

W [shaders.js](../render/shaders.js) funkcja ink także przy outlineQuality 0 odczytuje normalSample.a. Ta maska ogranicza kontury. Wartości RGB normalnych są potrzebne do porównania załamań na Wysokich. **Usunięcie całego drugiego wyjścia zmieni wygląd**. Prototyp dla Niskich powinien zapisać tylko maskę w R8 i odczytywać kanał czerwony. Przy 1344 × 756 nominalna oszczędność to 2,9 MiB. Rzeczywista przepustowość zależy od układu GPU.

Sprawdzić oba programy zapisujące powierzchnię, w tym [NPC](../render/npcRenderer.js), czyszczenie, mieszanie wody i siatek oraz kompletność framebufferów. Zweryfikować próbkę maski na krawędzi tafli i znaków. W razie problemu pozostawić RGBA8. Osobno wykonać próbę z wyłączonym wykrywaniem krawędzi. Końcowy przebieg nadal składa niebo, wizję i poświaty. Nie wolno usunąć go w całości.

Kontekst żąda antialias:true, a scena powstaje we własnych teksturach i trafia na ekran przez pełnoekranowy trójkąt. Porównać oddzielne uruchomienia z antialias:false i odczytać faktyczne atrybuty kontekstu. Taka zmiana może pomóc na części urządzeń. Nie zakładać, że obecnie wszystkie cele pośrednie mają wielopróbkowanie.

### Noc, cienie i raster mapy

- [daylight.frame](../systems/daylight.js) w nocy filtruje i sortuje lampy w obrębie 100 m, wybiera 12 i do czterech reflektorów. Shader wykonuje pętle oświetlenia do 120 m. W pierwszej próbie zachować wynik i wyszukiwać 12 najbliższych w stałej tablicy bez sortowania całej listy. Dopiero jeśli noc obciąża GPU, porównać 6 lamp i 2 reflektory. Zachować światła służb i pożaru. Zerować nieużywane wpisy, aby pętle kończyły się poprawnie.
- Mapy cieni aktualizują się skokowo według czasu słonecznego. Rejestrować osobno klatki z daylight.shadows. Jeśli właśnie one powodują zacięcie, przygotować mniej szczegółowe bryły rzucające cień i uprościć zaparkowane auta. Odrzucanie według kamery gracza może zgubić cień budynku za plecami.
- Wariant terenu 2048² z mipmapami to ok. 21,3 MiB, czyli nominalnie 64 MiB mniej niż 4096². Najbezpieczniej zachować raster logiczny i skalować wyłącznie kopię przeznaczoną do wysłania na GPU, po czym zwolnić tymczasową kopię. [Muchomory](../systems/mushrooms.js) odczytują alfę ze skokiem 4096, [edytor](../tools/editor.js) czyści obszar 4096², a shader interpretuje kolory jako rodzaje nawierzchni. Zwykła interpolacja może wymieszać kody. Sprawdzić pasy, kostkę, linie boisk, granice trawy i zgodność rozmieszczenia grzybów. Zmniejszanie wykonać przy starcie i po zmianie podłoża, nigdy w każdej klatce.

## 3. Słaby CPU i przycięcia podczas ruchu

### Nie budować pozy za plecami gracza

[drawPeople](../actors/people.js) omija postacie w autach i odrzuca odległe ponad 115 m, gdy kamera jest poniżej 40 m. Dokładniejsze odrzucenie poza kadrem następuje w [npcRenderer.draw](../render/npcRenderer.js), kiedy kości są już policzone. Na wysokości co najmniej 40 m znika też pierwsze ograniczenie dystansu. To dobry kandydat do próby w gęstej części osiedla.

Przekazać do [createActorMesh](../actors/bike.js) parametry kamery i sprawdzić konserwatywną sferę przed obliczaniem kończyn. Wykorzystać bieżący zoom, proporcje, pochylenie i lokalną wysokość terenu. Przy noszach używać pozycji body, a dla upadku, wysuniętej ręki i służb przyjąć większy zapas. Pozostawić dokładny test na końcu. Zliczać odwiedzone postacie, obliczone pozy i wywołania drawElements. Sprawdzić również postacie rysowane segmentami, które nie przechodzą przez ten sam program co twarze.

Odrzucenie ma dotyczyć tylko rysowania. Aktualizacja rozmów, reakcji, ratunku, kolizji i townTime musi zachować obecną kolejność. Dopiero gdy próba przyniesie zysk, zastosować wspólny test do kotów, psów i ptaków. Nie wyłączać odległej symulacji na podstawie kierunku patrzenia.

### Nie liczyć na nowo pochylenia zaparkowanego auta

W [cars.js](../actors/cars.js) każda zaakceptowana instancja próbkuje elevation w czterech punktach pod oponami. Pętla obejmuje parkedCars także w przebiegu cieni. Dla P widocznych nieruchomych samochodów oznacza to 4 × P próbek w zwykłym widoku na klatkę. Przy 30 FPS i przykładowych 20 autach jest to 2400 próbek na sekundę. Liczba aut w przykładzie jest założeniem.

Zapisać dla nieruchomego auta 14 wartości instancji, w tym wysokość, pochylenia i RGB. Klucz uwzględnia pozycję, obrót, model, kolor i rewizję terenu. Kamera nadal decyduje, które elementy kopiować. Unieważniać po zmianie mapy, zmianie auta i przejściu do ruchu. Auta w ruchu, animowane drzwi i wyjazd po rampie garażu zachowują dotychczasowe obliczenia. Porównać wysokość każdego koła przed i po na pochyłej ulicy.

### Ograniczyć alokacje w najczęściej wykonywanym kodzie

|Miejsce|Obserwacja|Pierwsza zmiana|Ryzyko i kontrola|
|---|---|---|---|
|[renderer.js](../render/renderer.js), dynamiczne partie 3 i 4|new Float32Array(instances) podczas wysyłania|Wielokrotnie używać tablicy z kursorem, zwiększać pojemność tylko po przekroczeniu|Rysować wyłącznie zapisane instancje, także po spadku liczby obiektów|
|[cars.js](../actors/cars.js), grupy modeli|Ponowne tworzenie tablicy na każdą niepustą grupę|Nadać każdej grupie własny bufor roboczy po 14 floatów na auto|Nie zmieszać liczby instancji cienia i głównej kamery|
|[hero.js](../actors/hero.js), loft i oval|Istnieje duży bufor wynikowy, ale przekroje korzystają z nowych tablic i map|Zachować wzorce pierścieni, sinusy i cosinusy dla powtarzanych rozdzielczości|Porównać szwy, normalne, chwyt i pozycję po K.O.|
|[bedroom.js](../systems/bedroom.js) wywoływany z makeHero|Scena łączy nieruchome ściany, meble i ruchome rekwizyty|Zbudować stałe wyposażenie raz na wejście do pokoju, uwolnić po wyjściu|Sprawdzić synchronizację pokrętła, ust i dłoni. Zysk dotyczy intro|
|[renderer.js](../render/renderer.js), programy główny i ink|Wielokrotne getUniformLocation i tworzenie małych tablic kierunków|Zapamiętać lokalizacje dla każdego programu przy init, użyć stałych wektorów|Odświeżyć przy ponownym linkowaniu. Niski priorytet wobec siatek|

Osobno mierzyć tworzenie tablic w JS oraz sposób aktualizacji bufora GPU. W pierwszej próbie zachować dotychczasowe bufferData i zmienić tylko źródło danych. W drugiej sprawdzić bufferSubData do zaalokowanej pojemności. Sterownik może czekać na poprzednią klatkę. Gdy pojawią się skoki, porównać wymianę magazynu przez bufferData lub rotację dwóch buforów. Dodatkowe bufory kosztują pamięć. Nie wdrażać rotacji bez potwierdzenia problemu.

### Przycięcia przy obracaniu kamery i zmianie sektorów

[createBuildingLOD.update](../render/renderer.js) już pomija przesyłanie, jeśli żaden sektor nie zmienił poziomu. Kiedy jednak zmienia się jeden sektor, kod ponownie składa wszystkie widoczne zakresy do visible i wysyła je jednym bufferSubData. Dla przykładowych 50 tys. instancji po 44 bajty daje to 2,1 MiB na taką aktualizację. Zachowana jest również pełna wersja geometrii potrzebna edytorowi i Wysokim.

1. Zliczyć liczbę zmienionych sektorów, sumę przesłanych bajtów i udział klatek z przebudową. Odtworzyć powolny skręt, szybki obrót 360° i przejazd przez progi w obie strony.
2. Jeśli aktualizacje są drogie, połączyć sąsiednie sektory w kilka większych grup z niezależnym zakresem. Przepisywać tylko grupy ze zmianą i rysować po jednym zakresie na grupę. Zachować osobną listę cieni.
3. Porównać koszt dodatkowych wywołań rysowania z zaoszczędzonym kopiowaniem. Przy częstych zmianach większości grup obecny pojedynczy upload może wygrać. Unikać osobnego wywołania na każde okno.
4. Przetestować ruch bramy, rebuild edytora, przełączenie profilu i cienie poza kadrem. Nie naruszyć jednostek przesunięć zapisanych w [MODULES.md](MODULES.md).

### A* i ruch uliczny

W [districtLife.path](../actors/districtLife.js) generator oddaje sterowanie co 65 iteracji i ma limit 9500. Wybór najniższego f przeszukuje całą listę open w każdej iteracji. Dla wielu aktywnych tras limit pojedynczego generatora nie ogranicza łącznej pracy klatki. Dodatkowo wywołanie raz na klatkę daje mniej kroków wyszukiwania na sekundę przy 30 FPS niż przy 60.

- Zmierzyć rozmiary open, liczbę równoczesnych tras, liczbę iteracji i czas oczekiwania na trasę. Jeżeli listy są duże, porównać kopiec minimum o koszcie logarytmicznym z obecnym skanem. Zachować współczynnik heurystyki 1,32, koszt przejścia, zakaz przecinania rogów i pomijanie nieaktualnych wpisów. Przy równych kosztach wybór drogi może się zmienić.
- Jeśli zatory pojawiają się przy wielu trasach, wprowadzić wspólny budżet pracy i kolejkę rotacyjną z priorytetem pilnych zadań oraz limitem oczekiwania. Próbnie 1–2 ms CPU na klatkę, po pomiarze dostosować. Zliczać również czas od zlecenia do wyznaczenia trasy. Nie dopuścić do trwałego zagłodzenia dojeżdżających i kierowcy garażu.
- [measure.cjs](../tools/measure.cjs) wykrywa dosłowny fragment kodu z yield i wstawia licznik. Przy zmianie algorytmu równocześnie poprawić to narzędzie i potwierdzić, że wykrywa aktywne wyszukiwania.
- [moveCar](../actors/traffic.js) iteruje po innych pojazdach i szybko odrzuca odległe. Dopiero przy znacznym koszcie w korku rozważyć siatkę dynamicznych pojazdów. Zachować aktualizację indeksu po ruchu każdego samochodu, okno ±30 **jednostek mapy**, zasady pierwszeństwa i kolejność rozpatrywania. Indeks nieruchomych ścian nie zastępuje tego mechanizmu.
- [pigeonRoof](../actors/pigeon.js) liczy zajętość dla kolejnych dachów i sortuje kandydatów. Przy skoku podczas spłoszenia stada wyliczyć zajętość jednym przejściem i wyszukać minimum bez sortowania. Uwzględnić cele ptaków w locie oraz aktualizować rezerwacje po wyborze kolejnego ptaka. Dla małego stada najpierw sprawdzić, czy warto komplikować kod.

## 4. Jak zmierzyć efekt i wybrać następny krok

### Dwa rodzaje pomiarów

**CPU i logika.** Istniejące narzędzie [measure.cjs](../tools/measure.cjs) pozwala porównać osobne procesy przy tym samym ziarnie i kroku 1/60 s. Poniższe polecenia są planem przyszłych pomiarów, bez przypisywania im wyników.

~~~text
node tools/measure.cjs --graphics=low
node tools/measure.cjs --graphics=medium
node tools/measure.cjs --graphics=high
node tools/measure.cjs --graphics=low --profile
node tools/measure.cjs --verify
~~~

Trzy odcinki po 300 klatek, pierwszy na rozgrzewkę. Porównywać selfMs, inclusiveMs, uploadBytes, przemieszczenie i aktywność A*. Nie sumować czasów funkcji nadrzędnych z czasami ich wywołań. Flagi profile i verify wprowadzają narzut. Pomiar symuluje WebGL, DOM i Canvas2D, a pusty raster zmienia część generowanego świata. Nie służy do ustalania rzeczywistych FPS.

**Przeglądarka na sprzęcie docelowym.** Obecny updateFps pokazuje średnią. Dodać do F2 rejestr odstępów requestAnimationFrame przed ograniczeniem dt do 0,05 s. Przykładowo przerwa 120 ms w symulacji zostanie ograniczona do 50 ms, ale w statystyce ma pozostać 120 ms. Osobno zaznaczyć początek i koniec symulacji, budowy geometrii, odświeżenia cieni, wysłania sceny oraz ink. Pomiar wokół funkcji JS obejmuje koszt zlecania pracy. Do pomiaru GPU wykorzystać asynchroniczne zapytania EXT_disjoint_timer_query_webgl2, jeśli są dostępne, odczytywać późniejsze wyniki i odrzucać próbki disjoint. Unikać gl.finish i synchronicznego odczytu obrazu w pętli. Bez rozszerzenia raportować czas klatki i wyniki prób porównawczych, bez udawania dokładnych czasów GPU.

### Minimalny zestaw scen

Na dwóch klasach sprzętu, np. laptopie z iGPU i komputerze z wolnym CPU, zapisać model, RAM, przeglądarkę, zasilanie, rozmiar okna i ustawienia. Wykonać 30 s rozgrzewki, potem po trzy przejścia po 60 s ze stałą trasą, porą i takim samym przebiegiem zdarzeń. Zmieniać tylko jeden parametr. Porównywać na przemian wersję bazową i badaną, żeby nagrzewanie laptopa nie faworyzowało pierwszej. Start od zimnej pamięci i intro mierzyć oddzielnie.

|Próba|Co obserwować|Co oznacza wynik|
|---|---|---|
|Postój pod blokiem 49, obrót i ten sam kadr przy dwóch skalach|p95, czas końcowego przebiegu, uploadBytes|Duży zysk po samej zmianie skali sugeruje koszt pikseli lub przepustowości|
|Tłum przed kamerą i za plecami|Liczba pozy, liczba narysowanych NPC, czas drawPeople|Wysoka liczba pozy przy małej liczbie rysowanych NPC uzasadnia wcześniejszą selekcję|
|Przejazd obok B304 i szybki lot dronem|Zmiany sektorów, uploadBytes, bramy i p99|Skoki skorelowane z przebudową uzasadniają podział bufora LOD|
|Ta sama ulica w dzień i nocą|Wybór lamp CPU, czas GPU sceny, odświeżenie cienia|Rozdziela koszt sortowania od oświetlania fragmentów|
|Korek, wyjazd z garażu i interwencja|Iteracje A*, czas oczekiwania, liczba porównań pojazdów|Wskazuje, czy pierwszeństwo ma wyszukiwanie trasy, czy ruch uliczny|
|Sklep, tafla Nemo, siatki Orlika, wizja po muchomorze|Maska konturu, napisy, przezroczystości i celownik|Wykrywa regresje po uproszczeniu drugiego celu i skali obrazu|
|Dziesięć zmian profilu i kilka edycji mapy|Pamięć po ustabilizowaniu, czas odbudowy, brak utraty kontekstu|Ujawnia pozostawione zasoby oraz szczytowe zużycie przy zmianie jakości|

### Kryteria przyjęcia

Proponowany cel dla wariantu 30 FPS bez aktywnego limitera to p95 do 33,3 ms i p99 do 50 ms na uzgodnionym słabym urządzeniu. P95 oznacza, że 95% odstępów między klatkami mieści się w podanej wartości. Liczyć również pauzy powyżej 50 i 100 ms na minutę. Przy ograniczniku 30 FPS oddzielnie sprawdzić stabilność prezentacji i odchylenia zegara. Pominąć okresy ukrytej karty oraz otwartych paneli. Nie wycinać z pomiaru zwykłych zdarzeń gry.

|Wersja i scena|Sprzęt i profil|p50 / p95 / p99 w ms|Pauzy >50 / >100 ms|CPU symulacji / przygotowania|GPU sceny / ink|MiB wysłane na klatkę|Uwagi wizualne|
|---|---|---|---|---|---|---|---|
|Przed|—|—|—|—|—|—|—|
|Po|—|—|—|—|—|—|—|

Zmianę przyjąć, jeżeli efekt powtarza się ponad rozrzut pomiarów i nie wprowadza błędów rozgrywki. Dla kosztownych przeróbek proponuję wymagać co najmniej 10% poprawy p95 w problemowej scenie albo wyraźnego usunięcia pauz powyżej 100 ms. Drobne zmiany poprawiające pamięć oceniać też po możliwości poprawnego uruchomienia gry na słabszym urządzeniu.

## 5. Co odłożyć

- Pełną migrację do WebGPU lub Three.js, dopóki brak pomiaru wskazującego na dominujący koszt renderera.
- Przenoszenie całej symulacji do Web Workera. Aktualny kod dzieli globalny stan, mapę i interakcje. Jeżeli po poprawie A* nadal dominuje wyszukiwanie trasy, można niezależnie zbadać koszt przekazania migawki przeszkód i odrzucania nieaktualnych wyników.
- Usuwanie mieszkańców, zwierząt i ruchu ulicznego na Niskich. Zmieniłoby to dostępność interakcji. Najpierw ograniczyć koszt rysowania i zbędnych obliczeń.
- Globalne ograniczenie ticków AI bez rozdzielenia zegarów. people.tick przesuwa townTime, a walka, rzut, posiłek i reakcje zależą od kolejności aktualizacji. Przy późniejszej próbie rzadszych decyzji oddzielić decyzje od przemieszczania i kolizji.

**Pierwszy pakiet wdrożeniowy** powinien objąć pomiar, bezpieczny start, limit pikseli i dwie niezależne optymalizacje CPU dla przechodniów oraz zaparkowanych samochodów. Po tych zmianach powtórzyć te same trasy. Wyniki zdecydują, czy kolejnym zadaniem będzie zmniejszenie przycięć przy obrocie kamery, odciążenie nocnego oświetlenia czy skrócenie kolejek wyszukiwania drogi.
