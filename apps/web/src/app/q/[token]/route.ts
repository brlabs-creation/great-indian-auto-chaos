import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { UNLOCK_COOKIE, readUnlocks, redeemQr, sealUnlocks } from "@/server/campaign";
import { recordEvent } from "@/server/events";
import { allow, visitor } from "@/server/limits";

/** A scanned campaign code. It asks for nothing about the person or the place. */
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  if (!allow(`qr:${await visitor()}`, 20)) redirect("/campaign?code=busy");
  const event = await redeemQr((await params).token);
  if (!event) redirect("/campaign?code=invalid");
  const jar = await cookies();
  const unlocks = [...new Set([...readUnlocks(jar.get(UNLOCK_COOKIE)?.value), event.environment])];
  jar.set(UNLOCK_COOKIE, sealUnlocks(unlocks), { httpOnly: true, sameSite: "lax", secure: request.headers.get("x-forwarded-proto") === "https", path: "/", maxAge: 180 * 86400 });
  await recordEvent({ name: "campaign_qr_scanned", props: { campaign_event_id: event.id } });
  redirect(`/campaign?code=${event.slug}`);
}
