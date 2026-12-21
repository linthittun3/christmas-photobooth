/**
 * Supabase configuration for the static GitHub Pages build.
 *
 * Only the public project URL and the anon / publishable key are ever read
 * here. A service-role or secret key must never be shipped to the browser.
 *
 * `next.config.ts` also accepts the `VITE_SUPABASE_*` aliases at build time and
 * exposes them as these `NEXT_PUBLIC_*` variables, so either naming works.
 */

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
const anonKey = (
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  ""
).trim();

export const SUPABASE_URL = url;
export const SUPABASE_ANON_KEY = anonKey;

/** When false the photobooth keeps working locally, but cloud saving is disabled. */
export const isSupabaseConfigured = /^https?:\/\//i.test(url) && anonKey.length > 20;

export const MEMORIES_BUCKET = "couple-memories";
export const ORIGINALS_FOLDER = "original-photos";
export const PRINTS_FOLDER = "photo-strips";

/** Keep in sync with the bucket limits in `supabase/schema.sql`. */
export const MAX_UPLOAD_BYTES = 32 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png"] as const;

/** Signed URLs are short-lived; the gallery refreshes them on every load. */
export const SIGNED_URL_TTL_SECONDS = 60 * 60;

export const AUTH_STORAGE_KEY = "christmas-together-auth";
