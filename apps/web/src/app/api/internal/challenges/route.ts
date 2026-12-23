import { z } from "zod";
import { readSwitches } from "@/server/campaign";
import { createChallenge } from "@/server/challenges";
import { fromGameServer } from "@/server/internal";

const payload = z.strictObject({ matchId: z.uuid(), crewName: z.string().min(1).max(24) });

export const POST = (request: Request) =>
  fromGameServer(request, async (body) => {
    const parsed = payload.safeParse(body);
    if (!parsed.success) return Response.json({ error: "bad_payload" }, { status: 400 });
    if (!(await readSwitches()).challenges_enabled) return Response.json({ error: "switched_off" }, { status: 409 });
    const made = await createChallenge(parsed.data.matchId, parsed.data.crewName);
    return typeof made === "string" ? Response.json({ error: made }, { status: 409 }) : Response.json(made);
  });
