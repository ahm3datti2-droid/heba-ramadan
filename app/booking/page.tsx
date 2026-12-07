"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DRESSES_PHONE,
  DRESSES_PHONE_INTL,
  MAKEUP_PHONE,
  MAKEUP_PHONE_INTL,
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    setErrorMessage("");

    const supabase = getSupabaseBrowser();
    if (supabase) {
      const { error } = await supabase.from("bookings").insert({
        service_type: service,
        date,
        name: name.trim(),
        phone: phone.trim(),
        notes: notes.trim() || null,
        status: "new",
      });
      if (error) {
        setStatus("error");
        setErrorMessage("تعذر حفظ الحجز، لكن يمكنك إرساله واتساب مباشرة من الزر بالأسفل.");
      }
    }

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
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-gold/40 bg-cream p-4 text-sm leading-relaxed text-stone-600">
            <p className="font-bold text-burgundy">سياسة العربون — {selected.label}</p>
            <p className="mt-1">
              العربون: {formatPrice(depositFor(service))} — يُدفع وقت تأكيد
              الموعد، والموعد لا يُحجز قبل دفعه. العربون قابل للتبديل ليوم
              آخر، وغير مسترد عند الإلغاء.
            </p>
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
