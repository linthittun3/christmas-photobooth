import type { NextConfig } from "next";

/**
 * The app is exported as static files and published to GitHub Pages at
 * https://linthittun3.github.io/christmas-photobooth/ — so production builds
 * live under that sub-path, while `next dev` keeps serving from the root.
 */
const repository = "christmas-photobooth";
const isProductionBuild = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "export",
  trailingSlash: true,
  basePath: isProductionBuild ? `/${repository}` : "",
};

export default nextConfig;
