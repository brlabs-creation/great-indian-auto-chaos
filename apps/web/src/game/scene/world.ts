import { branchOffset, type Course, type Phase, type Role, type SimEvent } from "@auto-chaos/game-core";
import type { Look } from "@auto-chaos/shared";
import { Color, Group, Matrix4, Mesh, MeshBasicMaterial, CircleGeometry, PerspectiveCamera, Quaternion, Vector3 } from "three";
import type { GameSession } from "../session/session";
import type { ModelLibrary } from "./assets";
import { Pool } from "./assets";
import { AutoRig, HERO_COLOR } from "./auto";
import { DecorSystem, START_GATE } from "./decor";
import { RoadFrame } from "./frame";
import { HazardSystem, dropColor } from "./hazards";
import { Particles } from "./particles";
import { RoadSystem } from "./road";
import { damp } from "./spring";

const CONFETTI = ["#ff3d8b", "#ffb21a", "#12b5a6", "#9a5cff", "#ffffff", "#6fd32f"];
const DUST = ["#e8cfa8", "#d9b98a", "#fff1d6"];

type Flight = { from: Vector3; t: number; color: Color };

export type WorldInput = {
  session: GameSession;
  events: readonly SimEvent[];
  phase: Phase;
  calm: boolean;
  camera: PerspectiveCamera;
};

/**
 * The whole 3D game world, independent of React. It reads a session and draws it.
 * Nothing in here can change the score or the outcome of a run.
 */
export class GameWorld {
  readonly group = new Group();
  /** World position of the auto. The sun follows it so shadows stay sharp. */
  readonly focus = new Vector3();
  private readonly frame: RoadFrame;
  private readonly road: RoadSystem;
  private readonly decor: DecorSystem;
  private readonly hazards: HazardSystem;
  private readonly auto: AutoRig;
  private readonly particles = new Particles();
  private readonly flights: Flight[] = [];
  private readonly flying: Pool;
  private readonly blob: Mesh<CircleGeometry, MeshBasicMaterial>;
  private shadows = "all";
  private time = 0;
  private trauma = 0;
  private ejected: number | null = null;
  private splatted = false;
  private rolled = 0;
  private confetti = 0;
  private dust = 0;
  private cameraOffset = 0;
  private cameraReady = false;
  private readonly eye = new Vector3();
  private readonly look = new Vector3();
  private readonly lookNow = new Vector3();
  private readonly tmp = new Vector3();
  private readonly q = new Quaternion();
  private readonly m = new Matrix4();

  constructor(private readonly course: Course, models: ModelLibrary, options: { density: number }) {
    this.frame = new RoadFrame(course);
    this.road = new RoadSystem(course, this.frame);
    this.decor = new DecorSystem(course, this.frame, models, options.density);
    this.hazards = new HazardSystem(course, this.frame, models);
    this.auto = new AutoRig(models);
    this.flying = new Pool(models.parts("pickup"), 24, { shadow: false });
    this.blob = new Mesh(new CircleGeometry(1, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#241547", transparent: true, opacity: 0.28, depthWrite: false }));
    this.group.add(this.road.group, this.decor.group, this.hazards.group, this.auto.group, this.flying.group, this.blob, this.particles.blobs.mesh, this.particles.planks.mesh);
  }

  /** What each crew member wears. */
  wear(looks: Partial<Record<Role, Look>>) {
    this.auto.wear(looks);
  }

  /** `all` gives everything near the road a real shadow, `auto` only the auto. The soft disc under it stands in for what is missing. */
  setShadows(kind: "all" | "auto" | "none") {
    if (kind === this.shadows) return;
    this.shadows = kind;
    this.blob.material.opacity = kind === "none" ? 0.34 : 0.12;
    this.decor.castShadows(kind === "all");
    this.hazards.castShadows(kind === "all");
  }

  private heroPoint(out: Vector3): Vector3 {
    return out.copy(this.auto.hero.group.getWorldPosition(this.tmp)).setY(this.tmp.y + 0.4);
  }

  private hazardPoint(e: SimEvent, up: number): Vector3 {
    const h = this.course.hazards[e.hazardId ?? 0]!;
    return this.frame.point(h.s, this.hazards.offsetOf(h, h.s), up, new Vector3());
  }

  private handle(e: SimEvent, session: GameSession, calm: boolean) {
    this.auto.react(e);
    const floor = this.focus.y + 0.05;
    const carry = new Vector3(0, 0, -1).applyQuaternion(this.auto.group.quaternion).multiplyScalar(session.view.speed * 0.75);
    switch (e.type) {
      case "drop": {
        const d = this.course.drops[e.dropId ?? 0]!;
        const from = this.frame.point(d.s, this.hazards.offsetOf(d, d.s), d.high ? 3.5 : 0.95, new Vector3());
        this.flights.push({ from, t: 0, color: dropColor(d) });
        if (this.flights.length > 24) this.flights.shift();
        break;
      }
      case "major_hit":
        this.trauma = 1;
        if (e.hazard === "barrier") this.particles.planks.burst(this.hazardPoint(e, 0.8), floor, { count: 14, colors: ["#e8363d", "#ffffff"], speed: 5, up: 7, size: 0.32, life: 1.3, carry: carry.clone().multiplyScalar(0.6) });
        this.particles.blobs.burst(this.hazardPoint(e, 1), floor, { count: 18, colors: ["#ffd21f", "#ff7a2f", "#ffffff"], speed: 7, up: 5, size: 0.16, life: 0.6, carry });
        break;
      case "minor_hit":
        this.trauma = Math.max(this.trauma, 0.6);
        this.particles.blobs.burst(this.focus, floor, { count: 14, colors: DUST, speed: 4, up: 3, size: 0.26, life: 0.6, gravity: 5, carry });
        break;
      case "splash":
        this.trauma = Math.max(this.trauma, 0.2);
        this.particles.blobs.burst(this.focus, floor, { count: 26, colors: ["#8fe0ff", "#ffffff", "#3fb7ee"], speed: 5, up: 6, size: 0.15, life: 0.7, carry });
        break;
      case "shield_block":
        this.trauma = Math.max(this.trauma, 0.35);
        if (e.hazard === "barrier") this.particles.planks.burst(this.hazardPoint(e, 0.8), floor, { count: 14, colors: ["#e8363d", "#ffffff"], speed: 6, up: 8, size: 0.32, life: 1.3, carry });
        this.particles.blobs.burst(this.heroPoint(new Vector3()), floor, { count: 26, colors: ["#7ff3ff", "#ffffff"], speed: 7, up: 3, size: 0.13, life: 0.6, gravity: 4, carry });
        break;
      case "perfect_bounce":
        this.particles.blobs.burst(this.heroPoint(new Vector3()), floor, { count: 16, colors: ["#ffd21f", "#ffffff"], speed: 4, up: 4, size: 0.12, life: 0.6, carry });
        break;
      case "risky_complete":
      case "objective":
        this.particles.planks.burst(this.heroPoint(new Vector3()), floor, { count: 26, colors: CONFETTI, speed: 5, up: 8, size: 0.1, life: 1.3, gravity: 11, carry });
        break;
      case "finish":
        if (e.reason === "jelly_ejected") {
          this.ejected = 0;
          this.trauma = calm ? 0 : 0.8;
        } else if (e.reason === "destination") {
          this.confetti = 2.6;
        }
        break;
    }
  }

  update(dt: number, { session, events, phase, calm, camera }: WorldInput) {
    this.time += dt;
    const { view, state, course } = session;
    for (const e of events) this.handle(e, session, calm);

    // After the finish the auto coasts to a stop. This is only for show, the run is already scored.
    if (state.finished) this.rolled = damp(this.rolled, state.finished === "destination" ? 17 : 7, 1.6, dt);
    const s = view.s + this.rolled;
    const offset = view.offset;
    const drift = Math.atan(branchOffset(course, state.branch, s + 0.5) - branchOffset(course, state.branch, s - 0.5));

    const rig = this.auto.group;
    this.frame.point(s, offset, 0, rig.position);
    this.focus.copy(rig.position);
    this.frame.rotation(s, drift + (state.finished ? 0 : view.lateralVelocity * 0.028), this.q);
    rig.quaternion.copy(this.q);
    this.blob.position.copy(rig.position).y += 0.035;
    this.blob.quaternion.copy(this.q);
    this.blob.scale.set(0.98, 1, 1.65);

    if (this.ejected !== null) {
      this.ejected += dt;
      if (!this.splatted && this.ejected > 1.35) {
        this.splatted = true;
        this.auto.hero.impulse(9);
        this.particles.blobs.burst(this.heroPoint(new Vector3()), this.focus.y, { count: 40, colors: [HERO_COLOR, "#ffd27a", "#ff7a2f"], speed: 5, up: 6, size: 0.18, life: 1.1 });
      }
    }
    const live = phase === "playing" || phase === "paused" || phase === "results";
    this.auto.update(dt, {
      view: state.finished ? { ...view, speed: 0, lateralVelocity: 0, lean: state.finished === "destination" ? 0 : view.lean } : view,
      drift,
      stability: state.stability,
      shield: live && !state.finished ? state.abilities.shield.active : 0,
      turbo: !state.finished && state.abilities.turbo.active > 0,
      magnet: !state.finished && state.abilities.magnet.active > 0,
      ejected: this.ejected,
    });

    this.road.update(s);
    this.decor.update(s);
    this.hazards.update(this.time, s, state);
    this.trail(dt, session);
    this.updateFlights(dt);
    if (this.confetti > 0) {
      this.confetti -= dt;
      this.particles.planks.burst(this.tmp.copy(this.focus).setY(this.focus.y + 5.5), this.focus.y + 0.05, { count: 1, colors: [CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!], speed: 5, up: 4, size: 0.13, life: 2.4, gravity: 5 });
    }
    this.particles.update(dt);
    this.moveCamera(dt, camera, s, offset, phase, session, calm);
  }

  private trail(dt: number, session: GameSession) {
    const { view, state } = session;
    this.dust -= dt;
    if (this.dust > 0 || view.speed < 6 || state.finished) return;
    const turbo = state.abilities.turbo.active > 0;
    this.dust = turbo ? 0.03 : 0.09;
    this.tmp.set(Math.random() < 0.5 ? -0.6 : 0.6, 0.15, 1.3).applyQuaternion(this.q).add(this.focus);
    this.particles.blobs.burst(this.tmp, this.focus.y, { count: 1, colors: turbo ? ["#ffb21a", "#ff7a2f"] : DUST, speed: 0.8, up: 1.4, size: turbo ? 0.15 : 0.1, life: 0.5, gravity: 0 });
  }

  private updateFlights(dt: number) {
    const to = this.heroPoint(new Vector3());
    this.flying.begin();
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const f = this.flights[i]!;
      f.t += dt / 0.24;
      if (f.t >= 1) {
        this.flights.splice(i, 1);
        this.particles.blobs.burst(to, this.focus.y, { count: 5, colors: ["#ffffff", "#ffd27a", "#ff8fc0"], speed: 2.6, up: 2.6, size: 0.09, life: 0.4, gravity: 6 });
        continue;
      }
      const p = f.from.clone().lerp(to, f.t * f.t);
      p.y += Math.sin(f.t * Math.PI) * 0.9;
      this.flying.put(this.m.makeTranslation(p).scale(this.tmp.setScalar(1.25 - f.t * 0.7)), f.color);
    }
    this.flying.end();
  }

  private moveCamera(dt: number, camera: PerspectiveCamera, s: number, offset: number, phase: Phase, session: GameSession, calm: boolean) {
    const portrait = camera.aspect < 0.9;
    const orbiting = phase === "role_select" || phase === "loading" || phase === "boot" || phase === "results";
    let fov = portrait ? 66 : 52;
    let rate = 7;
    if (orbiting) {
      const angle = calm ? 0.55 : 0.55 + Math.sin(this.time * 0.22) * 0.5;
      const radius = portrait ? 9.5 : 7.4;
      // On wide screens the menus sit on the right, so the auto is framed to the left.
      this.tmp.set(Math.sin(angle) * radius, 2.9, Math.cos(angle) * radius).applyQuaternion(this.q);
      this.eye.copy(this.focus).add(this.tmp);
      const right = this.tmp.set(Math.cos(angle), 0, -Math.sin(angle)).applyQuaternion(this.q);
      this.look.copy(this.focus).addScaledVector(right, portrait ? 0 : 2.3).setY(this.focus.y + (portrait ? -0.4 : 1.35));
      rate = 2.6;
      fov = portrait ? 58 : 46;
    } else {
      this.cameraOffset = damp(this.cameraOffset, offset, 5.5, dt);
      const back = portrait ? 11.5 : 8.8;
      // Duck under the bunting of the start and finish gates instead of flying through it.
      const height = portrait ? 7.2 : 5.35;
      const gate = Math.min(Math.abs(s - back - START_GATE), Math.abs(s - back - this.course.length));
      this.frame.point(s - back, this.cameraOffset * 0.92, height - (height - 3) * Math.exp(-((gate / 5) ** 2)), this.eye);
      this.frame.point(s + (portrait ? 9 : 10), this.cameraOffset, 0.7, this.look);
      if (!calm) fov += session.state.abilities.turbo.active > 0 ? 11 : (session.view.speed - 14) * 0.45;
      rate = 14;
    }
    if (!this.cameraReady) {
      this.cameraReady = true;
      this.cameraOffset = offset;
      camera.position.copy(this.eye);
      this.lookNow.copy(this.look);
    }
    camera.position.set(damp(camera.position.x, this.eye.x, rate, dt), damp(camera.position.y, this.eye.y, rate, dt), damp(camera.position.z, this.eye.z, rate, dt));
    this.lookNow.set(damp(this.lookNow.x, this.look.x, rate, dt), damp(this.lookNow.y, this.look.y, rate, dt), damp(this.lookNow.z, this.look.z, rate, dt));
    camera.lookAt(this.lookNow);

    this.trauma = Math.max(0, this.trauma - dt * 1.7);
    if (this.trauma > 0 && !calm) {
      const k = this.trauma * this.trauma;
      camera.rotation.z += k * 0.045 * Math.sin(this.time * 53);
      camera.rotation.x += k * 0.03 * Math.sin(this.time * 47 + 1);
    }
    const nextFov = damp(camera.fov, fov, 5, dt);
    if (Math.abs(nextFov - camera.fov) > 0.01) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }
  }

  dispose() {
    this.road.dispose();
    this.decor.dispose();
    this.hazards.dispose();
    this.auto.dispose();
    this.flying.dispose();
    this.particles.dispose();
    this.blob.geometry.dispose();
    this.blob.material.dispose();
  }
}
