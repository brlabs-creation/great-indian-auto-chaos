import "server-only";
import { audit, type Admin } from "./admin";
import { db } from "./db";

export type AdminChallenge = { id: string; matchId: string; crewName: string; score: number; status: string; createdAt: Date; expiresAt: Date; attempts: number; flagged: boolean };

export async function recentChallenges(): Promise<AdminChallenge[]> {
  return (await db()).query<AdminChallenge>(
    `select c.id, c.source_match_id as "matchId", c.crew_name as "crewName", c.score, c.status, c.created_at as "createdAt", c.expires_at as "expiresAt", m.flagged,
       (select count(*)::int from challenge_attempts a where a.challenge_id = c.id) as attempts
     from challenges c join game_matches m on m.id = c.source_match_id order by c.created_at desc limit 50`,
  );
}

/** Takes a challenge off every public page. The link then says it does not exist. */
export async function cancelChallenge(admin: Admin, id: string) {
  await (await db()).tx(async (query) => {
    const [before] = await query<{ status: string }>("select status from challenges where id = $1 for update", [id]);
    if (!before || before.status === "cancelled") return;
    await query("update challenges set status = 'cancelled' where id = $1", [id]);
    await audit(query, admin, "cancel", "challenge", id, { status: before.status }, { status: "cancelled" });
  });
}

export async function flagMatch(admin: Admin, matchId: string, flagged: boolean) {
  await (await db()).tx(async (query) => {
    const rows = await query("update game_matches set flagged = $2 where id = $1 and flagged <> $2 returning id", [matchId, flagged]);
    if (rows.length) await audit(query, admin, flagged ? "flag" : "unflag", "match", matchId, { flagged: !flagged }, { flagged });
  });
}

export type AuditRow = { id: string; admin: string; action: string; type: string; entity: string; at: Date };
export async function auditLog(): Promise<AuditRow[]> {
  return (await db()).query<AuditRow>(`select id::text, admin_name as admin, action, entity_type as type, entity_id as entity, created_at as at from admin_audit_log order by id desc limit 40`);
}
