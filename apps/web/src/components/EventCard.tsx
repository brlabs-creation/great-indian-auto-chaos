import { PlayLink } from "./Track";
import type { PublicEvent } from "@/server/campaign";
import { atTime } from "@/lib/format";

const WHEN = { live: "On now", soon: "Coming up", past: "Finished" } as const;

export function DemoTag() {
  return <span className="rounded-md bg-ink px-2 py-0.5 text-sm font-bold text-white">Demo content</span>;
}

/** One campaign event. The admin preview uses the same component, so it shows exactly what will be published. */
export function EventCard({ event: e, preview = false }: { event: PublicEvent; preview?: boolean }) {
  return (
    <article className="overflow-hidden rounded-3xl bg-white md:grid md:grid-cols-[1.1fr_1fr]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={e.imageId ? `/api/campaign-image/${e.imageId}` : `/assets/images/${e.environment === "sunset" ? "event-sunset" : "hero-wide"}.webp`} alt="" width={1200} height={750} className="aspect-[8/5] w-full md:h-full bg-ink/10 object-cover" />
      <div className="flex flex-col items-start p-5 sm:p-7">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          <span className={e.when === "live" ? "text-teal" : "text-ink-soft"}>{WHEN[e.when]}</span>
          {e.demo && <DemoTag />}
        </p>
        <h2 className="mt-1 font-display text-3xl leading-none font-extrabold text-balance">{e.title}</h2>
        {e.place && <p className="mt-1.5 font-semibold">{e.place}</p>}
        {e.body && <p className="mt-3 text-lg leading-snug whitespace-pre-line text-ink-soft">{e.body}</p>}
        <p className="mt-3 text-sm font-semibold">{e.when === "soon" ? `Starts ${atTime(e.startsAt)}` : e.when === "live" ? `Until ${atTime(e.endsAt)}` : `Ended ${atTime(e.endsAt)}`}</p>
        {e.when === "live" &&
          (preview ? (
            <span className="btn btn-main mt-5 w-full opacity-60">Play this event</span>
          ) : (
            <PlayLink entry="campaign" href={`/play?event=${e.slug}`} className="btn btn-main mt-5 w-full">
              Play this event
            </PlayLink>
          ))}
      </div>
    </article>
  );
}
