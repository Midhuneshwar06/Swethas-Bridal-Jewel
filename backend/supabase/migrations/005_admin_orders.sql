alter table public.orders
add column if not exists customer_name text;

alter table public.profiles
add column if not exists email text;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, role, name, email) values (
    new.id,
    case when lower(new.email) in ('admin1@xyz.com', 'admin2@xyz.com', 'admin3@xyz.com') then 'admin' else 'customer' end,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    lower(new.email)
  )
  on conflict (id) do update
  set email = coalesce(excluded.email, public.profiles.email),
      name = coalesce(public.profiles.name, excluded.name);
  return new;
end; $$;

insert into public.profiles(id, role, name, email)
select
  u.id,
  case when lower(u.email) in ('admin1@xyz.com', 'admin2@xyz.com', 'admin3@xyz.com') then 'admin' else 'customer' end,
  coalesce(u.raw_user_meta_data->>'name', split_part(u.email, '@', 1)),
  lower(u.email)
from auth.users u
on conflict (id) do update
set email = coalesce(excluded.email, public.profiles.email),
    name = coalesce(public.profiles.name, excluded.name),
    role = case
      when lower(excluded.email) in ('admin1@xyz.com', 'admin2@xyz.com', 'admin3@xyz.com') then 'admin'
      else public.profiles.role
    end;

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

drop policy if exists "Admin read profiles" on public.profiles;
create policy "Admin read profiles" on public.profiles
for select to authenticated
using (public.is_admin());

drop policy if exists "Admin read all orders" on public.orders;
create policy "Admin read all orders" on public.orders
for select to authenticated
using (public.is_admin());

update public.orders o
set customer_name = p.name
from public.profiles p
where o.user_id = p.id
  and (o.customer_name is null or btrim(o.customer_name) = '')
  and p.name is not null;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.auto_confirm_admin_user() from public, anon, authenticated;
