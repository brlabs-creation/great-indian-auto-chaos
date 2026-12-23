import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { crewAwards, type RunResult } from "@auto-chaos/game-core";
import type { Challenge } from "@auto-chaos/shared";
import { ImageResponse } from "next/og";
import { renderSVG } from "uqr";
import { points, seconds } from "@/lib/format";
import { getChallenge } from "./challenges";
import { db } from "./db";

export type Card = { challenge: Challenge; result: RunResult; beaten: { crewName: string; by: number } | null };

/** Everything on the card comes from the stored server result. Player nicknames are never stored, so none can appear. */
export async function loadCard(id: string): Promise<Card | null> {
  const challenge = await getChallenge(id);
  if (!challenge || challenge.status === "cancelled") return null;
  const { query } = await db();
  const [row] = await query<{ result: RunResult; beat_name: string | null; beat_by: number | null }>(
    `select m.record->'result' as result, o.crew_name as beat_name, a.score_delta as beat_by
       from challenges c join game_matches m on m.id = c.source_match_id
       left join challenge_attempts a on a.rival_match_id = m.id and a.outcome = 'won'
       left join challenges o on o.id = a.challenge_id and o.status <> 'cancelled'
      where c.id = $1`,
    [id],
  );
  if (!row) return null;
  return { challenge, result: row.result, beaten: row.beat_name && row.beat_by ? { crewName: row.beat_name, by: row.beat_by } : null };
}

/** One friendly line about the run. It teases the auto and the jelly, never the players. */
export function funnyLine({ result, beaten }: Pick<Card, "result" | "beaten">): string {
  const s = result.stats;
  if (beaten) return "The jelly would like a rematch. The auto would not.";
  if (result.reason === "jelly_ejected") return "The jelly got off early. It had other plans.";
  if (result.reason === "time_up") return "They took the scenic route. All of it.";
  if (s.majorHits + s.minorHits === 0) return "Not one bump. The potholes are offended.";
  if (result.stability < 30) return "The jelly arrived. Technically.";
  if (s.majorHits + s.minorHits > 6) return "They found every pothole, so you don't have to.";
  return "Four friends, one steering wheel, many opinions.";
}

/** The card's font has Latin letters only. A name in another script is left off rather than drawn as empty boxes. */
export const printable = (name: string) => (/^[\p{Script=Latin}\p{Mark}\d\s'’.,!&()\-+#*]+$/u.test(name) ? name : "A rival crew");

const font = (weight: 600 | 800) => readFile(join(process.cwd(), `src/server/fonts/baloo-2-latin-${weight}-normal.woff`));

const BLOB = "M32 4c5 0 7 13 11 16s17 1 18 6-11 10-12 15 5 15 1 18-13-6-18-6-14 9-18 6 2-13 1-18S2 31 3 26s14-3 18-6S27 4 32 4Z";
const COLORS: Record<string, string> = { driver: "#21b8f5", navigator: "#6fd32f", jelly_master: "#9a5cff", chaos_manager: "#ff6a1f" };
const svg = (code: string) => `data:image/svg+xml;base64,${Buffer.from(code).toString("base64")}`;
const face = (color: string) =>
  svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="${BLOB}" fill="${color}"/><circle cx="24" cy="34" r="6" fill="#fff"/><circle cx="40" cy="34" r="6" fill="#fff"/><circle cx="25" cy="35" r="3" fill="#241547"/><circle cx="39" cy="35" r="3" fill="#241547"/><path d="M27 45q5 5 10 0" stroke="#241547" stroke-width="2.6" fill="none"/></svg>`);

export async function drawCard(card: Card, url: string, headers: Record<string, string>): Promise<Response> {
  const { challenge, result, beaten } = card;
  const name = printable(challenge.crewName);
  const top = beaten ? `Beat ${printable(beaten.crewName)} by ${points(beaten.by)}` : result.reason === "destination" ? "Reached the dhaba with" : "Scored";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#ffb21a", color: "#241547", fontFamily: "Baloo", padding: 34 }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#fff4df", borderRadius: 34, padding: "30px 40px 26px" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: name.length > 14 ? 58 : 74, fontWeight: 800, lineHeight: 1, color: "#c2145c" }}>{name}</div>
            <div style={{ fontSize: 30, fontWeight: 600, marginTop: 6 }}>{top}</div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <div style={{ fontSize: 150, fontWeight: 800, lineHeight: 0.85 }}>{points(challenge.score)}</div>
            <div style={{ display: "flex", flexDirection: "column", marginLeft: 22, marginBottom: 4, fontSize: 28, fontWeight: 600, lineHeight: 1.1 }}>
              <span>points</span>
              <span>{`in ${seconds(challenge.durationMs)}`}</span>
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap" }}>
            {crewAwards(result).map((a) => (
              <div key={a.role} style={{ display: "flex", alignItems: "center", width: "50%", fontSize: 25, fontWeight: 600, marginTop: 6 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt="" src={face(COLORS[a.role]!)} width={44} height={44} style={{ marginRight: 12 }} />
                {a.title}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 26, fontWeight: 600, color: "#4b3b73" }}>{funnyLine(card)}</div>
        </div>
        <div style={{ width: 300, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", paddingLeft: 30 }}>
          <div style={{ fontSize: 40, fontWeight: 800, lineHeight: 1, textAlign: "center" }}>Can your crew beat it?</div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" src={svg(renderSVG(url, { border: 2, ecc: "M" }))} width={256} height={256} style={{ borderRadius: 18 }} />
          <div style={{ fontSize: 25, fontWeight: 800, lineHeight: 1.05, textAlign: "center" }}>The Great Indian Auto Chaos</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers, fonts: [{ name: "Baloo", data: await font(600), weight: 600 }, { name: "Baloo", data: await font(800), weight: 800 }] },
  );
}
