# SHOPLY

Minimalistyczna aplikacja webowa do odkrywania sklepów w wybranym mieście. Miasto startowe: Szczecin.

## Funkcje MVP
- mapa interaktywna (Leaflet + OpenStreetMap),
- wyszukiwanie po nazwie i adresie,
- filtrowanie kategorii,
- lista sklepów i znaczniki na mapie,
- ulubione zapisane w przeglądarce (`localStorage`),
- podstawowe statystyki wyników.

## Uruchomienie lokalne
Otwórz folder w edytorze i uruchom lokalny serwer, np. rozszerzeniem Live Server w VS Code. Nie zaleca się uruchamiania przez `file://`, ponieważ przeglądarki ograniczają wtedy część zapytań sieciowych.

## Publikacja na GitHub Pages
1. Utwórz publiczne repozytorium `SHOPLY`.
2. Wgraj zawartość tego folderu do głównego katalogu repozytorium.
3. Wejdź w **Settings → Pages**.
4. W sekcji Build and deployment wybierz **Deploy from a branch**.
5. Wybierz gałąź `main` oraz folder `/ (root)`, następnie Save.
6. Po chwili aplikacja będzie dostępna pod adresem GitHub Pages.

## Źródła danych i ważne uwagi
- Geokodowanie miasta: Nominatim (OpenStreetMap).
- Obiekty sklepów: publiczne instancje Overpass API.
- Mapa: kafelki OpenStreetMap.
- Dane OSM są tworzone społecznościowo, więc nie każdy sklep musi być oznaczony lub mieć nazwę.
- Publiczne serwisy mają limity i zasady fair-use. Nie wysyłaj wielu równoległych zapytań; w większej wersji warto dodać cache/backend i własny proces importu danych.
- Przy korzystaniu z danych i kafelków OpenStreetMap zachowaj widoczną atrybucję oraz zapoznaj się z polityką Nominatim i Overpass API.
- Ulubione są przechowywane wyłącznie w przeglądarce użytkownika. Nie synchronizują się pomiędzy urządzeniami.

## Dalszy rozwój
1. Szczegóły sklepu i dokładniejsze adresy.
2. Grupowanie markerów przy dużej liczbie punktów.
3. Panel administracyjny i zgłaszanie błędnych danych.
4. Backend/cache dla stabilniejszego pobierania danych.
5. Testy i dostępność (WCAG).
