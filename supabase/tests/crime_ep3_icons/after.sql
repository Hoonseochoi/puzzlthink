select pg_temp.ok('undo: every function is what it was', not exists (select 1 from defs d where md5(pg_get_functiondef(d.sig::regprocedure)) <> d.h));
select pg_temp.ok('undo: and may be called by the same roles', not exists (select 1 from defs d join pg_proc p on p.oid = d.sig::regprocedure where p.proacl::text is distinct from d.acl));
select pg_temp.ok('undo: both checks are what they were', (select count(*) = 2 and bool_and(md5(pg_get_constraintdef(p.oid)) = c.h) from cons c join pg_constraint p on p.conname = c.conname));
select pg_temp.ok('undo: no pg icon is left, held or worn', not exists (select 1 from public.profile_icons where icon like 'pg-%') and not exists (select 1 from public.stone_choices where stone like 'pg-%'));
select pg_temp.ok('undo: the EP.2 icon is worn again', pg_temp.wears(200) = 'pm-true');
do $$ begin raise notice 'DONE'; end $$;
