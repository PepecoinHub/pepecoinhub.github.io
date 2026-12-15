-- Scrypt Family Giveaway: build tickets.json when entries close (run in the SQL editor, copy the one cell it returns
-- into docs/scrypt/tickets.json and publish it BEFORE the draw block is mined).
-- Entries removed by the owner (removed = true) are left out. Entry numbers follow the order of entry, per pool.
-- Set the draw block height and the number of copies on the lines marked >>>.
with e as (
  select x.*, row_number() over (partition by x.pool order by x.created_at, x.id) as entry_no,
         games.scrypt_tickets(x) as tix
  from games.scrypt_entries x where not x.removed
), t as (
  select e.pool, e.entry_no, e.display_name, g.k,
         row_number() over (partition by e.pool order by e.entry_no, g.k) as n
  from e cross join lateral generate_series(1, case when e.pool = 'main' then e.tix else 1 end) as g(k)
)
select jsonb_build_object(
  'block_height', 0,                                   -- >>> the announced Pepecoin block height
  'pools', jsonb_build_object(
    'main',   jsonb_build_object('copies', 16,         -- >>> books in the main draw
                'tickets', coalesce((select jsonb_agg(jsonb_build_object('n', n, 'entry', entry_no, 'name', display_name) order by n) from t where pool = 'main'), '[]')),
    'pepmas', jsonb_build_object('copies', 1,          -- >>> books for Pepmas drop frens
                'tickets', coalesce((select jsonb_agg(jsonb_build_object('n', n, 'entry', entry_no, 'name', display_name) order by n) from t where pool = 'pepmas'), '[]'))
  )) as tickets_json;
