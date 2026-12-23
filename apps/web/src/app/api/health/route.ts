import { db } from "@/server/db";
import { allow } from "@/server/limits";
import { quietly } from "@/server/site";

export const dynamic = "force-dynamic";

/** For uptime checks. 503 means the site is up but challenges, events and results are not. Says nothing about why. */
export async function GET() {
  // One bucket for everyone: this answer may cost the database at most one small query a second.
  if (!allow("health", 60)) return Response.json({ error: "too_many_requests" }, { status: 429 });
  const database = await quietly(async () => (await (await db()).query("select 1 as x")).length === 1, false);
  return Response.json({ ok: database, database }, { status: database ? 200 : 503, headers: { "cache-control": "no-store" } });
}
