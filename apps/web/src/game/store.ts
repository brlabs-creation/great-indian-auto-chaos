import type { AbilityId, HazardKind, Lane, ObjectiveKind, Phase, Role, RunResult, Side } from "@auto-chaos/game-core";
import type { Environment, Look } from "@auto-chaos/shared";
import { create } from "zustand";

/** One role, every role at once, or none (watch the autopilot). */
export type SeatMode = Role | "all" | "watch";
/** How much of the world is drawn. */
export type Tier = "high" | "medium" | "low";
/** The player's choice. `auto` follows the device. */
export type Quality = "auto" | Tier;
export type Tone = "good" | "bad" | "info";
export type Toast = { id: number; text: string; points: number; tone: Tone };

export type Steering = "slide" | "buttons";

export type LaneMap = {
  /** `ahead` is in metres. */
  hazards: { id: number; kind: HazardKind; x: number; ahead: number }[];
  drops: { id: number; x: number; ahead: number }[];
  split: number | null;
  markedUntil: number;
};

export type Hud = {
  score: number;
  secondsLeft: number;
  stability: number;
  progress: number;
  lean: number;
  speed: number;
  objective: { kind: ObjectiveKind; done: number; target: number; complete: boolean };
  abilities: Record<AbilityId, { charges: number; cooldown: number; active: number }>;
  selected: AbilityId;
  pingCooldown: number;
  bounceCooldown: number;
  fork: { risky: Side; choice: Side | null; timeLeft: number } | null;
  mark: Lane | null;
  /** Only filled for the Navigator. */
  map: LaneMap | null;
  /** Metres to the next split, or null when none is left. */
  nextSplit: number | null;
};

export type Fault = "unsupported" | "context_lost" | "load_failed";

type GameStore = {
  phase: Phase;
  /** Colours of the world and what this guest wears. Cosmetic only. */
  environment: Environment;
  look: Look;
  mode: SeatMode;
  seed: string;
  /** Changes on every new run so the 3D world is rebuilt for the new road. */
  runId: number;
  countdown: number;
  hud: Hud | null;
  toasts: Toast[];
  /** Spoken by screen readers. */
  announcement: string;
  result: RunResult | null;
  best: number;
  newBest: boolean;
  /** Online matches cannot be paused, so the menu opens over a running game. */
  menuOpen: boolean;
  fault: Fault | null;
  muted: boolean;
  volume: number;
  calm: boolean;
  quality: Quality;
  steering: Steering;
  /** What is really in use after device detection and the frame-rate governor. */
  tier: Tier;
  /** How much of the 3D scene is loaded, from 0 to 1. Counts finished steps, not time. */
  loaded: number;
  /** True once the scene has been drawn. The menus do not wait for it. */
  ready: boolean;
  /** Someone pressed start before the scene was ready. */
  waiting: boolean;
};

export const useGame = create<GameStore>(() => ({
  phase: "boot",
  environment: "day",
  look: "none",
  mode: "driver",
  seed: "",
  runId: 0,
  countdown: 3,
  hud: null,
  toasts: [],
  announcement: "",
  result: null,
  best: 0,
  newBest: false,
  menuOpen: false,
  fault: null,
  muted: false,
  volume: 0.8,
  calm: false,
  quality: "auto",
  steering: "buttons",
  tier: "high",
  loaded: 0,
  ready: false,
  waiting: false,
}));
