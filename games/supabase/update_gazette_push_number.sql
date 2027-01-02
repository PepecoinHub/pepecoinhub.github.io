-- The push named the wrong Gazette (owner, 2 Jan 2027): "No. 22 is out" while the page said #21. It took the row number minus the
-- leaflets, but drafts that were deleted and leaflets that stayed drafts leave holes. Now it counts like the page does
-- (gzIssues in 22-gazette-app-letters.js): every published issue after No. 16, without the leaflets. Safe to run again.
begin;
do $do$
declare f text; d text; n text; v text;
begin
  foreach f in array array['games.push_on_gazette()', 'games.gazette_push_due()'] loop
    d := pg_get_functiondef(f::regprocedure); v := case when f like '%on_gazette%' then 'new' else 'r' end;
    n := replace(d, 'select ' || v || '.num - count(*) into shown from games.gazette_issues g where g.num < ' || v || '.num and coalesce(g.edition, '''') ~* ''pepmas leaflet'';',
      'select 16 + count(*) into shown from games.gazette_issues g where g.num > 16 and g.num <= ' || v || '.num and g.published_at is not null'
      || ' and g.published_at <= now() + interval ''5 minutes'' and coalesce(g.edition, '''') !~* ''pepmas leaflet'';');
    if n = d then
      if position('16 + count(*) into shown' in d) > 0 then continue; end if;
      raise exception '% looks different than expected; nothing changed.', f;
    end if;
    execute n;
  end loop;
end $do$;
commit;
