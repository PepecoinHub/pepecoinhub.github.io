# Pepe Bros 4.0 • PondOS test branch

The game is already integrated in this branch. No ZIP or extra build step is needed. The TOP 10 needs games/supabase/update_pepbros_scores.sql in Supabase before release (it only adds a table and two functions).

## Review and testing

From the repository root, use Node 22+ and the Playwright setup in .github/workflows/checks.yml.

```sh
node tests/pepebros-4/game.cjs
node tests/pepebros-4/check.cjs
node --test tests/pepboy-newyear.test.mjs
node tests/pepebros-4/browser.cjs
node tests/pepebros-4/pondos.cjs
node tests/pepebros-4/top10.cjs
node tests/pepebros-4/floor.cjs
node tests/pepebros-4/shadow.cjs
node tests/pepboy-alltime-browser.cjs
```

The first command exercises 15 stages and 5 boss fights. The second runs the embedded console script with a simulated DOM, checking the CSP hash, pack switching, all 45 stars, persistence, the ghost, input and score isolation. The browser test uses Playwright with the local console HTML intercepted in memory. PLAYWRIGHT_MODULE and HAZE_CHROMIUM can override the module and browser paths. The final browser test exercises PondOS with a mock scoreboard. Run the full repository checks before release.

## Manual checks in a local preview

* Open /pepboy/?season=nye and /pepboy/?season=none. Switch between Classic, New Year and Pepe Bros. The existing nyOpen gate exposes the tabs from 27 December 2026 on the visitor's calendar. Forcing season=pepmas hides the tabs. Verify the default pack still follows the season.
* Open PEP Boy inside PondOS, including the PepeGochi room. Check the iframe, bright and dark themes, portrait and landscape, physical touch controls and pause after switching apps. Check simultaneous movement and jump, sliding from A to B, quick taps, the keyboard and menu exit.
* On MAP, try 1, 7 and 15. Check 3 rescues, no retries and the time target across separate attempts. Compare the fastest run against the ghost after reloading. The ghost hides during boss fights. Verify the gold trail at 9 stars and ice trail at 30.
* Complete a stage. Both shelves should gain a single cartridge keyed by pond98.collection.v1.10003. Previous items stay intact. Boss Training should earn nothing. Test The Whale's double shots and shield.
* TOP 10: points with a time bonus, the faster run first when points are equal, one table per stage and one for the whole adventure. Boss Training has none.
* Shadow race: after a stage CHALLENGE A FREN keeps the run (games/supabase/update_pepbros_shadows.sql) and gives a link, meme/#bros=<id>.
* Verify that IDs 10003–10022 are local to the adventure and training. They should never appear in the New Year carousel, All Time, Daily or LAN challenges. Check Lily Leap, all three New Year games and the original sharing flow with test data.

Report any issues, untested devices and CI results before release. Keep testing on the branch until the owner approves publication. If the integration needs to be rolled back after release, revert the game change through the usual review process. Keep players' local saves.
