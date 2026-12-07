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
