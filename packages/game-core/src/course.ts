import { createRng, type Rng } from "./rng";
import { RULES } from "./rules";
import type { Branch, Drop, Fork, Hazard, HazardKind, Objective, VehicleKind } from "./types";

export const FORK_LENGTH = 200;
export const FORK_RAMP = 55;
/** How far each branch centre sits from the main centre line once the road has split. */
export const FORK_SPREAD = 9.5;

export type Course = {
  seed: string;
  length: number;
  hazards: Hazard[];
  drops: Drop[];
  forks: Fork[];
  objective: Objective;
  /** Curvature (1/m) at every whole metre. Positive turns right. */
  curvature: Float32Array;
};

const LANES = [-RULES.road.laneOffset, 0, RULES.road.laneOffset] as const;

const SHAPE: Record<HazardKind, { halfWidth: number; halfLength: number; major: boolean }> = {
  pothole: { halfWidth: 0.85, halfLength: 0.7, major: false },
  breaker: { halfWidth: RULES.road.halfWidth, halfLength: 0.5, major: false },
  water: { halfWidth: 1.4, halfLength: 1.8, major: false },
  barrier: { halfWidth: 1.2, halfLength: 0.35, major: true },
  traffic: { halfWidth: 1.1, halfLength: 2.1, major: true },
};

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** Distance of a branch centre from the main centre line at `s` (always positive). */
export function forkSpread(fork: Fork, s: number): number {
  if (s <= fork.start || s >= fork.end) return 0;
  return FORK_SPREAD * smooth((s - fork.start) / FORK_RAMP) * smooth((fork.end - s) / FORK_RAMP);
}

export function forkAt(course: Course, s: number): Fork | undefined {
  return course.forks.find((f) => s > f.start && s < f.end);
}

/** Sideways offset of the lane origin for something on `branch` at `s`. */
export function branchOffset(course: Course, branch: Branch, s: number): number {
  if (branch === 0) return 0;
  const fork = forkAt(course, s);
  return fork ? branch * forkSpread(fork, s) : 0;
}

/**
 * Traffic position is a function of the auto's own distance. The meeting point is therefore fixed by
 * the seed, however fast the crew drives, so traffic can never create an impossible gap.
 */
export function hazardPosition(h: Hazard, autoS: number): number {
  return h.kind === "traffic" ? autoS + (h.s - autoS) * h.closing : h.s;
}

function buildCurvature(rng: Rng, length: number, forks: Fork[]): Float32Array {
  const total = length + 400;
  const raw = new Float32Array(total);
  let s = 70;
  let sign = rng.next() < 0.5 ? -1 : 1;
  while (s < total) {
    const len = Math.round(rng.range(55, 105));
    const k = sign / rng.range(135, 260);
    for (let i = s; i < Math.min(total, s + len); i++) raw[i] = k;
    s += len + Math.round(rng.range(20, 60));
    sign = rng.next() < 0.75 ? -sign : sign;
  }
  for (const f of forks) {
    for (let i = Math.max(0, f.start - 50); i < Math.min(total, f.end + 20); i++) raw[i] = raw[i]! * 0.25;
  }
  // Moving average: eases every bend in and out.
  const out = new Float32Array(total);
  const w = 14;
  for (let i = 0; i < total; i++) {
    let sum = 0;
    for (let j = -w; j <= w; j++) sum += raw[Math.min(total - 1, Math.max(0, i + j))]!;
    out[i] = sum / (w * 2 + 1);
  }
  return out;
}

export function createCourse(seed: string): Course {
  const rng = createRng(`${RULES.version}:${seed}`);
  const length = RULES.courseLength;

  const forks: Fork[] = [330, 780].map((base, id) => {
    const start = Math.round(base + rng.range(-20, 25));
    return { id, start, end: start + FORK_LENGTH, risky: rng.next() < 0.5 ? "left" : "right" };
  });

  const hazards: Hazard[] = [];
  const drops: Drop[] = [];

  const addHazard = (kind: HazardKind, s: number, x: number, branch: Branch) => {
    const h: Hazard = { id: 0, kind, s, x, branch, closing: 1, ...SHAPE[kind] };
    if (kind === "traffic") makeTraffic(h);
    hazards.push(h);
  };
  const makeTraffic = (h: Hazard) => {
    const oncoming = h.x > 0;
    Object.assign(h, { kind: "traffic", ...SHAPE.traffic });
    h.vehicle = rng.pick<VehicleKind>(oncoming ? ["car", "truck"] : ["truck", "tractor", "car"]);
    h.closing = oncoming ? 1.4 : 0.65;
  };
  const addDrops = (from: number, x: number, branch: Branch, count: number, high = false) => {
    for (let i = 0; i < count; i++) drops.push({ id: 0, s: from + i * 3, x, branch, high });
  };

  let lastOpen = 1;
  /** One row of hazards. It always leaves at least one lane open, never more than one lane away from the last one. */
  const addRow = (s: number, level: number, branch: Branch, spacing: number) => {
    const roll = rng.next();
    if (roll < 0.2) {
      addHazard("breaker", s, 0, branch);
      addDrops(s - 1, rng.pick(LANES), branch, 3, true);
      return;
    }
    const lanes = [...LANES];
    lastOpen = Math.min(2, Math.max(0, lastOpen + rng.int(3) - 1));
    const open = lanes.splice(lastOpen, 1)[0]!;
    const kinds: HazardKind[] =
      level < 0.12 ? ["pothole", "water"] : level < RULES.gentleStart.share ? ["pothole", "water", "pothole", "water", "barrier"] : level < 0.3 ? ["pothole", "water", "barrier"] : ["pothole", "barrier", "barrier", "water", "traffic"];
    const blocked = level > 0.3 && rng.next() < 0.25 + level * 0.4 ? 2 : 1;
    let trafficUsed = false;
    for (let i = 0; i < blocked; i++) {
      const lane = lanes.splice(rng.int(lanes.length), 1)[0]!;
      let kind = rng.pick(kinds);
      if (kind === "traffic" && (trafficUsed || branch !== 0 || lane === 0 || !trafficFits(s, lane))) kind = "barrier";
      if (kind === "traffic") trafficUsed = true;
      addHazard(kind, s, lane, branch);
    }
    const count = Math.min(5, Math.floor((spacing - 9) / 3));
    if (count > 1 && rng.next() < 0.8) addDrops(s - (count - 1) * 1.5, open, branch, count);
  };

  /** A vehicle's whole visible drive must stay on the main road. Vehicles are kept far apart. */
  const trafficFits = (s: number, lane: number) => {
    const from = lane > 0 ? s - 12 : s - 46;
    const to = lane > 0 ? s + 52 : s + 12;
    if (forks.some((f) => to > f.start - 5 && from < f.end + 5)) return false;
    return !hazards.some((h) => h.kind === "traffic" && Math.abs(h.s - s) < 110);
  };

  const inFork = (s: number) => forks.find((f) => s > f.start - 28 && s < f.end + 12);
  const spacingAt = (s: number) => (35 - 12 * (s / length)) * (s < length * RULES.gentleStart.share ? RULES.gentleStart.spacing : 1);

  addDrops(38, 0, 0, 5);
  let s = 85;
  while (s < length - 45) {
    const fork = inFork(s);
    if (fork) {
      s = fork.end + 14;
      continue;
    }
    const spacing = spacingAt(s);
    addRow(s, s / length, 0, spacing);
    s += spacing + rng.range(-1.5, 4);
  }

  // Every road gets at least three vehicles. Side-lane hazards that have room for one are promoted.
  let vehicles = hazards.filter((h) => h.kind === "traffic").length;
  for (const h of hazards) {
    if (vehicles >= 3) break;
    if (h.x === 0 || h.s < length * RULES.gentleStart.share || h.kind === "traffic" || !trafficFits(h.s, h.x)) continue;
    makeTraffic(h);
    vehicles++;
  }

  // A vehicle must never drive through a barrier, so barriers on its path become potholes.
  for (const t of hazards.filter((h) => h.kind === "traffic")) {
    const from = t.closing < 1 ? t.s - 46 : t.s - 12;
    const to = t.closing < 1 ? t.s + 12 : t.s + 52;
    for (const h of hazards) {
      if (h.kind === "barrier" && h.x === t.x && h.s > from && h.s < to) Object.assign(h, { kind: "pothole", ...SHAPE.pothole });
    }
  }

  for (const fork of forks) {
    const riskyBranch: Branch = fork.risky === "left" ? -1 : 1;
    lastOpen = 1;
    const from = fork.start + 48;
    const to = fork.end - 42;
    for (let q = from; q <= to; q += 23) addRow(q, 0.75, riskyBranch, 26);
    addDrops(from + 10, rng.pick(LANES), riskyBranch, 4);
    const safeBranch: Branch = riskyBranch === -1 ? 1 : -1;
    addHazard("pothole", from + 20, rng.pick(LANES), safeBranch);
    addDrops(from + 45, rng.pick(LANES), safeBranch, 4);
  }

  // A drop inside a solid hazard would bait the driver into a crash. Remove those.
  const clear = drops.filter(
    (d) =>
      d.high ||
      !hazards.some((h) => h.kind !== "breaker" && h.branch === d.branch && Math.abs(h.s - d.s) < h.halfLength + 2 && Math.abs(h.x - d.x) < h.halfWidth + 0.6),
  );

  hazards.sort((a, b) => a.s - b.s).forEach((h, i) => (h.id = i));
  clear.sort((a, b) => a.s - b.s).forEach((d, i) => (d.id = i));

  const objective = rng.pick<Objective>([
    { kind: "drops", target: 70 },
    { kind: "bounces", target: 5 },
    { kind: "close_calls", target: 6 },
  ]);

  return { seed, length, hazards, drops: clear, forks, objective, curvature: buildCurvature(rng, length, forks) };
}
