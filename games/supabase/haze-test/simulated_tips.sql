-- PH-HAZE-TEST ONLY (project jzkljrxhxxddkgchlhxs). Never run in production.
-- Simulated 1 PEP receipts for the private PondOS test page. A row here is a test label, never proof of payment.
do $$ begin
  if (select count(*) from games.haze_testers)<>2 or not (select beta_only from games.haze_settings where id)
     or not exists(select 1 from pg_proc where proname='haze_test_pep_intent') then
    raise exception 'This script is only for the isolated Haze test project.';
  end if;
end $$;
create table if not exists games.haze_test_sims(
  intent uuid primary key references games.haze_tips(id) on delete cascade,
  receipt_id text not null unique check(receipt_id ~ '^sim-[0-9a-f]{64}$'),
  created_at timestamptz not null default clock_timestamp());
alter table games.haze_test_sims enable row level security;
revoke all on games.haze_test_sims from public,anon,authenticated;

create or replace function public.haze_test_sim_ack(p_intent uuid,p_receipt text) returns jsonb
language plpgsql security definer set search_path to '' as $f$
declare u uuid:=games.haze_require_user(); t games.haze_tips; want text;
begin
  if not exists(select 1 from games.haze_testers where user_id=u) then raise exception 'Testers only.'; end if;
  -- the same row lock as cancel, so a tip is either cancelled or simulated, never both
  select * into t from games.haze_tips where id=p_intent and sender=u for update;
  if not found or not exists(select 1 from games.haze_testers where user_id=t.recipient) then raise exception 'Test tip not found.'; end if;
  if t.cancelled_at is not null then raise exception 'This tip was cancelled.'; end if;
  if t.txid is not null or t.submitted_txid is not null or t.amount_atomic<>100000000 or t.sender_address=t.recipient_address
     or t.created_at<clock_timestamp()-interval '24 hours' then raise exception 'This tip is not a simulated 1 PEP test tip.'; end if;
  want:='sim-'||encode(sha256(convert_to('["haze-test-pond-1","'||t.id||'","'||t.sender_address||'","'||t.recipient_address||'","100000000"]','UTF8')),'hex');
  if p_receipt is distinct from want then raise exception 'The simulated receipt does not match this tip.'; end if;
  insert into games.haze_test_sims(intent,receipt_id) values(t.id,want) on conflict (intent) do nothing;
  return jsonb_build_object('simulated',true,'intent',t.id,'receiptId',want);
end $f$;

create or replace function games.haze_test_no_cancel_after_sim() returns trigger
language plpgsql security definer set search_path to '' as $f$
begin
  if exists(select 1 from games.haze_test_sims where intent=new.id) then raise exception 'This test tip was already simulated and cannot be cancelled or paid.'; end if;
  return new;
end $f$;
drop trigger if exists haze_test_no_cancel_after_sim on games.haze_tips;
create trigger haze_test_no_cancel_after_sim before update of cancelled_at,submitted_txid,txid on games.haze_tips
  for each row execute function games.haze_test_no_cancel_after_sim();

-- The caller's own test tips from the last 24 hours, sent and received.
create or replace function public.haze_test_sims() returns jsonb
language plpgsql stable security definer set search_path to '' as $f$
declare u uuid:=games.haze_require_user();
begin
  if not exists(select 1 from games.haze_testers where user_id=u) then raise exception 'Testers only.'; end if;
  return coalesce((select jsonb_agg(x order by x->>'created_at' desc) from (
    select jsonb_build_object('id',t.id,'mine',t.sender=u,'recipient_id',t.recipient,'message_id',t.message_id,'sender_nick',t.sender_nick,
      'sender',t.sender_address,'address',t.recipient_address,'recipient',t.recipient_nick,'amount_atomic',t.amount_atomic::text,
      'reaction',t.reaction,'note',t.note,'created_at',t.created_at,'expires_at',t.expires_at,'receiptId',s.receipt_id,
      'state',case when s.intent is not null then 'simulated' when t.cancelled_at is not null then 'cancelled'
        when t.txid is not null or t.submitted_txid is not null then 'other' when t.expires_at<=clock_timestamp() then 'expired' else 'open' end) x
    from games.haze_tips t left join games.haze_test_sims s on s.intent=t.id
    where (t.sender=u or t.recipient=u) and t.created_at>clock_timestamp()-interval '24 hours' order by t.created_at desc limit 20) q),'[]'::jsonb);
end $f$;
revoke all on function public.haze_test_sim_ack(uuid,text),public.haze_test_sims(),games.haze_test_no_cancel_after_sim() from public,anon,authenticated;
grant execute on function public.haze_test_sim_ack(uuid,text),public.haze_test_sims() to authenticated;
