"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { StockBadge } from "./DressCard";

/**
 * Dress photo gallery: main photo + thumbnails.
 * Tapping a thumbnail (or the main photo) opens the photo full-screen
 * in a lightbox with a smooth zoom/fade animation; swipe the arrows
 * (or the keyboard) to move between photos.
 */
export default function DressGallery({
  photos,
  name,
  stock,
}: {
  photos: string[];
  name: string;
  stock: boolean;
}) {
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);

  const close = useCallback(() => setLightbox(null), []);
  const step = useCallback(
    (dir: 1 | -1) =>
      setLightbox((cur) =>
        cur === null ? cur : (cur + dir + photos.length) % photos.length
      ),
    [photos.length]
  );

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") step(1);
      if (e.key === "ArrowRight") step(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [lightbox, close, step]);

  return (
    <div>
      <style>{`
        @keyframes gallery-fade-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes gallery-zoom-in { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }
        @keyframes gallery-photo-in { from { opacity: 0.35; } to { opacity: 1; } }
        .gallery-fade-in { animation: gallery-fade-in 0.25s ease both; }
        .gallery-zoom-in { animation: gallery-zoom-in 0.3s ease both; }
        .gallery-photo-in { animation: gallery-photo-in 0.35s ease both; }
      `}</style>

      {/* Main photo — tap to open full-screen */}
      <button
        type="button"
        onClick={() => setLightbox(active)}
        className="relative block aspect-[3/4] w-full overflow-hidden rounded-2xl border border-gold/25 bg-cream shadow"
        aria-label="عرض الصورة بالحجم الكامل"
      >
        <Image
          key={active}
          src={photos[active]}
          alt={name}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="gallery-photo-in object-cover"
          priority
        />
        <span className="absolute right-3 top-3">
          <StockBadge stock={stock} />
        </span>
        <span className="absolute bottom-3 left-3 rounded-full bg-black/55 px-3 py-1 text-xs font-bold text-white">
          اضغطي للتكبير
        </span>
      </button>

      {/* Thumbnails — tap to open that photo full-screen, smoothly */}
      {photos.length > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-3">
          {photos.map((photo, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setActive(i);
                setLightbox(i);
              }}
              aria-label={`عرض صورة ${i + 1} بالحجم الكامل`}
              className={`relative aspect-[3/4] overflow-hidden rounded-xl border bg-cream transition ${
                i === active
                  ? "border-gold ring-2 ring-gold"
                  : "border-gold/25 hover:border-gold"
              }`}
            >
              <Image
                src={photo}
                alt={`${name} — صورة ${i + 1}`}
                fill
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className="gallery-fade-in fixed inset-0 z-50 flex flex-col bg-black/90"
          onClick={close}
          role="dialog"
          aria-label={`${name} — صورة ${lightbox + 1} من ${photos.length}`}
        >
          <div className="flex items-center justify-between px-4 py-3 text-white">
            <span className="text-sm font-bold" dir="ltr">
              {lightbox + 1} / {photos.length}
            </span>
            <button
              type="button"
              onClick={close}
              aria-label="إغلاق"
              className="rounded-full bg-white/15 px-4 py-2 text-base font-bold text-white transition hover:bg-white/30"
            >
              ✕ إغلاق
            </button>
          </div>

          <div
            className="relative min-h-0 flex-1"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              key={lightbox}
              src={photos[lightbox]}
              alt={`${name} — صورة ${lightbox + 1}`}
              fill
              sizes="100vw"
              className="gallery-zoom-in object-contain"
              priority
            />
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="الصورة التالية"
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 px-4 py-3 text-xl font-bold text-white transition hover:bg-white/30"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="الصورة السابقة"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 px-4 py-3 text-xl font-bold text-white transition hover:bg-white/30"
                >
                  ›
                </button>
              </>
            )}
          </div>

          {photos.length > 1 && (
            <div
              className="flex justify-center gap-2 px-4 py-4"
              onClick={(e) => e.stopPropagation()}
            >
              {photos.map((photo, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setLightbox(i)}
                  aria-label={`عرض صورة ${i + 1}`}
                  className={`relative h-16 w-12 overflow-hidden rounded-lg border-2 transition ${
                    i === lightbox ? "border-gold" : "border-transparent opacity-60"
                  }`}
                >
                  <Image
                    src={photo}
                    alt=""
                    fill
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
