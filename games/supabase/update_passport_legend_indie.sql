-- Fren Passport: "Pepmas Legend" and "Indie Frog" (owner, 2027-01-02). Safe to run again.
-- Run after: update_passport_nye.sql, update_community_arcade.sql.
--
-- Pepmas Legend: joined all 30 Pepmas Drops (2 to 31 December 2026). Pepmas Regular (10) and Marathon (20) stay as they are.
-- Indie Frog: an own game that the host approved on PEPSTATION. Sending a game is not enough, and a game that is switched off
-- before its maker logs on with Discord does not count. Once given, a stamp stays.
-- Both need Discord. A guest who logs on with Discord later gets them on the next visit (the trigger on passport_days).
-- No PEP, no avatar.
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

create or replace function games.passport_legend_indie_sync(u uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare at timestamptz;
begin
  if u is null or games.discord_identity(u) is null then return; end if;
  if not exists (select 1 from games.passport_badges b where b.user_id = u and b.badge_id = 'pepmas_legend') then
    select max(e.created_at) into at from games.gdrop_entries e join games.gdrops g on g.id = e.drop_id
     where e.user_id = u and g.slot between date '2026-12-02' and date '2026-12-31'
    having count(distinct g.slot) = 30;
    if at is not null then perform games.passport_award(u, 'pepmas_legend', at); end if;
  end if;
  if not exists (select 1 from games.passport_badges b where b.user_id = u and b.badge_id = 'indie_frog') then
    select min(coalesce(c.reviewed_at, c.created_at)) into at from games.ca_games c where c.user_id = u and c.status = 'live';
    if at is not null then perform games.passport_award(u, 'indie_frog', at); end if;
  end if;
end
$$;

-- a stamp must never stop an approval or a visit
create or replace function games.passport_legend_indie_after()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  begin
    perform games.passport_legend_indie_sync(new.user_id);
  exception when others then
    raise warning 'passport legend/indie hook (%): %', tg_table_name, sqlerrm;
  end;
  return null;
end
$$;
revoke all on function games.passport_legend_indie_sync(uuid), games.passport_legend_indie_after() from public, anon, authenticated;

-- the host approves a game, or a guest's live game moves to its maker's Discord account
drop trigger if exists passport_indie_au on games.ca_games;
create trigger passport_indie_au after update of status, user_id on games.ca_games
  for each row when (new.status = 'live') execute function games.passport_legend_indie_after();
-- the first visit of each day
drop trigger if exists passport_legend_indie_ai on games.passport_days;
create trigger passport_legend_indie_ai after insert on games.passport_days
  for each row execute function games.passport_legend_indie_after();

-- everybody who has earned one already; the notice waits for their next visit
do $$
declare r record;
begin
  for r in select e.user_id from games.gdrop_entries e join games.gdrops g on g.id = e.drop_id
            where g.slot between date '2026-12-02' and date '2026-12-31' group by e.user_id having count(distinct g.slot) = 30
           union select c.user_id from games.ca_games c where c.status = 'live' loop
    perform games.passport_legend_indie_sync(r.user_id);
  end loop;
end
$$;

commit;
