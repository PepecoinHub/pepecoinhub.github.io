-- LAN Party chat: no wallet addresses of ANY coin (owner 2026-12-14). Extends update_chat_no_addresses.sql
-- (PEP only, 2026-12-10): tips of every coin go through Haze, so nobody needs to post an address. The host may post.
-- Applied live 2026-12-14 as migration chat_no_wallet_addresses. Safe to run again.
create or replace function games.has_crypto_address(t text) returns boolean
language plpgsql immutable set search_path='' as $$
declare w text;
begin
  if t is null then return false; end if;
  -- bech32 / bech32m: bc1..., ltc1..., any hrp
  if t ~* '\m[a-z]{1,8}1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]{38,62}\M' then return true; end if;
  -- EVM style 0x + 40 hex
  if t ~* '\m0x[0-9a-f]{40}\M' then return true; end if;
  -- base58 legacy (PEP, DOGE, LTC, BTC and every Scrypt fork): 25-35 chars with a digit, an upper and a lower letter
  for w in select (regexp_matches(t,'[1-9A-HJ-NP-Za-km-z]{25,35}','g'))[1] loop
    if w ~ '[0-9]' and w ~ '[A-Z]' and w ~ '[a-z]' then return true; end if;
  end loop;
  return false;
end $$;
revoke all on function games.has_crypto_address(text) from public, anon, authenticated;

-- Swap the PEP-only check in the live gry_lobby_say for the any-coin check (no other change to the function).
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.gry_lobby_say(text,text)'::regprocedure);
  if position('games.has_crypto_address(txt)' in d) > 0 then return; end if;
  n := replace(d, $q$if txt ~ '\mP[1-9A-HJ-NP-Za-km-z]{33}\M' and not games.is_host_user(u) then$q$,
                  $q$if games.has_crypto_address(txt) and not games.is_host_user(u) then$q$);
  n := replace(n, $q$raise exception 'PEP addresses are not allowed in the chat. To tip a fren, use Haze.';$q$,
                  $q$raise exception 'Wallet addresses are not allowed in the chat. To tip a fren, use Haze.';$q$);
  if n = d or position('games.has_crypto_address(txt)' in n) = 0 then
    raise exception 'gry_lobby_say did not match the expected text; nothing changed';
  end if;
  execute n;
end $do$;
