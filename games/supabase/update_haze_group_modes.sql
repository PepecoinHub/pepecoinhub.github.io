-- HAZE GROUP TIPS: modes that make sense (owner, 30 Nov 2026)
-- Run ONCE in Supabase → SQL Editor (New query → paste everything → Run). Safe to run again.
--
--  • "Away / offline frens" is retired: new drops of that kind are refused (one already paid stays in history).
--  • Games (Timed airdrop, Trivia round, Say the word) no longer freeze a guest list when they start.
--    Any Discord fren with a linked Haze wallet who shows up DURING the round can join or answer
--    (not the host, not a muted fren). Rounds started before this file keep their old list until they end.
--  • The drops list tells a fren why they cannot join (why_not), instead of only "Not eligible".
--
-- How: the three live functions are patched in place (small text replacements), so nothing else in them
-- changes. Every replacement must match once; if a function looks different, the whole file stops and changes nothing.
begin;

do $mig$
declare
  f text; d text; step text;
  edits text[][] := array[
    -- 1. creating a drop: no more "offline"; games always use every linked fren (checked again when they join)
    ['public.gry_haze_group_create(jsonb)',
     $a$if md not in ('all','online','offline','random','selected','airdrop','trivia','word')$a$,
     $b$if md='offline' then raise exception 'Away / offline drops were retired. Pick another mode.';end if;
 if md not in ('all','online','random','selected','airdrop','trivia','word')$b$],
    ['public.gry_haze_group_create(jsonb)',
     $a$if md in ('all','selected') then aud:='all';elsif md in ('online','offline') then aud:=md;end if;$a$,
     $b$if md in ('all','selected','airdrop','trivia','word') then aud:='all';elsif md in ('online','offline') then aud:=md;end if;$b$],
    -- 2. joining: a round for "all" checks the fren now (Discord, linked wallet, not muted, not the host: above);
    --    an older round keeps its frozen list
    ['games.haze_group_entry(uuid,uuid,boolean)',
     $a$if not exists(select 1 from games.haze_group_eligible where group_id=p_id and user_id=p_user) then return false;end if;$a$,
     $b$if g.audience<>'all' and not exists(select 1 from games.haze_group_eligible where group_id=p_id and user_id=p_user) then return false;end if;$b$],
    -- 3. the list: the same rule, plus the reason when the answer is no
    ['public.gry_haze_groups()',
     $a$'eligible',exists(select 1 from games.haze_group_eligible e where e.group_id=g.id and e.user_id=u),$a$,
     $b$'eligible',g.owner<>u and games.discord_identity(u) is not null and exists(select 1 from games.haze_links l where l.user_id=u and l.address is not null)
   and not exists(select 1 from games.lobby_mutes m where m.user_id=u and m.until>clock_timestamp())
   and (g.audience='all' or exists(select 1 from games.haze_group_eligible e where e.group_id=g.id and e.user_id=u)),
 'why_not',case when g.owner=u then 'Your own drop' when games.discord_identity(u) is null then 'Log on with Discord to join'
   when not exists(select 1 from games.haze_links l where l.user_id=u and l.address is not null) then 'Link Haze to join'
   when exists(select 1 from games.lobby_mutes m where m.user_id=u and m.until>clock_timestamp()) then 'Muted for now'
   when g.audience<>'all' and not exists(select 1 from games.haze_group_eligible e where e.group_id=g.id and e.user_id=u)
     then 'Only for frens who were here when it started' else null end,$b$]
  ];
begin
  for i in 1 .. array_length(edits, 1) loop
    f := edits[i][1]; step := 'edit ' || i || ' in ' || f;
    d := pg_get_functiondef(f::regprocedure);
    if strpos(d, edits[i][3]) > 0 then continue; end if;                      -- already done (file run twice)
    if (length(d) - length(replace(d, edits[i][2], ''))) / greatest(length(edits[i][2]), 1) <> 1 then
      raise exception 'update_haze_group_modes.sql: % did not find its text exactly once. Nothing was changed.', step;
    end if;
    execute replace(d, edits[i][2], edits[i][3]);
  end loop;
end $mig$;

commit;
