import type { NextConfig } from "next";

/**
 * Static export for GitHub Pages.
 * Set NEXT_PUBLIC_BASE_PATH to "/<repo-name>" for project pages
 * (e.g. "/my-project"); leave empty for user sites, custom domains and local dev.
 */
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: basePath || undefined,
  images: { unoptimized: true },
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
