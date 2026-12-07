import Image from "next/image";
import Link from "next/link";
import DressCard from "@/components/DressCard";
import { getApprovedReviews, getCategories, getDresses, getGalleryItems, getPackages, getLooks } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import {
  SITE_NAME,
  SITE_TAGLINE,
  formatPrice,
  whatsappLink,
} from "@/lib/site";

export const dynamic = "force-dynamic";

const CATEGORY_EMOJI: Record<string, string> = {
  wedding: "👰",
  soiree: "✨",
  engagement: "💍",
  kids: "🎀",
};

export default async function HomePage() {
  const [dresses, packages, reviews, galleryItems, settings, categories] = await Promise.all([
    getDresses(),
    getPackages(),
    getApprovedReviews(),
    getGalleryItems(),
    getSettings(),
    getCategories(),
  ]);
  const looks = getLooks();
  const featuredDresses = dresses.filter((d) => d.featured && d.stock);
  const featured = (featuredDresses.length > 0 ? featuredDresses : dresses.filter((d) => d.stock)).slice(0, 8);
  const categoryCards = categories.filter((c) => c.id !== "uncategorized");

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-b from-rose-soft via-cream to-ivory px-4 py-14 text-center md:py-20">
        <Image
          src={"/logo/logo-dresses.jpg"}
          alt={SITE_NAME}
          width={140}
          height={140}
          className="mx-auto rounded-full border-4 border-gold object-cover shadow-lg"
          priority
        />
        <h1 className="mt-6 font-serif text-4xl font-bold leading-snug text-burgundy md:text-6xl">
          {SITE_NAME}
        </h1>
        <p className="mt-3 text-xl font-semibold text-gold-dark md:text-2xl">{SITE_TAGLINE}</p>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-stone-600">
          {settings.hero_text}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/dresses"
            className="rounded-full bg-burgundy px-7 py-3 text-base font-bold text-white shadow transition hover:bg-burgundy-dark"
          >
            شاهدي الفساتين
          </Link>
          <Link
            href="/booking"
            className="rounded-full border-2 border-gold bg-white px-7 py-3 text-base font-bold text-burgundy shadow transition hover:bg-gold hover:text-white"
          >
            احجزي موعدك
          </Link>
        </div>
        <p className="mt-6 text-sm text-stone-500">
          {settings.working_hours}
        </p>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center font-serif text-3xl font-bold text-burgundy">
          معرض الفساتين
        </h2>
        <p className="mt-2 text-center text-stone-500">
          اختاري القسم اللي يناسب مناسبتك
        </p>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {categoryCards.map((cat) => (
            <Link
              key={cat.id}
              href={`/dresses?cat=${cat.id}`}
              className="rounded-2xl border border-gold/30 bg-white p-6 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <span className="text-4xl" role="img" aria-label={cat.name}>
                {CATEGORY_EMOJI[cat.id] ?? "✨"}
              </span>
              <span className="mt-3 block font-serif text-2xl font-bold text-burgundy">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured dresses */}
      <section className="bg-cream px-4 py-12">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-end justify-between">
            <h2 className="font-serif text-3xl font-bold text-burgundy">فساتين مميزة</h2>
            <Link href="/dresses" className="text-sm font-bold text-gold-dark hover:underline">
              عرض كل الفساتين
            </Link>
          </div>
          {featured.length > 0 ? (
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
              {featured.map((dress) => (
                <DressCard key={dress.id} dress={dress} />
              ))}
            </div>
          ) : (
            <p className="mt-8 text-center text-stone-500">
              الفساتين ستظهر هنا قريباً
            </p>
          )}
        </div>
      </section>

      {/* Makeup packages preview */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center font-serif text-3xl font-bold text-burgundy">
          باقات الميكب
        </h2>
        <p className="mt-2 text-center text-stone-500">
          باقة العروسة وباقة السواريه — بأسعارها ومواعيدها
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className="rounded-2xl border border-gold/30 bg-white p-6 shadow-sm"
            >
              <h3 className="font-serif text-2xl font-bold text-burgundy">{pkg.title}</h3>
              <p className="mt-2 text-2xl font-bold text-gold-dark">
                {formatPrice(pkg.price)}
              </p>
              <ul className="mt-4 space-y-2 text-sm text-stone-600">
                {pkg.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <span className="text-gold">✓</span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/makeup"
                className="mt-6 inline-block rounded-full bg-burgundy px-6 py-2 text-sm font-bold text-white transition hover:bg-burgundy-dark"
              >
                التفاصيل والحجز
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Before / after teaser */}
      <section className="bg-rose-soft/60 px-4 py-12">
        <div className="mx-auto max-w-6xl text-center">
          <h2 className="font-serif text-3xl font-bold text-burgundy">قبل وبعد</h2>
          <p className="mt-2 text-stone-600">
            شوفي الفرق اللي بيعمله الميكب — أعمال حقيقية من الأتيليه
          </p>
          {galleryItems.length > 0 ? (
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
              {galleryItems.slice(0, 4).map((item) => (
                <Link key={item.id} href="/gallery" className="overflow-hidden rounded-2xl border border-gold/25 bg-white shadow-sm">
                  <div className="grid grid-cols-2">
                    <div className="relative aspect-[3/4]">
                      <Image src={item.before_url} alt={`قبل — ${item.title}`} fill className="object-cover" />
                      <span className="absolute bottom-2 right-2 rounded-full bg-black/70 px-2 py-0.5 text-xs font-bold text-white">قبل</span>
                    </div>
                    <div className="relative aspect-[3/4]">
                      <Image src={item.after_url} alt={`بعد — ${item.title}`} fill className="object-cover" />
                      <span className="absolute bottom-2 right-2 rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-white">بعد</span>
                    </div>
                  </div>
                  <p className="p-3 text-sm font-bold text-burgundy">{item.title}</p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
              {looks.slice(0, 4).map((look, i) => (
                <div key={look} className="overflow-hidden rounded-2xl border border-gold/25 bg-white shadow-sm">
                  <div className="relative aspect-[3/4] bg-cream">
                    <Image src={look} alt={`من أعمال الميكب ${i + 1}`} fill className="object-cover" />
                  </div>
                  <p className="p-3 text-sm font-bold text-burgundy">من أعمال الميكب</p>
                </div>
              ))}
            </div>
          )}
          <Link
            href="/gallery"
            className="mt-8 inline-block rounded-full bg-burgundy px-7 py-3 text-base font-bold text-white transition hover:bg-burgundy-dark"
          >
            شاهدي معرض قبل وبعد
          </Link>
        </div>
      </section>

      {/* Reviews */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center font-serif text-3xl font-bold text-burgundy">
          آراء عرايسنا
        </h2>
        {reviews.length > 0 ? (
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {reviews.map((review) => (
              <figure
                key={review.id}
                className="rounded-2xl border border-gold/30 bg-white p-6 shadow-sm"
              >
                <div className="text-gold" aria-label={`تقييم ${review.rating} من 5`}>
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </div>
                <blockquote className="mt-3 text-stone-700">{review.text}</blockquote>
                <figcaption className="mt-4 font-bold text-burgundy">
                  {review.client_name}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="mt-8 rounded-2xl border border-dashed border-gold/40 bg-white p-8 text-center text-stone-500">
            آراء عميلاتنا ستظهر هنا قريباً
          </p>
        )}
      </section>

      {/* Contact CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-4">
        <div className="rounded-3xl bg-burgundy p-8 text-center text-white shadow-lg">
          <h2 className="font-serif text-3xl font-bold text-gold-light">
            جاهزة ليومك المميز؟
          </h2>
          <p className="mt-3 text-white/85">
            {settings.address} — تواصلي معنا واتساب واحجزي موعدك
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href={whatsappLink(settings.dresses_phone_intl, "مرحباً، أريد حجز موعد قياس فستان")}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-burgundy transition hover:bg-gold-light"
            >
              حجز فستان — {settings.dresses_phone}
            </a>
            <a
              href={whatsappLink(settings.makeup_phone_intl, "مرحباً، أريد حجز موعد ميكب")}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-gold px-6 py-3 text-sm font-bold text-white transition hover:bg-gold-dark"
            >
              حجز ميكب — {settings.makeup_phone}
            </a>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-sm">
            <a href={settings.instagram_dresses} target="_blank" rel="noopener noreferrer" className="hover:text-gold-light">
              إنستجرام الفساتين
            </a>
            <a href={settings.instagram_makeup} target="_blank" rel="noopener noreferrer" className="hover:text-gold-light">
              إنستجرام الميكب
            </a>
            <Link href="/contact" className="hover:text-gold-light">
              كل طرق التواصل
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
