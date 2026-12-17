-- LAN Party: GIF-y z KLIPY w czacie (owner, 2026-12-17).
-- Wiadomość z GIF-em to sam znacznik [gif:<ścieżka na static.klipy.com/ii/>.webp]. Strona rysuje z niego obrazek
-- tylko z serwera KLIPY. Serwer przyjmuje tylko ścieżki, które wcześniej wydała funkcja gif-search (filtr treści
-- KLIPY "high"), więc nikt nie wklei ręcznie znacznika z obrazkiem spoza wyszukiwarki.
-- Bezpieczne do powtórzenia.

create table if not exists games.gif_seen (
  path text primary key check (path ~ '^[0-9a-f]{32}/[0-9a-z]{2}/[0-9a-z]{2}/[A-Za-z0-9_-]{4,48}\.webp$'),
  title text not null default '',
  seen_at timestamptz not null default now()
);
alter table games.gif_seen enable row level security;   -- brak polityk = brak bezpośredniego dostępu z API

-- wołane tylko przez funkcję gif-search (klucz service_role)
create or replace function public.gry_gif_seen(p_items jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  insert into games.gif_seen(path, title)
  select x->>'p', left(coalesce(x->>'t', ''), 80)
  from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) x
  where (x->>'p') ~ '^[0-9a-f]{32}/[0-9a-z]{2}/[0-9a-z]{2}/[A-Za-z0-9_-]{4,48}\.webp$'
  on conflict (path) do update set seen_at = now();
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.gry_gif_seen(jsonb) from public, anon, authenticated;
grant execute on function public.gry_gif_seen(jsonb) to service_role;

-- gry_lobby_say: wiadomość, która jest samym znacznikiem GIF-a, omija filtry tekstu (losowe litery w nazwie pliku
-- mogłyby wyglądać jak wulgaryzm albo adres), ale przechodzi te same wyciszenia, nick i limity co zwykła wiadomość,
-- plus najwyżej 5 GIF-ów na 5 minut od osoby.
do $do$
declare d text;
begin
  select pg_get_functiondef('public.gry_lobby_say(text, text)'::regprocedure) into d;
  if position('gif_seen' in d) > 0 then return; end if;
  if position('if n5 >= 20 then raise exception ''Slow down: up to 20 messages in 5 minutes''; end if;' in d) = 0 then
    raise exception 'gry_lobby_say changed: anchor not found';
  end if;
  d := replace(d, 'if n5 >= 20 then raise exception ''Slow down: up to 20 messages in 5 minutes''; end if;',
$ins$if n5 >= 20 then raise exception 'Slow down: up to 20 messages in 5 minutes'; end if;

  -- a GIF from the picker (update_lobby_gifs.sql)
  if txt ~ '^\[gif:[0-9a-f]{32}/[0-9a-z]{2}/[0-9a-z]{2}/[A-Za-z0-9_-]{4,48}\.webp\]$' then
    if not exists (select 1 from games.gif_seen g where g.path = substring(txt from 6 for char_length(txt) - 6)) then
      raise exception 'That GIF did not come from the GIF picker'; end if;
    if (select count(*) from games.lobby_chat c where c.body like '[gif:%' and c.created_at > now() - interval '5 minutes'
          and (case when u is not null then c.user_id = u else c.user_id is null and c.ip_hash = ip end)) >= 5 then
      raise exception 'Easy on the GIFs: up to 5 in 5 minutes'; end if;
    insert into games.lobby_chat(user_id, nick, verified, body, ip_hash) values (u, nick, is_ver, txt, ip) returning * into m;
    return jsonb_build_object('id', m.id, 'user_id', m.user_id, 'nick', m.nick, 'verified', m.verified, 'body', m.body, 'at', m.created_at);
  end if;$ins$);
  execute d;
end $do$;
