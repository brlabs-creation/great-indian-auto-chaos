import "server-only";
import { headers } from "next/headers";
import { env } from "./env";

/** The public address, for links in cards, QR codes and previews. Set SITE_URL in production. */
export async function siteUrl(): Promise<string> {
  if (env.siteUrl) return env.siteUrl;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host") ?? "localhost:3000"}`;
}

/** Reads something a page can do without. If the database is away the page still opens, with `fallback`. */
export async function quietly<T, F>(read: () => Promise<T>, fallback: F): Promise<T | F> {
  try {
    return await read();
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "read_failed", message: String(error) }));
    return fallback;
  }
}
