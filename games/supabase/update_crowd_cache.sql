-- Crowd mode (2026-12-11): cheaper answers when many frens are on the site at once. Safe to run again.
--
-- 1. gry_pepmas_stats: the same answer for everybody, but it sums every Pepmas entry and payout on each call.
--    Now it is worked out at most once every 15 seconds and kept in games.rpc_cache; everyone else reads that copy.
--    When the copy is old and several pages ask at the same moment, one of them works it out (advisory lock) and the
--    others get the previous copy instead of waiting.
-- 2. games.lobby_seen gets an index on seen_at: the "online" count in every chat call reads it.

create table if not exists games.rpc_cache (
  key text primary key,
  at timestamptz not null,
  val jsonb not null
);
alter table games.rpc_cache enable row level security;   -- no policies: only the functions below
revoke all on games.rpc_cache from public, anon, authenticated;

create index if not exists lobby_seen_seen_at on games.lobby_seen (seen_at);

-- the old body of gry_pepmas_stats, unchanged, under a private name
create or replace function games.pepmas_stats_compute() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare first_day date := date '2026-12-02'; last_day date := date '2026-12-31';
  today date := (now() at time zone 'Europe/Warsaw')::date; days jsonb;
begin
  with sc as (
    select s.slot, s.pool_pep from games.gdrop_schedule s where s.slot between first_day and last_day
  ), dr as (
    select g.* from games.gdrops g where g.slot between first_day and last_day and g.state <> 'cancelled'
  ), sent as (
    select d.id,
      case when d.state = 'paid' and d.locked_at is null then d.pool_pep
           else coalesce((select sum(e.share_atomic) from games.gdrop_entries e join games.gdrop_batches b
                            on b.drop_id = e.drop_id and b.batch = e.batch and b.confirmed_at is not null
                           where e.drop_id = d.id), 0) / 100000000 end as pep,
      array_remove(array[d.txid] || coalesce((select array_agg(b.txid order by b.batch) from games.gdrop_batches b
                                               where b.drop_id = d.id and b.txid is not null), '{}'), null) as txids
    from dr d
  )
  select jsonb_agg(jsonb_build_object(
      'day', sc.slot, 'pool', sc.pool_pep,
      'frens', coalesce((select count(*) from games.gdrop_entries e where e.drop_id = d.id), 0),
      'state', case when d.id is null then (case when sc.slot < today then 'none' else 'soon' end) else games.gdrop_phase(d) end,
      'sent', coalesce(round(s.pep, 2), 0),
      'txids', coalesce((select jsonb_agg(distinct t) from unnest(s.txids) t), '[]'::jsonb))
    order by sc.slot) into days
  from sc left join dr d on d.slot = sc.slot left join sent s on s.id = d.id;

  return jsonb_build_object(
    'first', first_day, 'last', last_day, 'today', today,
    'total', (select coalesce(sum(pool_pep), 0) from games.gdrop_schedule where slot between first_day and last_day),
    'sent', (select coalesce(sum((x->>'sent')::numeric), 0) from jsonb_array_elements(coalesce(days, '[]')) x),
    'frens', (select count(distinct e.user_id) from games.gdrop_entries e join games.gdrops g on g.id = e.drop_id
               where g.slot between first_day and last_day and g.state <> 'cancelled'),
    'entries', (select count(*) from games.gdrop_entries e join games.gdrops g on g.id = e.drop_id
                 where g.slot between first_day and last_day and g.state <> 'cancelled'),
    'days', coalesce(days, '[]'::jsonb));
end $$;
revoke all on function games.pepmas_stats_compute() from public, anon, authenticated;

-- volatile: it may write the cache (PostgREST runs stable functions read-only)
create or replace function public.gry_pepmas_stats() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare c games.rpc_cache; v jsonb;
begin
  select * into c from games.rpc_cache where key = 'pepmas_stats';
  if found and c.at > now() - interval '15 seconds' then return c.val; end if;
  -- old or missing: one caller works it out, the others take the old copy (if there is one)
  if not pg_try_advisory_xact_lock(hashtext('rpc_cache:pepmas_stats')) and c.val is not null then return c.val; end if;
  v := games.pepmas_stats_compute();
  insert into games.rpc_cache(key, at, val) values ('pepmas_stats', now(), v)
  on conflict (key) do update set at = excluded.at, val = excluded.val;
  return v;
end $$;
grant execute on function public.gry_pepmas_stats() to anon, authenticated;

-- 3. The LAN Party doorbell rings once per new message for every open chat, and Realtime counts every delivered
--    ring (free plan: 100 a second). Under 100 frens online nothing changes: one ring per message. From 100 online
--    it rings at most every N seconds, N = online / 100: 300 → every 3 s, 500 → every 5 s (about 100 rings a second).
--    A skipped ring loses nothing: the next one carries a newer message id and the chat loads everything after the
--    last message it has; open chats also check on their own (crowd mode in meme.js).
alter table games.config add column if not exists lobby_ring_at timestamptz;
create or replace function games.lobby_chat_ring() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if tg_op = 'INSERT' then
    select count(*) into n from games.lobby_seen where seen_at > now() - interval '90 seconds';
    if n >= 100 then
      update games.config set lobby_ring_at = now()
       where id = 1 and (lobby_ring_at is null or lobby_ring_at <= now() - make_interval(secs => n / 100.0));
      if not found then return null; end if;
    end if;
    perform realtime.send(jsonb_build_object('id', new.id), 'new', 'lobby-chat', true);
  else
    perform realtime.send('{}'::jsonb, 'hidden', 'lobby-chat', true);
  end if;
  return null;
exception when others then
  return null;   -- a Realtime hiccup must never stop a chat message from being saved
end $$;
revoke all on function games.lobby_chat_ring() from public, anon, authenticated;
