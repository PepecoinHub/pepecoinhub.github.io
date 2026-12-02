-- POND CHAT on Haze Wallet mobile: open to everyone (owner, 2 Dec 2026; green light from Lewis the same day).
-- Run ONCE in Supabase → SQL Editor (New query → paste → Run). Safe to run again.
-- Until now only the two testers on the client's allow-list could connect the Haze phone app.
-- The same eight permissions, the same return address; only the allow-list goes away.
-- To close it again: update games.community_clients set allowed_users = '{...the two ids...}' where id = 'haze-native';
begin;
update games.community_clients set allowed_users = null where id = 'haze-native' and enabled;
commit;
-- check: haze-native | true | 8 permissions | allow-list gone = true
select id, enabled, cardinality(scopes) as permissions, allowed_users is null as open_to_everyone
from games.community_clients where id = 'haze-native';
