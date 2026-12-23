"use client";

import { LOOKS, NAME_MAX, ROOM_CODE, cleanName, type Challenge, type Look } from "@auto-chaos/shared";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { audio } from "../audio/engine";
import { identity } from "../identity";
import { online } from "../online/client";
import { useOnline } from "../online/store";
import { useGame } from "../store";
import { HowTo } from "./HowTo";
import { JellyIcon } from "./JellyIcon";
import { JOIN_ERROR } from "./netCopy";

const LOOK_NAME: Record<Look, string> = { none: "Plain", marigold: "Marigolds", cap: "Cap", shades: "Shades", bow: "Bow", party: "Party hat" };

function LookPicker() {
  const look = useGame((s) => s.look);
  return (
    <fieldset>
      <legend className="font-semibold">
        Your jelly <span className="font-normal text-ink-soft">{LOOK_NAME[look]}</span>
      </legend>
      <div className="mt-1.5 grid grid-cols-6 gap-1.5">
        {LOOKS.map((l) => (
          <label key={l} className="grid cursor-pointer place-items-center rounded-xl border-3 border-transparent bg-white/70 py-1.5 has-checked:border-pink has-checked:bg-white has-focus-visible:outline-4 has-focus-visible:outline-marigold">
            <input
              type="radio"
              name="look"
              className="sr-only"
              checked={look === l}
              aria-label={LOOK_NAME[l]}
              onChange={() => {
                identity.look = l;
                useGame.setState({ look: l });
              }}
            />
            <JellyIcon role="jelly_master" look={l} className="size-9 short:size-7" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Pasting the whole invite link into the code box also works. */
const toCode = (text: string) => (/[?&]room=([^&#]+)/i.exec(text)?.[1] ?? text).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

const FIELD = "min-h-12 w-full rounded-xl border-3 border-ink/20 bg-white px-3 text-lg font-semibold select-text placeholder:font-normal placeholder:text-ink-soft/70 focus:border-pink focus:outline-none";

/** The first screen: make a room, join one, or practise alone. An invite link puts joining first. */
export type Entry = { invite: string | null; challenge: Challenge | null; campaign: string; learn: boolean };

export function CrewMenu({ invite, challenge, campaign, learn, onPractice }: Entry & { onPractice: () => void }) {
  const joinError = useOnline((s) => s.joinError);
  const [name, setName] = useState(() => identity.name);
  const [lesson, setLesson] = useState(learn);
  const [code, setCode] = useState(() => toCode(invite ?? ""));
  const [short, setShort] = useState(false);
  const invited = invite !== null && ROOM_CODE.test(toCode(invite));
  const tried = useRef(false);

  // After a reload in the middle of a match, go straight back to the seat.
  useEffect(() => {
    if (tried.current || !invite || !online.hasSeat(toCode(invite))) return;
    tried.current = true;
    void online.join(toCode(invite), { name: identity.name, look: identity.look });
  }, [invite]);

  const guest = () => {
    audio.unlock();
    identity.name = name;
    return { name: cleanName(name), look: useGame.getState().look };
  };
  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = ROOM_CODE.test(code);
    setShort(!ok);
    if (ok) void online.join(code, guest());
  };
  const error = short ? "A code has 6 letters and numbers." : joinError ? JOIN_ERROR[joinError] : null;

  const make = (
    <button type="button" className={`btn w-full ${invited ? "btn-ink" : "btn-main short:min-h-12"}`} onClick={() => void online.create(guest(), { ...(challenge ? { challenge: challenge.id } : {}), ...(campaign ? { campaign } : {}) })}>
      Make a room
    </button>
  );
  const enter = (
    <form className="grid gap-1.5" onSubmit={join} noValidate>
      <label htmlFor="code" className="font-semibold">
        {invited ? "Your friend's room" : "Got a code from a friend?"}
      </label>
      <div className="flex items-start gap-2.5">
        <input
          id="code"
          value={code}
          onChange={(e) => {
            setCode(toCode(e.target.value));
            setShort(false);
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="ABC234"
          aria-invalid={error !== null}
          aria-describedby={error ? "join-error" : undefined}
          className={`${FIELD} font-display tracking-[0.16em] uppercase`}
        />
        <button type="submit" className={`btn shrink-0 ${invited ? "btn-main short:min-h-12" : "btn-ink"}`}>
          Join
        </button>
      </div>
    </form>
  );

  return (
    <div className="safe absolute inset-0 flex items-end justify-center landscape:items-center landscape:justify-end lg:pr-12!">
      <div className="board anim-rise grid max-h-full w-full max-w-md grid-cols-[minmax(0,1fr)] gap-4 overflow-y-auto p-5 landscape:w-[54%] short:gap-2.5 short:p-3.5">
        <h1 className="font-display text-[2rem] leading-none font-extrabold text-pink-deep short:text-2xl">{invited ? "Your seat is waiting" : challenge ? `Beat ${challenge.crewName}` : "Get your crew"}</h1>
        {challenge && !invited && (
          <p className="-mt-2 font-semibold text-ink-soft short:-mt-1 short:text-sm">
            {challenge.score.toLocaleString("en-IN")} points on the same road. You need all four friends.
          </p>
        )}
        <div className="grid gap-1.5">
          <label htmlFor="name" className="font-semibold">
            Your name
          </label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} autoComplete="nickname" placeholder="What friends call you" aria-describedby="privacy" className={FIELD} />
          <p id="privacy" className="text-sm leading-snug text-ink-soft short:text-xs">
            No account needed. Only your crew sees it. <Link href="/privacy" className="font-semibold underline underline-offset-2">Privacy</Link>
          </p>
        </div>
        <LookPicker />
        {invited ? enter : make}
        {error && (
          <p key={error} ref={(el) => el?.scrollIntoView({ block: "center" })} id="join-error" role="alert" className="rounded-xl bg-danger px-3 py-2 font-semibold text-white">
            {error}
          </p>
        )}
        {invited ? make : enter}
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" className="btn bg-white! px-2!" onClick={onPractice}>
            Practise alone
          </button>
          <button type="button" className="btn bg-white! px-2!" onClick={() => setLesson(true)}>
            How to play
          </button>
        </div>
        {lesson && <HowTo onClose={() => setLesson(false)} />}
      </div>
    </div>
  );
}
