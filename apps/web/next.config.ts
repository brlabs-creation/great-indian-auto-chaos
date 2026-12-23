import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@auto-chaos/game-core", "@auto-chaos/shared"],
  // Lets a test build run next to the one being played.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  async headers() {
    return [{ source: "/assets/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] }];
  },
};

export default config;
