import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { getDresses } from "@/lib/data";
import { getSupabase } from "@/lib/supabase";

// Temporary read-only diagnostic: what does the server-side data layer see?
// Remove after diagnosing dress-18.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const dresses = await getDresses();
    const supabase = getSupabase();
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;
    const fingerprint = createHash("sha256").update(key).digest("hex").slice(0, 12);

    // Raw REST fetch with the SAME runtime env vars (no supabase-js).
    const rawRes = await fetch(
      `${url}/rest/v1/dresses?select=id&status=eq.published`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
      }
    );
    const rawRows = (await rawRes.json()) as Array<{ id: string }>;

    // Same query via supabase-js (what getDresses uses).
    const { data, error } = await supabase!
      .from("dresses")
      .select("*")
      .eq("status", "published")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    return NextResponse.json({
      getDressesCount: dresses.length,
      getDressesIds: dresses.map((d) => d.id),
      supabaseJsCount: data ? data.length : null,
      supabaseJsIds: data ? data.map((d: { id: string }) => d.id) : null,
      supabaseJsError: error ? error.message : null,
      rawFetchCount: Array.isArray(rawRows) ? rawRows.length : null,
      rawFetchIds: Array.isArray(rawRows) ? rawRows.map((r) => r.id) : null,
      rawFetchStatus: rawRes.status,
      supabaseUrlHost: url.replace(/^https?:\/\//, "").split("/")[0],
      keyFingerprint: fingerprint,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}
