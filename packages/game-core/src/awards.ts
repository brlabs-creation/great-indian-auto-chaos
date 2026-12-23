import type { Role, RunResult } from "./types";

export type Award = { role: Role; title: string; detail: string };

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** One award per role, so everybody has something to brag about or to be blamed for. */
export function crewAwards(r: RunResult): Award[] {
  const s = r.stats;
  const crashes = s.majorHits + s.minorHits;
  return [
    { role: "driver", title: "Best Driver", detail: crashes === 0 ? "Not a single scratch" : `${count(crashes, "bump")}. We don't talk about it` },
    {
      role: "navigator",
      title: "Best Navigator",
      detail: s.riskyRoutes > 0 ? `${count(s.riskyRoutes, "risky shortcut")} survived` : s.pings > 0 ? `${count(s.pings, "hazard")} called out` : "Admired the view",
    },
    { role: "jelly_master", title: "Jelly Hero", detail: r.reason === "jelly_ejected" ? "The jelly has left the auto" : `${count(s.perfectBounces, "perfect bounce")}, ${r.stability}% jelly left` },
    { role: "chaos_manager", title: "Most Chaotic Teammate", detail: s.turboHits > 0 ? `${count(s.turboHits, "crash", "crashes")} on turbo` : `${count(s.abilitiesUsed, "power-up")} fired` },
  ];
}
