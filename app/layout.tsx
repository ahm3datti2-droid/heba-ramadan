import type { Metadata } from "next";
import { Amiri, Cairo } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import DirManager from "@/components/DirManager";
import { SITE_CITY, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "هبة رمضان | ميكب أرتيست وأتيليه فساتين زفاف — التل الكبير، الإسماعيلية",
  description:
    "هبة رمضان — ميكب أرتيست معتمدة وأتيليه فساتين زفاف وخطوبة وسواريه في التل الكبير، الإسماعيلية. شاهدي الفساتين، احجزي موعد قياس أو ميكب أونلاين، وتعرفي على باقات العروسة والسواريه.",
  keywords: [
    "هبة رمضان",
    "ميكب أرتيست",
    "ميك أب عرايس",
    "فستان زفاف",
    "فساتين زفاف",
    "فساتين خطوبة",
    "فساتين سواريه",
    "أتيليه فساتين",
    "التل الكبير",
    "الإسماعيلية",
  ],
  openGraph: {
    title: "هبة رمضان | ميكب أرتيست وأتيليه فساتين زفاف",
    description:
      "فساتين زفاف وخطوبة وسواريه، وميكب عروسة وسواريه — التل الكبير، الإسماعيلية. احجزي موعدك أونلاين.",
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: "ar_EG",
    type: "website",
    images: [{ url: "/logo/logo-dresses.jpg", width: 150, height: 150, alt: SITE_NAME }],
  },
  icons: {
    icon: "/logo/logo-dresses.jpg",
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: "هبة رمضان",
    statusBarStyle: "default",
  },
  themeColor: "#C9A227",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: `${SITE_NAME} — ${SITE_TAGLINE}`,
  description:
    "ميكب أرتيست معتمدة وأتيليه فساتين زفاف وخطوبة وسواريه في التل الكبير، الإسماعيلية.",
  address: {
    "@type": "PostalAddress",
    addressLocality: "التل الكبير",
    addressRegion: "الإسماعيلية",
    addressCountry: "EG",
  },
  telephone: "+20-120-199-3577",
  sameAs: [
    "https://www.instagram.com/heba_ramadan_dress_",
    "https://www.instagram.com/heba.ramadan.makeup.artist",
    "https://www.facebook.com/groups/1322617264594386/",
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${cairo.variable} ${amiri.variable} min-h-screen bg-ivory font-sans`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <DirManager />
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
