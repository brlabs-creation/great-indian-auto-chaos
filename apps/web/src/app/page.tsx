import { ROLES } from "@auto-chaos/game-core";
import Link from "next/link";
import { JellyIcon } from "@/game/ui/JellyIcon";
import { ROLE_COPY } from "@/game/ui/copy";

export default function Home() {
  return (
    <main className="bg-cream">
      <section className="relative flex min-h-svh flex-col overflow-hidden bg-[#8fd8f7] portrait:justify-start landscape:justify-center">
        <picture>
          <source media="(orientation: portrait)" srcSet="/assets/images/hero-tall.webp" />
          {/* eslint-disable-next-line @next/next/no-img-element -- art-directed crop per orientation, already compressed */}
          <img src="/assets/images/hero-wide.webp" alt="A pink auto-rickshaw with a wobbling orange jelly on its roof and four jelly friends inside" fetchPriority="high" className="absolute inset-0 size-full object-cover object-[30%_60%] portrait:object-bottom" />
        </picture>
        <div className="relative w-full p-5 pt-8 landscape:ml-auto landscape:w-[50%] landscape:py-4 landscape:pr-[4vw] landscape:pl-2">
          <div className="board p-5 short:p-4 lg:p-8">
            <h1 className="font-display text-[clamp(2.1rem,4.6vw,4.5rem)] leading-[0.95] font-extrabold text-pink-deep short:text-3xl">The Great Indian Auto Chaos</h1>
            <p className="mt-2 text-xl font-semibold short:mt-1 short:text-base lg:mt-4 lg:text-2xl">One auto. Four friends. Zero coordination.</p>
            <Link href="/play" className="btn btn-main mt-4 w-full short:mt-3 short:min-h-12 lg:mt-6">
              Play now
            </Link>
            <p className="mt-3 text-center text-sm text-ink-soft short:mt-2">Free, in your browser. A run takes about 75 seconds.</p>
          </div>
        </div>
      </section>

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
      </section>
      <footer className="bg-ink px-5 py-6 text-center text-sm text-white/85">A concept game by BR Labs, with original art. Not an official product of any brand.</footer>
    </main>
  );
}
