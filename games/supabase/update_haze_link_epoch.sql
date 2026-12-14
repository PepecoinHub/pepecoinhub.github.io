-- Haze Quick Tips: link revision (linked_at) for remote revocation. Repeatable. Run once in the Supabase SQL editor.
-- games.haze_links.linked_at already changes on every link and relink (unlink deletes the row), so it works as the
-- link revision Haze asked for. Both the link response and gry_haze_status return it in the SAME text format,
-- because the Hub compares the two strings. Adds a field only: older Hub and Haze builds ignore it.
begin;
create or replace function games.haze_link_epoch(t timestamptz) returns text
language sql immutable set search_path='' as $$
  select to_char(t at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
$$;
revoke all on function games.haze_link_epoch(timestamptz) from public,anon,authenticated;

create or replace function public.gry_haze_status() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid(); l games.haze_links;
begin
  select * into l from games.haze_links where user_id=u;
  return jsonb_build_object('enabled',games.haze_open(u),
    'address',l.address,
    'linked_at',case when l.address is null then null else games.haze_link_epoch(l.linked_at) end,
    'pending',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'sender',t.sender_address,'address',t.recipient_address,
      'recipient',t.recipient_nick,'message_id',t.message_id,'amount_atomic',t.amount_atomic::text,'reaction',t.reaction,'note',t.note,
      'created_at',t.created_at,'expires_at',t.expires_at,'txid',t.submitted_txid)) from
      (select * from games.haze_tips where sender=u and submitted_txid is not null and confirmed_at is null
        and expires_at+interval '2 hours'>clock_timestamp() order by created_at desc limit 20) t),'[]'::jsonb));
end $$;

create or replace function public.haze_link_finish(p_user uuid,p_nonce text,p_address text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_at timestamptz;
begin
  if not games.haze_open(p_user) or games.discord_identity(p_user) is null then raise exception 'Haze linking unavailable.'; end if;
  -- The edge verifier calls this only after checking the exact signature and checksum.
  update games.haze_challenges set used_at=clock_timestamp()
    where user_id=p_user and nonce=p_nonce and used_at is null and expires_at>clock_timestamp();
  if not found then raise exception 'This wallet-link request was already used.'; end if;
  insert into games.haze_links(user_id,address) values(p_user,p_address)
    on conflict(user_id) do update set address=excluded.address,linked_at=clock_timestamp()
    returning linked_at into v_at;
  insert into games.passport_badges(user_id,badge_id) values(p_user,'haze_linked') on conflict do nothing;
  return jsonb_build_object('address',p_address,'badge','haze_linked','linked_at',games.haze_link_epoch(v_at));
end $$;

revoke all on function public.gry_haze_status() from public,anon,authenticated;
grant execute on function public.gry_haze_status() to authenticated;
revoke all on function public.haze_link_finish(uuid,text,text) from public,anon,authenticated;
grant execute on function public.haze_link_finish(uuid,text,text) to service_role;
commit;
