-- The live news no longer tells who claimed a new Slitherlink map (the owner, 12/29: drop the claims, keep the takes). It was
-- the most frequent line by far. Only live_on_slither() changes, less its first branch; running it twice changes nothing.
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101007100_live_no_new_maps.sql
create or replace function public.live_on_slither() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if old.holder is distinct from new.holder and old.published_at is not null then
    perform public.live_emit('slither_take', 'slitherlink', public.live_name(new.holder), public.live_name(old.holder),
      case when old.holder is null then null else public.slither_took(new.holder, old.holder) end);
  end if;
  return new;
exception when others then return new;
end $$;
