import Image from "next/image";
import Link from "next/link";
import { getSettings } from "@/lib/settings";
import {
  LOGO_URL,
  SITE_NAME,
  SITE_TAGLINE,
  whatsappLink,
} from "@/lib/site";

const NAV_LINKS = [
  { href: "/", label: "الرئيسية" },
  { href: "/dresses", label: "الفساتين" },
  { href: "/makeup", label: "الميكب" },
  { href: "/booking", label: "الحجز" },
  { href: "/gallery", label: "قبل وبعد" },
  { href: "/contact", label: "تواصل" },
];

export default async function Header() {
  const settings = await getSettings();
  return (
    <header className="sticky top-0 z-50 border-b border-gold/30 bg-ivory/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src={LOGO_URL}
            alt={SITE_NAME}
            width={52}
            height={52}
            className="rounded-full border-2 border-gold object-cover"
          />
          <span className="leading-tight">
            <span className="block font-serif text-2xl font-bold text-burgundy">
              {SITE_NAME}
            </span>
            <span className="block text-xs text-stone-500">{SITE_TAGLINE}</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-5 md:flex" aria-label="التنقل الرئيسي">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-semibold text-stone-700 transition hover:text-gold-dark"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/en"
            className="rounded-full border border-gold px-3 py-1 text-xs font-bold text-burgundy transition hover:bg-gold hover:text-white"
          >
            EN
          </Link>
          <a
            href={whatsappLink(
              settings.dresses_phone_intl,
              "مرحباً، أريد الاستفسار عن فساتين هبة رمضان"
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden rounded-full bg-burgundy px-4 py-2 text-sm font-bold text-white shadow transition hover:bg-burgundy-dark sm:block"
          >
            واتساب {settings.dresses_phone}
          </a>
        </div>
      </div>

      <nav
        className="flex items-center justify-start gap-4 overflow-x-auto border-t border-gold/20 px-4 py-2 md:hidden"
        aria-label="التنقل الرئيسي للجوال"
      >
        {NAV_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="whitespace-nowrap text-sm font-semibold text-stone-700"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
