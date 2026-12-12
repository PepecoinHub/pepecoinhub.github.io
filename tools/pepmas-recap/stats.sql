-- Pepmas daily recap: the numbers of one finished day (default: yesterday in Warsaw). Read only.
-- Run in the Supabase SQL editor or through the Supabase connector; paste the JSON into stats.json for render.py.
with p as (select (now() at time zone 'Europe/Warsaw')::date - 1 as d),
days as (
  select g.slot, g.id, g.pool_pep, g.state, g.txid,
         (select count(*) from games.gdrop_entries e where e.drop_id = g.id) frens
  from games.gdrops g, p where g.slot between '2026-12-02' and p.d + 1 and g.state <> 'cancelled'),
y as (select * from days, p where days.slot = p.d)
select jsonb_build_object(
  'day_date', (select d from p),
  'day_no', (select d from p) - date '2026-12-01',
  'frens', (select frens from y),
  'pool', (select pool_pep from y),
  'state', (select state from y),
  'txids', (select coalesce(jsonb_agg(t), '[]') from (select txid t from y where txid is not null union select b.txid from games.gdrop_batches b join y on b.drop_id = y.id where b.txid is not null) x),
  'history', (select jsonb_agg(jsonb_build_object('day', slot, 'frens', frens, 'pool', pool_pep) order by slot) from days, p where slot <= p.d),
  'new_frens', (select count(*) from games.gdrop_entries e join y on e.drop_id = y.id
                 where not exists (select 1 from games.gdrop_entries e2 join games.gdrops g2 on g2.id = e2.drop_id where e2.user_id = e.user_id and g2.slot < y.slot)),
  'back_again', (select count(*) from games.gdrop_entries e join y on e.drop_id = y.id
                 where exists (select 1 from games.gdrop_entries e2 join games.gdrops g2 on g2.id = e2.drop_id where e2.user_id = e.user_id and g2.slot = y.slot - 1)),
  'unique_frens', (select count(distinct e.user_id) from games.gdrop_entries e join games.gdrops g on g.id = e.drop_id, p
                    where g.slot between '2026-12-02' and p.d and g.state <> 'cancelled'),
  'pep_sent_total', (select coalesce(sum(pool_pep), 0) from days, p where slot <= p.d and state = 'paid'),
  'today_pool', (select pool_pep from days, p where slot = p.d + 1),
  'guessers', (select count(distinct user_id) from games.wp_plays, p where (started_at at time zone 'Europe/Warsaw')::date = p.d),
  'curl_matches', (select count(*) from games.curl_matches, p where (created_at at time zone 'Europe/Warsaw')::date = p.d),
  'gochi_adopted', (select count(*) from games.pepegochi_lives, p where (adopted_at at time zone 'Europe/Warsaw')::date = p.d),
  'chat_msgs', (select count(*) from games.lobby_chat, p where (created_at at time zone 'Europe/Warsaw')::date = p.d)
) as recap;
