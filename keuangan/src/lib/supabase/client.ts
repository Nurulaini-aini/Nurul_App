import { createBrowserClient } from "@supabase/ssr";

/**
 * Client Supabase untuk komponen browser.
 * Kunci anon aman diekspos ke browser; RLS yang menjaga data pengguna.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""
  );
}
