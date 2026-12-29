# Pustków Osiedle — plan rozwoju immersji

Pustków ma być miejscem, w którym można spędzić cały dzień bez wyznaczonej misji. Mieszkańcy mają własne sprawy, pamiętają gracza i rozmawiają o tym, co wydarzyło się na osiedlu. Wśród zwykłych zdarzeń czasem pojawia się coś, co każe inaczej spojrzeć na opowieści spod ławki.

Poniższe pomysły to propozycje do wdrożenia. Punktem wyjścia są istniejące rozkłady dnia mieszkańców, rozmowy, zegar, Żabka, rower, zwierzęta, interwencje służb, muchomory i intro z matką.

## Priorytety

Oceny wpływu na immersję i nakładu pracy są orientacyjne. W pierwszej kolejności warto wykorzystać obecne postacie, dźwięki przestrzenne i zdarzenia, żeby ograniczyć liczbę nowych modeli i koszt renderowania w WebGL2.

| Kolejność | Funkcja | Wpływ | Nakład pracy |
|---:|---|:---:|---|
| 1 | Przestrzenne dźwięki osiedla | 5/5 | Mały–średni |
| 2 | Pamięć mieszkańców i plotki | 5/5 | Średni |
| 3 | Codzienne sytuacje między blokami | 5/5 | Średni |
| 4 | Anomalie związane z historiami spod ławki | 5/5 | Mały–średni |
| 5 | Zapis stanu świata i postępów | 5/5 | Średni |
| 6 | Dynamiczna pogoda | 5/5 | Duży |
| 7 | Własne mieszkanie i matka | 5/5 | Duży |
| 8 | Telefon i grupa osiedlowa | 4/5 | Średni |
| 9 | Prace dorywcze i ekonomia | 4/5 | Średni |
| 10 | Własne pojazdy i garaż | 4/5 | Duży |

## 1. Dźwięki prawdziwego osiedla

Każdy lokalny dźwięk powinien mieć źródło w przestrzeni 3D. Gracz, który o siódmej rano usłyszy wiertarkę, powinien móc podejść pod właściwe okno. Pora dnia i obecność mieszkańców decydują o tym, co słychać.

| Miejsce lub pora | Przykładowe dźwięki |
|---|---|
| Pod blokiem | Telewizor z otwartego okna, kaszel palacza, przesuwanie mebli |
| Klatka schodowa | Echo kroków, domofon, trzask drzwi |
| Garaże | Szlifierka, stukanie młotka, rozruch starego diesla |
| Orlik | Odbicia piłki, krzyki, uderzenia w ogrodzenie |
| Las | Dzięcioł, szelest liści, odległy ciągnik |
| Żabka | Buczenie lodówek, skaner produktów, otwieranie drzwi |
| Kościół | Dzwony o określonych godzinach |
| Noc | Świerszcze, odległe szczekanie, pojedynczy samochód |

## 2. Osiedle, które cię pamięta

Każdy mieszkaniec pamięta kilka ostatnich spotkań z graczem. Reputację można odczytać z zachowania ludzi, bez dodatkowego paska na ekranie.

- Potrącony rowerem przechodzień następnym razem odsuwa się i mówi „O kurde, znowu ten”.
- Kasjerka rozpoznaje stałego klienta i pyta „To co zwykle?”.
- Starsza pani, której gracz pomógł, przedstawia go swojej koleżance.
- Znajomi pobitego sąsiada zaczynają unikać gracza, kiedy dowiedzą się o bójce.
- Regularnie dokarmiany pies czeka pod klatką.

Plotki rozchodzą się podczas istniejących rozmów między mieszkańcami. Świadek zdarzenia może przekazać je znajomemu. Gracz usłyszy później pod blokiem urywek rozmowy.

> — To ten, co wczoraj pod Żabką się bił.
>
> — Aaa, syn tej spod siódemki?

### Pamięć mieszkańców w grze

- Po potrąceniu odejdź i wróć rowerem. Pieszy próbuje zejść z drogi.
  Po zejściu z roweru podejdź do niego i użyj **T**, żeby przeprosić.
- Kasjerka zapamiętuje pierwszy udany zakup podczas każdej wizyty przy kasie.
  Trzy takie same zakupy w pięciu ostatnich wizytach z zakupem odblokowują **E**.
  Skrót podlega zwykłym ograniczeniom portfela i plecaka.
- Między 8 a 11 szukaj Krysi przy Żabce. **T** przyjmuje zakupy, **E** odkłada
  je lub podnosi. Idź za Krysią i oddaj torby przy klatce przez **T**.
  Po 45 sekundach od odłożenia Krysia ruszy po pozostawione torby.
  Między 15 a 18 spotyka się z Jadzią przy tej klatce. Podejdź do obu,
  by usłyszeć przedstawienie. Od 18 do 20 wychodzą na spacer.
- Świadkowie i uczestnicy przekazują historie podczas spotkań pieszych,
  również poza zasięgiem słuchu gracza. Plotka ma do trzech przekazań
  i żyje trzy doby gry. Osobiste zdarzenia zostają na pięć do siedmiu dób.
  Każdy zachowuje osiem zdarzeń oraz trwałe informacje o znajomości.
- Przeglądarka przechowuje pamięć i zegar gry w `ps.estate.v1`.
  **O → Wyczyść pamięć mieszkańców** usuwa relacje i historię zakupów.
  W **F2 → Świat → Pamięć osiedla** można sprawdzić wskazaną osobę,
  prześledzić plotki lub wywołać spotkanie. Ta ostatnia opcja zapisuje
  pomoc Krysi i umożliwia ponowne przedstawienie gracza.

## 3. Życie między blokami

Małe scenki powinny dać się obserwować od początku do końca bez udziału gracza. Niektóre mogą wywoływać kolejne zdarzenia.

- Dziadek obserwuje parking z balkonu. Sąsiad rezerwuje miejsce plastikowym krzesłem.
- Ktoś myje samochód pod garażem, a dwóch chłopaków próbuje odpalić skuter.
- Sąsiadka trzepie dywan. Ktoś wynosi śmieci w kapciach albo pali w oknie.
- Kurier szuka numeru bloku. Mieszkaniec wraca ze sklepu z dwiema reklamówkami.
- Dzieci grają w piłkę między garażami. Z okna pada „Ciszej tam!”.

Przykładowy ciąg zdarzeń zaczyna się od piłki, która trafia w samochód. Włącza się alarm, właściciel wychodzi z bloku, dzieci uciekają. Wieczorem sąsiedzi mają o czym rozmawiać.

## 4. Tajemnica Pustkowa

<details>
<summary>Spoilery — co naprawdę widzieli Płaza, Kajko i Kiepek?</summary>

Każda z istniejących historii spod ławki może zawierać odrobinę prawdy. Gracz sam łączy szczegóły. Bez nagłych straszaków, znaczników misji i obowiązkowego wyjaśnienia tajemnicy.

**Płaza i moneta.** Dajesz mu dwa złote. Później w Żabce dostajesz resztę. Na rancie jednej z monet ktoś wydrapał imię Płazy. Wracasz na ławkę. Płaza nadal trzyma swoją monetę.

**Kajko i okno.** O odpowiedniej godzinie w oknie na drugim piętrze widać Kajka siedzącego na ławce wewnątrz mieszkania. Drugi Kajko nadal siedzi na podwórku.

**Kiepek i koniec mapy.** Nocą za stadionem, w drodze do lasu, dostrzegasz postać ubraną dokładnie tak jak ty. Kiedy stajesz, ona również się zatrzymuje.

Inne rzadkie anomalie do odkrycia podczas swobodnej gry

- Latarnia szczeka dwa razy po przelocie samolotu.
- O 3:33 przejeżdża samochód bez kierowcy.
- Tylko podczas mgły pojawia się dodatkowy przystanek autobusowy.
- Jeden z mieszkańców pamięta poprzednią rozgrywkę.
- W znajomym bloku pojawia się dodatkowe piętro.
- Na zdjęciu z telefonu stoi ktoś, kogo nie było w kadrze.
- Po zjedzeniu muchomora można wejść do drugiej Żabki.
- Zegar przez chwilę pokazuje 25:61.

</details>

## 5. Zapis świata i postępów

Po powrocie do gry gracz powinien zachować pieniądze, ekwipunek, zakupy, pojazdy, relacje z mieszkańcami i odkryte sekrety. Warto zapisać też porę dnia oraz stan rozpoczętych przysług. Sen w mieszkaniu może być naturalnym momentem zapisu.

Pierwszy sprawdzian ciągłości świata jest prosty. Gracz pomaga sąsiadce, kupuje część do roweru i wraca do gry po zamknięciu przeglądarki. Sąsiadka go rozpoznaje, część nadal jest w jego posiadaniu, a stan portfela zgadza się z zakupem.

## 6. Dynamiczna pogoda

| Pogoda | Wpływ na osiedle i gracza |
|---|---|
| Deszcz | Kałuże, mokry asfalt, mieszkańcy szukają schronienia pod daszkami |
| Burza | Błyski, grzmoty, możliwa awaria prądu |
| Mgła | Ograniczona widoczność i trudniejsza orientacja w lesie |
| Upał | Więcej ludzi przy sklepie, szybsze zmęczenie |
| Wiatr | Poruszające się drzewa, reklamówki latające po parkingu |
| Po deszczu | Więcej grzybów pod sosnami, zgodnie ze wskazówką Armana |

Scena do sprawdzenia w grze to letnia burza o 19:30. Niebo robi się pomarańczowe, ludzie zbiegają z Orlika, a gracz próbuje wrócić rowerem do domu.

## 7. Własne mieszkanie i matka

Rozwinąć pokój i postać matki z intro. Mieszkanie powinno dawać powody do regularnych powrotów.

- Łóżko pozwala przespać się do wybranej godziny.
- W lodówce jest jedzenie, w szafce można zostawić przedmioty.
- Z balkonu można obserwować osiedle.
- Telewizor podaje lokalne wiadomości o zdarzeniach z gry.
- Stary komputer pozwala zajrzeć na osiedlową stronę.
- Zdjęcia i pamiątki przypominają o tym, co wydarzyło się w trakcie rozgrywki.

Matka reaguje na miejsce pobytu gracza, godzinę i wydarzenia w okolicy.

> „Jak już jesteś w Żabce, to kup chleb.”
>
> „Czemu policja znowu stoi pod naszym blokiem?”
>
> „Jest dwudziesta trzecia. Gdzie ty jesteś?”

Po kilku nieodebranych telefonach wychodzi na balkon i woła gracza. Słychać ją z drugiego końca podwórka.

## 8. Telefon i grupa osiedlowa

Gracz wyciąga telefon z własnym interfejsem. Kontakty i SMS-y pozwalają umawiać się z Armanem, odbierać prośby od matki i słuchać plotek. Aparat zapisuje zdjęcia w galerii. Mapa, prognoza pogody i ogłoszenia pomagają planować dzień, znaleźć pracę albo kupić używany pojazd.

Wpisy na grupie osiedlowej wynikają z tego, co mieszkańcy widzieli. Po brawurowej przejażdżce rowerem może pojawić się taki post z komentarzami sąsiadów.

> **Grażyna K. · 14 min temu**
>
> Czy ktoś zna rodziców tego chłopaka, co jeździ rowerem między blokami jak wariat??? Następnym razem dzwonię na policję!!!

## 9. Prace dorywcze i ekonomia

Kwoty są propozycją do sprawdzenia podczas rozgrywki.

| Zajęcie | Wynagrodzenie |
|---|---:|
| Oddawanie butelek | 1 zł za sztukę |
| Zbieranie puszek | 0,50 zł za sztukę |
| Koszenie trawnika | 30 zł |
| Wyprowadzanie psa | 15 zł |
| Rozwożenie ulotek rowerem | 25 zł |
| Sprzedaż grzybów | Zależnie od gatunku |
| Dostarczanie zakupów sąsiadom | 10 zł + napiwek |
| Pomoc w garażu | 40 zł |
| Wędkowanie i sprzedaż ryb | Zależnie od połowu |

Pierwsze zarobki można wydać na latarkę, ubrania, wędkę i sprzęt wędkarski, części rowerowe albo wyposażenie mieszkania.

## 10. Własne pojazdy i garaż

Od ulepszania roweru przez używany motorower po pierwszy samodzielnie kupiony samochód. Ogłoszenia w telefonie pozwalają znaleźć używanego Poloneza, a własny garaż daje miejsce do przechowywania pojazdu. Praca u sąsiada w garażu może być pierwszą okazją do poznania przyszłego sprzedawcy.

## Drobne usprawnienia do wprowadzania po drodze

**Ruch i perspektywa.** Widoczne nogi w pierwszej osobie, dłonie na kierownicy, subtelne kołysanie kamery, odgłosy kroków zależne od nawierzchni, siadanie na ławkach i opieranie roweru o ścianę.

**Otoczenie.** Światła zapalające się stopniowo w mieszkaniach, sylwetki za firankami, ćmy wokół latarni, ptaki na przewodach, para z ust w chłodne poranki i ślady opon na ziemi. Pod sklepem niedopałki, kapsle i paragony. Na klatkach ogłoszenia zmieniające się z dnia na dzień.

**Interakcje.** Jeden klawisz kontekstowy do obsługi domofonu, pukania do drzwi i siadania. Możliwość uruchomienia alarmu samochodowego, gry w piłkę na Orliku, rozpalenia ogniska i zaproszenia Armana na rower.

## Docelowy dzień na osiedlu

Budzisz się o 9:40. Matka już wyszła. Zostawiła ci 20 zł i kartkę, żebyś kupił chleb.

Schodzisz na dół. Sąsiad wierci. Pod blokiem czeka pies, którego wczoraj nakarmiłeś. Wsiadasz na rower, mijasz ekipę remontującą drogę. Pod Żabką Płaza prosi o dwa złote.

Kupujesz Prince Polo. O chlebie zapominasz.

Arman pisze, że idzie na grzyby. Jedziecie razem do lasu. Zaczyna padać, więc chowacie się pod garażami. W oddali słychać straż pożarną.

Wieczorem wracasz przez osiedle. Zapalają się latarnie. Z otwartego okna słychać telewizor. Matka dzwoni trzeci raz.

Przechodzisz obok ławki Płazy.

Przelatuje samolot.

**Latarnia szczeka dwa razy.**
