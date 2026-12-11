// Resilient Supabase client wrapper.
// The auto-generated client.ts reads VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY
// from import.meta.env. If those envs are missing at build time (e.g. on a deploy
// host that didn't load the project's .env), createClient throws
// "supabaseUrl is required." at module load and crashes the entire React app
// (blank page). This wrapper falls back to the project's known public values so
// the app always boots; auth/data calls will still fail loudly if envs are wrong,
// but the landing page renders.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { brokeredPreviewStorage } from "./previewAuthStorage";

const FALLBACK_URL = "https://pklpmvejnvyhwwpwqmoj.supabase.co";
const FALLBACK_ANON_KEY =
  "sb_publishable_YIQHkUAZl3J8JsaaGIoNAg_y3sfTLZI";

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
const SUPABASE_URL = env.VITE_SUPABASE_URL || FALLBACK_URL;
const SUPABASE_PUBLISHABLE_KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY || FALLBACK_ANON_KEY;

if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_PUBLISHABLE_KEY) {
  // eslint-disable-next-line no-console
  console.warn(
    "[supabase] VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY missing at build time — falling back to public project defaults."
  );
}

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: brokeredPreviewStorage(),
    persistSession: true,
    autoRefreshToken: true,
  },
});
