-- Real cancel for single PEP tips (agreed with Haze, 2026-12-22). Only the sender can cancel, only while nothing was
-- submitted or confirmed, before it expires and with both wallet links unchanged; repeating a successful cancel is safe. Cancel and submit both lock the tip row, so exactly one of them wins.
-- Run after update_haze_tips.sql and update_haze_community_v1.sql. Safe to run again.
-- Live in the PH-haze-test project first. NOT applied to production yet.
begin;
set local lock_timeout='5s';
alter table games.haze_tips add column if not exists cancelled_at timestamptz;
do $do$
begin
  if not exists(select 1 from pg_constraint where conrelid='games.haze_tips'::regclass and conname='haze_tips_cancelled_unpaid') then
    alter table games.haze_tips add constraint haze_tips_cancelled_unpaid
      check (cancelled_at is null or (submitted_txid is null and txid is null and confirmed_at is null));
  end if;
end $do$;

create or replace function public.gry_haze_tip_cancel(p_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=games.haze_require_user(); t games.haze_tips;
begin
  -- group payouts live in another table, so their IDs are simply not found here
  select * into t from games.haze_tips where id=p_id and sender=u for update;
  if not found then raise exception 'Tip not found.'; end if;
  if t.cancelled_at is null then
    if t.confirmed_at is not null or t.txid is not null then raise exception 'This tip is already completed and cannot be cancelled.'; end if;
    if t.submitted_txid is not null then raise exception 'This tip was already submitted and cannot be cancelled. Keep your receipt and do not send again.'; end if;
    if t.expires_at<=clock_timestamp() then raise exception 'This tip request has expired.'; end if;
    if not exists(select 1 from games.haze_links where user_id=t.sender and address=t.sender_address and linked_at<=t.created_at)
      or not exists(select 1 from games.haze_links where user_id=t.recipient and address=t.recipient_address and linked_at<=t.created_at)
    then raise exception 'A wallet link changed. This tip request is no longer valid.'; end if;
    update games.haze_tips set cancelled_at=clock_timestamp() where id=t.id;
  end if;
  return jsonb_build_object('id',t.id,'cancelled',true);
end $$;
revoke all on function public.gry_haze_tip_cancel(uuid) from public,anon,authenticated;
grant execute on function public.gry_haze_tip_cancel(uuid) to authenticated,service_role;

-- Small patches to the existing functions, each checked: an unexpected definition stops the whole script.
do $do$
declare p record; d text; n text;
begin
  for p in select * from (values
    ('public.haze_tip_context(uuid,uuid,text)',$q$raise exception 'Tip not found.'; end if;$q$,
      $q$raise exception 'Tip not found.'; end if;
  if t.cancelled_at is not null then raise exception 'This tip was cancelled. Do not send it.'; end if;$q$),
    ('public.haze_tip_confirm(uuid,uuid,text,integer,text,bigint)','if not found or p_txid is null','if not found or t.cancelled_at is not null or p_txid is null'),
    ('public.community_v1_rpc(jsonb)',$q$when 'gry_haze_tip_begin' then 'tips:write'$q$,$q$when 'gry_haze_tip_begin' then 'tips:write' when 'gry_haze_tip_cancel' then 'tips:write'$q$),
    ('public.community_v1_rpc(jsonb)',$q$when 'gry_haze_tip_begin' then array[$q$,$q$when 'gry_haze_tip_cancel' then array['p_id'] when 'gry_haze_tip_begin' then array[$q$),
    ('public.community_v1_rpc(jsonb)',$q$when 'gry_haze_tip_begin' then r:=$q$,$q$when 'gry_haze_tip_cancel' then r:=public.gry_haze_tip_cancel((a->>'p_id')::uuid);
   when 'gry_haze_tip_begin' then r:=$q$)
  ) as v(f,old,new) loop
    d:=pg_get_functiondef(p.f::regprocedure);
    if position(p.new in d)>0 then continue; end if;
    n:=replace(d,p.old,p.new);
    if length(n)-length(d)<>length(p.new)-length(p.old) then raise exception '% did not match the expected definition; nothing changed',p.f; end if;
    execute n;
  end loop;
end $do$;
notify pgrst,'reload schema';
commit;
