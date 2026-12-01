# POND CURLING: curling na stawie dla dwóch, bez bycia online razem

Status: **gotowe do wdrożenia, niewdrożone**. Nic nie zostało uruchomione na produkcyjnej bazie Supabase.

## Zasady

- Mecz ma 3 rundy. W każdej rundzie obaj gracze puszczają po jednej żabie na liść (kierunek, siła, podkręcenie od -2 do 2). Rzut jest tajny, dopóki nie rzucą obaj.
- Gdy wpadnie drugi rzut rundy, serwer puszcza obie żaby jednocześnie (`games.curl_sim`). Żaby z poprzednich rund zostają na wodzie, więc można je wybijać, zasłaniać albo dopychać.
- Punkty po 3. rundzie: różowy środek 5, wewnętrzny pierścień 3, reszta liścia 1, żaba najbliżej środka +2. Żaba na pomoście albo poza stawem odpada.
- Gracz A wystawia wyzwanie razem z rzutem na rundę 1 (czeka 48 h). Gracz B przyjmuje je swoim rzutem i runda 1 rozgrywa się od razu.
- Każda następna runda ma 48 h. Kto nie rzuci na czas, przegrywa walkowerem; jeśli nie rzuci nikt, mecz jest odwołany (bez wygranej i przegranej).
- Po powrocie do gry najpierw widać powtórkę rund, których się jeszcze nie oglądało (oba rzuty), a dopiero potem celuje się w następną.
- Limity jak w Liliach: 3 otwarte wyzwania na gracza, 10 nowych na dobę, 30 na sieć, 300 na godzinę w całym stawie. Bez stawek i bez PEP.

## Architektura

- **Tożsamość**: ta sama sesja co w Liliach i PEP Games (Discord albo gość). Gracz to zawsze `auth.uid()`.
- **Tajne rzuty** w `games.curl_shots` (RLS, zero uprawnień dla przeglądarki, trigger blokuje zmianę). Rzut rundy wychodzi z serwera dopiero po jej rozegraniu i tylko do dwóch graczy meczu. Przeciwnik widzi tylko, *że* rzuciłeś.
- **Fizyka liczona na serwerze** w PL/pgSQL. Strona ma identyczną kopię (`docs/games/js/curling-sim.js`), żeby odtworzyć powtórkę. Obie liczą tylko na `+ - * /` i `sqrt` w tej samej kolejności, więc wynik jest identyczny co do bitu (sprawdza to test na 60 losowych rundach, w tym ze zderzeniami). Zmiana fizyki = zmiana w obu plikach.
- **Powiadomienia**: jeśli jest `update_push.sql`, gracz dostaje push „your turn” / „round played” / „match over” (rodzaj `challenge_mine`, link `/meme/#curling=<id>`). Bez niego gra działa normalnie.
- **PondOS**: ikona „Pond Curling” na pulpicie (obok Three Lilies), w menu Start, w folderze Games i w Find. Czerwona kropka na ikonie liczy mecze, w których czekasz na ruch albo na powtórkę; dymek pojawia się, gdy coś się zmieniło od ostatniej wizyty.
- **Pod turnieje**: kolumna `games.curl_matches.cup_id` (dziś nieużywana).

## Pliki

- SQL: `games/supabase/update_curling.sql`
- Strona: `docs/games/curling.html`, `docs/games/curling.css`, `docs/games/js/curling.js`, `docs/games/js/curling-sim.js`, ikona `docs/games/img/curling.svg`
- PondOS: `docs/meme/meme.js` (`curlingApp`, ikona, menu, Find, `#curling=<id>`, powiadomienia), `docs/games/js/pond-net.js` (link `curling` poza PondOS)
- Testy: `tests/curling-sim.test.mjs` (zawsze), `tests/curling-sql.test.mjs` (lokalny PostgreSQL, jak testy Lilii)

## Jak uruchomić

1. Scal PR do `main`.
2. Supabase → SQL Editor: wklej i uruchom cały plik `games/supabase/update_curling.sql`. Można go uruchomić ponownie. Wymaga wcześniej `update_pond_bulletin.sql` (jest już na produkcji).
3. Sprawdź na `/meme/`: ikona „Pond Curling” otwiera okno, zakładka Open Challenges nie mówi „opens soon”.
4. Wyłączenie bez kasowania danych: `revoke execute on function public.gry_curl_create(double precision, double precision, int, text, uuid) from authenticated;` blokuje nowe wyzwania, trwające mecze można dokończyć.

## Porządki w PondOS przy okazji Curlingu (1.12.2026)

- **Strona główna**, kafelki pod Pepe Guesserem (na telefonie po dwa w rzędzie): Pond King | Pond Curling, Gazeta | Pond Bulletin, LAN Party | PEP Spotted, LEADERS | Find. Zniknęły „Play something” i „Check an address” (gry są na pulpicie i w Arcade, AddressCheck w menu Start i NERDS ONLY).
- **POND DUELS** (okienko na pulpicie / karta na telefonie): zakładki Pond King, **Curling**, Lilies. Gracz po przegranej z Królem trafia na Curling, nie na Lilie.
- **Pulpit**: gry z innymi graczami leżą na wierzchu (folder Pepe Guesser, Pond Curling, Pond King, PEPaint, folder Board Games, Pond Bulletin). Gry solo są w folderze **Arcade** (FROGAGEDDON, YEET, Sweeper, FUD Invaders, Snake, Miner, Gold Hook, Pepe Pictures). Three Lilies zeszło z pulpitu do Board Games.
- **Pond Bulletin** pokazuje otwarte wyzwania Curlingu (na górze, przed Liliami), wyniki meczów (`curl_win`, `curl_draw`, także walkowery), a przycisk „Post a challenge” i lista zaproszeń prowadzą do Curlingu. `update_curling.sql` sam rozszerza listę dozwolonych wpisów w `games.bulletin_events`.
- **notes.txt** w Koszu: zaktualizowana lista gier (z frenami / Arcade / Bulletin).
- **Menu Start**: Play with frens / Arcade (solo) / Pond life (LAN Party, Gazeta, Bulletin, PEP Spotted, LEADERS), potem strony o PEP. Grupa stron „Community” nazywa się teraz „Links & press”, żeby nie myliła się z „Pond life”.
- **Three Lilies** wygaszane stopniowo: dalej działa (Board Games, menu Start, Bulletin, zakładka w POND DUELS), ale nie ma go już na pulpicie ani na stronie głównej. Gdy ruch spadnie do zera, wystarczy zablokować nowe wyzwania: `revoke execute on function public.gry_lily_create(int, int, int, text, uuid) from authenticated;` (stare wyniki zostają).
