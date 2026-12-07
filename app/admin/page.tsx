"use client";

import { useEffect, useMemo, useState } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getSupabaseBrowser, isSupabaseConfigured } from "@/lib/supabase";
import { categoryLabel, formatPrice } from "@/lib/site";
import { DEFAULT_SETTINGS, SETTING_FIELDS, type SiteSettings } from "@/lib/settings";
import type { Booking, Category, Dress, GalleryItem, Package, Review } from "@/lib/data";

type Tab =
  | "dashboard"
  | "dresses"
  | "categories"
  | "packages"
  | "bookings"
  | "reviews"
  | "gallery"
  | "settings";

const TABS: { value: Tab; label: string }[] = [
  { value: "dashboard", label: "الرئيسية" },
  { value: "dresses", label: "الفساتين" },
  { value: "categories", label: "الأقسام" },
  { value: "packages", label: "الباقات" },
  { value: "bookings", label: "الحجوزات" },
  { value: "reviews", label: "الآراء" },
  { value: "gallery", label: "قبل وبعد" },
  { value: "settings", label: "الإعدادات" },
];

const SERVICE_LABELS: Record<string, string> = {
  fitting: "قياس فستان",
  bride: "ميكب عروسة",
  engagement: "ميكب خطوبة",
  soiree: "ميكب سواريه",
};

const BOOKING_STATUS_LABELS: Record<string, string> = {
  new: "جديد",
  confirmed: "مؤكد",
  done: "تم",
  cancelled: "ملغي",
};

/** Arabic → Latin transliteration for URL slugs. */
const AR_MAP: Record<string, string> = {
  ا: "a", أ: "a", إ: "a", آ: "a", ب: "b", ت: "t", ث: "th", ج: "j",
  ح: "h", خ: "kh", د: "d", ذ: "dh", ر: "r", ز: "z", س: "s", ش: "sh",
  ص: "s", ض: "d", ط: "t", ظ: "z", ع: "a", غ: "gh", ف: "f", ق: "q",
  ك: "k", ل: "l", م: "m", ن: "n", ه: "h", و: "w", ي: "y", ى: "a",
  ة: "a", ء: "", ئ: "y", ؤ: "w",
};

function transliterateSlug(text: string): string {
  const clean = text
    .replace(/[ًٌٍَُِّْـ]/g, "")
    .split("")
    .map((ch) => AR_MAP[ch] ?? ch)
    .join("");
  return (
    clean
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || `dress-${Date.now()}`
  );
}

/** Compress an image in the browser before upload (max 1600px, JPEG 0.82). */
async function compressImage(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const maxSide = 1600;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 400_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82)
    );
    if (!blob) return file;
    const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], name, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

/** Egyptian phone → wa.me number (01xxxxxxxxx → 201xxxxxxxxx). */
function egyptWaNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("01")) return `20${digits.slice(1)}`;
  if (digits.startsWith("20")) return digits;
  if (digits.startsWith("2") && digits.length === 12) return digits;
  return `20${digits}`;
}

/** Two-step delete button (no browser confirm dialog). */
function DeleteButton({
  onDelete,
  label = "حذف",
  title,
}: {
  onDelete: () => void;
  label?: string;
  title?: string;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      title={title}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onDelete();
        } else {
          setArmed(true);
        }
      }}
      className={`text-sm font-bold hover:underline ${
        armed ? "rounded-lg bg-red-600 px-2 py-1 text-white" : "text-red-600"
      }`}
    >
      {armed ? "اضغطي للتأكيد" : label}
    </button>
  );
}

const inputCls =
  "mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 outline-none focus:border-gold";
const labelCls = "text-sm font-bold text-burgundy";
const btnPrimary =
  "rounded-full bg-burgundy px-7 py-3 font-bold text-white transition hover:bg-burgundy-dark disabled:opacity-60";
const btnGhost =
  "rounded-full border border-gold px-7 py-3 font-bold text-burgundy";

export default function AdminPage() {
  const [configured] = useState(isSupabaseConfigured());
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<Tab>("dashboard");

  const [dresses, setDresses] = useState<Dress[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [message, setMessage] = useState("");
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  // Dress form
  const [dressForm, setDressForm] = useState({
    id: "",
    name: "",
    name_en: "",
    slug: "",
    slugTouched: false,
    category: "wedding",
    description: "",
    price: "",
    priceOnRequest: true,
    stock: true,
    featured: false,
    status: "published" as "published" | "draft",
    sort_order: "",
    sizes: "",
    color: "",
    photos: [] as string[],
  });
  const [dressSearch, setDressSearch] = useState("");
  const [dressCatFilter, setDressCatFilter] = useState("all");
  const [dressSort, setDressSort] = useState("newest");
  const [dragPhoto, setDragPhoto] = useState<number | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");

  // Category form
  const [categoryForm, setCategoryForm] = useState({
    id: "",
    name: "",
    name_en: "",
    sort_order: "",
  });

  // Package form
  const [packageForm, setPackageForm] = useState({
    id: "",
    title: "",
    type: "bride" as "bride" | "soiree" | "engagement",
    price: "",
    duration: "",
    features: "",
    image: "",
    featured: false,
    status: "published" as "published" | "draft",
  });

  // Booking filters
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingStatusFilter, setBookingStatusFilter] = useState("all");
  const [bookingDateFilter, setBookingDateFilter] = useState("");

  // Review form
  const [reviewForm, setReviewForm] = useState({
    id: "",
    client_name: "",
    text: "",
    rating: 5,
    approved: true,
  });

  // Gallery form
  const [galleryForm, setGalleryForm] = useState({
    id: "",
    title: "",
    before_url: "",
    after_url: "",
  });

  useEffect(() => {
    const client = getSupabaseBrowser();
    setSupabase(client);
    if (!client) return;
    client.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function loadAll() {
    if (!supabase) return;
    const [d, p, b, r, g, c, s] = await Promise.all([
      supabase.from("dresses").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
      supabase.from("packages").select("*").order("created_at", { ascending: true }),
      supabase.from("bookings").select("*").order("created_at", { ascending: false }),
      supabase.from("reviews").select("*").order("created_at", { ascending: false }),
      supabase.from("gallery_items").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("sort_order", { ascending: true }),
      supabase.from("settings").select("key, value"),
    ]);
    const errs: string[] = [];
    if (d.error) errs.push("الفساتين: " + d.error.message);
    if (p.error) errs.push("الباقات: " + p.error.message);
    if (b.error) errs.push("الحجوزات: " + b.error.message);
    if (r.error) errs.push("الآراء: " + r.error.message);
    if (g.error) errs.push("المعرض: " + g.error.message);
    if (c.error) errs.push("الأقسام: " + c.error.message);
    if (s.error) errs.push("الإعدادات: " + s.error.message);
    setLoadErrors(errs);
    if (d.data) setDresses(d.data as Dress[]);
    if (p.data) setPackages(p.data as Package[]);
    if (b.data) setBookings(b.data as Booking[]);
    if (r.data) setReviews(r.data as Review[]);
    if (g.data) setGallery(g.data as GalleryItem[]);
    if (c.data) setCategories(c.data as Category[]);
    if (s.data) {
      const merged: SiteSettings = { ...DEFAULT_SETTINGS };
      for (const row of s.data as { key: string; value: string }[]) {
        if (row.key in merged) (merged as unknown as Record<string, string>)[row.key] = row.value;
      }
      setSettingsForm(merged);
    }
  }

  function catName(id: string): string {
    return categories.find((c) => c.id === id)?.name ?? categoryLabel(id);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setAuthError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError("بيانات الدخول غير صحيحة — تأكدي من الإيميل وكلمة السر.");
    setLoading(false);
  }

  async function handleLogout() {
    await supabase?.auth.signOut();
    setUser(null);
  }

  /** Upload (with compression) to the product-images bucket, returns the public URL. */
  async function uploadImage(file: File, folder: string): Promise<string | null> {
    if (!supabase) return null;
    setUploading(true);
    const compressed = await compressImage(file);
    const path = `${folder}/${Date.now()}-${compressed.name.replace(/\s+/g, "-")}`;
    const { error } = await supabase.storage.from("product-images").upload(path, compressed);
    setUploading(false);
    if (error) {
      setMessage(`خطأ أثناء رفع الصورة: ${error.message}`);
      return null;
    }
    const { data } = supabase.storage.from("product-images").getPublicUrl(path);
    return data.publicUrl;
  }

  // ---------- Dresses ----------
  function resetDressForm() {
    setDressForm({
      id: "", name: "", name_en: "", slug: "", slugTouched: false,
      category: categories[0]?.id ?? "wedding", description: "",
      price: "", priceOnRequest: true, stock: true, featured: false,
      status: "published", sort_order: "", sizes: "", color: "", photos: [],
    });
  }

  function editDress(d: Dress) {
    setDressForm({
      id: d.id,
      name: d.name,
      name_en: d.name_en ?? "",
      slug: d.slug ?? "",
      slugTouched: true,
      category: d.category,
      description: d.description,
      price: d.price === null ? "" : String(d.price),
      priceOnRequest: d.price === null,
      stock: d.stock,
      featured: d.featured ?? false,
      status: d.status ?? "published",
      sort_order: d.sort_order ? String(d.sort_order) : "",
      sizes: (d.sizes ?? []).join("، "),
      color: d.color ?? "",
      photos: [...(d.photos ?? [])],
    });
    setTab("dresses");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveDress(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    if (!dressForm.name.trim()) {
      setMessage("اكتبي اسم الفستان أولاً.");
      return;
    }
    setLoading(true);
    setMessage("");
    const slug = (dressForm.slugTouched && dressForm.slug.trim()) || transliterateSlug(dressForm.name);
    const id = dressForm.id || slug;
    const payload = {
      id,
      slug,
      name: dressForm.name.trim(),
      name_en: dressForm.name_en.trim() || null,
      category: dressForm.category,
      description: dressForm.description.trim(),
      price: dressForm.priceOnRequest || dressForm.price.trim() === "" ? null : Number(dressForm.price),
      stock: dressForm.stock,
      featured: dressForm.featured,
      status: dressForm.status,
      sort_order: dressForm.sort_order.trim() === "" ? 0 : Number(dressForm.sort_order),
      sizes: dressForm.sizes.split(/[،,]/).map((s) => s.trim()).filter(Boolean),
      color: dressForm.color.trim() || null,
      photos: dressForm.photos,
    };
    const { error } = await supabase.from("dresses").upsert(payload);
    if (error) setMessage(`خطأ أثناء الحفظ: ${error.message}`);
    else {
      setMessage("تم حفظ الفستان بنجاح.");
      resetDressForm();
      loadAll();
    }
    setLoading(false);
  }

  async function duplicateDress(d: Dress) {
    if (!supabase) return;
    const baseSlug = `${d.slug || d.id}-copy`;
    let slug = baseSlug;
    let n = 2;
    while (dresses.some((x) => x.slug === slug || x.id === slug)) {
      slug = `${baseSlug}-${n}`;
      n += 1;
    }
    const { error } = await supabase.from("dresses").insert({
      id: slug,
      slug,
      name: `${d.name} (نسخة)`,
      name_en: d.name_en ?? null,
      category: d.category,
      description: d.description,
      price: d.price,
      stock: d.stock,
      featured: false,
      status: "draft",
      sort_order: d.sort_order ?? 0,
      sizes: d.sizes ?? [],
      color: d.color ?? null,
      photos: d.photos ?? [],
    });
    if (error) setMessage(`خطأ أثناء النسخ: ${error.message}`);
    else {
      setMessage("تم نسخ الفستان كمسودة — عدّليه وانشريه عند الجاهزية.");
      loadAll();
    }
  }

  async function deleteDress(id: string) {
    if (!supabase) return;
    await supabase.from("dresses").delete().eq("id", id);
    setMessage("تم حذف الفستان.");
    loadAll();
  }

  const filteredDresses = useMemo(() => {
    let list = dresses;
    if (dressCatFilter !== "all") list = list.filter((d) => d.category === dressCatFilter);
    if (dressSearch.trim()) {
      const q = dressSearch.trim();
      list = list.filter(
        (d) => d.name.includes(q) || (d.name_en ?? "").toLowerCase().includes(q.toLowerCase())
      );
    }
    const sorted = [...list];
    if (dressSort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name, "ar"));
    else if (dressSort === "price-asc") sorted.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    else if (dressSort === "price-desc") sorted.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    else if (dressSort === "order") sorted.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    else sorted.sort((a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime());
    return sorted;
  }, [dresses, dressSearch, dressCatFilter, dressSort]);

  // ---------- Categories ----------
  function resetCategoryForm() {
    setCategoryForm({ id: "", name: "", name_en: "", sort_order: "" });
  }

  function editCategory(c: Category) {
    setCategoryForm({
      id: c.id,
      name: c.name,
      name_en: c.name_en ?? "",
      sort_order: c.sort_order ? String(c.sort_order) : "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    if (!categoryForm.name.trim()) {
      setMessage("اكتبي اسم القسم أولاً.");
      return;
    }
    setLoading(true);
    setMessage("");
    const id = categoryForm.id || transliterateSlug(categoryForm.name);
    const { error } = await supabase.from("categories").upsert({
      id,
      name: categoryForm.name.trim(),
      name_en: categoryForm.name_en.trim() || null,
      sort_order: categoryForm.sort_order.trim() === "" ? 0 : Number(categoryForm.sort_order),
    });
    if (error) setMessage(`خطأ أثناء الحفظ: ${error.message}`);
    else {
      setMessage("تم حفظ القسم بنجاح.");
      resetCategoryForm();
      loadAll();
    }
    setLoading(false);
  }

  async function deleteCategory(id: string) {
    if (!supabase) return;
    if (id === "uncategorized") {
      setMessage("قسم «غير مصنف» لا يمكن حذفه — فساتين الأقسام المحذوفة تنتقل إليه.");
      return;
    }
    setLoading(true);
    // Move its dresses to "uncategorized" first, then delete the category.
    const { error: moveError } = await supabase
      .from("dresses")
      .update({ category: "uncategorized" })
      .eq("category", id);
    if (moveError) {
      setMessage(`خطأ أثناء نقل الفساتين: ${moveError.message}`);
      setLoading(false);
      return;
    }
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) setMessage(`خطأ أثناء الحذف: ${error.message}`);
    else {
      setMessage("تم حذف القسم ونقل فساتينه إلى «غير مصنف».");
      loadAll();
    }
    setLoading(false);
  }

  // ---------- Packages ----------
  function resetPackageForm() {
    setPackageForm({
      id: "", title: "", type: "bride", price: "", duration: "",
      features: "", image: "", featured: false, status: "published",
    });
  }

  function editPackage(p: Package) {
    setPackageForm({
      id: p.id,
      title: p.title,
      type: p.type,
      price: p.price === null ? "" : String(p.price),
      duration: p.duration ?? "",
      features: p.features.join("\n"),
      image: p.image ?? "",
      featured: p.featured ?? false,
      status: p.status ?? "published",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function savePackage(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    if (!packageForm.title.trim()) {
      setMessage("اكتبي عنوان الباقة أولاً.");
      return;
    }
    setLoading(true);
    setMessage("");
    const id = packageForm.id || transliterateSlug(packageForm.title);
    const { error } = await supabase.from("packages").upsert({
      id,
      title: packageForm.title.trim(),
      type: packageForm.type,
      price: packageForm.price.trim() === "" ? null : Number(packageForm.price),
      duration: packageForm.duration.trim() || null,
      features: packageForm.features.split("\n").map((f) => f.trim()).filter(Boolean),
      image: packageForm.image.trim() || null,
      featured: packageForm.featured,
      status: packageForm.status,
    });
    if (error) setMessage(`خطأ أثناء الحفظ: ${error.message}`);
    else {
      setMessage("تم حفظ الباقة بنجاح.");
      resetPackageForm();
      loadAll();
    }
    setLoading(false);
  }

  async function duplicatePackage(p: Package) {
    if (!supabase) return;
    const base = `${p.id}-copy`;
    let id = base;
    let n = 2;
    while (packages.some((x) => x.id === id)) {
      id = `${base}-${n}`;
      n += 1;
    }
    const { error } = await supabase.from("packages").insert({
      id,
      title: `${p.title} (نسخة)`,
      type: p.type,
      price: p.price,
      duration: p.duration ?? null,
      features: p.features ?? [],
      image: p.image ?? null,
      featured: false,
      status: "draft",
    });
    if (error) setMessage(`خطأ أثناء النسخ: ${error.message}`);
    else {
      setMessage("تم نسخ الباقة كمسودة.");
      loadAll();
    }
  }

  async function deletePackage(id: string) {
    if (!supabase) return;
    await supabase.from("packages").delete().eq("id", id);
    setMessage("تم حذف الباقة.");
    loadAll();
  }

  // ---------- Bookings ----------
  async function setBookingStatus(id: string, status: string) {
    if (!supabase) return;
    await supabase.from("bookings").update({ status }).eq("id", id);
    loadAll();
  }

  async function deleteBooking(id: string) {
    if (!supabase) return;
    await supabase.from("bookings").delete().eq("id", id);
    setMessage("تم حذف الحجز.");
    loadAll();
  }

  const filteredBookings = useMemo(() => {
    let list = bookings;
    if (bookingStatusFilter !== "all") list = list.filter((b) => b.status === bookingStatusFilter);
    if (bookingDateFilter) list = list.filter((b) => b.date === bookingDateFilter);
    if (bookingSearch.trim()) {
      const q = bookingSearch.trim();
      list = list.filter((b) => b.name.includes(q) || b.phone.includes(q));
    }
    return list;
  }, [bookings, bookingSearch, bookingStatusFilter, bookingDateFilter]);

  function exportBookingsCsv() {
    const header = ["التاريخ", "الخدمة", "الاسم", "الهاتف", "الحالة", "ملاحظات", "وقت الإنشاء"];
    const rows = filteredBookings.map((b) => [
      b.date,
      SERVICE_LABELS[b.service_type] ?? b.service_type,
      b.name,
      b.phone,
      BOOKING_STATUS_LABELS[b.status] ?? b.status,
      (b.notes ?? "").replace(/\n/g, " "),
      b.created_at ?? "",
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bookings-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---------- Reviews ----------
  function resetReviewForm() {
    setReviewForm({ id: "", client_name: "", text: "", rating: 5, approved: true });
  }

  function editReview(r: Review) {
    setReviewForm({
      id: r.id,
      client_name: r.client_name,
      text: r.text,
      rating: r.rating,
      approved: r.approved,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveReview(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    if (!reviewForm.client_name.trim() || !reviewForm.text.trim()) {
      setMessage("اكتبي اسم العميلة ونص الرأي أولاً.");
      return;
    }
    setLoading(true);
    setMessage("");
    const payload = {
      client_name: reviewForm.client_name.trim(),
      text: reviewForm.text.trim(),
      rating: reviewForm.rating,
      approved: reviewForm.approved,
    };
    const { error } = reviewForm.id
      ? await supabase.from("reviews").update(payload).eq("id", reviewForm.id)
      : await supabase.from("reviews").insert(payload);
    if (error) setMessage(`خطأ أثناء الحفظ: ${error.message}`);
    else {
      setMessage("تم حفظ الرأي بنجاح.");
      resetReviewForm();
      loadAll();
    }
    setLoading(false);
  }

  async function setReviewApproved(id: string, approved: boolean) {
    if (!supabase) return;
    await supabase.from("reviews").update({ approved }).eq("id", id);
    loadAll();
  }

  async function deleteReview(id: string) {
    if (!supabase) return;
    await supabase.from("reviews").delete().eq("id", id);
    setMessage("تم حذف الرأي.");
    loadAll();
  }

  // ---------- Gallery ----------
  function resetGalleryForm() {
    setGalleryForm({ id: "", title: "", before_url: "", after_url: "" });
  }

  function editGallery(g: GalleryItem) {
    setGalleryForm({ id: g.id, title: g.title, before_url: g.before_url, after_url: g.after_url });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveGallery(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    if (!galleryForm.title.trim() || !galleryForm.before_url.trim() || !galleryForm.after_url.trim()) {
      setMessage("اكملي عنوان العنصر ورابطي صورتي قبل وبعد أولاً.");
      return;
    }
    setLoading(true);
    setMessage("");
    const payload = {
      title: galleryForm.title.trim(),
      before_url: galleryForm.before_url.trim(),
      after_url: galleryForm.after_url.trim(),
    };
    const { error } = galleryForm.id
      ? await supabase.from("gallery_items").update(payload).eq("id", galleryForm.id)
      : await supabase.from("gallery_items").insert(payload);
    if (error) setMessage(`خطأ أثناء الحفظ: ${error.message}`);
    else {
      setMessage("تم حفظ عنصر قبل وبعد بنجاح.");
      resetGalleryForm();
      loadAll();
    }
    setLoading(false);
  }

  async function deleteGallery(id: string) {
    if (!supabase) return;
    await supabase.from("gallery_items").delete().eq("id", id);
    setMessage("تم حذف العنصر.");
    loadAll();
  }

  async function moveGallery(id: string, direction: -1 | 1) {
    if (!supabase) return;
    const idx = gallery.findIndex((g) => g.id === id);
    const target = idx + direction;
    if (idx < 0 || target < 0 || target >= gallery.length) return;
    const reordered = [...gallery];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(target, 0, moved);
    // Write the new order as sort_order = position, so reordering always sticks.
    for (let i = 0; i < reordered.length; i++) {
      if ((reordered[i].sort_order ?? 0) !== i) {
        await supabase.from("gallery_items").update({ sort_order: i }).eq("id", reordered[i].id);
      }
    }
    loadAll();
  }

  // ---------- Settings ----------
  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setMessage("");
    const rows = (Object.keys(settingsForm) as (keyof SiteSettings)[]).map((key) => ({
      key,
      value: settingsForm[key],
    }));
    const { error } = await supabase.from("settings").upsert(rows);
    if (error) setMessage(`خطأ أثناء الحفظ: ${error.message}`);
    else setMessage("تم حفظ الإعدادات — الموقع العام يستخدمها فوراً.");
    setLoading(false);
  }

  if (!configured) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-serif text-3xl font-bold text-burgundy">لوحة الأدمن</h1>
        <p className="mt-4 rounded-2xl border border-gold/40 bg-white p-6 leading-relaxed text-stone-600">
          لوحة الأدمن تحتاج إعداد Supabase أولاً — أضيفي متغيري
          NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_ANON_KEY في إعدادات
          الاستضافة، ثم شغّلي ملف supabase/schema.sql في مشروع Supabase.
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <h1 className="text-center font-serif text-3xl font-bold text-burgundy">
          دخول الأدمن
        </h1>
        <p className="mt-2 text-center text-sm text-stone-500">
          هذه الصفحة خاصة بإدارة الموقع فقط
        </p>
        <form
          onSubmit={handleLogin}
          className="mt-8 rounded-3xl border border-gold/30 bg-white p-6 shadow-sm"
        >
          <label className="block">
            <span className={labelCls}>الإيميل</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
              dir="ltr"
              required
            />
          </label>
          <label className="mt-5 block">
            <span className={labelCls}>كلمة السر</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputCls}
              dir="ltr"
              required
            />
          </label>
          {authError && (
            <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{authError}</p>
          )}
          <button
            type="submit"
            disabled={loading}
            className={`mt-6 w-full ${btnPrimary}`}
          >
            {loading ? "جاري الدخول" : "دخول"}
          </button>
        </form>
      </div>
    );
  }

  const newBookings = bookings.filter((b) => b.status === "new").length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-bold text-burgundy">لوحة الأدمن</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-stone-500">{user.email}</span>
          <button
            onClick={handleLogout}
            className="rounded-full border border-gold px-4 py-2 text-sm font-bold text-burgundy transition hover:bg-gold hover:text-white"
          >
            خروج
          </button>
        </div>
      </div>

      {message && (
        <p className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-700">
          {message}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={`rounded-full px-5 py-2 text-sm font-bold transition ${
              tab === t.value
                ? "bg-burgundy text-white shadow"
                : "border border-gold bg-white text-burgundy hover:bg-gold hover:text-white"
            }`}
          >
            {t.label}
            {t.value === "bookings" && newBookings > 0 ? ` (${newBookings})` : ""}
          </button>
        ))}
      </div>

      {tab === "dashboard" && (
        <section className="mt-8">
          {loadErrors.length > 0 && (
            <div className="mb-6 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
              <p className="font-bold">تعذّر تحميل بعض البيانات من قاعدة البيانات:</p>
              {loadErrors.map((e, i) => (
                <p key={i} dir="ltr" className="mt-1 text-right">
                  {e}
                </p>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              { label: "الفساتين", value: dresses.length },
              { label: "الباقات", value: packages.length },
              { label: "الحجوزات", value: bookings.length },
              { label: "حجوزات جديدة", value: newBookings },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-gold/30 bg-white p-5 text-center shadow-sm"
              >
                <p className="font-serif text-4xl font-bold text-burgundy">{s.value}</p>
                <p className="mt-1 text-sm font-bold text-stone-500">{s.label}</p>
              </div>
            ))}
          </div>

          <h2 className="mt-10 font-serif text-2xl font-bold text-burgundy">
            آخر 5 حجوزات
          </h2>
          {bookings.length > 0 ? (
            <div className="mt-4 overflow-x-auto rounded-2xl border border-gold/30 bg-white shadow-sm">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-gold/20 bg-cream text-right">
                    <th className="p-3">التاريخ</th>
                    <th className="p-3">الخدمة</th>
                    <th className="p-3">الاسم</th>
                    <th className="p-3">الهاتف</th>
                    <th className="p-3">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.slice(0, 5).map((b) => (
                    <tr key={b.id} className="border-b border-gold/10">
                      <td className="p-3" dir="ltr">{b.date}</td>
                      <td className="p-3">{SERVICE_LABELS[b.service_type] ?? b.service_type}</td>
                      <td className="p-3 font-bold">{b.name}</td>
                      <td className="p-3" dir="ltr">{b.phone}</td>
                      <td className="p-3">{BOOKING_STATUS_LABELS[b.status] ?? b.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 rounded-2xl border border-dashed border-gold/40 bg-white p-6 text-center text-stone-500">
              لا توجد حجوزات بعد — الحجوزات الجديدة من صفحة الحجز تظهر هنا
            </p>
          )}
          <button
            onClick={() => setTab("bookings")}
            className="mt-4 text-sm font-bold text-gold-dark hover:underline"
          >
            عرض كل الحجوزات ←
          </button>
        </section>
      )}

      {tab === "dresses" && (
        <section className="mt-8">
          <form
            onSubmit={saveDress}
            className="rounded-3xl border border-gold/30 bg-white p-6 shadow-sm"
          >
            <h2 className="font-serif text-2xl font-bold text-burgundy">
              {dressForm.id ? "تعديل فستان" : "إضافة فستان جديد"}
            </h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className={labelCls}>اسم الفستان *</span>
                <input
                  type="text"
                  value={dressForm.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setDressForm((f) => ({
                      ...f,
                      name,
                      slug: f.slugTouched ? f.slug : transliterateSlug(name),
                    }));
                  }}
                  className={inputCls}
                  required
                />
              </label>
              <label className="block">
                <span className={labelCls}>الاسم بالإنجليزي</span>
                <input
                  type="text"
                  value={dressForm.name_en}
                  onChange={(e) => setDressForm({ ...dressForm, name_en: e.target.value })}
                  className={inputCls}
                  dir="ltr"
                  placeholder="Wedding dress"
                />
              </label>
              <label className="block">
                <span className={labelCls}>الرابط (slug) — يتولد من الاسم ويمكن تعديله</span>
                <input
                  type="text"
                  value={dressForm.slug}
                  onChange={(e) => setDressForm({ ...dressForm, slug: e.target.value, slugTouched: true })}
                  className={inputCls}
                  dir="ltr"
                  placeholder="fustan-zafaf-abyad"
                />
              </label>
              <label className="block">
                <span className={labelCls}>القسم</span>
                <select
                  value={dressForm.category}
                  onChange={(e) => setDressForm({ ...dressForm, category: e.target.value })}
                  className={inputCls}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block md:col-span-2">
                <span className={labelCls}>الوصف</span>
                <textarea
                  value={dressForm.description}
                  onChange={(e) => setDressForm({ ...dressForm, description: e.target.value })}
                  rows={3}
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className={labelCls}>السعر (ج.م)</span>
                <input
                  type="number"
                  min="0"
                  value={dressForm.price}
                  disabled={dressForm.priceOnRequest}
                  onChange={(e) => setDressForm({ ...dressForm, price: e.target.value })}
                  className={inputCls}
                  dir="ltr"
                />
              </label>
              <label className="flex items-end gap-2 pb-3">
                <input
                  type="checkbox"
                  checked={dressForm.priceOnRequest}
                  onChange={(e) => setDressForm({ ...dressForm, priceOnRequest: e.target.checked })}
                  className="h-5 w-5 accent-[#C9A227]"
                />
                <span className={labelCls}>السعر عند الطلب</span>
              </label>
              <label className="block">
                <span className={labelCls}>المقاسات (افصلي بينها بفاصلة)</span>
                <input
                  type="text"
                  value={dressForm.sizes}
                  onChange={(e) => setDressForm({ ...dressForm, sizes: e.target.value })}
                  className={inputCls}
                  placeholder="S، M، L، XL"
                />
              </label>
              <label className="block">
                <span className={labelCls}>اللون</span>
                <input
                  type="text"
                  value={dressForm.color}
                  onChange={(e) => setDressForm({ ...dressForm, color: e.target.value })}
                  className={inputCls}
                  placeholder="أبيض"
                />
              </label>
              <label className="block">
                <span className={labelCls}>ترتيب العرض (رقم أصغر يظهر أولاً)</span>
                <input
                  type="number"
                  value={dressForm.sort_order}
                  onChange={(e) => setDressForm({ ...dressForm, sort_order: e.target.value })}
                  className={inputCls}
                  dir="ltr"
                  placeholder="0"
                />
              </label>
              <label className="block">
                <span className={labelCls}>الحالة</span>
                <select
                  value={dressForm.status}
                  onChange={(e) => setDressForm({ ...dressForm, status: e.target.value as "published" | "draft" })}
                  className={inputCls}
                >
                  <option value="published">منشور</option>
                  <option value="draft">مسودة</option>
                </select>
              </label>
              <label className="flex items-end gap-2 pb-3">
                <input
                  type="checkbox"
                  checked={dressForm.stock}
                  onChange={(e) => setDressForm({ ...dressForm, stock: e.target.checked })}
                  className="h-5 w-5 accent-[#C9A227]"
                />
                <span className={labelCls}>متوفر (In Stock)</span>
              </label>
              <label className="flex items-end gap-2 pb-3">
                <input
                  type="checkbox"
                  checked={dressForm.featured}
                  onChange={(e) => setDressForm({ ...dressForm, featured: e.target.checked })}
                  className="h-5 w-5 accent-[#C9A227]"
                />
                <span className={labelCls}>مميز (يظهر في الرئيسية)</span>
              </label>
            </div>

            <div className="mt-6">
              <span className={labelCls}>الصور — اسحبي للترتيب، أول صورة هي الأساسية</span>
              {dressForm.photos.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                  {dressForm.photos.map((photo, i) => (
                    <div
                      key={`${photo}-${i}`}
                      draggable
                      onDragStart={() => setDragPhoto(i)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragPhoto === null || dragPhoto === i) return;
                        setDressForm((f) => {
                          const photos = [...f.photos];
                          const [moved] = photos.splice(dragPhoto, 1);
                          photos.splice(i, 0, moved);
                          return { ...f, photos };
                        });
                        setDragPhoto(null);
                      }}
                      className="relative aspect-[3/4] cursor-move overflow-hidden rounded-xl border border-gold/30 bg-cream"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo} alt={`صورة ${i + 1}`} className="h-full w-full object-cover" />
                      {i === 0 && (
                        <span className="absolute right-1 top-1 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-white">
                          الأساسية
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setDressForm((f) => ({ ...f, photos: f.photos.filter((_, j) => j !== i) }))
                        }
                        className="absolute left-1 top-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white"
                      >
                        حذف
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="ألصقي رابط صورة ثم اضغطي إضافة"
                  className={`${inputCls} mt-0 flex-1`}
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!photoUrl.trim()) return;
                    setDressForm((f) => ({ ...f, photos: [...f.photos, photoUrl.trim()] }));
                    setPhotoUrl("");
                  }}
                  className={btnGhost}
                >
                  إضافة رابط
                </button>
              </div>
              <label className="mt-3 block">
                <span className="text-sm text-stone-500">
                  أو ارفعي صوراً من جهازك (يتم ضغطها تلقائياً قبل الرفع)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={async (e) => {
                    const files = Array.from(e.target.files ?? []);
                    e.target.value = "";
                    for (const file of files) {
                      const url = await uploadImage(file, "dresses");
                      if (url) setDressForm((f) => ({ ...f, photos: [...f.photos, url] }));
                    }
                    if (files.length > 0) setMessage("تم رفع الصور وإضافتها للفستان.");
                  }}
                  className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3"
                />
                {uploading && <span className="text-sm text-stone-500">جاري رفع الصورة…</span>}
              </label>
            </div>

            <div className="mt-6 flex gap-3">
              <button type="submit" disabled={loading} className={btnPrimary}>
                حفظ الفستان
              </button>
              {dressForm.id && (
                <button type="button" onClick={resetDressForm} className={btnGhost}>
                  إلغاء التعديل
                </button>
              )}
            </div>
          </form>

          <div className="mt-8 flex flex-wrap gap-3">
            <input
              type="text"
              value={dressSearch}
              onChange={(e) => setDressSearch(e.target.value)}
              placeholder="ابحثي باسم الفستان"
              className="min-w-[200px] flex-1 rounded-xl border border-gold/40 bg-white px-4 py-2 outline-none focus:border-gold"
            />
            <select
              value={dressCatFilter}
              onChange={(e) => setDressCatFilter(e.target.value)}
              className="rounded-xl border border-gold/40 bg-white px-4 py-2 outline-none focus:border-gold"
            >
              <option value="all">كل الأقسام</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={dressSort}
              onChange={(e) => setDressSort(e.target.value)}
              className="rounded-xl border border-gold/40 bg-white px-4 py-2 outline-none focus:border-gold"
            >
              <option value="newest">الأحدث</option>
              <option value="order">ترتيب العرض</option>
              <option value="name">الاسم</option>
              <option value="price-asc">السعر: من الأقل</option>
              <option value="price-desc">السعر: من الأعلى</option>
            </select>
          </div>

          <div className="mt-4 overflow-x-auto rounded-2xl border border-gold/30 bg-white shadow-sm">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-gold/20 bg-cream text-right">
                  <th className="p-3">الصورة</th>
                  <th className="p-3">الاسم</th>
                  <th className="p-3">القسم</th>
                  <th className="p-3">السعر</th>
                  <th className="p-3">الحالة</th>
                  <th className="p-3">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredDresses.map((d) => (
                  <tr key={d.id} className="border-b border-gold/10">
                    <td className="p-3">
                      {d.photos?.[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={d.photos[0]} alt={d.name} className="h-14 w-11 rounded-lg object-cover" />
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>
                    <td className="p-3">
                      <span className="font-bold text-burgundy">{d.name}</span>
                      {d.name_en && <span className="block text-xs text-stone-500" dir="ltr">{d.name_en}</span>}
                      <span className="block text-xs text-stone-400" dir="ltr">/{d.slug || d.id}</span>
                    </td>
                    <td className="p-3">{catName(d.category)}</td>
                    <td className="p-3">{formatPrice(d.price)}</td>
                    <td className="p-3">
                      <span className="block text-xs">{d.stock ? "متوفر" : "غير متوفر"}</span>
                      <span className="block text-xs">{d.status === "draft" ? "مسودة" : "منشور"}</span>
                      {d.featured && <span className="block text-xs font-bold text-gold-dark">مميز</span>}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        <button onClick={() => editDress(d)} className="font-bold text-gold-dark hover:underline">
                          تعديل
                        </button>
                        <button onClick={() => duplicateDress(d)} className="font-bold text-stone-600 hover:underline">
                          نسخ
                        </button>
                        <DeleteButton onDelete={() => deleteDress(d.id)} />
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredDresses.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-stone-500">
                      لا توجد فساتين مطابقة — غيّري البحث أو أضيفي فستاناً جديداً
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "categories" && (
        <section className="mt-8">
          <form
            onSubmit={saveCategory}
            className="rounded-3xl border border-gold/30 bg-white p-6 shadow-sm"
          >
            <h2 className="font-serif text-2xl font-bold text-burgundy">
              {categoryForm.id ? "تعديل قسم" : "إضافة قسم جديد"}
            </h2>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              <label className="block">
                <span className={labelCls}>اسم القسم *</span>
                <input
                  type="text"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  className={inputCls}
                  required
                />
              </label>
              <label className="block">
                <span className={labelCls}>الاسم بالإنجليزي</span>
                <input
                  type="text"
                  value={categoryForm.name_en}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name_en: e.target.value })}
                  className={inputCls}
                  dir="ltr"
                  placeholder="Wedding"
                />
              </label>
              <label className="block">
                <span className={labelCls}>ترتيب العرض</span>
                <input
                  type="number"
                  value={categoryForm.sort_order}
                  onChange={(e) => setCategoryForm({ ...categoryForm, sort_order: e.target.value })}
                  className={inputCls}
                  dir="ltr"
                  placeholder="0"
                />
              </label>
            </div>
            <div className="mt-5 flex gap-3">
              <button type="submit" disabled={loading} className={btnPrimary}>
                حفظ القسم
              </button>
              {categoryForm.id && (
                <button type="button" onClick={resetCategoryForm} className={btnGhost}>
                  إلغاء التعديل
                </button>
              )}
            </div>
          </form>

          <div className="mt-8 space-y-3">
            {categories.map((c) => {
              const count = dresses.filter((d) => d.category === c.id).length;
              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-white p-4 shadow-sm"
                >
                  <div>
                    <p className="font-bold text-burgundy">
                      {c.name}
                      {c.name_en ? <span className="mr-2 text-sm font-normal text-stone-500" dir="ltr">{c.name_en}</span> : null}
                    </p>
                    <p className="text-sm text-stone-500">
                      <span dir="ltr">/{c.id}</span> — {count} فستان
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button onClick={() => editCategory(c)} className="text-sm font-bold text-gold-dark hover:underline">
                      تعديل
                    </button>
                    {c.id !== "uncategorized" && (
                      <DeleteButton
                        onDelete={() => deleteCategory(c.id)}
                        title="حذف القسم ينقل فساتينه إلى «غير مصنف»"
                      />
                    )}
                  </div>
                </div>
              );
            })}
            {categories.length === 0 && (
              <p className="rounded-2xl border border-dashed border-gold/40 bg-white p-6 text-center text-stone-500">
                لا توجد أقسام بعد
              </p>
            )}
          </div>
          <p className="mt-4 rounded-2xl border border-gold/30 bg-white p-4 text-sm leading-relaxed text-stone-600">
            حذف قسم لا يحذف فساتينه — تنتقل تلقائياً إلى قسم «غير مصنف» وتظل
            ظاهرة في الموقع تحت «الكل».
          </p>
        </section>
      )}

      {tab === "packages" && (
        <section className="mt-8">
          <form
            onSubmit={savePackage}
            className="rounded-3xl border border-gold/30 bg-white p-6 shadow-sm"
          >
            <h2 className="font-serif text-2xl font-bold text-burgundy">
              {packageForm.id ? "تعديل باقة" : "إضافة باقة جديدة"}
            </h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className={labelCls}>عنوان الباقة *</span>
                <input
                  type="text"
                  value={packageForm.title}
                  onChange={(e) => setPackageForm({ ...packageForm, title: e.target.value })}
                  className={inputCls}
                  required
                />
              </label>
              <label className="block">
                <span className={labelCls}>النوع</span>
                <select
                  value={packageForm.type}
                  onChange={(e) =>
                    setPackageForm({ ...packageForm, type: e.target.value as "bride" | "soiree" | "engagement" })
                  }
                  className={inputCls}
                >
                  <option value="bride">عروسة</option>
                  <option value="engagement">خطوبة</option>
                  <option value="soiree">سواريه</option>
                </select>
              </label>
              <label className="block">
                <span className={labelCls}>السعر (ج.م) — اتركيه فارغاً ليظهر «اطلبي سعر»</span>
                <input
                  type="number"
                  min="0"
                  value={packageForm.price}
                  onChange={(e) => setPackageForm({ ...packageForm, price: e.target.value })}
                  className={inputCls}
                  dir="ltr"
                />
              </label>
              <label className="block">
                <span className={labelCls}>المدة</span>
                <input
                  type="text"
                  value={packageForm.duration}
                  onChange={(e) => setPackageForm({ ...packageForm, duration: e.target.value })}
                  className={inputCls}
                  placeholder="مثال: 3 ساعات"
                />
              </label>
              <label className="block md:col-span-2">
                <span className={labelCls}>ما تشمله الباقة (ميزة في كل سطر)</span>
                <textarea
                  value={packageForm.features}
                  onChange={(e) => setPackageForm({ ...packageForm, features: e.target.value })}
                  rows={4}
                  className={inputCls}
                />
              </label>
              <label className="block md:col-span-2">
                <span className={labelCls}>رابط صورة الباقة</span>
                <input
                  type="text"
                  value={packageForm.image}
                  onChange={(e) => setPackageForm({ ...packageForm, image: e.target.value })}
                  className={inputCls}
                  dir="ltr"
                  placeholder="https://…"
                />
              </label>
              <label className="block md:col-span-2">
                <span className="text-sm text-stone-500">
                  أو ارفعي صورة من جهازك (يتم ضغطها تلقائياً قبل الرفع)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    const url = await uploadImage(file, "packages");
                    if (url) {
                      setPackageForm((f) => ({ ...f, image: url }));
                      setMessage("تم رفع صورة الباقة.");
                    }
                  }}
                  className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3"
                />
                {uploading && <span className="text-sm text-stone-500">جاري رفع الصورة…</span>}
              </label>
              <label className="block">
                <span className={labelCls}>الحالة</span>
                <select
                  value={packageForm.status}
                  onChange={(e) => setPackageForm({ ...packageForm, status: e.target.value as "published" | "draft" })}
                  className={inputCls}
                >
                  <option value="published">منشورة</option>
                  <option value="draft">مسودة</option>
                </select>
              </label>
              <label className="flex items-end gap-2 pb-3">
                <input
                  type="checkbox"
                  checked={packageForm.featured}
                  onChange={(e) => setPackageForm({ ...packageForm, featured: e.target.checked })}
                  className="h-5 w-5 accent-[#C9A227]"
                />
                <span className={labelCls}>مميزة</span>
              </label>
            </div>
            <div className="mt-5 flex gap-3">
              <button type="submit" disabled={loading} className={btnPrimary}>
                حفظ الباقة
              </button>
              {packageForm.id && (
                <button type="button" onClick={resetPackageForm} className={btnGhost}>
                  إلغاء التعديل
                </button>
              )}
            </div>
          </form>

          <div className="mt-8 space-y-3">
            {packages.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image} alt={p.title} className="h-14 w-14 rounded-xl object-cover" />
                  ) : null}
                  <div>
                    <p className="font-bold text-burgundy">
                      {p.title}
                      {p.featured ? <span className="mr-2 text-xs font-bold text-gold-dark">مميزة</span> : null}
                      {p.status === "draft" ? <span className="mr-2 text-xs text-stone-500">مسودة</span> : null}
                    </p>
                    <p className="text-sm text-stone-500">
                      {p.type === "bride" ? "عروسة" : p.type === "engagement" ? "خطوبة" : "سواريه"}
                      {p.duration ? ` — ${p.duration}` : ""} — {formatPrice(p.price)}
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => editPackage(p)} className="text-sm font-bold text-gold-dark hover:underline">
                    تعديل
                  </button>
                  <button onClick={() => duplicatePackage(p)} className="text-sm font-bold text-stone-600 hover:underline">
                    نسخ
                  </button>
                  <DeleteButton onDelete={() => deletePackage(p.id)} />
                </div>
              </div>
            ))}
            {packages.length === 0 && (
              <p className="rounded-2xl border border-dashed border-gold/40 bg-white p-6 text-center text-stone-500">
                لا توجد باقات بعد
              </p>
            )}
          </div>
        </section>
      )}

      {tab === "bookings" && (
        <section className="mt-8">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={bookingSearch}
              onChange={(e) => setBookingSearch(e.target.value)}
              placeholder="ابحثي بالاسم أو الهاتف"
              className="min-w-[200px] flex-1 rounded-xl border border-gold/40 bg-white px-4 py-2 outline-none focus:border-gold"
            />
            <select
              value={bookingStatusFilter}
              onChange={(e) => setBookingStatusFilter(e.target.value)}
              className="rounded-xl border border-gold/40 bg-white px-4 py-2 outline-none focus:border-gold"
            >
              <option value="all">كل الحالات</option>
              <option value="new">جديد</option>
              <option value="confirmed">مؤكد</option>
              <option value="done">تم</option>
              <option value="cancelled">ملغي</option>
            </select>
            <input
              type="date"
              value={bookingDateFilter}
              onChange={(e) => setBookingDateFilter(e.target.value)}
              className="rounded-xl border border-gold/40 bg-white px-4 py-2 outline-none focus:border-gold"
              dir="ltr"
            />
            <button onClick={exportBookingsCsv} className={btnGhost}>
              تصدير CSV
            </button>
          </div>

          <div className="mt-4 overflow-x-auto rounded-2xl border border-gold/30 bg-white shadow-sm">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-gold/20 bg-cream text-right">
                  <th className="p-3">التاريخ</th>
                  <th className="p-3">الخدمة</th>
                  <th className="p-3">الاسم</th>
                  <th className="p-3">الهاتف</th>
                  <th className="p-3">ملاحظات</th>
                  <th className="p-3">الحالة</th>
                  <th className="p-3">تواصل</th>
                  <th className="p-3">الإيصال</th>
                  <th className="p-3">حذف</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((b) => (
                  <tr key={b.id} className="border-b border-gold/10">
                    <td className="p-3" dir="ltr">{b.date}</td>
                    <td className="p-3">{SERVICE_LABELS[b.service_type] ?? b.service_type}</td>
                    <td className="p-3 font-bold">{b.name}</td>
                    <td className="p-3" dir="ltr">
                      <a href={`tel:+${egyptWaNumber(b.phone)}`} className="font-bold text-gold-dark hover:underline">
                        {b.phone}
                      </a>
                    </td>
                    <td className="max-w-[180px] p-3 text-stone-600">{b.notes ?? "—"}</td>
                    <td className="p-3">
                      <select
                        value={b.status}
                        onChange={(e) => setBookingStatus(b.id, e.target.value)}
                        className="rounded-lg border border-gold/40 bg-ivory px-2 py-1"
                      >
                        <option value="new">جديد</option>
                        <option value="confirmed">مؤكد</option>
                        <option value="done">تم</option>
                        <option value="cancelled">ملغي</option>
                      </select>
                    </td>
                    <td className="p-3">
                      <a
                        href={`https://wa.me/${egyptWaNumber(b.phone)}?text=${encodeURIComponent(`مرحباً ${b.name}، بخصوص حجزك يوم ${b.date} (${SERVICE_LABELS[b.service_type] ?? b.service_type})`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-emerald-700 hover:underline"
                      >
                        واتساب
                      </a>
                    </td>
                    <td className="p-3">
                      {b.payment_screenshot_url ? (
                        <a
                          href={b.payment_screenshot_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-gold-dark hover:underline"
                        >
                          عرض الإيصال
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="p-3">
                      <DeleteButton onDelete={() => deleteBooking(b.id)} title="حذف هذا الحجز نهائياً" />
                    </td>
                  </tr>
                ))}
                {filteredBookings.length === 0 && (
                  <tr>
                    <td colSpan={9} className="p-6 text-center text-stone-500">
                      لا توجد حجوزات مطابقة
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-stone-500">
            {filteredBookings.length} حجز معروض من أصل {bookings.length} — كل حجز
            من صفحة الحجز يتسجل هنا تلقائياً ويتبعت واتساب في نفس الوقت.
          </p>
        </section>
      )}

      {tab === "reviews" && (
        <section className="mt-8">
          <form
            onSubmit={saveReview}
            className="rounded-3xl border border-gold/30 bg-white p-6 shadow-sm"
          >
            <h2 className="font-serif text-2xl font-bold text-burgundy">
              {reviewForm.id ? "تعديل رأي" : "إضافة رأي عروسة"}
            </h2>
            <p className="mt-2 text-sm text-stone-500">
              أضيفي آراء حقيقية فقط من عرايس تعاملوا مع الأتيليه فعلاً.
            </p>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className={labelCls}>اسم العميلة *</span>
                <input
                  type="text"
                  value={reviewForm.client_name}
                  onChange={(e) => setReviewForm({ ...reviewForm, client_name: e.target.value })}
                  className={inputCls}
                  required
                />
              </label>
              <label className="block">
                <span className={labelCls}>التقييم</span>
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                  className={inputCls}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} من 5
                    </option>
                  ))}
                </select>
              </label>
              <label className="block md:col-span-2">
                <span className={labelCls}>نص الرأي *</span>
                <textarea
                  value={reviewForm.text}
                  onChange={(e) => setReviewForm({ ...reviewForm, text: e.target.value })}
                  rows={3}
                  className={inputCls}
                  required
                />
              </label>
              <label className="flex items-end gap-2 pb-3">
                <input
                  type="checkbox"
                  checked={reviewForm.approved}
                  onChange={(e) => setReviewForm({ ...reviewForm, approved: e.target.checked })}
                  className="h-5 w-5 accent-[#C9A227]"
                />
                <span className={labelCls}>نشر على الموقع</span>
              </label>
            </div>
            <div className="mt-5 flex gap-3">
              <button type="submit" disabled={loading} className={btnPrimary}>
                حفظ الرأي
              </button>
              {reviewForm.id && (
                <button type="button" onClick={resetReviewForm} className={btnGhost}>
                  إلغاء التعديل
                </button>
              )}
            </div>
          </form>

          <div className="mt-8 space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className="rounded-2xl border border-gold/30 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-bold text-burgundy">
                    {r.client_name} — تقييم {r.rating} من 5
                  </p>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold text-white ${
                      r.approved ? "bg-emerald-600" : "bg-stone-500"
                    }`}
                  >
                    {r.approved ? "منشور" : "مخفي"}
                  </span>
                </div>
                <p className="mt-2 text-stone-600">{r.text}</p>
                <div className="mt-3 flex gap-3">
                  <button
                    onClick={() => editReview(r)}
                    className="text-sm font-bold text-gold-dark hover:underline"
                  >
                    تعديل
                  </button>
                  <button
                    onClick={() => setReviewApproved(r.id, !r.approved)}
                    className="text-sm font-bold text-gold-dark hover:underline"
                  >
                    {r.approved ? "إخفاء من الموقع" : "نشر على الموقع"}
                  </button>
                  <DeleteButton onDelete={() => deleteReview(r.id)} />
                </div>
              </div>
            ))}
            {reviews.length === 0 && (
              <p className="rounded-2xl border border-dashed border-gold/40 bg-white p-6 text-center text-stone-500">
                لا توجد آراء بعد
              </p>
            )}
          </div>
        </section>
      )}

      {tab === "gallery" && (
        <section className="mt-8">
          <form
            onSubmit={saveGallery}
            className="rounded-3xl border border-gold/30 bg-white p-6 shadow-sm"
          >
            <h2 className="font-serif text-2xl font-bold text-burgundy">
              {galleryForm.id ? "تعديل عنصر" : "إضافة عنصر قبل وبعد"}
            </h2>
            <div className="mt-5 grid gap-4">
              <label className="block">
                <span className={labelCls}>العنوان *</span>
                <input
                  type="text"
                  value={galleryForm.title}
                  onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })}
                  className={inputCls}
                  required
                />
              </label>
              <label className="block">
                <span className={labelCls}>رابط صورة «قبل» *</span>
                <input
                  type="text"
                  value={galleryForm.before_url}
                  onChange={(e) => setGalleryForm({ ...galleryForm, before_url: e.target.value })}
                  className={inputCls}
                  dir="ltr"
                  required
                />
              </label>
              <label className="block">
                <span className={labelCls}>رابط صورة «بعد» *</span>
                <input
                  type="text"
                  value={galleryForm.after_url}
                  onChange={(e) => setGalleryForm({ ...galleryForm, after_url: e.target.value })}
                  className={inputCls}
                  dir="ltr"
                  required
                />
              </label>
              <label className="block">
                <span className="text-sm text-stone-500">
                  أو ارفعي الصورتين من جهازك (يتم ضغطهما تلقائياً قبل الرفع)
                </span>
                <span className="mt-2 flex flex-col gap-3 sm:flex-row">
                  <label className="flex-1 cursor-pointer rounded-xl border border-gold/40 bg-ivory px-4 py-3 text-center text-sm font-bold text-burgundy">
                    رفع صورة «قبل»
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        const url = await uploadImage(file, "gallery");
                        if (url) setGalleryForm((f) => ({ ...f, before_url: url }));
                      }}
                    />
                  </label>
                  <label className="flex-1 cursor-pointer rounded-xl border border-gold/40 bg-ivory px-4 py-3 text-center text-sm font-bold text-burgundy">
                    رفع صورة «بعد»
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        const url = await uploadImage(file, "gallery");
                        if (url) setGalleryForm((f) => ({ ...f, after_url: url }));
                      }}
                    />
                  </label>
                </span>
                {uploading && <span className="text-sm text-stone-500">جاري رفع الصورة…</span>}
              </label>
            </div>
            <div className="mt-5 flex gap-3">
              <button type="submit" disabled={loading} className={btnPrimary}>
                {galleryForm.id ? "حفظ التعديل" : "إضافة العنصر"}
              </button>
              {galleryForm.id && (
                <button type="button" onClick={resetGalleryForm} className={btnGhost}>
                  إلغاء التعديل
                </button>
              )}
            </div>
          </form>

          <div className="mt-8 space-y-3">
            {gallery.map((g, i) => (
              <div
                key={g.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="flex gap-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g.before_url} alt={`قبل — ${g.title}`} className="h-14 w-11 rounded-lg object-cover" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g.after_url} alt={`بعد — ${g.title}`} className="h-14 w-11 rounded-lg object-cover" />
                  </div>
                  <p className="font-bold text-burgundy">{g.title}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => moveGallery(g.id, -1)}
                    disabled={i === 0}
                    className="text-sm font-bold text-stone-600 hover:underline disabled:opacity-40"
                  >
                    ↑ أعلى
                  </button>
                  <button
                    onClick={() => moveGallery(g.id, 1)}
                    disabled={i === gallery.length - 1}
                    className="text-sm font-bold text-stone-600 hover:underline disabled:opacity-40"
                  >
                    ↓ أسفل
                  </button>
                  <button onClick={() => editGallery(g)} className="text-sm font-bold text-gold-dark hover:underline">
                    تعديل
                  </button>
                  <DeleteButton onDelete={() => deleteGallery(g.id)} />
                </div>
              </div>
            ))}
            {gallery.length === 0 && (
              <p className="rounded-2xl border border-dashed border-gold/40 bg-white p-6 text-center text-stone-500">
                لا توجد عناصر قبل وبعد بعد
              </p>
            )}
          </div>
        </section>
      )}

      {tab === "settings" && (
        <section className="mt-8">
          <form
            onSubmit={saveSettings}
            className="rounded-3xl border border-gold/30 bg-white p-6 shadow-sm"
          >
            <h2 className="font-serif text-2xl font-bold text-burgundy">إعدادات الموقع</h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-500">
              التعديلات هنا تظهر على الموقع العام فور حفظها — أرقام الواتساب،
              مواعيد العمل، العنوان، روابط السوشيال، ونص الهيرو.
            </p>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {SETTING_FIELDS.map((f) => (
                <label key={f.key} className={`block ${f.key === "hero_text" || f.key === "working_hours" ? "md:col-span-2" : ""}`}>
                  <span className={labelCls}>{f.label}</span>
                  {f.key === "hero_text" ? (
                    <textarea
                      value={settingsForm[f.key]}
                      onChange={(e) => setSettingsForm({ ...settingsForm, [f.key]: e.target.value })}
                      rows={3}
                      className={inputCls}
                    />
                  ) : (
                    <input
                      type="text"
                      value={settingsForm[f.key]}
                      onChange={(e) => setSettingsForm({ ...settingsForm, [f.key]: e.target.value })}
                      className={inputCls}
                      dir={f.key.includes("instagram") || f.key.includes("facebook") || f.key.includes("intl") ? "ltr" : undefined}
                      placeholder={f.hint}
                    />
                  )}
                  <span className="mt-1 block text-xs text-stone-400">{f.hint}</span>
                </label>
              ))}
            </div>
            <button type="submit" disabled={loading} className={`${btnPrimary} mt-6`}>
              حفظ الإعدادات
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
