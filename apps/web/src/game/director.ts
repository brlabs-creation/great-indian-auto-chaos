import { PhaseMachine, ROLES, RULES, objectiveProgress, openFork, type Role, type SimEvent } from "@auto-chaos/game-core";
import { audio } from "./audio/engine";
import { NET, type CrewState } from "@auto-chaos/shared";
import { ControlPad, actionForKey } from "./controls";
import { online } from "./online/client";
import { me, serverNow, useOnline } from "./online/store";
import { LocalSession } from "./session/localSession";
import type { GameSession } from "./session/session";
import { useGame, type Fault, type Hud, type Quality, type SeatMode, type Tone } from "./store";

const COUNTDOWN_S = 3;
const HUD_INTERVAL_S = 0.1;
const RESULTS_DELAY_S = 2.4;
const TOAST_MS = 1700;
const BEST_KEY = `auto-chaos:best:${RULES.version}`;
const SETTINGS_KEY = "auto-chaos:settings";

const rolesFor = (mode: SeatMode): readonly Role[] => (mode === "all" ? ROLES : mode === "watch" ? [] : [mode]);

const newSeed = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");

/** Storage can be blocked in private windows. The game must still run. */
const storage = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {}
  },
};

const HAZARD_NAME = { pothole: "Pothole", breaker: "Speed breaker", water: "Water", barrier: "Barrier", traffic: "Traffic" } as const;
const ABILITY_NAME = { shield: "Jelly Shield", turbo: "Turbo", magnet: "Jelly Magnet" } as const;

function describe(e: SimEvent): { text: string; tone: Tone; say?: boolean } | null {
  const hazard = e.hazard ? HAZARD_NAME[e.hazard] : "";
  switch (e.type) {
    case "major_hit":
      return { text: e.braced ? `${hazard} crash, but you held on` : `${hazard} crash!`, tone: "bad", say: true };
    case "minor_hit":
      return { text: e.braced ? `${hazard} hit, but you held on` : `${hazard} hit`, tone: "bad", say: true };
    case "splash":
      return { text: "Slippery!", tone: "info" };
    case "perfect_bounce":
      return { text: "Perfect bounce", tone: "good" };
    case "smooth_breaker":
      return { text: "Smooth and slow", tone: "good" };
    case "shield_block":
      return { text: "Shield saved you", tone: "good", say: true };
    case "avoid_major":
      return { text: "Close call", tone: "good" };
    case "ping":
      return { text: `${hazard} ahead!`, tone: "info", say: true };
    case "ping_empty":
      return { text: "Road looks clear", tone: "info" };
    case "fork_entered":
      return { text: e.risky ? "Risky shortcut!" : e.fallback ? "No call made: safe road" : "Safe road", tone: "info", say: true };
    case "risky_complete":
      return { text: "Shortcut survived", tone: "good", say: true };
    case "ability_on":
      return { text: `${ABILITY_NAME[e.ability!]} on`, tone: "good", say: true };
    case "ability_denied":
      return { text: `${ABILITY_NAME[e.ability!]} not ready`, tone: "info" };
    case "objective":
      return { text: "Crew goal done", tone: "good", say: true };
    default:
      return null;
  }
}

/** Runs the round: phases, clock, sounds, HUD updates and settings. The scene calls tick() once per frame. */
class Director {
  session: GameSession | null = null;
  readonly pad = new ControlPad((role, input) => {
    if (this.phases.phase === "playing") this.session?.send(role, input);
  });
  /** Frame timings for the developer panel. */
  readonly perf = { fps: 0, worstMs: 0, calls: 0, triangles: 0 };
  private readonly phases = new PhaseMachine((phase) => useGame.setState({ phase }));
  private countdownLeft = 0;
  private hudIn = 0;
  private endIn = 0;
  private toastId = 0;
  /** Server time when an online match starts. 0 in practice. */
  private startAt = 0;
  private beatIn = 0;

  constructor() {
    online.events = {
      onRoad: (session) => this.show(session, session.seed),
      onChange: (state) => this.follow(state),
      onEnd: () => this.stopOnline(),
    };
  }

  get isOnline() {
    return useOnline.getState().link !== "off";
  }

  /** Called once by the page. `road` replays a shared road. */
  boot(options: { road?: string | null; calm: boolean; weakDevice: boolean }) {
    if (this.phases.phase !== "boot") return;
    let saved: Partial<{ muted: boolean; volume: number; calm: boolean; quality: Quality }> = {};
    try {
      const parsed: unknown = JSON.parse(storage.get(SETTINGS_KEY) ?? "{}");
      if (parsed && typeof parsed === "object") saved = parsed;
    } catch {}
    const quality = saved.quality === "high" || saved.quality === "low" ? saved.quality : "auto";
    const volume = typeof saved.volume === "number" && saved.volume >= 0 && saved.volume <= 1 ? saved.volume : 0.8;
    const muted = saved.muted === true;
    useGame.setState({
      calm: typeof saved.calm === "boolean" ? saved.calm : options.calm,
      muted,
      volume,
      quality,
      tier: quality === "auto" ? (options.weakDevice ? "low" : "high") : quality,
      best: Number(storage.get(BEST_KEY)) || 0,
    });
    audio.setVolume(muted ? 0 : volume);
    const seed = /^[A-Z0-9]{3,12}$/.test(options.road ?? "") ? options.road! : newSeed();
    this.prepare(seed, "watch");
    this.phases.go("loading");
  }

  /** Models, fonts and the first frame are in place. */
  loaded() {
    this.phases.go("role_select");
  }

  fail(fault: Fault) {
    if (this.phases.phase === "playing" || this.phases.phase === "countdown") this.pause();
    // Taking the broken scene down also stops the graphics. That must not hide the real reason.
    if (useGame.getState().fault !== "load_failed") useGame.setState({ fault });
  }

  recovered() {
    useGame.setState({ fault: null });
  }

  private prepare(seed: string, mode: SeatMode) {
    this.show(new LocalSession(seed, rolesFor(mode)), seed);
  }

  private show(session: GameSession, seed: string) {
    this.session = session;
    this.endIn = 0;
    useGame.setState((s) => ({ seed, runId: s.runId + 1, hud: this.readHud(), result: null, toasts: [], newBest: false, menuOpen: false, announcement: "" }));
  }

  /** Moves this browser to whatever phase the server's room is in. */
  private follow(state: CrewState) {
    const here = this.phases.phase;
    this.startAt = state.startAt;
    if (state.phase === "countdown" || state.phase === "playing" || state.phase === "results") {
      if (here !== "role_select") return;
      useGame.setState({ mode: me(useOnline.getState().room)?.role || "watch", menuOpen: false });
      // Coming back after a reload lands in the middle of a match, or right at its results.
      if (state.phase !== "countdown") this.phases.go("playing");
      else if (this.phases.go("countdown")) {
        this.countdownLeft = COUNTDOWN_S + 1;
        useGame.setState({ countdown: COUNTDOWN_S, announcement: "Starting soon" });
      }
    } else if (here !== "role_select") this.stopOnline();
  }

  private stopOnline() {
    this.pad.releaseAll();
    useGame.setState({ menuOpen: false });
    this.phases.go("role_select");
  }

  /** Back to practice mode with a road of our own. */
  leaveRoom() {
    online.leave();
    this.startAt = 0;
    this.stopOnline();
    this.prepare(newSeed(), "watch");
  }

  start(mode: SeatMode, seed = useGame.getState().seed) {
    if (this.phases.phase !== "role_select" && this.phases.phase !== "results") return;
    audio.unlock();
    useGame.setState({ mode });
    this.prepare(seed, mode);
    this.beginCountdown();
  }

  /** Same seats, new or repeated road. */
  again(sameRoad: boolean) {
    this.start(useGame.getState().mode, sameRoad ? useGame.getState().seed : newSeed());
  }

  toSeats() {
    this.pad.releaseAll();
    if (this.phases.go("role_select")) this.prepare(useGame.getState().seed, "watch");
  }

  private beginCountdown() {
    if (!this.phases.go("countdown")) return;
    this.countdownLeft = COUNTDOWN_S;
    useGame.setState({ countdown: COUNTDOWN_S, announcement: "Starting in 3" });
    audio.countdown(COUNTDOWN_S);
  }

  pause() {
    if (this.isOnline) return;
    // Once the run has ended there is nothing left to pause.
    if (this.session?.state.finished) return;
    if (this.phases.go("paused")) this.pad.releaseAll();
  }

  resume() {
    if (this.phases.phase !== "paused") return;
    audio.unlock();
    this.beginCountdown();
  }

  togglePause() {
    if (this.isOnline) return useGame.setState((s) => ({ menuOpen: !s.menuOpen }));
    if (this.phases.phase === "paused") this.resume();
    else this.pause();
  }

  set(settings: Partial<{ muted: boolean; volume: number; calm: boolean; quality: Quality }>) {
    useGame.setState(settings);
    const { muted, volume, calm, quality } = useGame.getState();
    if (settings.quality && settings.quality !== "auto") useGame.setState({ tier: settings.quality });
    audio.setVolume(muted ? 0 : volume);
    storage.set(SETTINGS_KEY, JSON.stringify({ muted, volume, calm, quality }));
  }

  /** Returns true when the key belongs to the game, so the page can stop it from scrolling. */
  key(code: string, down: boolean, repeat: boolean): boolean {
    const phase = this.phases.phase;
    if (down && !repeat && (code === "Escape" || code === "KeyP") && (phase === "playing" || phase === "countdown" || phase === "paused")) {
      this.togglePause();
      return true;
    }
    if (phase !== "playing" && phase !== "countdown") {
      if (!down) this.pad.releaseSource(`key:${code}`);
      return false;
    }
    if (down && !repeat && code === "KeyM") this.set({ muted: !useGame.getState().muted });
    const action = actionForKey(code, useGame.getState().mode);
    if (!action) return false;
    if (down && !repeat) this.pad.press(action, `key:${code}`);
    if (!down) this.pad.release(action, `key:${code}`);
    return true;
  }

  /** Advances the round by real time and returns the events the scene should show this frame. */
  tick(dt: number): readonly SimEvent[] {
    const session = this.session;
    if (!session) return [];
    const phase = this.phases.phase;
    let events: SimEvent[] = [];

    if (phase === "countdown") {
      const before = Math.ceil(this.countdownLeft);
      // Online everyone counts to the same server time. Alone, a slow first frame must not swallow the countdown.
      if (this.startAt) this.countdownLeft = (this.startAt - serverNow()) / 1000;
      else this.countdownLeft -= Math.min(dt, 0.1);
      const now = Math.min(COUNTDOWN_S, Math.ceil(this.countdownLeft));
      if (now < before) {
        audio.countdown(now);
        useGame.setState({ countdown: Math.max(0, now) });
      }
      if (this.countdownLeft <= 0 && this.phases.go("playing")) {
        useGame.setState({ announcement: "Go!" });
        this.pad.sync();
      }
    } else if (phase === "playing") {
      events = session.advance(dt);
      for (const e of events) this.onEvent(e);
      if (session.state.finished) {
        this.endIn -= dt;
        if (this.endIn <= 0) this.finish(session);
      }
      const { mode } = useGame.getState();
      this.beatIn -= dt;
      if (this.isOnline && this.beatIn <= 0 && mode !== "all" && mode !== "watch") {
        this.beatIn = NET.heartbeatMs / 1000;
        this.pad.heartbeat(mode);
      }
      this.hudIn -= dt;
      if (this.hudIn <= 0) {
        this.hudIn = HUD_INTERVAL_S;
        useGame.setState({ hud: this.readHud() });
      }
    }
    audio.update(session.view.speed, phase === "playing" && !session.state.finished, session.state.abilities.turbo.active > 0);
    return events;
  }

  private onEvent(e: SimEvent) {
    audio.play(e);
    if (e.type === "finish") {
      this.endIn = RESULTS_DELAY_S;
      this.pad.releaseAll();
    }
    if ((e.type === "major_hit" || e.type === "minor_hit") && !useGame.getState().calm) navigator.vibrate?.(e.type === "major_hit" ? 120 : 45);
    if (e.type === "fork_open") useGame.setState({ announcement: "Road splits ahead. Navigator, choose left or right." });
    const info = describe(e);
    if (!info) return;
    const id = this.toastId++;
    useGame.setState((s) => ({
      toasts: [...s.toasts.slice(-2), { id, text: info.text, points: e.points, tone: info.tone }],
      announcement: info.say ? info.text : s.announcement,
    }));
    setTimeout(() => useGame.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), TOAST_MS);
  }

  private finish(session: GameSession) {
    const result = session.result();
    if (!result || !this.phases.go("results")) return;
    const { best, mode } = useGame.getState();
    const newBest = !this.isOnline && mode !== "watch" && result.score > best;
    if (newBest) storage.set(BEST_KEY, String(result.score));
    useGame.setState({ result, newBest, best: newBest ? result.score : best, toasts: [], menuOpen: false });
  }

  private readHud(): Hud | null {
    if (!this.session) return null;
    const { state: st, course } = this.session;
    const fork = openFork(course, st);
    const next = course.forks.find((f) => f.start > st.s);
    const ability = (id: "shield" | "turbo" | "magnet") => ({ ...st.abilities[id] });
    return {
      score: st.score,
      secondsLeft: Math.max(0, Math.ceil(RULES.maxDurationS - st.elapsed)),
      stability: st.stability,
      progress: Math.min(1, st.s / course.length),
      lean: st.lean,
      speed: st.speed,
      objective: { kind: course.objective.kind, target: course.objective.target, done: Math.min(objectiveProgress(course, st), course.objective.target), complete: st.objectiveDone },
      abilities: { shield: ability("shield"), turbo: ability("turbo"), magnet: ability("magnet") },
      selected: st.selectedAbility,
      pingCooldown: st.pingCooldown,
      bounceCooldown: st.bounceCooldown,
      fork: fork ? { risky: fork.risky, choice: st.routeChoice, timeLeft: (fork.start - st.s) / Math.max(st.speed, 1) } : null,
      nextSplit: next ? Math.ceil((next.start - st.s) / 10) * 10 : null,
    };
  }
}

export const director = new Director();
