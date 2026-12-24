"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CHALLENGE_ID } from "@auto-chaos/shared";
import { openSession, requireAdmin, setSession } from "@/server/admin";
import { SWITCHES, eventInput, replaceQrKey, saveEvent, saveImage, setEventStatus, setSwitch, type Switch } from "@/server/campaign";
import { allow, visitor } from "@/server/limits";
import { cancelChallenge, flagMatch } from "@/server/moderate";

/*
 * Next.js only accepts these calls from our own pages (it compares Origin with Host), and the session cookie is SameSite=Strict.
 * Every action checks the admin's role again on the server.
 */
export type FormState = { error?: string; fields?: Record<string, string>; values?: Record<string, string>; saved?: boolean };

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  if (!allow(`admin-login:${await visitor()}`, 6)) return { error: "Too many tries. Wait a minute." };
  const token = openSession(String(form.get("key") ?? ""));
  if (!token) return { error: "That key is not right." };
  await setSession(token);
  redirect("/admin");
}

export async function signOut() {
  await setSession(null);
  redirect("/admin/login");
}

const PROBLEM = {
  changed: "Someone else changed this event while you were editing. Open it again to see their version.",
  slug: "Another event already uses this address.",
  role: "Only a publisher can change a published event or mark it as approved.",
  missing: "This event no longer exists.",
};

export async function submitEvent(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin("editor");
  const values = Object.fromEntries([...form].filter((e): e is [string, string] => typeof e[1] === "string" && !e[0].startsWith("$")));
  const parsed = eventInput.safeParse({ ...values, clientApproved: values.clientApproved === "on" });
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0])] ??= issue.message;
    return { error: "Check the marked fields.", fields, values };
  }
  let image: { id: string } | "remove" | null = values.removeImage === "on" ? "remove" : null;
  const file = form.get("image");
  if (file instanceof File && file.size > 0) {
    image = await saveImage(file);
    if (!image) return { error: "That picture could not be read. Use a JPG, PNG or WebP under 6 MB.", values };
  }
  const id = z.uuid().safeParse(values.id);
  const result = await saveEvent(admin, id.success ? id.data : null, Number(values.version) || 0, parsed.data, image);
  if (!result.ok) return { error: PROBLEM[result.problem], values };
  revalidatePath("/admin", "layout");
  redirect(`/admin/events/${result.id}?saved=1${result.approvalRemoved ? "&approval=removed" : ""}`);
}

const uuid = (form: FormData, name = "id") => z.uuid().parse(form.get(name));
const done = () => revalidatePath("/admin", "layout");

export async function publishEvent(form: FormData) {
  await setEventStatus(await requireAdmin("publisher"), uuid(form), form.get("status") === "published" ? "published" : "unpublished");
  done();
}
export async function newQr(form: FormData) {
  await replaceQrKey(await requireAdmin("publisher"), uuid(form));
  done();
}
export async function flipSwitch(form: FormData) {
  const admin = await requireAdmin("publisher");
  const key = z.enum(Object.keys(SWITCHES) as [Switch, ...Switch[]]).parse(form.get("key"));
  await setSwitch(admin, key, form.get("on") === "true");
  done();
}
export async function removeChallenge(form: FormData) {
  await cancelChallenge(await requireAdmin("editor"), z.string().regex(CHALLENGE_ID).parse(form.get("id")));
  done();
}
export async function setFlag(form: FormData) {
  await flagMatch(await requireAdmin("editor"), uuid(form, "match"), form.get("on") === "true");
  done();
}
