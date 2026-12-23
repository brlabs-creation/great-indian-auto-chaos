import type { Metadata } from "next";
import Link from "next/link";
import { PlayLink } from "@/components/Track";
import { Page, Title } from "@/components/site";
import { points, seconds } from "@/lib/format";
import { readSwitches } from "@/server/campaign";
import { leaderboard } from "@/server/challenges";
import { quietly } from "@/server/site";

export const metadata: Metadata = { title: "Top crews · The Great Indian Auto Chaos", robots: { index: false } };

const RANGES = [
  [7, "This week"],
  [30, "30 days"],
] as const;

export default async function LeaderboardPage({ searchParams }: PageProps<"/leaderboard">) {
  const days = (await searchParams).days === "30" ? 30 : 7;
  const rows = await quietly(async () => ((await readSwitches()).leaderboard_enabled ? leaderboard(days) : null), null);
  if (!rows)
    return (
      <Page>
        <Title lead="Challenge a crew you know instead. It is more fun anyway.">There is no leaderboard right now</Title>
        <PlayLink entry="leaderboard_off" className="btn btn-main w-full sm:w-auto">
          Play now
        </PlayLink>
      </Page>
    );
  return (
    <Page>
      <Title lead="Crews that finished a run with all four players and made a challenge from it. Roads differ, so tap a crew to race them on theirs.">Top crews</Title>
      <nav aria-label="Period" className="flex gap-2">
        {RANGES.map(([d, label]) => (
          <Link key={d} href={`/leaderboard?days=${d}`} aria-current={d === days ? "page" : undefined} className={`btn px-4! ${d === days ? "btn-ink" : "bg-white!"}`}>
            {label}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <p className="mt-8 text-lg">No crews yet. Yours could be the first.</p>
      ) : (
        <ol className="mt-6">
          {rows.map((r, i) => (
            <li key={r.challengeId}>
              <Link href={`/c/${r.challengeId}`} className="flex min-h-14 items-center gap-4 border-b-2 border-dashed border-ink/20 py-2 hover:bg-white">
                <span className="w-9 shrink-0 text-right font-display text-2xl font-extrabold text-pink-deep tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-lg font-semibold">{r.crewName}</span>
                <span className="hidden text-ink-soft sm:block">{seconds(r.durationMs)}</span>
                <strong className="font-display text-2xl tabular-nums">{points(r.score)}</strong>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-6 text-sm text-ink-soft">Our server plays every run itself and works out the score. Runs held up by autopilot, test runs and runs under review are left out.</p>
    </Page>
  );
}
