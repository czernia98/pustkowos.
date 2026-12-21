# Rybak — sklep wędkarski w budynku B394 + mural KS Wisłoka Dębica

> Dokument referencyjny do przekazania agentowi realizującemu implementację.
> Zawiera: (1) oryginalną specyfikację użytkownika, (2) potwierdzone decyzje o układzie,
> (3) zweryfikowaną geometrię i system transformacji, (4) API techniczne gry,
> (5) dokładny plan edycji plik po pliku, (6) weryfikację, (7) listę zakazów.
>
> Kontekst: repo `pustkowos.`, gałąź `kuba-palka-prawa`. Gra = zwykłe pliki `<script>`
> w korzeniu repo, bez frameworka i bez buildu. `scale=.44`, `rad=Math.PI/180`.

---

## 1. Streszczenie zadania

W istniejącym budynku **B394** (`district.structures[313]` w `geodata.js`) powstaje:

1. **Sklep wędkarski „Rybak”** — parterowy, **wnętrze można wejść i spacerować**
   (wejście przez drzwi, obchodzenie regałów), **ALE bez kasjerki, bez NPC,
   bez systemu zakupów, bez HUD** — tylko odniesienie przestrzenne/wizualne.
2. **Front = zachodnia, długa ściana** (9,59 m): **drzwi w lewym (północnym) końcu**,
   **okno z metalową kratą w prawym (południowym) końcu** — obie od strony chodnika.
3. **Mural = południowa, krótka ściana** (6,75 m): herb **KS Wisłoka Dębica**
   namalowany płasko na ciemnozielonej, matowej, lekko zużytej ścianie
   (tekstura/dekal, nie wypukła tablica), **częściowo zasłaniany przez naturalną
   roślinność rosnącą PRZED ścianą**.
4. **Nazwa sklepu „Rybak”** jako szyld na froncie.

Układ potwierdzony z użytkownikiem (odpowiedzi na pytania):
`Front=ZACHODNIA (długa), mural=POŁUDNIOWA (krótka)`;
`Drzwi=LEWA (róg północny p1), okno=PRAWA (róg południowy p2)`;
wnętrze `Wchodzisz i spacerujesz (bez kasy/NPC)`; nazwa `Rybak`.

> Uwaga: w wklejonej specyfikacji muralu jest zdanie „po lewej stronie od punktu
> obserwacji” — **późniejsza, wyraźna potwierdzenie użytkownika ma pierwszeństwo:
> mural jest na ścianie POŁUDNIOWEJ**.

---

## 2. Oryginalna specyfikacja użytkownika (verbatim)

### 2.1 Wiadomość wejściowa

> Budynek b394, na froncie od strony drogi/chodnika maja byc drzwi po lewej
> stronie oraz okno po prawej z kratą. Z prawej strony budynku patrząc od strony
> chodnika widnieje mural klubu sportowego Wisloka Debica:

### 2.2 Specyfikacja muralu (wklejona przez użytkownika)

> **SPECYFIKACJA MURALU 3D — WISŁOKA DĘBICA** — Przeznaczenie: opis referencyjny
> dla tekstowego modelu generującego lub planującego środowisko 3D. Język: polski.
>
> **1. CEL I KONTEKST** — Na zewnętrznej ścianie budynku znajduje się duży,
> kibicowski mural poświęcony klubowi KS Wisłoka Dębica. Mural jest namalowany
> bezpośrednio na ciemnozielonej ścianie. To element otoczenia budynku, a nie
> osobna tablica ani baner.
>
> **2. UKŁAD KOMPOZYCJI**
> - Mural zajmuje znaczną część widocznego fragmentu ściany.
> - Głównym elementem jest duży herb KS Wisłoka Dębica, umieszczony centralnie
>   lub lekko przesunięty w obrębie malowanej kompozycji.
> - Wokół herbu mogą występować duże, stylizowane litery lub graficzne akcenty
>   w kolorach klubowych, ale nie powinny konkurować z czytelnością herbu.
> - Kompozycja ma charakter stadionowy, kibicowski i lokalny, nie wygląda jak
>   elegancka reklama komercyjna.
>
> **3. OFICJALNY HERB — WAŻNE CECHY** — Odwzoruj herb na podstawie oficjalnego
> znaku KS Wisłoka Dębica:
> - kształt pionowej tarczy z zaokrąglonymi górnymi narożnikami i zwężającym
>   się, zaokrąglonym dołem;
> - mocny, czarny obrys tarczy;
> - naprzemienne pionowe pasy zielone i białe wewnątrz tarczy;
> - u góry wewnątrz tarczy czarny napis/liczba „1908”;
> - przez środek tarczy przebiega szeroki, ukośny biały pas;
> - na ukośnym pasie duży, czarny napis „WISŁOKA”;
> - w dolnej części tarczy czarny napis „DĘBICA”.
>
> Nie zastępuj herbu ogólną piłkarską tarczą, piłką, lwem ani innym symbolem.
> Zachowaj prawidłową pisownię: WISŁOKA, DĘBICA, 1908.
> Kolory klubu: ciemna/średnia zieleń, biel i czerń.
>
> **4. TŁO I MATERIAŁ ŚCIANY** — Powierzchnia ściany jest ciemnozielona, matowa
> i lekko zużyta. Mural wygląda na namalowany farbą bezpośrednio na tynku lub
> elewacji. Krawędzie malunku nie muszą być idealnie sterylne; może być
> widoczna delikatna faktura farby i ściany. Górną krawędź budynku wieńczy jasna,
> wąska listwa lub krawędź dachu.
>
> **5. ROŚLINNOŚĆ PRZED MURALEM** — Przed ścianą rosną krzewy i młode drzewa,
> które częściowo zasłaniają malunek:
> - niższe, gęste krzewy w dolnej części kadru;
> - cienkie gałęzie i liczne jasnozielone liście wchodzą przed mural,
>   częściowo zasłaniając herb oraz fragmenty napisów;
> - roślinność nieregularna, naturalna, nieprzystrzyżona;
> - liście jasnozielone, świeże, dobrze widoczne na tle ciemnej ściany;
> - nie zasłaniaj całego muralu: herb ma pozostać rozpoznawalny, ale jego
>   fragmenty powinny być przysłonięte przez gałęzie.
>
> **6. OŚWIETLENIE I ATMOSFERA** — Światło dzienne, naturalne i miękkie.
> Zielone liście jaśniejsze od ciemnozielonej ściany. Realistyczny, nieco
> surowy wygląd prawdziwego otoczenia lokalnego obiektu sportowego.
>
> **7. WYMAGANIA DLA REKONSTRUKCJI 3D**
> - Ściana budynku jest płaska i pionowa.
> - Mural = tekstura lub warstwa decal na powierzchni ściany, **nie** wypukły
>   obiekt. Herb przylega do płaszczyzny ściany.
> - Krzewy i gałęzie **fizycznie przed ścianą**, na pierwszym planie.
> - Zachowaj relację głębi: kamera/gracz → krzewy i gałęzie → ściana z muralem.
> - **Nie** umieszczaj roślin za ścianą ani na jej powierzchni.
> - **Nie** dodawaj witryn sklepowych, drzwi ani okien w obszarze muralu.
> - **Nie** wymyślaj dodatkowych napisów, sponsorów ani logotypów.
>
> **8. PRIORYTETY WIERNOSCI** — (1) czytelny, prawidłowy herb Wisłoki Dębica;
> (2) ciemnozielone tło ściany; (3) naturalne krzewy i gałęzie częściowo
> zasłaniające mural; (4) realistyczna faktura farby, elewacji i liści;
> (5) prosty, autentyczny wygląd lokalnego muralu kibicowskiego.
>
> **9. OGRANICZENIA ŹRÓDŁA** — Zdjęcie referencyjne jest nieostre; część grafiki
> zasłaniają rośliny. Nie zgaduj nieczytelnych napisów. Oficjalny herb odwzoruj
> zgodnie z opisem; pozostałą część kompozycji traktuj jako zielono-białą
> grafikę kibicowską.

### 2.3 Opis wnętrza (wklejony przez użytkownika)

> **Opis środowiska 3D – sklep wędkarski (widok od wejścia)**
>
> **1. Charakterystyka** — Wnętrze niewielkiego, mocno wyposażonego sklepu
> wędkarskiego. Prostokąt, stosunkowo wąskie, ale głębokie. Zapełnione dużą
> ilością towaru, regałów, ekspozytorów i kartonów. Charakter użytkowy,
> nieco stary i tradycyjny — **nie** nowoczesny butik. Towary gęsto,
> przestrzeń handlowa częściowo zastawiona.
>
> **2. Orientacja (z wejścia w głąb)** — Lewa strona: wysokie regały z
> produktami. Środek: główna przestrzeń komunikacyjna + ekspozytory z
> wyposażeniem. Prawa strona: duża ściana ekspozycyjna z zawieszonym sprzętem.
> Tylna ściana: ciemnoczerwone wykończenie, klimatyzator, dodatkowe wyposażenie.
>
> **3. Lewa strona** — Wzdłuż lewej ściany wysokie, metalowe regały
> magazynowo-sklepowe: ciemna konstrukcja metalowa, kilka poziomów półek,
> niemal całkowicie zapełnione. Górne półki: większe opakowania i pudełka.
> Produkty: pudełka i pojemniki na akcesoria, przynęty, opakowania,
> zielone i czarne plastikowe skrzynki, drobny sprzęt. Dolne półki również
> zapełnione (nie zostawiać pustych).
>
> **4. Środek** — Wysokie, wąskie stojaki ekspozycyjne; wędki i długie elementy
> sprzętu ustawione pionowo; ciemne metalowe konstrukcje; pudełka i kartony
> bezpośrednio na podłodze; pojemniki z drobnymi akcesoriami. Stos kartonów
> różnej wielkości (część otwarta, część zamknięta) zajmujący znaczną
> powierzchnię podłogi i częściowo ograniczający przejście. Główne przejście
> wąskie, prowadzi do tyłu — nie szeroki, pusty korytarz.
>
> **5. Prawa strona** — Duża **biała perforowana tablica ekspozycyjna
> (pegboard)** na ścianie, regularny układ otworów z hakami. Na hakach:
> kołowrotki w różnych rozmiarach, akcesoria w plastikowych opakowaniach,
> drobne elementy, sprzęt w przezroczystych blistrach, akcesoria metalowe i
> plastikowe — bardzo gęsto, wiele rzędów i kolumn. Niżej: drewniany lub
> drewnopodobny mebel z półkami z dodatkowymi kartonami. Przed prawą ścianą:
> **skośny, wolnostojący ekspozytor reklamowy marki Kamatsu**, skierowany
> w stronę wejścia, częściowo zasłaniający wyposażenie za nim.
>
> **6. Tylna ściana** — Pomalowana na **ciemnoczerwony**. W górnej części
> **biały klimatyzator ścienny**; po jego lewej dodatkowe elementy i półki.
> W pobliżu: dodatkowe metalowe regały, pudełka, sprzęt, pojemniki i skrzynki.
> Ściana częściowo zasłonięta przez wysokie regały i ekspozytory.
>
> **7. Podłoga** — Jasne, szarobeżowe płytki ceramiczne, kwadratowe, regularne,
> ciemniejsze fugi. Duża część zasłonięta kartonami, stojakami i produktami;
> wolna przestrzeń głównie w przejściu.
>
> **8. Sufit i oświetlenie** — Biały, płaski, stosunkowo niski. Podłużne
> świetlówki fluorescencyjne bezpośrednio pod sufitem; chłodne, jasne,
> równomierne światło. Widoczne instalacje i małe urządzenia przy suficie.
>
> **9. Kolorystyka i materiały** — Biały (sufit, pegboard); ciemna czerwień
> (tył); czarny/ciemnoszary (metal); jasny szary/beż (podłoga); brązowy
> (kartony, drewno); wielokolorowe akcenty (opakowania). Materiały: metal
> proszkowy, perforowana płyta, ceramika, tektura, plastik.
>
> **10. Wskazówki** — **Nie:** duże przestronne pomieszczenie; idealnie
> symetryczne regały; duże puste powierzchnie podłogi; zwykłe półki zamiast
> ekspozycji ściennej; pomijanie kartonów na podłodze; nowoczesny,
> minimalistyczny wystrój. **Tak:** wyraźny podział lewa regały / środek
> towar / prawa pegboard; duża biała perforowana tablica z kołowrotkami
> po prawej; ciemnoczerwony tył; klimatyzator wysoko; liczne drobne obiekty
> dające wrażenie mocno zaopatrzonego sklepu; perspektywa od wejścia w głąb.
> Opis = referencja wizualna i przestrzenna, nie dokumentacja architektoniczna.

---

## 3. Geometria budynku B394 (zweryfikowana)

Kąt `district.structures[313]` (`p.length===4`), współrzędne w metrach e/s
(e = wschód/x, s = południe/z; `localMap(e,s)=[440+e/scale, 222+s/scale]`):

| róg | e/s (m) | pozycja |
|---|---|---|
| p0 | `(-459.5, 331.3)` | NE (najbardziej północny) |
| p1 | `(-466.0, 332.6)` | NW (najbardziej zachodni) — **drzwi** |
| p2 | `(-464.1, 342.0)` | SE (najbardziej południowy) — **okno z kratą** |
| p3 | `(-457.5, 340.6)` | E — tył |

Ściany (kolejność p0→p1→p2→p3→p0):

| ściana | długość | kierunek | rola |
|---|---|---|---|
| 0: p0→p1 | 6,63 m | ~101° | północ (lewa ściana wnętrza) |
| 1: p1→p2 | 9,59 m | **78,6°** | **ZACHODNIA — front** (drzwi + okno + szyld) |
| 2: p2→p3 | 6,75 m | **-12°** | **POŁUDNIOWA — mural** |
| 3: p3→p0 | 9,51 m | ~106° | wschodnia (tył, d.czerwona + klimatyzator) |

- Centroid: **e/s `(-461.75, 336.65)`** — **poza** zakazem pętli generycznej
  (`e>-106&&e<140&&s>-68&&s<138&&kind m/h`), więc gałąź specjalna jest
  osiągalna.
- Wszystkie 4 rogi leżą **wewnątrz** granicy gry (`inside()=true`) — gracz
  tam dojdzie.
- Wznios terenu przy środku zachodniej ściany: **≈ 2,66 m** — porównywalny
  z działającymi sklepami wejściowymi (Żabka 2,72 m, market 1,94 m) →
  **standardowy wzorzec `shopFloor`/`storeBlocked` działa bez special-case’ów**.

### 3.1 System transformacji sklepu (zweryfikowany, dokładny roundtrip)

- **O** (origin) = środek zachodniej ściany = `[-465.05, 337.3]`
- **I** (oś „do sklepu”, na wschód) = `[0.980, -0.198]`
- **R** (oś „w prawo”, na południe; u>0 = południe) = `[0.198, 0.980]`
- I i R są ortonormalne; `u` ujemne = północ (strona drzwi), `d=0` = ściana
  przednia (zachodnia), `d>0` = w głąb (wschód/tył).

```js
const FISH_O=[-465.05,337.3],FISH_I=[0.980,-0.198],FISH_R=[0.198,0.980]
function fishingWorld(u,d){
 return [FISH_O[0]+u*FISH_R[0]+d*FISH_I[0], FISH_O[1]+u*FISH_R[1]+d*FISH_I[1]]
}
function fishingLocal(X,Z){
 const de=(X-440)*scale-FISH_O[0], ds=(Z-222)*scale-FISH_O[1]
 return [de*FISH_R[0]+ds*FISH_R[1], de*FISH_I[0]+ds*FISH_I[1]] // -> [u,d]
}
```

(`X,Z` = jednostki lokalne 440/222, czyli te same, które ma gracz `x,z`;
wynik `fishingWorld` to metry e/s.)

Mapa rogów → (u,d) — zweryfikowana:

| róg | u | d |
|---|---|---|
| p1 (NW, drzwi) | -4,79 | 0,00 |
| p2 (SE, okno) | +4,79 | 0,00 |
| p0 (NE) | -4,78 | 6,63 |
| p3 (E, tył) | +4,73 | 6,75 |

**Skrzynka wnętrza: `u ∈ [-4.8, 4.8]`, `d ∈ [0, 6.6]`.**

Roundtrip (sprawdzony numerycznie):
`fishingWorld(-4.8,0) → (-466.00, 332.60)` = p1 ✓;
`fishingWorld(4.8,0) → (-464.10, 342.00)` = p2 ✓;
`fishingWorld(0,6.6) → (-458.58, 335.99)` ≈ środek tyłu ✓.

Gdyby agent potrzebował ponownej weryfikacji geometrii: wyciąganie `district`
z `geodata.js` **wymaga** formy IIFE —
`const d=(0,eval)("(function(){ "+fs.readFileSync('geodata.js','utf8')+"; return district; })()")`
(naive `eval` z odciętym `const district=` pada: `Unexpected token 'const'`).

---

## 4. API techniczne gry (co użyć i czego nie)

### 4.1 `box(x,y,z,w,h,d,c,a=0,t=0,s=0)` — `renderer.js:3`

- `y` jest **absolutnym Y świata** (funkcja robi `y+=fixedLevel??elevation(x,z)`
  — więc przy ustawionym `fixedLevel` podaje y **relatywnie do terenu w
  środku budynku**);
- wloczność w shaderze: `local = p` — narożnik pudła w przestrzeni ±0.5
  (`local.x/y/z ∈ [-.5,.5]`), `origin = pos` = środek pudła;
- `a` = obrot **w stopniach**, `t` = indeks slotu tekstury, `s` = poziom
  cull/detail (0/1/2);
- `t===60||63` idzie do `netBatch` (siatki), reszta do `batches[s]`.

### 4.2 `frame(x,z,a)` — `scene.js:4`

Zwraca `(u,y,v,w,h,d,col,t=0,k=0) => box(...)`, gdzie **u/v to metry** w
obróconym lokalnym układzie (x→u, z→v), `y` absolutna (jak w box).
`c=cos(a*rad), s=sin(a*rad)`.

### 4.3 `area(x,z,w,d,a,h=0)` — `scene.js:8`

- `h>0` → pcha test **solid** (`Y<h+.25` i wewnątrz obróconego prostokąta)
  do `solid[]` i test **clear** do `clear[]`;
- `h=0` (domyślnie) → **tylko** test clear (`Y<0.25` nigdy nie zablokuje
  gracza na gruncie) — tak jest dla Żabki (scene.js:178).
- `x,z` w jednostkach 440/222, `w,d` w tych samych jednostkach (m/scale),
  `a` w stopniach.

### 4.4 `solid[]` / kolizje gracza

- `valid(X,Z,Y)` (index.html:83): `inside(X,Z)&&(Y>2||!trafficSolid(X,Z))
  && !solid.some(t=>t(X,Z,1,Y))` — ruch x/z jest gate’owany tą funkcją.
- **Ważne:** dla Żabki `solid.push(storeBlocked)` dzieje się w pętli
  `buildings` w `scene.js:178`, **nie** w `makeDistrict()`. Sklep wędkarski
  jest budowany **wewnątrz** `makeDistrict()` → trzeba samemu wywołać
  `solid.push(fishingBlocked)` (w `fishing394()`, przy ładowaniu sceny).

### 4.5 Decal cienkiej ścianki (wzorzec muralu)

Wzorzec z kaplicy (`renderer.js:191`):

```glsl
if(T==77.&&abs(local.z)>.499)col=texture(chapelSheet,vec2(.5+local.x,.5-local.y)).rgb;
```

`abs(local.z)>.499` = tylko dwie cienkie (±z) ścianki pudła; `local.y` →
wysokość `h`, `local.x` → szerokość `w`. Mural = **cienki box** (małe `d`,
np. 0.05–0.08 m) tuż przed ścianą, obrócony o kąt ściany, z `T==78` i
nowym samplerem `fishingSheet`.

**Wolne sloty GPU i wartości T:**
- użyte sloty GPU: 4–14 → **slot 15 jest wolny** → `[15,'fishingSheet',fishingMural()]`;
- użyte T: 1–12, 20–35, 40–44, 46–58, 60–77, 81, 82, 84–91, 96+
  → **wolne: 78, 79, 80, 83** (poza „świetlnym” pasmem 90s).
  **T==78 = mural, T==79 = szyld „Rybak”** (opcjonalnie 80/83).

### 4.6 Szyldy literowe — **NIE** używać `sign()`

Arkusz letteringu (T 20–35) jest **całkowicie zajęty**: `sign(row,txt,...)`
(`shops.js:7`) pisze na wspólnym canvasie `signs` 1024² w rzędach 64 px i
wystawia cienki box `S(u,y,v,w,h,.08,bg,20+row)`; rzędy 0–15 używają
shops.js/store.js/districtLife/ambulance/police/nemo/orlik/people/settings.
Nazwa „Rybak” musi więc iść inną drogą:
- **zalecane:** region 2 canvasa `fishingSheet` + `T==79` (dekal), albo
- litery jako małe boxy (technika pixel-text z `scene.js` ~246: `ctx.measureText`
  + per-piksel `B(...)`, jak nazwy JUBILATKA/Żabka).

### 4.7 `roof(p,h)` — `district.js:70`

Buduje poziome trapezy dachu do `roofVertices` z `p` w metrach e/s
(wewnętrznie `x-30*scale, z-88*scale`); `h` = **absolutne Y** (bez
`elevation` — stąd wzorzec `fixedLevel=elevation(X,Z); roof(p,top+fixedLevel); …walls…; fixedLevel=null`).

### 4.8 `mapEditor.group(type,build)` — `editor.js:54`

Zapamiętuje batchy z `build()` jako szablon `type:x,y,z` (edytowalne w
edytorze, F2). Dozwolone typy m.in. `tree`, `shrubRound`, `shrubLow`,
`door`, `window`, `bench`, `lamp`. **Drzwi, okno i cała roślinność przed
muralem powinny być owinięte w `mapEditor.group(...)`** (po jednym
krzewie/drzewie), żeby edytor mógł je przesuwać. `mapEditor` jest globalny
dostępny, gdy działa `makeDistrict()` (editor.js ładuje się przed scene.js).

### 4.9 `pane(u,y,v,w,h,n=2)` — `shops.js:15` (wzorzec okna)

Ivory rama (w+.14, h+.14, grubość .12) + szkło `T=4` (w, h, .045) +
przegródki + stalowy paraпет (.065/.28). Dla **kraty** dookleja się wierzty
pionowe/poziome cienkie boxy stalowe (`'41494b'`) przed szkłem — lokalny
analog w `fishing.js` (pane jest lokalny w shops.js, nie jest globalny).

### 4.10 Podłoga wejściowa i gracz

- Gracz = punkt; gdy nie leci: `y=1.72+shopFloor(x,z)` (index.html:109).
- `shopFloor` to **globalna** funkcja z `store.js:12` (deklaracja `function`
  → globalne wiązanie nadpisualne). Żabka: rampa `d<0` przy wejściu
  (`Math.max(0,Math.min(.76,(d+2.56)*.59))` gdy `|u|<1.02`), w środku
  `.76` w granicach.
- `heroGround = churchGround+shopFloor` (`hero.js`) — `churchGround`
  (kosciol.js:5) jest 0 poza kościołem → **połączony** `shopFloor` pokryje
  Rybaka, o ile nadpisanie nastąpi **przed** ładowaniem hero.js
  (fishing.js jest przed scene.js → OK).
- `KeyF` (lot) nie startuje gdy `shopFloor(x,z)===0`; `KeyE` (interakcja)
  nie działa gdy `shopFloor(x,z)` — po scaleniu zachowa się to poprawnie
  nad podłogą Rybaka.
- Teleporty: `KeyJ`/`KeyZ` (`index.html`, blok `onkeydown`) używają
  `buildings.find(b=>b[8]===...)` — **B394 NIE jest w `buildings`**
  (jest strukturą district) → teleport Rybaka musi **hard-codować**
  pozycję z `fishingWorld`.

### 4.11 Wzorzec kolizji wejściowego sklepu — `store.js:18` (do naśladowania)

```js
function storeBlocked(X,Z,r,Y){
 const [u,d]=shopLocal(X,Z),pad=r*scale;
 if(Y>16.3||u< -4.48-pad||u>28.08+pad||d< -pad||d>14.96+pad)return false // poza sylwetką → nie blokuj
 if(Y>3.64||bike.mounted||u< -3.64+pad||u>4.06-pad||d>9.23-pad)return true  // wnętrze = blok, poza przejściem
 if(d<.17+pad&&Math.abs(u)>.96-pad)return true // ściana przednia: stała poza luką drzwi
 if(u>2.42-pad&&d<5.85+pad)return true
 return racks.some(([a,b,w,l])=>Math.abs(u-a)<w/2+pad&&Math.abs(d-b)<l/2+pad)
}
```

Dla Rybaka **logika się odwraca** (wnętrze jest przeważnie przechodnie,
a nie blokowane): poza sylwetką `false`; wewnątrz: `true` tylko dla
`bike.mounted`, pasu ściany przedniej (z luki na drzwi) i listy AABB
regałów/kartonów.

### 4.12 Kolejność ładowania (index.html, ~linia 30)

`map.js → geodata.js → stadion.js → orlik.js → kosciol.js → district.js →
nemo.js → daylight.js → renderer.js → shops.js → store.js → mushrooms.js →
batons.js → <!--MAPDATA--> → editor.js → scene.js → bike.js → drone.js →
hero.js → people.js → voices.js → settings.js → audio.js → throwing.js →
gameplay.js → traffic.js → police.js → ambulance.js → districtLife.js`

**`fishing.js` wchodzi po `store.js` i przed `scene.js`** (np. tuż po
store.js) — żeby: (a) nadpisać globalny `shopFloor` przed `hero.js`
i `tick()`, (b) mieć `fishingMural` gotowy do `renderer.init()` (wołany z
`init()` w index.html) i `fishing394` gotowe do `makeDistrict()`
(**ostatnia** linia scene.js:264).

---

## 5. Plan edycji plik po pliku

### 5.1 `fishing.js` — **nowy plik** (serce implementacji)

Top-level globalne (jeden plik, kilka sekcji):

1. **Stałe transformacji** — `FISH_O`, `FISH_I`, `FISH_R` (jak w §3.1) +
   `fishingWorld(u,d)` + `fishingLocal(X,Z)`.
2. **`fishingMural()`** — zwraca canvas 2D. **Atlas 1024×1024 w 2 regionach:**
   - **region A = górna połowa (y 0–512): mural** — ciemnozielone matowe
     tło (gradient + ziarno zużycia, `seed` deterministyczny:
     `let seed=7;const next=()=>(seed=seed*16807%2147483647)/2147483647`),
     pośrodku herb Wisłoki zgodnie z §2.2 pkt 3 (pionowa tarcza, zaokrąglone
     górne narożniki, zwężony zaokrąglony dół, gruby czarny obrys, pionowe
     pasy zieleń/biel, „1908” u góry, szeroki ukośny biały pas z „WISŁOKA”,
     „DĘBICA” na dole), wokół tona zielono-białych kibicowskich akcentów
     (bez wymyślania sponsorów/napisów);
   - **region B = dolna połowa (y 512–1024): szyld „Rybak”** — biały/zielony
     tło + gruby czarny napis „Rybak” (font `900 Segoe UI`).
   - Wejście `fishingMural()` jest **deterministyczne** (seed) — tak jak
     `chapelPoster()` (district.js:401) i `marketArtwork()` (district.js:290).
3. **`fishing394(p)`** — model budynku. Struktura jak `market305(p)`
   (district.js:187) / `oldChurch298()` (district.js:313):
   ```js
   function fishing394(p){
    const [X,Z]=localMap(-461.75,336.65)
    fixedLevel=elevation(X,Z)
    const H=3.1
    roof(p,H+fixedLevel)
    // …ściany, front, mural, wnętrze…
    // footprint do testu clear (sylwetka ~prostokąt):
    area(440-461.75/scale, 222+336.65/scale, 9.6/scale, 6.8/scale, 78.6)
    solid.push(fishingBlocked)
    fixedLevel=null
   }
   ```
   Pod-sekcje (wszystkie boxy przez `frame(x,z,ang)` danej ściany):
   - **4 ściany**: `B(0,(H+low)/2,0,L+.08,H-low,.27,col,6)` (wzorzec
     generyczny, district.js:~114) — kolory: front/strony `baa998`-ish,
     **tył (p3→p0) ciemnoczerwony `7a3b33`-ish**, górna listwa `'515966'`.
   - **Front (p1→p2, kąt 78.6°)**: **drzwi w lewym/północnym końcu**
     (u≈-4.3, szer. ~1.0 m): rama ivory + skrzydło, owinięte
     `mapEditor.group('door',...)`; **okno z kratą w prawym/południowym
     końcu** (u≈+4.3, ~1.6×1.4 m): wzorzec `pane()` (§4.9) + kratę =
     kilka wertykali/horyzontali stalowych (0.05–0.08 m) przed szkłem,
     owinięte `mapEditor.group('window',...)`; **szyld „Rybak”** nad
     drzwiami: cienki box (w≈1.8, h≈0.5, d≈0.08) na froncie z `T==79`.
   - **Mural (p2→p3, kąt -12°)**: cienki box **tuż przed** ścianą
     (v≈+0.05 od ściany), `w≈6.6, h≈2.4, d≈0.06`, `T==78`, y-centrum ≈1.6.
   - **Roślinność przed muralem**: 3–5 grup (krzewy niskie + 1–2 młode
     drzewka, jasnozielone korony, nieregularne) **po przedniej** stronie
     południowej ściany, każda w `mapEditor.group('shrubLow'|'shrubRound'|'tree',...)`;
     rozmieszczone tak, by zakryć **dolną część herbu i fragmenty napisów**,
     nie cały herb. Nie zostawiaj za ścianą.
   - **Wnętrze** (wspólny `B` przez `frame` środka sklepu, kąt 78.6°;
     y względem `fixedLevel`; podłoga na **+0.76**):
     - **lewa/północ (u≈-4.3)**: wysokie ciemne metalowe regały (kilka
       poziomów), gęsto wypełnione: pudełka, zielone/czarne skrzynki,
       drobny towar (małe boxy w losowych, deterministycznych kolorach —
       seed jak w `buildStore`, store.js:25);
     - **środek**: wąskie, wysokie stojaki z pionowymi wędkami (cienkie
       boxy) + stosy kartonów na podłodze (różne rozmiary, część „otwarta”
       = ciemniejszy wierzch);
     - **prawa/południe (u≈+4.3)**: biała perforowana tablica (wielki
       jasny box przy ścianie, ew. wzór perforacji z regionu A/B atlasu
       lub po prostu gęsto zawieszone przedmioty: kołowrotki = małe
       cylindry/boxy w rzędach, blistry = cienkie jasne boxy) + niżej
       drewniana półka z kartonami + **skośny wolnostojący ekspozytor
       „Kamatsu”** (nachylony box, skierowany do wejścia, częściowo
       zasłaniający to, co za nim);
     - **tył (d≈6.5)**: ciemnoczerwona ściana + **biały klimatyzator**
       wysoko (box 0.9×0.28×0.3) + regały/pudełka;
     - **podłoga**: płaski box 0.76 nad terenem, kolor jasny szarobeżowy
       (`'d8cab6'`, `t=10` jak podłoga Żabki) — kafelki jako teksturacja
       są opcjonalne (można dorzucić region do atlasu, ale nie wymagane);
     - **sufit**: biały płaski (h≈2.9–3.1, `t=10`) + **podłużne
       świetlówki** (`'fffbe1', t=11` — tak jak lampy w buildStore) w
       osi d + drobne instalacje.
   - **`fishingBlocked(X,Z,r,Y)`** — jak §4.11, ale: granice sylwetki
     `u∈[-4.8,4.8], d∈[-0.15,6.6]` (pasek przed drzwiami przechodni),
     próg lotu `Y>6` (dach 3.1+2.66≈5.8); `bike.mounted` → true;
     ściana przednia (d<~0.25) stała **poza lukią drzwi** (drzwi w
     u≈-4.3, luka ~1.0 m szerokości, np. `u>-4.8+pad&&u<-3.8+pad`);
     reszta = `fishRacks.some(...)` — **lista AABB `[u,d,w,l]`**
     wygenerowana z faktycznie postawionego umeblowania (regały, stojaki,
     kartony, Kamatsu, mebel przy pegboardzie).
4. **`fishingFloor(X,Z)`** — 0.76 wewnątrz (`u∈[-4.8,4.8], d∈[0,6.6]`);
   rampa 0→0.76 przed drzwiami (pasek `d∈[-1.3,0]`, `u` przy drzwiach,
   wzór Żabki: `Math.max(0,Math.min(.76,(d+1.3)*.585))`); 0 poza.
5. **Scalenie z globalnym `shopFloor`** (na końcu fishing.js):
   ```js
   const shopFloor0=shopFloor
   shopFloor=(X,Z)=>Math.max(shopFloor0(X,Z),fishingFloor(X,Z))
   ```
   (działa, bo `shopFloor` z store.js to `function` declaration →
   nadpisualne globalne wiązanie; hero.js ładowane później widzi scalone).

### 5.2 `district.js` — gałąź w `makeDistrict()`

W pętli struktur, **tuż po** gałęzi kościoła (linia 108
`if(church){largeChurch015(p);continue}`), przed kodem generycznym:

```js
if(p.length===4&&Math.hypot(e+461.75,s-336.65)<.1){fishing394(p);continue}
```

(centrum B394 = `(-461.75,336.65)`, §3; `fishing394` definiowane w
fishing.js — global, dostępne przy wykonaniu makeDistrict(), bo
scene.js:264 woła je na koniec i fishing.js jest wczytane wcześniej).

### 5.3 `renderer.js` — trzy edycje

1. **linia 67** (lista samplerów w `fs`) — dopnij `fishingSheet`:
   `uniform highp sampler2D streets,lettering,graffiti,rescueSheet,policeSheet,civicSheet,nemoSheet,orlikAtlas,entranceAtlas,marketAtlas,chapelSheet,fishingSheet;`
2. **linia 406** (pętla wiązań w `init()`) — dopnij do tablicy:
   `[15,'fishingSheet',fishingMural()]` (slot 15 wolny; 4–14 zajęte).
3. **tuż po linii 191** (linia `T==77`/chapelSheet) — dwie linie
   samplingu atlasu 2-regionowego (region A = górna połowa = mural;
   region B = dolna połowa = szyld; uv: `v=.25-.5*local.y` dla A,
   `v=.75-.5*local.y` dla B; `u=.5+local.x*.5` w obu):
   ```glsl
   if(T==78.&&abs(local.z)>.499)col=texture(fishingSheet,vec2(.5+local.x*.5,.25-.5*local.y)).rgb;
   if(T==79.&&abs(local.z)>.499)col=texture(fishingSheet,vec2(.5+local.x*.5,.75-.5*local.y)).rgb;
   ```
   (Alternatywa, jeśli atlas ma być 1-regionowy o proporcjach dekalu:
   wzór kaplicy 1:1 `vec2(.5+local.x,.5-local.y)`.)
   **Nie** ruszaj bloku „shop light” (T==10/11, ~linia 252) — jest
   hard-codowany do Żabki i nie dotyczy Rybaka (dopuszczalne: wnętrze
   Rybaka ma własne świetlówki T==11).

### 5.4 `index.html` — trzy edycje

1. **Tag skryptu**: `<script src="store.js"></script><script src="fishing.js"></script><script src="mushrooms.js"></script>`
   (fishing.js po store.js, przed scene.js — §4.12).
2. **Teleport do Rybaka** w `onkeydown`, obok bloku KeyJ/KeyZ:
   ```js
   if(e.code=='KeyY'){
    const [fe,fs2]=fishingWorld(-4.3,-2.2) // 2.2 m przed drzwiami (na chodniku, zachód)
    reset()
    const yaw=Math.atan2(0.980,-0.198) // patrzymy w drzwi (w głąb sklepu)
    x=440+fe/scale;z=222+fs2/scale;pitch=.04;hero.heading=yaw
   }
   ```
   (Klawisz **KeyY — propozycja**; zwolnione są też U, K, P; J/Z/H/M/R/B
   zajęte. Zmień na inny i zaktualizuj stopkę.)
3. **Stopka**: `…F lot · J Jubilatka · Z Żabka · Y Rybak · B blok 49 · M mapa…`
   (dopisz do istniejącej linii `#help`).
   **`#shopHud` zostaje `hidden`** — Rybak nie ma HUD.

### 5.5 Czego NIE ruszać

- `drone.js`, `hero.js` — **WIP użytkownika** (zmienione w git); untracked
  `zdjęcia do przygotowania mapy/dron.png`, `pilot_drona.png` — zostaw.
- `store.js`, `shops.js`, `scene.js` — tylko **odczyt** (wzorce);
  Żabka musi dalej działać identycznie (scalenie `shopFloor` jest
  jedyną ingerencją i jest addytywne: `Math.max(stare, nowe)`).
- `signs`/`sign()` — pełny (rzędy 0–15 zajęte) — **nie** używać dla „Rybak”.
- Brak kasjerki/NPC/zakupów/HUD dla Rybaka (w przeciwieństwie do Żabki:
  **nie** kopiować `checkout/atTill/purchase/updateStore/shopPerson`).

### 5.6 Sprzątanie (po wdrożeniu)

Usunąć tempowe skrypty z wcześniejszej sesji (jeśli istnieją):
`/tmp/fishcheck.cjs`, `.qwen/tmp/fish-survey.cjs`, ewentualne
`b394-lines.cjs` / `b394-survey.cjs`.

---

## 6. Weryfikacja

1. **Składnia:** `node --check *.js` (korzeń repo).
2. **Headless** — skill **`pustkowos-testing`** (`.qwen/skills/`), dwa tryby:
   - **logika** (stub GL przez `getContext`, oś czasu **absolutna** —
     `tick(now)` z rAF; nigdy nie napędzaj czasem względnym, nigdy nie
     patchuj `WebGL2RenderingContext.prototype`): teleport KeyY stawia
     gracza przed drzwiami; wejście do środka działa (luka w
     `fishingBlocked`); `shopFloor` > 0 w środku (podłoga 0.76,
     `y=1.72+…`); regały blokują; Żabka bez zmian;
   - **zrzuty** (realny GL `--use-angle=swiftshader-webgl` — gra
     zwalnia 3–33×, daj czas): (a) front zachodni: drzwi + okno z kratą
     + szyld „Rybak”, (b) południe: mural — **herb czytelny** (tarcza,
     pasy, 1908/WISŁOKA/DĘBICA) na ciemnozielonym tle z rośliną przed
     ścianą, (c) widok z wnętrza od wejścia: regały/środek/pegboard/Kamatsu/
     czerwony tył z klimatyzatorem.
3. Pułapki headless ze skilla: martwy serwer, ready-check na `last`/TDZ,
   utrata kontekstu GL.

---

## 7. Decyzje do potwierdzenia przy implementacji (małe, nie blokujące)

- Klawisz teleportu (propozycja **KeyY**).
- Dokładna pozycja/ szerokość luki drzwi (u≈-4.3, ~1.0 m) i rampy wejściowej.
- Kafelkowanie podłogi jako tekstura (atlas) vs płaski kolor (prostsze).
- Wykorzystanie regionu atlasu na perforację pegboarda (opcjonalne).
