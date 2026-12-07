import { getSupabase, getSupabaseBrowser } from "./supabase";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ADDRESS,
  DRESSES_PHONE,
  DRESSES_PHONE_INTL,
  FACEBOOK_GROUP,
  INSTAGRAM_DRESSES,
  INSTAGRAM_MAKEUP,
  MAKEUP_PHONE,
  MAKEUP_PHONE_INTL,
} from "./site";

export interface SiteSettings {
  dresses_phone: string;
  dresses_phone_intl: string;
  makeup_phone: string;
  makeup_phone_intl: string;
  working_hours: string;
  address: string;
  instagram_dresses: string;
  instagram_makeup: string;
  facebook_group: string;
  hero_text: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  dresses_phone: DRESSES_PHONE,
  dresses_phone_intl: DRESSES_PHONE_INTL,
  makeup_phone: MAKEUP_PHONE,
  makeup_phone_intl: MAKEUP_PHONE_INTL,
  working_hours: "الأتيليه شغال 24 ساعة أونلاين — شوفي واختاري واحجزي من غير ما تتصلي",
  address: ADDRESS,
  instagram_dresses: INSTAGRAM_DRESSES,
  instagram_makeup: INSTAGRAM_MAKEUP,
  facebook_group: FACEBOOK_GROUP,
  hero_text:
    "فساتين زفاف وخطوبة وسواريه تليق بأجمل يوم في حياتك، وميكب عروسة وسواريه بأيدي ميكب أرتيست معتمدة — في التل الكبير، الإسماعيلية.",
};

export const SETTING_FIELDS: { key: keyof SiteSettings; label: string; hint: string }[] = [
  { key: "dresses_phone", label: "رقم واتساب حجز الفساتين", hint: "مثال: 01201993577" },
  { key: "dresses_phone_intl", label: "نفس الرقم بالصيغة الدولية", hint: "مثال: 201201993577 (من غير +)" },
  { key: "makeup_phone", label: "رقم واتساب حجز الميكب", hint: "مثال: 01225123189" },
  { key: "makeup_phone_intl", label: "نفس الرقم بالصيغة الدولية", hint: "مثال: 201225123189 (من غير +)" },
  { key: "working_hours", label: "مواعيد العمل", hint: "تظهر تحت أزرار الحجز في الصفحة الرئيسية" },
  { key: "address", label: "العنوان", hint: "مثال: التل الكبير، الإسماعيلية" },
  { key: "instagram_dresses", label: "رابط إنستجرام الفساتين", hint: "رابط كامل يبدأ بـ https://" },
  { key: "instagram_makeup", label: "رابط إنستجرام الميكب", hint: "رابط كامل يبدأ بـ https://" },
  { key: "facebook_group", label: "رابط فيسبوك", hint: "رابط الجروب أو الصفحة" },
  { key: "hero_text", label: "نص الهيرو في الصفحة الرئيسية", hint: "الفقرة التعريفية تحت اسم الأتيليه" },
];

function mergeSettings(rows: { key: string; value: string }[] | null | undefined): SiteSettings {
  const out: SiteSettings = { ...DEFAULT_SETTINGS };
  if (rows) {
    for (const row of rows) {
      if (row.key in out && typeof row.value === "string") {
        (out as unknown as Record<string, string>)[row.key] = row.value;
      }
    }
  }
  return out;
}

async function loadFrom(client: SupabaseClient | null): Promise<SiteSettings> {
  if (!client) return { ...DEFAULT_SETTINGS };
  const { data, error } = await client.from("settings").select("key, value");
  if (error || !data) return { ...DEFAULT_SETTINGS };
  return mergeSettings(data as { key: string; value: string }[]);
}

/** Server-side settings (pages, layout). Falls back to the built-in values. */
export async function getSettings(): Promise<SiteSettings> {
  return loadFrom(getSupabase());
}

/** Browser-side settings (booking form). Falls back to the built-in values. */
export async function fetchSettingsBrowser(): Promise<SiteSettings> {
  return loadFrom(getSupabaseBrowser());
}
