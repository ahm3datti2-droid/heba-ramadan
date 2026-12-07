import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StockBadge } from "@/components/DressCard";
import DressCard from "@/components/DressCard";
import { getDressById, getDresses } from "@/lib/data";
import {
  DRESSES_PHONE,
  DRESSES_PHONE_INTL,
  categoryLabel,
  formatPrice,
  whatsappLink,
} from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  const dresses = await getDresses();
  return dresses.map((d) => ({ id: d.id }));
}

export async function generateMetadata({ params }: { params: { id: string } }) {
  const dress = await getDressById(params.id);
  if (!dress) return { title: "فستان غير موجود | هبة رمضان" };
  return {
    title: `${dress.name} | هبة رمضان — فساتين ${categoryLabel(dress.category)}`,
    description: dress.description,
  };
}

export default async function DressDetailPage({ params }: { params: { id: string } }) {
  const dress = await getDressById(params.id);
  if (!dress) notFound();

  const all = await getDresses();
  const related = all
    .filter((d) => d.category === dress.category && d.id !== dress.id)
    .slice(0, 4);

  const photos = dress.photos?.length ? dress.photos : ["/dresses/dress-1.jpg"];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/dresses" className="text-sm font-bold text-gold-dark hover:underline">
        العودة لمعرض الفساتين
      </Link>

      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div>
          <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-gold/25 bg-cream shadow">
            <Image
              src={photos[0]}
              alt={dress.name}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
              priority
            />
            <div className="absolute right-3 top-3">
              <StockBadge stock={dress.stock} />
            </div>
          </div>
          {photos.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {photos.slice(1).map((photo, i) => (
                <div key={i} className="relative aspect-[3/4] overflow-hidden rounded-xl border border-gold/25 bg-cream">
                  <Image src={photo} alt={`${dress.name} — صورة ${i + 2}`} fill className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <span className="rounded-full bg-rose-soft px-3 py-1 text-xs font-bold text-burgundy">
            {categoryLabel(dress.category)}
          </span>
          <h1 className="mt-4 font-serif text-4xl font-bold text-burgundy">{dress.name}</h1>
          <p className="mt-4 leading-relaxed text-stone-600">{dress.description}</p>

          <div className="mt-6 rounded-2xl border border-gold/30 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-stone-500">السعر</span>
              <span className="text-2xl font-bold text-gold-dark">{formatPrice(dress.price)}</span>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-gold/20 pt-3">
              <span className="text-sm text-stone-500">حالة التوفر</span>
              <StockBadge stock={dress.stock} />
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <a
              href={whatsappLink(
                DRESSES_PHONE_INTL,
                `مرحباً، أريد حجز موعد قياس فستان "${dress.name}"`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-burgundy px-7 py-3 text-center text-base font-bold text-white shadow transition hover:bg-burgundy-dark"
            >
              احجزي عبر واتساب — {DRESSES_PHONE}
            </a>
            <Link
              href="/booking"
              className="rounded-full border-2 border-gold bg-white px-7 py-3 text-center text-base font-bold text-burgundy transition hover:bg-gold hover:text-white"
            >
              حجز موعد قياس أونلاين
            </Link>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-stone-500">
            للاستفسار عن المقاسات المتاحة أو تفاصيل الفستان، تواصلي معنا واتساب
            وسيتم الرد عليك في أقرب وقت.
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="font-serif text-3xl font-bold text-burgundy">فساتين مشابهة</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((d) => (
              <DressCard key={d.id} dress={d} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
