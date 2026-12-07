import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

let serverClient: SupabaseClient | null | undefined;
let browserClient: SupabaseClient | null | undefined;

/** Server-side client (used by pages and data loaders). Returns null when env vars are missing. */
export function getSupabase(): SupabaseClient | null {
  if (serverClient !== undefined) return serverClient;
  if (!isSupabaseConfigured()) {
    serverClient = null;
    return null;
  }
  serverClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string
  );
  return serverClient;
}

/** Browser client (used by the admin panel and the booking form). Returns null when env vars are missing. */
export function getSupabaseBrowser(): SupabaseClient | null {
  if (browserClient !== undefined) return browserClient;
  if (!isSupabaseConfigured()) {
    browserClient = null;
    return null;
  }
  browserClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string
  );
  return browserClient;
}
