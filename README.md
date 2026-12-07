# Heba Ramadan — Makeup Artist and Wedding Dress Atelier

Arabic RTL Next.js 14 website for Heba Ramadan — certified makeup artist and
wedding/engagement/soiree dress atelier in Tel El Kebir, Ismailia, Egypt.

## Features

- Home, dresses gallery with category filters and In Stock / Out of Stock badges,
  dress detail pages, makeup packages, online booking with calendar date picker,
  before/after gallery, reviews (approved only), contact page, English home (`/en`)
- Admin panel (`/admin`) — Supabase Auth email+password; CRUD dresses, packages,
  bookings, reviews moderation, before/after gallery; photo upload to the
  `product-images` Storage bucket
- SEO: Arabic meta, Open Graph, JSON-LD LocalBusiness, sitemap.xml, robots.txt
  (admin blocked), PWA manifest
- Works fully without Supabase: falls back to `data/seed.json`

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Supabase

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the SQL editor.
3. Create a public Storage bucket named `product-images` and run the storage
   policies at the bottom of `supabase/schema.sql`.
4. Create the admin user in Authentication (email + password).
5. Set in Vercel (Production):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (the live domain, e.g. https://www.hebaramadan.com)

## Photos

Real photos go in:

- `public/dresses/dress-1.jpg` to `public/dresses/dress-12.jpg`
- `public/makeup/look-1.jpg` to `public/makeup/look-8.jpg`
- Logo: `public/logo/logo-dresses.jpg` (already in place, from Instagram)

## Verified facts (do not invent more)

- Dresses WhatsApp / booking: 01201993577
- Makeup booking: 01225123189
- Instagram dresses: @heba_ramadan_dress_
- Instagram makeup: @heba.ramadan.makeup.artist
- Facebook group: https://www.facebook.com/groups/1322617264594386/
- Address: التل الكبير، الإسماعيلية
- No prices are published yet — dresses and packages with no price show
  «اطلبي سعر».

## Admin v2 (full control panel)

- Admin login: Supabase Auth at `/admin` (account `admin@hebaramadan.com`).
  No public signup; the panel is a client-side Supabase session with logout.
- Dashboard tab: counts (dresses, packages, bookings, new bookings) + last 5 bookings.
- Dresses: search, category filter, sort; add/edit/duplicate/delete; Arabic +
  English names, auto slug (editable), category, description, multi-photo
  upload with browser compression + drag reorder (first photo is primary),
  sizes, color, price or «price on request», featured, published/draft,
  display order, stock.
- Categories: add/edit/delete/reorder; deleting a category moves its dresses
  to «غير مصنف» (uncategorized) instead of deleting them.
- Packages: title, type, price, duration, includes list, image, featured,
  published/draft, duplicate.
- Bookings: search, status/date filters, status change (new/confirmed/done/
  cancelled), call/WhatsApp the client from the row, CSV export. Every
  booking from `/booking` is saved to Supabase and sent to WhatsApp.
- Reviews: add/edit/delete, rating, publish/hide (only approved show publicly).
- Gallery: add/edit/delete before/after items, up/down reorder.
- Settings: WhatsApp numbers per service, working hours, address, social
  links, hero text — used by the public site immediately after saving.
- Public dress URLs use slugs: `/dresses/<slug>`; old `/dresses/<id>` links
  (e.g. `/dresses/dress-2`) still work — the page resolves slug or id.
- Public pages are `force-dynamic`: they read Supabase on every request, so
  admin edits appear immediately. Draft dresses/packages are hidden publicly.

## Database migrations (run in order in the Supabase SQL editor)

1. `supabase/schema.sql` — base tables + RLS + storage notes.
2. `supabase/seed.sql` — copies the 10 dresses + 4 packages into Supabase,
   fixes the `engagement` type checks, adds the storage policies.
3. `supabase/migration-admin-v2.sql` — categories + settings tables, dress/
   package/gallery fields (slug, name_en, sizes, color, featured, status,
   sort_order, duration, image), indexes, slug backfill, settings seed.

## سياسة العربون (واحدة للفساتين والميكب)

- زفاف/عروسة: عربون 500 ج.م. خطوبة/سواريه: عربون 100 ج.م.
- عربون قياس الفستان حسب فئة الفستان: زفاف 500 ج.م، سواريه/خطوبة 100 ج.م.
- بيتم دفع العربون وقت تأكيد الموعد، والموعد لا يُحجز قبل دفعه.
- العربون قابل للتبديل ليوم آخر، لكن في حالة الإلغاء مفيش استرداد.
- المبالغ في `DEPOSIT_AMOUNTS` و`depositForDress` في `lib/site.ts`، وتظهر في
  صفحة الحجز (حسب الخدمة المختارة وتُضاف لرسالة الواتساب) وصفحة الميكب (تحت
  كل باقة) وصفحة تفاصيل الفستان (حسب فئته).
