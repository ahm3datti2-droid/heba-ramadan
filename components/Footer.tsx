import Link from "next/link";
import {
  ADDRESS,
  DRESSES_PHONE,
  FACEBOOK_GROUP,
  INSTAGRAM_DRESSES,
  INSTAGRAM_DRESSES_HANDLE,
  INSTAGRAM_MAKEUP,
  INSTAGRAM_MAKEUP_HANDLE,
  MAKEUP_PHONE,
  SITE_CITY,
  SITE_NAME,
  SITE_TAGLINE,
} from "@/lib/site";

export default function Footer() {
  return (
    <footer className="mt-16 bg-burgundy text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-3">
        <div>
          <p className="font-serif text-3xl font-bold text-gold-light">{SITE_NAME}</p>
          <p className="mt-2 text-sm text-rose-light">{SITE_TAGLINE}</p>
          <p className="mt-3 text-sm leading-relaxed text-white/80">
            أتيليه فساتين زفاف وخطوبة وسواريه، وميكب عروسة وسواريه بأيدي هبة
            رمضان — ميكب أرتيست معتمدة.
          </p>
        </div>

        <div>
          <p className="font-serif text-xl font-bold text-gold-light">روابط سريعة</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/dresses" className="hover:text-gold-light">
                معرض الفساتين
              </Link>
            </li>
            <li>
              <Link href="/makeup" className="hover:text-gold-light">
                باقات الميكب
              </Link>
            </li>
            <li>
              <Link href="/booking" className="hover:text-gold-light">
                حجز موعد أونلاين
              </Link>
            </li>
            <li>
              <Link href="/gallery" className="hover:text-gold-light">
                قبل وبعد
              </Link>
            </li>
            <li>
              <Link href="/en" className="hover:text-gold-light">
                English version
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="font-serif text-xl font-bold text-gold-light">تواصلي معنا</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>العنوان: {ADDRESS}</li>
            <li>
              حجز الفساتين:{" "}
              <a href={`tel:+2${DRESSES_PHONE}`} className="font-bold hover:text-gold-light" dir="ltr">
                {DRESSES_PHONE}
              </a>
            </li>
            <li>
              حجز الميكب:{" "}
              <a href={`tel:+2${MAKEUP_PHONE}`} className="font-bold hover:text-gold-light" dir="ltr">
                {MAKEUP_PHONE}
              </a>
            </li>
            <li>
              <a href={INSTAGRAM_DRESSES} target="_blank" rel="noopener noreferrer" className="hover:text-gold-light">
                إنستجرام الفساتين {INSTAGRAM_DRESSES_HANDLE}
              </a>
            </li>
            <li>
              <a href={INSTAGRAM_MAKEUP} target="_blank" rel="noopener noreferrer" className="hover:text-gold-light">
                إنستجرام الميكب {INSTAGRAM_MAKEUP_HANDLE}
              </a>
            </li>
            <li>
              <a href={FACEBOOK_GROUP} target="_blank" rel="noopener noreferrer" className="hover:text-gold-light">
                جروب فيسبوك — Heba Ramadan Makeup artist
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15 py-4 text-center text-xs text-white/70">
        © {new Date().getFullYear()} {SITE_NAME} — {SITE_TAGLINE} — {SITE_CITY}
      </div>
    </footer>
  );
}
