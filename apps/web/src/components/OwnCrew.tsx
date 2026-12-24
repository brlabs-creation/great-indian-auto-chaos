"use client";

import { useSyncExternalStore } from "react";
import { myChallenges } from "@/lib/mine";

const never = () => () => {};

/** A leaderboard row. It stands out when the challenge was made on this device. */
export function OwnCrew({ id, children }: { id: string; children: React.ReactNode }) {
  const mine = useSyncExternalStore(never, () => myChallenges().includes(id), () => false);
  return (
    <li className={`relative rounded-2xl ${mine ? "border-4 border-pink bg-white" : "border-b-2 border-dashed border-ink/20"}`}>
      {children}
      {mine && <span className="absolute -top-3 right-4 rounded-md bg-pink-deep px-2 text-sm font-bold text-white">Your crew</span>}
    </li>
  );
}
