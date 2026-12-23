import "server-only";
import { createHash } from "node:crypto";
import { sameText, seal, unseal } from "@auto-chaos/shared/signing";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Query } from "./db";
import { json } from "./db";
import { env } from "./env";

/** Each role can do everything the one before it can. */
export const ADMIN_ROLES = ["viewer", "editor", "publisher"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];
export type Admin = { name: string; role: AdminRole };
type Entry = Admin & { hash: string };

const COOKIE = "chaos-admin";
const HOURS = 8;

export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

export function readAdmins(lines: readonly string[]): Entry[] {
  return lines.flatMap((line) => {
    const [name, role, hash, extra] = line.split(":");
    const ok = name && /^[\w .-]{1,40}$/.test(name) && ADMIN_ROLES.includes(role as AdminRole) && /^[0-9a-f]{64}$/.test(hash ?? "") && extra === undefined;
    return ok ? [{ name, role: role as AdminRole, hash: hash! }] : [];
  });
}

export const adminIsSetUp = () => env.sessionSecret.length >= 32 && readAdmins(env.adminKeys).length > 0;

export function openSession(key: string, now = Date.now()): string | null {
  const hash = hashKey(key);
  const found = readAdmins(env.adminKeys).find((a) => sameText(a.hash, hash));
  return found && adminIsSetUp() ? seal(env.sessionSecret, "admin", { h: hash.slice(0, 24), x: now + HOURS * 3_600_000 }) : null;
}

/** Looks the key up again each time, so removing it from the settings also ends its sessions. */
export function readSession(token: string, now = Date.now()): Admin | null {
  const data = unseal(env.sessionSecret, "admin", token) as { h?: unknown; x?: unknown } | null;
  if (!data || typeof data.h !== "string" || data.h.length !== 24 || typeof data.x !== "number" || data.x < now) return null;
  const found = readAdmins(env.adminKeys).find((a) => a.hash.startsWith(data.h as string));
  return found ? { name: found.name, role: found.role } : null;
}

export async function setSession(token: string | null) {
  const jar = await cookies();
  const secure = (await headers()).get("x-forwarded-proto") === "https";
  if (token) jar.set(COOKIE, token, { httpOnly: true, sameSite: "strict", secure, path: "/", maxAge: HOURS * 3600 });
  else jar.delete(COOKIE);
}

export async function currentAdmin(): Promise<Admin | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? readSession(token) : null;
}

export const can = (admin: Admin, role: AdminRole) => ADMIN_ROLES.indexOf(admin.role) >= ADMIN_ROLES.indexOf(role);

/** Call first in every admin page and every admin action. */
export async function requireAdmin(role: AdminRole = "viewer"): Promise<Admin> {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  if (!can(admin, role)) throw new Error("This admin role cannot do that");
  return admin;
}

/** Written in the same transaction as the change, so one never exists without the other. */
export async function audit(query: Query, admin: Admin, action: string, type: string, id: string, before: unknown, after: unknown) {
  await query("insert into admin_audit_log (admin_name, action, entity_type, entity_id, before, after) values ($1, $2, $3, $4, $5::text::jsonb, $6::text::jsonb)", [admin.name, action, type, id, json(before), json(after)]);
}
