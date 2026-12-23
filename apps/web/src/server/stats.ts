import "server-only";
import { db } from "./db";

export type Stats = { counts: Record<string, number>; activeCrews: number; completedChallenges: number; northStar: number | null; outcomes: Record<string, number>; devices: Record<string, number> };

/** The numbers in docs/ANALYTICS.md. A crew is a room, because the game keeps no player accounts. */
export async function readStats(days: number): Promise<Stats> {
  const { query } = await db();
  const since = "created_at > now() - make_interval(days => $1)";
  const [counts, crews, outcomes, devices] = await Promise.all([
    query<{ name: string; n: number }>(`select name, count(*)::int as n from analytics_events where ${since} group by name`, [days]),
    query<{ n: number }>(`select count(distinct props->>'room_id_hash')::int as n from analytics_events where name = 'match_completed' and ${since}`, [days]),
    query<{ k: string; n: number }>(`select props->>'outcome' as k, count(*)::int as n from analytics_events where name = 'challenge_completed' and ${since} group by 1`, [days]),
    query<{ k: string; n: number }>(`select coalesce(device, 'unknown') as k, count(*)::int as n from analytics_events where name = 'landing_view' and ${since} group by 1`, [days]),
  ]);
  const byName = Object.fromEntries(counts.map((r) => [r.name, r.n]));
  const completedChallenges = byName.challenge_completed ?? 0;
  const activeCrews = crews[0]?.n ?? 0;
  return {
    counts: byName,
    activeCrews,
    completedChallenges,
    northStar: activeCrews ? completedChallenges / activeCrews : null,
    outcomes: Object.fromEntries(outcomes.map((r) => [r.k, r.n])),
    devices: Object.fromEntries(devices.map((r) => [r.k, r.n])),
  };
}
