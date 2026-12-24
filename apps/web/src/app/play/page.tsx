import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isPlayable, type Challenge } from "@auto-chaos/shared";
import { GameApp } from "@/game/ui/GameApp";
import { UNLOCK_COOKIE, publicEvents, readUnlocks } from "@/server/campaign";
import { getChallenge, sameRules } from "@/server/challenges";
import { preview, quietly } from "@/server/site";

/** An invite says nothing about the room: no code, no names, and no claim about free seats, which would be out of date. It has no `og:url`, because some apps would then share that address without the room. */
export async function generateMetadata({ searchParams }: PageProps<"/play">): Promise<Metadata> {
  const invited = Boolean((await searchParams).room);
  return {
    title: "Play · The Great Indian Auto Chaos",
    ...(invited
      ? { robots: { index: false }, ...(await preview("Your crew is waiting", "Hop into the auto. Four friends, one steering wheel, one very wobbly jelly.")) }
      : await preview("The Great Indian Auto Chaos", "One auto. Four friends. Zero coordination. Play free in your browser.", "/play")),
  };
}

const text = (v: string | string[] | undefined) => (typeof v === "string" ? v : null);

export default async function PlayPage({ searchParams }: PageProps<"/play">) {
  const q = await searchParams;
  const room = text(q.room);
  let challenge: Challenge | null = null;
  const wanted = text(q.challenge);
  // An invite to a room comes first: the room already knows its challenge.
  if (wanted && !room) {
    challenge = await quietly(() => getChallenge(wanted), null);
    // The challenge page explains what is wrong with it.
    if (!challenge || !isPlayable(challenge) || !sameRules(challenge)) redirect(`/c/${encodeURIComponent(wanted)}`);
  }
  const slug = text(q.event);
  const event = slug ? (await quietly(publicEvents, null))?.find((e) => e.slug === slug && e.when === "live") : undefined;
  const unlocked = text(q.sky) ? readUnlocks((await cookies()).get(UNLOCK_COOKIE)?.value).find((e) => e === q.sky) : undefined;
  return (
    <GameApp
      road={text(q.road)?.toUpperCase() ?? null}
      place={challenge?.mapId ?? text(q.place)}
      invite={room?.toUpperCase().slice(0, 12) ?? null}
      dev={q.dev === "1"}
      challenge={challenge}
      campaign={event?.slug ?? ""}
      environment={event?.environment ?? unlocked ?? "day"}
      learn={q.learn === "1"}
    />
  );
}
