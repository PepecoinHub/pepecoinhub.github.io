-- Pepmas leaflets (owner, 2026-12-04). Applied in Supabase on 2026-12-04; kept here as the record.
-- A leaflet is a Gazette row whose edition starts with "Pepmas leaflet · " (e.g. "Pepmas leaflet · Day 3").
-- PondOS shows it as a Christmas flyer without a number; regular issues are numbered without the leaflets.
-- gry_gazette_list now returns the edition (update_gazette_newsroom.sql), push_on_gazette names leaflets (update_push.sql).
update games.gazette_issues set edition = case num when 17 then 'Pepmas leaflet · Opening' when 18 then 'Pepmas leaflet · Day 1' end
 where num in (17, 18);
