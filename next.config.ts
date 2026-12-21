import type { NextConfig } from "next";

/**
 * The app is exported as static files and published to GitHub Pages at
 * https://linthittun3.github.io/christmas-photobooth/ — so production builds
 * live under that sub-path, while `next dev` keeps serving from the root.
 */
const repository = "christmas-photobooth";
const isProductionBuild = process.env.NODE_ENV === "production";

/**
 * Next.js only exposes `NEXT_PUBLIC_*` values to the browser. Accept the
 * `VITE_SUPABASE_*` names too, then expose everything under the names the
 * Supabase client reads. Only the public URL and anon/publishable key are ever
 * included — never a service-role or secret key.
 */
const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? "";
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.VITE_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "export",
  trailingSlash: true,
  basePath: isProductionBuild ? `/${repository}` : "",
  env: {
    NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: supabaseAnonKey,
  },
};

export default nextConfig;
