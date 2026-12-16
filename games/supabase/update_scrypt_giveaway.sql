-- Scrypt Family Giveaway (owner + chromatic, 2026-12-15): free ebooks of "Dogecoin Tricks" for the whole Scrypt family.
--
-- How it works
--  * pepecoinhub.com/scrypt: no login. The page runs Cloudflare Turnstile and POSTs to the edge function scrypt-enter,
--    which checks the token and calls public.scrypt_enter_server() with the visitor's IP (service role only).
--  * One entry per contact (email / X / Reddit / Discord). At most 3 entries per network (mobile networks share IPs).
--  * Referrals: every entry gets a code. An entry made through someone's link gives THAT person +1 ticket, up to +5.
--    No chains: only the direct referrer gets the ticket. No ticket when the new entry comes from the referrer's network,
--    or from a network another of their referrals already used. The owner checks clusters before the draw (scrypt_review).
--  * Pepmas bonus: frens who joined a Pepmas drop (logged in on PondOS) can opt in to a separate 1-book pool
--    (public.gry_scrypt_pepmas_enter).
--  * The coin is only for the leaderboard (public.scrypt_stats); it never changes the odds.
--  * Entries open 18 Dec 00:00 UTC and close 24 Dec 23:59:59 UTC (games.scrypt_settings).
--
-- Run once in the Supabase SQL editor. Safe to run again.
begin;

create table if not exists games.scrypt_settings(
  id boolean primary key default true check (id),
  opens_at timestamptz not null default '2026-12-18 00:00:00+00',
  closes_at timestamptz not null default '2026-12-25 00:00:00+00',
  max_per_network int not null default 3,
  max_ref_tickets int not null default 5
);
insert into games.scrypt_settings(id) values (true) on conflict do nothing;

create table if not exists games.scrypt_entries(
  id bigserial primary key,
  created_at timestamptz not null default now(),
  pool text not null default 'main' check (pool in ('main', 'pepmas')),
  code text not null unique,                                   -- referral code, public
  coin text not null check (coin in ('LTC','DOGE','PEP','BELLS','LKY','JKC','DINGO','SHIC','Other')),
  answer text not null check (char_length(answer) between 3 and 280),
  display_name text not null check (char_length(display_name) between 1 and 32),
  contact_kind text not null check (contact_kind in ('Email','X','Reddit','Discord')),
  contact text not null check (char_length(contact) between 2 and 100),
  contact_key text not null,                                    -- normalised contact, for duplicates
  ip_hash text,
  user_id uuid,                                                 -- PondOS login (Pepmas pool only)
  ref_by bigint references games.scrypt_entries(id) on delete set null,
  ref_counts boolean not null default false,                    -- gives ref_by a ticket
  removed boolean not null default false,
  removed_note text
);
create unique index if not exists scrypt_entries_contact on games.scrypt_entries(pool, contact_kind, contact_key);
create unique index if not exists scrypt_entries_user on games.scrypt_entries(pool, user_id) where user_id is not null;
create index if not exists scrypt_entries_ip on games.scrypt_entries(ip_hash);
create index if not exists scrypt_entries_ref on games.scrypt_entries(ref_by);
alter table games.scrypt_entries enable row level security;
alter table games.scrypt_settings enable row level security;
revoke all on games.scrypt_entries, games.scrypt_settings from public, anon, authenticated;

create or replace function games.scrypt_contact_key(k text, c text) returns text
language sql immutable set search_path = '' as $$
  select case
    when k = 'Email' then lower(btrim(c))
    else lower(regexp_replace(btrim(c), '^(https?://)?(www\.)?(x\.com/|twitter\.com/|reddit\.com/u(ser)?/|u/|@)', '', 'i'))
  end
$$;

create or replace function games.scrypt_clean(t text, n int) returns text
language sql immutable set search_path = '' as $$
  select left(btrim(regexp_replace(coalesce(t, ''), '[\r\n\t<>]+', ' ', 'g')), n)
$$;

create or replace function games.scrypt_tickets(e games.scrypt_entries) returns int
language sql stable security definer set search_path = '' as $$
  select 1 + least((select max_ref_tickets from games.scrypt_settings where id),
    (select count(*)::int from games.scrypt_entries r where r.ref_by = e.id and r.ref_counts and not r.removed))
$$;

-- Called only by the edge function scrypt-enter (service role), after Cloudflare said "human".
create or replace function public.scrypt_enter_server(p jsonb, p_ip text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s games.scrypt_settings; ip text; k text; c text; ck text; v_coin text; ans text; nm text; refc text;
  ref games.scrypt_entries; refok boolean := false; v_code text; e games.scrypt_entries; n int;
begin
  select * into s from games.scrypt_settings where id;
  if now() < s.opens_at then raise exception 'Entries are not open yet. Check back soon!'; end if;
  if now() >= s.closes_at then raise exception 'Entries are closed. Good luck in the draw!'; end if;
  ip := case when coalesce(p_ip, '') = '' then null
        else encode(sha256(convert_to((select host_code_salt from games.config where id = 1) || '|ip|' || p_ip, 'UTF8')), 'hex') end;
  if ip is null then raise exception 'Entering needs a normal connection. Try again.'; end if;

  v_coin := coalesce(p->>'coin', '');
  if v_coin not in ('LTC','DOGE','PEP','BELLS','LKY','JKC','DINGO','SHIC','Other') then raise exception 'Pick your favorite Scrypt coin.'; end if;
  ans := games.scrypt_clean(p->>'answer', 280);
  if char_length(ans) < 3 then raise exception 'Tell us why, in a sentence or two.'; end if;
  nm := games.scrypt_clean(p->>'name', 32);
  if nm = '' then raise exception 'Pick a display name.'; end if;
  k := coalesce(p->>'kind', '');
  if k not in ('Email','X','Reddit','Discord') then raise exception 'Pick where we can find you.'; end if;
  c := games.scrypt_clean(p->>'contact', 100);
  if k = 'Email' and c !~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' then raise exception 'That email does not look right.'; end if;
  if k <> 'Email' and char_length(c) < 2 then raise exception 'Add your handle so we can find you.'; end if;
  ck := games.scrypt_contact_key(k, c);

  if exists (select 1 from games.scrypt_entries x where x.pool = 'main' and x.contact_kind = k and x.contact_key = ck) then
    raise exception 'This contact is already entered. One entry per person.'; end if;
  select count(*) into n from games.scrypt_entries x where x.pool = 'main' and x.ip_hash = ip and not x.removed;
  if n >= s.max_per_network then raise exception 'This network already has % entries. One entry per person.', s.max_per_network; end if;

  refc := nullif(btrim(coalesce(p->>'ref', '')), '');
  if refc is not null then
    select * into ref from games.scrypt_entries x where x.code = refc and x.pool = 'main' and not x.removed;
    if ref.id is not null then
      refok := ref.ip_hash is distinct from ip
        and not exists (select 1 from games.scrypt_entries r where r.ref_by = ref.id and r.ref_counts and r.ip_hash = ip)
        and (select count(*) from games.scrypt_entries r where r.ref_by = ref.id and r.ref_counts and not r.removed) < s.max_ref_tickets;
    end if;
  end if;

  loop
    v_code := substr(replace(gen_random_uuid()::text, '-', ''), 1, 7);
    exit when not exists (select 1 from games.scrypt_entries x where x.code = v_code);
  end loop;
  insert into games.scrypt_entries(pool, code, coin, answer, display_name, contact_kind, contact, contact_key, ip_hash, ref_by, ref_counts)
  values ('main', v_code, v_coin, ans, nm, k, c, ck, ip, ref.id, refok) returning * into e;
  return jsonb_build_object('ok', true, 'code', e.code, 'tickets', 1, 'referred', ref.id is not null, 'ref_counts', refok);
end $$;

-- "How many tickets do I have?" by referral code. Returns only numbers, nothing personal.
create or replace function public.scrypt_my(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('tickets', games.scrypt_tickets(e),
           'referrals', (select count(*) from games.scrypt_entries r where r.ref_by = e.id and r.ref_counts and not r.removed))
         from games.scrypt_entries e where e.code = btrim(coalesce(p_code, '')) and e.pool = 'main' and not e.removed),
         jsonb_build_object('tickets', 0))
$$;

-- Leaderboard: entries per coin (main pool), and totals. Public.
create or replace function public.scrypt_stats() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'entries', (select count(*) from games.scrypt_entries where pool = 'main' and not removed),
    'pepmas', (select count(*) from games.scrypt_entries where pool = 'pepmas' and not removed),
    'coins', coalesce((select jsonb_object_agg(coin, n) from (
        select coin, count(*) n from games.scrypt_entries where pool = 'main' and not removed group by coin) t), '{}'::jsonb),
    'opens_at', (select opens_at from games.scrypt_settings where id),
    'closes_at', (select closes_at from games.scrypt_settings where id))
$$;

-- Pepmas bonus pool: a fren who joined a Pepmas drop (from 18 Dec) ticks the box in the drop window.
create or replace function public.gry_scrypt_pepmas_enter(p_kind text, p_contact text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); s games.scrypt_settings; k text := coalesce(p_kind, ''); c text; ck text; nm text; v_code text;
begin
  if u is null then raise exception 'Sign in first (as a guest or with Discord).'; end if;
  select * into s from games.scrypt_settings where id;
  if now() < s.opens_at then raise exception 'The book giveaway is not open yet.'; end if;
  if now() >= s.closes_at then raise exception 'The book giveaway is closed.'; end if;
  -- any drop still open when the giveaway started counts (16 Dec: 15 frens joined that day's drop before the launch)
  if not exists (select 1 from games.gdrop_entries e join games.gdrops d on d.id = e.drop_id
                 where e.user_id = u and d.closes_at > s.opens_at) then
    raise exception 'Join today''s Pepmas drop first, then tick the box.'; end if;
  if exists (select 1 from games.scrypt_entries x where x.pool = 'pepmas' and x.user_id = u) then
    return jsonb_build_object('ok', true, 'already', true); end if;
  if k not in ('Email','X','Reddit','Discord') then raise exception 'Pick where we can find you if you win.'; end if;
  c := games.scrypt_clean(p_contact, 100);
  if k = 'Email' and c !~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' then raise exception 'That email does not look right.'; end if;
  if char_length(c) < 2 then raise exception 'Add your handle so we can find you.'; end if;
  ck := games.scrypt_contact_key(k, c);
  if exists (select 1 from games.scrypt_entries x where x.pool = 'pepmas' and x.contact_kind = k and x.contact_key = ck) then
    raise exception 'This contact is already in the book draw.'; end if;
  nm := coalesce(nullif((select p.nick from games.profiles p where p.user_id = u), ''), 'Fren');
  loop
    v_code := substr(replace(gen_random_uuid()::text, '-', ''), 1, 7);
    exit when not exists (select 1 from games.scrypt_entries x where x.code = v_code);
  end loop;
  insert into games.scrypt_entries(pool, code, coin, answer, display_name, contact_kind, contact, contact_key, ip_hash, user_id)
  values ('pepmas', v_code, 'PEP', 'Pepmas drop fren', left(nm, 32), k, c, ck, games.client_ip_hash(), u);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.gry_scrypt_pepmas_state() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'open', now() >= s.opens_at and now() < s.closes_at,
    'closes_at', s.closes_at,
    'entered', exists (select 1 from games.scrypt_entries x where x.pool = 'pepmas' and x.user_id = auth.uid()))
  from games.scrypt_settings s where s.id
$$;

-- Owner only (SQL editor): every entry with its tickets and flags, for the check before the draw and for chromatic.
create or replace view games.scrypt_review as
  select e.id, e.pool, e.created_at, e.display_name, e.coin, e.answer, e.contact_kind, e.contact, e.code,
    games.scrypt_tickets(e) as tickets, r.code as referred_by, e.ref_counts, e.removed, e.removed_note,
    (select count(*) from games.scrypt_entries x where x.ip_hash = e.ip_hash and x.pool = e.pool) as same_network,
    left(e.ip_hash, 8) as network
  from games.scrypt_entries e left join games.scrypt_entries r on r.id = e.ref_by;
revoke all on games.scrypt_review from public, anon, authenticated;

revoke all on function public.scrypt_enter_server(jsonb, text) from public, anon, authenticated;
grant execute on function public.scrypt_enter_server(jsonb, text) to service_role;
grant execute on function public.scrypt_my(text), public.scrypt_stats() to anon, authenticated;
grant execute on function public.gry_scrypt_pepmas_enter(text, text), public.gry_scrypt_pepmas_state() to anon, authenticated;
revoke all on function games.scrypt_tickets(games.scrypt_entries) from public, anon, authenticated;

commit;
