import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { PLACES } from "@auto-chaos/game-core";
import { ENVIRONMENTS, type Environment } from "@auto-chaos/shared";
import { seal, unseal } from "@auto-chaos/shared/signing";
import { z } from "zod";
import { audit, can, type Admin } from "./admin";
import { db, json, type Query } from "./db";
import { env } from "./env";

export const MAPS = PLACES.map((p) => p.id);
export type EventStatus = "draft" | "published" | "unpublished";
export type CampaignEvent = {
  id: string;
  slug: string;
  title: string;
  body: string;
  place: string;
  mapId: string;
  environment: Environment;
  startsAt: Date;
  endsAt: Date;
  imageId: string | null;
  status: EventStatus;
  clientApproved: boolean;
  version: number;
  updatedBy: string;
  updatedAt: Date;
};

const COLUMNS = `id, slug, title, body, place, map_id as "mapId", environment, starts_at as "startsAt", ends_at as "endsAt", image_id as "imageId",
  status, client_approved as "clientApproved", version, updated_by as "updatedBy", updated_at as "updatedAt"`;

// ---- Switches ----

export const SWITCHES = { campaign_enabled: true, leaderboard_enabled: false, challenges_enabled: true } as const;
export type Switch = keyof typeof SWITCHES;

export async function readSwitches(): Promise<Record<Switch, boolean>> {
  const rows = await (await db()).query<{ key: Switch; value: unknown }>("select key, value from settings");
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(Object.entries(SWITCHES).map(([k, on]) => [k, typeof stored[k] === "boolean" ? stored[k] : on])) as Record<Switch, boolean>;
}

export async function setSwitch(admin: Admin, key: Switch, on: boolean) {
  const before = (await readSwitches())[key];
  await (await db()).tx(async (query) => {
    await query("insert into settings (key, value) values ($1, $2::text::jsonb) on conflict (key) do update set value = excluded.value, updated_at = now()", [key, json(on)]);
    await audit(query, admin, on ? "switch_on" : "switch_off", "setting", key, before, on);
  });
}

// ---- Events ----

/** Admins type India time, wherever they are. */
const indiaTime = z
  .string()
  .regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/, "Choose a date and time.")
  .transform((v) => new Date(`${v}:00+05:30`))
  .refine((d) => !Number.isNaN(d.getTime()), "Choose a real date.");

const noTags = (s: string) => !/[<>]/.test(s);
export const eventInput = z
  .object({
    slug: z.string().trim().regex(/^[a-z0-9-]{3,48}$/, "Use 3 to 48 small letters, numbers and dashes."),
    title: z.string().trim().min(3, "Write at least 3 letters.").max(80, "Keep it under 80 letters.").refine(noTags, "Leave out < and >."),
    body: z.string().trim().max(600, "Keep it under 600 letters.").refine(noTags, "Leave out < and >."),
    place: z.string().trim().max(60, "Keep it under 60 letters.").refine(noTags, "Leave out < and >."),
    mapId: z.enum(MAPS),
    environment: z.enum(ENVIRONMENTS),
    startsAt: indiaTime,
    endsAt: indiaTime,
    clientApproved: z.boolean(),
  })
  .refine((e) => e.endsAt > e.startsAt, { path: ["endsAt"], message: "The end must be after the start." });
export type EventInput = z.infer<typeof eventInput>;

export async function allEvents(): Promise<CampaignEvent[]> {
  return (await db()).query<CampaignEvent>(`select ${COLUMNS} from campaign_events order by starts_at desc, id`);
}

const byId = async (query: Query, id: string, lock = false) => (await query<CampaignEvent>(`select ${COLUMNS} from campaign_events where id = $1 ${lock ? "for update" : ""}`, [id]))[0] ?? null;

export async function getEvent(id: string): Promise<CampaignEvent | null> {
  return z.uuid().safeParse(id).success ? byId((await db()).query, id) : null;
}

export type SaveResult = { ok: true; id: string; approvalRemoved: boolean } | { ok: false; problem: "changed" | "slug" | "role" | "missing" };

/** Everything the client approves when they approve an event. */
const contentOf = (e: Pick<CampaignEvent, "slug" | "title" | "body" | "place" | "mapId" | "environment" | "startsAt" | "endsAt">, imageId: string | null) =>
  JSON.stringify([e.slug, e.title, e.body, e.place, e.mapId, e.environment, e.startsAt.getTime(), e.endsAt.getTime(), imageId]);

export async function saveEvent(admin: Admin, id: string | null, version: number, input: EventInput, image: { id: string } | "remove" | null): Promise<SaveResult> {
  const { tx } = await db();
  return tx(async (query): Promise<SaveResult> => {
    const before = id ? await byId(query, id, true) : null;
    if (id && !before) return { ok: false, problem: "missing" };
    // Changing what the public sees, or saying the client agreed, needs the publisher role.
    if ((before?.status === "published" || input.clientApproved !== (before?.clientApproved ?? false)) && !can(admin, "publisher")) return { ok: false, problem: "role" };
    if (before && before.version !== version) return { ok: false, problem: "changed" };
    const [clash] = await query("select 1 as x from campaign_events where slug = $1 and id <> $2", [input.slug, id ?? randomUUID()]);
    if (clash) return { ok: false, problem: "slug" };
    const key = id ?? randomUUID();
    const imageId = image === "remove" ? null : (image?.id ?? before?.imageId ?? null);
    // The client agreed to the old text and picture. Only a publisher can say that they agree to the new ones too.
    const approvalRemoved = Boolean(before?.clientApproved && !can(admin, "publisher") && contentOf(before, before.imageId) !== contentOf(input, imageId));
    const approved = input.clientApproved && !approvalRemoved;
    const values = [key, input.slug, input.title, input.body, input.place, input.mapId, input.environment, input.startsAt.toISOString(), input.endsAt.toISOString(), imageId, approved, admin.name];
    if (before)
      await query(
        `update campaign_events set slug = $2, title = $3, body = $4, place = $5, map_id = $6, environment = $7, starts_at = $8, ends_at = $9, image_id = $10, client_approved = $11, updated_by = $12,
           version = version + 1, updated_at = now() where id = $1`,
        values,
      );
    else
      await query(
        `insert into campaign_events (id, slug, title, body, place, map_id, environment, starts_at, ends_at, image_id, client_approved, updated_by, qr_key)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [...values, randomBytes(9).toString("base64url")],
      );
    await audit(query, admin, before ? "update" : "create", "campaign_event", key, before, await byId(query, key));
    if (approvalRemoved) await audit(query, admin, "approval_removed", "campaign_event", key, { clientApproved: true }, { clientApproved: false });
    return { ok: true, id: key, approvalRemoved };
  });
}

export async function setEventStatus(admin: Admin, id: string, status: "published" | "unpublished"): Promise<boolean> {
  return (await db()).tx(async (query) => {
    const before = await byId(query, id, true);
    if (!before) return false;
    if (before.status !== status) {
      await query("update campaign_events set status = $2, version = version + 1, updated_by = $3, updated_at = now() where id = $1", [id, status, admin.name]);
      await audit(query, admin, status === "published" ? "publish" : "unpublish", "campaign_event", id, { status: before.status }, { status });
    }
    return true;
  });
}

export async function replaceQrKey(admin: Admin, id: string) {
  await (await db()).tx(async (query) => {
    await query("update campaign_events set qr_key = $2, updated_by = $3, updated_at = now() where id = $1", [id, randomBytes(9).toString("base64url"), admin.name]);
    await audit(query, admin, "replace_qr", "campaign_event", id, null, null);
  });
}

// ---- What the public sees ----

export type PublicEvent = Pick<CampaignEvent, "id" | "slug" | "title" | "body" | "mapId" | "environment" | "startsAt" | "endsAt" | "imageId"> & {
  /** Empty until the client has approved it. */
  place: string;
  /** True for content nobody at the client has approved. The page must say so. */
  demo: boolean;
  when: "live" | "soon" | "past";
};

export function toPublic(e: CampaignEvent, now = Date.now()): PublicEvent {
  const { id, slug, title, body, mapId, environment, startsAt, endsAt, imageId, clientApproved } = e;
  return { id, slug, title, body, mapId, environment, startsAt, endsAt, imageId, place: clientApproved ? e.place : "", demo: !clientApproved, when: now < startsAt.getTime() ? "soon" : now >= endsAt.getTime() ? "past" : "live" };
}

/** Null when the campaign is switched off. */
export async function publicEvents(): Promise<PublicEvent[] | null> {
  if (!(await readSwitches()).campaign_enabled) return null;
  const rows = await (await db()).query<CampaignEvent>(`select ${COLUMNS} from campaign_events where status = 'published' order by starts_at, id`);
  return rows.map((r) => toPublic(r));
}

// ---- Images ----

export async function saveImage(file: File): Promise<{ id: string } | null> {
  if (file.size > 6_000_000) return null;
  try {
    const { default: sharp } = await import("sharp");
    // Drawing it again drops hidden data such as where a photo was taken.
    const webp = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000 }).rotate().resize(1200, 750, { fit: "cover" }).webp({ quality: 78 }).toBuffer();
    const id = randomUUID();
    await (await db()).query("insert into campaign_images (id, webp) values ($1, $2)", [id, webp]);
    return { id };
  } catch {
    return null;
  }
}

export async function readImage(id: string): Promise<Uint8Array | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await (await db()).query<{ webp: Uint8Array }>("select webp from campaign_images where id = $1", [id]);
  return row?.webp ?? null;
}

// ---- QR codes ----

export async function qrToken(eventId: string): Promise<string | null> {
  const [row] = await (await db()).query<{ qr_key: string }>("select qr_key from campaign_events where id = $1", [eventId]);
  return row && env.qrSecret ? seal(env.qrSecret, "qr", { e: eventId, k: row.qr_key }) : null;
}

/** Returns the event a scanned code belongs to, if that event is live right now. */
export async function redeemQr(token: string): Promise<PublicEvent | null> {
  const data = unseal(env.qrSecret, "qr", token) as { e?: unknown; k?: unknown } | null;
  if (!data || typeof data.e !== "string" || typeof data.k !== "string") return null;
  const [row] = await (await db()).query<{ qr_key: string }>("select qr_key from campaign_events where id = $1", [data.e]);
  if (row?.qr_key !== data.k) return null;
  return (await publicEvents())?.find((e) => e.id === data.e && e.when === "live") ?? null;
}

export const UNLOCK_COOKIE = "chaos-unlocks";
export const sealUnlocks = (list: Environment[]) => seal(env.qrSecret, "unlocks", { u: list });
export function readUnlocks(token: string | undefined): Environment[] {
  const data = token ? (unseal(env.qrSecret, "unlocks", token) as { u?: unknown } | null) : null;
  return Array.isArray(data?.u) ? ENVIRONMENTS.filter((e) => (data.u as unknown[]).includes(e)) : [];
}
