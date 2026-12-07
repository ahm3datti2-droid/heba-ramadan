import Image from "next/image";
import Link from "next/link";
import { getPackages, getLooks } from "@/lib/data";
import {
  INSTAGRAM_MAKEUP,
  INSTAGRAM_MAKEUP_HANDLE,
  MAKEUP_PHONE,
  MAKEUP_PHONE_INTL,
  formatPrice,
  whatsappLink,
} from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "باقات الميكب | هبة رمضان — ميكب عروسة وسواريه",
  description:
    "باقات ميكب العروسة والخطوبة والسواريه من هبة رمضان، ميكب أرتيست معتمدة في التل الكبير، الإسماعيلية والقاهرة. الأسعار وطريقة الحجز.",
};

export default async function MakeupPage() {
  const packages = await getPackages();
  const looks = getLooks();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-center font-serif text-4xl font-bold text-burgundy">
        باقات الميكب
      </h1>
      <p className="mx-auto mt-3 max-w-2xl text-center leading-relaxed text-stone-500">
        هبة محمد — ميكب أرتيست معتمدة. ميكب عروسة وخطوبة وسواريه بأجود الخامات،
        في التل الكبير، الإسماعيلية والقاهرة.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {packages.map((pkg) => (
          <div
            key={pkg.id}
            className="rounded-3xl border border-gold/30 bg-white p-7 shadow-sm"
          >
            <h2 className="font-serif text-3xl font-bold text-burgundy">{pkg.title}</h2>
            <p className="mt-3 text-3xl font-bold text-gold-dark">
              {formatPrice(pkg.price)}
            </p>
            <ul className="mt-5 space-y-3 text-stone-600">
              {pkg.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <span className="font-bold text-gold">✓</span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-col gap-3">
              <a
                href={whatsappLink(
                  MAKEUP_PHONE_INTL,
                  `مرحباً، أريد حجز ${pkg.title}`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-burgundy px-6 py-3 text-center text-sm font-bold text-white transition hover:bg-burgundy-dark"
              >
                احجزي واتساب — {MAKEUP_PHONE}
              </a>
              <Link
                href="/booking"
                className="rounded-full border-2 border-gold bg-white px-6 py-3 text-center text-sm font-bold text-burgundy transition hover:bg-gold hover:text-white"
              >
                حجز موعد أونلاين
              </Link>
            </div>
          </div>
        ))}
      </div>

      <section className="mt-14">
        <h2 className="text-center font-serif text-3xl font-bold text-burgundy">
          من أعمال الميكب
        </h2>
        <p className="mt-2 text-center text-sm text-stone-500">
          تابعي المزيد على إنستجرام{" "}
          <a
            href={INSTAGRAM_MAKEUP}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-gold-dark hover:underline"
          >
            {INSTAGRAM_MAKEUP_HANDLE}
          </a>
        </p>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {looks.map((look, i) => (
            <div
              key={look}
              className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-gold/25 bg-cream shadow-sm"
            >
              <Image
                src={look}
                alt={`من أعمال ميكب هبة رمضان ${i + 1}`}
                fill
                sizes="(max-width: 640px) 50vw, 25vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
