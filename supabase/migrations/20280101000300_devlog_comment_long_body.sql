-- A devlog comment may hold up to 3000 characters in the table, so an operator can join a player's comments that were
-- split by the 500-character limit into one. Players still post at most 500 characters: article_comment_post checks it.
alter table public.devlog_comments drop constraint devlog_comments_body_check;
alter table public.devlog_comments add constraint devlog_comments_body_check check (char_length(body) between 1 and 3000);
