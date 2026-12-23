import { randomInt } from "node:crypto";
import { performance } from "node:perf_hooks";
import { CloseCode, Room, ServerError, matchMaker, type AuthContext, type Client, type MessageContext, type RoomException } from "@colyseus/core";
import { DT, RULES, type Role } from "@auto-chaos/game-core";
import {
  CLOSE,
  CODE_ALPHABET,
  CODE_LENGTH,
  CrewState,
  NET,
  Player,
  SimSnapshot,
  cleanName,
  writeSim,
  type ActionError,
  type InputRejectedMessage,
  type MatchEventMessage,
  type MatchRecord,
  type RoomPhase,
} from "@auto-chaos/shared";
import { assignMessage, claimMessage, createOptions, emptyMessage, inputMessage, joinOptions, readyMessage, renameMessage } from "@auto-chaos/shared/messages";
import type { ZodType } from "zod";
import { env } from "./env";
import { KeyedLimiter, TokenBucket } from "./limits";
import { hashRoom, log } from "./log";
import { Match } from "./match";
import { metrics } from "./metrics";
import { FileResultStore, MatchFinalizer } from "./results";

export const finalizer = new MatchFinalizer(new FileResultStore(env.dataDir));

const randomCode = (length: number) => Array.from({ length }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
const creates = new KeyedLimiter(env.createsPerMinute);
const joins = new KeyedLimiter(env.joinsPerMinute);

type Limits = { inputs: TokenBucket; actions: TokenBucket; rejected: number };
type CrewClient = Client<{ userData: Limits }>;

/**
 * One private room for one crew of four.
 * WAITING → READY → COUNTDOWN → PLAYING → RESULTS → (everyone agrees) → WAITING, or CLOSED.
 * The server owns all of it. Browsers only ask, and send the controls of the role they hold.
 */
export class CrewRoom extends Room<{ state: CrewState; client: CrewClient }> {
  override maxClients = NET.crewSize;
  override patchRate = NET.patchMs;
  override maxMessagesPerSecond = NET.messagesPerSecond;
  override state = new CrewState();
  private match: Match | null = null;
  private seedSource: MatchRecord["seedSource"] = "random";
  private joined = 0;
  private closing = false;
  private hash = "";

  override messages = {
    input: (client: CrewClient, raw: unknown) => this.onInput(client, raw),
    claim_role: this.action(claimMessage, (client, { role }) => this.claimRole(client.sessionId, role)),
    release_role: this.action(emptyMessage, (client) => this.releaseRole(client.sessionId)),
    assign_role: this.action(assignMessage, (client, { playerId, role }) => {
      if (client.sessionId !== this.state.hostId) return "not_host";
      return role ? this.claimRole(playerId, role) : this.releaseRole(playerId);
    }),
    ready: this.action(readyMessage, (client, { ready }) => this.setReady(client.sessionId, ready)),
    rename: this.action(renameMessage, (client, { name }) => {
      if (!this.inLobby()) return "wrong_phase";
      const clean = cleanName(name);
      if (!clean) return "bad_payload";
      this.player(client.sessionId)!.name = clean;
      return null;
    }),
    start: this.action(emptyMessage, (client) => this.startMatch(client.sessionId)),
    again: this.action(emptyMessage, (client) => this.playAgain(client.sessionId)),
    /** Lets a browser line its clock up with the server's. */
    clock: () => Date.now(),
    "*": (client: CrewClient) => this.countRejected(client),
  };

  /** Wraps a lobby action with a rate limit, a payload check and a typed refusal. */
  private action<T>(shape: ZodType<T>, run: (client: CrewClient, payload: T) => ActionError | null) {
    return (client: CrewClient, raw: unknown, ctx: MessageContext) => {
      metrics.add("messages");
      let error: ActionError | null = "bad_payload";
      if (!client.userData?.actions.take()) error = "rate_limited";
      else {
        const parsed = shape.safeParse(raw);
        if (parsed.success) error = run(client, parsed.data);
      }
      if (error) return ctx.reject({ code: error });
      return { ok: true };
    };
  }

  /** Runs before a seat is reserved, for creating and joining. */
  static override async onAuth(_token: string, _options: unknown, context: AuthContext) {
    const from = context.ip ?? "unknown";
    const path = typeof context.req?.url === "string" ? context.req.url : "";
    if (path.includes("/create/")) {
      if (!creates.take(from)) throw new ServerError(429, "too_many_requests");
      if (metrics.rooms >= env.maxRooms) throw new ServerError(503, "server_full");
    } else if (!joins.take(from)) throw new ServerError(429, "too_many_requests");
    return true;
  }

  override async onCreate(raw: unknown) {
    const options = createOptions.safeParse(raw ?? {});
    if (!options.success) throw new ServerError(400, "bad_payload");
    let code = randomCode(CODE_LENGTH);
    while ((await matchMaker.query({ roomId: code })).length > 0) code = randomCode(CODE_LENGTH);
    this.roomId = code;
    this.hash = hashRoom(code);
    void this.setPrivate();
    metrics.rooms++;
    metrics.add("rooms_created");

    const s = this.state;
    s.phase = "waiting";
    s.hostId = "";
    s.mapId = RULES.mapId;
    s.rulesetVersion = RULES.version;
    s.round = 0;
    s.graceSeconds = env.reconnectSeconds;
    this.newRoad(options.data.road);
    this.setFixedTimestep(() => this.tick(), RULES.tickRate);
    log.info("room_created", { room: this.hash, rulesetVersion: RULES.version, mapId: RULES.mapId });
  }

  private newRoad(requested?: string) {
    const s = this.state;
    this.match = null;
    this.seedSource = requested ? "requested" : "random";
    s.seed = requested ?? randomCode(5);
    s.round++;
    s.matchId = "";
    s.startAt = 0;
    s.record = "";
    s.expiresAt = Date.now() + NET.waitingExpiryMs;
  }

  // ---- People ----

  private player(id: string): Player | undefined {
    return this.state.players.get(id);
  }

  private everyone(): [string, Player][] {
    return [...this.state.players.entries()] as [string, Player][];
  }

  private inLobby() {
    return this.state.phase === "waiting" || this.state.phase === "ready";
  }

  private inMatch() {
    return this.state.phase === "countdown" || this.state.phase === "playing";
  }

  override onJoin(client: CrewClient, raw: unknown) {
    const options = joinOptions.safeParse(raw ?? {});
    client.userData = { inputs: new TokenBucket(NET.inputsPerSecond, NET.inputsPerSecond), actions: new TokenBucket(NET.actionsPerSecond * 2, NET.actionsPerSecond), rejected: 0 };
    const p = new Player();
    p.order = this.joined++;
    p.name = (options.success && cleanName(options.data.name)) || `Player ${p.order + 1}`;
    p.role = "";
    p.ready = false;
    p.status = "online";
    p.autopilot = false;
    p.graceEndsAt = 0;
    p.ack = -1;
    this.state.players.set(client.sessionId, p);
    if (!this.state.hostId) this.state.hostId = client.sessionId;
    this.state.expiresAt = Date.now() + NET.waitingExpiryMs;
    this.refreshPhase();
    metrics.players++;
    metrics.add("players_joined");
    log.info("player_joined", { room: this.hash, player: client.sessionId, players: this.state.players.size });
  }

  /** The connection broke. The seat stays theirs for the grace time, and autopilot covers a running match. */
  override onDrop(client: CrewClient, code?: number) {
    const p = this.player(client.sessionId);
    // Nobody can come back to a room that is closing. onLeave runs next.
    if (!p || this.closing || code === CloseCode.SERVER_SHUTDOWN) return;
    metrics.players--;
    metrics.add("disconnects");
    p.status = "away";
    p.graceEndsAt = Date.now() + env.reconnectSeconds * 1000;
    log.info("player_dropped", { room: this.hash, player: client.sessionId, role: p.role, phase: this.state.phase, code });
    this.allowReconnection(client, env.reconnectSeconds);
    if (this.state.phase === "playing") this.cover(client.sessionId, p);
    else if (this.state.phase === "countdown") this.cancelCountdown();
    if (this.state.phase !== "playing" && this.state.phase !== "results") {
      p.ready = false;
      this.refreshPhase();
    }
  }

  override onReconnect(client: CrewClient) {
    metrics.players++;
    metrics.add("reconnects");
    const p = this.player(client.sessionId);
    if (!p) return;
    p.status = "online";
    p.graceEndsAt = 0;
    if (p.autopilot && p.role && this.match) this.match.handBack(p.role, client.sessionId, Date.now(), true);
    p.autopilot = false;
    this.refreshPhase();
    log.info("player_reconnected", { room: this.hash, player: client.sessionId, role: p.role, phase: this.state.phase });
  }

  /** Gone for good: they pressed Leave, or the grace time ran out. */
  override onLeave(client: CrewClient, code?: number) {
    const p = this.player(client.sessionId);
    if (!p) return;
    if (p.status === "online") metrics.players--;
    else metrics.add("reconnects_failed");
    log.info("player_left", { room: this.hash, player: client.sessionId, role: p.role, phase: this.state.phase, code });
    p.graceEndsAt = 0;
    p.ready = false;
    if (this.state.phase === "countdown") this.cancelCountdown();
    if (this.state.phase === "playing" || this.state.phase === "results") {
      p.status = "gone";
      if (this.state.phase === "playing") this.cover(client.sessionId, p);
    } else this.state.players.delete(client.sessionId);
    if (this.state.hostId === client.sessionId) this.passHost();
    this.refreshPhase();
    if (this.state.phase === "results") this.resetIfAgreed();
  }

  /** The longest-present connected player becomes host. */
  private passHost() {
    const next = this.everyone()
      .filter(([, p]) => p.status !== "gone")
      .sort(([, a], [, b]) => Number(b.status === "online") - Number(a.status === "online") || a.order - b.order)[0];
    this.state.hostId = next?.[0] ?? "";
  }

  private cover(id: string, p: Player) {
    if (!p.role || !this.match || this.match.sim.finished) return;
    this.match.handOver(p.role, id);
    p.autopilot = true;
  }

  // ---- Lobby ----

  private claimRole(id: string, role: Role): ActionError | null {
    if (!this.inLobby()) return "wrong_phase";
    const p = this.player(id);
    if (!p) return "unknown_player";
    if (this.everyone().some(([other, q]) => other !== id && q.role === role)) return "role_taken";
    if (p.role !== role) {
      p.role = role;
      p.ready = false;
    }
    this.refreshPhase();
    return null;
  }

  private releaseRole(id: string): ActionError | null {
    if (!this.inLobby()) return "wrong_phase";
    const p = this.player(id);
    if (!p) return "unknown_player";
    p.role = "";
    p.ready = false;
    this.refreshPhase();
    return null;
  }

  private setReady(id: string, ready: boolean): ActionError | null {
    if (!this.inLobby()) return "wrong_phase";
    const p = this.player(id)!;
    if (ready && !p.role) return "no_role";
    p.ready = ready;
    this.refreshPhase();
    return null;
  }

  private crewReady() {
    const all = this.everyone();
    return all.length === NET.crewSize && all.every(([, p]) => p.status === "online" && p.ready && p.role) && new Set(all.map(([, p]) => p.role)).size === NET.crewSize;
  }

  /** WAITING and READY follow from who is here. Nothing else can set them. */
  private refreshPhase() {
    if (this.inLobby()) this.setPhase(this.crewReady() ? "ready" : "waiting");
  }

  private setPhase(phase: RoomPhase) {
    if (this.state.phase === phase) return;
    log.debug("phase", { room: this.hash, from: this.state.phase, to: phase });
    this.state.phase = phase;
  }

  private startMatch(id: string): ActionError | null {
    if (id !== this.state.hostId) return "not_host";
    if (!this.inLobby()) return "wrong_phase";
    if (!this.crewReady()) return "crew_not_ready";
    const now = Date.now();
    const seats = Object.fromEntries(this.everyone().map(([playerId, p]) => [p.role, { playerId, name: p.name }])) as Record<Role, { playerId: string; name: string }>;
    this.match = new Match(this.state.seed, seats, now + NET.countdownMs);
    const sim = new SimSnapshot();
    for (const h of this.match.sim.hazards) sim.hazards.push(h);
    for (const d of this.match.sim.drops) sim.drops.push(Number(d));
    writeSim(sim, this.match.sim, this.match.controls);
    this.state.sim = sim;
    for (const [, p] of this.everyone()) p.ack = -1;
    this.state.matchId = this.match.id;
    this.state.startAt = now + NET.countdownMs;
    this.setPhase("countdown");
    void this.lock();
    metrics.add("matches_started");
    log.info("match_started", { room: this.hash, matchId: this.match.id, seed: this.match.seed, ...Match.rules, startAt: this.state.startAt });
    return null;
  }

  private cancelCountdown() {
    log.info("countdown_cancelled", { room: this.hash, matchId: this.state.matchId });
    this.match = null;
    this.state.matchId = "";
    this.state.startAt = 0;
    this.state.expiresAt = Date.now() + NET.waitingExpiryMs;
    this.setPhase("waiting");
    metrics.add("matches_abandoned");
    void this.unlock();
  }

  /** In RESULTS, `ready` means "I want another run". */
  private playAgain(id: string): ActionError | null {
    if (this.state.phase !== "results") return "wrong_phase";
    this.player(id)!.ready = true;
    this.resetIfAgreed();
    return null;
  }

  private resetIfAgreed() {
    const here = this.everyone().filter(([, p]) => p.status !== "gone");
    if (here.length === 0 || !here.every(([, p]) => p.ready)) return;
    for (const [id, p] of this.everyone()) {
      if (p.status === "gone") this.state.players.delete(id);
      p.autopilot = false;
      p.ready = p.status === "online";
    }
    this.newRoad();
    this.setPhase("waiting");
    this.refreshPhase();
    void this.unlock();
  }

  // ---- Match ----

  private onInput(client: CrewClient, raw: unknown) {
    metrics.add("messages");
    const reject = (seq: number, reason: InputRejectedMessage["reason"]) => {
      this.countRejected(client);
      client.send("input_rejected", { seq, reason } satisfies InputRejectedMessage);
    };
    const limits = client.userData!;
    if (!limits.inputs.take()) {
      // Say so once per burst. Answering every message would double the flood.
      if (limits.rejected++ % NET.inputsPerSecond === 0) client.send("input_rejected", { seq: -1, reason: "rate_limited" } satisfies InputRejectedMessage);
      metrics.add("inputs_rejected");
      return;
    }
    const parsed = inputMessage.safeParse(raw);
    if (!parsed.success) return reject(-1, "bad_payload");
    const { role, seq, input } = parsed.data;
    if (this.state.phase !== "playing" || !this.match) return reject(seq, "wrong_phase");
    const now = Date.now();
    const p = this.player(client.sessionId)!;
    if (p.autopilot && p.role === role) {
      this.match.handBack(role, client.sessionId, now, false);
      p.autopilot = false;
    }
    const refused = this.match.accept(client.sessionId, role, seq, input, now);
    if (refused) return reject(seq, refused);
    p.ack = seq;
    metrics.add("inputs_accepted");
  }

  private countRejected(client: CrewClient) {
    if (client.userData) client.userData.rejected++;
    metrics.add("inputs_rejected");
  }

  private tick() {
    const now = Date.now();
    const { phase } = this.state;
    if (phase === "countdown" && now >= this.state.startAt) this.setPhase("playing");
    else if (phase === "playing") this.play(now);
    else if (phase !== "countdown" && now >= this.state.expiresAt) this.close();
  }

  private play(now: number) {
    const match = this.match!;
    const began = performance.now();
    for (const role of match.silentRoles(now)) {
      const seat = this.everyone().find(([, p]) => p.role === role);
      if (seat) this.cover(...seat);
      log.info("seat_silent", { room: this.hash, matchId: match.id, role, tick: match.sim.tick });
    }
    const { events, expired } = match.step(now);
    writeSim(this.state.sim, match.sim, match.controls);
    metrics.tick(performance.now() - began);
    for (const role of expired) {
      metrics.add("inputs_expired");
      log.debug("input_expired", { matchId: match.id, role, tick: match.sim.tick });
    }
    if (events.length > 0) {
      this.broadcast("match_event", { matchId: match.id, tick: match.sim.tick, serverTime: now, events } satisfies MatchEventMessage, { afterNextPatch: true });
      for (const e of events) if (e.points !== 0 && e.type !== "drop") log.debug("match_event", { matchId: match.id, tick: match.sim.tick, type: e.type, points: e.points, score: match.sim.score });
    }
    if (match.sim.finished) void this.finish(match, now);
  }

  private async finish(match: Match, now: number) {
    const crew = match.crewRecords();
    const result = match.result();
    const draft: MatchRecord = {
      matchId: match.id,
      roomIdHash: this.hash,
      ...Match.rules,
      seed: match.seed,
      seedSource: this.seedSource,
      startedAt: this.state.startAt,
      endedAt: now,
      crewStatus: crew.some((c) => c.autopilotTicks > 0) ? "assisted" : "full_crew",
      crew,
      result,
    };
    for (const [, p] of this.everyone()) {
      p.ready = false;
      p.autopilot = false;
    }
    this.state.expiresAt = now + NET.resultsExpiryMs;
    this.setPhase("results");
    // Stored even if the whole crew has just lost its connection.
    let record = draft;
    try {
      ({ record } = await finalizer.finalizeMatch(draft, match.inputs));
      metrics.add("matches_finished");
      log.info("match_finished", { room: this.hash, matchId: match.id, seed: match.seed, ...Match.rules, score: result.score, reason: result.reason, durationMs: result.durationMs, crewStatus: draft.crewStatus, inputs: match.inputs.length, simSeconds: match.sim.tick * DT });
    } catch (error) {
      metrics.add("errors");
      log.error("match_not_stored", { matchId: match.id, message: String(error) });
    }
    if (this.state.matchId === match.id) this.state.record = JSON.stringify(record);
  }

  // ---- End of the room ----

  private close() {
    if (this.closing) return;
    this.closing = true;
    this.setPhase("closed");
    log.info("room_expired", { room: this.hash });
    this.broadcastPatch();
    void this.disconnect(CLOSE.roomExpired);
  }

  override onDispose() {
    if (this.match && this.inMatch()) {
      metrics.add("matches_abandoned");
      log.warn("match_abandoned", { room: this.hash, matchId: this.match.id, tick: this.match.sim.tick });
    }
    metrics.rooms--;
    metrics.add("rooms_closed");
    log.info("room_closed", { room: this.hash });
  }

  override onUncaughtException(error: RoomException, method: string) {
    metrics.add("errors");
    log.error("room_error", { room: this.hash, method, message: error.message, cause: String(error.cause ?? "") });
  }
}
