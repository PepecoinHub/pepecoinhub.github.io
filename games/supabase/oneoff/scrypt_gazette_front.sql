-- Scrypt Family Giveaway: front page ("jedynka") for the Pepmas leaflet that goes out on launch day.
-- Prepends the giveaway as the first block of one Gazette issue and turns that issue's old front page into a normal story.
-- Set the issue number on the line marked >>> (the leaflet you are about to publish), then run it once.
-- Running it twice on the same issue does nothing the second time.
do $$
declare
  n int := 0;   -- >>> issue number, e.g. 33 for "Pepmas leaflet · Day 16"
  front jsonb := jsonb_build_object(
    'style', 'breaking',
    'kicker', 'FRONT PAGE · SCRYPT FAMILY GIVEAWAY',
    'heading', '16 free books for the whole Scrypt family',
    'img', 'dogecoin-tricks.jpg',
    'body', E'**Dogecoin Tricks** by chromatic, a Dogecoin Core developer, is up for grabs: **16 free ebooks**, 2 for every Scrypt community: LTC, DOGE, PEP, BELLS, LKY, JKC, DINGO and SHIC. 📚\n\n'
         || E'- Pick your favorite Scrypt coin and say why. That''s it.\n'
         || E'- Share your own link: every fren who enters through it gives you **+1 ticket** (up to +5).\n'
         || E'- Joined today''s Pepmas drop? Tick the 📚 box in the drop for **1 extra book**, just for Pepmas frens.\n\n'
         || E'Entries until **25 December, 8 PM Los Angeles time**. Then Pepecoin block **#1,351,100** picks the winners, and anyone can check it.',
    'btns', jsonb_build_array(jsonb_build_object('go', 'url', 'url', 'https://pepecoinhub.com/scrypt/', 'label', 'Enter in 30 seconds')));
  b jsonb;
begin
  if n = 0 then raise exception 'Set the issue number first (line marked >>>).'; end if;
  select blocks into b from games.gazette_issues where num = n;
  if b is null then raise exception 'No Gazette issue number %.', n; end if;
  if b @> jsonb_build_array(jsonb_build_object('kicker', 'FRONT PAGE · SCRYPT FAMILY GIVEAWAY')) then
    raise notice 'Issue % already has the giveaway front page. Nothing changed.', n; return; end if;
  -- the old front page becomes a normal story
  b := (select coalesce(jsonb_agg(case when x->>'style' = 'breaking' then x || '{"style":"story"}' else x end order by i), '[]'::jsonb)
        from jsonb_array_elements(b) with ordinality t(x, i));
  update games.gazette_issues set blocks = jsonb_build_array(front) || b, updated_at = now() where num = n;
  raise notice 'Issue %: giveaway is the front page now.', n;
end $$;
