import { z } from "zod";
import { CHALLENGE_ID } from "./challenge";

/**
 * Every analytics event and every property it may carry. Unknown names and properties are refused,
 * so nicknames, room codes and addresses cannot slip in. Measurement plan: docs/ANALYTICS.md
 */
const short = z.string().max(64).regex(/^[\w.:-]*$/);
const hash = z.string().regex(/^[0-9a-f]{12}$/);
const id = z.string().regex(CHALLENGE_ID);
export const deviceClass = z.enum(["phone", "tablet", "desktop"]);
const outcome = z.enum(["won", "lost", "tied", "void"]);

export const EVENTS = {
  landing_view: z.strictObject({}),
  play_cta_clicked: z.strictObject({ entry_point: short }),
  room_created: z.strictObject({ room_id_hash: hash, challenge_id: id.optional() }),
  room_joined: z.strictObject({ room_id_hash: hash, crew_size: z.int().min(1).max(4) }),
  crew_ready: z.strictObject({ room_id_hash: hash, lobby_seconds: z.int().nonnegative() }),
  match_started: z.strictObject({ room_id_hash: hash, match_id: z.uuid(), map_id: short, ruleset_version: short }),
  match_completed: z.strictObject({ room_id_hash: hash, match_id: z.uuid(), map_id: short, ruleset_version: short, score: z.int().nonnegative(), duration_ms: z.int().nonnegative(), crash_count: z.int().nonnegative(), exit_reason: short, validation: short }),
  challenge_created: z.strictObject({ challenge_id: id, source_match_id: z.uuid() }),
  challenge_opened: z.strictObject({ challenge_id: id }),
  challenge_completed: z.strictObject({ challenge_id: id, outcome, score_delta: z.int() }),
  result_shared: z.strictObject({ challenge_id: id, share_method: z.enum(["native", "copy", "download"]), result_type: z.enum(["first", "won", "lost", "tied"]) }),
  campaign_qr_scanned: z.strictObject({ campaign_event_id: z.uuid() }),
} as const;
export type EventName = keyof typeof EVENTS;
export type EventProps<N extends EventName> = z.infer<(typeof EVENTS)[N]>;

/** Browsers may only report what the servers cannot see for themselves. */
export const BROWSER_EVENTS = ["landing_view", "play_cta_clicked", "challenge_opened", "result_shared"] as const satisfies EventName[];
export type BrowserEvent = (typeof BROWSER_EVENTS)[number];

const context = { source: short.optional(), campaign: short.optional(), device: deviceClass.optional() };
export const eventMessage = z.strictObject({ name: z.enum(Object.keys(EVENTS) as [EventName, ...EventName[]]), props: z.record(z.string(), z.unknown()), ...context });
export type EventMessage<N extends EventName = EventName> = { name: N; props: EventProps<N>; source?: string; campaign?: string; device?: z.infer<typeof deviceClass> };

/** Returns the event with checked properties, or null. */
export function parseEvent(raw: unknown): EventMessage | null {
  const outer = eventMessage.safeParse(raw);
  if (!outer.success) return null;
  const props = EVENTS[outer.data.name].safeParse(outer.data.props);
  return props.success ? ({ ...outer.data, props: props.data } as EventMessage) : null;
}
