import { ROLES } from "@auto-chaos/game-core";
import Link from "next/link";
import { LiveEvent } from "@/components/LiveEvent";
import { PlayLink, TrackView } from "@/components/Track";
import { Footer } from "@/components/site";
import { JellyIcon } from "@/game/ui/JellyIcon";
import { ROLE_COPY } from "@/game/ui/copy";
import { preview } from "@/server/site";

export const generateMetadata = () => preview("The Great Indian Auto Chaos", "One auto. Four friends. Zero coordination. Get to the dhaba with the jelly still on the roof.", "/");

export default function Home() {
  return (
    <main className="bg-cream">
      <TrackView name="landing_view" props={{}} />
      <section className="relative flex min-h-svh flex-col overflow-hidden bg-[#8fd8f7] portrait:justify-end landscape:justify-center">
        <picture>
          <source media="(orientation: portrait)" srcSet="/assets/images/hero-tall.webp" />
          <img src="/assets/images/hero-wide.webp" alt="A pink auto-rickshaw with a wobbling orange jelly on its roof and four jelly friends inside" fetchPriority="high" className="absolute inset-0 size-full object-cover object-[30%_60%] portrait:object-[50%_0%]" />
        </picture>
        <div className="relative w-full p-5 pb-8 landscape:ml-auto landscape:w-[50%] landscape:py-4 landscape:pr-[4vw] landscape:pl-2">
          <div className="board p-5 short:p-4 lg:p-8">
            <h1 className="font-display text-[clamp(2.1rem,4.6vw,4.5rem)] leading-[0.95] font-extrabold text-balance text-pink-deep short:text-3xl">The Great Indian Auto Chaos</h1>
            <p className="mt-2 text-xl font-semibold short:mt-1 short:text-base lg:mt-4 lg:text-2xl">One auto. Four friends. Zero coordination.</p>
            <p className="mt-1.5 text-lg leading-snug text-pretty text-ink-soft short:text-sm">Get to the dhaba with the jelly still on the roof.</p>
            <PlayLink entry="hero" className="btn btn-main mt-4 w-full short:mt-3 short:min-h-12 lg:mt-6">
              Play with friends
            </PlayLink>
            <p className="mt-3 text-center text-sm text-ink-soft short:mt-2">Free, in your browser. A run takes about 75 seconds.</p>
          </div>
        </div>
      </section>
      <LiveEvent />

      <section className="mx-auto max-w-6xl px-5 py-14 lg:py-20">
        <h2 className="font-display text-4xl leading-none font-extrabold lg:text-5xl">Everyone gets one job</h2>
        <p className="mt-3 max-w-2xl text-lg text-ink-soft">
          Reach the dhaba with the roof jelly still on the roof. Take one seat and let autopilot cover the rest, or share one screen and blame each other.
        </p>
        <ul className="mt-8 grid gap-x-10 gap-y-7 sm:grid-cols-2">
          {ROLES.map((role) => (
            <li key={role} className="flex items-center gap-4">
              <JellyIcon role={role} className="size-20" />
              <div>
                <h3 className="font-display text-2xl leading-tight font-bold">{ROLE_COPY[role].name}</h3>
                <p className="text-ink-soft">{ROLE_COPY[role].job}</p>
              </div>
            </li>
          ))}
        </ul>
        <Link href="/play?learn=1" className="btn btn-ink mt-9 w-full sm:w-auto">
          Learn the controls
        </Link>
      </section>

      <section className="bg-marigold">
        <div className="mx-auto grid max-w-6xl items-center gap-x-12 gap-y-6 px-5 py-14 lg:grid-cols-[1.2fr_1fr] lg:py-20">
          <div>
            <h2 className="font-display text-4xl leading-none font-extrabold text-balance lg:text-5xl">Then send your score to another crew</h2>
            <p className="mt-3 max-w-xl text-lg">After a run with all four of you, make a challenge link. The other crew gets the same road and the same rules, so there are no excuses.</p>
          </div>
          <PlayLink entry="challenge_section" className="btn btn-ink w-full">
            Get your crew
          </PlayLink>
        </div>
      </section>
      <Footer />
    </main>
  );
}
