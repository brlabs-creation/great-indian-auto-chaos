import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

/** The game server's address, for the browser's allow list. Without the setting it sits next to the website on port 2567. */
function gameServer(): string {
  const url = process.env.NEXT_PUBLIC_GAME_SERVER_URL;
  if (!url) return "http://*:2567 ws://*:2567 https://*:2567 wss://*:2567";
  const { origin } = new URL(url);
  return `${origin} ${origin.replace(/^http/, "ws")}`;
}

const POLICY = [
  "default-src 'self'",
  // Next.js puts small scripts into the page. 'wasm-unsafe-eval' is for the 3D model decoder.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  `connect-src 'self' data: blob: ${gameServer()}${dev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  transpilePackages: ["@auto-chaos/game-core", "@auto-chaos/shared"],
  serverExternalPackages: ["@electric-sql/pglite", "postgres", "sharp"],
  // Lets a test build run next to the one being played.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  // Some chat apps read only the first part of a page, so titles and preview pictures always come first.
  htmlLimitedBots: /.*/,
  experimental: { serverActions: { bodySizeLimit: "7mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: POLICY },
          // Browsers ignore this on plain http, so local play is not affected.
          { key: "Strict-Transport-Security", value: "max-age=63072000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      { source: "/admin/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      { source: "/assets/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    ];
  },
};

export default config;
