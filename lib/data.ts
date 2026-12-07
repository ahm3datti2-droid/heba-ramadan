import { getSupabase } from "./supabase";
import seed from "../data/seed.json";
import { DRESS_CATEGORIES } from "./site";

export interface Dress {
  id: string;
  name: string;
  name_en?: string | null;
  slug?: string | null;
  category: string;
  price: number | null;
  stock: boolean;
  photos: string[];
  description: string;
  sizes?: string[];
  color?: string | null;
  featured?: boolean;
  status?: "published" | "draft";
  sort_order?: number;
  created_at?: string;
}

export interface Package {
  id: string;
  title: string;
  type: "bride" | "soiree" | "engagement";
  price: number | null;
  features: string[];
  duration?: string | null;
  image?: string | null;
  featured?: boolean;
  status?: "published" | "draft";
  created_at?: string;
}

export interface Booking {
  id: string;
  service_type: string;
  date: string;
  name: string;
  phone: string;
  notes: string | null;
  status: string;
  payment_screenshot_url?: string | null;
  created_at?: string;
}

export interface Review {
  id: string;
  client_name: string;
  text: string;
  rating: number;
  approved: boolean;
  created_at?: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  before_url: string;
  after_url: string;
  sort_order?: number;
  created_at?: string;
}

export interface Category {
  id: string;
  name: string;
  name_en?: string | null;
  sort_order?: number;
}

/** Slugs backfilled in supabase/migration-admin-v2.sql (transliterated names). */
const SLUG_BY_ID: Record<string, string> = {
  "dress-2": "fustan-suwarih-zayti-mutaraz",
  "dress-3": "fasatin-suwarih-mutaraza-mannequin",
  "dress-4": "fustan-suwarih-shambin-mutaraz",
  "dress-6": "fustan-zafaf-bikashkasha-tabaqat",
  "dress-9": "fustan-zafaf-abyad-mutaraz-bilkharaz",
  "dress-10": "fustan-zafaf-abyad-dantil",
  "dress-11": "fustan-suwarih-aswad",
  "dress-13": "fustan-zafaf-murassa-qissa-huriya",
  "dress-14": "fustan-zafaf-mutaraz-bitarha",
  "dress-16": "fustan-zafaf-bitarha-tawila",
  "dress-18": "fustan-zafaf-shambin-dantil-mutaraz",
  "dress-19": "fustan-zafaf-abyad-mutaraz-mannequin",
  "dress-20": "fustan-suwarih-wardi",
};

export function dressUrl(d: Pick<Dress, "id" | "slug">): string {
  return `/dresses/${d.slug || d.id}`;
}

function seedDresses(): Dress[] {
  return (seed.dresses as Dress[]).map((d) => ({
    ...d,
    slug: SLUG_BY_ID[d.id] || d.id,
    name_en: null,
    sizes: [],
    color: null,
    featured: false,
    status: "published" as const,
    sort_order: 0,
  }));
}

function seedPackages(): Package[] {
  return (seed.packages as Package[]).map((p) => ({
    ...p,
    duration: null,
    image: null,
    featured: false,
    status: "published" as const,
  }));
}

export async function getDresses(): Promise<Dress[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return seedDresses();
  try {
    // Raw REST fetch, NOT supabase-js: on 2026-12-07 supabase-js with a
    // two-key ordering returned 10 rows and dropped dress-18, and on
    // 2026-12-08 supabase-js with a single sort_order ordering returned
    // 11 rows and dropped dress-19/20 in the same request where raw fetch
    // returned all 13 — no error either time. Raw fetch has returned the
    // full set in every test, so it is the read path now.
    const res = await fetch(
      `${url}/rest/v1/dresses?select=*&status=eq.published`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        cache: "no-store",
      }
    );
    if (!res.ok) return seedDresses();
    const data = (await res.json()) as Dress[];
    if (!Array.isArray(data) || data.length === 0) return seedDresses();
    // Sort client-side: explicit sort_order first (asc), NULLs last, so
    // newly added dresses with an explicit order come first.
    return [...data].sort((a, b) => {
      const ao = a.sort_order ?? Number.POSITIVE_INFINITY;
      const bo = b.sort_order ?? Number.POSITIVE_INFINITY;
      return ao - bo;
    });
  } catch {
    return seedDresses();
  }
}

export async function getDressById(id: string): Promise<Dress | null> {
  const dresses = await getDresses();
  return dresses.find((d) => d.id === id) ?? null;
}

/** Public dress lookup: accepts a slug or a legacy id, so old links keep working. */
export async function getDressBySlugOrId(slugOrId: string): Promise<Dress | null> {
  const dresses = await getDresses();
  return (
    dresses.find((d) => d.slug === slugOrId) ??
    dresses.find((d) => d.id === slugOrId) ??
    null
  );
}

export async function getPackages(): Promise<Package[]> {
  const supabase = getSupabase();
  if (!supabase) return seedPackages();
  const { data, error } = await supabase
    .from("packages")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: true });
  if (error || !data || data.length === 0) return seedPackages();
  return data as Package[];
}

export async function getCategories(): Promise<Category[]> {
  const fallback: Category[] = DRESS_CATEGORIES.map((c, i) => ({
    id: c.value,
    name: c.label,
    name_en: null,
    sort_order: i + 1,
  }));
  const supabase = getSupabase();
  if (!supabase) return fallback;
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error || !data || data.length === 0) return fallback;
  return data as Category[];
}

export async function getApprovedReviews(): Promise<Review[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("approved", true)
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return data as Review[];
}

export async function getGalleryItems(): Promise<GalleryItem[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("gallery_items")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return data as GalleryItem[];
}

export function getLooks(): string[] {
  return [...(seed.looks as string[])];
}
