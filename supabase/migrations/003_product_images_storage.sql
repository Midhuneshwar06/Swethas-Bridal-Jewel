insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('product-images','product-images',true,5242880,array['image/jpeg','image/png','image/webp','image/gif'])
on conflict(id) do update set public=true;

drop policy if exists "Public product images" on storage.objects;
create policy "Public product images" on storage.objects for select
using(bucket_id='product-images');

drop policy if exists "Admin upload product images" on storage.objects;
create policy "Admin upload product images" on storage.objects for insert to authenticated
with check(bucket_id='product-images' and (select role from public.profiles where id=auth.uid())='admin');

drop policy if exists "Admin update product images" on storage.objects;
create policy "Admin update product images" on storage.objects for update to authenticated
using(bucket_id='product-images' and (select role from public.profiles where id=auth.uid())='admin')
with check(bucket_id='product-images' and (select role from public.profiles where id=auth.uid())='admin');

drop policy if exists "Admin delete product images" on storage.objects;
create policy "Admin delete product images" on storage.objects for delete to authenticated
using(bucket_id='product-images' and (select role from public.profiles where id=auth.uid())='admin');
