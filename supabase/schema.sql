-- Heba Ramadan — Supabase schema
-- Run this in the Supabase SQL editor (project: heba-ramadan).
-- Then create a public Storage bucket named "product-images".

create table if not exists public.dresses (
  id text primary key,
  name text not null,
  category text not null check (category in ('wedding', 'soiree', 'engagement', 'kids')),
  price numeric null,
  stock boolean not null default true,
  photos text[] not null default '{}',
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.packages (
  id text primary key,
  title text not null,
  type text not null check (type in ('bride', 'soiree')),
  price numeric null,
  features text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  service_type text not null check (service_type in ('fitting', 'bride', 'soiree')),
  date date not null,
  name text not null,
  phone text not null,
  notes text null,
  status text not null default 'new' check (status in ('new', 'confirmed', 'done', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  text text not null,
  rating integer not null default 5 check (rating between 1 and 5),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  before_url text not null,
  after_url text not null,
  created_at timestamptz not null default now()
);

-- Row Level Security
alter table public.dresses enable row level security;
alter table public.packages enable row level security;
alter table public.bookings enable row level security;
alter table public.reviews enable row level security;
alter table public.gallery_items enable row level security;

-- Public read: dresses, packages, gallery items
create policy "Public can read dresses"
  on public.dresses for select using (true);
create policy "Public can read packages"
  on public.packages for select using (true);
create policy "Public can read gallery items"
  on public.gallery_items for select using (true);

-- Public read: only approved reviews
create policy "Public can read approved reviews"
  on public.reviews for select using (approved = true);

-- Public insert: bookings (from the booking form)
create policy "Public can create bookings"
  on public.bookings for insert with check (true);

-- Authenticated (admin) full access on every table
create policy "Admin full access dresses"
  on public.dresses for all using (auth.role() = 'authenticated');
create policy "Admin full access packages"
  on public.packages for all using (auth.role() = 'authenticated');
create policy "Admin full access bookings"
  on public.bookings for all using (auth.role() = 'authenticated');
create policy "Admin full access reviews"
  on public.reviews for all using (auth.role() = 'authenticated');
create policy "Admin full access gallery items"
  on public.gallery_items for all using (auth.role() = 'authenticated');

-- Grants: tables created by raw SQL get NO privileges by default.
-- RLS policies alone do NOT grant access — without these, every API read
-- fails with 42501 "permission denied for table" even though the policies allow it.
grant select on public.dresses, public.packages, public.bookings, public.reviews, public.gallery_items to anon, authenticated;
grant insert, update, delete on public.dresses, public.packages, public.bookings, public.reviews, public.gallery_items to authenticated;
-- The public booking form inserts as anon
grant insert on public.bookings to anon;

-- Storage: create the bucket in the dashboard (Storage > New bucket > name "product-images", Public),
-- then run these policies in the SQL editor:
--   create policy "Public can read product images"
--     on storage.objects for select using (bucket_id = 'product-images');
--   create policy "Admin can upload product images"
--     on storage.objects for insert with check (bucket_id = 'product-images' and auth.role() = 'authenticated');
--   create policy "Admin can delete product images"
--     on storage.objects for delete using (bucket_id = 'product-images' and auth.role() = 'authenticated');
