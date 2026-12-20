-- PEP Boy 98 · PEPmas present (owner, 2026-12-20).
-- The present under the tree in a PepeGochi room is opened once per frog life. This file only remembers that it
-- was opened, so PondOS can show the PEP Boy desktop icon on every device of the same Discord account.
-- It awards nothing: no PEP, no Passport stamp, no room item, no score. The game itself is public at /pepboy/.
-- Safe to run more than once.
begin;

do $$
begin
  if to_regclass('games.pepegochi_lives') is null or to_regprocedure('games.discord_identity(uuid)') is null then
    raise exception 'Install PepeGochi v2 and the lobby chat before the PEP Boy present';
  end if;
end $$;

create table if not exists games.pepboy_gifts (
  user_id   uuid not null references auth.users(id) on delete cascade,
  life_id   uuid not null references games.pepegochi_lives(life_id) on delete cascade,
  opened_at timestamptz not null default now(),
  primary key (user_id, life_id)
);
-- Defense in depth: browser roles never touch the table, only the two functions below.
alter table games.pepboy_gifts enable row level security;
revoke all on games.pepboy_gifts from public, anon, authenticated;

-- Opens the present under the caller's own active frog (an egg counts). Repeating it changes nothing.
create or replace function public.gry_pepboy_gift_open(p_life_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null or games.discord_identity(u) is null then raise exception 'Log on with Discord first'; end if;
  if p_life_id is null or not exists (
    select 1 from games.pepegochi_lives l where l.life_id = p_life_id and l.user_id = u and l.status = 'active'
  ) then raise exception 'This present is not under your tree'; end if;
  insert into games.pepboy_gifts(user_id, life_id) values (u, p_life_id) on conflict do nothing;
  return jsonb_build_object('opened', true);
end $$;
revoke all on function public.gry_pepboy_gift_open(uuid) from public, anon, authenticated;
grant execute on function public.gry_pepboy_gift_open(uuid) to authenticated;

-- any: this account opened a present (PondOS shows the icon). opened: the present of this frog life is open.
create or replace function public.gry_pepboy_gift_state(p_life_id uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null then return jsonb_build_object('any', false, 'opened', false); end if;
  return jsonb_build_object(
    'any', exists (select 1 from games.pepboy_gifts g where g.user_id = u),
    'opened', p_life_id is not null and exists (select 1 from games.pepboy_gifts g where g.user_id = u and g.life_id = p_life_id));
end $$;
revoke all on function public.gry_pepboy_gift_state(uuid) from public, anon, authenticated;
grant execute on function public.gry_pepboy_gift_state(uuid) to authenticated;

commit;
