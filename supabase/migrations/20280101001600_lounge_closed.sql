-- The 라운지 (site-wide chat) closed on 2026-12-25. The site no longer has it; tabs opened before the deploy still can
-- call lounge_send. This makes the server refuse every new message, from staff too: the insert fails, so nothing is
-- stored or broadcast, and the old tab shows its plain "보내지 못했어요". Idempotent.
--
-- Nothing is deleted. Tables, reports, bans, lounge_report, the admin functions, the 24-hour clean-up job and account
-- deletion work as before, and so does lounge_check, the word filter that comments, reviews and nicknames use.
--
-- Undo (opens the server side again):  drop trigger lounge_closed on public.lounge_messages;

create or replace function public.lounge_closed() returns trigger
language plpgsql set search_path = public as $$
begin
  raise exception 'lounge closed' using errcode = 'P0001';
end; $$;
revoke all on function public.lounge_closed() from public, anon, authenticated;

drop trigger if exists lounge_closed on public.lounge_messages;
create trigger lounge_closed before insert on public.lounge_messages
  for each statement execute function public.lounge_closed();
