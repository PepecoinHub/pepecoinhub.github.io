-- Airdrops for guests too (owner, 2 Jan 2027): the host of a timed airdrop picks who may join.
--   guests = false (default): frens with Discord and a linked Haze wallet, exactly as before.
--   guests = true: also guests, and Discord frens without Haze, with a pasted PEP address.
-- Same guard rails as the PEP Drop: the human check (games.gdrop_human), one guest per network, one address per drop,
-- an address stays with its player for 30 days. The server also checks the checksum of a pasted address, because one
-- wrong address would stop the host's whole payout. Trivia and Say the word stay for linked frens (they need the chat ✓).
-- Airdrops may last up to 12 hours (was 10), and the host has 12 hours to approve rounds of 5 minutes and longer
-- (was: longer than 10 minutes; shorter ones still 30 minutes).
-- Nothing is paid here: the host still approves every payout in Haze.
-- Run after update_haze_group_modes.sql and update_gdrop_human.sql. Patches the live functions and stops if they look
-- different than expected. Safe to run again.
begin;
alter table games.haze_groups add column if not exists guests boolean not null default false;
alter table games.haze_group_entries add column if not exists guest boolean not null default false;
alter table games.haze_group_entries add column if not exists ip_hash text;
create index if not exists haze_group_entries_address on games.haze_group_entries(address, created_at) where guest;

-- P-address with a correct Base58Check checksum (version byte 56)
create or replace function games.pep_address_ok(a text) returns boolean language plpgsql immutable set search_path='' as $$
declare v numeric:=0;b bytea:=decode(repeat('00',25),'hex');i integer;
begin
 if a is null or a !~ '^P[1-9A-HJ-NP-Za-km-z]{33}$' then return false;end if;
 for i in 1..length(a) loop v:=v*58+position(substr(a,i,1) in '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz')-1;end loop;
 for i in reverse 24..0 loop b:=set_byte(b,i,mod(v,256)::integer);v:=div(v,256);end loop;
 return v=0 and get_byte(b,0)=56 and substr(sha256(sha256(substr(b,1,21))),1,4)=substr(b,22,4);
end $$;

-- The list of who gets paid. Each address once (a linked fren wins over a guest entry), never the host's own address.
create or replace function games.haze_group_seal(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare g games.haze_groups;
begin
 select * into g from games.haze_groups where id=p_id for update;
 if not found or g.state<>'open' then return;end if;
 if clock_timestamp()<g.closes_at and (select count(*) from games.haze_group_entries where group_id=p_id and qualified)<g.max_winners then return;end if;
 insert into games.haze_group_recipients(group_id,user_id,nick,address,amount_atomic,ordinal)
 select p_id,e.user_id,e.nick,e.address,100000000,row_number()over(order by e.created_at,e.user_id)::integer
 from (select distinct on (x.address) x.* from games.haze_group_entries x
   left join games.haze_links l on l.user_id=x.user_id and l.address=x.address
   where x.group_id=p_id and x.qualified and x.address<>g.sender_address
   and case when x.guest then g.guests else l.user_id is not null and games.discord_identity(x.user_id) is not null end
   and not exists(select 1 from games.lobby_mutes m where m.user_id=x.user_id and m.until>clock_timestamp())
   order by x.address,x.guest,x.created_at,x.user_id)e
 order by e.created_at,e.user_id limit g.max_winners;
 perform games.haze_group_split(p_id);
end $$;

-- Join with a pasted address: guests, and Discord frens without a linked wallet.
create or replace function public.gry_haze_group_join_address(p_id uuid,p_address text,p_nick text default '') returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();a text:=btrim(coalesce(p_address,''));g games.haze_groups;ip text:=games.client_ip_hash();ver boolean;same integer;prev boolean;nk text;
begin
 if u is null then raise exception 'Sign in first (as a guest or with Discord).';end if;
 if not (games.haze_open(null) and coalesce((select groups_enabled from games.haze_settings where id),false)) then raise exception 'Community tips are not enabled yet.';end if;
 select * into g from games.haze_groups where id=p_id for update;
 if g.id is null or g.mode<>'airdrop' then raise exception 'Choose an airdrop to join.';end if;
 if not g.guests then raise exception 'This airdrop is for frens with Discord and a linked Haze wallet.';end if;
 if exists(select 1 from games.haze_group_entries where group_id=p_id and user_id=u) then return jsonb_build_object('joined',true);end if;
 if g.state<>'open' or clock_timestamp()>=g.closes_at then raise exception 'This airdrop is closed.';end if;
 if u=g.owner then raise exception 'This is your own airdrop.';end if;
 if exists(select 1 from games.lobby_mutes where user_id=u and until>clock_timestamp()) then raise exception 'You cannot join while muted.';end if;
 if not games.pep_address_ok(a) then raise exception 'That is not a valid PEP address. Copy it again from your wallet (it starts with P).';end if;
 if a=g.sender_address then raise exception 'That is the host''s address.';end if;
 if exists(select 1 from games.haze_links where address=a) then raise exception 'This address is linked to a Haze wallet in the pond. Log on with Discord and join with that account.';end if;
 if ip is null then raise exception 'Joining needs a normal connection. Try again, or log on with Discord.';end if;
 ver:=games.discord_identity(u) is not null;
 if games.gdrop_human_needed(u) and not exists(select 1 from games.human_passes h where h.user_id=u and h.expires_at>now()) then
   raise exception 'HUMAN_CHECK: one quick human check first, then you are in.';end if;
 select count(*) into same from games.haze_group_entries where group_id=p_id and ip_hash=ip;
 if same>0 and not ver then raise exception 'Someone on this network already joined this airdrop. One guest per network: log on with Discord to join from a shared network.';end if;
 if same>=3 then raise exception 'This network already has 3 entries in this airdrop.';end if;
 if exists(select 1 from games.haze_group_entries where group_id=p_id and address=a) then raise exception 'That address is already in this airdrop.';end if;
 -- the PEP Drop rule: older guest entries do not block a Discord fren, the same network, or a guest who used this address before
 with used as (
   select e.user_id,e.verified,e.ip_hash from games.gdrop_entries e where e.address=a and e.created_at>now()-interval '30 days'
   union all
   select e.user_id,games.discord_identity(e.user_id) is not null,e.ip_hash from games.haze_group_entries e where e.address=a and e.guest and e.created_at>now()-interval '30 days')
 select bool_or(x.verified) into prev from used x where x.user_id<>u
   and (x.verified or not (ver or x.ip_hash=ip or exists(select 1 from used o where o.user_id=u)));
 if prev then raise exception 'This address belongs to a Discord account. Log on with that account to join.';end if;
 if prev is not null then raise exception 'This address joined earlier from another guest login. Log on with Discord to use it here.';end if;
 nk:=left(btrim(regexp_replace(coalesce(nullif((select nick from games.profiles where user_id=u),''),p_nick,''),'[[:cntrl:]<>]','','g')),20);
 if nk='' or games.is_profane(nk) or games.is_blocked(nk) then nk:='Fren';end if;
 insert into games.haze_group_entries(group_id,user_id,nick,address,qualified,guest,ip_hash)
 values(p_id,u,nk||case when ver then '' else ' (guest)' end,a,true,true,ip);
 delete from games.human_passes where user_id=u;
 if (select count(*) from games.haze_group_entries where group_id=p_id and qualified)>=g.max_winners then perform games.haze_group_seal(p_id);end if;
 return jsonb_build_object('joined',true);
end $$;

-- Patch the live create function and the two lists (only the lines named here change).
do $do$
declare d text;
begin
 d:=pg_get_functiondef('public.gry_haze_group_create(jsonb)'::regprocedure);
 if position('gst boolean' in d)=0 then
   if position('n integer;sa text;' in d)=0 or position($q$'answer','selected'))$q$ in d)=0 or position('if n=0 or n>2000 then' in d)=0
     or position('set max_winners=least(max_winners,n) where id=g.id;' in d)=0 or position($q$ if md in ('all','selected'$q$ in d)=0 then
     raise exception 'gry_haze_group_create looks different than expected; nothing changed.';end if;
   d:=replace(d,'n integer;sa text;',$q$n integer;sa text;gst boolean:=coalesce((p_options->>'guests')::boolean,false);$q$);
   d:=replace(d,$q$'answer','selected'))$q$,$q$'answer','selected','guests'))$q$);
   d:=replace(d,$q$ if md in ('all','selected'$q$,$q$ if gst and md<>'airdrop' then raise exception 'Only a timed airdrop can be open to guests.';end if; if md in ('all','selected'$q$);
   d:=replace(d,'if n=0 or n>2000 then','if (n=0 and not gst) or n>2000 then');
   d:=replace(d,'set max_winners=least(max_winners,n) where id=g.id;','set max_winners=case when gst then max_winners else least(max_winners,n) end,guests=gst where id=g.id;');
   execute d;
 end if;
 if position('secs>43200' in d)=0 then
   if position('secs>36000' in d)=0 then raise exception 'gry_haze_group_create has another airdrop length than expected; nothing changed.';end if;
   execute replace(replace(d,'secs>36000','secs>43200'),'Airdrops last 10 seconds to 600 minutes.','Airdrops last 10 seconds to 12 hours.');
 end if;
 d:=pg_get_functiondef('games.haze_group_split(uuid)'::regprocedure);
 if position($q$interval '4 minutes'$q$ in d)=0 then
   if position($q$g.closes_at-g.created_at>interval '10 minutes'$q$ in d)=0 then raise exception 'haze_group_split looks different than expected; nothing changed.';end if;
   execute replace(d,$q$g.closes_at-g.created_at>interval '10 minutes'$q$,$q$g.closes_at-g.created_at>interval '4 minutes'$q$);
 end if;
 d:=pg_get_functiondef('public.gry_haze_groups()'::regprocedure);
 if position($q$'guests',g.guests$q$ in d)=0 then
   if position($q$'entries',(select$q$ in d)=0 then raise exception 'gry_haze_groups looks different than expected; nothing changed.';end if;
   execute replace(d,$q$'entries',(select$q$,$q$'guests',g.guests,'entries',(select$q$);
 end if;
 -- a guest sees their own "You are in" and their own share; nothing about anybody else
 d:=pg_get_functiondef('public.gry_haze_groups_public()'::regprocedure);
 if position($q$'guests',g.guests$q$ in d)=0 then
   if position($q$'entries',(select$q$ in d)=0 then raise exception 'gry_haze_groups_public looks different than expected; nothing changed.';end if;
   execute replace(d,$q$'entries',(select$q$,$q$'guests',g.guests,'joined',exists(select 1 from games.haze_group_entries e where e.group_id=g.id and e.user_id=auth.uid()),'won',(select r.amount_atomic::text from games.haze_group_recipients r where r.group_id=g.id and r.user_id=auth.uid()),'entries',(select$q$);
 end if;
end $do$;

revoke all on function games.pep_address_ok(text),games.haze_group_seal(uuid) from public,anon,authenticated;
revoke all on function public.gry_haze_group_join_address(uuid,text,text) from public,anon,authenticated;
grant execute on function public.gry_haze_group_join_address(uuid,text,text) to authenticated;
commit;
