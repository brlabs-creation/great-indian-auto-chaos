import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { hashKey, openSession, readAdmins, readSession, type Admin } from "../admin";
import { allEvents, eventInput, getEvent, publicEvents, qrToken, readSwitches, readUnlocks, redeemQr, replaceQrKey, saveEvent, sealUnlocks, setEventStatus, setSwitch } from "../campaign";
import { db } from "../db";

vi.mock("next/headers", () => ({ cookies: vi.fn(), headers: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const editor: Admin = { name: "ed", role: "editor" };
const boss: Admin = { name: "boss", role: "publisher" };
const local = (offsetDays: number) => new Date(Date.now() + offsetDays * 86_400_000 + 5.5 * 3_600_000).toISOString().slice(0, 16);
const form = (change: object = {}) => ({ slug: "test-event", title: "Test event", body: "Hello", place: "Somewhere", mapId: "highway-fields", environment: "sunset", startsAt: local(-1), endsAt: local(1), clientApproved: false, ...change });
const input = (change: object = {}) => eventInput.parse(form(change));

beforeAll(async () => {
  vi.stubEnv("SESSION_SECRET", "s".repeat(32));
  vi.stubEnv("QR_SECRET", "q".repeat(32));
  vi.stubEnv("ADMIN_KEYS", `ed:editor:${hashKey("test-key-one")}, boss:publisher:${hashKey("test-key-two")}`);
  await db();
});
afterAll(async () => (await db()).close());

describe("admin sessions", () => {
  it("opens with a known key only", () => {
    expect(openSession("wrong")).toBeNull();
    expect(readSession(openSession("test-key-one")!)).toEqual(editor);
  });
  it("ends after its time, when changed, and when the key is removed", () => {
    const token = openSession("test-key-one")!;
    expect(readSession(token, Date.now() + 9 * 3_600_000)).toBeNull();
    expect(readSession(`x${token}`)).toBeNull();
    const keys = process.env.ADMIN_KEYS!;
    vi.stubEnv("ADMIN_KEYS", keys.split(", ")[1]!);
    expect(readSession(token)).toBeNull();
    vi.stubEnv("ADMIN_KEYS", keys);
  });
  it("ignores broken key lines", () => expect(readAdmins(["a:owner:" + "0".repeat(64), "b:editor:short", "nonsense"])).toEqual([]));
});

describe("campaign events", () => {
  it("checks the form", () => {
    expect(eventInput.safeParse(form({ endsAt: local(-2) })).success).toBe(false);
    expect(eventInput.safeParse(form({ title: "<script>" })).success).toBe(false);
    expect(eventInput.safeParse(form({ mapId: "moon" })).success).toBe(false);
    expect(eventInput.safeParse(form({ slug: "Bad Slug" })).success).toBe(false);
  });

  it("goes from draft to live, marks demo content, and logs every step", async () => {
    const saved = await saveEvent(editor, null, 0, input(), null);
    if (!saved.ok) throw new Error(saved.problem);
    const { id } = saved;
    expect(await publicEvents()).toEqual([]);
    await setEventStatus(boss, id, "published");
    // Nobody at the client approved it, so the place stays hidden.
    expect((await publicEvents())![0]).toMatchObject({ demo: true, place: "", when: "live" });
    expect(await saveEvent(editor, id, 2, input({ title: "Changed" }), null)).toEqual({ ok: false, problem: "role" });
    expect(await saveEvent(boss, id, 1, input({ title: "Changed" }), null)).toEqual({ ok: false, problem: "changed" });
    expect(await saveEvent(boss, id, 2, input({ clientApproved: true }), null)).toMatchObject({ ok: true });
    expect((await publicEvents())![0]).toMatchObject({ demo: false, place: "Somewhere" });
    expect(await saveEvent(editor, null, 0, input(), null)).toEqual({ ok: false, problem: "slug" });
    const { query } = await db();
    expect((await query("select action from admin_audit_log order by id")).map((r) => r.action)).toEqual(["create", "publish", "update"]);
    await expect(query("delete from admin_audit_log")).rejects.toThrow(/only be added/);
    await expect(query("update admin_audit_log set action = 'x'")).rejects.toThrow(/only be added/);
  });

  it("drops the client's approval when an editor changes what they approved", async () => {
    const approved = { slug: "approved", clientApproved: true };
    const saved = await saveEvent(boss, null, 0, input(approved), null);
    if (!saved.ok) throw new Error(saved.problem);
    const { id } = saved;
    const save = async (who: Admin, change: object) => {
      const event = (await getEvent(id))!;
      const result = await saveEvent(who, id, event.version, input({ startsAt: form().startsAt, ...approved, ...change }), null);
      return { result, approved: (await getEvent(id))!.clientApproved };
    };
    // Saving without a change keeps it.
    expect(await save(editor, {})).toMatchObject({ result: { ok: true, approvalRemoved: false }, approved: true });
    for (const change of [{ title: "Changed" }, { body: "Free jelly for all" }, { place: "Elsewhere" }, { environment: "day" }, { endsAt: local(5) }, { slug: "approved-2" }]) {
      expect(await save(editor, change), JSON.stringify(change)).toMatchObject({ result: { ok: true, approvalRemoved: true }, approved: false });
      // Only a publisher can say yes again, and that counts as a new approval of the new text.
      expect(await save(boss, change)).toMatchObject({ result: { ok: true, approvalRemoved: false }, approved: true });
      expect(await save(boss, {})).toMatchObject({ approved: true });
    }
    const event = (await getEvent(id))!;
    expect(await saveEvent(editor, id, event.version, input({ ...approved, clientApproved: false }), null)).toEqual({ ok: false, problem: "role" });
    const { query } = await db();
    const log = await query<{ admin_name: string }>("select admin_name from admin_audit_log where action = 'approval_removed' and entity_id = $1", [id]);
    expect(log).toHaveLength(6);
    expect(new Set(log.map((r) => r.admin_name))).toEqual(new Set(["ed"]));
    await query("delete from campaign_events where id = $1", [id]);
  });

  it("accepts only its own QR codes, while the event is live", async () => {
    const { id } = (await allEvents())[0]!;
    const token = (await qrToken(id))!;
    expect((await redeemQr(token))?.id).toBe(id);
    expect(await redeemQr(`${token}x`)).toBeNull();
    expect(await redeemQr("made.up")).toBeNull();
    await setSwitch(boss, "campaign_enabled", false);
    expect((await readSwitches()).campaign_enabled).toBe(false);
    expect(await publicEvents()).toBeNull();
    expect(await redeemQr(token)).toBeNull();
    await setSwitch(boss, "campaign_enabled", true);
    await replaceQrKey(boss, id);
    expect(await redeemQr(token)).toBeNull();
    expect(await redeemQr((await qrToken(id))!)).not.toBeNull();
    const event = (await getEvent(id))!;
    await saveEvent(boss, id, event.version, input({ startsAt: local(-3), endsAt: local(-2), clientApproved: true }), null);
    expect(await redeemQr((await qrToken(id))!)).toBeNull();
  });

  it("keeps unlocks only when signed", () => {
    expect(readUnlocks(sealUnlocks(["sunset"]))).toEqual(["sunset"]);
    expect(readUnlocks("eyJ1IjpbInN1bnNldCJdfQ.fake")).toEqual([]);
  });
});
