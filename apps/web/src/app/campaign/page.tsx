import type { Metadata } from "next";
import { cookies } from "next/headers";
import { EventCard } from "@/components/EventCard";
import { PlayLink } from "@/components/Track";
import { Page, Title } from "@/components/site";
import { ROUTE } from "@/config/route";
import { UNLOCK_COOKIE, publicEvents, readUnlocks } from "@/server/campaign";
import { quietly } from "@/server/site";

export const metadata: Metadata = { title: "On the road · The Great Indian Auto Chaos" };

const STOP = { done: "Visited", now: "Here now", next: "Coming up" } as const;

export default async function CampaignPage({ searchParams }: PageProps<"/campaign">) {
  const { code } = await searchParams;
  const events = await quietly(publicEvents, null);
  const unlocks = readUnlocks((await cookies()).get(UNLOCK_COOKIE)?.value);
  if (!events)
    return (
      <Page>
        <Title lead="There is no event running. The auto itself is always open.">Nothing on the road right now</Title>
        <PlayLink entry="campaign_off" className="btn btn-main w-full sm:w-auto">
          Play now
        </PlayLink>
      </Page>
    );
  const scanned = typeof code === "string" ? events.find((e) => e.slug === code) : undefined;
  const now = events.filter((e) => e.when === "live");
  const rest = [...events.filter((e) => e.when === "soon"), ...events.filter((e) => e.when === "past").reverse()];
  return (
    <Page>
      {typeof code === "string" && (
        <p role="status" className={`mb-7 rounded-xl px-4 py-3 font-semibold text-white ${scanned ? "bg-teal" : "bg-ink"}`}>
          {scanned ? `Code accepted. ${scanned.environment === "sunset" ? "You have unlocked the sunset road." : `Welcome to ${scanned.title}.`}` : code === "busy" ? "Too many codes at once. Wait a minute, then scan again." : "That code does not work. It may be old, or its event is not on right now."}
        </p>
      )}
      <Title lead={events.length ? undefined : "Events will show up here when they are announced."}>{now.length ? "On the road now" : events.length ? "On the road soon" : "No events yet"}</Title>
      <div className="grid gap-6">
        {[...now, ...rest].map((e) => (
          <EventCard key={e.id} event={e} />
        ))}
      </div>
      <div className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-2">
        <section aria-labelledby="route">
          <h2 id="route" className="font-display text-2xl leading-tight font-bold">
            The route
          </h2>
          {ROUTE.length ? (
            <ol className="mt-3">
              {ROUTE.map((s) => (
                <li key={s.city} className="flex justify-between border-b-2 border-dashed border-ink/20 py-2.5">
                  <span className="font-semibold">{s.city}</span>
                  <span className={s.status === "now" ? "font-bold text-teal" : "text-ink-soft"}>{STOP[s.status]}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 text-ink-soft">The stops will be listed once they are confirmed.</p>
          )}
        </section>
        <section aria-labelledby="codes">
          <h2 id="codes" className="font-display text-2xl leading-tight font-bold">
            Found a QR code?
          </h2>
          <p className="mt-2 text-ink-soft">Point your phone&apos;s camera at it and open the link. It can unlock a new look for the road. It never changes scores, and it does not ask where you are.</p>
          {unlocks.includes("sunset") && (
            <PlayLink entry="unlock" href="/play?sky=sunset" className="btn mt-4 w-full sm:w-auto">
              Play the sunset road
            </PlayLink>
          )}
        </section>
      </div>
    </Page>
  );
}
