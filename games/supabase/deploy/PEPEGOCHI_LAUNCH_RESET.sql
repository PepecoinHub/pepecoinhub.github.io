-- PepeGochi launch day: everybody starts from zero, except the owner (owner, 2026-11-29).
-- Run ONCE on launch day in Supabase → SQL Editor, as the FIRST step, BEFORE the stamp files
-- (update_pepegochi_passport.sql, update_pepegochi_rewards.sql, update_passport_awards.sql, update_pond_quiz.sql,
-- update_pepegochi_life.sql). Those files hand out stamps for milestones already reached, so after this reset they
-- deliver them to the owner only. One transaction: on any error nothing changes.
--
-- Removed for every account that is NOT the owner (games.is_owner):
--   * the frog and everything of it: lives, milestones, room (items, placements), trips, souvenirs, watering,
--     marks, diary (everything that hangs on games.pepegochi_owners, removed by its on delete cascade)
--   * Pond Quiz points and solved questions
--   * Frog Post state (parcels opened, morning note), if update_pepegochi_post.sql is installed
--   * the 17 PepeGochi / A12 / Pond Quiz stamps and the Night Signal secret, if a tester already got one
-- Kept: the owner's frog, quiz points and stamps; every other Passport stamp, secret, avatar and game of everybody;
-- Haze links and tips (real payments are never touched).
--
-- Safety: stops without changing anything unless exactly one owner account is configured (games.owners).

begin;

do $$
declare n integer;
begin
  select count(*) into n from auth.users u where games.is_owner(u.id);
  if n <> 1 then raise exception 'Stopped: expected exactly 1 owner account, found %. Nothing was changed.', n; end if;
end $$;

drop table if exists pg_temp.pepegochi_reset_report;
create temporary table pepegochi_reset_report (what text, removed bigint);

with gone as (delete from games.pepegochi_owners o where not games.is_owner(o.user_id) returning 1)
insert into pepegochi_reset_report select 'frogs (owners, with lives, room, trips, diary...)', count(*) from gone;

with gone as (delete from games.quiz_solved s where not games.is_owner(s.user_id) returning 1)
insert into pepegochi_reset_report select 'quiz solved questions', count(*) from gone;
with gone as (delete from games.quiz_players p where not games.is_owner(p.user_id) returning 1)
insert into pepegochi_reset_report select 'quiz players', count(*) from gone;

with gone as (delete from games.passport_badges b
  where not games.is_owner(b.user_id) and b.badge_id in ('first_hatch', 'little_fren', 'grown_fren', 'good_parent', 'interior_designer', 'super_parent',
    'tourist', 'globetrotter', 'moon_frog', 'golden_harvest', 'dear_diary', 'snoop',
    'quiz_first', 'quiz_10', 'quiz_25', 'quiz_50', 'quiz_99') returning 1)
insert into pepegochi_reset_report select 'PepeGochi / quiz stamps', count(*) from gone;
with gone as (delete from games.passport_secrets s where not games.is_owner(s.user_id) and s.secret_id = 'night_signal' returning 1)
insert into pepegochi_reset_report select 'Night Signal secrets', count(*) from gone;

do $$
declare n bigint;
begin
  if to_regclass('games.pepegochi_post') is not null then
    delete from games.pepegochi_post p where not games.is_owner(p.user_id);
    get diagnostics n = row_count;
    insert into pepegochi_reset_report values ('Frog Post state', n);
  end if;
end $$;

commit;

-- what was removed, and what is left (only the owner's rows should remain)
select what, removed from pepegochi_reset_report
union all select 'LEFT: frogs (owner only)', count(*) from games.pepegochi_owners
union all select 'LEFT: quiz players (owner only)', count(*) from games.quiz_players;
