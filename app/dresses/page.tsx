import Link from "next/link";
import DressCard from "@/components/DressCard";
import { getCategories, getDresses } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "معرض الفساتين | هبة رمضان — فساتين زفاف وخطوبة وسواريه",
  description:
    "معرض فساتين هبة رمضان — زفاف، سواريه، خطوبة، أطفال. كل فستان بصفحة فيها التفاصيل والسعر أو اطلبي سعر، وحالة التوفر. التل الكبير، الإسماعيلية.",
};

export default async function DressesPage({
  searchParams,
}: {
  searchParams: { cat?: string };
}) {
  const [dresses, categories] = await Promise.all([getDresses(), getCategories()]);
  const activeCat = searchParams.cat ?? "all";
  const filtered =
    activeCat === "all"
      ? dresses
      : dresses.filter((d) => d.category === activeCat);
  const tabs = [
    { value: "all", label: "الكل" },
    ...categories
      .filter((c) => c.id !== "uncategorized")
      .map((c) => ({ value: c.id, label: c.name })),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-center font-serif text-4xl font-bold text-burgundy">
        معرض الفساتين
      </h1>
      <p className="mt-3 text-center text-stone-500">
        زفاف، سواريه، خطوبة، أطفال — اختاري فستانك وشوفي التفاصيل والسعر
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
        {tabs.map((cat) => {
          const active = cat.value === activeCat;
          return (
            <Link
              key={cat.value}
              href={cat.value === "all" ? "/dresses" : `/dresses?cat=${cat.value}`}
              className={`rounded-full px-5 py-2 text-sm font-bold transition ${
                active
                  ? "bg-burgundy text-white shadow"
                  : "border border-gold bg-white text-burgundy hover:bg-gold hover:text-white"
              }`}
            >
              {cat.label}
            </Link>
          );
        })}
      </div>

      {filtered.length > 0 ? (
        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((dress) => (
            <DressCard key={dress.id} dress={dress} />
          ))}
        </div>
      ) : (
        <p className="mt-12 rounded-2xl border border-dashed border-gold/40 bg-white p-10 text-center text-stone-500">
          لا توجد فساتين في هذا القسم حالياً — تابعينا قريباً
        </p>
      )}
    </div>
  );
}
