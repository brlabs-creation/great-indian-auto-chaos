"use client";

import { ROOM_CODE, NAME_MAX, cleanName } from "@auto-chaos/shared";
import { useEffect, useRef, useState } from "react";
import { audio } from "../audio/engine";
import { online } from "../online/client";
import { useOnline } from "../online/store";
import { JOIN_ERROR } from "./netCopy";

const NAME_KEY = "auto-chaos:name";
const readName = () => {
  try {
    return cleanName(localStorage.getItem(NAME_KEY));
  } catch {
    return "";
  }
};

/** Pasting the whole invite link into the code box also works. */
const toCode = (text: string) => (/[?&]room=([^&#]+)/i.exec(text)?.[1] ?? text).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

const FIELD = "min-h-12 w-full rounded-xl border-3 border-ink/20 bg-white px-3 text-lg font-semibold select-text placeholder:font-normal placeholder:text-ink-soft/70 focus:border-pink focus:outline-none";

/** The first screen: make a room, join one, or practise alone. An invite link puts joining first. */
export function CrewMenu({ invite, onPractice }: { invite: string | null; onPractice: () => void }) {
  const joinError = useOnline((s) => s.joinError);
  const [name, setName] = useState(readName);
  const [code, setCode] = useState(() => toCode(invite ?? ""));
  const [short, setShort] = useState(false);
  const invited = invite !== null && ROOM_CODE.test(toCode(invite));
  const tried = useRef(false);

  // After a reload in the middle of a match, go straight back to the seat.
  useEffect(() => {
    if (tried.current || !invite || !online.hasSeat(toCode(invite))) return;
    tried.current = true;
    void online.join(toCode(invite), readName());
  }, [invite]);

  const keepName = () => {
    audio.unlock();
    try {
      localStorage.setItem(NAME_KEY, cleanName(name));
    } catch {}
    return cleanName(name);
  };
  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = ROOM_CODE.test(code);
    setShort(!ok);
    if (ok) void online.join(code, keepName());
  };
  const error = short ? "A code has 6 letters and numbers." : joinError ? JOIN_ERROR[joinError] : null;

  const make = (
    <button type="button" className={`btn w-full ${invited ? "btn-ink" : "btn-main short:min-h-12"}`} onClick={() => void online.create(keepName())}>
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
      <div className="board anim-rise grid max-h-full w-full max-w-md gap-4 overflow-y-auto p-5 landscape:w-[54%] short:gap-2.5 short:p-3.5">
        <h1 className="font-display text-[2rem] leading-none font-extrabold text-pink-deep short:text-2xl">{invited ? "Your seat is waiting" : "Get your crew"}</h1>
        <div className="grid gap-1.5">
          <label htmlFor="name" className="font-semibold">
            Your name
          </label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} autoComplete="nickname" placeholder="What friends call you" className={FIELD} />
        </div>
        {invited ? enter : make}
        {error && (
          <p id="join-error" role="alert" className="rounded-xl bg-danger px-3 py-2 font-semibold text-white">
            {error}
          </p>
        )}
        {invited ? make : enter}
        <button type="button" className="btn w-full bg-white!" onClick={onPractice}>
          Practise alone
        </button>
      </div>
    </div>
  );
}
