-- Haze tips in other Scrypt coins (owner 2026-12-14): DOGE and LTC first, more Scrypt coins later as one row in
-- games.haze_coin_assets. Built NEXT TO the PEP tables and functions: nothing here changes PEP tips, groups, Frog
-- Post, PEP Spotted or the Pepmas drops. Every coin starts disabled and, once enabled, only for games.haze_testers
-- (beta_only) until the owner opens it. No balances, deposits, keys or custody: the Hub stores public addresses,
-- tip intents and receipts; payments are signed in Haze and verified on chain by the haze-wallet Edge Function.
-- Safe to run again.
begin;

create table if not exists games.haze_coin_assets (
  asset text primary key check (asset ~ '^[A-Z]{2,6}$'),
  network text not null unique check (network ~ '^[a-z]{3,20}$'),
  name text not null check (length(name) between 2 and 30),
  enabled boolean not null default false,
  beta_only boolean not null default true,
  min_atomic numeric(20,0) not null check (min_atomic > 0),
  max_atomic numeric(20,0) not null,
  confirmations integer not null check (confirmations between 1 and 100),
  explorer_tx text not null check (explorer_tx ~ '^https://[a-z0-9.-]+/[A-Za-z0-9/._-]*$'),
  sort integer not null default 100,
  check (max_atomic >= min_atomic)
);
-- Limits and confirmations are placeholders until Haze confirms them; the explorer is only the receipt link.
insert into games.haze_coin_assets(asset,network,name,min_atomic,max_atomic,confirmations,explorer_tx,sort) values
  ('DOGE','dogecoin','Dogecoin',100000000,100000000000000,6,'https://dogechain.info/tx/',10),
  ('LTC','litecoin','Litecoin',100000,10000000000,6,'https://litecoinspace.org/tx/',20)
on conflict (asset) do nothing;
alter table games.haze_coin_assets enable row level security;
revoke all on games.haze_coin_assets from public,anon,authenticated;

create or replace function games.haze_coin_open(u uuid, a text) returns boolean
language sql stable security definer set search_path='' as $$
  select games.haze_open(u) and coalesce((select c.enabled and (not c.beta_only or (u is not null and exists(
    select 1 from games.haze_testers t where t.user_id=u))) from games.haze_coin_assets c where c.asset=a),false)
$$;
revoke all on function games.haze_coin_open(uuid,text) from public,anon,authenticated;

create or replace function games.haze_coin_address_ok(a text, addr text) returns boolean
language sql immutable set search_path='' as $$
  -- Shape only; the Edge Function derives the address from the signing key (checksum included).
  select case a
    when 'DOGE' then addr ~ '^D[1-9A-HJ-NP-Za-km-z]{33}$'
    when 'LTC' then addr ~ '^ltc1q[02-9ac-hj-np-z]{38}$'
    else false end
$$;
revoke all on function games.haze_coin_address_ok(text,text) from public,anon,authenticated;

create or replace function games.haze_coin_epoch(t timestamptz) returns text
language sql immutable set search_path='' as $$ select to_char(t at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') $$;
revoke all on function games.haze_coin_epoch(timestamptz) from public,anon,authenticated;

create table if not exists games.haze_coin_links (
  user_id uuid not null references auth.users(id) on delete cascade,
  asset text not null references games.haze_coin_assets(asset),
  address text not null,
  link_id uuid not null default gen_random_uuid(),
  linked_at timestamptz not null default clock_timestamp(),
  primary key (user_id, asset),
  unique (asset, address),
  check (games.haze_coin_address_ok(asset, address))
);
create table if not exists games.haze_coin_challenges (
  user_id uuid not null references auth.users(id) on delete cascade,
  asset text not null references games.haze_coin_assets(asset),
  nonce text not null unique check (nonce ~ '^[a-f0-9]{64}$'),
  issued_at timestamptz not null, expires_at timestamptz not null, used_at timestamptz,
  checks integer not null default 0, last_checked_at timestamptz,
  primary key (user_id, asset)
);
create table if not exists games.haze_coin_tips (
  id uuid primary key default gen_random_uuid(),
  asset text not null references games.haze_coin_assets(asset),
  sender uuid not null references auth.users(id) on delete cascade,
  recipient uuid not null references auth.users(id) on delete cascade,
  message_id bigint references games.lobby_chat(id) on delete set null,
  sender_address text not null, recipient_address text not null,
  sender_link_id uuid not null, recipient_link_id uuid not null,
  sender_linked_at timestamptz not null, recipient_linked_at timestamptz not null,
  sender_nick text not null, recipient_nick text not null,
  amount_atomic numeric(20,0) not null check (amount_atomic > 0),
  reaction text not null check (reaction in ('heart','applause','rocket')),
  note text not null default '' check (length(note) <= 160),
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null default clock_timestamp() + interval '30 minutes',
  submitted_txid text check (submitted_txid ~ '^[a-f0-9]{64}$'),
  txid text check (txid ~ '^[a-f0-9]{64}$'),
  output_index integer check (output_index >= 0),
  block_hash text, block_time bigint, confirmed_at timestamptz,
  last_checked_at timestamptz, checks integer not null default 0,
  check (sender <> recipient and sender_address <> recipient_address)
);
create index if not exists haze_coin_tip_sender on games.haze_coin_tips(sender, created_at);
create index if not exists haze_coin_tip_messages on games.haze_coin_tips(message_id, confirmed_at);
-- One transaction pays one tip, per chain.
create table if not exists games.haze_coin_transactions (
  asset text not null, txid text not null check (txid ~ '^[a-f0-9]{64}$'), intent uuid not null unique,
  primary key (asset, txid)
);
alter table games.haze_coin_links enable row level security;
alter table games.haze_coin_challenges enable row level security;
alter table games.haze_coin_tips enable row level security;
alter table games.haze_coin_transactions enable row level security;
revoke all on games.haze_coin_links,games.haze_coin_challenges,games.haze_coin_tips,games.haze_coin_transactions from public,anon,authenticated;

create or replace function games.haze_coin_require(a text) returns uuid
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
  if u is null or games.discord_identity(u) is null then raise exception 'Sign in with Discord to use Haze tips.'; end if;
  if not games.haze_coin_open(u, a) then raise exception 'Tips in % are not available yet.', coalesce(a,'this coin'); end if;
  return u;
end $$;
revoke all on function games.haze_coin_require(text) from public,anon,authenticated;

-- The v2 request Haze reviews (field names from the Haze v2 contract) plus display fields for the Hub.
create or replace function games.haze_coin_request(t games.haze_coin_tips) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('type','haze:tip-request','version',2,'id',t.id,'asset',t.asset,
    'network',(select network from games.haze_coin_assets where asset=t.asset),
    'sender',t.sender_address,'recipient',t.recipient_address,'amountAtomic',t.amount_atomic::text,
    'expiresAt',(extract(epoch from t.expires_at)*1000)::bigint,
    'linkId',t.sender_link_id,'linkedAt',games.haze_coin_epoch(t.sender_linked_at),
    'recipientLinkId',t.recipient_link_id,'recipientLinkedAt',games.haze_coin_epoch(t.recipient_linked_at))
$$;
revoke all on function games.haze_coin_request(games.haze_coin_tips) from public,anon,authenticated;

create or replace function public.gry_coin_status() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
  return jsonb_build_object(
    'assets',coalesce((select jsonb_agg(jsonb_build_object('asset',c.asset,'network',c.network,'name',c.name,
      'min_atomic',c.min_atomic::text,'max_atomic',c.max_atomic::text,'explorer_tx',c.explorer_tx) order by c.sort)
      from games.haze_coin_assets c where games.haze_coin_open(u,c.asset)),'[]'::jsonb),
    'links',coalesce((select jsonb_object_agg(l.asset,jsonb_build_object('address',l.address,'link_id',l.link_id,
      'linked_at',games.haze_coin_epoch(l.linked_at))) from games.haze_coin_links l where l.user_id=u and u is not null),'{}'::jsonb),
    'pending',coalesce((select jsonb_agg(games.haze_coin_request(t)||jsonb_build_object('txid',t.submitted_txid,
      'message_id',t.message_id,'recipient_nick',t.recipient_nick,'reaction',t.reaction,'created_at',t.created_at,'expires_at_ts',t.expires_at))
      from (select * from games.haze_coin_tips where u is not null and sender=u and submitted_txid is not null and confirmed_at is null
        and expires_at+interval '2 hours'>clock_timestamp() order by created_at desc limit 20) t),'[]'::jsonb));
end $$;

create or replace function public.gry_coin_link_begin(p_asset text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=games.haze_coin_require(p_asset); c games.haze_coin_challenges; at timestamptz:=date_trunc('milliseconds',clock_timestamp());
begin
  perform 1 from auth.users where id=u for no key update;
  select * into c from games.haze_coin_challenges where user_id=u and asset=p_asset and issued_at>clock_timestamp()-interval '20 seconds';
  if found then
    if c.used_at is not null or c.expires_at<=clock_timestamp()+interval '60 seconds' or c.checks>=5 then raise exception 'Wait 20 seconds before linking again.'; end if;
  else
    insert into games.haze_coin_challenges(user_id,asset,nonce,issued_at,expires_at)
      values(u,p_asset,replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-',''),at,at+interval '120 seconds')
      on conflict(user_id,asset) do update set nonce=excluded.nonce,issued_at=excluded.issued_at,expires_at=excluded.expires_at,
        used_at=null,checks=0,last_checked_at=null
      returning * into c;
  end if;
  return jsonb_build_object('asset',c.asset,'network',(select network from games.haze_coin_assets where asset=c.asset),
    'audience','https://pepecoinhub.com','account',u::text,'nonce',c.nonce,'expiresAt',(extract(epoch from c.expires_at)*1000)::bigint);
end $$;

-- Edge (service role): the stored challenge, so the signed message is rebuilt from server data only.
create or replace function public.haze_coin_link_context(p_user uuid,p_asset text,p_nonce text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c games.haze_coin_challenges;
begin
  if not games.haze_coin_open(p_user,p_asset) or games.discord_identity(p_user) is null then raise exception 'Linking this coin is unavailable.'; end if;
  select * into c from games.haze_coin_challenges where user_id=p_user and asset=p_asset and nonce=p_nonce and used_at is null and expires_at>clock_timestamp() for update;
  if not found then raise exception 'This wallet-link request expired or was already used.'; end if;
  if c.checks>=5 or c.last_checked_at>clock_timestamp()-interval '1 second' then raise exception 'Too many ownership checks. Start a fresh connection later.'; end if;
  update games.haze_coin_challenges set checks=checks+1,last_checked_at=clock_timestamp() where user_id=p_user and asset=p_asset;
  return jsonb_build_object('asset',c.asset,'network',(select network from games.haze_coin_assets where asset=c.asset),
    'audience','https://pepecoinhub.com','account',p_user::text,'nonce',c.nonce,'expiresAt',(extract(epoch from c.expires_at)*1000)::bigint);
end $$;

create or replace function public.haze_coin_link_finish(p_user uuid,p_asset text,p_nonce text,p_address text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare l games.haze_coin_links;
begin
  if not games.haze_coin_open(p_user,p_asset) or games.discord_identity(p_user) is null then raise exception 'Linking this coin is unavailable.'; end if;
  if not games.haze_coin_address_ok(p_asset,p_address) then raise exception 'Wrong address for this network.'; end if;
  -- The nonce is consumed in the same transaction as the link update.
  update games.haze_coin_challenges set used_at=clock_timestamp()
    where user_id=p_user and asset=p_asset and nonce=p_nonce and used_at is null and expires_at>clock_timestamp();
  if not found then raise exception 'This wallet-link request was already used.'; end if;
  if exists(select 1 from games.haze_coin_links where asset=p_asset and address=p_address and user_id<>p_user) then
    raise exception 'This address is already linked to another account.'; end if;
  -- Every link (also re-linking the same address) gets a fresh link_id and linked_at: Haze drops older approvals.
  insert into games.haze_coin_links(user_id,asset,address) values(p_user,p_asset,p_address)
    on conflict(user_id,asset) do update set address=excluded.address,link_id=gen_random_uuid(),linked_at=clock_timestamp()
    returning * into l;
  return jsonb_build_object('asset',l.asset,'address',l.address,'link_id',l.link_id,'linked_at',games.haze_coin_epoch(l.linked_at));
end $$;

create or replace function public.gry_coin_unlink(p_asset text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
  if u is null then raise exception 'Sign in first.'; end if;
  delete from games.haze_coin_links where user_id=u and asset=p_asset;
  delete from games.haze_coin_challenges where user_id=u and asset=p_asset;
  return jsonb_build_object('asset',p_asset,'unlinked',true);
end $$;

create or replace function public.gry_coin_tip_begin(p_asset text,p_message bigint,p_amount text,p_reaction text,p_note text default '') returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=games.haze_coin_require(p_asset); a games.haze_coin_assets; m games.lobby_chat; s games.haze_coin_links; r games.haze_coin_links;
        t games.haze_coin_tips; n text:=trim(coalesce(p_note,''));
begin
  perform 1 from auth.users where id=u for no key update;
  select * into a from games.haze_coin_assets where asset=p_asset;
  if p_amount is null or p_amount !~ '^[1-9][0-9]{0,19}$' or p_amount::numeric<a.min_atomic or p_amount::numeric>a.max_atomic then
    raise exception 'Choose an amount between % and % %.', trim_scale(a.min_atomic/100000000), trim_scale(a.max_atomic/100000000), a.asset; end if;
  if p_reaction not in ('heart','applause','rocket') or length(n)>160 or n ~ '[[:cntrl:]]' or n ~* '(https?://|www\.|discord\.gg)' or games.has_crypto_address(n) then
    raise exception 'Choose a reaction and a short plain-text note.'; end if;
  if games.is_profane(n) or games.is_blocked(n) then raise exception 'Please choose a different note.'; end if;
  if exists(select 1 from games.lobby_mutes where user_id=u and until>clock_timestamp()) then raise exception 'Tipping in this chat is unavailable while muted.'; end if;
  if (select count(*) from games.haze_coin_tips where sender=u and created_at>clock_timestamp()-interval '1 hour')>=20 then raise exception 'Tip limit reached. Try again later.'; end if;
  if exists(select 1 from games.haze_coin_tips where sender=u and created_at>clock_timestamp()-interval '10 seconds') then raise exception 'Wait 10 seconds before starting another tip.'; end if;
  select * into m from games.lobby_chat where id=p_message and hidden_at is null and created_at>clock_timestamp()-interval '24 hours';
  if not found or not m.verified or games.discord_identity(m.user_id) is null or m.user_id=u then raise exception 'Choose a visible message by another Discord fren.'; end if;
  select * into s from games.haze_coin_links where user_id=u and asset=p_asset;
  select * into r from games.haze_coin_links where user_id=m.user_id and asset=p_asset;
  if s.address is null then raise exception 'Link your % wallet in Haze first.', p_asset; end if;
  if r.address is null then raise exception 'This fren has not linked a % wallet yet.', p_asset; end if;
  insert into games.haze_coin_tips(asset,sender,recipient,message_id,sender_address,recipient_address,sender_link_id,recipient_link_id,
      sender_linked_at,recipient_linked_at,sender_nick,recipient_nick,amount_atomic,reaction,note)
    values(p_asset,u,m.user_id,m.id,s.address,r.address,s.link_id,r.link_id,s.linked_at,r.linked_at,
      coalesce((select nick from games.profiles where user_id=u),'Fren'),m.nick,p_amount::numeric,p_reaction,n)
    returning * into t;
  return games.haze_coin_request(t)||jsonb_build_object('recipient_nick',t.recipient_nick,'reaction',t.reaction,'note',t.note,'message_id',t.message_id);
end $$;

-- Haze's independent lookup (v2 "trustedLookup"): by the unguessable intent id and its asset. It is open only while
-- the tip is unpaid, unexpired and BOTH links are still the ones the intent was made with.
create or replace function public.haze_coin_intent(p_id uuid,p_asset text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare t games.haze_coin_tips; ok boolean;
begin
  select * into t from games.haze_coin_tips where id=p_id and asset=p_asset;
  if not found then return jsonb_build_object('open',false); end if;
  ok := t.confirmed_at is null and t.submitted_txid is null and t.expires_at>clock_timestamp() and games.haze_coin_open(t.sender,t.asset)
    and exists(select 1 from games.haze_coin_links l where l.user_id=t.sender and l.asset=t.asset and l.link_id=t.sender_link_id and l.address=t.sender_address)
    and exists(select 1 from games.haze_coin_links l where l.user_id=t.recipient and l.asset=t.asset and l.link_id=t.recipient_link_id and l.address=t.recipient_address);
  if not ok then return jsonb_build_object('open',false); end if;
  return jsonb_build_object('open',true,'intent',games.haze_coin_request(t));
end $$;

create or replace function public.haze_coin_tip_context(p_user uuid,p_intent uuid,p_asset text,p_txid text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t games.haze_coin_tips; a games.haze_coin_assets;
begin
  if games.discord_identity(p_user) is null then raise exception 'Haze tipping unavailable.'; end if;
  perform 1 from auth.users where id=p_user for no key update;
  if p_txid is null or p_txid !~ '^[a-f0-9]{64}$' then raise exception 'Invalid transaction ID.'; end if;
  select * into t from games.haze_coin_tips where id=p_intent and sender=p_user and asset=p_asset for update;
  if not found then raise exception 'Tip not found.'; end if;
  select * into a from games.haze_coin_assets where asset=t.asset;
  if t.txid is not null and t.txid<>p_txid then raise exception 'This tip already has a transaction. Do not send again.'; end if;
  if t.confirmed_at is null then
    if clock_timestamp()>t.expires_at+interval '2 hours' then raise exception 'Tip check expired. Keep your transaction ID and contact support.'; end if;
    if t.checks>=120 or t.last_checked_at>clock_timestamp()-interval '15 seconds' then raise exception 'Wait at least 15 seconds before checking again.'; end if;
    if (select coalesce(sum(checks),0) from games.haze_coin_tips where sender=p_user and created_at>clock_timestamp()-interval '24 hours')>=2000 then
      raise exception 'Daily payment-check limit reached. Keep your transaction ID and contact support.'; end if;
    update games.haze_coin_tips set last_checked_at=clock_timestamp(),checks=checks+1,submitted_txid=coalesce(submitted_txid,p_txid) where id=t.id;
  end if;
  return jsonb_build_object('id',t.id,'asset',t.asset,'network',a.network,'sender',t.sender_address,'address',t.recipient_address,
    'amount_atomic',t.amount_atomic::text,'min_atomic',a.min_atomic::text,'max_atomic',a.max_atomic::text,'confirmations',a.confirmations,
    'created_at',t.created_at,'expires_at',t.expires_at,'confirmed',t.confirmed_at is not null,'txid',p_txid);
end $$;

create or replace function public.haze_coin_tip_confirm(p_user uuid,p_intent uuid,p_asset text,p_txid text,p_vout integer,p_block text,p_time bigint) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t games.haze_coin_tips;
begin
  select * into t from games.haze_coin_tips where id=p_intent and sender=p_user and asset=p_asset for update;
  if not found or p_txid is null or p_txid !~ '^[a-f0-9]{64}$' or (t.txid is not null and t.txid<>p_txid) or p_vout is null or p_vout<0
    or p_block is null or p_block !~ '^[a-f0-9]{64}$' or p_time is null
    or p_time<extract(epoch from t.created_at)::bigint-30 or p_time>extract(epoch from t.expires_at)::bigint+7200 then
    raise exception 'The verified payment does not match this tip.'; end if;
  if t.confirmed_at is null then
    insert into games.haze_coin_transactions(asset,txid,intent) values(t.asset,p_txid,p_intent);
    update games.haze_coin_tips set txid=p_txid,output_index=p_vout,block_hash=p_block,block_time=p_time,confirmed_at=clock_timestamp() where id=t.id;
    begin perform realtime.send('{}'::jsonb,'tip','lobby-chat',true); exception when others then null; end;
  end if;
  return jsonb_build_object('id',t.id,'asset',t.asset,'state','confirmed','txid',p_txid);
end $$;

-- Per visible message: which coins each author can receive, and confirmed receipts. No addresses, no pending tips.
create or replace function public.gry_coin_chat(p_messages bigint[]) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
  if coalesce(array_length(p_messages,1),0)>120 then raise exception 'Too many messages.'; end if;
  return jsonb_build_object(
    'receivers',coalesce((select jsonb_object_agg(x.user_id,x.assets) from (
      select m.user_id,jsonb_agg(distinct l.asset) as assets from games.lobby_chat m join games.haze_coin_links l on l.user_id=m.user_id
      where m.id=any(p_messages) and m.hidden_at is null and m.created_at>clock_timestamp()-interval '24 hours' and games.haze_coin_open(u,l.asset)
      group by m.user_id) x),'{}'::jsonb),
    'receipts',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'asset',t.asset,'message_id',t.message_id,'sender',t.sender_nick,
      'recipient',t.recipient_nick,'amount_atomic',t.amount_atomic::text,'reaction',t.reaction,'note',t.note,'txid',t.txid,
      'explorer',(select explorer_tx from games.haze_coin_assets where asset=t.asset)||t.txid,'state','confirmed') order by t.confirmed_at)
      from (select t.* from games.haze_coin_tips t join games.lobby_chat m on m.id=t.message_id where t.confirmed_at is not null and m.id=any(p_messages)
        and m.hidden_at is null and m.created_at>clock_timestamp()-interval '24 hours' order by t.confirmed_at desc limit 200) t),'[]'::jsonb));
end $$;

revoke all on function public.gry_coin_status(),public.gry_coin_link_begin(text),public.gry_coin_unlink(text),
  public.gry_coin_tip_begin(text,bigint,text,text,text),public.gry_coin_chat(bigint[]),public.haze_coin_intent(uuid,text) from public,anon,authenticated;
grant execute on function public.gry_coin_status(),public.gry_coin_link_begin(text),public.gry_coin_unlink(text),
  public.gry_coin_tip_begin(text,bigint,text,text,text) to authenticated;
grant execute on function public.gry_coin_chat(bigint[]) to anon,authenticated;
grant execute on function public.haze_coin_intent(uuid,text) to anon,authenticated;
revoke all on function public.haze_coin_link_context(uuid,text,text),public.haze_coin_link_finish(uuid,text,text,text),
  public.haze_coin_tip_context(uuid,uuid,text,text),public.haze_coin_tip_confirm(uuid,uuid,text,text,integer,text,bigint) from public,anon,authenticated;
grant execute on function public.haze_coin_link_context(uuid,text,text),public.haze_coin_link_finish(uuid,text,text,text),
  public.haze_coin_tip_context(uuid,uuid,text,text),public.haze_coin_tip_confirm(uuid,uuid,text,text,integer,text,bigint) to service_role;
commit;
