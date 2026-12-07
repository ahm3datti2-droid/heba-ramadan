import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { getDresses } from "@/lib/data";

// Temporary read-only diagnostic: why do dress-19/20 not show live
// although the DB has 13 published dresses. Remove after diagnosing.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = getSupabase();
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;
    const headers = { apikey: key, Authorization: `Bearer ${key}` };

    const raw = async (qs: string) => {
      const r = await fetch(`${url}/rest/v1/dresses?${qs}`, {
        headers,
        cache: "no-store",
      });
      const j = (await r.json()) as Array<{ id: string }> | { message?: string };
      return Array.isArray(j) ? j.map((x) => x.id) : `ERR ${r.status} ${JSON.stringify(j)}`;
    };

    // Current getDresses() query: supabase-js, single sort_order key
    const h = supabase
      ? await supabase
          .from("dresses")
          .select("*")
          .eq("status", "published")
          .order("sort_order", { ascending: true, nullsFirst: false })
      : null;
    const hErr = h?.error ? `${h.error.code ?? ""} ${h.error.message}` : null;

    // Raw fetch, same query
    const rawSort = supabase
      ? await raw("select=id&status=eq.published&order=sort_order.asc.nullslast")
      : null;
    // Raw fetch, no order
    const rawNoOrder = supabase ? await raw("select=id&status=eq.published") : null;

    const dresses = await getDresses();

    return NextResponse.json({
      hasClient: !!supabase,
      urlSet: Boolean(url),
      js_sortAsc_ids: h?.data ? h.data.map((r) => r.id) : null,
      js_sortAsc_error: hErr,
      raw_sortAsc_ids: rawSort,
      raw_noOrder_ids: rawNoOrder,
      getDresses_count: dresses.length,
      getDresses_ids: dresses.map((d) => d.id),
      d18_photos: dresses.find((d) => d.id === "dress-18")?.photos ?? null,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}
