-- Lobby doorbell (8 Dec 2026): a background or minimized PondOS chat asks only for the newest
-- message id and fetches the full chat when it changes. One tiny read, no writes, same answer for everyone.
create or replace function public.gry_lobby_last()
returns bigint
language sql
stable
security definer
set search_path to ''
as $$
  select coalesce(max(id), 0) from games.lobby_chat where hidden_at is null;
$$;
revoke all on function public.gry_lobby_last() from public;
grant execute on function public.gry_lobby_last() to anon, authenticated;
