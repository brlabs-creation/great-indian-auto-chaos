import { RULES } from "@auto-chaos/game-core";
import Link from "next/link";
import { notFound } from "next/navigation";
import { renderSVG } from "uqr";
import { EventCard } from "@/components/EventCard";
import { forInput } from "@/lib/format";
import { can, requireAdmin } from "@/server/admin";
import { MAPS, getEvent, qrToken, toPublic } from "@/server/campaign";
import { siteUrl } from "@/server/site";
import { newQr, publishEvent } from "../../actions";
import { EventForm } from "./EventForm";

export default async function EventPage({ params, searchParams }: PageProps<"/admin/events/[id]">) {
  const admin = await requireAdmin();
  const { id } = await params;
  const event = id === "new" ? null : await getEvent(id);
  if (id !== "new" && !event) notFound();
  const now = new Date(Math.ceil(new Date().getTime() / 3_600_000) * 3_600_000);
  const values = event
    ? { id: event.id, version: String(event.version), slug: event.slug, title: event.title, body: event.body, place: event.place, mapId: event.mapId, environment: event.environment, startsAt: forInput(event.startsAt), endsAt: forInput(event.endsAt), clientApproved: event.clientApproved, hasImage: event.imageId !== null }
    : { id: "", version: "0", slug: "", title: "", body: "", place: "", mapId: RULES.mapId, environment: "day", startsAt: forInput(now), endsAt: forInput(new Date(now.getTime() + 7 * 86_400_000)), clientApproved: false, hasImage: false };
  const token = event && (await qrToken(event.id));
  const link = token && `${await siteUrl()}/q/${token}`;
  const qr = link ? renderSVG(link, { border: 2, ecc: "M" }) : null;
  const { saved, approval } = await searchParams;
  const published = event?.status === "published";
  return (
    <>
      <Link href="/admin" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
        All events
      </Link>
      <h1 className="font-display text-4xl leading-tight font-extrabold">{event ? event.title : "New event"}</h1>
      {event && (
        <p role="status" className="mt-1 font-semibold text-ink-soft">
          {saved ? "Saved. " : ""}
          {published ? "Published." : event.status === "draft" ? "Draft. Nobody outside can see it." : "Unpublished. Nobody outside can see it."}
        </p>
      )}
      {approval === "removed" && !event?.clientApproved && (
        <p role="alert" className="mt-3 rounded-xl bg-ink px-4 py-3 font-semibold text-white">
          The client had approved the old version. You changed it, so their approval was removed. Ask a publisher to get it approved again.
        </p>
      )}
      {event && (
        <section aria-labelledby="preview" className="mt-6">
          <h2 id="preview" className="mb-2 font-display text-2xl font-bold">
            Preview
          </h2>
          <EventCard event={toPublic(event)} preview />
          {can(admin, "publisher") && (
            <form action={publishEvent} className="mt-4">
              <input type="hidden" name="id" value={event.id} />
              <input type="hidden" name="status" value={published ? "unpublished" : "published"} />
              <button type="submit" className={`btn ${published ? "btn-ink" : "btn-main"}`}>
                {published ? "Unpublish now" : "Publish"}
              </button>
            </form>
          )}
        </section>
      )}
      <section aria-labelledby="edit" className="mt-9">
        <h2 id="edit" className="mb-3 font-display text-2xl font-bold">
          Details
        </h2>
        <EventForm event={values} maps={MAPS} readOnly={!can(admin, published ? "publisher" : "editor")} canApprove={can(admin, "publisher")} />
      </section>
      {event && (
        <section aria-labelledby="qr" className="mt-10">
          <h2 id="qr" className="mb-2 font-display text-2xl font-bold">
            QR code
          </h2>
          {qr && link ? (
            <div className="flex flex-wrap items-start gap-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`data:image/svg+xml;utf8,${encodeURIComponent(qr)}`} alt={`QR code for ${event.title}`} width={200} height={200} className="rounded-xl" />
              <div className="grid min-w-0 flex-1 basis-64 gap-3">
                <p className="text-ink-soft">It works only while the event is published and running. It unlocks the event&apos;s sky and asks for nothing about the person.</p>
                <p className="text-sm break-all select-text">{link}</p>
                <div className="flex flex-wrap gap-3">
                  <a className="btn" download={`${event.slug}-qr.svg`} href={`data:image/svg+xml;utf8,${encodeURIComponent(qr)}`}>
                    Save as SVG
                  </a>
                  {can(admin, "publisher") && (
                    <form action={newQr}>
                      <input type="hidden" name="id" value={event.id} />
                      <button type="submit" className="btn">
                        Replace code
                      </button>
                    </form>
                  )}
                </div>
                <p className="text-sm text-ink-soft">Replacing it makes every printed copy of the old code stop working.</p>
              </div>
            </div>
          ) : (
            <p>Set QR_SECRET on the server to make codes.</p>
          )}
        </section>
      )}
    </>
  );
}
