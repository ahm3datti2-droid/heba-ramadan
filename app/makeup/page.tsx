import Image from "next/image";
import Link from "next/link";
import { getPackages, getLooks } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import {
  DEPOSIT_CASH,
  depositFor,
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
  const [packages, settings] = await Promise.all([getPackages(), getSettings()]);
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
            className="overflow-hidden rounded-3xl border border-gold/30 bg-white shadow-sm"
          >
            {pkg.image && (
              <div className="relative aspect-[16/9] w-full bg-cream">
                <Image
                  src={pkg.image}
                  alt={pkg.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            )}
            <div className="p-7">
            {pkg.featured && (
              <span className="mb-3 inline-block rounded-full bg-gold px-3 py-1 text-xs font-bold text-white">
                مميزة
              </span>
            )}
            <h2 className="font-serif text-3xl font-bold text-burgundy">{pkg.title}</h2>
            <p className="mt-3 text-3xl font-bold text-gold-dark">
              {formatPrice(pkg.price)}
            </p>
            {depositFor(pkg.type) !== null && (
              <p className="mt-2 text-sm font-bold text-burgundy">
                العربون: {formatPrice(depositFor(pkg.type))} — غير مسترد، وقابل
                للتبديل ليوم آخر
              </p>
            )}
            {pkg.duration && (
              <p className="mt-2 text-sm font-bold text-stone-500">
                المدة: {pkg.duration}
              </p>
            )}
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
                  settings.makeup_phone_intl,
                  `مرحباً، أريد حجز ${pkg.title}`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-burgundy px-6 py-3 text-center text-sm font-bold text-white transition hover:bg-burgundy-dark"
              >
                احجزي واتساب — {settings.makeup_phone}
              </a>
              <Link
                href="/booking"
                className="rounded-full border-2 border-gold bg-white px-6 py-3 text-center text-sm font-bold text-burgundy transition hover:bg-gold hover:text-white"
              >
                حجز موعد أونلاين
              </Link>
            </div>
            </div>
          </div>
        ))}
      </div>

      <section className="mx-auto mt-14 max-w-2xl rounded-3xl border border-gold/30 bg-white p-7 shadow-sm">
        <h2 className="text-center font-serif text-2xl font-bold text-burgundy">
          سياسة العربون
        </h2>
        <ul className="mt-4 space-y-2 text-sm leading-relaxed text-stone-600">
          <li>ميكب العروسة: عربون 500 ج.م. ميكب الخطوبة والسواريه: عربون 100 ج.م.</li>
          <li>بيتم دفع العربون وقت تأكيد الموعد، والموعد لا يُحجز قبل دفعه.</li>
          <li>عربون الميكب ممكن يتبدل ليوم تاني، لكن في حالة الإلغاء مفيش استرداد.</li>
          <li>
            رقم الكاش للعربون: <span className="font-bold text-burgundy" dir="ltr">{DEPOSIT_CASH.makeup}</span> — حوّلي العربون عليه وارفعي سكرين التحويل في صفحة الحجز.
          </li>
        </ul>
      </section>

      <section className="mt-14">
        <h2 className="text-center font-serif text-3xl font-bold text-burgundy">
          من أعمال الميكب
        </h2>
        <p className="mt-2 text-center text-sm text-stone-500">
          تابعي المزيد على إنستجرام{" "}
          <a
            href={settings.instagram_makeup}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-gold-dark hover:underline"
          >
            @{settings.instagram_makeup.replace(/\/$/, "").split("/").pop()}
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
