-- Haze group payouts: up to 1420 recipients in one transaction (owner, 2026-12-09).
-- Haze (lewisbong) raises its own limit to 1420. Run this ONLY after he confirms it is live in the app,
-- and deploy the haze-wallet Edge Function from the same change (it checks up to 1420 recipients + 1 change).
--
-- What changes
--  * games.haze_groups.max_winners may go up to 1420 (was 200).
--  * Pepmas / PEP Drop payouts: batches of 1420 addresses (was 200). Drops already prepared keep their batches.
--  * Push notes after a confirmed group payment: the sender is rung once per 100 notes for any group size.
--  * Community rounds (airdrop, trivia, say the word, random, choose frens) and Where's Pepe stay at 200.
--
-- Network: 1420 outputs + up to 20 inputs is about 52 KB, under the 100 KB standard transaction size.
-- Run once in the Supabase SQL editor. Safe to run again.
begin;

alter table games.haze_groups drop constraint if exists haze_groups_max_winners_check;
alter table games.haze_groups add constraint haze_groups_max_winners_check check (max_winners between 1 and 1420);

-- Pepmas batches: same function as live, only the batch size changes.
do $$
declare src text := pg_get_functiondef('public.gry_gdrop_host_payout(bigint)'::regprocedure);
begin
  if position('/ 200)::int' in src) > 0 then
    src := replace(src, '/ 200)::int', '/ 1420)::int');
    src := replace(src, 'Pay the next batch (up to 200 addresses)', 'Pay the next batch (up to 1420 addresses)');
    execute src;
  elsif position('/ 1420)::int' in src) = 0 then
    raise exception 'gry_gdrop_host_payout looks different than expected; nothing changed.';
  end if;
end $$;

create or replace function games.push_on_haze_group() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if old.state = 'confirmed' or new.state <> 'confirmed' or new.confirmed_at is null or new.txid is null then
    return new;
  end if;
  -- A group can have up to 1420 recipients. Insert the other notes first, then ring
  -- the sender once per 100 notes (the Edge Function drains at most 100 per call).
  insert into games.push_outbox (kind,to_user,not_user,title,body,url,tag)
  select 'tip', x.user_id, new.owner, 'PEP tip received',
         left(new.creator || ' sent you PEP.',160), '/meme/#lan', 'tip-' || new.id
    from (select user_id, row_number() over (order by ordinal) as rn
            from games.haze_group_recipients where group_id = new.id) x
   where (x.rn - 1) % 100 <> 0;
  for r in
    select user_id from (select user_id, row_number() over (order by ordinal) as rn
                          from games.haze_group_recipients where group_id = new.id) x
     where (rn - 1) % 100 = 0 order by rn
  loop
    perform games.push_enqueue('tip', r.user_id, new.owner,
      'PEP tip received', new.creator || ' sent you PEP.', '/meme/#lan', 'tip-' || new.id);
  end loop;
  return new;
end $$;

commit;
