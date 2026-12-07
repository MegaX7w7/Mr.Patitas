alter table public.profiles
  drop constraint if exists profiles_full_name_length_check;

alter table public.profiles
  add constraint profiles_full_name_length_check
  check (char_length(full_name) <= 120) not valid;

revoke update on public.profiles from public, anon, authenticated;
grant update (full_name) on public.profiles to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    pg_catalog.left(pg_catalog.btrim(COALESCE(new.raw_user_meta_data ->> 'full_name', '')), 120)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.update_product_search_vector() from public, anon, authenticated;
