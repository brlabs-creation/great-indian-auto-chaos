"use client";

import { Menu, Pause, Volume2, VolumeX } from "lucide-react";
import { memo } from "react";
import { director } from "../director";
import { useGame, type Hud as HudState } from "../store";
import { useOnline } from "../online/store";
import { CrewNotices } from "./NetStatus";
import { OBJECTIVE_COPY } from "./copy";

const time = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function JellyMeter({ hud }: { hud: HudState }) {
  const value = Math.round(hud.stability);
  const low = value < 30;
  const color = low ? "var(--color-danger)" : value < 60 ? "var(--color-marigold)" : "#3fae3a";
  return (
    <div className="flex items-center gap-2">
      <div role="meter" aria-label="Jelly stability" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} className="h-4 flex-1 overflow-hidden rounded-full bg-ink/20">
        <div className="h-full origin-left rounded-full transition-transform duration-150" style={{ transform: `scaleX(${value / 100})`, background: color }} />
      </div>
      <span className={`w-[4.6rem] text-sm font-bold whitespace-nowrap ${low ? "text-danger" : ""}`}>{low ? "Careful!" : `Jelly ${value}%`}</span>
    </div>
  );
}

/** Road signs shown only while the Navigator can still decide. */
function RoutePrompt({ fork, mine }: { fork: NonNullable<HudState["fork"]>; mine: boolean }) {
  const sign = (side: "left" | "right") => {
    const risky = fork.risky === side;
    const chosen = fork.choice === side;
    return (
      <div className={`flex-1 rounded-xl px-3 py-1.5 text-center text-white transition-opacity short:py-1 ${risky ? "bg-danger" : "bg-teal"} ${fork.choice && !chosen ? "opacity-45" : ""} ${chosen ? "outline-4 outline-white" : ""}`}>
        <span className="block font-display text-lg leading-tight font-extrabold short:text-base">
          {side === "left" ? "← " : ""}
          {risky ? "Risky" : "Safe"}
          {side === "right" ? " →" : ""}
        </span>
        <span className="block text-xs font-semibold">{risky ? "+150, more trouble" : "+75, quiet road"}</span>
      </div>
    );
  };
  return (
    <div className="anim-pop absolute top-[max(12px,env(safe-area-inset-top))] left-1/2 w-[min(23rem,42vw)] max-[740px]:landscape:w-[31vw] -translate-x-1/2 portrait:top-38 portrait:w-[min(23rem,92vw)]">
      <div className="flex gap-2">
        {sign("left")}
        {sign("right")}
      </div>
      <p className="chip mx-auto mt-1.5 w-fit text-sm">
        {fork.choice ? `Going ${fork.choice}` : mine ? `Choose a road: ${Math.max(0, fork.timeLeft).toFixed(0)}` : "Navigator is choosing"}
      </p>
    </div>
  );
}

const Corner = memo(function Corner({ muted, online }: { muted: boolean; online: boolean }) {
  return (
    <div className="pointer-events-auto flex gap-2 portrait:flex-col portrait:gap-3">
      <button type="button" className="btn px-3! text-sm!" aria-pressed={muted} onClick={() => director.set({ muted: !muted })}>
        {muted ? <VolumeX aria-hidden="true" className="size-5" /> : <Volume2 aria-hidden="true" className="size-5" />}
        <span className="max-[740px]:landscape:sr-only">{muted ? "Muted" : "Sound"}</span>
      </button>
      <button type="button" className="btn px-3! text-sm!" onClick={() => director.togglePause()}>
        {online ? <Menu aria-hidden="true" className="size-5" /> : <Pause aria-hidden="true" className="size-5" />}
        <span className="max-[740px]:landscape:sr-only">{online ? "Menu" : "Pause"}</span>
      </button>
    </div>
  );
});

export function Hud() {
  const hud = useGame((s) => s.hud);
  const mode = useGame((s) => s.mode);
  const muted = useGame((s) => s.muted);
  const toasts = useGame((s) => s.toasts);
  const online = useOnline((s) => s.link !== "off");
  const target = useOnline((s) => s.room?.challenge?.score);
  if (!hud) return null;
  const { objective: o } = hud;
  return (
    <>
      <div className="safe pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3">
        <div className="w-56 shrink-0 short:w-52">
          <div className="board rounded-2xl! px-3 pt-1.5 pb-2.5">
            <div className="flex items-baseline justify-between">
              <span className="font-display text-3xl leading-none font-extrabold tabular-nums">
                <span className="sr-only">Score </span>
                {hud.score.toLocaleString("en-IN")}
              </span>
              <span className={`font-display text-xl leading-none font-bold tabular-nums ${hud.secondsLeft <= 10 ? "text-danger" : "text-ink-soft"}`}>
                <span className="sr-only">Time left </span>
                {time(hud.secondsLeft)}
              </span>
            </div>
            <div className="mt-1.5">
              <JellyMeter hud={hud} />
            </div>
            <p className="mt-1 text-xs leading-tight font-semibold text-ink-soft">
              {o.complete ? "Crew goal done, +200" : `Crew goal: ${o.done}/${o.target} ${OBJECTIVE_COPY[o.kind]}`}
            </p>
            {target !== undefined && (
              <p className="mt-0.5 text-xs leading-tight font-bold text-pink-deep">{hud.score > target ? "You are ahead!" : `To beat: ${target.toLocaleString("en-IN")}`}</p>
            )}
            <div role="progressbar" aria-label="Distance to destination" aria-valuenow={Math.round(hud.progress * 100)} className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/15">
              <div className="h-full origin-left bg-pink transition-transform duration-150" style={{ transform: `scaleX(${hud.progress})` }} />
            </div>
          </div>
          {online && <CrewNotices />}
          <ul className="mt-2 grid gap-1">
            {toasts.map((t) => (
              <li key={t.id} className="anim-pop chip origin-left justify-self-start text-base">
                {t.text}
                {t.points !== 0 && <span className={t.points > 0 ? "text-[#ffe08a]" : "text-[#ffb3b7]"}>{` ${t.points > 0 ? "+" : "−"}${Math.abs(t.points)}`}</span>}
              </li>
            ))}
          </ul>
        </div>
        <Corner muted={muted} online={online} />
      </div>
      {hud.fork ? (
        <RoutePrompt fork={hud.fork} mine={mode === "navigator" || mode === "all"} />
      ) : (
        mode === "navigator" &&
        hud.nextSplit !== null && (
          // Says why the two road buttons are resting.
          <p className="chip absolute top-[max(12px,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 text-sm tabular-nums portrait:top-38">Split in {hud.nextSplit} m</p>
        )
      )}
    </>
  );
}
