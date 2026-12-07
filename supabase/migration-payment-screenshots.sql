-- Heba Ramadan — payment receipt screenshots (2026-12-08).
-- Run once in the Supabase SQL Editor (project heba-ramadan).
-- 1) Adds the receipt URL column to bookings.
-- 2) Lets anonymous booking-form visitors upload ONLY into the
--    payment-screenshots/ folder of the public product-images bucket.
--    Admin upload/delete policies from seed.sql are untouched.

alter table public.bookings
  add column if not exists payment_screenshot_url text;

drop policy if exists "Public can upload payment screenshots" on storage.objects;
create policy "Public can upload payment screenshots" on storage.objects
  for insert
  with check (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = 'payment-screenshots'
  );
