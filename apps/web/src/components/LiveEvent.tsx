"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/** Appears on the landing page only while an event is really running. The page never waits for it. */
export function LiveEvent() {
  const [live, setLive] = useState<{ title: string; demo: boolean } | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    fetch("/api/campaign/live", { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then(setLive)
      .catch(() => {});
    return () => stop.abort();
  }, []);
  if (!live) return null;
  return (
    <section className="bg-teal text-white">
      <Link href="/campaign" className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-x-3 px-5 py-3 text-lg font-semibold underline-offset-4 hover:underline">
        <span className="font-display text-xl font-extrabold">On the road now</span>
        {live.title}
        {live.demo && <span className="rounded-md bg-ink px-2 py-0.5 text-sm font-bold">Demo content</span>}
      </Link>
    </section>
  );
}
