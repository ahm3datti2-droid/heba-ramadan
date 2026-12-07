import Image from "next/image";
import Link from "next/link";
import DressCard from "@/components/DressCard";
import { getApprovedReviews, getDresses, getPackages, getLooks } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import {
  LOGO_URL,
  formatPrice,
  whatsappLink,
} from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Heba Ramadan | Makeup Artist and Wedding Dress Atelier — Tel El Kebir, Ismailia",
  description:
    "Heba Ramadan — certified makeup artist and wedding, engagement and soiree dress atelier in Tel El Kebir, Ismailia, Egypt. Browse dresses, book a fitting or makeup appointment online.",
};

export default async function EnglishHomePage() {
  const [dresses, packages, reviews, settings] = await Promise.all([
    getDresses(),
    getPackages(),
    getApprovedReviews(),
    getSettings(),
  ]);
  const looks = getLooks();
  const featured = dresses.filter((d) => d.stock).slice(0, 8);

  return (
    <div dir="ltr">
      {/* Hero */}
      <section className="bg-gradient-to-b from-rose-soft via-cream to-ivory px-4 py-14 text-center md:py-20">
        <Image
          src={LOGO_URL}
          alt="Heba Ramadan"
          width={140}
          height={140}
          className="mx-auto rounded-full border-4 border-gold object-cover shadow-lg"
          priority
        />
        <h1 className="mt-6 font-serif text-4xl font-bold leading-snug text-burgundy md:text-6xl">
          Heba Ramadan
        </h1>
        <p className="mt-3 text-xl font-semibold text-gold-dark md:text-2xl">
          Makeup Artist and Wedding Dress Atelier
        </p>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-stone-600">
          Wedding, engagement and soiree dresses for your most beautiful day,
          and bridal and soiree makeup by a certified makeup artist — in Tel El
          Kebir, Ismailia, Egypt.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/dresses"
            className="rounded-full bg-burgundy px-7 py-3 text-base font-bold text-white shadow transition hover:bg-burgundy-dark"
          >
            Browse Dresses
          </Link>
          <Link
            href="/booking"
            className="rounded-full border-2 border-gold bg-white px-7 py-3 text-base font-bold text-burgundy shadow transition hover:bg-gold hover:text-white"
          >
            Book an Appointment
          </Link>
        </div>
        <p className="mt-6 text-sm text-stone-500">
          The atelier is open online 24 hours — browse, choose and book without
          calling
        </p>
        <p className="mt-4">
          <Link href="/" className="text-sm font-bold text-gold-dark hover:underline">
            النسخة العربية
          </Link>
        </p>
      </section>

      {/* Featured dresses */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex items-end justify-between">
          <h2 className="font-serif text-3xl font-bold text-burgundy">Featured Dresses</h2>
          <Link href="/dresses" className="text-sm font-bold text-gold-dark hover:underline">
            View all dresses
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
            Dresses will appear here soon
          </p>
        )}
      </section>

      {/* Makeup packages */}
      <section className="bg-cream px-4 py-12">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center font-serif text-3xl font-bold text-burgundy">
            Makeup Packages
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {packages.map((pkg) => (
              <div
                key={pkg.id}
                className="rounded-2xl border border-gold/30 bg-white p-6 shadow-sm"
              >
                <h3 className="font-serif text-2xl font-bold text-burgundy">{pkg.title}</h3>
                <p className="mt-2 text-2xl font-bold text-gold-dark">
                  {pkg.price === null ? "Ask for price" : `${pkg.price.toLocaleString("en-EG")} EGP`}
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
                  Details and Booking
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Looks */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center font-serif text-3xl font-bold text-burgundy">
          Makeup Work
        </h2>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {looks.slice(0, 4).map((look, i) => (
            <div key={look} className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-gold/25 bg-cream shadow-sm">
              <Image src={look} alt={`Makeup work ${i + 1} by Heba Ramadan`} fill className="object-cover" />
            </div>
          ))}
        </div>
      </section>

      {/* Reviews */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center font-serif text-3xl font-bold text-burgundy">
          What Our Brides Say
        </h2>
        {reviews.length > 0 ? (
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {reviews.map((review) => (
              <figure key={review.id} className="rounded-2xl border border-gold/30 bg-white p-6 shadow-sm">
                <div className="text-gold" aria-label={`Rated ${review.rating} out of 5`}>
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </div>
                <blockquote className="mt-3 text-stone-700">{review.text}</blockquote>
                <figcaption className="mt-4 font-bold text-burgundy">{review.client_name}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="mt-8 rounded-2xl border border-dashed border-gold/40 bg-white p-8 text-center text-stone-500">
            Our clients reviews will appear here soon
          </p>
        )}
      </section>

      {/* Contact */}
      <section className="mx-auto max-w-6xl px-4 pb-4">
        <div className="rounded-3xl bg-burgundy p-8 text-center text-white shadow-lg">
          <h2 className="font-serif text-3xl font-bold text-gold-light">
            Ready for Your Special Day?
          </h2>
          <p className="mt-3 text-white/85">{settings.address} — Tel El Kebir, Ismailia, Egypt</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href={whatsappLink(settings.dresses_phone_intl, "Hello, I would like to book a dress fitting")}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-burgundy transition hover:bg-gold-light"
            >
              Dresses WhatsApp — {settings.dresses_phone}
            </a>
            <a
              href={whatsappLink(settings.makeup_phone_intl, "Hello, I would like to book a makeup appointment")}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-gold px-6 py-3 text-sm font-bold text-white transition hover:bg-gold-dark"
            >
              Makeup WhatsApp — {settings.makeup_phone}
            </a>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-sm">
            <a href={settings.instagram_dresses} target="_blank" rel="noopener noreferrer" className="hover:text-gold-light">
              Dresses Instagram
            </a>
            <a href={settings.instagram_makeup} target="_blank" rel="noopener noreferrer" className="hover:text-gold-light">
              Makeup Instagram
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
