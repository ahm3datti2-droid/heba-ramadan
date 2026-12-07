import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

// Temporary read-only diagnostic: isolate why supabase-js sees 10 rows
// while raw fetch sees 11. Remove after diagnosing dress-18.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = getSupabase()!;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;
    const headers = { apikey: key, Authorization: `Bearer ${key}` };

    const raw = async (qs: string) => {
      const r = await fetch(`${url}/rest/v1/dresses?${qs}`, { headers });
      const j = (await r.json()) as Array<{ id: string }>;
      return Array.isArray(j) ? j.map((x) => x.id) : `ERR ${r.status}`;
    };

    // A: supabase-js select(*) + both orders (the getDresses query)
    const a = await supabase
      .from("dresses")
      .select("*")
      .eq("status", "published")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    // B: supabase-js select(id) + no order
    const b = await supabase
      .from("dresses")
      .select("id")
      .eq("status", "published");
    // C: supabase-js select(*) + no order
    const c = await supabase.from("dresses").select("*").eq("status", "published");
    // D: raw fetch, exact same query string supabase-js sends for A
    const d = await raw(
      "select=*&status=eq.published&order=sort_order.asc,created_at.desc"
    );
    // E: raw fetch, select=id + both orders
    const e = await raw(
      "select=id&status=eq.published&order=sort_order.asc,created_at.desc"
    );
    // F: raw fetch, select=id + order created_at only
    const f = await raw("select=id&status=eq.published&order=created_at.desc");
    // G: supabase-js, order created_at only
    const g = await supabase
      .from("dresses")
      .select("*")
      .eq("status", "published")
      .order("created_at", { ascending: false });
    // H: supabase-js, order sort_order only
    const h = await supabase
      .from("dresses")
      .select("*")
      .eq("status", "published")
      .order("sort_order", { ascending: true });

    const ids = (x: { data: Array<{ id: string }> | null }) =>
      x.data ? x.data.map((r) => r.id) : null;

    return NextResponse.json({
      A_js_star_bothOrders: ids(a),
      B_js_id_noOrder: ids(b),
      C_js_star_noOrder: ids(c),
      D_raw_star_bothOrders: d,
      E_raw_id_bothOrders: e,
      F_raw_id_createdDesc: f,
      G_js_star_createdDesc: ids(g),
      H_js_star_sortAsc: ids(h),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}
