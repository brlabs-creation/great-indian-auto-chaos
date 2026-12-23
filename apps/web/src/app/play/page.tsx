import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isPlayable, type Challenge } from "@auto-chaos/shared";
import { GameApp } from "@/game/ui/GameApp";
import { UNLOCK_COOKIE, publicEvents, readUnlocks } from "@/server/campaign";
import { getChallenge, sameRules } from "@/server/challenges";
import { quietly } from "@/server/site";

export const metadata: Metadata = { title: "Play · The Great Indian Auto Chaos" };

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
      invite={room?.toUpperCase().slice(0, 12) ?? null}
      dev={q.dev === "1"}
      challenge={challenge}
      campaign={event?.slug ?? ""}
      environment={event?.environment ?? unlocked ?? "day"}
      learn={q.learn === "1"}
    />
  );
}
