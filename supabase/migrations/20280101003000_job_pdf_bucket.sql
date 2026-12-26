-- 취업띵크 mock exams as PDF: a private Storage bucket that only signed-in members can read. The page asks for a signed
-- address that works for one minute (src/lib/jobApi.ts, jobPdfUrl). Nobody but the service role can write: storage.objects
-- has row level security on and this is its only policy for the bucket.
-- Files are uploaded by scripts/job-think/upload-pdf.sh, after this.
-- Not applied automatically: run by hand on supabase-db. Until then 「PDF 내려받기」 tells members to save from the print
-- page. Safe to run again. Rollback: drop the policy; delete the files and the bucket through the Storage API or Studio.

begin;
set local lock_timeout = '4s';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('job-pdf', 'job-pdf', false, 5242880, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "job-pdf: members read" on storage.objects;
create policy "job-pdf: members read" on storage.objects for select to authenticated
  using (bucket_id = 'job-pdf' and (select auth.uid()) is not null);

commit;
