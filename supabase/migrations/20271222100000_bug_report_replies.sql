-- 제보 답변을 사이트 안에서도 (owner 12/12: "메일 답장이 계속 안 가지는데"). Replies to player reports go out by mail
-- from contact@, and some never arrive: the player's Gmail is full (452 4.2.2 OverQuotaTemp, the storage it shares
-- with Google Photos and Drive). So a reply is also kept on the report, and the player sees it in a popup the next
-- time they open the site signed in (components/ReportReplies).
--
--   bug_reports.reply / replied_at   the answer, written by the operator (postgres) with the mail or instead of it:
--     update public.bug_reports set reply = '<text>', replied_at = now() where id = '<uuid>';
--   bug_reports.reply_seen_at        set when the player closes the popup (or on their own reports page later)
--   my_report_replies()              the signed-in player's replies not seen yet, oldest first (at most 5)
--   seen_report_reply(id)            marks one of their own replies seen
--
-- Only the reporter's own rows (user_id = auth.uid()); reports sent signed out have no user_id and stay mail-only.
-- Idempotent. Rollback at the end.

alter table public.bug_reports add column if not exists reply text;
alter table public.bug_reports add column if not exists replied_at timestamptz;
alter table public.bug_reports add column if not exists reply_seen_at timestamptz;
create index if not exists bug_reports_reply_unseen on public.bug_reports (user_id) where reply is not null and reply_seen_at is null;

create or replace function public.my_report_replies()
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'game', b.game, 'category', b.category, 'sent_at', b.created_at,
                                               'message', left(b.message, 160), 'reply', b.reply, 'replied_at', b.replied_at)
                            order by b.replied_at), '[]'::jsonb)
  from (select * from public.bug_reports
         where auth.uid() is not null and user_id = auth.uid() and reply is not null and reply_seen_at is null
         order by replied_at limit 5) b;
$$;

create or replace function public.seen_report_reply(p_id uuid)
returns boolean language sql volatile security definer set search_path to 'public'
as $$
  with u as (update public.bug_reports set reply_seen_at = now()
              where id = p_id and auth.uid() is not null and user_id = auth.uid() and reply is not null and reply_seen_at is null
              returning 1)
  select exists (select 1 from u);
$$;

revoke all on function public.my_report_replies() from public;
revoke all on function public.seen_report_reply(uuid) from public;
grant execute on function public.my_report_replies() to authenticated;
grant execute on function public.seen_report_reply(uuid) to authenticated;
notify pgrst, 'reload schema';

-- Rollback:
--   drop function if exists public.seen_report_reply(uuid); drop function if exists public.my_report_replies();
--   drop index if exists public.bug_reports_reply_unseen;
--   alter table public.bug_reports drop column if exists reply_seen_at, drop column if exists replied_at, drop column if exists reply;
