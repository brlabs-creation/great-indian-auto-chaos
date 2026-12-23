import { ROLES } from "@auto-chaos/game-core";
import { z } from "zod";
import { ROAD_CODE } from "./protocol";

/**
 * Runtime checks for everything a client can send. Kept out of the main entry so browsers do not download zod.
 * The `input` body is checked against the sender's role by parseRoleInput in game-core.
 */
const role = z.enum(ROLES);

export const inputMessage = z.strictObject({ role, seq: z.int().nonnegative(), input: z.unknown() });
export const claimMessage = z.strictObject({ role });
export const readyMessage = z.strictObject({ ready: z.boolean() });
export const renameMessage = z.strictObject({ name: z.string().max(80) });
export const assignMessage = z.strictObject({ playerId: z.string().max(32), role: role.nullable() });
export const emptyMessage = z.union([z.undefined(), z.null(), z.strictObject({})]);

export const createOptions = z.object({ name: z.string().max(80).optional(), road: z.string().regex(ROAD_CODE).optional() });
export const joinOptions = z.object({ name: z.string().max(80).optional() });
