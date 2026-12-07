-- Heba Ramadan — seed data + fixes
-- Run AFTER supabase/schema.sql, in the Supabase SQL editor.
-- 1) Allow the 'engagement' type the site actually uses (added with the real
--    makeup prices): packages and bookings both send 'engagement'.
-- 2) Storage policies for the public product-images bucket (schema.sql lists
--    them commented out — without the insert policy the admin photo upload fails.
-- 3) Insert the 10 dresses + 4 packages from data/seed.json so the admin panel
--    (which reads Supabase directly) shows the same content as the public site.
--    Idempotent: re-running skips rows that already exist.

alter table public.packages drop constraint if exists packages_type_check;
alter table public.packages add constraint packages_type_check check (type in ('bride', 'soiree', 'engagement'));
alter table public.bookings drop constraint if exists bookings_service_type_check;
alter table public.bookings add constraint bookings_service_type_check check (service_type in ('fitting', 'bride', 'soiree', 'engagement'));

drop policy if exists "Public can read product images" on storage.objects;
create policy "Public can read product images" on storage.objects for select using (bucket_id = 'product-images');
drop policy if exists "Admin can upload product images" on storage.objects;
create policy "Admin can upload product images" on storage.objects for insert with check (bucket_id = 'product-images' and auth.role() = 'authenticated');
drop policy if exists "Admin can delete product images" on storage.objects;
create policy "Admin can delete product images" on storage.objects for delete using (bucket_id = 'product-images' and auth.role() = 'authenticated');

insert into public.dresses (id, name, category, price, stock, photos, description) values
  ('dress-2', 'فستان سواريه زيتي مطرز', 'soiree', null, true, ARRAY['/dresses/dress-2.jpg', '/dresses/dress-15.jpg'], 'فستان سواريه بلون زيتي بصدر مطرز بالخرز وأكمام طويلة وتنورة انسيابية.'),
  ('dress-3', 'فساتين سواريه مطرزة على مانيكان', 'soiree', null, true, ARRAY['/dresses/dress-3.jpg'], 'ثلاثة فساتين سواريه طويلة مطرزة بالخرز على مانيكان: فضي وأزرق رمادي وشامبين.'),
  ('dress-4', 'فستان سواريه شامبين مطرز', 'soiree', null, true, ARRAY['/dresses/dress-4.jpg', '/dresses/dress-5.jpg'], 'فستان سواريه بلون شامبين مطرز بالكامل بقصة حورية وخصر بكشكشة وأكمام طويلة.'),
  ('dress-6', 'فستان زفاف بكشكشة طبقات', 'wedding', null, true, ARRAY['/dresses/dress-6.jpg', '/dresses/dress-17.jpg', '/dresses/dress-17b.jpg', '/dresses/dress-1.jpg', '/dresses/dress-7.jpg', '/dresses/dress-8.jpg'], 'فستان زفاف أبيض بكشكشة طبقات وتطريز ناعم على الصدر وأكمام دانتيل طويلة.'),
  ('dress-9', 'فستان زفاف أبيض مطرز بالخرز', 'wedding', null, true, ARRAY['/dresses/dress-9.jpg'], 'فستان زفاف أبيض مطرز بالخرز بكثافة مع طرحة وأكمام طويلة مطرزة.'),
  ('dress-10', 'فستان زفاف أبيض دانتيل', 'wedding', null, true, ARRAY['/dresses/dress-10.jpg'], 'فستان زفاف أبيض دانتيل بأكمام طويلة مع طرحة، في صورة زفاف بالأبيض والأسود مع العريس.'),
  ('dress-11', 'فستان سواريه أسود', 'soiree', null, true, ARRAY['/dresses/dress-11.jpg', '/dresses/dress-12.jpg'], 'فستان سواريه أسود بصدر دانتيل مطرز بالترتر وتنورة ساتان منسدلة، بأكمام طويلة.'),
  ('dress-13', 'فستان زفاف مرصّع بقصة حورية', 'wedding', null, true, ARRAY['/dresses/dress-13.jpg'], 'فستان زفاف بقصة حورية مرصّع بالخرز اللامع وذيل طويل، معروض في الأتيليه.'),
  ('dress-14', 'فستان زفاف مطرز بطرحة', 'wedding', null, true, ARRAY['/dresses/dress-14.jpg'], 'فستان زفاف مطرز بالكامل مع طرحة دانتيل، لعروسة تحب التفاصيل الفخمة.'),
  ('dress-16', 'فستان زفاف بطرحة طويلة', 'wedding', null, true, ARRAY['/dresses/dress-16.jpg'], 'فستان زفاف بطرحة طويلة من الخلف بتفاصيل دانتيل ناعمة.')
on conflict (id) do nothing;

insert into public.packages (id, title, type, price, features) values
  ('pkg-soiree', 'باقة سواريه', 'soiree', 1000, ARRAY['شامل الرموش']),
  ('pkg-engagement', 'باقة خطوبة', 'engagement', 2000, ARRAY['بالرموش']),
  ('pkg-bride', 'باقة زفاف', 'bride', 4000, ARRAY['شامل الرموش']),
  ('pkg-bride-premium', 'باقة زفاف بلينسيز', 'bride', 5000, ARRAY['شامل الرموش واللينسيز', 'ماتريال أعلى من باقة الزفاف الأساسية'])
on conflict (id) do nothing;

select 'dresses', count(*) from public.dresses union all select 'packages', count(*) from public.packages;
