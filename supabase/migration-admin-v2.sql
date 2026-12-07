-- Heba Ramadan — Admin v2 migration
-- Run AFTER supabase/schema.sql and supabase/seed.sql, in the Supabase SQL editor.
-- Adds: categories + settings tables, dress/package/gallery fields (slug, name_en,
-- sizes, color, featured, status/draft, sort_order, duration, image), indexes,
-- and backfills slugs for the existing dresses. Idempotent: safe to re-run.

-- ---------- Categories ----------
create table if not exists public.categories (
  id text primary key,
  name text not null,
  name_en text null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

insert into public.categories (id, name, name_en, sort_order) values
  ('wedding', 'زفاف', 'Wedding', 1),
  ('soiree', 'سواريه', 'Soirée', 2),
  ('engagement', 'خطوبة', 'Engagement', 3),
  ('kids', 'أطفال', 'Kids', 4),
  ('uncategorized', 'غير مصنف', 'Uncategorized', 99)
on conflict (id) do nothing;

alter table public.categories enable row level security;
drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories" on public.categories for select using (true);
drop policy if exists "Admin full access categories" on public.categories;
create policy "Admin full access categories" on public.categories for all using (auth.role() = 'authenticated');

-- ---------- Settings ----------
create table if not exists public.settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

-- Seed with the site's current values, so the public site is unchanged until Heba edits them.
insert into public.settings (key, value) values
  ('dresses_phone', '01201993577'),
  ('dresses_phone_intl', '201201993577'),
  ('makeup_phone', '01225123189'),
  ('makeup_phone_intl', '201225123189'),
  ('working_hours', 'الأتيليه شغال 24 ساعة أونلاين — شوفي واختاري واحجزي من غير ما تتصلي'),
  ('address', 'التل الكبير، الإسماعيلية'),
  ('instagram_dresses', 'https://www.instagram.com/heba_ramadan_dress_'),
  ('instagram_makeup', 'https://www.instagram.com/heba.ramadan.makeup.artist'),
  ('facebook_group', 'https://www.facebook.com/groups/1322617264594386/'),
  ('hero_text', 'فساتين زفاف وخطوبة وسواريه تليق بأجمل يوم في حياتك، وميكب عروسة وسواريه بأيدي ميكب أرتيست معتمدة — في التل الكبير، الإسماعيلية.')
on conflict (key) do nothing;

alter table public.settings enable row level security;
drop policy if exists "Public can read settings" on public.settings;
create policy "Public can read settings" on public.settings for select using (true);
drop policy if exists "Admin full access settings" on public.settings;
create policy "Admin full access settings" on public.settings for all using (auth.role() = 'authenticated');

-- ---------- Dresses: new fields ----------
alter table public.dresses add column if not exists slug text;
alter table public.dresses add column if not exists name_en text;
alter table public.dresses add column if not exists sizes text[] not null default '{}';
alter table public.dresses add column if not exists color text;
alter table public.dresses add column if not exists featured boolean not null default false;
alter table public.dresses add column if not exists status text not null default 'published';
alter table public.dresses add column if not exists sort_order integer not null default 0;

-- Replace the old 4-value category check with a foreign key to categories,
-- so new categories work and deleting a category is blocked while dresses use it
-- (the admin moves its dresses to 'uncategorized' first).
alter table public.dresses drop constraint if exists dresses_category_check;
alter table public.dresses drop constraint if exists dresses_category_fkey;
alter table public.dresses add constraint dresses_category_fkey
  foreign key (category) references public.categories(id) on update cascade;

-- Status check (dropped + re-added so re-runs stay consistent).
alter table public.dresses drop constraint if exists dresses_status_check;
alter table public.dresses add constraint dresses_status_check check (status in ('published', 'draft'));

create unique index if not exists dresses_slug_unique on public.dresses (slug) where slug is not null;
create index if not exists dresses_status_idx on public.dresses (status);
create index if not exists dresses_category_idx on public.dresses (category);
create index if not exists dresses_sort_idx on public.dresses (sort_order);
create index if not exists dresses_featured_idx on public.dresses (featured);

-- Backfill slugs for the existing dresses (transliterated from their Arabic names).
update public.dresses set slug = 'fustan-suwarih-zayti-mutaraz' where id = 'dress-2' and slug is null;
update public.dresses set slug = 'fasatin-suwarih-mutaraza-mannequin' where id = 'dress-3' and slug is null;
update public.dresses set slug = 'fustan-suwarih-shambin-mutaraz' where id = 'dress-4' and slug is null;
update public.dresses set slug = 'fustan-zafaf-bikashkasha-tabaqat' where id = 'dress-6' and slug is null;
update public.dresses set slug = 'fustan-zafaf-abyad-mutaraz-bilkharaz' where id = 'dress-9' and slug is null;
update public.dresses set slug = 'fustan-zafaf-abyad-dantil' where id = 'dress-10' and slug is null;
update public.dresses set slug = 'fustan-suwarih-aswad' where id = 'dress-11' and slug is null;
update public.dresses set slug = 'fustan-zafaf-murassa-qissa-huriya' where id = 'dress-13' and slug is null;
update public.dresses set slug = 'fustan-zafaf-mutaraz-bitarha' where id = 'dress-14' and slug is null;
update public.dresses set slug = 'fustan-zafaf-bitarha-tawila' where id = 'dress-16' and slug is null;

-- ---------- Packages: new fields ----------
alter table public.packages add column if not exists duration text;
alter table public.packages add column if not exists image text;
alter table public.packages add column if not exists featured boolean not null default false;
alter table public.packages add column if not exists status text not null default 'published';

alter table public.packages drop constraint if exists packages_status_check;
alter table public.packages add constraint packages_status_check check (status in ('published', 'draft'));
create index if not exists packages_status_idx on public.packages (status);
create index if not exists packages_featured_idx on public.packages (featured);

-- ---------- Gallery: display order ----------
alter table public.gallery_items add column if not exists sort_order integer not null default 0;
create index if not exists gallery_sort_idx on public.gallery_items (sort_order);

-- ---------- Extra indexes ----------
create index if not exists bookings_status_idx on public.bookings (status);
create index if not exists bookings_date_idx on public.bookings (date);
create index if not exists reviews_approved_idx on public.reviews (approved);

-- ---------- Grants for the new tables ----------
-- Same reason as schema.sql: raw SQL grants nothing by default.
grant select on public.categories, public.settings to anon, authenticated;
grant insert, update, delete on public.categories, public.settings to authenticated;

-- ---------- Verification ----------
select 'dresses', count(*) from public.dresses
union all select 'packages', count(*) from public.packages
union all select 'categories', count(*) from public.categories
union all select 'settings', count(*) from public.settings;
