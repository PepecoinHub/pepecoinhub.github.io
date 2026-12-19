-- LAN Party: a chat poll with a goal (owner, 2026-12-19, Pepmas Eve).
-- Builds on update_chat_polls.sql and update_chat_polls_pin.sql (both live).
--
--  * games.polls.goal: when set, the ballot shows "🎁 n / goal votes to unwrap the gift" with a bar,
--    and "Unwrapped!" once the goal is reached. Polls without a goal look the same as before.
--  * games.chat_poll_card carries "goal" for the page.
--
-- Run once in the Supabase SQL editor. Safe to run again.
begin;

alter table games.polls add column if not exists goal integer check (goal is null or goal between 1 and 100000);

create or replace function games.chat_poll_card(p games.polls, u uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select games.poll_view(p, u) || jsonb_build_object('chat_id', p.chat_id, 'pinned', p.pinned_at is not null, 'goal', p.goal,
    'voters', (select count(*) from games.poll_votes v where v.poll_id = p.id),
    'by', (select pr.nick from games.profiles pr where pr.user_id = p.created_by));
$$;
revoke all on function games.chat_poll_card(games.polls, uuid) from public, anon, authenticated;

commit;

-- ===== START of the Pepmas Eve poll: run ONLY when the owner says go =====
-- Posts "📊 Poll: Will you be in the pond on Pepmas Eve? 🎁" as Byl, pins it, goal 100,
-- open until the Pepmas Eve drop opens (24 XII 00:00 Warsaw = 23 XII 23:00 UTC).
--
-- with m as (
--   insert into games.lobby_chat(user_id, nick, verified, body)
--   values ('76cddf4c-7619-4210-866b-4416cbb5cb78', 'Byl', true, '📊 Poll: Will you be in the pond on Pepmas Eve? 🎁')
--   returning id)
-- insert into games.polls (id, question, options, opens_at, closes_at, created_by, chat_id, goal, pinned_at)
-- select 'cp_pepmas_eve', 'Will you be in the pond on Pepmas Eve? 🎁',
--   '[{"id":"a","label":"Yes 🐸"},{"id":"b","label":"Wouldn''t miss it 🎁"},{"id":"c","label":"Maybe"}]'::jsonb,
--   now(), '2026-12-23 23:00:00+00', '76cddf4c-7619-4210-866b-4416cbb5cb78', m.id, 100, now()
-- from m;
-- update games.polls set pinned_at = null where pinned_at is not null and id <> 'cp_pepmas_eve';
