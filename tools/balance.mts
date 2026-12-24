/**
 * Plays thousands of runs with made-up crews and prints how hard, fair and varied the game is.
 * The crews are SYNTHETIC: they see the road late, press keys instead of steering smoothly, and overlook things.
 * That shows what the rules do. It does not show whether people have fun.
 *
 * npx tsx tools/balance.mts [roads per crew, 240]   JSON=file also writes the numbers.
 * PLACES=1 plays every place instead and says how often a crew arrives and finishes the mission of that place.
 */
import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { PLACES, ROLES, RULES, SeatMap, createCourse, createSim, laneToMark, neutralControls, openFork, sharesRoad, stepSim, toResult, type Course, type Role, type SimEvent, type SimState } from "../packages/game-core/src/index";

// SET="jelly.drainPerS=9 score.perfectBounce=50" tries other numbers without editing the rules.
for (const pair of (process.env.SET ?? "").split(" ").filter(Boolean)) {
  const [path, value] = pair.split("=") as [string, string];
  const keys = path.split(".");
  const last = keys.pop()!;
  const target = keys.reduce((o, k) => o[k] as Record<string, unknown>, RULES as unknown as Record<string, unknown>) as Record<string, unknown>;
  if (!(last in target)) throw new Error(`No rule called ${path}`);
  target[last] = Number(value);
}

type Skill = { delay: number; notices: number; think: number; timing: number };
/** delay: ticks before something seen leads to a key press. notices: chance to notice a hazard or cue at all. */
const SKILL = {
  first: { delay: 14, notices: 0.72, think: 18, timing: 0.16 },
  regular: { delay: 9, notices: 0.9, think: 11, timing: 0.09 },
  expert: { delay: 6, notices: 0.98, think: 6, timing: 0.04 },
} satisfies Record<string, Skill>;
type Level = keyof typeof SKILL;
type Seat = Level | "idle";
type Crew = { name: string; seats: Record<Role, Seat>; route?: "safe" | "risky"; ability?: "shield" | "turbo" | "magnet"; mashes?: boolean; ignoresMarks?: boolean };

const all = (level: Seat): Record<Role, Seat> => ({ driver: level, navigator: level, jelly_master: level, chaos_manager: level });
const EVERY: Crew[] = [
  { name: "first-timers", seats: all("first") },
  { name: "regulars", seats: all("regular") },
  { name: "experts", seats: all("expert") },
  { name: "mixed (first-time driver)", seats: { ...all("regular"), driver: "first" } },
  { name: "nobody plays", seats: all("idle") },
  ...ROLES.map((r) => ({ name: `regulars, ${r} idle`, seats: { ...all("regular"), [r]: "idle" } })),
  ...ROLES.map((r) => ({ name: `regulars, ${r} expert`, seats: { ...all("regular"), [r]: "expert" } })),
  { name: "regulars, mashes bounce", seats: all("regular"), mashes: true },
  { name: "first-timers, mashes bounce", seats: all("first"), mashes: true },
  { name: "regulars, ignores the marks", seats: all("regular"), ignoresMarks: true },
  { name: "first-timers, ignores the marks", seats: all("first"), ignoresMarks: true },
  { name: "regulars, always safe", seats: all("regular"), route: "safe" },
  { name: "regulars, always risky", seats: all("regular"), route: "risky" },
  { name: "first-timers, always safe", seats: all("first"), route: "safe" },
  { name: "first-timers, always risky", seats: all("first"), route: "risky" },
  { name: "regulars, only shield", seats: all("regular"), ability: "shield" },
  { name: "regulars, only turbo", seats: all("regular"), ability: "turbo" },
  { name: "regulars, only magnet", seats: all("regular"), ability: "magnet" },
];

// CREWS="first-timers|regulars" plays only the crews whose whole name matches.
const CREWS = process.env.CREWS ? EVERY.filter((c) => new RegExp(`^(${process.env.CREWS})$`).test(c.name)) : EVERY;

const LANES = [-RULES.road.laneOffset, 0, RULES.road.laneOffset];
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Seen = Pick<SimState, "s" | "x" | "lateralVelocity" | "lean" | "leanVelocity" | "speed" | "branch">;

/** One made-up person in one seat. It only reads what it could have seen `delay` ticks ago. */
class Person {
  private lane = 0;
  private nextThought = 0;
  private seen = new Map<number, boolean>();
  private read = new Map<number, boolean>();
  private bounced = new Set<number>();
  private lastFire = -9;
  private lastPing = -9;
  constructor(private skill: Skill, private rnd: () => number, private crew: Crew) {}

  private notices(id: number, pinged: boolean) {
    // A ping makes a hazard hard to miss, for everyone.
    if (pinged) return true;
    if (!this.seen.has(id)) this.seen.set(id, this.rnd() < this.skill.notices);
    return this.seen.get(id)!;
  }

  /** The map draws every obstacle, so it is misread half as often as something on the road is overlooked. */
  private reads(id: number) {
    if (!this.read.has(id)) this.read.set(id, this.rnd() < 1 - (1 - this.skill.notices) / 2);
    return this.read.get(id)!;
  }

  act(role: Role, course: Course, st: SimState, then: Seen, tick: number): object | null {
    const ahead = (range: number) => course.hazards.filter((h) => h.s > then.s - 2 && h.s < then.s + range && st.hazards[h.id] === 0 && sharesRoad(st.branch, h.branch) && this.notices(h.id, st.pinged.includes(h.id)));
    if (role === "driver") {
      if (tick >= this.nextThought) {
        this.nextThought = tick + this.skill.think * (0.7 + this.rnd() * 0.6);
        let best = Infinity;
        // A mark is about the next obstacle. Whatever is closer than that comes first.
        const follows = st.mark !== null && !this.crew.ignoresMarks && !ahead(46).some((h) => h.kind !== "breaker" && h.kind !== "water" && h.s > then.s && h.s < st.markUntil - 2);
        for (const lane of LANES) {
          let cost = Math.abs(lane - then.x) * 0.35;
          if (follows && lane !== st.mark! * RULES.road.laneOffset) cost += 2;
          for (const h of ahead(46)) if (Math.abs(h.x - lane) < h.halfWidth + RULES.auto.halfWidth + 0.1) cost += (h.major ? 12 : h.kind === "pothole" ? 6 : h.kind === "water" ? 2 : 0) * (20 / (12 + Math.max(0, h.s - then.s)));
          const stop = course.stops.find((o) => o.s > then.s && o.s < then.s + 75);
          // A stall gives jelly back. Whoever has it as their job makes sure to pull in.
          if (stop && lane * stop.side > 0) cost -= course.objective.kind === "stops" ? 4 : 1;
          for (const d of course.drops) if (d.s > then.s && d.s < then.s + 28 && !st.drops[d.id] && !d.high && sharesRoad(st.branch, d.branch) && Math.abs(d.x - lane) < 1) cost -= 0.45;
          if (cost < best) [best, this.lane] = [cost, lane];
        }
      }
      const error = this.lane - then.x - then.lateralVelocity * (0.1 + this.skill.delay / 30);
      const breaker = ahead(16).some((h) => h.kind === "breaker");
      return { steer: Math.abs(error) < 0.45 ? 0 : Math.sign(error), brake: breaker };
    }
    if (role === "navigator") {
      const fork = openFork(course, st);
      if (fork && !st.routeChoice && then.s > fork.start - 80) {
        const safe = fork.risky === "left" ? "right" : "left";
        const risky = this.crew.route ? this.crew.route === "risky" : st.stability > 55;
        return { routeChoice: risky ? fork.risky : safe };
      }
      if (st.pingCooldown === 0 && st.elapsed - this.lastPing > 2.5 && this.rnd() < 0.2 && ahead(75).some((h) => h.kind !== "water" && !st.pinged.includes(h.id))) {
        this.lastPing = st.elapsed;
        return { ping: true };
      }
      // The lane map shows trouble well before the Driver would see it.
      if (tick >= this.nextThought) {
        this.nextThought = tick + this.skill.think * 3;
        const right = st.mark === null ? laneToMark(course, st) : null;
        const mark = right === null || this.reads(Math.round(st.s / 25)) ? right : ([-1, 0, 1] as const)[Math.floor(this.rnd() * 3)]!;
        if (mark !== null) return { mark };
      }
      return null;
    }
    if (role === "jelly_master") {
      const lean = then.lean + then.leanVelocity * 0.3;
      const reach = then.speed * (0.3 + (this.rnd() - 0.5) * this.skill.timing * 2) + 1.8;
      const bump = course.hazards.find((h) => !h.major && h.kind !== "water" && h.s > st.s && h.s < st.s + reach && !this.bounced.has(h.id) && sharesRoad(st.branch, h.branch) && Math.abs(h.x - st.x) < h.halfWidth + RULES.auto.halfWidth);
      let bounce = false;
      if (this.crew.mashes) return { balance: Math.abs(lean) > 0.16 ? -Math.sign(lean) : 0, bounce: tick % 5 === 0 };
      if (bump && st.bounceCooldown === 0) {
        this.bounced.add(bump.id);
        bounce = this.notices(bump.id, st.pinged.includes(bump.id));
      }
      return { balance: Math.abs(lean) > 0.16 ? -Math.sign(lean) : 0, bounce };
    }
    if (st.elapsed - this.lastFire < 2.5 || st.elapsed < 3 || this.rnd() > 0.15) return null;
    const ready = (id: "shield" | "turbo" | "magnet") => (!this.crew.ability || this.crew.ability === id) && st.abilities[id].charges > 0 && st.abilities[id].cooldown === 0;
    const near = ahead(30);
    const drops = course.drops.filter((d) => d.s > st.s && d.s < st.s + 50 && !st.drops[d.id] && sharesRoad(st.branch, d.branch)).length;
    const pick = ready("shield") && near.some((h) => h.major) ? "shield" : ready("magnet") && drops >= 6 ? "magnet" : ready("turbo") && near.length === 0 ? "turbo" : null;
    if (!pick) return null;
    this.lastFire = st.elapsed;
    return { abilityId: pick, activate: true };
  }
}

type Row = { score: number; time: number; end: string; stability: number; major: number; minor: number; from: Record<string, number>; actions: Record<Role, number>; blame: Record<string, number>; mission: boolean };

function play(crew: Crew, n: number, place?: string): Row {
  const course = createCourse(`bal-${n}`, place);
  const st = createSim(course);
  const controls = neutralControls();
  const seats = new SeatMap(true);
  ROLES.forEach((r) => seats.claim(r, "p"));
  const people = Object.fromEntries(ROLES.map((r, i) => [r, crew.seats[r] === "idle" ? null : new Person(SKILL[crew.seats[r] as Level], random(n * 97 + i * 13 + 5), crew)])) as Record<Role, Person | null>;
  const past: Seen[] = [];
  const from: Record<string, number> = {};
  const blame = { tilt: 0, major: 0, minor: 0, water: 0 };
  const actions = Object.fromEntries(ROLES.map((r) => [r, 0])) as Record<Role, number>;
  const last: Partial<Record<Role, string>> = {};
  for (let tick = 0; !st.finished; tick++) {
    past.push({ s: st.s, x: st.x, lateralVelocity: st.lateralVelocity, lean: st.lean, leanVelocity: st.leanVelocity, speed: st.speed, branch: st.branch });
    for (const role of ROLES) {
      const who = people[role];
      if (!who) continue;
      const input = who.act(role, course, st, past[Math.max(0, tick - SKILL[crew.seats[role] as Level].delay)]!, tick);
      if (!input) continue;
      const key = JSON.stringify(input);
      if (key !== last[role] || "ping" in input || "mark" in input || "activate" in input) actions[role]++;
      last[role] = key;
      seats.accept(controls, { playerId: "p", role, seq: tick, input } as never);
    }
    const before = st.stability;
    const events: SimEvent[] = stepSim(course, st, controls);
    let bumps = 0;
    const early = events.filter((e) => e.type === "bounce_early").length * RULES.jelly.earlyBounce;
    for (const e of events) {
      if (e.points) from[e.type] = (from[e.type] ?? 0) + e.points;
      if (e.type === "major_hit") { const d = RULES.hits.majorStability * (e.braced ? RULES.hits.bracedFactor : 1); blame.major += d; bumps += d; }
      if (e.type === "minor_hit") { const d = RULES.hits.minorStability * (e.braced ? RULES.hits.bracedFactor : 1); blame.minor += d; bumps += d; }
      if (e.type === "splash") { blame.water += RULES.hits.waterStability; bumps += RULES.hits.waterStability; }
    }
    blame.tilt += Math.max(0, before - st.stability - bumps - early);
  }
  const r = toResult(course, st);
  from.survive = Math.floor(r.durationMs / 1000) * RULES.score.survivePerSecond;
  return { score: r.score, time: r.durationMs / 1000, end: r.reason, stability: r.stability, major: r.stats.majorHits, minor: r.stats.minorHits, from, actions, blame, mission: r.objectiveDone };
}

if (!isMainThread) {
  const { crew, roads, places } = workerData as { crew: number; roads: number; places?: string[] };
  if (places) parentPort!.postMessage(places.map((p) => Array.from({ length: roads }, (_, n) => play(CREWS[crew]!, n, p))));
  else parentPort!.postMessage(Array.from({ length: roads }, (_, n) => play(CREWS[crew]!, n)));
} else if (process.env.PLACES) {
  const roads = Number(process.argv[2]) || 40;
  const ids = PLACES.map((p) => p.id);
  const share = Math.ceil(ids.length / Math.max(2, Math.min(6, availableParallelism() - 4)));
  const table: Record<string, Record<string, string | number>> = Object.fromEntries(PLACES.map((p) => [p.id, { level: p.difficulty }]));
  await Promise.all(
    Array.from({ length: Math.ceil(ids.length / share) }, async (_, k) => {
      const places = ids.slice(k * share, (k + 1) * share);
      for (const name of ["first-timers", "regulars"]) {
        const rows = await new Promise<Row[][]>((resolve, reject) => {
          const w = new Worker(new URL(import.meta.url), { workerData: { crew: CREWS.findIndex((c) => c.name === name), roads, places }, execArgv: ["--import", "tsx"] });
          w.once("message", resolve).once("error", reject);
        });
        places.forEach((p, i) => {
          const r = rows[i]!;
          const part = (f: (x: Row) => boolean) => Math.round((100 * r.filter(f).length) / r.length);
          Object.assign(table[p]!, { [`${name} arrive %`]: part((x) => x.end === "destination"), [`${name} mission %`]: part((x) => x.mission), [`${name} median`]: r.map((x) => x.score).sort((a, b) => a - b)[r.length >> 1]! });
        });
      }
    }),
  );
  console.log(`rules ${RULES.version}, ${roads} roads for each place, synthetic players`);
  if (process.env.PLACES !== "short") console.table(table);
  // Every level at a glance, and the missions that are out of reach or a gift.
  const rows = Object.entries(table);
  const mean = (level: number, key: string) => Math.round(rows.filter(([, r]) => r.level === level).reduce((a, [, r]) => a + Number(r[key]), 0) / rows.filter(([, r]) => r.level === level).length);
  console.table(Object.fromEntries([1, 2, 3].map((l) => [`level ${l}`, Object.fromEntries(Object.keys(rows[0]![1]).slice(1).map((k) => [k, mean(l, k)]))])));
  console.log("hard missions:", rows.filter(([, r]) => Number(r["regulars mission %"]) < 40).map(([id, r]) => `${id} ${r["regulars mission %"]}`).join(", ") || "none");
  console.log("never for first-timers:", rows.filter(([, r]) => Number(r["first-timers mission %"]) === 0).map(([id]) => id).join(", ") || "none");
} else {
  const roads = Number(process.argv[2]) || 240;
  const results: Row[][] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.max(2, Math.min(6, availableParallelism() - 4)) }, async () => {
      while (next < CREWS.length) {
        const crew = next++;
        results[crew] = await new Promise((resolve, reject) => {
          const w = new Worker(new URL(import.meta.url), { workerData: { crew, roads }, execArgv: ["--import", "tsx"] });
          w.once("message", resolve).once("error", reject);
        });
      }
    }),
  );
  const mean = (rows: Row[], f: (r: Row) => number) => rows.reduce((a, r) => a + f(r), 0) / rows.length;
  const pct = (rows: Row[], end: string) => `${Math.round((100 * rows.filter((r) => r.end === end).length) / rows.length)}%`;
  const at = (rows: Row[], q: number) => rows.map((r) => r.score).sort((a, b) => a - b)[Math.floor(q * (rows.length - 1))]!;
  console.log(`rules ${RULES.version}, ${roads} roads for each crew, synthetic players`);
  console.table(Object.fromEntries(CREWS.map((c, i) => {
    const r = results[i]!;
    return [c.name, { arrives: pct(r, "destination"), ejected: pct(r, "jelly_ejected"), seconds: Math.round(mean(r, (x) => x.time)), score: Math.round(mean(r, (x) => x.score)), median: at(r, 0.5), "p10": at(r, 0.1), "p90": at(r, 0.9), jelly: Math.round(mean(r, (x) => x.stability)), major: +mean(r, (x) => x.major).toFixed(1), minor: +mean(r, (x) => x.minor).toFixed(1), "lost to tilt": Math.round(mean(r, (x) => x.blame.tilt!)), "to major": Math.round(mean(r, (x) => x.blame.major!)), "to minor": Math.round(mean(r, (x) => x.blame.minor!)) }];
  })));
  const reg = results[CREWS.findIndex((c) => c.name === "regulars")];
  if (!reg) process.exit(0);
  console.log("regulars: actions a minute", Object.fromEntries(ROLES.map((role) => [role, Math.round(mean(reg, (r) => (r.actions[role] * 60) / r.time))])));
  const kinds = [...new Set(reg.flatMap((r) => Object.keys(r.from)))];
  console.log("regulars: points from", Object.fromEntries(kinds.map((k) => [k, Math.round(mean(reg, (r) => r.from[k] ?? 0))])));
  if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(CREWS.map((c, i) => ({ crew: c.name, rows: results[i] }))));
}
