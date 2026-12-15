-- Daily payment-check limit per sender: 200 -> 2000 (owner, 2026-12-15). An active tipper reached 193 checks in 24 h
-- (80 tips); past 200 tips still went out but stopped confirming in chat. The per-tip guard (one check every 15 s,
-- 120 per tip) stays. Applied live as migration haze_daily_check_limit_2000. Safe to run again.
do $do$
declare f text; d text; n text;
begin
  foreach f in array array['public.haze_tip_context(uuid,uuid,text)','public.haze_group_context(uuid,uuid,text)','public.haze_coin_tip_context(uuid,uuid,text,text)'] loop
    d := pg_get_functiondef(f::regprocedure);
    if position('>=2000 then' in d) > 0 then continue; end if;
    n := replace(d, $q$created_at>clock_timestamp()-interval '24 hours')>=200 then$q$, $q$created_at>clock_timestamp()-interval '24 hours')>=2000 then$q$);
    if n = d then raise exception '% did not match the expected limit line; nothing changed', f; end if;
    execute n;
  end loop;
end $do$;
