import { NextResponse } from "next/server";
import { getDresses } from "@/lib/data";

export const dynamic = "force-dynamic";

// Temporary read-only diagnostic: what does the server-side data layer see?
// Remove after diagnosing dress-18.
export async function GET() {
  try {
    const dresses = await getDresses();
    return NextResponse.json({
      count: dresses.length,
      ids: dresses.map((d) => d.id),
      slugs: dresses.map((d) => d.slug || d.id),
      supabaseUrlHost: (process.env.NEXT_PUBLIC_SUPABASE_URL || "")
        .replace(/^https?:\/\//, "")
        .split("/")[0],
      supabaseConfigured: Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL &&
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}
