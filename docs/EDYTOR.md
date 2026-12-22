# Pustków Osiedle – edytor mapy

Kliknij dwukrotnie **Edytor.cmd** w folderze PS. W grze wybierz **Ustawienia → Panel dewelopera → Świat → Edytor mapy → Otwórz edytor**. Kliknij **Wróć do gry**, aby sprawdzić zmiany bez przeładowywania strony.

## Pierwsza poprawka

1. Ustaw kamerę za pomocą WASD i prawego przycisku myszy. Q i E zmieniają wysokość, rolka przybliża i oddala. Shift przyspiesza lot.
2. Kliknij **Zaznacz**, potem kliknij ławkę. Żółte obramowanie pokazuje, co edytujesz. Przeciągnij ławkę lub naciśnij Delete.
3. Cofnij operację przez Ctrl+Z. Ctrl+Y ponawia zmianę. Ctrl+D pozwala ustawić kopię w nowym miejscu.
4. Wybierz **Ławka**, obróć ją klawiszem R i kliknij teren. Po ustawieniu możesz wpisać dokładny kąt w panelu.
5. Zapisz przez Ctrl+S. Sprawdź komunikat u góry ekranu.

## Zieleń i kosze

**Kosz osiedlowy** to betonowy model z metalowym obrzeżem. Poprzedni zielony model nadal jest dostępny jako **Kosz**.

**Żywopłot 1 m** i **Żywopłot 2 m** mają 1,20 m wysokości i 60 cm głębokości. Ustaw pierwszy odcinek, obróć go i użyj **Dostaw z lewej** lub **Dostaw z prawej**. Kolejne kliknięcie przedłuża szpaler o następną sekcję.

Krzewy różnią się pokrojem. Niski jest rozłożysty, kulisty tworzy zwartą kępę, a wysoki ma odsłonięte gałązki przy ziemi.

## Chodniki

Wybierz **Widok z góry** i kliknij istniejący chodnik w trybie zaznaczania. Przeciągaj żółte punkty. Ponowne kliknięcie linii pomiędzy nimi wstawia dodatkowy punkt. Zaznacz punkt i użyj przycisku **Usuń punkt**. Delete usuwa cały chodnik. Szerokość podaj w metrach.

Aby narysować nowy chodnik, kliknij **Chodnik**, zaznacz po kolei przynajmniej dwa miejsca i zatwierdź Enterem. Backspace usuwa ostatni punkt szkicu. Esc anuluje rysowanie. Trasy spacerowiczów są wyznaczane przy uruchomieniu gry, więc po większej przebudowie zapisz mapę i przeładuj stronę.

## Okna i klatki

Podleć do elewacji od strony ulicy. W trybie **Zaznacz** kliknij szybę albo drzwi i naciśnij Delete. Wejście wraz z daszkiem jest jednym elementem. Kliknięcie **Okno** lub **Wejście**, a następnie ściany, dodaje nowy element. Możesz go przesunąć po tej samej płaszczyźnie. Nowe wejście jest dekoracją, bez wnętrza i przejścia przez ścianę. Specjalne budynki, np. sklepy, mają własne modele i część ich detali nie jest dostępna do zaznaczenia.

## Zapisywanie i współpraca

- Na GitHub Pages i zwykłym serwerze HTTP gra przy każdym uruchomieniu sprawdza aktualność `data/map-edits.json`. Jeśli pobieranie trwa ponad 5 sekund albo dane są błędne, gra używa ostatniej poprawnej kopii publicznej z tej przeglądarki. Bez kopii uruchamia się mapa bazowa. Źródło i liczbę poprawek widać w edytorze.
- Prywatne zmiany zapisane w przeglądarce otworzysz przez **Pliki i podkład → Wczytaj zapis z przeglądarki**. To pełny zestaw poprawek, więc zastąpi bieżący widok. Ctrl+Z cofa wczytanie. Przed podmianą pliku w repozytorium porównaj eksport z najnowszym plikiem z `main`.
- Jeśli pod przyciskiem zapisu widzisz **PS / map-edits.json**, Ctrl+S zapisuje do tego pliku. Zostaw okno serwera otwarte podczas pracy. Zakończ go przez Ctrl+C. Następnym razem uruchom grę w ten sam sposób.
- Jeśli widzisz **Zapis lokalny w przeglądarce**, poprawki pozostają w tej przeglądarce. W Chrome lub Edge przed pierwszą zmianą możesz wybrać **Połącz map-edits.json** i wskazać plik w PS. Przy kolejnym otwarciu strony połącz plik ponownie, żeby zapisywać na dysku. Wczytanie pliku zastępuje otwartą wersję. Jeśli masz własne poprawki, najpierw wyeksportuj kopię.
- W sekcji **Pliki i podkład** możesz pobrać i wczytać JSON. Import zastępuje zestaw poprawek. Można go cofnąć.
- Przy pracy przez Git uzgodnijcie, kto edytuje mapę. Przed rozpoczęciem pobierz najnowszy plik. Do publikacji samych zmian mapy wystarczy PR z `data/map-edits.json`. Po wdrożeniu na Pages gracze zobaczą poprawki po odświeżeniu strony.
- Samo otwarcie index.html z dysku nie umożliwia automatycznego odczytu sąsiedniego pliku JSON. Użyj połączenia z plikiem lub importu. Edytor.cmd uruchamia serwer lokalny, jeżeli Node.js jest dostępny w systemie. Bez Node.js otwiera Edytor.html.

## Zdjęcie satelitarne

Otwórz **Pliki i podkład**, wybierz zdjęcie z góry, np. „mapa satelita .png” z materiałów projektu. Przytrzymaj Alt i przeciągnij zdjęcie. Ustaw szerokość w metrach, obrót i przezroczystość. Dopasuj co najmniej dwa odległe skrzyżowania. Zdjęcie jest pomocą w bieżącej sesji i nie trafia do pliku poprawek.
