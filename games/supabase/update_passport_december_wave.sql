-- Fren Passport, December wave (owner, 2026-12-19). Safe to run again.
-- Run after: update_passport_awards.sql, update_passport_crown_breaker.sql, update_passport_arcade_x7.sql,
-- update_curling.sql, update_pond_night_golf.sql, update_pepmas_drops.sql, update_pep_spotted*.sql,
-- update_scrypt_giveaway.sql, update_pond_quiz.sql, update_frogageddon_online.sql, update_pepegochi_life.sql.
--
-- 1. 14 new stamps, every one from records the server keeps (rules: passport-catalog.json):
--      First Stone / Curling Skip   games.curl_matches: completed, not a walkover, won by the player. A win over a
--                                   Discord fren always counts, a win over a guest once per guest.
--      Fore! / Under Par / Hole in One / Pond Golfer   games.golf_rounds: ranked and verified (the golf-round Edge
--                                   Function replays every shot). Under Par = a whole round in 5 strokes or fewer (the median round is 7).
--      Pepmas Regular / Marathon    games.gdrop_entries of the Pepmas drops (2-31 Dec 2026): 10 and 20 drops.
--      Raid Leader                  games.pep_spotted: 3 of the player's links live on the board (not hidden).
--      Scrypt Family                games.scrypt_entries: a sign-up made signed in with Discord, not removed.
--      Quiz Streak / Pond Professor games.quiz_solved: a right answer on 7 / 30 UTC days in a row.
--      Collector / Full Shelf       games.pepegochi_souvenirs: 5 / all 9 different souvenirs.
--    Three stamps that waited go live: Gold Digger and Gold Rush (Gold Hook progress the server already keeps) and
--    Beta Tester (an online FROGAGEDDON match in games.fg_results before 1 January 2027).
--    Lord of the Lilies and Master Tactician are retired (Three Lilies is gone): out of the catalog's list and the
--    allowlist; players who have them keep them (passport_x7_award skips an unknown stamp quietly).
--    Every stamp goes through games.passport_award() (allowlist, Discord only, once, nothing before the season).
--    Triggers on the source tables give the stamp at once; the end of this file gives what was earned already.
-- 2. PepeGochi trips: the 48 h grand expedition becomes a 24 h expedition, once every 3 days, and opens. A long trip
--    or an expedition to Kraków always brings the dragon scale, to the Moon the moon dust (owner, 2026-12-22: at most
--    5% of any trip, see update_pepegochi_legend_odds.sql); no random legendary elsewhere; epic 15% instead of 7%.
-- 3. Avatar Maker: two backgrounds, Dragon's Den and Moon Dust, for the players whose frog brought that souvenir home.
begin;

-- ---------- 1. stamps ----------
create or replace function games.passport_award(u uuid, b text, at timestamptz default null)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  if b is null or b not in ('pond_pioneer', 'moonwalker', 'nasa_is_hiring', 'pepe_guesser', 'sharp_eye',
      'detective_fren', 'week_scout', 'scout_fren', 'welcome_back', 'streak_14', 'like_it_here', 'first_words',
      'community_fren', 'hey_fren', 'dear_editor', 'rookie_miner', 'good_game', 'checkmate',
      'i_voted', 'yeet_adept', 'fud_buster', 'long_snake', 'secret_starter', 'treasure_hunter', 'podium', 'game_night',
      'quiz_master', 'certified_fren', 'old_frog', 'arcade_hopper', 'frogmas', 'season_champion', 'frog_of_the_week',
      'junior_editor', 'senior_editor', 'vox_populi', 'bali', 'pep_birthday', 'thanksgiving_fren', 'valentine_fren',
      'first_hatch', 'little_fren', 'grown_fren', 'good_parent', 'super_parent', 'interior_designer', 'picasso_fren',
      'pond_dominator', 'long_live_the_king', 'crown_breaker', 'quiz_first', 'quiz_10', 'quiz_25', 'quiz_50', 'quiz_99',
      'snoop', 'tourist', 'globetrotter', 'moon_frog', 'golden_harvest', 'dear_diary',
      -- December wave, owner 2026-12-19: update_passport_december_wave.sql. Three Lilies' two stamps are retired
      'gold_digger', 'gold_rush', 'frogageddon_beta',
      'curling_first_stone', 'curling_skip', 'golf_fore', 'golf_under_par', 'golf_hole_in_one', 'golf_regular',
      'pepmas_regular', 'pepmas_marathon', 'raid_leader', 'scrypt_family', 'quiz_streak', 'quiz_professor',
      'souvenir_collector', 'souvenir_full_shelf', 'bali_nye_2027', 'pepmas_legend', 'indie_frog') then
    raise exception 'Unknown passport stamp %', b;
  end if;
  if u is null or games.discord_identity(u) is null then return false; end if;
  if b = 'pond_pioneer' then
    if games.passport_open() then return false; end if;
  elsif not games.passport_open() or (at is not null and at < games.passport_start()) then
    return false;
  end if;
  insert into games.passport_badges (user_id, badge_id, earned_at)
  values (u, b, coalesce(at, clock_timestamp()))
  on conflict (user_id, badge_id) do nothing;
  return found;
end
$$;

-- All the December-wave stamps of one player, each with the moment it was earned. Cheap (a few small indexed
-- reads); safe to call any time and as often as needed.
create or replace function games.passport_wave_sync(u uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare s record;
begin
  if u is null or games.discord_identity(u) is null then return; end if;
  for s in
    with wins as (
      -- curling wins over another player: every Discord loser counts, a guest loser only the first time
      select w.at, row_number() over (order by w.at) n from (
        select m.completed_at at, games.discord_identity(x.loser) is not null ver,
               row_number() over (partition by x.loser order by m.completed_at) k
          from games.curl_matches m
          cross join lateral (select case when m.winner = m.creator then m.opponent else m.creator end loser) x
         where m.status = 'completed' and m.winner = u and not coalesce(m.walkover, false)
           and x.loser is not null and x.loser <> u and m.completed_at is not null) w
       where w.ver or w.k = 1),
    golf as (select g.day, g.strokes, g.holes, g.created_at from games.golf_rounds g where g.user_id = u and g.ranked and g.verified),
    gdays as (select d.day, min(d.created_at) at, row_number() over (order by d.day) n from golf d group by d.day),
    drops as (select e.created_at at, row_number() over (order by e.created_at) n
                from games.gdrop_entries e join games.gdrops g on g.id = e.drop_id
               where e.user_id = u and g.slot between date '2026-12-02' and date '2026-12-31'),
    raids as (select x.at, row_number() over (order by x.at) n from (
                select min(p.created_at) at from games.pep_spotted p
                 where p.user_id = u and p.status = 'live' and p.hidden_at is null group by p.url_key) x),
    qdays as (select distinct (q.solved_at at time zone 'utc')::date d from games.quiz_solved q where q.user_id = u),
    qruns as (select d, d - (row_number() over (order by d))::integer grp from qdays),
    qpos as (select d, row_number() over (partition by grp order by d) pos from qruns),
    souv as (select v.first_at at, row_number() over (order by v.first_at) n from games.pepegochi_souvenirs v where v.user_id = u)
    select x.stamp, x.at from (
      select 'curling_first_stone' stamp, (select at from wins where n = 1) at
      union all select 'curling_skip', (select at from wins where n = 10)
      union all select 'golf_fore', (select min(created_at) from golf)
      union all select 'golf_under_par', (select min(created_at) from golf where strokes <= 5)
      union all select 'golf_hole_in_one', (select min(created_at) from golf where 1 = any (holes))
      union all select 'golf_regular', (select at from gdays where n = 7)
      union all select 'pepmas_regular', (select at from drops where n = 10)
      union all select 'pepmas_marathon', (select at from drops where n = 20)
      union all select 'raid_leader', (select at from raids where n = 3)
      union all select 'scrypt_family', (select min(e.created_at) from games.scrypt_entries e where e.user_id = u and not coalesce(e.removed, false))
      union all select 'quiz_streak', (select (min(d) + interval '12 hours')::timestamptz from qpos where pos = 7)
      union all select 'quiz_professor', (select (min(d) + interval '12 hours')::timestamptz from qpos where pos = 30)
      union all select 'souvenir_collector', (select at from souv where n = 5)
      union all select 'souvenir_full_shelf', (select case when (select count(*) from souv) >= (select count(*) from games.pepegochi_souvenir_catalog)
                                                   then (select max(at) from souv) end)
      union all select 'frogageddon_beta', (select min(r.created_at) from games.fg_results r
                                              where (r.host_id = u or r.guest_id = u) and r.host_id is not null and r.guest_id is not null
                                                and r.host_id <> r.guest_id and r.created_at < timestamptz '2027-01-01 00:00+00')
    ) x
    where x.at is not null
      and not exists (select 1 from games.passport_badges b where b.user_id = u and b.badge_id = x.stamp)
  loop
    -- a quiz day counted at noon may sit a few hours in the future: never date a stamp after now
    perform games.passport_award(u, s.stamp, least(s.at, clock_timestamp()));
  end loop;
  -- Gold Digger and Gold Rush: the progress row the Gold Hook already keeps
  if to_regprocedure('games.passport_x7_sync(uuid)') is not null then perform games.passport_x7_sync(u); end if;
end
$$;

-- One trigger function for every source table: the stamp arrives with the record. A failure never blocks the game.
create or replace function games.passport_wave_after()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  begin
    if tg_table_name = 'curl_matches' then
      if new.status = 'completed' and new.winner is not null then perform games.passport_wave_sync(new.winner); end if;
    elsif tg_table_name = 'fg_results' then
      perform games.passport_wave_sync(new.host_id);
      if new.guest_id is distinct from new.host_id then perform games.passport_wave_sync(new.guest_id); end if;
    else
      perform games.passport_wave_sync(new.user_id);
    end if;
  exception when others then
    raise warning 'passport wave hook (%): %', tg_table_name, sqlerrm;
  end;
  return null;
end
$$;

drop trigger if exists passport_wave_au on games.curl_matches;
create trigger passport_wave_au after update of status on games.curl_matches
  for each row when (new.status = 'completed' and old.status is distinct from 'completed') execute function games.passport_wave_after();
drop trigger if exists passport_wave_ai on games.golf_rounds;
create trigger passport_wave_ai after insert on games.golf_rounds for each row when (new.ranked and new.verified) execute function games.passport_wave_after();
drop trigger if exists passport_wave_ai on games.gdrop_entries;
create trigger passport_wave_ai after insert on games.gdrop_entries for each row when (new.user_id is not null) execute function games.passport_wave_after();
drop trigger if exists passport_wave_aiu on games.pep_spotted;
create trigger passport_wave_aiu after insert or update of status, hidden_at on games.pep_spotted
  for each row when (new.user_id is not null and new.status = 'live' and new.hidden_at is null) execute function games.passport_wave_after();
drop trigger if exists passport_wave_ai on games.scrypt_entries;
create trigger passport_wave_ai after insert on games.scrypt_entries for each row when (new.user_id is not null) execute function games.passport_wave_after();
drop trigger if exists passport_wave_ai on games.quiz_solved;
create trigger passport_wave_ai after insert on games.quiz_solved for each row execute function games.passport_wave_after();
drop trigger if exists passport_wave_aiu on games.pepegochi_souvenirs;
create trigger passport_wave_aiu after insert on games.pepegochi_souvenirs for each row execute function games.passport_wave_after();
drop trigger if exists passport_wave_ai on games.fg_results;
create trigger passport_wave_ai after insert on games.fg_results for each row execute function games.passport_wave_after();

revoke all on function games.passport_wave_sync(uuid), games.passport_wave_after() from public, anon, authenticated;

-- ---------- 2. PepeGochi trips ----------
-- owner, 2026-12-22: a legendary at most 5% of any trip (was Kraków 11 and the Moon 9 on an expedition)
update games.pepegochi_trip_places set w_long = 1, w_grand = case place_id
  when 'krakow_dragon' then 2 else 1 end
 where place_id in ('krakow_dragon', 'moon');

create or replace function games.pepegochi_rules()
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'version', 2,
    'playtest', true,
    'meaningful_below', 90,
    'neglected_h', 48,
    'packing_h', 120,
    'departs_h', 168,
    'rescue_from_h', 120,
    'recovery_days', 1,
    'recovery_departs_h', 72,
    'recovery_min_gap_h', 8,
    'max_actions_per_utc_day', 12,
    'min_gap_s', 2,
    'cooldown_min', jsonb_build_object('feed', 30, 'clean', 20, 'play', 45, 'rest', 60),
    'decay_per_day', jsonb_build_object('hunger', 20, 'hygiene', 15, 'mood', 18, 'energy', 10),
    'froglet_care_days', 2,
    'adult_care_days', 7,
    'good_day_min_kinds', 2,
    'good_day_min_need', 40,
    'good_day_cared_counts', false,
    'good_parent_days', 30,
    'super_parent_days', 100,
    'history_limit', 10,
    -- owner, 2026-12-19: the 24 h expedition is open (24 h is half the 48 h neglect limit)
    'trips_grand_enabled', true
  )
$$;

CREATE OR REPLACE FUNCTION games.pepegochi_trip_roll(p_length text, p_pack text)
 RETURNS TABLE(place_id text, souvenir_id text)
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  total numeric; r numeric; pick text; rarity text; chance numeric;
  order_r text[] := array['common', 'rare', 'epic', 'legendary'];
  i integer;
begin
  select sum(w) into total from (
    select case p_length when 'short' then p.w_short when 'long' then p.w_long else p.w_grand end
           * case when p_pack is not null and p.pack = p_pack then 2 else 1 end as w
      from games.pepegochi_trip_places p) x;
  r := random() * total;
  for pick, chance in
    select p.place_id, (case p_length when 'short' then p.w_short when 'long' then p.w_long else p.w_grand end
           * case when p_pack is not null and p.pack = p_pack then 2 else 1 end)::numeric
      from games.pepegochi_trip_places p order by p.place_id
  loop
    if chance > 0 then
      r := r - chance;
      place_id := pick;
      exit when r < 0;
    end if;
  end loop;
  souvenir_id := null;
  if place_id = 'unknown' then return next; return; end if;
  -- owner, 2026-12-19: a legendary comes only from its own place, and always (Kraków: dragon scale, the Moon:
  -- moon dust) on a long trip or an expedition; elsewhere common 63 / rare 22 / epic 15
  if p_length <> 'short' then
    select c.souvenir_id into souvenir_id from games.pepegochi_souvenir_catalog c
      where c.rarity = 'legendary' and place_id = any (c.from_places) order by c.souvenir_id limit 1;
    if souvenir_id is not null then return next; return; end if;
  end if;
  chance := case p_length when 'short' then 0.4 when 'long' then 0.7 else 0.85 end;
  if random() < chance then
    r := random() * 100;
    rarity := case when r < 63 then 'common' when r < 85 then 'rare' else 'epic' end;
    for i in reverse array_position(order_r, rarity)..1 loop
      select c.souvenir_id into souvenir_id from games.pepegochi_souvenir_catalog c
        where c.rarity = order_r[i] and (c.from_places is null or place_id = any (c.from_places))
        order by random() limit 1;
      exit when souvenir_id is not null;
    end loop;
  end if;
  return next;
end
$function$;

CREATE OR REPLACE FUNCTION public.gry_pepegochi_trip_start(p_length text, p_pack text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  u uuid := games.pepegochi_life_user();
  t timestamptz := games.pepegochi_clock();
  v jsonb; pet jsonb; roll record; hours integer;
begin
  if p_length is null or p_length not in ('short', 'long', 'grand') or (p_pack is not null and p_pack not in ('snack', 'map', 'lantern')) then
    raise exception 'Unknown trip' using errcode = '22023';
  end if;
  if p_length = 'grand' and coalesce((games.pepegochi_rules()->>'trips_grand_enabled')::boolean, false) is not true then
    raise exception 'The grand expedition is not open yet' using errcode = '22023';
  end if;
  perform 1 from games.pepegochi_owners o where o.user_id = u for update;
  v := games.pepegochi_view(u, t);
  pet := v->'pet';
  if pet is null or pet->>'status' <> 'healthy' or pet->>'stage' not in ('froglet', 'adult') then
    raise exception 'Only a healthy froglet or adult can travel' using errcode = '22023';
  end if;
  if (pet->'needs'->>'hunger')::integer < 75 or (pet->'needs'->>'hygiene')::integer < 75
     or (pet->'needs'->>'mood')::integer < 75 or (pet->'needs'->>'energy')::integer < 75 then
    raise exception 'Your frog wants to be fed, clean and rested before a trip' using errcode = '22023';
  end if;
  if exists (select 1 from games.pepegochi_trips tr where tr.user_id = u and tr.claimed_at is null) then
    raise exception 'Your frog is already on a trip' using errcode = '22023';
  end if;
  if p_length = 'grand' and exists (select 1 from games.pepegochi_trips tr where tr.user_id = u
      and tr.length = 'grand' and tr.started_at > t - interval '3 days') then
    raise exception 'One expedition every 3 days' using errcode = '22023';
  end if;
  select * into roll from games.pepegochi_trip_roll(p_length, p_pack);
  hours := case p_length when 'short' then 4 when 'long' then 12 else 24 end;
  insert into games.pepegochi_trips (user_id, life_id, length, pack, place_id, souvenir_id, started_at, return_at)
  values (u, (pet->>'life_id')::uuid, p_length, p_pack, roll.place_id, roll.souvenir_id, t, t + make_interval(hours => hours));
  return games.pepegochi_life_view(u, t);
end
$function$;

CREATE OR REPLACE FUNCTION games.pepegochi_life_view(u uuid, t timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v jsonb; pet jsonb; d games.pepegochi_diary%rowtype; streak integer := 0; day0 date := (t at time zone 'UTC')::date;
begin
  v := games.pepegochi_view(u, t);
  pet := v->'pet';
  if pet is not null and pet->>'status' <> 'departed' then
    select * into d from games.pepegochi_diary x where x.user_id = u and x.life_id = (pet->>'life_id')::uuid;
  end if;
  if not exists (select 1 from games.pepegochi_watering w where w.user_id = u and w.day = day0) then day0 := day0 - 1; end if;
  while streak < 14 and exists (select 1 from games.pepegochi_watering w where w.user_id = u and w.day = day0 - streak) loop
    streak := streak + 1;
  end loop;
  day0 := (t at time zone 'UTC')::date;
  return jsonb_build_object(
    'server_now', t,
    'trip', games.pepegochi_trip_view(u, t),
    'souvenirs', coalesce((select jsonb_agg(jsonb_build_object('id', s.souvenir_id, 'first_at', s.first_at, 'times', s.times)
      order by s.first_at) from games.pepegochi_souvenirs s where s.user_id = u), '[]'::jsonb),
    'postcards', coalesce((select jsonb_agg(jsonb_build_object('place', x.place_id, 'first_at', x.first_at, 'times', x.times)
      order by x.first_at) from (select tr.place_id, min(tr.claimed_at) first_at, count(*)::integer times
        from games.pepegochi_trips tr where tr.user_id = u and tr.claimed_at is not null group by tr.place_id) x), '[]'::jsonb),
    'grand_open', coalesce((games.pepegochi_rules()->>'trips_grand_enabled')::boolean, false),
    'grand_ready_at', (select max(tr.started_at) + interval '3 days' from games.pepegochi_trips tr
      where tr.user_id = u and tr.length = 'grand'),
    'watered_today', exists (select 1 from games.pepegochi_watering w where w.user_id = u and w.day = day0),
    'shine', case when streak >= 11 then 2 when streak >= 7 then 1 else 0 end,
    'golden_at', (select m.at from games.pepegochi_marks m where m.user_id = u and m.mark = 'golden_lemon'),
    'signal_at', (select m.at from games.pepegochi_marks m where m.user_id = u and m.mark = 'night_signal'),
    'diary', case when d.user_id is null then null
      else jsonb_build_object('life_id', d.life_id, 'seen', d.seen, 'read', d.read, 'pages', d.pages) end);
end
$function$;

-- ---------- 3. Avatar Maker: Dragon's Den and Moon Dust ----------
CREATE OR REPLACE FUNCTION public.gry_passport_avatar_save(p_bg text, p_clothing text, p_mouth text, p_eyes text, p_hat text, p_accessory text, p_special text DEFAULT 'special_none'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  u uuid := auth.uid();
  cooldown constant interval := interval '3 seconds';
  daily_budget constant integer := 40;
  today date := (now() at time zone 'utc')::date;
  saved games.passport_avatars%rowtype;
  first_save boolean := false;
  changed boolean := true;
  badge_new timestamptz;
  badge_at timestamptz;
begin
  if u is null or games.discord_identity(u) is null then
    raise exception 'Log on with Discord to save your Fren' using errcode = '42501';
  end if;
  -- Exact per-slot allowlists, in manifest order: every part of the manifest,
  -- the free ones first, then the reward parts (the ones with an 'unlock' key).
  if p_bg is null or p_bg not in ('bg_sky', 'bg_night', 'bg_city', 'bg_snow', 'bg_forest', 'bg_sunset', 'bg_dragons_den', 'bg_moon_dust')
     or p_clothing is null or p_clothing not in ('clothing_none', 'clothing_blue', 'clothing_purple_hoodie', 'clothing_black_hoodie', 'clothing_shirt_tie', 'clothing_camo', 'clothing_suit')
     or p_mouth is null or p_mouth not in ('mouth_flat', 'mouth_smile', 'mouth_open', 'mouth_tongue', 'mouth_teeth', 'mouth_smirk', 'mouth_shout', 'mouth_wide_tongue', 'mouth_laugh')
     or p_eyes is null or p_eyes not in ('eyes_classic', 'eyes_sleepy', 'eyes_angry', 'eyes_bloodshot', 'eyes_3d', 'eyes_hypno', 'eyes_side', 'eyes_happy', 'eyes_hearts')
     or p_hat is null or p_hat not in ('hat_none', 'hat_pep_cap', 'hat_beanie', 'hat_bucket', 'hat_crown', 'hat_hardhat', 'hat_detective', 'hat_explorer')
     or p_accessory is null or p_accessory not in ('accessory_none', 'accessory_shades', 'accessory_round', 'accessory_orange', 'accessory_cigarette', 'accessory_pipe', 'accessory_headphones')
     or p_special is null or p_special not in ('special_none', 'special_explorer', 'special_batman', 'special_vampire', 'special_smile', 'special_nerd', 'special_soldier', 'special_straw', 'special_knight',
                                                   'special_seeker', 'special_looking', 'special_sherlock', 'special_scribe', 'special_editor',
                                                   'special_birthday', 'special_santa', 'special_turkey',
                                                   'special_gamer', 'special_gigachad', 'special_party', 'special_cupid', 'special_juice', 'special_beanie', 'special_chill', 'special_bigfren', 'special_dolphin', 'special_retro', 'special_king', 'special_crown_breaker') then
    raise exception 'Unknown avatar option' using errcode = '22023';
  end if;
  -- Reward parts: saveable only by a player who holds the stamp that unlocks them
  -- (the manifest's 'unlock' keys; stamps are awarded by the server only).
  if exists (
    select 1 from (values ('bg_sunset', 'yeet_adept'), ('clothing_suit', 'detective_fren'), ('hat_hardhat', 'rookie_miner'),
                          ('hat_detective', 'detective_fren'), ('accessory_headphones', 'arcade_hopper'),
                          ('hat_explorer', 'scout_fren'), ('special_explorer', 'scout_fren'),
                          ('special_knight', 'good_game'),
                          ('special_batman', 'why_tho'), ('special_vampire', 'midnight_fren'), ('special_smile', 'happy_fren'),
                          ('special_nerd', 'nerd_alert'), ('special_soldier', 'born_to_fren'), ('special_straw', 'bali_dreamer'),
                          ('special_seeker', 'secret_starter'), ('special_looking', 'find_fren'), ('special_sherlock', 'address_check'),
                          ('special_scribe', 'dear_editor'), ('special_editor', 'senior_editor'), ('special_birthday', 'pep_birthday'),
                          ('special_santa', 'frogmas'), ('special_turkey', 'thanksgiving_fren'),
                          ('special_gamer', 'arcade_hopper'), ('special_gigachad', 'share_fren'), ('special_party', 'old_frog'), ('special_cupid', 'valentine_fren'), ('special_juice', 'welcome_back'), ('special_beanie', 'streak_14'), ('special_chill', 'like_it_here'), ('special_bigfren', 'certified_fren'), ('special_dolphin', 'nasa_is_hiring'), ('special_retro', 'fud_buster'), ('special_king', 'long_live_the_king'), ('special_crown_breaker', 'crown_breaker'),
                          ('bg_dragons_den', 'souv_dragon_scale'), ('bg_moon_dust', 'souv_moon_dust')) r(part, stamp)
     where r.part in (p_bg, p_clothing, p_hat, p_accessory, p_special)
       -- the unlock is a stamp, or (for most special avatars) a secret
       and not exists (select 1 from games.passport_badges b where b.user_id = u and b.badge_id = r.stamp)
       and not exists (select 1 from games.passport_secrets s where s.user_id = u and s.secret_id = r.stamp)
       -- or (two backgrounds) a legendary souvenir the PepeGochi brought home
       and not exists (select 1 from games.pepegochi_souvenirs v where v.user_id = u and v.souvenir_id = r.stamp)
       -- a part already on the player's saved look stays allowed (a reward part never locks a saved look)
       and not exists (select 1 from games.passport_avatars a where a.user_id = u
                          and r.part in (a.bg, a.clothing, a.hat, a.accessory, a.special))) then
    raise exception 'That part is locked: earn its stamp first' using errcode = '42501';
  end if;

  -- First save. A concurrent first save of the same player waits on the
  -- primary key here, then takes the update path below.
  insert into games.passport_avatars (user_id, bg, clothing, mouth, eyes, hat, accessory, special)
  values (u, p_bg, p_clothing, p_mouth, p_eyes, p_hat, p_accessory, p_special)
  on conflict (user_id) do nothing
  returning * into saved;
  first_save := found;

  if not first_save then
    -- One save at a time per player.
    select * into saved from games.passport_avatars a where a.user_id = u for update;
    changed := (saved.bg, saved.clothing, saved.mouth, saved.eyes, saved.hat, saved.accessory, saved.special)
               is distinct from (p_bg, p_clothing, p_mouth, p_eyes, p_hat, p_accessory, p_special);
    -- Saving the same look again (a double click, a retry) is a no-op success.
    if changed then
      if saved.updated_at > now() - cooldown then
        raise exception 'Saving too fast. Wait a few seconds and try again.' using errcode = 'P0001';
      end if;
      if saved.budget_day = today and saved.budget_used >= daily_budget then
        raise exception 'Daily save limit reached. Your Fren can change again tomorrow (UTC).' using errcode = 'P0001';
      end if;
      update games.passport_avatars a
         set bg = p_bg, clothing = p_clothing, mouth = p_mouth, eyes = p_eyes, hat = p_hat, accessory = p_accessory, special = p_special,
             updated_at = now(),
             budget_used = case when a.budget_day = today then a.budget_used + 1 else 1 end,
             budget_day = today
       where a.user_id = u
      returning * into saved;
    end if;
  end if;
  -- Fresh Fren: the first save from the season start on (a look saved in the beta does not count), once per player.
  if games.passport_open() then
    insert into games.passport_badges (user_id, badge_id)
    values (u, 'first_avatar')
    on conflict (user_id, badge_id) do nothing
    returning earned_at into badge_new;
  end if;

  select b.earned_at into badge_at
    from games.passport_badges b
   where b.user_id = u and b.badge_id = 'first_avatar';

  return jsonb_build_object(
    'avatar', jsonb_build_object(
      'schema_version', saved.schema_version,
      'bg', saved.bg, 'clothing', saved.clothing,
      'mouth', saved.mouth, 'eyes', saved.eyes, 'hat', saved.hat, 'accessory', saved.accessory, 'special', saved.special),
    'updated_at', saved.updated_at,
    'first_save', first_save,
    'changed', changed,
    'badge', case when badge_at is null then null else jsonb_build_object(
      'id', 'first_avatar', 'earned_at', badge_at, 'new', badge_new is not null) end
  );
end
$function$;

-- ---------- backfill: everything earned so far, with its date ----------
do $$
declare u uuid;
begin
  for u in
    select distinct x.uid from (
      select winner uid from games.curl_matches where status = 'completed' and winner is not null
      union select user_id from games.golf_rounds where ranked and verified
      union select user_id from games.gdrop_entries where user_id is not null
      union select user_id from games.pep_spotted where user_id is not null and status = 'live'
      union select user_id from games.scrypt_entries where user_id is not null
      union select user_id from games.quiz_solved
      union select user_id from games.pepegochi_souvenirs
      union select host_id from games.fg_results union select guest_id from games.fg_results
      union select user_id from games.passport_x7_progress where goldhook_completed >= 10
    ) x where x.uid is not null
  loop
    perform games.passport_wave_sync(u);
  end loop;
end $$;

commit;
