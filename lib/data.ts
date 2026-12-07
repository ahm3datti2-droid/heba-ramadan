import { getSupabase } from "./supabase";
import seed from "../data/seed.json";

export interface Dress {
  id: string;
  name: string;
  category: string;
  price: number | null;
  stock: boolean;
  photos: string[];
  description: string;
  created_at?: string;
}

export interface Package {
  id: string;
  title: string;
  type: "bride" | "soiree" | "engagement";
  price: number | null;
  features: string[];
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
  created_at?: string;
}

function seedDresses(): Dress[] {
  return (seed.dresses as Dress[]).map((d) => ({ ...d }));
}

function seedPackages(): Package[] {
  return (seed.packages as Package[]).map((p) => ({ ...p }));
}

export async function getDresses(): Promise<Dress[]> {
  const supabase = getSupabase();
  if (!supabase) return seedDresses();
  const { data, error } = await supabase
    .from("dresses")
    .select("*")
    .order("created_at", { ascending: false });
  if (error || !data || data.length === 0) return seedDresses();
  return data as Dress[];
}

export async function getDressById(id: string): Promise<Dress | null> {
  const dresses = await getDresses();
  return dresses.find((d) => d.id === id) ?? null;
}

export async function getPackages(): Promise<Package[]> {
  const supabase = getSupabase();
  if (!supabase) return seedPackages();
  const { data, error } = await supabase
    .from("packages")
    .select("*")
    .order("created_at", { ascending: true });
  if (error || !data || data.length === 0) return seedPackages();
  return data as Package[];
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
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return data as GalleryItem[];
}

export function getLooks(): string[] {
  return [...(seed.looks as string[])];
}
