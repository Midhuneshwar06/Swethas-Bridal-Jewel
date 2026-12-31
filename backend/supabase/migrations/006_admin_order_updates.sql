drop policy if exists "Admin update orders" on public.orders;
create policy "Admin update orders" on public.orders
for update to authenticated
using (public.is_admin())
with check (public.is_admin());
