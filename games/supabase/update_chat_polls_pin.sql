-- LAN Party: pin a poll on top of the chat, and Fren avatars in the "who is online" list (owner, 2026-12-03).
-- Builds on update_chat_polls.sql and the Fren Passport avatars (both live).
--
--  * gry_chat_poll_pin(poll id, on): hosts and chat moderators pin one chat poll (pinning another replaces it)
--    or unpin it. A pinned poll stays on top while it is open and for 24 hours after it closes, then goes by itself.
--  * gry_chat_poll_pinned(): the pinned poll (the same view as gry_chat_polls) or null.
--  * gry_lobby_who: every fren online now also carries "av", the Fren from their Passport (public anyway),
--    so the list can show a small face instead of the flower. Frens without a Fren keep the flower.
--
-- Run once in the Supabase SQL editor. Safe to run again.
begin;

alter table games.polls add column if not exists pinned_at timestamptz;
create index if not exists polls_pinned on games.polls (pinned_at) where pinned_at is not null;

create or replace function games.chat_poll_card(p games.polls, u uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select games.poll_view(p, u) || jsonb_build_object('chat_id', p.chat_id, 'pinned', p.pinned_at is not null,
    'voters', (select count(*) from games.poll_votes v where v.poll_id = p.id),
    'by', (select pr.nick from games.profiles pr where pr.user_id = p.created_by));
$$;
revoke all on function games.chat_poll_card(games.polls, uuid) from public, anon, authenticated;

create or replace function public.gry_chat_polls(p_ids bigint[])
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if p_ids is null or cardinality(p_ids) = 0 then return '[]'::jsonb; end if;
  if cardinality(p_ids) > 100 then raise exception 'Too many at once' using errcode = '22023'; end if;
  return coalesce((select jsonb_agg(games.chat_poll_card(p, u)) from games.polls p where p.chat_id = any(p_ids)), '[]'::jsonb);
end $$;

create or replace function public.gry_chat_poll_pinned()
returns jsonb language sql stable security definer set search_path = '' as $$
  select games.chat_poll_card(p, auth.uid()) from games.polls p
   where p.pinned_at is not null and p.chat_id is not null and p.closes_at > now() - interval '24 hours'
     and exists (select 1 from games.lobby_chat c where c.id = p.chat_id and c.hidden_at is null)
   order by p.pinned_at desc limit 1;
$$;

create or replace function public.gry_chat_poll_pin(p_poll text, p_on boolean default true)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null or not games.is_chat_mod(u) then raise exception 'Only hosts and chat moderators can pin polls' using errcode = '42501'; end if;
  if not exists (select 1 from games.polls where id = p_poll and chat_id is not null) then raise exception 'Unknown poll' using errcode = '22023'; end if;
  if coalesce(p_on, true) then
    update games.polls set pinned_at = null where pinned_at is not null and id <> p_poll;
    update games.polls set pinned_at = now() where id = p_poll;
  else
    update games.polls set pinned_at = null where id = p_poll;
  end if;
  return public.gry_chat_poll_pinned();
end $$;

create or replace function public.gry_lobby_who(p_visitor text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid(); fr jsonb; gu jsonb; n_on int; n_fr int; n_gu int;
begin
  select count(*) into n_on from games.lobby_seen where seen_at > now() - interval '90 seconds';
  select coalesce(jsonb_agg(jsonb_build_object('user_id', x.user_id, 'nick', x.nick, 'me', x.user_id = u,
           'av', case when a.user_id is null then null else jsonb_build_object('bg', a.bg, 'clothing', a.clothing, 'mouth', a.mouth,
             'eyes', a.eyes, 'hat', a.hat, 'accessory', a.accessory, 'special', a.special) end) order by lower(x.nick)), '[]'::jsonb), count(*)
    into fr, n_fr
    from (select distinct p.user_id, p.nick
            from games.lobby_seen s join games.profiles p on p.user_id = s.user_id
           where s.seen_at > now() - interval '90 seconds' and p.discord_id is not null
           limit 60) x
    left join games.passport_avatars a on a.user_id = x.user_id;
  select coalesce(jsonb_agg(jsonb_build_object('nick', g.nick) order by g.last_at desc), '[]'::jsonb), count(*)
    into gu, n_gu
    from (select nick, max(created_at) last_at from games.lobby_chat
           where created_at > now() - interval '15 minutes' and hidden_at is null and not verified
           group by nick order by max(created_at) desc limit 30) g;
  return jsonb_build_object('frens', fr, 'guests', gu, 'lurkers', greatest(0, n_on - n_fr - n_gu));
end $$;

revoke all on function public.gry_chat_poll_pinned() from public;
grant execute on function public.gry_chat_poll_pinned() to anon, authenticated;
revoke all on function public.gry_chat_poll_pin(text, boolean) from public, anon;
grant execute on function public.gry_chat_poll_pin(text, boolean) to authenticated;

commit;
