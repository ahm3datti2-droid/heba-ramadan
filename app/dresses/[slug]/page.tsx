import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StockBadge } from "@/components/DressCard";
import DressCard from "@/components/DressCard";
import { getDressBySlugOrId, getDresses } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import {
  categoryLabel,
  depositForDress,
  formatPrice,
  whatsappLink,
} from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  const dresses = await getDresses();
  return dresses.flatMap((d) => {
    const out: { slug: string }[] = [{ slug: d.slug || d.id }];
    if (d.slug && d.slug !== d.id) out.push({ slug: d.id });
    return out;
  });
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const dress = await getDressBySlugOrId(params.slug);
  if (!dress) return { title: "فستان غير موجود | هبة رمضان" };
  return {
    title: `${dress.name} | هبة رمضان — فساتين ${categoryLabel(dress.category)}`,
    description: dress.description,
  };
}

export default async function DressDetailPage({ params }: { params: { slug: string } }) {
  const dress = await getDressBySlugOrId(params.slug);
  if (!dress) notFound();
  const settings = await getSettings();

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
          {dress.name_en && (
            <p className="mt-1 text-lg text-stone-500" dir="ltr">{dress.name_en}</p>
          )}
          <p className="mt-4 leading-relaxed text-stone-600">{dress.description}</p>
          {(dress.sizes?.length || dress.color) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {dress.sizes?.map((s) => (
                <span key={s} className="rounded-full border border-gold/50 bg-white px-3 py-1 text-sm font-bold text-burgundy">
                  {s}
                </span>
              ))}
              {dress.color && (
                <span className="rounded-full border border-gold/50 bg-white px-3 py-1 text-sm font-bold text-burgundy">
                  اللون: {dress.color}
                </span>
              )}
            </div>
          )}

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

          <div className="mt-4 rounded-2xl border border-gold/40 bg-cream p-4 text-sm leading-relaxed text-stone-600">
            <p className="font-bold text-burgundy">سياسة العربون</p>
            <p className="mt-1">
              العربون: {formatPrice(depositForDress(dress.category))} — يُدفع
              وقت تأكيد موعد القياس، والموعد لا يُحجز قبل دفعه. العربون قابل
              للتبديل ليوم آخر، وغير مسترد عند الإلغاء.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <a
              href={whatsappLink(
                settings.dresses_phone_intl,
                `مرحباً، أريد حجز موعد قياس فستان "${dress.name}"`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-burgundy px-7 py-3 text-center text-base font-bold text-white shadow transition hover:bg-burgundy-dark"
            >
              احجزي عبر واتساب — {settings.dresses_phone}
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
