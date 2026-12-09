-- POND CURLING (two frogs, three rounds, nobody has to be online together) on PondOS 98.
-- Run once in the Supabase SQL editor after schema.sql and update_pond_bulletin.sql (it uses games.pond_name and
-- games.passport_id from there). Safe to run again: nothing is deleted. update_push.sql is optional: with it,
-- the other frog gets a notification when it is their turn.
--
-- Rules
--   * A match has 3 rounds. In every round each frog slides one frog at the lily pad: a direction and a speed
--     (vx, vy) plus a spin from -2 to 2. Nobody sees the other shot until both are in.
--   * When the second shot of a round arrives, the server slides both frogs at the same moment (games.curl_sim),
--     with every frog of the earlier rounds still on the water. Collisions, spins and frogs knocked off the pond
--     are all worked out here; the page only replays it.
--   * Points after the last round: the pink middle 5, the inner ring 3, the rest of the lily 1, the frog
--     closest to the middle +2. More points wins; equal points is a draw.
--   * Player A posts a challenge together with the shot for round 1. It waits 48 hours for a taker (expired:
--     no win, no loss). Player B accepts with their own round-1 shot, and round 1 is played at once.
--   * Each later round has 48 hours. A frog who does not shoot in time loses the match by walkover; when
--     neither shoots, the match is called off (no win, no loss).
--   * Limits: 3 open challenges per player, 10 new challenges per player per UTC day, 30 per network per UTC
--     day, 300 per hour in the whole pond. No stakes, no PEP.
--
-- Security: the player is always auth.uid() from the signed-in session (Discord or guest), never an argument.
-- Shots of a round that is still being played live in games.curl_shots, which no browser role can read; the
-- functions below are the only way in and they show a shot only after its round is played, and only to the two
-- frogs of the match. Nothing here goes over Realtime.
--
-- Ready for a later tournament mode: games.curl_matches.cup_id (unused today).

create table if not exists games.curl_matches (
  id              uuid primary key default gen_random_uuid(),
  creator         uuid not null,
  creator_nick    text not null,
  creator_ip      text,
  invitee         uuid,                 -- set for a rematch: only this fren may accept
  invitee_nick    text,
  opponent        uuid,
  opponent_nick   text,
  status          text not null default 'open' check (status in ('open', 'playing', 'completed', 'cancelled', 'expired')),
  round           int not null default 1 check (round between 1 and 3),
  board           jsonb not null default '[]'::jsonb,   -- frogs on the water after the last played round: [[side, x, y], ...]
  score           int[] not null default '{0,0}',       -- {creator, opponent} after the last played round
  result          text check (result in ('creator_win', 'opponent_win', 'draw')),
  winner          uuid,
  walkover        boolean not null default false,       -- the loser did not shoot in time
  rematch_of      uuid,
  cup_id          uuid,                                 -- a future tournament
  created_at      timestamptz not null default now(),
  expires_at      timestamptz not null default now() + interval '48 hours',   -- open: until somebody accepts
  turn_ends_at    timestamptz,                                               -- playing: the current round closes
  completed_at    timestamptz,
  check ((status = 'completed') = (result is not null))
);
create index if not exists curl_open on games.curl_matches (expires_at) where status = 'open';
create index if not exists curl_playing on games.curl_matches (turn_ends_at) where status = 'playing';
create index if not exists curl_creator on games.curl_matches (creator, created_at desc);
create index if not exists curl_opponent on games.curl_matches (opponent, created_at desc);
create index if not exists curl_ip on games.curl_matches (creator_ip, created_at);
alter table games.curl_matches enable row level security;
revoke all on games.curl_matches from public, anon, authenticated;

-- the secret shots (a round that is still open) and the shots of played rounds
create table if not exists games.curl_shots (
  match_id      uuid not null references games.curl_matches(id) on delete cascade,
  round         int not null check (round between 1 and 3),
  player        uuid not null,
  vx            double precision not null,
  vy            double precision not null,
  spin          int not null check (spin between -2 and 2),
  submitted_at  timestamptz not null default now(),
  primary key (match_id, round, player)
);
alter table games.curl_shots enable row level security;
revoke all on games.curl_shots from public, anon, authenticated;

-- every played round: where the frogs stood before, both shots, where they ended up, the score after it
create table if not exists games.curl_rounds (
  match_id     uuid not null references games.curl_matches(id) on delete cascade,
  round        int not null check (round between 1 and 3),
  start_board  jsonb not null,
  shots        jsonb not null,          -- [[vx, vy, spin] of the creator, [vx, vy, spin] of the opponent]
  end_board    jsonb not null,
  score        int[] not null,
  best         int,                     -- index in end_board of the frog closest to the middle (+2), or null
  played_at    timestamptz not null default now(),
  primary key (match_id, round)
);
alter table games.curl_rounds enable row level security;
revoke all on games.curl_rounds from public, anon, authenticated;

-- which played round each frog has already watched (the page replays the rest first)
create table if not exists games.curl_seen (
  match_id  uuid not null references games.curl_matches(id) on delete cascade,
  player    uuid not null,
  round     int not null default 0,
  primary key (match_id, player)
);
alter table games.curl_seen enable row level security;
revoke all on games.curl_seen from public, anon, authenticated;
-- when the frog last had this match open (the page checks in every few seconds while it is on screen)
alter table games.curl_seen add column if not exists active_at timestamptz;

-- a submitted shot can never change (on top of the missing grants)
create or replace function games.curl_shots_frozen() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'A submitted shot cannot be changed'; end $$;
drop trigger if exists curl_shots_frozen on games.curl_shots;
create trigger curl_shots_frozen before update on games.curl_shots for each row execute function games.curl_shots_frozen();

-- 'ok' or why a shot is not allowed (the same rule as CurlSim.shotOk in docs/games/js/curling-sim.js)
create or replace function games.curl_check(vx double precision, vy double precision, spin int) returns text
language sql immutable set search_path = '' as $$
  select case when vx is null or vy is null or spin is null then 'shot'
              when vx in ('NaN'::float8, 'Infinity'::float8, '-Infinity'::float8)
                or vy in ('NaN'::float8, 'Infinity'::float8, '-Infinity'::float8) then 'shot'
              when sqrt(vx * vx + vy * vy) < 0.3 or sqrt(vx * vx + vy * vy) > 9.5 + 1e-9 then 'shot'
              when spin < -2 or spin > 2 then 'shot' else 'ok' end
$$;

-- ---------------------------------------------------------------- the physics
-- One round: the frogs already on the water (p_board: [[side, x, y], ...]) and two shots
-- (p_shots: [[vx, vy, spin] of side 0, [vx, vy, spin] of side 1]). Frame by frame, three substeps per frame,
-- exactly like CurlSim.step in docs/games/js/curling-sim.js: move, bump, fall off; then spin and friction.
-- Returns { board, score, best, frames }. extra_float_digits = 3 keeps every double exact in the jsonb.
create or replace function games.curl_sim(p_board jsonb, p_shots jsonb) returns jsonb
language plpgsql immutable set search_path = '' set extra_float_digits = 3 as $$
declare
  side int[] := '{}'; x float8[] := '{}'; y float8[] := '{}'; vx float8[] := '{}'; vy float8[] := '{}';
  sp float8[] := '{}'; al boolean[] := '{}';
  spins float8[] := array[-1.6, -1, 0, 1, 1.6]::float8[];
  c_three float8 := 3; c_two float8 := 2; c_d float8 := 28; c_e float8 := 0.93; c_keep float8 := 0.3;
  c_stop float8 := 0.04; c_spin float8 := 0.003; c_one float8 := 1; c_fr float8 := 0.986; c_pad float8 := 0.997;
  px float8 := 260; py float8 := 215; pr float8 := 112;   -- 520 wide since 7 Dec 2026 (update_curling_wide.sql)
  e jsonb; n int; i int; j int; k int; frames int := 0; moving boolean;
  dx float8; dy float8; d float8; nx float8; ny float8; ov float8; rel float8; jj float8; v float8; acc float8; ox float8; oy float8;
  s int[] := array[0, 0]; best int := null; bd float8 := 1e9; pts int; outb jsonb := '[]'::jsonb; m int := 0;
begin
  for e in select value from jsonb_array_elements(coalesce(p_board, '[]'::jsonb)) loop
    side := side || (e ->> 0)::int; x := x || (e ->> 1)::float8; y := y || (e ->> 2)::float8;
    vx := vx || 0::float8; vy := vy || 0::float8; sp := sp || 0::float8; al := al || true;
  end loop;
  for i in 0..1 loop
    e := p_shots -> i;
    side := side || i; x := x || (case i when 0 then 190 else 330 end)::float8; y := y || 588::float8;
    vx := vx || (e ->> 0)::float8; vy := vy || (e ->> 1)::float8; sp := sp || spins[(e ->> 2)::int + 3]; al := al || true;
  end loop;
  n := array_length(side, 1);

  loop
    frames := frames + 1;
    exit when frames > 2400;
    for k in 1..3 loop
      for i in 1..n loop
        if al[i] then x[i] := x[i] + vx[i] / c_three; y[i] := y[i] + vy[i] / c_three; end if;
      end loop;
      for i in 1..n - 1 loop
        for j in i + 1..n loop
          if al[i] and al[j] then
            dx := x[j] - x[i]; dy := y[j] - y[i]; d := sqrt(dx * dx + dy * dy);
            if d < c_d and d <> 0 then
              nx := dx / d; ny := dy / d; ov := (c_d - d) / c_two;
              x[i] := x[i] - nx * ov; y[i] := y[i] - ny * ov; x[j] := x[j] + nx * ov; y[j] := y[j] + ny * ov;
              rel := (vx[i] - vx[j]) * nx + (vy[i] - vy[j]) * ny;
              if rel > 0 then
                jj := rel * c_e;
                vx[i] := vx[i] - jj * nx; vy[i] := vy[i] - jj * ny; vx[j] := vx[j] + jj * nx; vy[j] := vy[j] + jj * ny;
                sp[i] := sp[i] * c_keep; sp[j] := sp[j] * c_keep;
              end if;
            end if;
          end if;
        end loop;
      end loop;
      for i in 1..n loop
        if al[i] and (x[i] < 30 or x[i] > 490 or y[i] < -14 or y[i] > 654) then al[i] := false; end if;
      end loop;
    end loop;
    moving := false;
    for i in 1..n loop
      if al[i] then
        v := sqrt(vx[i] * vx[i] + vy[i] * vy[i]);
        if v < c_stop then
          vx[i] := 0; vy[i] := 0; sp[i] := 0;
        else
          if sp[i] <> 0 then
            acc := sp[i] * c_spin * least(c_one, v); ox := vx[i]; oy := vy[i];
            vx[i] := ox + (-oy) / v * acc; vy[i] := oy + ox / v * acc;
          end if;
          vx[i] := vx[i] * c_fr; vy[i] := vy[i] * c_fr; moving := true;
          if sqrt((x[i] - px) * (x[i] - px) + (y[i] - py) * (y[i] - py)) < pr then
            vx[i] := vx[i] * c_pad; vy[i] := vy[i] * c_pad;
          end if;
        end if;
      end if;
    end loop;
    exit when not moving;
  end loop;

  -- the frogs still on the water, the points and the frog closest to the middle
  for i in 1..n loop
    if al[i] then
      outb := outb || jsonb_build_array(jsonb_build_array(side[i], x[i], y[i]));
      d := sqrt((x[i] - px) * (x[i] - px) + (y[i] - py) * (y[i] - py));
      pts := case when d <= 30 then 5 when d <= 70 then 3 when d <= 112 then 1 else 0 end;
      s[side[i] + 1] := s[side[i] + 1] + pts;
      if d <= pr and d < bd then bd := d; best := m; end if;
      m := m + 1;
    end if;
  end loop;
  if best is not null then s[(outb -> best ->> 0)::int + 1] := s[(outb -> best ->> 0)::int + 1] + 2; end if;
  return jsonb_build_object('board', outb, 'score', to_jsonb(s), 'best', best, 'frames', least(frames, 2400));
end $$;

-- ---------------------------------------------------------------- views
-- what anybody may see of a match (no shots)
create or replace function games.curl_public(m games.curl_matches, u uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', m.id,
    'status', case when m.status = 'open' and m.expires_at <= now() then 'expired' else m.status end,
    'round', m.round, 'score', to_jsonb(m.score), 'result', m.result, 'walkover', m.walkover,
    'creator', m.creator_nick, 'creator_passport', games.passport_id(m.creator),
    'opponent', m.opponent_nick, 'opponent_passport', games.passport_id(m.opponent),
    'invitee', m.invitee_nick, 'rematch_of', m.rematch_of,
    'created_at', m.created_at, 'expires_at', m.expires_at, 'turn_ends_at', m.turn_ends_at, 'completed_at', m.completed_at,
    'mine', u is not null and m.creator = u, 'played', u is not null and m.opponent = u,
    'for_me', u is not null and m.invitee = u)
$$;

-- the whole match for one of its two frogs: every played round (both shots), the board now, whose turn it is
create or replace function games.curl_view(m games.curl_matches, u uuid) returns jsonb
language plpgsql stable security definer set search_path = '' set extra_float_digits = 3 as $$
declare
  me_side int := case when m.creator = u then 0 else 1 end;
  other uuid := case when m.creator = u then m.opponent else m.creator end;
  mine games.curl_shots; their_in boolean; seen int; outcome text;
begin
  select * into mine from games.curl_shots where match_id = m.id and round = m.round and player = u;
  select exists (select 1 from games.curl_shots where match_id = m.id and round = m.round and player = other) into their_in;
  select coalesce((select s.round from games.curl_seen s where s.match_id = m.id and s.player = u), 0) into seen;
  if m.status = 'completed' then
    outcome := case when m.result = 'draw' then 'draw' when m.winner = u then 'win' else 'lose' end;
  end if;
  return games.curl_public(m, u) || jsonb_build_object(
    'side', me_side, 'board', m.board, 'seen', seen, 'outcome', outcome,
    'rounds', coalesce((select jsonb_agg(jsonb_build_object('round', r.round, 'start', r.start_board, 'shots', r.shots,
                                                           'end', r.end_board, 'score', to_jsonb(r.score), 'best', r.best,
                                                           'played_at', r.played_at) order by r.round)
                          from games.curl_rounds r where r.match_id = m.id), '[]'::jsonb),
    -- the current round: your own shot (you may see it), and only WHETHER the other frog has shot
    'my_shot', case when mine.player is null or m.status not in ('open', 'playing') then null
                    else jsonb_build_array(mine.vx, mine.vy, mine.spin) end,
    'their_shot_in', m.status = 'playing' and their_in,
    'your_turn', m.status = 'playing' and mine.player is null);
end $$;

-- ---------------------------------------------------------------- clocks (no background job: closed on touch)
-- a stats line for one frog: wins, losses, draws, streaks (a draw ends a streak)
create table if not exists games.curl_stats (
  user_id      uuid primary key,
  nick         text not null,
  wins         int not null default 0,
  losses       int not null default 0,
  draws        int not null default 0,
  streak       int not null default 0,
  best_streak  int not null default 0,
  updated_at   timestamptz not null default now()
);
create index if not exists curl_stats_wins on games.curl_stats (wins desc, best_streak desc);
alter table games.curl_stats enable row level security;
revoke all on games.curl_stats from public, anon, authenticated;

create or replace function games.curl_stat_add(p_user uuid, p_nick text, p_outcome text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_user is null then return; end if;
  insert into games.curl_stats as s (user_id, nick, wins, losses, draws, streak, best_streak)
  values (p_user, p_nick, (p_outcome = 'win')::int, (p_outcome = 'lose')::int, (p_outcome = 'draw')::int,
          (p_outcome = 'win')::int, (p_outcome = 'win')::int)
  on conflict (user_id) do update set
    nick = excluded.nick,
    wins = s.wins + excluded.wins, losses = s.losses + excluded.losses, draws = s.draws + excluded.draws,
    streak = case when p_outcome = 'win' then s.streak + 1 else 0 end,
    best_streak = greatest(s.best_streak, case when p_outcome = 'win' then s.streak + 1 else 0 end),
    updated_at = now();
end $$;

create or replace function games.curl_stat(u uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('wins', coalesce(s.wins, 0), 'losses', coalesce(s.losses, 0), 'draws', coalesce(s.draws, 0),
                            'streak', coalesce(s.streak, 0), 'best_streak', coalesce(s.best_streak, 0))
    from (select 1) one left join games.curl_stats s on s.user_id = u
$$;

-- the frog has this match open right now (called by every request a player makes about the match)
create or replace function games.curl_here(p_id uuid, p_user uuid) returns void
language sql security definer set search_path = '' as $$
  insert into games.curl_seen as s (match_id, player, round, active_at) values (p_id, p_user, 0, now())
  on conflict (match_id, player) do update set active_at = now();
$$;

-- a notification, when update_push.sql is installed (otherwise nothing happens). A frog who has the match on
-- screen right now (checked in within 45 seconds) gets none: they see it happen, and a phone buzzing during
-- a live game is what makes Chrome call the site spam.
create or replace function games.curl_push(p_to uuid, p_title text, p_body text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_to is null or to_regprocedure('games.push_enqueue(text,uuid,uuid,text,text,text,text)') is null then return; end if;
  if exists (select 1 from games.curl_seen where match_id = p_id and player = p_to and active_at > now() - interval '45 seconds') then return; end if;
  perform games.push_enqueue('challenge_mine', p_to, null, p_title, p_body, '/meme/#curling=' || p_id, 'curl-' || p_id);
exception when others then null;   -- a notification must never break a match
end $$;

-- the Pond Bulletin learns two new kinds of news: a curling win and a curling draw
do $$ begin
  if to_regclass('games.bulletin_events') is not null then
    alter table games.bulletin_events drop constraint if exists bulletin_events_game_check;
    alter table games.bulletin_events add constraint bulletin_events_game_check check (game in ('lilies', 'pond_king', 'curling'));
    alter table games.bulletin_events drop constraint if exists bulletin_events_kind_check;
    alter table games.bulletin_events add constraint bulletin_events_kind_check
      check (kind in ('lily_win', 'lily_draw', 'king_crowned', 'king_defended', 'curl_win', 'curl_draw'));
  end if;
end $$;

-- end a match: result, stats of both frogs, a note for the frog who is not here, a line on the Pond Bulletin
create or replace function games.curl_finish(p_id uuid, p_result text, p_walkover boolean, p_tell uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m games.curl_matches;
begin
  update games.curl_matches set status = 'completed', result = p_result, walkover = p_walkover, turn_ends_at = null,
         winner = case p_result when 'creator_win' then creator when 'opponent_win' then opponent end, completed_at = now()
   where id = p_id returning * into m;
  perform games.curl_stat_add(m.creator, m.creator_nick, case p_result when 'creator_win' then 'win' when 'opponent_win' then 'lose' else 'draw' end);
  perform games.curl_stat_add(m.opponent, m.opponent_nick, case p_result when 'opponent_win' then 'win' when 'creator_win' then 'lose' else 'draw' end);
  if to_regprocedure('games.bulletin_post(text,text,text,text,uuid,text,uuid,text,jsonb)') is not null then
    if p_result = 'draw' then
      perform games.bulletin_post('curl:' || m.id, 'curling', 'curl_draw', m.creator_nick, m.creator, m.opponent_nick, m.opponent, m.id::text,
                                  jsonb_build_object('score', to_jsonb(m.score)));
    else
      perform games.bulletin_post('curl:' || m.id, 'curling', 'curl_win',
        case when p_result = 'creator_win' then m.creator_nick else m.opponent_nick end, m.winner,
        case when p_result = 'creator_win' then m.opponent_nick else m.creator_nick end,
        case when p_result = 'creator_win' then m.opponent else m.creator end, m.id::text,
        jsonb_build_object('score', to_jsonb(array[greatest(m.score[1], m.score[2]), least(m.score[1], m.score[2])]), 'walkover', p_walkover));
    end if;
  end if;
  if p_tell is not null then
    perform games.curl_push(p_tell,
      case when p_walkover then 'Pond Curling: match over' else 'Pond Curling: final round played' end,
      case when m.winner = p_tell then 'You won ' else case when m.winner is null then 'A draw, ' else 'You lost, ' end end
        || case when m.creator = p_tell then m.score[1] || ':' || m.score[2] else m.score[2] || ':' || m.score[1] end
        || case when p_walkover then ' (walkover).' else '. Watch the replay.' end,
      m.id);
  end if;
end $$;

-- open challenges nobody took close; a round whose clock ran out ends the match (walkover, or called off)
-- NOTE: games.curl_expire and public.gry_curl_my are replaced by update_curling_cleanup.sql (9 Dec 2026):
-- if you ever run this file again, run that one right after it.
create or replace function games.curl_expire() returns void language plpgsql security definer set search_path = '' as $$
declare m games.curl_matches; a boolean; b boolean;
begin
  update games.curl_matches set status = 'expired' where status = 'open' and expires_at <= now();
  for m in select * from games.curl_matches where status = 'playing' and turn_ends_at <= now() for update skip locked loop
    a := exists (select 1 from games.curl_shots where match_id = m.id and round = m.round and player = m.creator);
    b := exists (select 1 from games.curl_shots where match_id = m.id and round = m.round and player = m.opponent);
    if a and not b then perform games.curl_finish(m.id, 'creator_win', true, m.creator);
    elsif b and not a then perform games.curl_finish(m.id, 'opponent_win', true, m.opponent);
    else update games.curl_matches set status = 'expired', turn_ends_at = null where id = m.id;
    end if;
  end loop;
end $$;

-- both shots of the current round are in: play it, keep it, move on (or end the match).
-- p_last: the frog who shot second (they are here); the other one gets the news.
create or replace function games.curl_play(p_id uuid, p_last uuid) returns void
language plpgsql security definer set search_path = '' set extra_float_digits = 3 as $$
declare m games.curl_matches; s0 games.curl_shots; s1 games.curl_shots; shots jsonb; res jsonb; sc int[]; other uuid;
begin
  select * into m from games.curl_matches where id = p_id;
  select * into s0 from games.curl_shots where match_id = m.id and round = m.round and player = m.creator;
  select * into s1 from games.curl_shots where match_id = m.id and round = m.round and player = m.opponent;
  shots := jsonb_build_array(jsonb_build_array(s0.vx, s0.vy, s0.spin), jsonb_build_array(s1.vx, s1.vy, s1.spin));
  res := games.curl_sim(m.board, shots);
  sc := array[(res -> 'score' ->> 0)::int, (res -> 'score' ->> 1)::int];
  insert into games.curl_rounds (match_id, round, start_board, shots, end_board, score, best)
  values (m.id, m.round, m.board, shots, res -> 'board', sc, (res ->> 'best')::int);
  other := case when p_last = m.creator then m.opponent else m.creator end;
  if m.round >= 3 then
    update games.curl_matches set board = res -> 'board', score = sc where id = m.id;
    perform games.curl_finish(m.id, case when sc[1] > sc[2] then 'creator_win' when sc[2] > sc[1] then 'opponent_win' else 'draw' end, false, other);
  else
    update games.curl_matches set board = res -> 'board', score = sc, round = m.round + 1, status = 'playing',
           turn_ends_at = now() + interval '48 hours' where id = m.id;
    perform games.curl_push(other, 'Pond Curling: round ' || m.round || ' played',
      'Watch the replay and slide your frog for round ' || (m.round + 1) || '.', m.id);
  end if;
end $$;

-- ---------------------------------------------------------------- what the page calls
-- A posts a challenge with the shot for round 1. A rematch (p_rematch_of = a finished match of yours) is
-- offered only to the other frog of that match.
create or replace function public.gry_curl_create(p_vx double precision, p_vy double precision, p_spin int,
                                                  p_nick text default null, p_rematch_of uuid default null)
returns jsonb language plpgsql security definer set search_path = '' set extra_float_digits = 3 as $$
declare
  u uuid := auth.uid(); ip text := games.client_ip_hash(); nm jsonb; n int;
  day timestamptz := date_trunc('day', now() at time zone 'UTC') at time zone 'UTC';
  prev games.curl_matches; inv uuid; inv_nick text; m games.curl_matches;
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'signin'); end if;
  if games.curl_check(p_vx, p_vy, p_spin) <> 'ok' then return jsonb_build_object('ok', false, 'error', 'shot'); end if;
  nm := games.pond_name(u, p_nick);
  if nm ? 'error' then return jsonb_build_object('ok', false, 'error', 'nick', 'message', nm ->> 'message'); end if;
  if p_rematch_of is not null then
    select * into prev from games.curl_matches where id = p_rematch_of;
    if prev.id is null or prev.status <> 'completed' or prev.opponent is null or u not in (prev.creator, prev.opponent) then
      return jsonb_build_object('ok', false, 'error', 'rematch'); end if;
    inv := case when prev.creator = u then prev.opponent else prev.creator end;
    inv_nick := case when prev.creator = u then prev.opponent_nick else prev.creator_nick end;
  end if;

  perform pg_advisory_xact_lock(hashtext('curl:' || u::text));   -- one create at a time per player
  perform games.curl_expire();
  select count(*) into n from games.curl_matches where creator = u and status = 'open';
  if n >= 3 then return jsonb_build_object('ok', false, 'error', 'open_limit'); end if;
  select count(*) into n from games.curl_matches where creator = u and created_at >= day;
  if n >= 10 then return jsonb_build_object('ok', false, 'error', 'day_limit'); end if;
  if ip is not null then
    select count(*) into n from games.curl_matches where creator_ip = ip and created_at >= day;
    if n >= 30 then return jsonb_build_object('ok', false, 'error', 'day_limit'); end if;
  end if;
  if (select count(*) from games.curl_matches where created_at > now() - interval '1 hour') >= 300 then
    return jsonb_build_object('ok', false, 'error', 'busy'); end if;

  insert into games.curl_matches (creator, creator_nick, creator_ip, invitee, invitee_nick, rematch_of)
  values (u, nm ->> 'nick', ip, inv, inv_nick, p_rematch_of) returning * into m;
  insert into games.curl_shots (match_id, round, player, vx, vy, spin) values (m.id, 1, u, p_vx, p_vy, p_spin);
  perform games.curl_here(m.id, u);
  if inv is not null then
    perform games.curl_push(inv, 'Pond Curling: rematch!', (nm ->> 'nick') || ' wants a rematch. Your shot.', m.id);
  end if;
  return jsonb_build_object('ok', true, 'match', games.curl_view(m, u));
end $$;

-- B accepts an open challenge with their round-1 shot: round 1 is played at once.
create or replace function public.gry_curl_accept(p_id uuid, p_vx double precision, p_vy double precision, p_spin int, p_nick text default null)
returns jsonb language plpgsql security definer set search_path = '' set extra_float_digits = 3 as $$
declare u uuid := auth.uid(); nm jsonb; m games.curl_matches;
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'signin'); end if;
  if games.curl_check(p_vx, p_vy, p_spin) <> 'ok' then return jsonb_build_object('ok', false, 'error', 'shot'); end if;
  nm := games.pond_name(u, p_nick);
  if nm ? 'error' then return jsonb_build_object('ok', false, 'error', 'nick', 'message', nm ->> 'message'); end if;

  select * into m from games.curl_matches where id = p_id for update;   -- a second accept waits here
  if m.id is null then return jsonb_build_object('ok', false, 'error', 'missing'); end if;
  if m.status = 'open' and m.expires_at <= now() then
    update games.curl_matches set status = 'expired' where id = m.id;
    return jsonb_build_object('ok', false, 'error', 'expired');
  end if;
  if m.status <> 'open' then return jsonb_build_object('ok', false, 'error', 'taken', 'status', m.status); end if;
  if m.creator = u then return jsonb_build_object('ok', false, 'error', 'self'); end if;
  if m.invitee is not null and m.invitee <> u then return jsonb_build_object('ok', false, 'error', 'invite'); end if;

  update games.curl_matches set opponent = u, opponent_nick = nm ->> 'nick', status = 'playing' where id = m.id;
  insert into games.curl_shots (match_id, round, player, vx, vy, spin) values (m.id, 1, u, p_vx, p_vy, p_spin);
  perform games.curl_here(m.id, u);
  perform games.curl_play(m.id, u);
  select * into m from games.curl_matches where id = p_id;
  return jsonb_build_object('ok', true, 'match', games.curl_view(m, u));
end $$;

-- a frog of a running match shoots the current round; when the other shot is already in, the round is played
create or replace function public.gry_curl_shoot(p_id uuid, p_round int, p_vx double precision, p_vy double precision, p_spin int)
returns jsonb language plpgsql security definer set search_path = '' set extra_float_digits = 3 as $$
declare u uuid := auth.uid(); m games.curl_matches; other uuid; nick text;
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'signin'); end if;
  if games.curl_check(p_vx, p_vy, p_spin) <> 'ok' then return jsonb_build_object('ok', false, 'error', 'shot'); end if;
  perform games.curl_expire();
  select * into m from games.curl_matches where id = p_id for update;   -- both frogs shooting at once: one waits
  if m.id is null or u not in (m.creator, coalesce(m.opponent, m.creator)) then return jsonb_build_object('ok', false, 'error', 'missing'); end if;
  if m.status <> 'playing' then return jsonb_build_object('ok', false, 'error', 'over', 'match', games.curl_view(m, u)); end if;
  if p_round is distinct from m.round then return jsonb_build_object('ok', false, 'error', 'round', 'match', games.curl_view(m, u)); end if;
  if exists (select 1 from games.curl_shots where match_id = m.id and round = m.round and player = u) then
    return jsonb_build_object('ok', false, 'error', 'already', 'match', games.curl_view(m, u)); end if;

  insert into games.curl_shots (match_id, round, player, vx, vy, spin) values (m.id, m.round, u, p_vx, p_vy, p_spin);
  perform games.curl_here(m.id, u);
  other := case when m.creator = u then m.opponent else m.creator end;
  if exists (select 1 from games.curl_shots where match_id = m.id and round = m.round and player = other) then
    perform games.curl_play(m.id, u);
  else
    nick := case when m.creator = u then m.creator_nick else m.opponent_nick end;
    perform games.curl_push(other, 'Pond Curling: your turn', nick || ' slid a frog in round ' || m.round || '. Now you.', m.id);
  end if;
  select * into m from games.curl_matches where id = p_id;
  return jsonb_build_object('ok', true, 'match', games.curl_view(m, u));
end $$;

-- the frog watched the replay of round p_round (the page shows unwatched rounds first)
create or replace function public.gry_curl_seen(p_id uuid, p_round int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); m games.curl_matches;
begin
  select * into m from games.curl_matches where id = p_id;
  if u is null or m.id is null or u not in (m.creator, coalesce(m.opponent, m.creator)) or p_round is null then return false; end if;
  insert into games.curl_seen as s (match_id, player, round, active_at) values (m.id, u, least(greatest(p_round, 0), 3), now())
  on conflict (match_id, player) do update set round = greatest(s.round, excluded.round), active_at = now();
  return true;
end $$;

-- your matches (newer version in update_curling_cleanup.sql: running + last 30 played)
create or replace function public.gry_curl_my()
returns jsonb language plpgsql security definer set search_path = '' set extra_float_digits = 3 as $$
declare u uuid := auth.uid();
begin
  if u is null then return jsonb_build_object('signed_in', false, 'matches', '[]'::jsonb); end if;
  perform games.curl_expire();
  return jsonb_build_object('signed_in', true, 'stats', games.curl_stat(u), 'matches', coalesce((
    select jsonb_agg(games.curl_view(m, u) order by
             case when m.status = 'playing' then 0 when m.status = 'open' then 1 else 2 end,
             coalesce(m.completed_at, m.turn_ends_at, m.created_at) desc)
      from (select * from games.curl_matches where creator = u or opponent = u
             order by case when status in ('playing', 'open') then 0 else 1 end, coalesce(completed_at, created_at) desc limit 30) m), '[]'::jsonb));
end $$;

-- one match: its two frogs get everything played so far; everybody else the scoreboard only
create or replace function public.gry_curl_match(p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' set extra_float_digits = 3 as $$
declare u uuid := auth.uid(); m games.curl_matches;
begin
  perform games.curl_expire();
  select * into m from games.curl_matches where id = p_id;
  if m.id is null then return jsonb_build_object('ok', false, 'error', 'missing'); end if;
  if u is not null and u in (m.creator, m.opponent) then
    perform games.curl_here(m.id, u);
    return jsonb_build_object('ok', true, 'match', games.curl_view(m, u));
  end if;
  return jsonb_build_object('ok', true, 'match', games.curl_public(m, u));
end $$;

-- open challenges for the lobby (names and clocks only), newest first
create or replace function public.gry_curl_open(p_limit int default 30)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  return coalesce((select jsonb_agg(games.curl_public(m, u) order by m.created_at desc)
                     from (select * from games.curl_matches where status = 'open' and expires_at > now()
                            order by created_at desc limit least(greatest(coalesce(p_limit, 30), 1), 50)) m), '[]'::jsonb);
end $$;

-- the author cancels a challenge nobody has taken yet
create or replace function public.gry_curl_cancel(p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); m games.curl_matches;
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'signin'); end if;
  select * into m from games.curl_matches where id = p_id for update;
  if m.id is null or m.creator <> u then return jsonb_build_object('ok', false, 'error', 'missing'); end if;
  if m.status <> 'open' or m.expires_at <= now() then return jsonb_build_object('ok', false, 'error', 'taken', 'status', m.status); end if;
  update games.curl_matches set status = 'cancelled' where id = m.id;
  return jsonb_build_object('ok', true);
end $$;

-- the curling hall: most wins and longest win streaks (names only)
create or replace function public.gry_curl_leaders()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'wins', coalesce((select jsonb_agg(jsonb_build_object('nick', t.nick, 'wins', t.wins, 'losses', t.losses, 'draws', t.draws,
                                                          'passport', games.passport_id(t.user_id), 'you', t.user_id = auth.uid())
                                       order by t.wins desc, t.losses, t.updated_at)
                      from (select * from games.curl_stats where wins > 0 order by wins desc, losses, updated_at limit 10) t), '[]'::jsonb),
    'streaks', coalesce((select jsonb_agg(jsonb_build_object('nick', t.nick, 'best_streak', t.best_streak, 'streak', t.streak,
                                                             'passport', games.passport_id(t.user_id), 'you', t.user_id = auth.uid())
                                          order by t.best_streak desc, t.wins desc, t.updated_at)
                         from (select * from games.curl_stats where best_streak > 0 order by best_streak desc, wins desc, updated_at limit 10) t), '[]'::jsonb))
$$;

revoke all on function games.curl_shots_frozen(), games.curl_check(double precision, double precision, int),
  games.curl_sim(jsonb, jsonb), games.curl_public(games.curl_matches, uuid), games.curl_view(games.curl_matches, uuid),
  games.curl_stat_add(uuid, text, text), games.curl_stat(uuid), games.curl_push(uuid, text, text, uuid),
  games.curl_finish(uuid, text, boolean, uuid), games.curl_expire(), games.curl_play(uuid, uuid),
  games.curl_here(uuid, uuid) from public, anon, authenticated;
revoke all on function public.gry_curl_create(double precision, double precision, int, text, uuid),
  public.gry_curl_accept(uuid, double precision, double precision, int, text),
  public.gry_curl_shoot(uuid, int, double precision, double precision, int), public.gry_curl_seen(uuid, int),
  public.gry_curl_my(), public.gry_curl_cancel(uuid) from public, anon;
grant execute on function public.gry_curl_create(double precision, double precision, int, text, uuid),
  public.gry_curl_accept(uuid, double precision, double precision, int, text),
  public.gry_curl_shoot(uuid, int, double precision, double precision, int), public.gry_curl_seen(uuid, int),
  public.gry_curl_my(), public.gry_curl_cancel(uuid) to authenticated;
revoke all on function public.gry_curl_match(uuid), public.gry_curl_open(int), public.gry_curl_leaders() from public;
grant execute on function public.gry_curl_match(uuid), public.gry_curl_open(int), public.gry_curl_leaders() to anon, authenticated;
