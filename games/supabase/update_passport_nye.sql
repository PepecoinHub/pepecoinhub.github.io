-- Fren Passport: the "Bali 2027?" stamp of New Year's Eve 2026 (owner, 2026-12-27). Safe to run again.
-- Run after: update_passport_december_wave.sql.
--
-- Who gets it: every Discord fren who is in PondOS between 31 December 2026 22:00 (included) and 1 January 2027 02:00
-- (not included), local time. Once per passport. No PEP, no avatar.
-- The server's own clock decides. The browser only names its IANA time zone, which must be one PostgreSQL knows; the zone
-- is kept with the award. A player can lie about the zone (nobody can check that), but never about the time.
-- Guests have no passport, so they get nothing.
begin;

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

-- the zone each award was judged by
create table if not exists games.passport_nye (
  user_id uuid primary key references auth.users(id) on delete cascade,
  zone text not null check (length(zone) <= 64),
  at timestamptz not null default clock_timestamp()
);
alter table games.passport_nye enable row level security;
revoke all on games.passport_nye from public, anon, authenticated;

-- The rule itself, with the moment as an argument so that tests can check it. Closed to the browser.
create or replace function games.passport_nye_visit(u uuid, z text, at timestamptz)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  here timestamp;
  fresh boolean;
begin
  if u is null or games.discord_identity(u) is null then return jsonb_build_object('signed_in', false); end if;
  if exists (select 1 from games.passport_badges b where b.user_id = u and b.badge_id = 'bali_nye_2027') then
    return jsonb_build_object('signed_in', true, 'got', true, 'new', false);
  end if;
  -- it is this evening somewhere on Earth only from 31 Dec 08:00 to 1 Jan 14:00 UTC; outside it, do no more work
  if at < timestamptz '2026-12-31 07:00+00' or at >= timestamptz '2027-01-01 14:00+00' or z is null or length(z) > 64
     or not exists (select 1 from pg_catalog.pg_timezone_names n where n.name = z) then
    return jsonb_build_object('signed_in', true, 'got', false);
  end if;
  here := at at time zone z;
  if here < timestamp '2026-12-31 22:00' then   -- a browser clock that runs ahead: how long to wait
    return jsonb_build_object('signed_in', true, 'got', false, 'opens_in', ceil(extract(epoch from timestamp '2026-12-31 22:00' - here))::int);
  end if;
  if here >= timestamp '2027-01-01 02:00' then return jsonb_build_object('signed_in', true, 'got', false); end if;
  fresh := games.passport_award(u, 'bali_nye_2027', at);
  if fresh then
    insert into games.passport_nye (user_id, zone, at) values (u, z, at) on conflict (user_id) do nothing;
    -- this answer is the notice, so the next check-in does not announce it a second time
    update games.passport_badges b set notified_at = clock_timestamp() where b.user_id = u and b.badge_id = 'bali_nye_2027';
  end if;
  return jsonb_build_object('signed_in', true, 'got', exists (select 1 from games.passport_badges b where b.user_id = u and b.badge_id = 'bali_nye_2027'), 'new', fresh);
end
$$;
revoke all on function games.passport_nye_visit(uuid, text, timestamptz) from public, anon, authenticated;

create or replace function public.gry_passport_nye(p_zone text)
returns jsonb language sql volatile security definer set search_path = '' as $$
  select games.passport_nye_visit(auth.uid(), p_zone, clock_timestamp());
$$;
revoke all on function public.gry_passport_nye(text) from public, anon, authenticated;
grant execute on function public.gry_passport_nye(text) to authenticated;

commit;
