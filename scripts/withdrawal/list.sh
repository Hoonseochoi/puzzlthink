#!/bin/sh
# 탈퇴 요청 목록: members who pressed 회원탈퇴 and whose data is still to be deleted, oldest first. Read-only.
#   scripts/withdrawal/list.sh
# token_expired = more than an hour since the request, so no old access token is left. Delete after that:
#   docker exec supabase-db psql -U postgres -d postgres -c "select public.delete_account_data('<user_id>')"
set -eu
docker exec -i -e PGOPTIONS='-c default_transaction_read_only=on' supabase-db psql -U postgres -d "${DB:-postgres}" -X -v ON_ERROR_STOP=1 <<'SQL'
select w.user_id, to_char(w.requested_at at time zone 'Asia/Seoul', 'YYYY-MM-DD HH24:MI') as requested_at_kst,
       p.nickname, w.requested_at < now() - interval '1 hour' as token_expired,
       to_char((w.requested_at + interval '7 days') at time zone 'Asia/Seoul', 'YYYY-MM-DD') as delete_by
  from public.account_withdrawals w left join public.profiles p on p.id = w.user_id
 where w.status = 'pending' order by w.requested_at;
SQL
