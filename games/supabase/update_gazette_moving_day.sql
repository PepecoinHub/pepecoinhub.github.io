-- The Gazette of 1 January 2027 (owner, 30 Dec 2026): it comes out by itself together with the new PondOS, 11:00 UTC, when the
-- last Pepmas drop closes. It explains what changed and sums up Pepmas.
--
--  * games.gazette_fill: {{pm:...}} in the stories becomes the number of this very moment, so the last drop is counted to the last
--    fren, and an entry removed later is gone from the paper too. Issues without {{pm: are not touched.
--  * The notification: nobody presses "Publish" that day, so the first page that asks for the drop after 11:00 UTC sends it, once.
-- Safe to run again.
begin;

create or replace function games.gazette_fill(b jsonb) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare t text := b::text; r record; m record; x record;
begin
  if t is null or position('{{pm:' in t) = 0 then return b; end if;
  with g as materialized (
    select d.id, d.slot, d.pool_pep pool, count(e.user_id) n from games.gdrops d left join games.gdrop_entries e on e.drop_id = d.id
     where d.slot between date '2026-12-02' and date '2026-12-31' and d.state <> 'cancelled' group by d.id
  ), u as materialized (
    select e.user_id, count(*) c from games.gdrop_entries e join g on g.id = e.drop_id group by e.user_id
  ), num as (select n, slot from g order by n desc, slot limit 1),
     sli as (select round(pool / n) each, slot from g where n > 0 order by pool / n desc, slot limit 1),
     las as (select n, case when n > 0 then round(pool / n) end each from g where slot = date '2026-12-31')
  select (select count(*) from u) frens, (select sum(c) from u) entries, (select count(*) from u where c >= 10) ten,
         (select count(*) from u where c = 30) every, (select n from num) top_n, (select to_char(slot, 'FMDD FMMonth') from num) top_day,
         (select each from sli) slice, (select to_char(slot, 'FMDD FMMonth') from sli) slice_day,
         (select n from las) last_n, (select each from las) last_each,
         (select count(*) from games.referendum_votes v where v.ref_id = 1) votes into r;
  select (select count(*) from games.pk_duels where created_at >= timestamptz '2026-12-01 23:00+00' and created_at < timestamptz '2027-01-01 11:00+00') king,
         (select count(*) from games.curl_matches where completed_at >= timestamptz '2026-12-01 23:00+00' and completed_at < timestamptz '2027-01-01 11:00+00') curl,
         (select count(*) from games.golf_rounds where created_at >= timestamptz '2026-12-01 23:00+00' and created_at < timestamptz '2027-01-01 11:00+00') golf into m;
  for x in select key k, value v from jsonb_each_text(to_jsonb(r) || to_jsonb(m)) loop
    t := replace(t, '{{pm:' || x.k || '}}', coalesce(case when x.v ~ '^[0-9]+$' then to_char(x.v::numeric, 'FM999,999,999') else x.v end, '…'));
  end loop;
  return t::jsonb;
end $$;
revoke all on function games.gazette_fill(jsonb) from public, anon, authenticated;

create or replace function public.gry_gazette_issue(p_num integer) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare r games.gazette_issues;
begin
  select * into r from games.gazette_issues where num = p_num;
  if not found or ((r.published_at is null or r.published_at > now()) and not games.is_owner(auth.uid())) then return null; end if;
  return jsonb_build_object('num', r.num, 'title', r.title, 'edition', r.edition, 'foot', r.foot, 'blocks', games.gazette_fill(r.blocks),
                            'at', r.published_at, 'draft', r.published_at is null);
end $$;

-- gdrop_ensure as in update_nye_drop_36h.sql, plus the first four lines after "begin"
create or replace function games.gdrop_ensure() returns void
language plpgsql security definer set search_path to '' as $$
declare s games.gdrop_settings; d date; t0 timestamptz; t1 timestamptz; sc games.gdrop_schedule; pool numeric;
begin
  if now() >= timestamptz '2027-01-01 11:00+00' and now() < timestamptz '2027-01-01 14:00+00' then   -- the Gazette of the new PondOS
    insert into games.rpc_cache(key, at, val) values ('moving_day_push', now(), 'true') on conflict (key) do nothing;
    if found then begin perform games.gazette_push_due(); exception when others then raise warning 'gazette push: %', sqlerrm; end; end if;
  end if;
  select * into s from games.gdrop_settings where id;
  if not found or not s.enabled or not s.daily then return; end if;
  d := (now() at time zone s.tz)::date;
  if s.until_day is not null and d > s.until_day then return; end if;
  select * into sc from games.gdrop_schedule where slot = d;
  t0 := (d + s.daily_at) at time zone s.tz;
  t1 := t0 + make_interval(mins => coalesce(sc.minutes, s.minutes));
  if now() < t0 or now() >= t1 then return; end if;
  pool := coalesce(sc.pool_pep, s.pool_pep);
  insert into games.gdrops(slot, title, pool_pep, max_entries, opens_at, closes_at)
  values (d, coalesce(nullif(sc.title, ''), 'PEP Drop') || ' · ' || to_char(d, 'DD Mon'), pool,
          greatest(1, least(s.max_entries, floor(pool)::int)), t0, t1)
  on conflict (slot) do nothing;
  if found then   -- only the one call that opened today's drop
    begin perform games.gazette_push_due(); exception when others then raise warning 'gazette push: %', sqlerrm; end;
  end if;
end $$;
revoke all on function games.gdrop_ensure() from public, anon, authenticated;

update games.gazette_issues set title = '🎆 The new PondOS is here, and Pepmas in numbers: 30 drops, 1,350,000 PEP',
  foot = 'The daily drops are over. The pond isn''t. Happy 2027, frens. 🎆🐸 The Editor', updated_at = now(),
  published_at = timestamptz '2027-01-01 11:00+00',
  blocks = $j$[
 {"style":"breaking","kicker":"FRONT PAGE · PONDOS 2027","heading":"🎆 The new PondOS is open for everybody","img":"nye/2027.webp","alt":"Pepe and the number 2027","body":"The last Pepmas drop has closed, and PondOS just moved to its new version. You didn't have to carry a single box.\n\n**What stays:** your account, your frog, your passport and stamps, your scores and the chat. The address is the same too.\n\n**What changes** is the desktop. The short version is right below.","btns":[{"go":"walls","label":"Make it yours"},{"go":"lan","label":"Say happy new year"}]},
 {"style":"notes","kicker":"WHAT CHANGED","heading":"🧭 The new pond in one minute","body":"- 📣 **What's new:** all the news in one list on the home screen, titles first. A lot of you told us in the Pond Vote that you don't know where to start. Start there\n- 🎨 **Personalize:** throw out the icons you never use, pin the ones you love, put them in your own order, pick a ready-made desktop and paint your windows. Guests too\n- 🔍 **Comfort:** bigger icons, and a calm mode for slow phones\n- 🐸 **Welcome tour:** PepeGochi shows new frens around. Five stops, no stairs\n- 🎮 **PEPSTATION:** a console with games made by frens, and a contest for the best ones","btns":[{"go":"guide","label":"Open the Pond Guide"}],"fine":"Can't find something? Type its name in the Pond Guide. Every game and icon is in there."},
 {"style":"story","kicker":"PEPMAS 2026 · THE FINAL COUNT","heading":"🎁 30 drops, 1,350,000 PEP, one very full pond","img":"nye/lights.webp","alt":"Pepe in a tunnel of lights","body":"On 2 December, **94 frens** shared 2,150 PEP, about 23 each. That was enough for one very small party hat. Then it got out of hand:\n\n- 🐸 **{{pm:frens}} different frens** joined at least one drop\n- ✍️ **{{pm:entries}}** times somebody pressed Join\n- 👥 **Biggest crowd:** {{pm:top_n}} frens on {{pm:top_day}}\n- 💰 **Fattest slice:** about {{pm:slice}} PEP each on {{pm:slice_day}}\n- 🎆 **The last drop:** {{pm:last_n}} frens, about {{pm:last_each}} PEP each\n- 📅 **The regulars:** {{pm:ten}} frens came to 10 drops or more, and {{pm:every}} to all 30\n- 🗳️ **{{pm:votes}} frens voted** and made the last pool 100,000 PEP bigger\n\nThank you, every single one of you. 💚","btns":[{"go":"url","url":"https://pepecoinhub.com/pepmas/","label":"See every payout"}],"fine":"The last pool goes out in the hours after the drop closes. You'll find the transaction on the drop card in LAN Party."},
 {"style":"notes","kicker":"MEANWHILE, BETWEEN THE DROPS","body":"- 👑 **{{pm:king}}** Pond King duels. The throne needs a new cushion\n- 🥌 **{{pm:curl}}** Pond Curling matches\n- ⛳ **{{pm:golf}}** rounds of Pond Golf since it opened on 7 December","btns":[{"go":"king","label":"Take the throne"}]},
 {"style":"story","kicker":"JANUARY CONTEST","heading":"🎮 Make a game about Pepe, win up to 300,000 PEP","body":"Put your browser game on our console. You host it, frens play it.\n\n- **Send it** until 26 January, 23:59 UTC, two games per person\n- **Frens vote** from 27 to 29 January, prize up to **100,000 PEP**\n- **The jury** picks a winner too, prize up to **300,000 PEP**\n- **Results** on 30 January, the birthday of the Pepecoin chain\n\nNever made a game? Neither had Pepe, and look at him now.","btns":[{"go":"pepstation","label":"Open PEPSTATION"}],"fine":"The size of a prize depends on the jury's score. Games run on their creators' own servers. A game never needs your wallet, seed phrase or password."}
 ]$j$::jsonb
 where edition = 'Moving day edition' and (published_at is null or published_at > now());

commit;
