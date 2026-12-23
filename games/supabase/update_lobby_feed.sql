-- LAN Party: the chat and the pinned poll in one answer, so an open chat sends one request instead of two (23 Dec 2026).
-- Fewer requests = fewer Supabase logs (Log Ingestion). Nothing existing changes: gry_lobby_chat and
-- gry_chat_poll_pinned stay as they are, for PEP Games, the desktop preview, Haze Community and pages not reloaded yet.
--
--  * gry_lobby_feed(after, visitor): the answer of gry_lobby_chat plus "pinned" (gry_chat_poll_pinned, or null).
--    It runs with the caller's own rights and does nothing the caller could not do with the two calls.
--
-- Run once in the Supabase SQL editor after update_chat_moderators.sql and update_chat_polls_pin.sql. Safe to run again.
-- The page works before and after: until this is in, it asks for the two separately.
-- Undo: drop function public.gry_lobby_feed(bigint, text);
begin;

create or replace function public.gry_lobby_feed(p_after bigint default 0, p_visitor text default null)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select public.gry_lobby_chat(p_after, p_visitor) || jsonb_build_object('pinned', public.gry_chat_poll_pinned());
$$;

revoke all on function public.gry_lobby_feed(bigint, text) from public;
grant execute on function public.gry_lobby_feed(bigint, text) to anon, authenticated;

commit;
notify pgrst, 'reload schema';
