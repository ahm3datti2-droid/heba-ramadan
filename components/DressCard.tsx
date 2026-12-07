import Image from "next/image";
import Link from "next/link";
import { dressUrl } from "@/lib/data";
import { categoryLabel, formatPrice } from "@/lib/site";
import type { Dress } from "@/lib/data";

export function StockBadge({ stock }: { stock: boolean }) {
  return stock ? (
    <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow">
      متوفر
    </span>
  ) : (
    <span className="rounded-full bg-stone-500 px-3 py-1 text-xs font-bold text-white shadow">
      غير متوفر
    </span>
  );
}

export default function DressCard({ dress }: { dress: Dress }) {
  const photo = dress.photos?.[0] ?? "/dresses/dress-1.jpg";
  return (
    <Link
      href={dressUrl(dress)}
      className="group overflow-hidden rounded-2xl border border-gold/25 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-cream">
        <Image
          src={photo}
          alt={dress.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute right-3 top-3">
          <StockBadge stock={dress.stock} />
        </div>
        <span className="absolute bottom-3 right-3 rounded-full bg-burgundy/90 px-3 py-1 text-xs font-bold text-white">
          {categoryLabel(dress.category)}
        </span>
      </div>
      <div className="p-4">
        <h3 className="font-serif text-lg font-bold text-burgundy">{dress.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-stone-500">{dress.description}</p>
        <p className="mt-2 text-base font-bold text-gold-dark">{formatPrice(dress.price)}</p>
      </div>
    </Link>
  );
}
