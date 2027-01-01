-- WHAT'S NEW IN THE POND (owner, 28 Dec 2026): one list of everything new, for the board on the PondOS home screen.
-- The Gazette and the Newsroom's PEP-TV ads come in by themselves. Updates, announcements, socials and the rest are rows in
-- games.pond_news, written by the owner (or Claude for him). A row with a date in the future waits for that date.
-- Run once in Supabase; safe to run again. Needs update_gazette_newsroom.sql.
-- Reading: everyone. Writing: only from the SQL editor (the "games" schema is not open to the page).
begin;

create table if not exists games.pond_news (
  id     text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,48}$'),          -- also the share link: /meme/#news=<id>
  kind   text not null check (kind in ('update', 'announcement', 'social', 'tv', 'other')),
  title  text not null check (char_length(title) between 3 and 90),
  body   text not null default '' check (char_length(body) <= 900),          -- same small text format as the Gazette
  src    text not null default '' check (char_length(src) <= 60),            -- who said it: 'lewisbong on Discord'
  go     text not null default '' check (go = '' or go ~ '^[#a-z0-9:._=/-]{1,80}$'),   -- what the button opens in PondOS
  url    text not null default '' check (url = '' or (url ~ '^https://[^\s"<>]{4,}$' and char_length(url) <= 420)),
  label  text not null default '' check (char_length(label) <= 40),
  at     timestamptz not null default now(),
  hidden boolean not null default false
);
create index if not exists pond_news_at on games.pond_news (at desc);
alter table games.pond_news enable row level security;
revoke all on games.pond_news from public, anon, authenticated;

create or replace function public.gry_pond_news(p_limit int default 40) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('now', now(), 'items', coalesce(jsonb_agg(to_jsonb(x) order by x.at desc), '[]'::jsonb)) from (
    select * from (
      select n.id, n.kind, n.title, n.body, n.src, n.go, n.url, n.label, n.at from games.pond_news n where not n.hidden and n.at <= now()
      union all
      select 'gazette-' || g.num, 'gazette', g.title,
             'In this issue:' || coalesce((select string_agg(E'\n- ' || (b->>'heading'), '' order by i)
                                           from jsonb_array_elements(g.blocks) with ordinality t(b, i) where coalesce(b->>'heading', '') <> '' and i <= 6), ''),
             '', 'gz' || g.num, '', 'Read it', g.published_at
        from games.gazette_issues g where g.published_at is not null and g.published_at <= now()
      union all
      select 'tv-' || replace(replace(a.id, '.mpg', ''), '_', '-'), 'tv', a.title, 'A new one on PEP-TV.', '', 'ad:' || a.id, '', 'Watch it', a.published_at
        from games.gazette_ads a where a.published_at is not null and a.published_at <= now()
    ) u order by u.at desc limit least(greatest(coalesce(p_limit, 40), 1), 80)
  ) x;
$$;
revoke all on function public.gry_pond_news(int) from public;
grant execute on function public.gry_pond_news(int) to anon, authenticated;

commit;
