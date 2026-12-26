-- LAN Party challenges tell how it went (owner, 2026-12-26): who took a PEP Boy challenge ([pep:cart:score]) or a Pepe Bros
-- shadow race ([bros:shadow id]) shows up in one line under the message, "4 frens tried, Byl beat it: 9640", and the
-- challenger (Discord players) gets one push the first time it is beaten.
-- Run update_push_haze_tips.sql, update_pepboy_scores.sql and update_pepbros_shadows.sql before this one. Safe to run again.
-- Frens who lost are only counted, never named. The result comes from the player's own console: for fun, never for PEP.
-- One row per message and player; rows go with their chat message (24 hours).
begin;

create table if not exists games.duel_tries (
  msg_id   bigint not null references games.lobby_chat(id) on delete cascade,
  player   text not null,                 -- the Discord account id, or 'g:' and the guest's network
  user_id  uuid,
  nick     text,                          -- null: a guest without a (free, clean) nickname
  verified boolean not null default false,
  result   integer not null,              -- PEP Boy: the best score. Pepe Bros: the best time in ms (a win before a loss)
  won      boolean not null default false,
  tries    integer not null default 1,
  won_at   timestamptz,
  at       timestamptz not null default now(),
  primary key (msg_id, player)
);
-- Browser roles never touch the table, only the two functions below.
alter table games.duel_tries enable row level security;
revoke all on games.duel_tries from public, anon, authenticated;

-- One finished run against a challenge. p_tag: 'pep:7:1234' or 'bros:0123456789ab'. p_value: the score, or the time in ms.
-- Returns the line of that message, or null when there is nothing to note (the message is gone, your own challenge, muted).
create or replace function public.gry_duel_result(p_tag text, p_nick text, p_value integer, p_ms integer, p_stage integer, p_bros integer default 0)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  d jsonb := case when u is null then null else games.discord_identity(u) end;
  ip text := games.client_ip_hash();
  v_nick text := btrim(regexp_replace(coalesce(p_nick, ''), '\s+', ' ', 'g'));
  m games.lobby_chat; s games.pepbros_shadows; p text[]; b text;
  who text; v_won boolean; first_win boolean := false; cart integer; target integer; game text; told text;
  least_ms constant integer[] := array[11800, 9500, 16300, 11200, 9800, 16800, 26100, 26100, 37000, 33700, 33000, 44300, 39000, 38800, 54100];   -- as in gry_pepbros_submit
begin
  p := regexp_match(coalesce(p_tag, ''), '^pep:([0-9]{1,5}):([0-9]{1,6})$');
  b := (regexp_match(coalesce(p_tag, ''), '^bros:([0-9a-f]{12})$'))[1];
  if (p is null and b is null) or p_value is null or p_value < 0 or p_value > 3600000 then raise exception 'No such challenge'; end if;
  if u is null and ip is null then return null; end if;
  if exists (select 1 from games.lobby_mutes x where x.user_id = u and x.until > now())
     or exists (select 1 from games.lobby_ip_mutes x where x.ip_hash = ip and x.until > now()) then return null; end if;

  -- the first message with this challenge that still stands in the chat
  select * into m from games.lobby_chat c
   where c.hidden_at is null and c.created_at > now() - interval '24 hours' and position('[' || p_tag || ']' in c.body) > 0
   order by c.id limit 1;
  if m.id is null then return null; end if;

  if d is not null then
    who := u::text;
    v_nick := coalesce((select pr.nick from games.profiles pr where pr.user_id = u), left(coalesce(nullif(btrim(d->>'name'), ''), 'Discord fren'), 32));
  else
    who := 'g:' || coalesce(ip, u::text);
    if v_nick !~ '^[A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż _.\-]{2,20}$' or games.is_profane(v_nick) or games.is_blocked(v_nick)
       or exists (select 1 from games.profiles pr where pr.nick_key = games.nick_key(v_nick)) then v_nick := null; end if;
  end if;
  -- your own challenge does not count
  if m.user_id = u or (not m.verified and d is null and lower(m.nick) = lower(v_nick)) then return null; end if;

  if p is not null then
    cart := p[1]::integer; target := p[2]::integer;
    if cart < 1 or (cart > 9999 and cart not between 10000 and 10002) then raise exception 'No such challenge'; end if;
    v_won := p_value > target;
    if v_won and (p_value > 999999 or p_ms is null or p_ms < 1000 or p_stage is null or p_stage < 1 or p_stage > 2000
       or p_value > games.pepboy_cap(case when cart > 9999 then cart else (cart - 1) % 6 + 1 end, p_stage)) then
      raise exception 'That score does not add up'; end if;
    game := case cart when 10000 then 'Brick Party' when 10001 then 'Firework Fren' when 10002 then 'The Morning After'
      else (array['Lily Leap', 'Pond Tank', 'Fly Feast', 'Pond Rush', 'Pond Dive', 'Duck Duty'])[(cart - 1) % 6 + 1] end;
    told := 'beat your ' || target || ' in ' || game;
  else
    select * into s from games.pepbros_shadows x where x.id = b;
    if s.id is null or s.user_id = u then return null; end if;
    if p_value < least_ms[s.stage] then raise exception 'That time does not add up'; end if;
    v_won := p_value < s.ms and coalesce(p_bros, 0) >= s.bros and coalesce(p_bros, 0) <= 3;
    told := 'beat your shadow in Pepe Bros';
  end if;

  perform pg_advisory_xact_lock(hashtext('duel:' || m.id));
  -- a flood of new players from one network or account stops here
  if (select count(*) from games.duel_tries t where t.player = who and t.at > now() - interval '10 minutes') >= 40 then return null; end if;
  first_win := v_won and not exists (select 1 from games.duel_tries t where t.msg_id = m.id and t.won);
  insert into games.duel_tries as t (msg_id, player, user_id, nick, verified, result, won, won_at)
  values (m.id, who, case when d is not null then u end, v_nick, d is not null, p_value, v_won, case when v_won then now() end)
  on conflict (msg_id, player) do update
    set tries = least(t.tries + 1, 9999), at = now(),
        nick = case when excluded.won or not t.won then excluded.nick else t.nick end,
        result = case when excluded.won and not t.won then excluded.result
                      when t.won and not excluded.won then t.result
                      when p is not null then greatest(t.result, excluded.result) else least(t.result, excluded.result) end,
        won = t.won or excluded.won, won_at = coalesce(t.won_at, excluded.won_at);

  if first_win then
    begin   -- the chat windows that are open look again; the challenger's phone rings. Neither may stop the result
      perform realtime.send('{}'::jsonb, 'duel', 'lobby-chat', true);
    exception when others then null; end;
    begin
      if m.verified and m.user_id is not null then
        perform games.push_enqueue('challenge_mine', m.user_id, null, coalesce(v_nick, 'A guest') || ' ' || told,
          case when p is not null then p_value || ' pts. ' else to_char((s.ms - p_value) / 1000.0, 'FM9990.00') || ' s faster. ' end || 'Your move, fren!', '/meme/#lan', 'duel-' || m.id);
      end if;
    exception when others then null; end;
  end if;
  return (select x from jsonb_array_elements(public.gry_duel_lines()) x where (x->>'id')::bigint = m.id);
end $$;
revoke all on function public.gry_duel_result(text, text, integer, integer, integer, integer) from public;
grant execute on function public.gry_duel_result(text, text, integer, integer, integer, integer) to anon, authenticated;

-- The lines under the challenges that stand in the chat now: [{id, tag, n, nick, verified, result, by, mine}, ...].
-- n: how many frens tried. nick, result: the best one who beat it (nick null and result set: a guest without a name).
-- by: Pepe Bros, how many ms faster. mine: the challenge is yours. No ids of people, no networks.
create or replace function public.gry_duel_lines() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'tag', g.tag, 'n', a.n, 'nick', w.nick, 'verified', coalesce(w.verified, false), 'result', w.result,
           'by', sh.ms - w.result, 'mine', coalesce(c.user_id = auth.uid(), false)) order by c.id), '[]'::jsonb)
    from games.lobby_chat c
    join (select t.msg_id, count(*) as n from games.duel_tries t group by t.msg_id) a on a.msg_id = c.id
    cross join lateral (select (regexp_match(c.body, '\[((?:pep:[0-9]{1,5}:[0-9]{1,6})|(?:bros:[0-9a-f]{12}))\]'))[1] as tag) g
    left join games.pepbros_shadows sh on g.tag = 'bros:' || sh.id
    left join lateral (select t.nick, t.verified, t.result from games.duel_tries t where t.msg_id = c.id and t.won
                        order by case when g.tag like 'pep:%' then -t.result else t.result end, t.won_at limit 1) w on true
   where c.hidden_at is null and c.created_at > now() - interval '24 hours'
$$;
revoke all on function public.gry_duel_lines() from public;
grant execute on function public.gry_duel_lines() to anon, authenticated;
commit;
