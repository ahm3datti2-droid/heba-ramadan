import { getSettings } from "@/lib/settings";
import { whatsappLink } from "@/lib/site";

export const metadata = {
  title: "تواصل معنا | هبة رمضان — التل الكبير، الإسماعيلية",
  description:
    "تواصلي مع هبة رمضان — أتيليه فساتين وميكب أرتيست في التل الكبير، الإسماعيلية. حجز الفساتين 01201993577، حجز الميكب 01225123189.",
};

export default async function ContactPage() {
  const settings = await getSettings();
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-center font-serif text-4xl font-bold text-burgundy">
        تواصلي معنا
      </h1>
      <p className="mt-3 text-center text-stone-500">
        العنوان: {settings.address} — يسعدنا خدمتك في أي وقت
      </p>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <a
          href={whatsappLink(settings.dresses_phone_intl, "مرحباً، أريد الاستفسار عن الفساتين")}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-2xl border border-gold/30 bg-white p-6 shadow-sm transition hover:shadow-lg"
        >
          <h2 className="font-serif text-2xl font-bold text-burgundy">حجز الفساتين</h2>
          <p className="mt-2 text-lg font-bold text-gold-dark" dir="ltr">
            {settings.dresses_phone}
          </p>
          <p className="mt-2 text-sm text-stone-500">
            واتساب الأتيليه — استفسار عن الفساتين وحجز موعد قياس
          </p>
        </a>

        <a
          href={whatsappLink(settings.makeup_phone_intl, "مرحباً، أريد حجز موعد ميكب")}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-2xl border border-gold/30 bg-white p-6 shadow-sm transition hover:shadow-lg"
        >
          <h2 className="font-serif text-2xl font-bold text-burgundy">حجز الميكب</h2>
          <p className="mt-2 text-lg font-bold text-gold-dark" dir="ltr">
            {settings.makeup_phone}
          </p>
          <p className="mt-2 text-sm text-stone-500">
            واتساب الميكب — حجز ميكب عروسة أو سواريه
          </p>
        </a>

        <a
          href={settings.instagram_dresses}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-2xl border border-gold/30 bg-white p-6 shadow-sm transition hover:shadow-lg"
        >
          <h2 className="font-serif text-2xl font-bold text-burgundy">إنستجرام الفساتين</h2>
          <p className="mt-2 text-lg font-bold text-gold-dark" dir="ltr">
            @{settings.instagram_dresses.replace(/\/$/, "").split("/").pop()}
          </p>
          <p className="mt-2 text-sm text-stone-500">Heba Ramadan Atelier — فساتين زفاف وخطوبة وسواريه</p>
        </a>

        <a
          href={settings.instagram_makeup}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-2xl border border-gold/30 bg-white p-6 shadow-sm transition hover:shadow-lg"
        >
          <h2 className="font-serif text-2xl font-bold text-burgundy">إنستجرام الميكب</h2>
          <p className="mt-2 text-lg font-bold text-gold-dark" dir="ltr">
            @{settings.instagram_makeup.replace(/\/$/, "").split("/").pop()}
          </p>
          <p className="mt-2 text-sm text-stone-500">هبة محمد — ميكب أرتيست معتمدة</p>
        </a>

        <a
          href={settings.facebook_group}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-2xl border border-gold/30 bg-white p-6 shadow-sm transition hover:shadow-lg md:col-span-2"
        >
          <h2 className="font-serif text-2xl font-bold text-burgundy">جروب فيسبوك</h2>
          <p className="mt-2 text-lg font-bold text-gold-dark">
            Heba Ramadan Makeup artist
          </p>
          <p className="mt-2 text-sm text-stone-500">
            انضمي لجروب العرايس على فيسبوك وتابعي أحدث الأعمال والعروض
          </p>
        </a>
      </div>
    </div>
  );
}
