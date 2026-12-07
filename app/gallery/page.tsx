import Image from "next/image";
import { getGalleryItems } from "@/lib/data";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "قبل وبعد | هبة رمضان — أعمال الميكب",
  description:
    "معرض قبل وبعد — شاهدي الفرق الذي يصنعه ميكب هبة رمضان، ميكب أرتيست معتمدة في التل الكبير، الإسماعيلية.",
};

export default async function GalleryPage() {
  const [items, settings] = await Promise.all([getGalleryItems(), getSettings()]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-center font-serif text-4xl font-bold text-burgundy">قبل وبعد</h1>
      <p className="mx-auto mt-3 max-w-2xl text-center leading-relaxed text-stone-500">
        أعمال حقيقية من الأتيليه — شوفي الفرق قبل الميكب وبعده. تابعي المزيد
        على إنستجرام{" "}
        <a
          href={settings.instagram_makeup}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-gold-dark hover:underline"
        >
          @{settings.instagram_makeup.replace(/\/$/, "").split("/").pop()}
        </a>
      </p>

      {items.length > 0 ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="overflow-hidden rounded-2xl border border-gold/25 bg-white shadow-sm"
            >
              <div className="grid grid-cols-2">
                <div className="relative aspect-[3/4] bg-cream">
                  <Image
                    src={item.before_url}
                    alt={`قبل — ${item.title}`}
                    fill
                    sizes="(max-width: 640px) 50vw, 33vw"
                    className="object-cover"
                  />
                  <span className="absolute bottom-2 right-2 rounded-full bg-black/70 px-3 py-1 text-xs font-bold text-white">
                    قبل
                  </span>
                </div>
                <div className="relative aspect-[3/4] bg-cream">
                  <Image
                    src={item.after_url}
                    alt={`بعد — ${item.title}`}
                    fill
                    sizes="(max-width: 640px) 50vw, 33vw"
                    className="object-cover"
                  />
                  <span className="absolute bottom-2 right-2 rounded-full bg-gold px-3 py-1 text-xs font-bold text-white">
                    بعد
                  </span>
                </div>
              </div>
              <h2 className="p-4 text-center font-serif text-xl font-bold text-burgundy">
                {item.title}
              </h2>
            </article>
          ))}
        </div>
      ) : (
        <p className="mx-auto mt-10 max-w-xl rounded-2xl border border-dashed border-gold/40 bg-white p-10 text-center leading-relaxed text-stone-500">
          معرض قبل وبعد ستظهر أعماله هنا قريباً — تابعي إنستجرام الميكب لأحدث
          الأعمال.
        </p>
      )}
    </div>
  );
}
