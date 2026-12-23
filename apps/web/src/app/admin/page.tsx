import Link from "next/link";
import { atTime, points } from "@/lib/format";
import { can, requireAdmin } from "@/server/admin";
import { allEvents, readSwitches, toPublic, type Switch } from "@/server/campaign";
import { auditLog, recentChallenges } from "@/server/moderate";
import { readStats } from "@/server/stats";
import { flipSwitch, removeChallenge, setFlag, signOut } from "./actions";

const SWITCH: Record<Switch, [string, string]> = {
  campaign_enabled: ["Campaign pages", "Off hides every event and stops all QR codes at once."],
  challenges_enabled: ["New challenges", "Off stops new links. Existing ones keep working."],
  leaderboard_enabled: ["Leaderboard", "Shows the best crew names to everyone."],
};
const FUNNEL = ["landing_view", "play_cta_clicked", "room_created", "room_joined", "crew_ready", "match_started", "match_completed", "challenge_created", "challenge_opened", "challenge_completed", "result_shared", "campaign_qr_scanned"];
const H2 = "font-display text-2xl leading-tight font-bold";
const CELL = "border-b border-ink/15 py-2 pr-4 text-left align-top";

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const admin = await requireAdmin();
  const days = (await searchParams).days === "30" ? 30 : 7;
  const [events, switches, challenges, log, stats] = await Promise.all([allEvents(), readSwitches(), recentChallenges(), auditLog(), readStats(days)]);
  const publisher = can(admin, "publisher");
  const editor = can(admin, "editor");
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl leading-none font-extrabold text-pink-deep">Admin</h1>
        <form action={signOut} className="flex items-center gap-3">
          <span className="font-semibold">
            {admin.name}, {admin.role}
          </span>
          <button type="submit" className="btn">
            Sign out
          </button>
        </form>
      </header>

      <section aria-labelledby="events">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="events" className={H2}>
            Events
          </h2>
          {editor && (
            <Link href="/admin/events/new" className="btn btn-ink">
              New event
            </Link>
          )}
        </div>
        {events.length === 0 && <p className="mt-2">No events yet.</p>}
        <ul className="mt-2">
          {events.map((e) => (
            <li key={e.id}>
              <Link href={`/admin/events/${e.id}`} className="flex min-h-14 flex-wrap items-center gap-x-4 border-b border-ink/15 py-2 hover:bg-white">
                <strong className="min-w-0 flex-1 basis-48 truncate text-lg">{e.title}</strong>
                <span>{e.status === "published" ? { live: "Published, on now", soon: "Published, starts later", past: "Published, over" }[toPublic(e).when] : e.status === "draft" ? "Draft" : "Unpublished"}</span>
                <span className="text-ink-soft">{e.clientApproved ? "Client approved" : "Demo content"}</span>
                <span className="text-sm text-ink-soft">{atTime(e.startsAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="switches">
        <h2 id="switches" className={H2}>
          Switches
        </h2>
        <ul className="mt-2">
          {(Object.keys(SWITCH) as Switch[]).map((key) => (
            <li key={key} className="flex items-center justify-between gap-4 border-b border-ink/15 py-3">
              <p>
                <strong className="text-lg">{SWITCH[key][0]}</strong> <span className={`font-bold ${switches[key] ? "text-teal" : "text-danger"}`}>{switches[key] ? "On" : "Off"}</span>
                <span className="block text-ink-soft">{SWITCH[key][1]}</span>
              </p>
              {publisher && (
                <form action={flipSwitch}>
                  <input type="hidden" name="key" value={key} />
                  <input type="hidden" name="on" value={String(!switches[key])} />
                  <button type="submit" className={`btn whitespace-nowrap ${switches[key] ? "" : "btn-ink"}`} aria-label={`Turn ${SWITCH[key][0].toLowerCase()} ${switches[key] ? "off" : "on"}`}>
                    Turn {switches[key] ? "off" : "on"}
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="numbers">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="numbers" className={H2}>
            Last {days} days
          </h2>
          <Link href={days === 7 ? "/admin?days=30" : "/admin"} className="min-h-11 content-center font-semibold underline underline-offset-4">
            Show {days === 7 ? 30 : 7} days
          </Link>
        </div>
        <p className="mt-2 text-lg">
          <strong className="font-display text-3xl">{stats.northStar === null ? "No data" : stats.northStar.toFixed(2)}</strong> completed challenges for each active crew{" "}
          <span className="text-ink-soft">
            ({points(stats.completedChallenges)} challenges, {points(stats.activeCrews)} crews)
          </span>
        </p>
        <dl className="mt-3 grid gap-x-10 sm:grid-cols-2">
          {FUNNEL.map((name) => (
            <div key={name} className="flex justify-between border-b border-ink/15 py-1.5">
              <dt>{name}</dt>
              <dd className="font-bold tabular-nums">{points(stats.counts[name] ?? 0)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-sm text-ink-soft">A crew here is one room. Steps in the browser are missing for visitors who ask not to be tracked.</p>
      </section>

      <section aria-labelledby="challenges">
        <h2 id="challenges" className={H2}>
          Latest challenges
        </h2>
        {challenges.length === 0 ? (
          <p className="mt-2">None yet.</p>
        ) : (
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-labelledby="challenges">
            <table className="mt-2 w-full min-w-[44rem]">
              <thead>
                <tr>
                  {["Crew", "Score", "Runs", "Status", "Made", ""].map((h) => (
                    <th key={h} scope="col" className={CELL}>
                      {h || <span className="sr-only">Actions</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {challenges.map((c) => (
                  <tr key={c.id}>
                    <td className={CELL}>
                      <Link href={`/c/${c.id}`} className="font-semibold underline underline-offset-2">
                        {c.crewName}
                      </Link>
                    </td>
                    <td className={`${CELL} tabular-nums`}>{points(c.score)}</td>
                    <td className={`${CELL} tabular-nums`}>{c.attempts}</td>
                    <td className={CELL}>
                      {c.status}
                      {c.flagged && ", under review"}
                    </td>
                    <td className={CELL}>{atTime(c.createdAt)}</td>
                    <td className={CELL}>
                      {editor && (
                        <span className="flex gap-2">
                          <form action={setFlag}>
                            <input type="hidden" name="match" value={c.matchId} />
                            <input type="hidden" name="on" value={String(!c.flagged)} />
                            <button type="submit" className="btn px-3! text-sm!">
                              {c.flagged ? "Clear review" : "Review"}
                            </button>
                          </form>
                          {c.status !== "cancelled" && (
                            <form action={removeChallenge}>
                              <input type="hidden" name="id" value={c.id} />
                              <button type="submit" className="btn px-3! text-sm!">
                                Take down
                              </button>
                            </form>
                          )}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="log">
        <h2 id="log" className={H2}>
          What admins changed
        </h2>
        {log.length === 0 && <p className="mt-2">Nothing yet.</p>}
        <ol className="mt-2">
          {log.map((r) => (
            <li key={r.id} className="flex flex-wrap gap-x-3 border-b border-ink/15 py-1.5">
              <span className="text-ink-soft">{atTime(r.at)}</span>
              <strong>{r.admin}</strong>
              <span>
                {r.action.replace(/_/g, " ")} {r.type.replace(/_/g, " ")}
              </span>
              <span className="min-w-0 truncate text-ink-soft">{r.entity}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
