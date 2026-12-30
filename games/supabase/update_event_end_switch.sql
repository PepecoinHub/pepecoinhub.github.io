-- The new PondOS opens for everybody when the last Pepmas drop closes, 1 January 11:00 UTC (owner, 30 Dec 2026), not at midnight.
-- The chat hears about a new contest game only from then on: before it nobody has the console on their desktop.
-- Safe to run again.
do $$
declare r record;
begin
  for r in select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'gry_ca_host' and p.prosrc like '%2027-01-01 00:00:00+00%' loop
    execute replace(pg_get_functiondef(r.oid), '2027-01-01 00:00:00+00', '2027-01-01 11:00:00+00');
  end loop;
end $$;
