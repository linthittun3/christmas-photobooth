import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  AUTH_STORAGE_KEY,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  isSupabaseConfigured,
} from "./config";

let browserClient: SupabaseClient | null = null;

/**
 * Returns the singleton browser client, or `null` when the build has no
 * Supabase environment variables. Keeping this lazy means the static export
 * can still render the photobooth while the backend is being configured.
 */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured || typeof window === "undefined") return null;

  if (!browserClient) {
    browserClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        // Sessions persist in localStorage and refresh themselves across tabs,
        // so both of you stay signed in on every device.
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: AUTH_STORAGE_KEY,
        flowType: "pkce",
      },
      global: {
        headers: { "x-application-name": "christmas-together" },
      },
    });
  }

  return browserClient;
}

/**
 * The exact page that GitHub Pages serves the app from. Supabase redirects
 * (confirmation, recovery) come back here, base path included.
 */
export function getAuthRedirectUrl(): string | undefined {
  if (typeof window === "undefined") return undefined;
  return `${window.location.origin}${window.location.pathname}`;
}
