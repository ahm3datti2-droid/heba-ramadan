"use client";

import { useEffect, useState } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getSupabaseBrowser, isSupabaseConfigured } from "@/lib/supabase";
import { categoryLabel, formatPrice } from "@/lib/site";
import type { Booking, Dress, GalleryItem, Package, Review } from "@/lib/data";

type Tab = "dresses" | "packages" | "bookings" | "reviews" | "gallery";

const TABS: { value: Tab; label: string }[] = [
  { value: "dresses", label: "الفساتين" },
  { value: "packages", label: "الباقات" },
  { value: "bookings", label: "الحجوزات" },
  { value: "reviews", label: "الآراء" },
  { value: "gallery", label: "قبل وبعد" },
];

const CATEGORIES = [
  { value: "wedding", label: "زفاف" },
  { value: "soiree", label: "سواريه" },
  { value: "engagement", label: "خطوبة" },
  { value: "kids", label: "أطفال" },
];

function slugify(text: string): string {
  return (
    text
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
      .replace(/^-+|-+$/g, "") || `dress-${Date.now()}`
  );
}

export default function AdminPage() {
  const [configured] = useState(isSupabaseConfigured());
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<Tab>("dresses");

  const [dresses, setDresses] = useState<Dress[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [message, setMessage] = useState("");

  // Dress form
  const [dressForm, setDressForm] = useState({
    id: "",
    name: "",
    category: "wedding",
    price: "",
    stock: true,
    photos: "",
    description: "",
  });
  const [uploading, setUploading] = useState(false);

  // Package form
  const [packageForm, setPackageForm] = useState({
    id: "",
    title: "",
    type: "bride" as "bride" | "soiree" | "engagement",
    price: "",
    features: "",
  });

  // Gallery form
  const [galleryForm, setGalleryForm] = useState({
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
    const [d, p, b, r, g] = await Promise.all([
      supabase.from("dresses").select("*").order("created_at", { ascending: false }),
      supabase.from("packages").select("*").order("created_at", { ascending: true }),
      supabase.from("bookings").select("*").order("created_at", { ascending: false }),
      supabase.from("reviews").select("*").order("created_at", { ascending: false }),
      supabase.from("gallery_items").select("*").order("created_at", { ascending: false }),
    ]);
    if (d.data) setDresses(d.data as Dress[]);
    if (p.data) setPackages(p.data as Package[]);
    if (b.data) setBookings(b.data as Booking[]);
    if (r.data) setReviews(r.data as Review[]);
    if (g.data) setGallery(g.data as GalleryItem[]);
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

  function resetDressForm() {
    setDressForm({ id: "", name: "", category: "wedding", price: "", stock: true, photos: "", description: "" });
  }

  function editDress(d: Dress) {
    setDressForm({
      id: d.id,
      name: d.name,
      category: d.category,
      price: d.price === null ? "" : String(d.price),
      stock: d.stock,
      photos: d.photos.join("\n"),
      description: d.description,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveDress(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setMessage("");
    const id = dressForm.id || slugify(dressForm.name);
    const payload = {
      id,
      name: dressForm.name.trim(),
      category: dressForm.category,
      price: dressForm.price.trim() === "" ? null : Number(dressForm.price),
      stock: dressForm.stock,
      photos: dressForm.photos.split("\n").map((p) => p.trim()).filter(Boolean),
      description: dressForm.description.trim(),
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

  async function deleteDress(id: string) {
    if (!supabase) return;
    if (!window.confirm("هل أنت متأكدة من حذف هذا الفستان؟")) return;
    await supabase.from("dresses").delete().eq("id", id);
    loadAll();
  }

  async function uploadPhoto(file: File) {
    if (!supabase) return;
    setUploading(true);
    const path = `dresses/${Date.now()}-${file.name.replace(/\s+/g, "-")}`;
    const { error } = await supabase.storage.from("product-images").upload(path, file);
    if (error) {
      setMessage(`خطأ أثناء رفع الصورة: ${error.message}`);
    } else {
      const { data } = supabase.storage.from("product-images").getPublicUrl(path);
      setDressForm((f) => ({
        ...f,
        photos: f.photos ? `${f.photos}\n${data.publicUrl}` : data.publicUrl,
      }));
      setMessage("تم رفع الصورة وإضافتها للفستان.");
    }
    setUploading(false);
  }

  function resetPackageForm() {
    setPackageForm({ id: "", title: "", type: "bride", price: "", features: "" });
  }

  function editPackage(p: Package) {
    setPackageForm({
      id: p.id,
      title: p.title,
      type: p.type,
      price: p.price === null ? "" : String(p.price),
      features: p.features.join("\n"),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function savePackage(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setMessage("");
    const id = packageForm.id || slugify(packageForm.title);
    const { error } = await supabase.from("packages").upsert({
      id,
      title: packageForm.title.trim(),
      type: packageForm.type,
      price: packageForm.price.trim() === "" ? null : Number(packageForm.price),
      features: packageForm.features.split("\n").map((f) => f.trim()).filter(Boolean),
    });
    if (error) setMessage(`خطأ أثناء الحفظ: ${error.message}`);
    else {
      setMessage("تم حفظ الباقة بنجاح.");
      resetPackageForm();
      loadAll();
    }
    setLoading(false);
  }

  async function deletePackage(id: string) {
    if (!supabase) return;
    if (!window.confirm("هل أنت متأكدة من حذف هذه الباقة؟")) return;
    await supabase.from("packages").delete().eq("id", id);
    loadAll();
  }

  async function setBookingStatus(id: string, status: string) {
    if (!supabase) return;
    await supabase.from("bookings").update({ status }).eq("id", id);
    loadAll();
  }

  async function setReviewApproved(id: string, approved: boolean) {
    if (!supabase) return;
    await supabase.from("reviews").update({ approved }).eq("id", id);
    loadAll();
  }

  async function deleteReview(id: string) {
    if (!supabase) return;
    if (!window.confirm("هل أنت متأكدة من حذف هذا الرأي؟")) return;
    await supabase.from("reviews").delete().eq("id", id);
    loadAll();
  }

  async function saveGallery(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setMessage("");
    const { error } = await supabase.from("gallery_items").insert({
      title: galleryForm.title.trim(),
      before_url: galleryForm.before_url.trim(),
      after_url: galleryForm.after_url.trim(),
    });
    if (error) setMessage(`خطأ أثناء الحفظ: ${error.message}`);
    else {
      setMessage("تمت إضافة عنصر قبل وبعد بنجاح.");
      setGalleryForm({ title: "", before_url: "", after_url: "" });
      loadAll();
    }
    setLoading(false);
  }

  async function deleteGallery(id: string) {
    if (!supabase) return;
    if (!window.confirm("هل أنت متأكدة من حذف هذا العنصر؟")) return;
    await supabase.from("gallery_items").delete().eq("id", id);
    loadAll();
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
            <span className="text-sm font-bold text-burgundy">الإيميل</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 outline-none focus:border-gold"
              dir="ltr"
              required
            />
          </label>
          <label className="mt-5 block">
            <span className="text-sm font-bold text-burgundy">كلمة السر</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 outline-none focus:border-gold"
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
            className="mt-6 w-full rounded-full bg-burgundy px-7 py-3 font-bold text-white transition hover:bg-burgundy-dark disabled:opacity-60"
          >
            {loading ? "جاري الدخول" : "دخول"}
          </button>
        </form>
      </div>
    );
  }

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
          </button>
        ))}
      </div>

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
                <span className="text-sm font-bold text-burgundy">اسم الفستان</span>
                <input
                  type="text"
                  value={dressForm.name}
                  onChange={(e) => setDressForm({ ...dressForm, name: e.target.value })}
                  className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 outline-none focus:border-gold"
                  required
                />
              </label>
              <label className="block">
                <span className="text-sm font-bold text-burgundy">القسم</span>
                <select
                  value={dressForm.category}
                  onChange={(e) => setDressForm({ ...dressForm, category: e.target.value })}
                  className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 outline-none focus:border-gold"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-bold text-burgundy">
                  السعر (ج.م) — اتركيه فارغاً ليظهر «اطلبي سعر»
                </span>
                <input
                  type="number"
                  min="0"
                  value={dressForm.price}
                  onChange={(e) => setDressForm({ ...dressForm, price: e.target.value })}
                  className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 outline-none focus:border-gold"
                  dir="ltr"
                />
              </label>
              <label className="flex items-end gap-2 pb-3">
                <input
                  type="checkbox"
                  checked={dressForm.stock}
                  onChange={(e) => setDressForm({ ...dressForm, stock: e.target.checked })}
                  className="h-5 w-5 accent-[#C9A227]"
                />
                <span className="text-sm font-bold text-burgundy">متوفر (In Stock)</span>
              </label>
              <label className="block md:col-span-2">
                <span className="text-sm font-bold text-burgundy">الوصف</span>
                <textarea
                  value={dressForm.description}
                  onChange={(e) => setDressForm({ ...dressForm, description: e.target.value })}
                  rows={3}
                  className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 outline-none focus:border-gold"
                />
              </label>
              <label className="block md:col-span-2">
                <span className="text-sm font-bold text-burgundy">
                  روابط الصور (رابط في كل سطر)
                </span>
                <textarea
                  value={dressForm.photos}
                  onChange={(e) => setDressForm({ ...dressForm, photos: e.target.value })}
                  rows={3}
                  dir="ltr"
                  className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 text-left outline-none focus:border-gold"
                />
              </label>
              <label className="block md:col-span-2">
                <span className="text-sm font-bold text-burgundy">
                  أو ارفعي صورة من جهازك
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadPhoto(file);
                    e.target.value = "";
                  }}
                  className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3"
                />
                {uploading && <span className="text-sm text-stone-500">جاري رفع الصورة</span>}
              </label>
            </div>
            <div className="mt-5 flex gap-3">
              <button
                type="submit"
                disabled={loading}
                className="rounded-full bg-burgundy px-7 py-3 font-bold text-white transition hover:bg-burgundy-dark disabled:opacity-60"
              >
                حفظ الفستان
              </button>
              {dressForm.id && (
                <button
                  type="button"
                  onClick={resetDressForm}
                  className="rounded-full border border-gold px-7 py-3 font-bold text-burgundy"
                >
                  إلغاء التعديل
                </button>
              )}
            </div>
          </form>

          <div className="mt-8 overflow-x-auto rounded-2xl border border-gold/30 bg-white shadow-sm">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-gold/20 bg-cream text-right">
                  <th className="p-3">الاسم</th>
                  <th className="p-3">القسم</th>
                  <th className="p-3">السعر</th>
                  <th className="p-3">التوفر</th>
                  <th className="p-3">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {dresses.map((d) => (
                  <tr key={d.id} className="border-b border-gold/10">
                    <td className="p-3 font-bold text-burgundy">{d.name}</td>
                    <td className="p-3">{categoryLabel(d.category)}</td>
                    <td className="p-3">{formatPrice(d.price)}</td>
                    <td className="p-3">{d.stock ? "متوفر" : "غير متوفر"}</td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        <button onClick={() => editDress(d)} className="font-bold text-gold-dark hover:underline">
                          تعديل
                        </button>
                        <button onClick={() => deleteDress(d.id)} className="font-bold text-red-600 hover:underline">
                          حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {dresses.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-stone-500">
                      لا توجد فساتين بعد — أضيفي أول فستان من النموذج بالأعلى
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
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
                <span className="text-sm font-bold text-burgundy">عنوان الباقة</span>
                <input
                  type="text"
                  value={packageForm.title}
                  onChange={(e) => setPackageForm({ ...packageForm, title: e.target.value })}
                  className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 outline-none focus:border-gold"
                  required
                />
              </label>
              <label className="block">
                <span className="text-sm font-bold text-burgundy">النوع</span>
                <select
                  value={packageForm.type}
                  onChange={(e) =>
                    setPackageForm({ ...packageForm, type: e.target.value as "bride" | "soiree" | "engagement" })
                  }
                  className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 outline-none focus:border-gold"
                >
                  <option value="bride">عروسة</option>
                  <option value="engagement">خطوبة</option>
                  <option value="soiree">سواريه</option>
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-bold text-burgundy">
                  السعر (ج.م) — اتركيه فارغاً ليظهر «اطلبي سعر»
                </span>
                <input
                  type="number"
                  min="0"
                  value={packageForm.price}
                  onChange={(e) => setPackageForm({ ...packageForm, price: e.target.value })}
                  className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 outline-none focus:border-gold"
                  dir="ltr"
                />
              </label>
              <label className="block">
                <span className="text-sm font-bold text-burgundy">المميزات (ميزة في كل سطر)</span>
                <textarea
                  value={packageForm.features}
                  onChange={(e) => setPackageForm({ ...packageForm, features: e.target.value })}
                  rows={4}
                  className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 outline-none focus:border-gold"
                />
              </label>
            </div>
            <div className="mt-5 flex gap-3">
              <button
                type="submit"
                disabled={loading}
                className="rounded-full bg-burgundy px-7 py-3 font-bold text-white transition hover:bg-burgundy-dark disabled:opacity-60"
              >
                حفظ الباقة
              </button>
              {packageForm.id && (
                <button
                  type="button"
                  onClick={resetPackageForm}
                  className="rounded-full border border-gold px-7 py-3 font-bold text-burgundy"
                >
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
                <div>
                  <p className="font-bold text-burgundy">{p.title}</p>
                  <p className="text-sm text-stone-500">
                    {p.type === "bride" ? "عروسة" : "سواريه"} — {formatPrice(p.price)}
                  </p>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => editPackage(p)} className="text-sm font-bold text-gold-dark hover:underline">
                    تعديل
                  </button>
                  <button onClick={() => deletePackage(p.id)} className="text-sm font-bold text-red-600 hover:underline">
                    حذف
                  </button>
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
          <div className="overflow-x-auto rounded-2xl border border-gold/30 bg-white shadow-sm">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-gold/20 bg-cream text-right">
                  <th className="p-3">التاريخ</th>
                  <th className="p-3">الخدمة</th>
                  <th className="p-3">الاسم</th>
                  <th className="p-3">الهاتف</th>
                  <th className="p-3">الحالة</th>
                  <th className="p-3">تغيير الحالة</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id} className="border-b border-gold/10">
                    <td className="p-3" dir="ltr">{b.date}</td>
                    <td className="p-3">
                      {b.service_type === "fitting"
                        ? "قياس فستان"
                        : b.service_type === "bride"
                          ? "ميكب عروسة"
                          : "ميكب سواريه"}
                    </td>
                    <td className="p-3 font-bold">{b.name}</td>
                    <td className="p-3" dir="ltr">{b.phone}</td>
                    <td className="p-3">{b.status}</td>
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
                  </tr>
                ))}
                {bookings.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-stone-500">
                      لا توجد حجوزات بعد
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "reviews" && (
        <section className="mt-8 space-y-3">
          <p className="rounded-2xl border border-gold/30 bg-white p-4 text-sm leading-relaxed text-stone-600">
            الآراء تظهر على الموقع فقط بعد موافقتك عليها — وافقي على الآراء
            الحقيقية فقط.
          </p>
          {reviews.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-gold/30 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-bold text-burgundy">
                  {r.client_name} — تقييم {r.rating} من 5
                </p>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold text-white ${
                    r.approved ? "bg-emerald-600" : "bg-stone-500"
                  }`}
                >
                  {r.approved ? "معتمدة" : "بانتظار الموافقة"}
                </span>
              </div>
              <p className="mt-2 text-stone-600">{r.text}</p>
              <div className="mt-3 flex gap-3">
                <button
                  onClick={() => setReviewApproved(r.id, !r.approved)}
                  className="text-sm font-bold text-gold-dark hover:underline"
                >
                  {r.approved ? "إخفاء من الموقع" : "اعتماد ونشر"}
                </button>
                <button
                  onClick={() => deleteReview(r.id)}
                  className="text-sm font-bold text-red-600 hover:underline"
                >
                  حذف
                </button>
              </div>
            </div>
          ))}
          {reviews.length === 0 && (
            <p className="rounded-2xl border border-dashed border-gold/40 bg-white p-6 text-center text-stone-500">
              لا توجد آراء بعد
            </p>
          )}
        </section>
      )}

      {tab === "gallery" && (
        <section className="mt-8">
          <form
            onSubmit={saveGallery}
            className="rounded-3xl border border-gold/30 bg-white p-6 shadow-sm"
          >
            <h2 className="font-serif text-2xl font-bold text-burgundy">
              إضافة عنصر قبل وبعد
            </h2>
            <div className="mt-5 grid gap-4">
              <label className="block">
                <span className="text-sm font-bold text-burgundy">العنوان</span>
                <input
                  type="text"
                  value={galleryForm.title}
                  onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })}
                  className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 outline-none focus:border-gold"
                  required
                />
              </label>
              <label className="block">
                <span className="text-sm font-bold text-burgundy">رابط صورة «قبل»</span>
                <input
                  type="url"
                  value={galleryForm.before_url}
                  onChange={(e) => setGalleryForm({ ...galleryForm, before_url: e.target.value })}
                  className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 text-left outline-none focus:border-gold"
                  dir="ltr"
                  required
                />
              </label>
              <label className="block">
                <span className="text-sm font-bold text-burgundy">رابط صورة «بعد»</span>
                <input
                  type="url"
                  value={galleryForm.after_url}
                  onChange={(e) => setGalleryForm({ ...galleryForm, after_url: e.target.value })}
                  className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 text-left outline-none focus:border-gold"
                  dir="ltr"
                  required
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="mt-5 rounded-full bg-burgundy px-7 py-3 font-bold text-white transition hover:bg-burgundy-dark disabled:opacity-60"
            >
              إضافة العنصر
            </button>
          </form>

          <div className="mt-8 space-y-3">
            {gallery.map((g) => (
              <div
                key={g.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-white p-4 shadow-sm"
              >
                <p className="font-bold text-burgundy">{g.title}</p>
                <button
                  onClick={() => deleteGallery(g.id)}
                  className="text-sm font-bold text-red-600 hover:underline"
                >
                  حذف
                </button>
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
    </div>
  );
}
