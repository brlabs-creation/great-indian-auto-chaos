import { publicEvents } from "@/server/campaign";
import { quietly } from "@/server/site";

/** The small campaign note on the landing page. */
export async function GET() {
  const live = (await quietly(publicEvents, null))?.find((e) => e.when === "live");
  return Response.json(live ? { title: live.title, demo: live.demo } : null, { headers: { "cache-control": "public, max-age=60" } });
}
