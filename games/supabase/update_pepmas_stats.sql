-- Pepmas counter: public totals of the December drops (owner, 2026-12-02).
-- Builds on update_pepmas_drops.sql (already live). Read only, nothing changes in the drops.
--
-- gry_pepmas_stats() is open to everyone (also not signed in) and gives:
--  * the event total from the schedule (2 to 31 December), how many PEP were already sent (confirmed on chain),
--    how many frens joined (distinct players) and how many entries there were in all,
--  * one row per day: pool, frens in, state (soon / open / paying / paid / empty / cancelled), PEP sent and the
--    transaction ids of the payouts, so anyone can check every payout on pepeblocks.
-- No addresses, nicks or networks: only counts and transaction ids, which are public on the chain anyway.
--
-- Run once in the Supabase SQL editor. Safe to run again.
begin;

create or replace function public.gry_pepmas_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare first_day date := date '2026-12-02'; last_day date := date '2026-12-31';
  today date := (now() at time zone 'Europe/Warsaw')::date; days jsonb;
begin
  with sc as (
    select s.slot, s.pool_pep from games.gdrop_schedule s where s.slot between first_day and last_day
  ), dr as (
    select g.* from games.gdrops g where g.slot between first_day and last_day and g.state <> 'cancelled'
  ), sent as (
    -- PEP that left the host wallet: confirmed batches, or the whole pool when the drop was marked paid in one go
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

revoke all on function public.gry_pepmas_stats() from public;
grant execute on function public.gry_pepmas_stats() to anon, authenticated;

commit;

-- Check:  select public.gry_pepmas_stats();
