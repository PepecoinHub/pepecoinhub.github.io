# Pond Wars beta field test

The beta entry is in PondOS Start > Games only. It is not placed on the desktop, Finder or the Games folder. The original game files remain available independently.

## Changes

- Fixed-step simulation with interpolation for rendered frogs and projectiles, without changing simulation coordinates.
- Keyboard aiming updates every physics step instead of depending on operating-system key repeat. Enter charges/releases a shot; Space still jumps and a quick second Space backflips.
- Fused grenades sweep their path in one-pixel increments, reflect off the last clear surface, and cannot skip thin walls.
- Visual effects advance with actual elapsed time and freeze while paused.
- Compact 4-column arsenal with accessible weapon names; desktop controls are small overlays. Touch controls retain 44px targets.
- Warm layered cartoon terrain, with distinct violet rock on Croak Canyon.

## Touch controls (2026-11-05, player feedback from iPhone)

- Tapping or dragging on the battlefield only aims. It never fires. The FIRE button charges while held and fires on release, and the button fills up with the charge. One thumb can hold FIRE while another finger keeps aiming.
- Teleport and candles: tap the spot, then press TELEPORT HERE / DROP CANDLES.
- A held finger no longer selects text or opens the iOS copy/paste bubble (`user-select`/`-webkit-touch-callout` off outside the name fields, `touchstart` cancelled on the battlefield and the hold buttons). A long press no longer opens the arsenal or the Android context menu.
- ↑ reacts on touch-down, so the double tap for a backflip is reliable. Bigger touch targets, safe-area padding for the iPhone notch, a short "TAP TO AIM · HOLD FIRE TO SHOOT" hint at the start of each turn. The arsenal button shows the weapon in hand.
- The power meter is larger: 14 beads (was 10 small dots) with empty outlines showing the full length, a percentage above the frog, and a pulse at full power. On small screens the crosshair and meter scale up to 2× so they stay readable.

## Title screen, frog pop, knockback

- Title screen before the menu: picture `img/pondwars/title.jpg` with a slow zoom, white flash, logo slam with screen shake, shine sweep, typed subtitle, embers, scanlines, blinking PRESS ANY KEY / TAP TO CONTINUE. Click (not pointerdown) dismisses it, so the tap cannot land on the menu below. Reduced motion shows it still. Without the picture a painted fireball stays behind the logo.
- A frog at 0 HP pops when it lands: weapon `frog` (crater radius 20, reach 75, max 15 HP). A neighbour 58 px away takes about 7 HP and a shove. Chain reactions are possible. The gravestone sits at the bottom of the crater.
- Hit frogs move: the blast always has at least a 25% sideways part (a hit from straight above still moves the frog), and shells hand over part of their speed (14%, capped at 80 px/s). Arrows and revolver bullets now shove too. Measured on flat ground: a direct bazooka hit moves the frog about 88 px, a grenade from above about 62 px, an arrow about 51 px.

## Clearer on-field team distinction (2026-11-06, player feedback)

Players said they could not tell which frog belonged to which team: both teams share the blue-shirt Pepe sprites and the only on-field cue was a thin colour ellipse "shadow" plus a black name box. Team membership is now obvious at a glance and robust for colour-blind players, since every cue combines colour with shape/position (no reliance on hue alone):

- **Team platform disc** under each frog replaces the thin ellipse: a bold, more opaque team-colour disc with a white + dark outline ring so it reads against both green terrain and violet rock.
- **Per-team shape cue, constant regardless of chosen colour:** PEP (team 0) gets a solid filled disc, FUD (team 1) gets an open double ring, and each marker bakes in the team initial (P / F). Two teams stay distinct even if a player picks two similar custom colours (e.g. Blue vs Purple).
- **Sprite glow + pennant flag:** a team-colour glow hugs the drawn Pepe and a small team-colour pennant flies above the frog near the name label, so the team still reads when the under-foot disc is occluded by terrain.
- **Team-tinted name/HP label box** instead of solid black `#000c`: a dark, team-tinted fill with a team-colour outline, keeping the light label text high-contrast and readable.
- **Scales on small screens:** markers, pennant and label grow with the existing `ui` scale factor, the same way the crosshair and power meter do.
- **Reduced-motion fallback:** the glow pulse and pennant wave only animate when `prefers-reduced-motion` is off; otherwise they render static.
- No gameplay/physics change and no change to team numbering (team stays 0=PEP, 1=FUD). Cache-bust tag bumped to `v=20261106a` across `pondwars-beta.mjs`, `pondwars-beta-net.mjs` and `pondwars-beta.html`.

## Hand-height weapons + aim preview (2026-11-11)

Weapons used to be `drawImage`’d at `(10, -6)` inside the character transform, so the art hung near the frog’s feet while shots still left from `projectileOrigin` (`f.y - 32`). Held weapons now draw in world space at hand height and rotate with `aim` (placeables/utilities stay as a hand-side icon). Ballistic aiming also gets a dotted trajectory preview that mirrors gravity/wind, plus a soft guide line to the crosshair. Desktop HUD shows the power/angle strip again. Cache-bust: `v=20261111hand`.

## Online groundwork

`js/pondwars-beta-net.mjs` (no DOM, runs in Node):

- Every player action goes through `applyInput(g, {m, a})`: held keys as bits plus discrete actions (jump, face, weapon, fire, skip). Local play, the two-tab test and a future online mode use the same path.
- `NetMatch`: the team whose turn it is drives the clock and streams its inputs in batches of 6 steps (10 messages/s). The other client replays them. At each turn change the client that just played sends a full snapshot (terrain as run lengths, a few KB). The other client adopts it on a mismatch before taking control, so floating-point differences between browsers cannot pile up.
- Inputs and snapshots from the peer are validated before they touch the game.
- Two-tab test, nothing leaves the device: open `pondwars-beta.html?net=host` and `pondwars-beta.html?net=join` in two tabs of the same browser (optional `&room=name`).

### Online over the PondOS server (2026-12-11)

- Menu: Match tab, Play against **Online**. Needs the PondOS log-on (Discord or guest). Create a room (public or private, invite link `/meme/#frog=CODE`), join by code or from the open rooms list.
- Rooms: `games/supabase/update_frogageddon_online.sql` (table `games.fg_matches`, RPCs `gry_fg_create/join/state/open/finish/beat`). The match goes over the private Realtime channel `fg:CODE`, readable and writable only by the two players (`gry_can_access`).
- 5 messages a second per match (`flushEvery: 12`, actions wait for the next batch) plus a ping every 3 s. At most 10 matches at once (about 100 Realtime messages/s in total): the Pro plan (500 messages/s) is shared with LAN Party and PEPaint.
- Coming back: a reload or a lost connection sends `join` again; the side that still has the match answers with `hello` (setup, snapshot, step). A gap in the steps or a stuck handover asks for the same copy with `sync`. A healed match may jump back a moment.
- Gone fren: a strip on the battlefield after 12 s without a sign; after 60 s (or 90 s with their tab hidden on their turn) **Claim the win**. **Leave** gives the win to the other player.
- The peer is trusted for its own turns: no prizes, stamps or ranks from online matches.
- Tests: `tests/pondwars-online.test.mjs` (reloads, lost messages, a lossy link).

## Expansion arsenal (playtest, off by default)

Eight new weapons are registered in `js/pondwars-arsenal.mjs` with their damage, ammo, crater and knockback. A normal match does not grant them and the CPU still chooses from the classic shortlist. The menu fieldset "PLAYTEST ARSENAL" (or `?packs=simple`, `pepecoin`, `advanced`, or `all`) shows that pack in the arsenal. The simple, Pepecoin, and advanced packs are playable when their checkboxes are on. Pepecoin adds Moon Rocket (wind, two shots), Ban Hammer (short yeet, no crater) and Pep Rain (six drops of about 8). Advanced adds Doge Flyer (steer for 4.5 seconds, then Enter, Space, or FIRE detonates) and Silver Donkey (a warned heavy strike from above). Classic weapon stats are untouched. Map pack 1 (menu checkbox, or `?maps=1`) adds Moon Base, Pond of Doom and Doge Farm. Map pack 2 (`?maps=2`) adds Lite Quarry and Bell Tower. Random map only rolls battlefields that are currently visible. The classic four maps keep their old terrain and spawn spots.

## Reference review

[Squeak & Destroy](https://github.com/lospolosadwords-dev/squeak-and-destroy) is a complete Canvas/JavaScript game, MIT licensed. Its surface collisions, movement feedback and compact artillery interaction are relevant. Existing Pond Wars movement already drew inspiration from it.

[Worms HTML5 Clone](https://github.com/CiaranMcCann/Worms-Armageddon-HTML5-Clone) uses TypeScript/Box2D and Apache 2.0. Its projectile impulse setup and distinct forward/backward jumps were reviewed. We retain our lightweight engine; no source, sprites or sounds were copied from either repository for this beta.

## Verification and limits

34 engine tests passed, including the existing Pond Wars suite against the beta engine, thin-wall grenade collision and matching free-flight gravity. Browser checks covered starting a match, movement, jump, Enter firing, retreat and arsenal selection. Physical Android/iOS devices and high-refresh monitors were not tested. Smooth interpolation is implemented but no device-wide FPS guarantee is made.

YEET verification on 2026-11-05: PR 177 is merged and the public engine contains the airborne finish fix. Live Supabase functions still contain the old 90500ms duration bound; the SQL part has not been deployed. Apply the duration change from PR 177 to both guest and Discord submit functions to complete that release.

## Main menu, records and match stats (2026-12-13, owner)

- **Main menu** after the title screen: SINGLE PLAYER, MULTIPLAYER (→ ONLINE or ONE DEVICE), EXIT. Each mode opens its own setup screen
  with ← Back (Esc). The Match tab has only dropdowns (CPU level, frogs per team, battlefield); names, colours, map preview and
  weapon packs stay in the other tabs. EXIT closes the PondOS window (`pondwars-close` message) or goes back to `/meme/`.
  An invite link (`#frog=CODE` / `?online=CODE`) skips the menu and goes straight to the room.
- **Records**: `games/supabase/update_frogageddon_stats.sql` (run after `update_frogageddon_online.sql`). Every online game gets a
  match id (`setup.mid`, picked by the host at START). Both devices report the end with `gry_fg_result`; the first report counts.
  Leaving mid-game is a loss (`left`), a claimed win after the fren vanished is `forfeit`. Records live in `games.fg_players`
  (wins, losses, draws, damage, KOs, best hit, streaks), games in `games.fg_results` (90 days). `gry_fg_me` gives the menu line
  "ONLINE RECORD · 5 W · 2 L", `gry_fg_top` the best frogs (not shown in the game yet). Bragging only: no PEP, stamps or ranks.
- **End screen**: an ONLINE RECORD strip (both players, the score in the room) and a MATCH STATS page (every frog: damage,
  KOs, own goals, standing or knocked out; map, turns, time, best shot). The page works for CPU and one-device games too.
- **PondOS**: FROGAGEDDON is on the desktop where PEPaint was (PEPaint stays in Start and Find), and in Start → Play with frens.
- Tests: `tests/frogageddon-stats-sql.test.mjs` (local PostgreSQL, like the other SQL tests).
