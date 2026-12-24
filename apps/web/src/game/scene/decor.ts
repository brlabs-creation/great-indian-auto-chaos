import { createRng, forkSpread, type Course, type Fork } from "@auto-chaos/game-core";
import { Group, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, type Texture } from "three";
import { Pool, type ModelLibrary } from "./assets";
import type { RoadFrame } from "./frame";
import { landHeight } from "./road";
import { signTexture, type SignStyle } from "./textures";

type Item = { model: string; s: number; offset: number; yaw: number; scale: number };

const BEHIND = 26;
const AHEAD = 250;
const STEP = 12;
const SHADOW_RANGE = 60;

const PINK: SignStyle = { bg: "#fff1d6", ink: "#d81b6c", accent: "#ffb21a" };
const TEAL: SignStyle = { bg: "#0b7f7c", ink: "#fff1d6", accent: "#07504f" };
const INK: SignStyle = { bg: "#241547", ink: "#ffb21a", accent: "#ff3d8b" };
const BILLBOARDS: [string[], SignStyle][] = [
  [["SPEED THRILLS", "JELLY SPILLS"], PINK],
  [["गरम चाय", "HOT CHAI 500 m"], TEAL],
  [["HORN OK PLEASE"], INK],
  [["WOBBLE ZONE", "HOLD THAT JELLY"], PINK],
  [["DHEERE CHALO", "धीरे चलो"], INK],
  [["ONE AUTO", "FOUR EXPERTS"], TEAL],
];

/** Distance of the start gate along the road. The camera ducks under it. */
export const START_GATE = 9;

/** Everything beside the road. Placement comes from the seed, drawing uses one instanced pool per model. */
export class DecorSystem {
  readonly group = new Group();
  private readonly pools = new Map<string, Pool>();
  private readonly items: Item[] = [];
  private readonly signs: { mesh: Group; s: number }[] = [];
  private readonly textures: Texture[] = [];
  private readonly materials: MeshBasicMaterial[] = [];
  private readonly planes: PlaneGeometry[] = [];
  private readonly billboards: number[] = [];
  private windowStart = -999;

  constructor(private readonly course: Course, private readonly frame: RoadFrame, private readonly models: ModelLibrary, density: number) {
    const beforeFork = (s: number) => course.forks.some((f) => s > f.start - 110 && s < f.end + 10);
    for (let s = 150; s < course.length - 60; s += 105) if (!beforeFork(s)) this.billboards.push(s);
    this.scatter(density);
    this.destination();
    this.items.sort((a, b) => a.s - b.s);
    for (const model of new Set(this.items.map((i) => i.model))) {
      const at = this.items.filter((i) => i.model === model).map((i) => i.s);
      let most = 0;
      for (let from = 0, to = 0; to < at.length; to++) {
        while (at[to]! - at[from]! > BEHIND + AHEAD + STEP) from++;
        most = Math.max(most, to - from + 1);
      }
      const far = model === "crop";
      const pool = new Pool(models.parts(model), most, { shadow: !far });
      this.pools.set(model, pool);
      this.group.add(pool.group);
    }
    this.placeSigns();
    this.update(0);
  }

  private add(model: string, s: number, offset: number, yaw = 0, scale = 1) {
    this.items.push({ model, s, offset, yaw, scale });
  }

  private scatter(density: number) {
    const { course } = this;
    const rng = createRng(`decor:${course.seed}`);
    const nearFork = (s: number) => course.forks.some((f) => s > f.start - 15 && s < f.end + 15);
    const end = course.length + 260;

    for (const side of [-1, 1]) {
      let nextBuilding = 60 + rng.range(0, 60);
      for (let s = -40; s < end; s += rng.range(6, 12) / density) {
        const clearance = nearFork(s) ? 18.5 : 9;
        const tree = rng.pick(["tree_round", "tree_round", "tree_tall", "palm"]);
        this.add(tree, s, side * (clearance + rng.range(0, 7)), rng.range(0, 6.3), rng.range(0.85, 1.25));
        if (rng.next() < 0.6) this.add("bush", s + 3, side * (clearance - 1 + rng.range(0, 5)), rng.range(0, 6.3), rng.range(0.7, 1.3));
        if (rng.next() < 0.35) this.add("rock", s + 2, side * (clearance - 1.5 + rng.range(0, 8)), rng.range(0, 6.3), rng.range(0.5, 1.1));
        if (s > nextBuilding && !nearFork(s) && s < course.length - 30) {
          // Buildings face the road.
          const face = side < 0 ? Math.PI / 2 : -Math.PI / 2;
          const kind = rng.pick(["house_a", "house_b", "house_c", "dhaba", "stall", "haystack"]);
          this.items.splice(0, this.items.length, ...this.items.filter((i) => !(Math.sign(i.offset) === side && Math.abs(i.s - s) < 7 && Math.abs(i.offset) < 21)));
          this.add(kind, s, side * (kind === "stall" ? 8.6 : 13.5), face + Math.PI, 1);
          if (kind === "dhaba") this.sign(["ढाबा · DHABA"], INK, 6.2, 1.1, s, side * 13.5, 3.9, face + Math.PI, 0.42);
          nextBuilding = s + rng.range(50, 90);
        }
      }
      for (let s = 12; s < end; s += 34) if (!this.billboards.some((b) => Math.abs(b - s - 4) < 12)) this.add("pole", s, side * (nearFork(s) ? 19.5 : 8.4));
      for (let s = -30; s < end; s += rng.range(9, 18) / density) {
        const offset = side * rng.range(26, 90);
        this.add(rng.pick(["tree_round", "tree_tall", "tree_round", "haystack"]), s, offset, rng.range(0, 6.3), rng.range(1, 1.7));
      }
      for (let s = -20; s < end; s += 2.6 / density) {
        if (Math.floor(s / 60 + side) % 3 !== 0 || nearFork(s)) continue;
        for (let k = 0; k < 3; k++) this.add("crop", s + rng.range(-0.8, 0.8), side * (19 + k * 2.4 + rng.range(-0.6, 0.6)), rng.range(0, 6.3), rng.range(1, 1.5));
      }
    }

    // Guard rails on the outside of real bends
    for (let s = 20; s < course.length; s += 4) {
      const k = course.curvature[Math.round(s)] ?? 0;
      if (Math.abs(k) > 1 / 230 && !nearFork(s)) this.add("guard", s, k > 0 ? -6.3 : 6.3, k > 0 ? Math.PI : 0);
    }
    for (let s = 100; s < course.length; s += 200) if (!nearFork(s)) this.add("milestone", s, -6.2);
    for (const h of course.hazards) if (h.kind === "breaker" && h.branch === 0) this.add("warning", h.s - 26, 6.4);

    // The island between two branches
    for (const fork of course.forks) {
      for (let s = fork.start + 30; s < fork.end - 30; s += 5) {
        const room = forkSpread(fork, s) - 6;
        if (room < 0.8) continue;
        this.add(rng.pick(["bush", "rock", "bush"]), s, rng.range(-room, room) * 0.7, rng.range(0, 6.3), rng.range(0.7, 1.1));
        if (room > 2.5 && rng.next() < 0.4) this.add("tree_round", s, 0, rng.range(0, 6.3), 0.85);
      }
    }
  }

  /** Clears the roadside past the finish and puts the dhaba there. */
  private destination() {
    const s = this.course.length + 34;
    this.items.splice(0, this.items.length, ...this.items.filter((i) => Math.abs(i.s - s) > 13 || Math.abs(i.offset) > 24));
    for (const side of [-1, 1]) {
      const yaw = (side * Math.PI) / 2;
      this.add(side > 0 ? "dhaba" : "stall", s, side * (side > 0 ? 12.5 : 9), yaw);
      if (side > 0) this.sign(["ढाबा · DHABA"], INK, 6.2, 1.1, s, 12.5, 3.9, yaw, 0.42);
    }
  }

  private sign(lines: string[], style: SignStyle, w: number, h: number, s: number, offset: number, up: number, yaw: number, forward = 0.12): Group {
    const texture = signTexture(lines, style, 768, Math.round((768 * h) / w));
    const material = new MeshBasicMaterial({ map: texture, toneMapped: false, color: "#f4f0ea" });
    const plane = new PlaneGeometry(w, h);
    this.textures.push(texture);
    this.materials.push(material);
    this.planes.push(plane);
    const group = new Group();
    this.frame.matrix(s, offset, 0, yaw, 1, group.matrix);
    group.matrixAutoUpdate = false;
    const mesh = new Mesh(plane, material);
    // Height is applied inside the tilted group, so the lettering stays on its board on slopes.
    mesh.position.set(0, up, forward);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    group.add(mesh);
    this.group.add(group);
    this.signs.push({ mesh: group, s });
    return group;
  }

  private placeSigns() {
    const { course } = this;
    this.billboards.forEach((s, n) => {
      const side = n % 2 ? -1 : 1;
      const [lines, style] = BILLBOARDS[n % BILLBOARDS.length]!;
      const offset = side * 9.4;
      this.standAlone("billboard", s, offset, side * 0.28);
      this.sign(lines, style, 4.0, 1.95, s, offset, 3.5, side * 0.28);
    });
    for (const fork of course.forks) this.forkSigns(fork);
    this.standAlone("gate", START_GATE, 0, 0);
    this.sign(["CHALO! · चलो"], { bg: "#d81b6c", ink: "#fff1d6", accent: "#8a0f45" }, 9.5, 1.3, 9, 0, 6.2, 0, 0.34);
    this.standAlone("gate", course.length, 0, 0);
    this.sign(["PAHUNCH GAYE!"], { bg: "#d81b6c", ink: "#fff1d6", accent: "#8a0f45" }, 9.5, 1.3, course.length, 0, 6.2, 0, 0.34);
  }

  private standAlone(model: string, s: number, offset: number, yaw: number) {
    const group = this.models.group(model);
    group.traverse((part) => {
      part.matrixAutoUpdate = false;
      part.userData.shadow = part.castShadow;
    });
    this.frame.matrix(s, offset, 0, yaw, 1, group.matrix);
    group.matrixAutoUpdate = false;
    this.group.add(group);
    this.signs.push({ mesh: group, s });
  }

  private forkSigns(fork: Fork) {
    const safe: [string[], SignStyle] = [["SAFE ROAD", "fewer drops"], { bg: "#0b7f7c", ink: "#ffffff", accent: "#06514f" }];
    const risky: [string[], SignStyle] = [["RISKY SHORTCUT", "+150 · more drops"], { bg: "#e8363d", ink: "#ffffff", accent: "#8f1219" }];
    for (const s of [fork.start - 45, fork.start + 6]) {
      this.standAlone("gantry", s, 0, 0);
      for (const side of [-1, 1]) {
        const [lines, style] = (fork.risky === "left" ? -1 : 1) === side ? risky : safe;
        const arrow = side < 0 ? `◀ ${lines[0]}` : `${lines[0]} ▶`;
        this.sign([arrow, lines[1]!], style, 4.7, 1.5, s, side * 2.95, 5.2, 0, 0.21);
      }
    }
  }

  castShadows(on: boolean) {
    for (const p of this.pools.values()) p.castShadows(on);
    for (const { mesh } of this.signs) mesh.traverse((part) => void (part.castShadow = on && Boolean(part.userData.shadow)));
  }

  update(s: number) {
    const start = Math.floor(s / STEP) * STEP;
    if (start === this.windowStart) return;
    this.windowStart = start;
    const m = new Matrix4();
    for (const pool of this.pools.values()) pool.begin();
    for (const item of this.items) {
      if (item.s < start - BEHIND) continue;
      if (item.s > start + AHEAD) break;
      const up = Math.abs(item.offset) > 19 ? landHeight(item.s, item.offset) : -0.04;
      this.pools.get(item.model)!.put(this.frame.matrix(item.s, item.offset, up, item.yaw, item.scale, m), undefined, item.s < start + SHADOW_RANGE);
    }
    for (const pool of this.pools.values()) pool.end();
    for (const sign of this.signs) sign.mesh.visible = sign.s > start - BEHIND && sign.s < start + AHEAD;
  }

  dispose() {
    this.pools.forEach((p) => p.dispose());
    [...this.textures, ...this.materials, ...this.planes].forEach((d) => d.dispose());
  }
}
