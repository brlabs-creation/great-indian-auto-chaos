import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { PlayLink, TrackView } from "@/components/Track";
import { Page, Title } from "@/components/site";
import { onDay, points, seconds } from "@/lib/format";
import { funnyLine, loadCard } from "@/server/card";
import { bestAttempts, sameRules } from "@/server/challenges";
import { quietly, siteUrl } from "@/server/site";

type Props = { params: Promise<{ id: string }> };
const load = cache((id: string) => quietly(() => loadCard(id), "away" as const));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const card = await load(id);
  const robots = { index: false };
  if (!card || card === "away") return { title: "Challenge · The Great Indian Auto Chaos", robots };
  const title = `Can your crew beat ${card.challenge.crewName}?`;
  const description = `${points(card.challenge.score)} points on one shared road. Four friends, one auto.`;
  const images = [{ url: `/c/${id}/card`, width: 1200, height: 630, alt: `${card.challenge.crewName}: ${points(card.challenge.score)} points` }];
  return { metadataBase: new URL(await siteUrl()), title, description, robots, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images } };
}

const RESULT = { won: "won", lost: "lost", tied: "tied", void: "" } as const;

export default async function ChallengePage({ params }: Props) {
  const { id } = await params;
  const card = await load(id);
  if (!card || card === "away")
    return (
      <Page>
        <Title lead={card ? "Try the link again in a minute." : "The link may be cut off, or the challenge was taken down."}>{card ? "Challenges are not answering right now" : "No challenge here"}</Title>
        <PlayLink entry="challenge_missing" className="btn btn-main w-full sm:w-auto">
          Play anyway
        </PlayLink>
      </Page>
    );
  const { challenge: c } = card;
  const old = !sameRules(c);
  const over = c.status === "expired" || old;
  const tries = await quietly(() => bestAttempts(id), { count: 0, best: [] });
  return (
    <Page>
      <TrackView name="challenge_opened" props={{ challenge_id: id }} />
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <Title>{over ? `${c.crewName} set this one` : `Can your crew beat ${c.crewName}?`}</Title>
          <p className="font-display leading-none font-extrabold">
            <span className="text-[clamp(4.5rem,17vw,8.5rem)] tabular-nums">{points(c.score)}</span>
            <span className="ml-3 text-2xl">points in {seconds(c.durationMs)}</span>
          </p>
          <p className="mt-4 text-lg text-ink-soft">{funnyLine(card)}</p>
          {over ? (
            <div className="mt-7">
              <p className="rounded-xl bg-ink px-4 py-3 font-semibold text-white">{old ? "The game has been updated since, so new scores cannot be compared with this one." : `This challenge ended on ${onDay(c.expiresAt)}.`}</p>
              <PlayLink entry="challenge_over" className="btn btn-main mt-5 w-full sm:w-auto">
                Set your own score
              </PlayLink>
            </div>
          ) : (
            <PlayLink entry="challenge" href={`/play?challenge=${id}`} className="btn btn-main mt-7 w-full sm:w-auto sm:min-w-72">
              Beat this crew
            </PlayLink>
          )}
        </div>
        <div className="grid content-start gap-8">
          {!over && (
            <section aria-labelledby="rules">
              <h2 id="rules" className="font-display text-2xl leading-tight font-bold">
                How it works
              </h2>
              <ol className="mt-3 grid list-decimal gap-2.5 pl-6 marker:font-display marker:font-bold marker:text-pink-deep">
                <li>One of you makes a room and shares its code. You need four players.</li>
                <li>You get the same road, the same time and the same rules as {c.crewName}.</li>
                <li>Score more than {points(c.score)} to win. A tie does not beat them.</li>
                <li>If autopilot holds a seat for more than {c.maxAutopilotSeconds} seconds, the run does not count.</li>
                <li>Try as often as you like until {onDay(c.expiresAt)}.</li>
              </ol>
            </section>
          )}
          {tries.count > 0 && (
            <section aria-labelledby="tries">
              <h2 id="tries" className="font-display text-2xl leading-tight font-bold">
                {tries.count === 1 ? "One run so far" : `${tries.count} runs so far`}
              </h2>
              <ol className="mt-2">
                {tries.best.map((a, i) => (
                  <li key={i} className="flex items-baseline justify-between gap-4 border-b-2 border-dashed border-ink/20 py-2">
                    <span className="min-w-0 truncate font-semibold">{a.crewName}</span>
                    <span className="shrink-0 tabular-nums">
                      <strong className="font-display text-xl">{points(a.score)}</strong> {RESULT[a.outcome]}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <p className="text-sm text-ink-soft">
            Scores are worked out by our server, not by the players&apos; phones. <Link href="/privacy" className="font-semibold underline underline-offset-2">What we store</Link>
          </p>
        </div>
      </div>
    </Page>
  );
}
