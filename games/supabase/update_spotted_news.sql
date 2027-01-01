-- PEP SPOTTED → WHAT'S NEW (owner, 1 Jan 2027): one button on a raid puts the post into "What's new" (Pond HQ and #news), tab Socials.
-- Only the owner. Press it again to take it out. A find that is taken down leaves the news too.
-- Run once in Supabase; safe to run again. Needs update_pep_spotted_guests.sql and update_pond_news.sql.
begin;

-- the old check had {4,300}: PostgreSQL stops at 255, so every row with a link was refused ("invalid repetition count")
alter table games.pond_news drop constraint if exists pond_news_url_check;
alter table games.pond_news add constraint pond_news_url_check check (url = '' or (url ~ '^https://[^\s"<>]{4,}$' and char_length(url) <= 420));

create or replace function public.gry_spotted_news(p_id bigint, p_title text default '', p_on boolean default true) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare s games.pep_spotted; t text := trim(regexp_replace(coalesce(p_title, ''), '\s+', ' ', 'g')); nid text := 'spot-' || p_id;
begin
  if not coalesce(games.is_owner(auth.uid()), false) then raise exception 'Only the editor can do that.'; end if;
  if not coalesce(p_on, true) then delete from games.pond_news where id = nid; return false; end if;
  select * into s from games.pep_spotted where id = p_id and hidden_at is null and status = 'live';
  if not found then raise exception 'That find is not on the board any more.'; end if;
  if char_length(t) not between 3 and 90 then raise exception 'Give it a title of 3 to 90 characters.'; end if;
  insert into games.pond_news (id, kind, title, body, src, url, label, at)
    values (nid, 'social', t, case when s.note <> '' and lower(s.note) <> lower(t) then '“' || left(s.note, 300) || '”' else '' end,
            'found by ' || left(s.nick, 40), s.url, 'Open the post', now())
    on conflict (id) do update set title = excluded.title, body = excluded.body, hidden = false;
  return true;
end $$;
revoke all on function public.gry_spotted_news(bigint, text, boolean) from public, anon;
grant execute on function public.gry_spotted_news(bigint, text, boolean) to authenticated;

-- which finds are in the news: an answer only the owner gets, so nobody else sees the button
create or replace function public.gry_spotted_in_news() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when coalesce(games.is_owner(auth.uid()), false) then
    coalesce((select jsonb_agg(substr(n.id, 6)::bigint) from games.pond_news n where n.id ~ '^spot-[0-9]{1,12}$' and not n.hidden), '[]'::jsonb) end;
$$;
revoke all on function public.gry_spotted_in_news() from public, anon;
grant execute on function public.gry_spotted_in_news() to authenticated;

create or replace function games.spotted_news_off() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from games.pond_news where id = 'spot-' || new.id; return null;
end $$;
revoke all on function games.spotted_news_off() from public, anon, authenticated;
drop trigger if exists spotted_news_off on games.pep_spotted;
create trigger spotted_news_off after update of hidden_at on games.pep_spotted
  for each row when (new.hidden_at is not null and old.hidden_at is null) execute function games.spotted_news_off();

commit;
