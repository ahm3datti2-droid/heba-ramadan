export const SITE_NAME = "هبة رمضان";
export const SITE_TAGLINE = "ميكب أرتيست وأتيليه فساتين زفاف";
export const SITE_CITY = "التل الكبير، الإسماعيلية";
export const ADDRESS = "التل الكبير، الإسماعيلية";

export const DRESSES_PHONE = "01201993577";
export const DRESSES_PHONE_INTL = "201201993577";
export const MAKEUP_PHONE = "01225123189";
export const MAKEUP_PHONE_INTL = "201225123189";

export const INSTAGRAM_DRESSES = "https://www.instagram.com/heba_ramadan_dress_";
export const INSTAGRAM_DRESSES_HANDLE = "@heba_ramadan_dress_";
export const INSTAGRAM_MAKEUP = "https://www.instagram.com/heba.ramadan.makeup.artist";
export const INSTAGRAM_MAKEUP_HANDLE = "@heba.ramadan.makeup.artist";
export const FACEBOOK_GROUP = "https://www.facebook.com/groups/1322617264594386/";

export const LOGO_URL = "/logo/logo-dresses.jpg";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.hebaramadan.com";

export function whatsappLink(intlPhone: string, message: string): string {
  return `https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`;
}

export const DRESS_CATEGORIES = [
  { value: "all", label: "الكل" },
  { value: "wedding", label: "زفاف" },
  { value: "soiree", label: "سواريه" },
  { value: "engagement", label: "خطوبة" },
  { value: "kids", label: "أطفال" },
] as const;

export type DressCategory = "wedding" | "soiree" | "engagement" | "kids";

export function categoryLabel(category: string): string {
  const found = DRESS_CATEGORIES.find((c) => c.value === category);
  return found ? found.label : category;
}

export function formatPrice(price: number | null | undefined): string {
  if (price === null || price === undefined) return "اطلبي سعر";
  return `${price.toLocaleString("ar-EG")} ج.م`;
}

// سياسة العربون — واحدة للفساتين والميكب: تُدفع وقت تأكيد الموعد،
// والموعد لا يُحجز قبل دفعها. العربون قابل للتبديل ليوم آخر،
// وغير مسترد عند الإلغاء.
// المبلغ حسب المناسبة: زفاف/عروسة 500 ج.م، خطوبة/سواريه 100 ج.م.
export const DEPOSIT_AMOUNTS: Record<string, number> = {
  bride: 500,
  engagement: 100,
  soiree: 100,
};

export function depositFor(service: string): number | null {
  return DEPOSIT_AMOUNTS[service] ?? null;
}

// أرقام الكاش اللي بيتبعت عليها العربون (أرسلها أحمد 2026-12-08):
// الفساتين 01150583306، الميكب 01125039669.
export const DEPOSIT_CASH: Record<string, string> = {
  dresses: "01150583306",
  makeup: "01125039669",
};

export function depositCashFor(service: string): string {
  return service === "fitting" ? DEPOSIT_CASH.dresses : DEPOSIT_CASH.makeup;
}

// عربون قياس الفستان حسب فئة الفستان: زفاف 500 ج.م، غيره 100 ج.م.
export function depositForDress(category: string): number {
  return category === "wedding" ? 500 : 100;
}
