-- PEP SPOTTED, stage 3 (owner, 2 Dec 2026): a guest's PEP address on a live find is clickable, so frens can tip
-- the finder through Haze, not only by copying the address into another wallet.
-- Run ONCE in Supabase → SQL Editor (New query → paste everything → Run), AFTER update_pep_spotted_guests.sql.
-- Safe to run again, keeps all data.
--
--  • New: gry_haze_tip_spotted(find id, amount, reaction, note). The same rules as every Haze tip (Discord sign-in,
--    linked Haze wallet, 20 tips an hour, 10 seconds apart, no mute, clean note) plus: the find is live, not taken
--    down, at most 7 days old, has a tip address, and is not your own. The address is read from the find on the
--    server, never from the page.
--  • The guest's account is the tip's recipient (guests sign in anonymously, so they have one) and the find's id is
--    kept in haze_tips.spotted_id. The payment is checked and confirmed by the unchanged haze-wallet Edge Function
--    (haze_tip_context / haze_tip_confirm), exactly like a chat tip or a Frog Post. Nothing about how money is
--    verified changes.
--  • The find's "💚 N tips" counter now counts these tips too.
begin;

alter table games.haze_tips add column if not exists spotted_id bigint references games.pep_spotted(id) on delete set null;
create index if not exists haze_tip_spotted on games.haze_tips (spotted_id) where spotted_id is not null;

create or replace function public.gry_haze_tip_spotted(p_spot bigint, p_amount text, p_reaction text, p_note text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := games.haze_require_user(); s games.haze_links; sp games.pep_spotted; t games.haze_tips;
        n text := trim(coalesce(p_note, ''));
begin
  perform 1 from auth.users where id = u for no key update;
  if p_amount !~ '^[1-9][0-9]{0,13}$' or p_amount::numeric not between 100000000 and 10000000000000 then raise exception 'Choose between 1 and 100000 native PEP.'; end if;
  if p_reaction not in ('heart', 'applause', 'rocket') or length(n) > 160 or n ~ '[[:cntrl:]]' or n ~* '(https?://|www\.|discord\.gg)' then raise exception 'Choose a reaction and a short plain-text note.'; end if;
  if games.is_profane(n) or games.is_blocked(n) then raise exception 'Please choose a different note.'; end if;
  if exists (select 1 from games.lobby_mutes where user_id = u and until > clock_timestamp()) then raise exception 'Tipping is unavailable while muted.'; end if;
  if (select count(*) from games.haze_tips where sender = u and created_at > clock_timestamp() - interval '1 hour') >= 20 then raise exception 'Tip limit reached. Try again later.'; end if;
  if exists (select 1 from games.haze_tips where sender = u and created_at > clock_timestamp() - interval '10 seconds') then raise exception 'Wait 10 seconds before starting another tip.'; end if;
  select * into sp from games.pep_spotted where id = p_spot;
  if not found or sp.hidden_at is not null or sp.status <> 'live' or sp.tip_address is null then raise exception 'This find has no tip address.'; end if;
  if sp.created_at < clock_timestamp() - interval '7 days' then raise exception 'Tips for this find are closed.'; end if;
  if sp.user_id = u then raise exception 'You cannot tip your own find.'; end if;
  if sp.tip_address !~ '^P[1-9A-HJ-NP-Za-km-z]{33}$' then raise exception 'Haze cannot send to this address. Copy it and use any wallet.'; end if;
  select * into s from games.haze_links where user_id = u;
  if s.address is null then raise exception 'Link your Haze wallet first.'; end if;
  if s.address = sp.tip_address then raise exception 'You cannot tip yourself.'; end if;
  insert into games.haze_tips (sender, recipient, message_id, spotted_id, sender_address, recipient_address, sender_nick, recipient_nick, amount_atomic, reaction, note)
    values (u, sp.user_id, null, sp.id, s.address, sp.tip_address, coalesce((select pr.nick from games.profiles pr where pr.user_id = u), 'Fren'), sp.nick,
            p_amount::numeric, p_reaction, n)
    returning * into t;
  return jsonb_build_object('id', t.id, 'sender', t.sender_address, 'address', t.recipient_address, 'recipient', t.recipient_nick,
    'amount_atomic', t.amount_atomic::text, 'reaction', t.reaction, 'note', t.note, 'created_at', t.created_at, 'expires_at', t.expires_at);
end $$;
revoke all on function public.gry_haze_tip_spotted(bigint, text, text, text) from public, anon;
grant execute on function public.gry_haze_tip_spotted(bigint, text, text, text) to authenticated;

-- the find as the page sees it: unchanged except the tips counter
create or replace function games.spotted_row(s games.pep_spotted, me uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', s.id, 'user_id', s.user_id, 'nick', s.nick, 'url', s.url, 'host', s.host, 'kind', s.kind,
    'note', s.note, 'at', s.created_at, 'featured', s.featured_at is not null, 'mine', s.user_id = me,
    'chat_id', s.chat_id,
    'tip_until', (select c.created_at + interval '24 hours' from games.lobby_chat c
                  where c.id = s.chat_id and c.hidden_at is null and c.created_at > now() - interval '24 hours'),
    -- 2 Dec 2026: also the Haze tips sent straight to a guest's find (haze_tips.spotted_id)
    'tips', (select count(*) from games.haze_tips t where (t.message_id = s.chat_id or t.spotted_id = s.id) and t.confirmed_at is not null),
    'raid_until', case when s.status = 'live' and s.created_at > now() - interval '24 hours' then s.created_at + interval '24 hours' end,
    'raids', (select count(*) from games.pep_spotted_raids r where r.spot_id = s.id),
    'raided', me is not null and exists (select 1 from games.pep_spotted_raids r where r.spot_id = s.id and r.user_id = me),
    'status', s.status,
    'guest', games.discord_identity(s.user_id) is null,
    'tip_address', case when s.status = 'live' or s.user_id = me or games.is_owner(me) then s.tip_address end)
$$;

commit;
