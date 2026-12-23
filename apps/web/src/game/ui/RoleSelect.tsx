"use client";

import { ROLES } from "@auto-chaos/game-core";
import { useState } from "react";
import { audio } from "../audio/engine";
import { director } from "../director";
import { useGame, type SeatMode } from "../store";
import { JellyIcon } from "./JellyIcon";
import { ROLE_COPY } from "./copy";

/** Phones start in fullscreen landscape where the browser allows it. iPhones refuse, and get the rotate prompt. */
async function goLandscape() {
  if (!matchMedia("(pointer: coarse)").matches) return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    await (screen.orientation as ScreenOrientation & { lock?(o: string): Promise<void> }).lock?.("landscape");
  } catch {}
}

export function RoleSelect({ dev }: { dev: boolean }) {
  const [mode, setMode] = useState<SeatMode>(() => useGame.getState().mode);
  const best = useGame((s) => s.best);
  const choose = (m: SeatMode) => {
    audio.unlock();
    audio.tap();
    setMode(m);
  };
  const option = (m: SeatMode, name: string, detail: string, icon: React.ReactNode, color: string) => (
    <label
      key={m}
      className="flex cursor-pointer items-center gap-3 rounded-2xl border-3 border-transparent bg-white/70 p-2.5 transition-colors has-checked:border-(--role) has-checked:bg-white has-focus-visible:outline-4 has-focus-visible:outline-marigold short:gap-2 short:p-1.5"
      style={{ "--role": color } as React.CSSProperties}
    >
      <input type="radio" name="seat" className="sr-only" checked={mode === m} onChange={() => choose(m)} />
      {icon}
      <span className="min-w-0">
        <span className="block font-display text-lg leading-tight font-bold short:text-base">{name}</span>
        <span className="block text-sm leading-snug text-ink-soft short:text-xs">{detail}</span>
      </span>
    </label>
  );

  return (
    <div className="safe absolute inset-0 flex items-end justify-center landscape:items-center landscape:justify-end lg:pr-12!">
      <form
        className="board anim-rise max-h-full w-full max-w-md overflow-y-auto p-5 short:p-3 landscape:w-[54%]"
        onSubmit={(e) => {
          e.preventDefault();
          void goLandscape();
          director.start(mode);
        }}
      >
        <h1 className="font-display text-[2rem] leading-none font-extrabold text-pink-deep short:text-2xl">Pick your seat</h1>
        <p className="mt-1 mb-3 text-ink-soft short:mb-2 short:text-sm">Autopilot takes the seats you leave empty.</p>
        <fieldset className="grid gap-2 short:grid-cols-2 short:gap-1.5">
          <legend className="sr-only">Seat</legend>
          {ROLES.map((r) => option(r, ROLE_COPY[r].name, ROLE_COPY[r].job, <JellyIcon role={r} className="size-12 short:size-9" />, ROLE_COPY[r].color))}
          <div className="short:col-span-2">
            {option("all", "All four seats", "Total chaos: one keyboard, or friends sharing one screen.", <span className="grid size-12 shrink-0 grid-cols-2 short:size-9">{ROLES.map((r) => <JellyIcon key={r} role={r} className="size-6 short:size-4.5" />)}</span>, "var(--color-pink)")}
          </div>
          {dev && <div className="short:col-span-2">{option("watch", "Watch", "Developer: autopilot plays every seat.", <span className="size-12 shrink-0 rounded-full bg-ink short:size-9" />, "var(--color-ink)")}</div>}
        </fieldset>
        <button type="submit" className="btn btn-main mt-4 w-full short:mt-2 short:min-h-12">
          Start the auto
        </button>
        {best > 0 && <p className="mt-3 text-center text-sm font-semibold text-ink-soft short:mt-2">Your best score: {best.toLocaleString("en-IN")}</p>}
      </form>
    </div>
  );
}
