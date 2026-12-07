"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DRESSES_PHONE,
  DRESSES_PHONE_INTL,
  MAKEUP_PHONE,
  MAKEUP_PHONE_INTL,
  depositCashFor,
  depositFor,
  formatPrice,
  whatsappLink,
} from "@/lib/site";
import { fetchSettingsBrowser } from "@/lib/settings";
import { getSupabaseBrowser } from "@/lib/supabase";

type ServiceType = "fitting" | "bride" | "soiree" | "engagement";

const DEFAULT_SERVICES: { value: ServiceType; label: string; phone: string; intl: string }[] = [
  { value: "fitting", label: "قياس فستان", phone: DRESSES_PHONE, intl: DRESSES_PHONE_INTL },
  { value: "bride", label: "ميكب عروسة", phone: MAKEUP_PHONE, intl: MAKEUP_PHONE_INTL },
  { value: "engagement", label: "ميكب خطوبة", phone: MAKEUP_PHONE, intl: MAKEUP_PHONE_INTL },
  { value: "soiree", label: "ميكب سواريه", phone: MAKEUP_PHONE, intl: MAKEUP_PHONE_INTL },
];

export default function BookingPage() {
  const [service, setService] = useState<ServiceType>("fitting");
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [services, setServices] = useState(DEFAULT_SERVICES);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // أرقام الواتساب من إعدادات الموقع (لوحة الأدمن) — مع القيم الافتراضية كبديل.
  useEffect(() => {
    fetchSettingsBrowser().then((s) => {
      setServices([
        { value: "fitting", label: "قياس فستان", phone: s.dresses_phone, intl: s.dresses_phone_intl },
        { value: "bride", label: "ميكب عروسة", phone: s.makeup_phone, intl: s.makeup_phone_intl },
        { value: "engagement", label: "ميكب خطوبة", phone: s.makeup_phone, intl: s.makeup_phone_intl },
        { value: "soiree", label: "ميكب سواريه", phone: s.makeup_phone, intl: s.makeup_phone_intl },
      ]);
    });
  }, []);

  const today = useMemo(() => new Date().toISOString().split("T")[0], []);
  const selected = services.find((s) => s.value === service) as (typeof services)[number];
  const cashNumber = depositCashFor(service);

  function onScreenshotChange(file: File | null) {
    setScreenshot(file);
    setScreenshotPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return file ? URL.createObjectURL(file) : null;
    });
  }

  async function copyCashNumber() {
    try {
      await navigator.clipboard.writeText(cashNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // نسخ يدوي: الرقم ظاهر في الحقل
    }
  }

  // تصغير صورة الإيصال قبل الرفع (أقصى 1200px وجودة 0.82).
  async function compressScreenshot(file: File): Promise<File> {
    const bitmap = await createImageBitmap(file);
    const maxSide = 1200;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale >= 1 && file.size < 400 * 1024) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82)
    );
    return blob ? new File([blob], "receipt.jpg", { type: "image/jpeg" }) : file;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    setErrorMessage("");

    // 1) رفع سكرين التحويل (لو موجود) عشان يوصل مع الحجز.
    let receiptUrl: string | null = null;
    let receiptWarning = "";
    const supabase = getSupabaseBrowser();
    if (screenshot && supabase) {
      try {
        const compressed = await compressScreenshot(screenshot);
        const path = `payment-screenshots/${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}.jpg`;
        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(path, compressed, { contentType: "image/jpeg" });
        if (uploadError) throw uploadError;
        receiptUrl = supabase.storage
          .from("product-images")
          .getPublicUrl(path).data.publicUrl;
      } catch {
        receiptWarning =
          "تعذر رفع سكرين التحويل — الحجز اتسجل، بس ابعتي السكرين في شات الواتساب.";
      }
    }

    // 2) حفظ الحجز (مع رابط الإيصال لو اترفع — العمود بيتضاف مع
    //    سياسة الرفع في نفس الـ migration، فلو لسه ما اتنفذتش
    //    الحجز بيتسجل من غير رابط الإيصال عادي).
    if (supabase) {
      const row: Record<string, unknown> = {
        service_type: service,
        date,
        name: name.trim(),
        phone: phone.trim(),
        notes: notes.trim() || null,
        status: "new",
      };
      if (receiptUrl) row.payment_screenshot_url = receiptUrl;
      const { error } = await supabase.from("bookings").insert(row);
      if (error) {
        setStatus("error");
        setErrorMessage("تعذر حفظ الحجز، لكن يمكنك إرساله واتساب مباشرة من الزر بالأسفل.");
      }
    }
    if (receiptWarning) {
      setStatus("error");
      setErrorMessage(receiptWarning);
    }

    // 3) رسالة الواتساب — مع رابط الإيصال عشان يوصل مع الحجز تلقائياً.
    const deposit = depositFor(service);
    const message = [
      `حجز جديد — قسم ${service === "fitting" ? "الفساتين" : "الميكب"}`,
      `الخدمة: ${selected.label}`,
      `التاريخ: ${date}`,
      `الاسم: ${name.trim()}`,
      `الهاتف: ${phone.trim()}`,
      deposit !== null
        ? `العربون: ${formatPrice(deposit)} — يُدفع وقت تأكيد الموعد`
        : "العربون: 500 ج.م لفستان الزفاف، 100 ج.م للسواريه أو الخطوبة — يُدفع وقت تأكيد الموعد",
      receiptUrl
        ? `إيصال الدفع: ${receiptUrl}`
        : "إيصال الدفع: سأرسله في الشات",
      notes.trim() ? `ملاحظات: ${notes.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    window.open(whatsappLink(selected.intl, message), "_blank");
    setStatus("done");
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-center font-serif text-4xl font-bold text-burgundy">
        حجز موعد أونلاين
      </h1>
      <p className="mt-3 text-center leading-relaxed text-stone-500">
        احجزي موعد قياس فستان أو ميكب عروسة أو ميكب خطوبة أو ميكب سواريه — اختاري اليوم
        المناسب وسيتم تأكيد الحجز معك واتساب.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-8 rounded-3xl border border-gold/30 bg-white p-6 shadow-sm md:p-8"
      >
        <label className="block">
          <span className="text-sm font-bold text-burgundy">نوع الخدمة</span>
          <select
            value={service}
            onChange={(e) => setService(e.target.value as ServiceType)}
            className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 text-base outline-none focus:border-gold"
            required
          >
            {services.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label} — واتساب {s.phone}
              </option>
            ))}
          </select>
        </label>

        {service === "fitting" ? (
          <div className="mt-4 rounded-2xl border border-gold/40 bg-cream p-4 text-sm leading-relaxed text-stone-600">
            <p className="font-bold text-burgundy">سياسة العربون — الفساتين</p>
            <p className="mt-1">
              العربون: 500 ج.م لفستان الزفاف، و100 ج.م للسواريه أو الخطوبة —
              يُدفع وقت تأكيد الموعد، والموعد لا يُحجز قبل دفعه. العربون قابل
              للتبديل ليوم آخر، وغير مسترد عند الإلغاء.
            </p>
            <p className="mt-3 flex flex-wrap items-center gap-2">
              <span className="font-bold text-burgundy">رقم الكاش للعربون:</span>
              <span className="font-bold text-burgundy" dir="ltr">{cashNumber}</span>
              <button type="button" onClick={copyCashNumber} className="rounded-full border border-gold bg-white px-3 py-1 text-xs font-bold text-burgundy">
                {copied ? "تم النسخ" : "نسخ الرقم"}
              </button>
            </p>
            <p className="mt-1">حوّلي العربون على الرقم ده، وبعدين ارفعي سكرين التحويل تحت.</p>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-gold/40 bg-cream p-4 text-sm leading-relaxed text-stone-600">
            <p className="font-bold text-burgundy">سياسة العربون — {selected.label}</p>
            <p className="mt-1">
              العربون: {formatPrice(depositFor(service))} — يُدفع وقت تأكيد
              الموعد، والموعد لا يُحجز قبل دفعه. العربون قابل للتبديل ليوم
              آخر، وغير مسترد عند الإلغاء.
            </p>
            <p className="mt-3 flex flex-wrap items-center gap-2">
              <span className="font-bold text-burgundy">رقم الكاش للعربون:</span>
              <span className="font-bold text-burgundy" dir="ltr">{cashNumber}</span>
              <button type="button" onClick={copyCashNumber} className="rounded-full border border-gold bg-white px-3 py-1 text-xs font-bold text-burgundy">
                {copied ? "تم النسخ" : "نسخ الرقم"}
              </button>
            </p>
            <p className="mt-1">حوّلي العربون على الرقم ده، وبعدين ارفعي سكرين التحويل تحت.</p>
          </div>
        )}

        <label className="mt-5 block">
          <span className="text-sm font-bold text-burgundy">التاريخ</span>
          <input
            type="date"
            value={date}
            min={today}
            onChange={(e) => setDate(e.target.value)}
            className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 text-base outline-none focus:border-gold"
            required
          />
          <span className="mt-1 block text-xs text-stone-500">
            اختاري أي يوم من اليوم فصاعداً — التقويم يعرض الأيام المتاحة
          </span>
        </label>

        <label className="mt-5 block">
          <span className="text-sm font-bold text-burgundy">الاسم</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="اسمك بالكامل"
            className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 text-base outline-none focus:border-gold"
            required
          />
        </label>

        <label className="mt-5 block">
          <span className="text-sm font-bold text-burgundy">رقم الهاتف</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01xxxxxxxxx"
            dir="ltr"
            className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 text-base outline-none focus:border-gold"
            required
          />
        </label>

        <label className="mt-5 block">
          <span className="text-sm font-bold text-burgundy">ملاحظات (اختياري)</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="أي تفاصيل إضافية عن موعدك"
            rows={3}
            className="mt-2 w-full rounded-xl border border-gold/40 bg-ivory px-4 py-3 text-base outline-none focus:border-gold"
          />
        </label>

        <div className="mt-5">
          <span className="text-sm font-bold text-burgundy">سكرين تحويل العربون *</span>
          <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gold/50 bg-ivory px-4 py-6 text-center transition hover:border-gold">
            <span className="text-sm font-bold text-burgundy">
              {screenshot ? "تم اختيار السكرين — اضغطي لتغييرها" : "اضغطي لاختيار سكرين التحويل من موبايلك"}
            </span>
            <span className="mt-1 text-xs text-stone-500">
              بعد تحويل العربون على رقم الكاش، ارفعي سكرين التحويل هنا — هتوصل مع الحجز لواتساب هبة تلقائياً.
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => onScreenshotChange(e.target.files?.[0] ?? null)}
              required
            />
          </label>
          {screenshotPreview && (
            <div className="relative mt-3 w-40 overflow-hidden rounded-xl border border-gold/40">
              <img src={screenshotPreview} alt="سكرين تحويل العربون" className="aspect-[3/4] w-full object-cover" />
              <button
                type="button"
                onClick={() => onScreenshotChange(null)}
                className="absolute left-2 top-2 rounded-full bg-black/60 px-3 py-1 text-xs font-bold text-white"
              >
                إزالة
              </button>
            </div>
          )}
        </div>

        {status === "error" && (
          <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>
        )}

        <button
          type="submit"
          disabled={status === "saving"}
          className="mt-7 w-full rounded-full bg-burgundy px-7 py-3 text-base font-bold text-white shadow transition hover:bg-burgundy-dark disabled:opacity-60"
        >
          {status === "saving" ? "جاري تأكيد الحجز" : "تأكيد الحجز عبر واتساب"}
        </button>

        {status === "done" && (
          <p className="mt-4 rounded-xl bg-emerald-50 p-4 text-center text-sm font-bold text-emerald-700">
            تم تجهيز رسالة الحجز واتساب — أرسليها لإتمام الحجز، وسيتم التواصل
            معك للتأكيد.
          </p>
        )}
      </form>
    </div>
  );
}
