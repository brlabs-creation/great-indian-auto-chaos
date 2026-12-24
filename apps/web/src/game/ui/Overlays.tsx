"use client";

import { crewAwards, type RunResult } from "@auto-chaos/game-core";
import { NET, type ResultStatus, type Verdict, type VoidReason } from "@auto-chaos/shared";
import { Check, Link as LinkIcon, RotateCw, Smartphone, Swords } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { director } from "../director";
import { useGame, type Fault, type Quality, type Steering } from "../store";
import { online } from "../online/client";
import { me, useOnline } from "../online/store";
import { JellyIcon } from "./JellyIcon";
import { SharePanel } from "./SharePanel";
import { ROLE_COPY } from "./copy";
import { ACTION_ERROR } from "./netCopy";

/** Shown when someone is ready to play before the 3D scene is. The bar counts parts that have really arrived. */
export function Loading() {
  const loaded = useGame((s) => s.loaded);
  return (
    <div className="absolute inset-0 grid place-content-center justify-items-center gap-5 bg-ink/85 p-6 text-center text-white" role="status">
      <div className="flex gap-2">
        {(["driver", "navigator", "jelly_master", "chaos_manager"] as const).map((r, i) => (
          <span key={r} className="motion-safe:animate-bounce" style={{ animationDelay: `${i * 120}ms` }}>
            <JellyIcon role={r} />
          </span>
        ))}
      </div>
      <p className="font-display text-2xl font-bold">Loading the auto…</p>
      <div role="progressbar" aria-label="Loading" aria-valuenow={Math.round(loaded * 100)} className="h-3 w-56 overflow-hidden rounded-full bg-white/25">
        <div className="h-full origin-left bg-marigold transition-transform duration-200" style={{ transform: `scaleX(${loaded})` }} />
      </div>
    </div>
  );
}

export function Countdown() {
  const n = useGame((s) => s.countdown);
  const mode = useGame((s) => s.mode);
  const role = mode === "all" || mode === "watch" ? null : ROLE_COPY[mode];
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[24%] grid justify-items-center gap-2 px-4 text-center short:top-3 short:gap-0">
      <span key={n} className="anim-pop on-scene font-display text-9xl leading-none font-extrabold short:text-8xl">
        {n > 0 ? n : "Chalo!"}
      </span>
      {role && (
        <p className="board rounded-2xl! px-4 py-2 font-semibold short:order-first short:max-w-[24rem] short:text-sm">
          <strong className="font-display">{role.name}:</strong> {role.job}
          <span className="hidden text-ink-soft pointer-fine:block">{role.keys}</span>
        </p>
      )}
    </div>
  );
}

function Panel({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div className={`safe absolute inset-0 flex items-center justify-center ${wide ? "portrait:items-end landscape:justify-end lg:pr-12!" : "bg-ink/45"}`}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-label={label} className={`board anim-rise max-h-full w-full overflow-y-auto p-5 outline-none short:p-3.5 ${wide ? "max-w-lg scroll-pt-24 landscape:w-[60%] short:scroll-pt-16" : "max-w-sm"}`}>
        {children}
      </div>
    </div>
  );
}

export function PauseMenu() {
  const { muted, volume, calm, quality, steering } = useGame();
  const live = useOnline((s) => s.link !== "off");
  return (
    <Panel label={live ? "Menu" : "Paused"}>
      <h2 className="font-display text-3xl leading-none font-extrabold text-pink-deep">{live ? "The auto is still moving" : "Chai break"}</h2>
      <p className="mt-1 text-ink-soft">{live ? "Your crew needs you. An online run cannot be paused." : "The run is paused."}</p>
      <div className="mt-3 grid gap-2.5 short:grid-cols-2">
        <button type="button" className="btn btn-main short:min-h-12" onClick={() => (live ? director.togglePause() : director.resume())}>
          {live ? "Back to the auto" : "Keep going"}
        </button>
        <button type="button" className="btn btn-ink" onClick={() => (live ? director.leaveRoom() : director.toSeats())}>
          {live ? "Leave the crew" : "Change seats"}
        </button>
      </div>
      <div className="mt-4 grid gap-1 font-semibold short:mt-3">
        <label className="flex min-h-11 items-center justify-between gap-4">
          Volume
          <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : volume} className="w-40 accent-pink-deep" onChange={(e) => director.set({ volume: Number(e.target.value), muted: Number(e.target.value) === 0 })} />
        </label>
        <label className="flex min-h-11 items-center justify-between gap-4">
          Less motion
          <input type="checkbox" checked={calm} className="size-6 accent-pink-deep" onChange={(e) => director.set({ calm: e.target.checked })} />
        </label>
        <label className="flex min-h-11 items-center justify-between gap-4">
          Steering
          <select value={steering} className="min-h-11 rounded-lg bg-white px-3" onChange={(e) => director.set({ steering: e.target.value as Steering })}>
            <option value="slide">Slide pad</option>
            <option value="buttons">Left and Right</option>
          </select>
        </label>
        <label className="flex min-h-11 items-center justify-between gap-4">
          Graphics
          <select value={quality} className="min-h-11 rounded-lg bg-white px-3" onChange={(e) => director.set({ quality: e.target.value as Quality })}>
            <option value="auto">Automatic</option>
            <option value="high">Best looking</option>
            <option value="medium">Balanced</option>
            <option value="low">Fastest</option>
          </select>
        </label>
      </div>
    </Panel>
  );
}

const HEADLINE: Record<RunResult["reason"], [string, string]> = {
  destination: ["Pahunch gaye!", "You reached the dhaba."],
  jelly_ejected: ["Jelly overboard!", "It could not hold on any longer."],
  time_up: ["Out of time!", "The dhaba has closed for the night."],
};

const n = (value: number) => value.toLocaleString("en-IN");

const VOID_REASON: Record<VoidReason, string> = {
  expired: "The challenge had already ended when this run started.",
  cancelled: "The challenge was taken down.",
  rules_changed: "The game was updated in between.",
  wrong_road: "This was a different road.",
  autopilot: "Autopilot held a seat for too long. All four seats need a person.",
  same_match: "This is the run you are trying to beat.",
};

/** How this run compares, as decided by the server. */
function Versus({ versus }: { versus: NonNullable<Verdict["versus"]> }) {
  const { outcome, crewName, score, scoreDelta, why } = versus;
  const gap = n(Math.abs(scoreDelta));
  const [title, text] = {
    won: [`You beat ${crewName}!`, `${gap} points more than their ${n(score)}.`],
    lost: [`${crewName} still leads`, `${gap} short of their ${n(score)}. Same road, one more go?`],
    tied: [`Dead level with ${crewName}`, `You both have ${n(score)}. A tie does not beat them.`],
    void: ["This run does not count", why ? VOID_REASON[why] : ""],
  }[outcome] as [string, string];
  return (
    <div className={`mt-3 rounded-xl px-3 py-2 text-white short:mt-2 short:py-1.5 ${outcome === "won" ? "bg-teal" : outcome === "void" ? "bg-ink-soft" : "bg-ink"}`} data-outcome={outcome}>
      <p className="font-display text-xl leading-tight font-extrabold short:text-lg">{title}</p>
      <p className="text-sm leading-snug">{text}</p>
    </div>
  );
}

/** Turns this result into a link. Nothing is shared until someone presses a button. */
function Challenge() {
  const room = useOnline((s) => s.room);
  const actionError = useOnline((s) => s.actionError);
  const [busy, setBusy] = useState(false);
  if (!room?.saved) return null;
  if (room.madeChallenge) return <SharePanel id={room.madeChallenge} crewName={room.crewName} type={resultType(room.saved)} />;
  const { saved } = room;
  if (saved.state === "saving")
    return (
      <p role="status" className="mt-3 text-center text-sm font-semibold text-ink-soft">
        Saving your score…
      </p>
    );
  if (saved.validation !== "valid")
    return <p className="mt-3 text-center text-sm font-semibold text-ink-soft">{ACTION_ERROR.not_counted}</p>;
  return (
    <div className="mt-3 short:mt-2">
      <button
        type="button"
        className="btn btn-main w-full short:min-h-12"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await online.ask("make_challenge");
          setBusy(false);
        }}
      >
        <Swords aria-hidden="true" className="size-6" />
        {busy ? "Making the link…" : "Challenge another crew"}
      </button>
      {actionError && (
        <p role="alert" className="mt-2.5 rounded-xl bg-danger px-3 py-1.5 font-semibold text-white">
          {ACTION_ERROR[actionError]}
        </p>
      )}
    </div>
  );
}
const resultType = (saved: ResultStatus) => {
  const outcome = saved.state === "saved" ? saved.versus?.outcome : undefined;
  return outcome && outcome !== "void" ? outcome : "first";
};

/** Online, another run needs everyone who is still here. */
function CrewAgain() {
  const room = useOnline((s) => s.room);
  const here = room?.crew.filter((p) => p.status !== "gone") ?? [];
  const agreed = here.filter((p) => p.ready).length;
  const mine = me(room)?.ready ?? false;
  return (
    <div className="mt-4 grid grid-cols-2 gap-2.5 short:mt-2.5">
      <button type="button" className="btn btn-ink" disabled={mine} onClick={() => void online.ask("again")}>
        {mine ? <Check aria-hidden="true" className="size-6" /> : null}
        {mine ? "You are in" : "Go again"}
      </button>
      <button type="button" className="btn bg-white!" onClick={() => director.leaveRoom()}>
        Leave the crew
      </button>
      <p className="col-span-2 text-center text-sm font-semibold text-ink-soft" role="status">
        {agreed} of {here.length} want {room?.challenge ? "another try" : "another road"}.{here.length < NET.crewSize && !room?.autofill && " You will need a new friend for the empty seat, or autopilot."}
      </p>
    </div>
  );
}

export function Results({ result }: { result: RunResult }) {
  const live = useOnline((s) => s.link !== "off");
  const crew = useOnline((s) => s.room?.crew);
  const names: Partial<Record<string, string>> = Object.fromEntries(crew?.map((p) => [p.role, p.name]) ?? []);
  const saved = useOnline((s) => s.room?.saved);
  const versus = saved?.state === "saved" ? saved.versus : null;
  const newBest = useGame((s) => s.newBest);
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
  const [title, line] = HEADLINE[result.reason];
  const s = result.stats;
  const facts: [string, string | number][] = [
    ["Time", `${(result.durationMs / 1000).toFixed(0)} s`],
    ["Drops", s.drops],
    ["Bumps", s.majorHits + s.minorHits],
    ["Jelly left", `${result.stability}%`],
  ];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${location.origin}/play?road=${result.seed}`);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  };
  return (
    <Panel label="Results" wide>
      {/* Stays in place while the rest scrolls, so the outcome and the score are always in sight. */}
      <div className="sticky -top-5 z-10 -mx-5 -mt-5 flex items-end justify-between gap-3 bg-inherit px-5 pt-5 pb-2 short:-top-3.5 short:-mx-3.5 short:-mt-3.5 short:px-3.5 short:pt-2.5 short:pb-1.5">
        <div>
          <h2 className="font-display text-3xl leading-none font-extrabold text-pink-deep short:text-2xl">{title}</h2>
          <p className="mt-1 text-ink-soft short:text-sm">{line}{result.intact && " Jelly intact, +500."}</p>
        </div>
        <p className="text-right">
          {newBest && <span className="block font-display text-sm font-bold text-teal">New best!</span>}
          <span className="font-display text-5xl leading-none font-extrabold tabular-nums short:text-4xl">
            <span className="sr-only">Score </span>
            {result.score.toLocaleString("en-IN")}
          </span>
        </p>
      </div>
      {live && versus && <Versus versus={versus} />}
      <dl className="mt-1 grid grid-cols-4 gap-2 border-y-2 border-dashed border-ink/20 py-2 text-center short:mt-2 short:py-1">
        {facts.map(([k, v]) => (
          <div key={k} className="flex flex-col-reverse">
            <dt className="text-xs font-semibold text-ink-soft">{k}</dt>
            <dd className="font-display text-xl leading-tight font-bold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      {live && <Challenge />}
      <ul className="mt-3 grid gap-2 short:mt-2 short:grid-cols-2 short:gap-1.5">
        {crewAwards(result).map((a) => (
          <li key={a.role} className="flex items-center gap-2.5">
            <JellyIcon role={a.role} className="size-11 short:size-7" />
            <span className="min-w-0">
              <span className="block font-display leading-tight font-bold short:text-sm">{a.title}{names[a.role] ? <span className="font-sans font-semibold text-ink-soft short:block short:truncate"><span className="short:hidden"> · </span>{names[a.role]}</span> : null}</span>
              <span className="block text-sm leading-tight text-ink-soft short:hidden">{a.detail}</span>
            </span>
          </li>
        ))}
      </ul>
      {live ? <CrewAgain /> : <div className="mt-4 grid grid-cols-2 gap-x-2.5 gap-y-3 short:mt-2.5 short:grid-cols-4 short:gap-x-2">
        <button type="button" className="btn btn-main col-span-2 short:col-span-1 short:min-h-12 short:px-1 short:text-sm" onClick={() => director.again(false)}>
          New road
        </button>
        <button type="button" className="btn btn-ink short:px-1 short:text-sm" onClick={() => director.again(true)}>
          Same road
        </button>
        <button type="button" className="btn btn-ink short:px-1 short:text-sm" onClick={() => director.toSeats()}>
          Change seats
        </button>
        <button type="button" className="btn col-span-2 bg-white! short:col-span-1 short:px-1 short:text-sm" onClick={copy}>
          {copied === "yes" ? <Check aria-hidden="true" className="size-5" /> : <LinkIcon aria-hidden="true" className="size-5" />}
          <span role="status">{copied === "yes" ? "Link copied" : copied === "failed" ? `Road ${result.seed}` : "Copy link"}</span>
        </button>
      </div>}
    </Panel>
  );
}

export function RotatePrompt({ onStay }: { onStay: () => void }) {
  const live = useOnline((s) => s.link !== "off");
  const covered = useOnline((s) => me(s.room)?.autopilot ?? false);
  return (
    <div className="absolute inset-0 grid place-content-center justify-items-center gap-4 bg-ink p-8 text-center text-white" role="dialog" aria-label="Turn your phone">
      <Smartphone aria-hidden="true" className="anim-tilt size-24 text-marigold" strokeWidth={1.6} />
      <h2 className="font-display text-3xl leading-tight font-extrabold">Turn your phone sideways</h2>
      <p className="max-w-xs text-lg">You see much more of the road that way. {live ? "Hurry, your crew is already moving." : "The run is waiting for you."}</p>
      {covered && (
        <p role="status" className="chip">
          Autopilot is holding your seat
        </p>
      )}
      <button type="button" className="btn mt-2" onClick={onStay}>
        Play upright anyway
      </button>
    </div>
  );
}

const FAULTS: Record<Fault, [string, string]> = {
  unsupported: ["This browser cannot show 3D", "The game needs WebGL 2. Update your browser, turn on hardware acceleration, or try Chrome, Edge, Firefox or Safari on another device."],
  context_lost: ["The graphics stopped", "Your device paused the 3D view. It usually comes back by itself. If not, reload the page."],
  load_failed: ["The auto did not load", "Check your connection, then try again."],
};

export function FaultScreen({ fault }: { fault: Fault }) {
  const [title, text] = FAULTS[fault];
  return (
    <div className="absolute inset-0 grid place-content-center justify-items-center gap-4 bg-ink p-8 text-center text-white" role="alert">
      <JellyIcon role="driver" className="size-20" />
      <h2 className="font-display text-3xl leading-tight font-extrabold">{title}</h2>
      <p className="max-w-md text-lg">{text}</p>
      {fault === "unsupported" ? (
        <Link href="/" className="btn mt-2">
          Back to the start
        </Link>
      ) : (
        <button type="button" className="btn mt-2" onClick={() => location.reload()}>
          <RotateCw aria-hidden="true" className="size-5" />
          Reload
        </button>
      )}
    </div>
  );
}
