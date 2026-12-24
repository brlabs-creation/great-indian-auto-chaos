import type { Metadata } from "next";
import Link from "next/link";
import { PlayLink } from "@/components/Track";
import { OwnCrew } from "@/components/OwnCrew";
import { Scene, Sign } from "@/components/Scene";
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
      <Scene art="landing">
        <Sign title="There is no leaderboard right now" lead="Challenge a crew you know instead. It is more fun anyway.">
          <PlayLink entry="leaderboard_off" className="btn btn-main w-full">
            Play now
          </PlayLink>
        </Sign>
      </Scene>
    );
  return (
    <Scene art="landing" place="leaderboard">
      <div className="relative w-full max-w-2xl px-4 py-6 landscape:pl-[5vw]">
        <div className="board p-5 sm:p-7">
          <h1 className="font-display text-4xl leading-none font-extrabold text-pink-deep lg:text-5xl">Top crews</h1>
          <p className="mt-2 text-ink-soft">Four friends, one finished run, one challenge. Roads differ, so tap a crew to race them on theirs.</p>
          <nav aria-label="Period" className="mt-4 flex gap-2.5">
            {RANGES.map(([d, label]) => (
              <Link key={d} href={`/leaderboard?days=${d}`} aria-current={d === days ? "page" : undefined} className={`btn px-4! ${d === days ? "btn-ink" : "bg-white!"}`}>
                {label}
              </Link>
            ))}
          </nav>
          {rows.length === 0 ? (
            <p className="mt-6 text-lg">No crews yet. Yours could be the first.</p>
          ) : (
            <ol className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-1.5">
              {rows.map((r, i) => (
                <OwnCrew key={r.challengeId} id={r.challengeId}>
                  <Link href={`/c/${r.challengeId}`} className="flex min-h-14 items-center gap-3 rounded-[inherit] px-3 py-1.5 hover:bg-white">
                    <span className={`grid size-10 shrink-0 place-content-center rounded-full font-display text-xl font-extrabold tabular-nums ${i < 3 ? "bg-marigold" : "bg-ink/10"}`}>{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-lg leading-tight font-semibold">{r.crewName}</span>
                      <span className="block text-sm leading-tight text-ink-soft">{seconds(r.durationMs)}</span>
                    </span>
                    <strong className="font-display text-2xl tabular-nums">{points(r.score)}</strong>
                  </Link>
                </OwnCrew>
              ))}
            </ol>
          )}
          <p className="mt-5 text-sm text-ink-soft">Our server plays every run itself and works out the score. Runs held up by autopilot, test runs and runs under review are left out.</p>
        </div>
      </div>
    </Scene>
  );
}
