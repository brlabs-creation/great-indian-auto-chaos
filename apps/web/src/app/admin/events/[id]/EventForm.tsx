"use client";

import { placeName } from "@auto-chaos/game-core";
import { ENVIRONMENTS } from "@auto-chaos/shared";
import { useActionState } from "react";
import { submitEvent } from "../../actions";

export type EventValues = Record<"id" | "version" | "slug" | "title" | "body" | "place" | "mapId" | "environment" | "startsAt" | "endsAt", string> & { clientApproved: boolean; hasImage: boolean };

export function EventForm({ event, maps, readOnly, canApprove }: { event: EventValues; maps: readonly string[]; readOnly: boolean; canApprove: boolean }) {
  const [state, act, busy] = useActionState(submitEvent, {});
  const value = (name: keyof EventValues) => state.values?.[name] ?? String(event[name]);
  const field = (name: keyof EventValues, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <div className="grid content-start gap-1">
      <label htmlFor={name} className="font-semibold">
        {label}
      </label>
      <input id={name} name={name} defaultValue={value(name)} aria-invalid={Boolean(state.fields?.[name])} aria-describedby={`${name}-note`} className="field" {...props} />
      <p id={`${name}-note`} className={state.fields?.[name] ? "text-sm font-semibold text-danger" : "text-sm text-ink-soft"}>
        {state.fields?.[name] ?? hint}
      </p>
    </div>
  );
  return (
    <form action={act} key={JSON.stringify(state.values ?? event.version)}>
      <fieldset disabled={readOnly || busy} className="grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="id" value={event.id} />
        <input type="hidden" name="version" value={event.version} />
        {field("title", "Title", { required: true, maxLength: 80 })}
        {field("slug", "Address name", { required: true, maxLength: 48 }, "Small letters, numbers and dashes. Used in links.")}
        <div className="grid gap-1 sm:col-span-2">
          <label htmlFor="body" className="font-semibold">
            Text
          </label>
          <textarea id="body" name="body" rows={4} maxLength={600} defaultValue={value("body")} aria-describedby="body-note" className="field py-2" />
          <p id="body-note" className={state.fields?.body ? "text-sm font-semibold text-danger" : "text-sm text-ink-soft"}>
            {state.fields?.body ?? "Only promise what the client has approved. No rewards or prizes without written approval."}
          </p>
        </div>
        {field("startsAt", "Starts (India time)", { type: "datetime-local", required: true })}
        {field("endsAt", "Ends (India time)", { type: "datetime-local", required: true })}
        {field("place", "Place", { maxLength: 60 }, "Stays hidden until the client has approved the event.")}
        <div className="grid grid-cols-2 gap-3">
          <label className="grid content-start gap-1 font-semibold">
            Map
            <select name="mapId" defaultValue={value("mapId")} className="field">
              {maps.map((m) => (
                <option key={m} value={m}>{placeName(m)}</option>
              ))}
            </select>
          </label>
          <label className="grid content-start gap-1 font-semibold">
            Sky
            <select name="environment" defaultValue={value("environment")} className="field capitalize">
              {ENVIRONMENTS.map((e) => (
                <option key={e}>{e}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid content-start gap-1">
          <label htmlFor="image" className="font-semibold">
            Picture
          </label>
          <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" className="field py-2 text-base" />
          <p className="text-sm text-ink-soft">Optional. Cropped to 8:5. Only use pictures you have permission for.</p>
          {event.hasImage && (
            <label className="flex min-h-11 items-center gap-2.5 font-semibold">
              <input type="checkbox" name="removeImage" className="size-5 accent-pink-deep" />
              Remove the current picture
            </label>
          )}
        </div>
        <label className="flex items-start gap-3 font-semibold">
          <input type="checkbox" name="clientApproved" defaultChecked={state.values ? state.values.clientApproved === "on" : event.clientApproved} disabled={!canApprove} className="mt-1 size-5 shrink-0 accent-pink-deep" />
          {!canApprove && event.clientApproved && <input type="hidden" name="clientApproved" value="on" />}
          <span>
            The client has approved this in writing
            <span className="block text-sm font-normal text-ink-soft">Until then the public page labels it as demo content. Only a publisher can tick this.{!canApprove && event.clientApproved && " If you change anything the public sees, this approval is removed."}</span>
          </span>
        </label>
        <div className="sm:col-span-2">
          {state.error && (
            <p role="alert" className="mb-3 rounded-xl bg-danger px-3 py-2 font-semibold text-white">
              {state.error}
            </p>
          )}
          {!readOnly && (
            <button type="submit" className="btn btn-main w-full sm:w-auto sm:min-w-48">
              {busy ? "Saving…" : event.id ? "Save changes" : "Save as draft"}
            </button>
          )}
        </div>
      </fieldset>
    </form>
  );
}
