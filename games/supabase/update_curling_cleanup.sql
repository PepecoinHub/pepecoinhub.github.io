-- POND CURLING: tidy pond (owner, 9 Dec 2026).
--   1. "My matches" shows the challenges and matches still running, plus the last 30 PLAYED matches
--      (completed, walkovers included). Expired and cancelled challenges no longer fill the list.
--   2. Seven days after a match ends, its rounds, shots and "seen" marks are deleted. The match itself stays
--      (score, winner, final board), so the list and the record (games.curl_stats) do not change; only the
--      replay of that match is gone.
-- The clean-up runs at most once an hour, from games.curl_expire(), which every visit to POND CURLING calls
-- anyway: no cron, no extension.
--
-- Run once in the Supabase SQL editor. Safe to run again. The first clean-up happens on the next visit.

create table if not exists games.curl_housekeeping (
  id int primary key default 1 check (id = 1),
  last_run timestamptz not null default 'epoch'
);
alter table games.curl_housekeeping enable row level security;
revoke all on games.curl_housekeeping from public, anon, authenticated;
insert into games.curl_housekeeping (id) values (1) on conflict (id) do nothing;

-- delete rounds, shots and seen marks of matches that ended more than 7 days ago (at most once an hour)
create or replace function games.curl_cleanup() returns void language plpgsql security definer set search_path = '' as $$
declare old uuid[];
begin
  update games.curl_housekeeping set last_run = now() where id = 1 and last_run < now() - interval '1 hour';
  if not found then return; end if;
  select coalesce(array_agg(id), '{}') into old from games.curl_matches
   where status in ('completed', 'expired', 'cancelled') and coalesce(completed_at, created_at) < now() - interval '7 days';
  if cardinality(old) = 0 then return; end if;
  delete from games.curl_rounds where match_id = any(old);
  delete from games.curl_shots  where match_id = any(old);
  delete from games.curl_seen   where match_id = any(old);
end $$;
revoke all on function games.curl_cleanup() from public, anon, authenticated;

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
  perform games.curl_cleanup();
end $$;

-- your matches: your turn first, then waiting, then the last 30 played (newest first); plus your record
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
      from ((select * from games.curl_matches where (creator = u or opponent = u) and status in ('playing', 'open'))
            union all
            (select * from games.curl_matches where (creator = u or opponent = u) and status = 'completed'
              order by completed_at desc limit 30)) m), '[]'::jsonb));
end $$;
revoke all on function public.gry_curl_my() from public, anon;
grant execute on function public.gry_curl_my() to authenticated;
