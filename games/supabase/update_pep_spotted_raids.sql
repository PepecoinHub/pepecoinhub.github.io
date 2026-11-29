-- PEP SPOTTED, stage 1 (owner, 29 Nov 2026): raids.
-- Run ONCE in Supabase → SQL Editor (New query → paste everything → Run), AFTER update_pep_spotted.sql.
-- Safe to run again, keeps all data.
--
--  • "I raided ✅": a signed-in fren (Discord or guest) says "I was there" on a find. One click per fren per find,
--    only while the find is fresh (24 hours after it was pinned, same window as the tips), not on your own find.
--    Every find shows how many frens raided it. Later stamps (Raid Leader, Raid Regular) can count these rows.
--  • NEW RAID alert: gry_spotted_latest() tells the desktop the newest find of the last 24 hours (public, tiny),
--    so PondOS can put a red RAID badge on the PEP Spotted icon and show one balloon.
begin;

create table if not exists games.pep_spotted_raids (
  spot_id    bigint not null references games.pep_spotted(id) on delete cascade,
  user_id    uuid   not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (spot_id, user_id)
);
create index if not exists pep_spotted_raids_user on games.pep_spotted_raids (user_id, created_at desc);
alter table games.pep_spotted_raids enable row level security;   -- no policies: only through the functions below
revoke all on games.pep_spotted_raids from public, anon, authenticated;

-- one find as the page sees it (no ip, no url_key); now with the raid count and "did I raid it"
create or replace function games.spotted_row(s games.pep_spotted, me uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', s.id, 'user_id', s.user_id, 'nick', s.nick, 'url', s.url, 'host', s.host, 'kind', s.kind,
    'note', s.note, 'at', s.created_at, 'featured', s.featured_at is not null, 'mine', s.user_id = me,
    'chat_id', s.chat_id,
    'tip_until', (select c.created_at + interval '24 hours' from games.lobby_chat c
                  where c.id = s.chat_id and c.hidden_at is null and c.created_at > now() - interval '24 hours'),
    'tips', (select count(*) from games.haze_tips t where t.message_id = s.chat_id and t.confirmed_at is not null),
    'raid_until', case when s.created_at > now() - interval '24 hours' then s.created_at + interval '24 hours' end,
    'raids', (select count(*) from games.pep_spotted_raids r where r.spot_id = s.id),
    'raided', me is not null and exists (select 1 from games.pep_spotted_raids r where r.spot_id = s.id and r.user_id = me))
$$;

-- "I raided ✅"
create or replace function public.gry_spotted_raid(p_id bigint) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); s games.pep_spotted;
begin
  if me is null then raise exception 'Log on first, fren (Discord or guest).'; end if;
  select * into s from games.pep_spotted where id = p_id and hidden_at is null;
  if not found then raise exception 'That find is gone.'; end if;
  if s.user_id = me then raise exception 'That is your own find. Your frens do the raiding. 😉'; end if;
  if s.created_at <= now() - interval '24 hours' then raise exception 'This raid is over (24 hours). Catch the next one!'; end if;
  insert into games.pep_spotted_raids (spot_id, user_id) values (p_id, me) on conflict do nothing;
  return jsonb_build_object('raids', (select count(*) from games.pep_spotted_raids where spot_id = p_id), 'raided', true);
end $$;

-- the newest find of the last 24 hours, for the red RAID badge on the desktop
create or replace function public.gry_spotted_latest() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('id', s.id, 'nick', s.nick, 'kind', s.kind, 'at', s.created_at,
      'live', (select count(*) from games.pep_spotted x where x.hidden_at is null and x.created_at > now() - interval '24 hours'))
    from games.pep_spotted s where s.hidden_at is null and s.created_at > now() - interval '24 hours'
    order by s.created_at desc limit 1), '{}'::jsonb)
$$;

revoke all on function public.gry_spotted_raid(bigint), public.gry_spotted_latest() from public;
grant execute on function public.gry_spotted_raid(bigint) to authenticated;
grant execute on function public.gry_spotted_latest() to anon, authenticated;

commit;
