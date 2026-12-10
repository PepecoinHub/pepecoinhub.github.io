# Bezpieczeństwo: lista kroków dla właściciela (grudzień 2026)

Uzupełnienie `AUDIT_2026-11.md`. Kod tego nie zrobi: każdy punkt to ustawienie w panelu GitHuba, Supabase, Discorda albo rejestratora domeny. Odhaczaj po kolei; pierwsze cztery zajmują razem około godziny.

## Zrobione w repo (PR z 10.12.2026)

- **Ochrona przed osadzeniem w cudzej ramce (clickjacking).** `docs/games/js/frame-guard.js` ładuje się jako pierwszy skrypt w lobby PEP Games (`docs/games/index.html`) i na pulpicie PondOS (`docs/meme/index.html`), czyli tam, gdzie jest logowanie, czat i napiwki Haze. Okna PondOS (ta sama domena) działają jak dotąd. Gdy stronę osadzi inna witryna, strona zostaje ukryta i pokazuje tylko link „otwórz w osobnej karcie”. GitHub Pages nie umie wysłać nagłówka `frame-ancestors`, a w `<meta>` przeglądarki go ignorują, stąd skrypt. Test: `node --test tests/frame-guard.test.mjs`.
- **Dependabot dla GitHub Actions** (`.github/dependabot.yml`): raz w miesiącu PR z aktualizacją akcji, scalany ręcznie po zielonych testach.

## Do zrobienia w panelach

### 1. Konta administratorów (najważniejsze)
- [ ] GitHub, Supabase, Discord (konto właściciela serwera i aplikacji OAuth), rejestrator domeny, Cloudflare (jeśli jest): **2FA aplikacją albo kluczem sprzętowym, nie SMS**. Zapisz kody zapasowe offline.
- [ ] GitHub → Settings → Collaborators: tylko osoby, które naprawdę muszą pisać do repo.

### 2. Repozytorium GitHub
- [ ] Settings → Branches → reguła dla `main`: wymagany PR, wymagany status „Site checks”, bez force-push i bez usuwania gałęzi. Bot z cenami (`snapshot.yml`) potrzebuje wyjątku (bypass dla GitHub Actions) albo osobnej gałęzi danych.
- [ ] Settings → Code security: **Secret scanning** i **Push protection** włączone, **Private vulnerability reporting** włączone (przycisk „Report a vulnerability”, patrz `SECURITY.md`), **Dependabot alerts** włączone.
- [ ] Settings → Actions → General: „Workflow permissions” = Read; akcje tylko z GitHuba i zweryfikowanych twórców.
- [ ] Sekret `WP_ROBOT_TOKEN`: fine-grained token tylko do tego repo, z najmniejszymi uprawnieniami i datą wygaśnięcia.
- [ ] (Opcjonalnie) przypiąć akcje w `.github/workflows/*.yml` do pełnego SHA commita zamiast `@v4`. Ta sesja nie miała dostępu do repozytoriów `actions/*`, żeby odczytać SHA; Dependabot potrafi potem aktualizować przypięte SHA.

### 3. Supabase
- [ ] Settings → Billing/Usage: **alerty zużycia** (mail przy ~70% transferu, wiadomości Realtime i połączeń).
- [ ] Authentication → Rate Limits: obniżyć limit logowań anonimowych na godzinę z jednego IP; Attack Protection → Turnstile włączony (już używany przy logowaniu gościa).
- [ ] Authentication → URL Configuration: Redirect URLs tylko `https://pepecoinhub.com/...`. Usunąć stare adresy testowe (localhost, podglądy).
- [ ] Realtime → Settings: „Allow public access” **wyłączone**; jedyne polityki na `realtime.messages` to te z `games/supabase/realtime_policies.sql`.
- [ ] Limity czasu zapytań. Supabase domyślnie ustawia `anon` 3 s i `authenticated` 8 s; sprawdź, że nikt tego nie zmienił:
  `select rolname, rolconfig from pg_roles where rolname in ('anon','authenticated');`
- [ ] Kopia zapasowa: raz w tygodniu `pg_dump` schematu `games` (ranking, profile, paszporty) poza Supabase. Na darmowym planie nie ma PITR.

### 4. Domena i widoczność w Google
- [ ] U rejestratora: **blokada transferu** (transfer lock), 2FA, auto-odnawianie, aktualny e-mail kontaktowy.
- [ ] **Google Search Console** dla pepecoinhub.com: zakładka „Security issues” pokaże fałszywą flagę „strona podejrzana”, tam też składa się prośbę o ponowne sprawdzenie.
- [ ] Mieć lokalny klon repo i wiedzieć, jak postawić `docs/` na innym hostingu (Cloudflare Pages, Netlify), gdyby konto GitHub zostało zablokowane po fałszywym zgłoszeniu.

### 5. Discord i komunikacja
- [ ] Na serwerze: AutoMod blokujący linki od kont młodszych niż kilka dni; weryfikacja przed pisaniem; ostrzeżenie o fałszywych DM od „supportu”.
- [ ] Discord Developer Portal → aplikacja OAuth: sekret tylko w Supabase; po każdej zmianie admina zmień sekret (Reset Secret → wklej w Supabase).
- [ ] Jedno stałe zdanie na stronie i na Discordzie: *„PepecoinHub nigdy nie prosi o seed, hasło do portfela ani o przelew. Jedyny adres to pepecoinhub.com.”*

## Otwarte (wymaga decyzji)

- **SRI dla GoatCounter.** `https://gc.zgo.at/count.js` ładuje się na ~180 stronach, także w PondOS z napiwkami Haze. Ten plik może się zmienić bez wersji, więc samego `integrity=` dodać się nie da. Są dwie drogi. Pierwsza: wersjonowany `count.v4.js` z hashem `sha384` z dokumentacji GoatCountera. Druga: kopia `count.js` w repo i `script-src` bez `gc.zgo.at`. Obie zmieniają CSP na wszystkich stronach, więc zgodnie z zasadami strony trzeba je potem sprawdzić w przeglądarce w każdym oknie PondOS.
- **Google Fonts** nie mają stałego pliku (CSS zależy od przeglądarki), więc SRI tu nie działa. Rozwiązanie to własne fonty w repo, jak już robi PondOS (`docs/meme/fonts/`).
