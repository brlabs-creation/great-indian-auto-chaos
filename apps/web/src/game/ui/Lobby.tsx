"use client";

import { ROLES, type Role } from "@auto-chaos/game-core";
import { CREW_NAME_MAX, NET } from "@auto-chaos/shared";
import { Check, Crown, Pencil, Share2, X } from "lucide-react";
import { useState } from "react";
import { audio } from "../audio/engine";
import { director } from "../director";
import { online } from "../online/client";
import { HowTo } from "./HowTo";
import { useGame } from "../store";
import { me, useOnline, type CrewMember, type Room } from "../online/store";
import { JellyIcon } from "./JellyIcon";
import { PingChip, useSecondsLeft } from "./NetStatus";
import { ROLE_COPY } from "./copy";
import { ACTION_ERROR } from "./netCopy";
import { goLandscape } from "./screen";

function InviteButton({ code }: { code: string }) {
  const [note, setNote] = useState("");
  const invite = async () => {
    const url = `${location.origin}/play?room=${code}`;
    try {
      if (matchMedia("(pointer: coarse)").matches && navigator.share) await navigator.share({ title: "The Great Indian Auto Chaos", text: `Get in the auto! Room ${code}`, url });
      else {
        await navigator.clipboard.writeText(url);
        setNote("Link copied");
      }
    } catch (error) {
      // Closing the share sheet is not a failure.
      if ((error as Error).name !== "AbortError") setNote("Read out the code");
    }
  };
  return (
    <button type="button" className="btn btn-ink shrink-0 px-3.5!" onClick={invite}>
      {note === "Link copied" ? <Check aria-hidden="true" className="size-5" /> : <Share2 aria-hidden="true" className="size-5" />}
      <span role="status">{note || "Invite"}</span>
    </button>
  );
}

/** The host names the crew. The name goes on challenge links, so everyone is told that. */
function CrewName({ name, host }: { name: string; host: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  if (!host || draft === null)
    return (
      <div className="order-1 flex w-full min-w-0 items-center justify-between gap-2 short:order-none short:w-0 short:flex-1">
        <p className="line-clamp-2 min-w-0 font-display text-xl leading-tight font-bold wrap-break-word short:text-base short:leading-none">
          <span className="sr-only">Crew name: </span>
          {name}
        </p>
        {host && (
          <button type="button" className="flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 px-2 text-sm short:-mx-1 short:px-0 font-semibold underline underline-offset-4" onClick={() => setDraft(name)}>
            <Pencil aria-hidden="true" className="size-4" />
            <span className="short:sr-only">Rename crew</span>
          </button>
        )}
      </div>
    );
  return (
    <form
      className="order-1 grid w-full gap-1"
      onSubmit={async (e) => {
        e.preventDefault();
        if (draft.trim() === name || !draft.trim() || (await online.ask("crew_name", { name: draft }))) setDraft(null);
      }}
    >
      <label htmlFor="crew" className="text-sm font-semibold">
        Crew name. Everyone who opens your challenge will see it.
      </label>
      <div className="flex gap-2">
        <input id="crew" autoFocus value={draft} maxLength={CREW_NAME_MAX} autoComplete="off" onChange={(e) => setDraft(e.target.value)} className="min-h-12 w-full min-w-0 rounded-xl border-3 border-ink/20 bg-white px-3 text-lg font-semibold select-text focus:border-pink focus:outline-none" />
        <button type="submit" className="btn btn-ink shrink-0">
          Save
        </button>
      </div>
    </form>
  );
}

function AwayLabel({ until }: { until: number }) {
  return <>Reconnecting, {useSecondsLeft(until, true)} s</>;
}

function Seat({ role, who, mine, canFree, autopilot }: { role: Role; who: CrewMember | undefined; mine: boolean; canFree: boolean; autopilot: boolean }) {
  const copy = ROLE_COPY[role];
  const taken = who !== undefined && !mine;
  return (
    <li className="relative">
      <button
        type="button"
        disabled={taken}
        aria-pressed={mine}
        onClick={() => {
          audio.unlock();
          audio.tap();
          void online.ask(mine ? "release_role" : "claim_role", mine ? {} : { role });
        }}
        className={`flex size-full items-center gap-3 rounded-2xl border-3 p-2.5 text-left transition-colors short:gap-2 short:p-1.5 ${mine ? "border-(--role) bg-white" : taken ? "border-transparent bg-ink/8" : "cursor-pointer border-dashed border-ink/30 bg-white/60 hover:bg-white"}`}
        style={{ "--role": copy.color } as React.CSSProperties}
      >
        <JellyIcon role={role} look={who?.look} className={`size-12 short:size-9 ${who ? "" : "opacity-55"}`} />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg leading-tight font-bold short:text-base">
            {copy.name}
            {!who && <span className="sr-only">, free seat</span>}
          </span>
          <span className="block text-sm leading-tight wrap-break-word text-ink-soft">
            {!who ? (autopilot ? "Autopilot" : copy.brief) : who.status === "away" ? <AwayLabel until={who.graceEndsAt} /> : `${who.name}${mine ? " (you)" : ""}`}
          </span>
        </span>
        {who?.ready && (
          <span className="grid size-8 shrink-0 place-content-center rounded-full bg-teal text-white short:size-6">
            <Check aria-hidden="true" className="size-5 short:size-4" strokeWidth={3} />
            <span className="sr-only">Ready</span>
          </span>
        )}
      </button>
      {canFree && taken && !who.ready && (
        <button type="button" aria-label={`Free the ${copy.name} seat`} className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 cursor-pointer place-content-center rounded-full text-ink-soft hover:bg-white" onClick={() => void online.ask("assign_role", { playerId: who.id, role: null })}>
          <X aria-hidden="true" className="size-5" />
        </button>
      )}
    </li>
  );
}

function statusLine(room: Room, mine: CrewMember | undefined): string {
  const here = room.crew.length;
  const host = room.crew.find((p) => p.id === room.hostId);
  const filled = room.autofill && here >= NET.minCrew;
  if (here < NET.crewSize && !filled) return `${here} of ${NET.crewSize} here. Share the code to fill the auto.`;
  if (!mine?.role) return "Pick a seat to get going.";
  if (!mine.ready) return filled ? "Autopilot fills in. Say when you are ready." : "Everyone is here. Say when you are ready.";
  if (room.phase === "ready") return room.hostId === room.meId ? "All set. Start when you like." : `All set. Waiting for ${host?.name ?? "the host"} to start.`;
  const slow = room.crew.filter((p) => !p.ready).map((p) => p.name);
  return `Waiting for ${slow.join(" and ")}.`;
}

/** The waiting room. Everything on it comes from the server, so all four players see the same thing. */
export function Lobby({ room }: { room: Room }) {
  const actionError = useOnline((s) => s.actionError);
  // Nobody can say they are ready before their own screen can show the road.
  const loaded = useGame((s) => (s.ready ? 1 : s.loaded));
  const mine = me(room);
  const [lesson, setLesson] = useState(false);
  const host = room.hostId === room.meId;
  const standing = room.crew.filter((p) => !p.role);
  const short = room.crew.length >= NET.minCrew && room.crew.length < NET.crewSize;
  return (
    <div className="safe absolute inset-0 flex items-end justify-center landscape:items-center landscape:justify-end lg:pr-12!">
      <section aria-label="Crew room" className="board anim-rise grid max-h-full w-full max-w-lg grid-cols-[minmax(0,1fr)] gap-3 overflow-y-auto p-5 landscape:w-[58%] short:gap-2 short:p-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div>
            <h1 className="text-sm leading-none font-semibold text-ink-soft">Room code</h1>
            <p className="font-display text-4xl leading-none font-extrabold tracking-[0.12em] text-pink-deep select-text short:text-3xl short:max-[720px]:text-2xl">{room.code}</p>
          </div>
          <CrewName name={room.crewName} host={host} />
          <InviteButton code={room.code} />
        </div>

        {room.challenge && (
          <p className="rounded-xl bg-ink px-3 py-2 leading-snug font-semibold text-white short:py-1 short:text-sm">
            Beat {room.challenge.crewName}: <span className="font-display text-lg font-extrabold text-marigold short:text-base">{room.challenge.score.toLocaleString("en-IN")}</span> points. Same road, same rules, all four seats.
          </p>
        )}

        <ul className="grid grid-cols-[minmax(0,1fr)] gap-2 short:grid-cols-2 short:gap-1.5" aria-label="Seats">
          {ROLES.map((role) => {
            const who = room.crew.find((p) => p.role === role);
            return <Seat key={role} role={role} who={who} mine={who !== undefined && who.id === room.meId} canFree={host} autopilot={short && room.autofill} />;
          })}
        </ul>

        {standing.length > 0 && (
          <p className="text-sm font-semibold text-ink-soft">
            Still choosing: {standing.map((p) => (p.id === room.meId ? "you" : p.name)).join(", ")}
          </p>
        )}
        <p role="status" className={actionError ? "rounded-xl bg-danger px-3 py-1.5 font-semibold text-white" : "font-semibold"}>
          {actionError ? ACTION_ERROR[actionError] : statusLine(room, mine)}
        </p>

        {short &&
          (room.challenge ? (
            <p className="text-sm font-semibold text-ink-soft">A challenge needs a person in all four seats.</p>
          ) : host ? (
            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-ink/8 px-3 py-1.5 leading-tight font-semibold">
              <input type="checkbox" checked={room.autofill} className="size-6 shrink-0 accent-pink-deep" onChange={(e) => void online.ask("autofill", { on: e.target.checked })} />
              <span>
                Fill empty seats with autopilot
                <span className="block text-sm text-ink-soft">This run cannot become a challenge.</span>
              </span>
            </label>
          ) : (
            room.autofill && <p className="text-sm font-semibold text-ink-soft">Autopilot joins in, so this run cannot become a challenge.</p>
          ))}

        <p className="hidden text-sm font-semibold text-ink-soft pointer-coarse:portrait:block">Turn your phone sideways before the start. You see more road that way.</p>
        <div className={`grid gap-2.5 short:sticky short:-bottom-3 short:z-10 short:-mx-3 short:bg-cream short:px-3 short:pt-1 short:pb-2.5 ${host ? "grid-cols-2" : ""}`}>
          <button
            type="button"
            className={`btn ${mine?.ready ? "bg-white!" : "btn-main short:min-h-12"}`}
            disabled={!mine?.role || (loaded < 1 && !mine.ready)}
            onClick={() => {
              void goLandscape();
              void online.ask("ready", { ready: !mine?.ready });
            }}
          >
            {mine?.ready ? "Not ready" : loaded < 1 && mine?.role ? `Loading ${Math.round(loaded * 100)}%` : "I am ready"}
          </button>
          {host && (
            <button type="button" className={`btn ${mine?.ready ? "btn-main short:min-h-12" : "btn-ink"}`} disabled={room.phase !== "ready"} onClick={() => void online.ask("start")}>
              Start the auto
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-1.5 text-sm">
          <span className="flex min-w-0 items-center gap-1.5 font-semibold text-ink-soft">
            <Crown aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">{host ? "Host: you" : `Host: ${room.crew.find((p) => p.id === room.hostId)?.name ?? "nobody"}`}</span>
          </span>
          <PingChip />
          <button type="button" className="min-h-11 shrink-0 cursor-pointer px-1 font-semibold whitespace-nowrap underline underline-offset-4" onClick={() => setLesson(true)}>
            How to play
          </button>
          <button type="button" className="min-h-11 cursor-pointer px-2 font-semibold underline underline-offset-4" onClick={() => director.leaveRoom()}>
            Leave
          </button>
        </div>
      </section>
      {lesson && <HowTo first={mine?.role || "driver"} onClose={() => setLesson(false)} />}
    </div>
  );
}
