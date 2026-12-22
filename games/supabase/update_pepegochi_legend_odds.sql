-- PepeGochi: a legendary souvenir on at most 5% of any trip (owner, 2026-12-22). Safe to run again.
-- Kraków always gives the dragon scale and the Moon the moon dust, so the odds are how often the frog gets there:
--   long trip 1.6% (with a map 1.9%), expedition 3.4% (with a map 4.4%). Before: 5.4% / 6.8% and 19% / 22%.
-- Souvenirs already found stay. Trips already on their way keep the result rolled when they started.
update games.pepegochi_trip_places set w_long = 1, w_grand = case place_id when 'krakow_dragon' then 2 else 1 end
 where place_id in ('krakow_dragon', 'moon');

-- check: no row may show more than 5
select l.length, coalesce(k.pack, 'nothing') as backpack,
       round(100.0 * sum(x.w) filter (where p.place_id in ('krakow_dragon', 'moon')) / sum(x.w), 1) as legendary_percent
  from games.pepegochi_trip_places p
  cross join (values ('long'), ('grand')) l(length)
  cross join (values (null), ('snack'), ('map'), ('lantern')) k(pack)
  cross join lateral (select case l.length when 'long' then p.w_long else p.w_grand end
                             * case when p.pack = k.pack then 2 else 1 end as w) x
 group by 1, 2 order by 1, 2;
