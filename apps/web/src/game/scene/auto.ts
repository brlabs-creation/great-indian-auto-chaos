import { RULES, type Role, type SimEvent } from "@auto-chaos/game-core";
import { Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, ConeGeometry, AdditiveBlending, ShaderMaterial, TorusGeometry, type Texture } from "three";
import type { Look } from "@auto-chaos/shared";
import type { ViewState } from "../session/session";
import type { ModelLibrary } from "./assets";
import { Jelly, type JellyShape, type Mood } from "./jelly";
import { Spring, damp } from "./spring";
import { signTexture } from "./textures";

export const CREW: Record<Role, { shape: JellyShape; color: string }> = {
  driver: { shape: "drop", color: "#21b8f5" },
  navigator: { shape: "bean", color: "#6fd32f" },
  jelly_master: { shape: "cube", color: "#9a5cff" },
  chaos_manager: { shape: "star", color: "#ff6a1f" },
};
export const HERO_COLOR = "#ffa313";

const SEATS: Record<Role, [number, number, number, number]> = {
  driver: [0, 0.86, -0.42, Math.PI],
  navigator: [-0.44, 0.98, 0.78, 0],
  jelly_master: [0, 0.98, 0.78, 0],
  chaos_manager: [0.44, 0.98, 0.78, 0],
};

const REACTS: Partial<Record<SimEvent["type"], Role>> = {
  ping: "navigator",
  route_chosen: "navigator",
  bounce: "jelly_master",
  ability_on: "chaos_manager",
};

export type AutoMotion = {
  view: Readonly<ViewState>;
  /** Extra heading from the road splitting, in radians. */
  drift: number;
  stability: number;
  shield: number;
  turbo: boolean;
  magnet: boolean;
  /** Seconds since the jelly was thrown off, or null while it is still aboard. */
  ejected: number | null;
};

/** The shared auto with its crew, the jelly on the roof and the three power-up effects. */
export class AutoRig {
  readonly group = new Group();
  readonly hero: Jelly;
  private readonly chassis = new Group();
  private readonly heroSeat = new Group();
  private readonly wheels: { spin: Group; steer: Group }[] = [];
  private readonly crew: Record<Role, Jelly>;
  private readonly heave = new Spring(260, 13);
  private readonly roll = new Spring(130, 9);
  private readonly nose = new Spring(130, 10);
  private readonly bubble: Mesh<SphereGeometry, ShaderMaterial>;
  private readonly flames = new Group();
  private readonly rings: Mesh<TorusGeometry, MeshBasicMaterial>[] = [];
  private readonly owned: { dispose(): void }[] = [];
  private lastSpeed = 0;
  private lastLateral = 0;
  private forward = 0;
  private sideways = 0;
  private time = 0;
  private lastAir = 0;

  constructor(models: ModelLibrary) {
    this.chassis.add(models.group("auto"));
    this.addLettering();
    for (const [x, z] of [[0, -1.1], [-0.66, 0.82], [0.66, 0.82]] as const) {
      const steer = new Group();
      const spin = models.group("wheel");
      steer.position.set(x, 0.305, z);
      steer.add(spin);
      this.group.add(steer);
      this.wheels.push({ spin, steer });
    }

    this.hero = new Jelly(models, "pudding", HERO_COLOR);
    this.hero.group.scale.setScalar(1.12);
    this.heroSeat.position.set(0, 1.99, 0.22);
    this.heroSeat.add(this.hero.group);
    this.chassis.add(this.heroSeat);

    const seat = (role: Role, i: number) => {
      const jelly = new Jelly(models, CREW[role].shape, CREW[role].color, i + 1);
      const [x, y, z, turn] = SEATS[role];
      jelly.group.position.set(x, y, z);
      jelly.group.rotation.y = turn;
      jelly.group.scale.setScalar(role === "driver" ? 0.72 : 0.6);
      this.chassis.add(jelly.group);
      return jelly;
    };
    this.crew = { driver: seat("driver", 0), navigator: seat("navigator", 1), jelly_master: seat("jelly_master", 2), chaos_manager: seat("chaos_manager", 3) };
    this.group.add(this.chassis);

    this.bubble = new Mesh(
      new SphereGeometry(1, 32, 20),
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uPower: { value: 0 } },
        vertexShader: `varying vec3 vN; varying vec3 vP; varying vec3 vO;
          void main(){ vO = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vP = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying vec3 vN; varying vec3 vP; varying vec3 vO; uniform float uTime; uniform float uPower;
          void main(){ float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vP))), 2.2);
            float band = smoothstep(0.93, 1.0, sin(vO.y * 12.0 - uTime * 5.0));
            gl_FragColor = vec4(mix(vec3(0.1,0.85,0.95), vec3(1.0), rim * 0.5), (rim * 0.95 + band * 0.14 + 0.05) * uPower); }`,
      }),
    );
    this.bubble.scale.set(1.75, 2.0, 2.3);
    this.bubble.position.y = 1.5;
    this.group.add(this.bubble);
    this.owned.push(this.bubble.geometry, this.bubble.material);

    for (const [radius, length, color] of [[0.17, 1.3, "#ff7a1f"], [0.09, 0.85, "#fff0a8"]] as const) {
      const geometry = new ConeGeometry(radius, length, 12).rotateX(Math.PI / 2).translate(0, 0, length / 2);
      const material = new MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
      this.owned.push(geometry, material);
      for (const x of [-0.42, 0.42]) {
        const flame = new Mesh(geometry, material);
        flame.position.set(x, 0.45, 1.42);
        this.flames.add(flame);
      }
    }
    this.group.add(this.flames);

    const ring = new TorusGeometry(1, 0.018, 8, 48).rotateX(Math.PI / 2);
    this.owned.push(ring);
    for (let i = 0; i < 3; i++) {
      const material = new MeshBasicMaterial({ color: new Color("#ff4fd0"), transparent: true, depthWrite: false, toneMapped: false });
      const mesh = new Mesh(ring, material);
      mesh.position.y = 0.12;
      this.owned.push(material);
      this.rings.push(mesh);
      this.group.add(mesh);
    }
  }

  wear(looks: Partial<Record<Role, Look>>) {
    for (const [role, jelly] of Object.entries(this.crew)) jelly.wear(looks[role as Role] ?? "none");
  }

  private addLettering() {
    const board = (lines: string[], w: number, h: number, y: number, z: number, style: Parameters<typeof signTexture>[1]) => {
      const texture: Texture = signTexture(lines, style, 512, Math.round((512 * h) / w));
      const geometry = new PlaneGeometry(w, h);
      const material = new MeshBasicMaterial({ map: texture });
      const mesh = new Mesh(geometry, material);
      mesh.position.set(0, y, z);
      this.chassis.add(mesh);
      this.owned.push(texture, geometry, material);
    };
    board(["HORN OK PLEASE"], 0.98, 0.24, 0.73, 1.424, { bg: "#241547", ink: "#ffcf3f", accent: "#ff3d8b" });
    board(["BR 04 JELLY"], 0.6, 0.145, 0.5, 1.439, { bg: "#ffb21a", ink: "#241547", accent: "#ffb21a" });
  }

  /** Visual reaction to something the rules reported. */
  react(e: SimEvent) {
    const all = Object.values(this.crew);
    switch (e.type) {
      case "major_hit":
        this.heave.kick(2.2);
        this.nose.kick(-3.2);
        this.hero.impulse(6);
        this.hero.startle(1.1);
        all.forEach((j) => (j.impulse(5), j.startle(1)));
        break;
      case "minor_hit":
        this.heave.kick(2.6);
        this.nose.kick(1.4);
        this.hero.impulse(4.5);
        this.hero.startle(0.6);
        all.forEach((j) => (j.impulse(3.5), j.startle(0.5)));
        break;
      case "smooth_breaker":
        this.heave.kick(1.2);
        this.hero.impulse(1.6);
        break;
      case "perfect_bounce":
        this.heave.kick(1.8);
        break;
      case "shield_block":
        this.nose.kick(-1.2);
        this.hero.impulse(2.5);
        break;
      case "drop":
        this.hero.impulse(1.5);
        break;
      case "bounce":
        this.hero.impulse(-5);
        break;
      case "ability_on":
        if (e.ability === "turbo") this.nose.kick(2);
        break;
    }
    const role = REACTS[e.type];
    if (role) this.crew[role].impulse(-4);
  }

  update(dt: number, m: AutoMotion) {
    this.time += dt;
    const { view } = m;
    const step = Math.max(dt, 1 / 240);
    this.forward = damp(this.forward, (view.speed - this.lastSpeed) / step, 10, dt);
    this.sideways = damp(this.sideways, (view.lateralVelocity - this.lastLateral) / step, 10, dt);
    this.lastSpeed = view.speed;
    this.lastLateral = view.lateralVelocity;
    const push = Math.max(-1, Math.min(1, this.forward / 18));
    const side = Math.max(-1, Math.min(1, this.sideways / 45));

    const rumble = Math.sin(this.time * 31) * 0.006 * Math.min(1, view.speed / 12);
    this.chassis.position.y = Math.max(-0.12, this.heave.step(dt)) + rumble;
    this.chassis.rotation.z = this.roll.step(dt, side * 0.12 + view.lateralVelocity * 0.006);
    this.chassis.rotation.x = this.nose.step(dt, push * 0.09);
    this.wheels.forEach(({ spin, steer }, i) => {
      spin.rotation.x -= (view.speed / 0.305) * dt;
      if (i === 0) steer.rotation.y = -view.lateralVelocity * 0.055;
    });

    // The roof jelly: hop while in the air, flat landing, then wobble.
    if (this.lastAir > 0 && view.air <= 0) this.hero.impulse(5.5);
    this.lastAir = view.air;
    const mood: Mood = m.stability < 30 || Math.abs(view.lean) > 0.6 ? "worried" : "calm";
    if (m.ejected === null) {
      const t = view.air > 0 ? 1 - view.air / RULES.jelly.bounceAirS : 0;
      this.hero.group.position.set(view.lean * 0.2, view.air > 0 ? 4 * 1.25 * t * (1 - t) : 0, 0);
      this.hero.group.rotation.set(0, 0, 0);
    } else {
      const t = m.ejected;
      const way = Math.sign(view.lean) || 1;
      this.hero.group.position.set(way * (0.2 + 3.6 * Math.min(t, 1.35)), Math.max(-1.95, 5.2 * t - 6.2 * t * t), -1.5 * Math.min(t, 1.35));
      this.hero.group.rotation.z = t < 1.35 ? -way * t * 4.65 : 0;
      this.hero.startle(0.2);
    }
    this.hero.update(dt, { lean: m.ejected === null ? view.lean : 0, pushX: -side * 0.45, pushZ: push * 0.55, mood });
    for (const [role, jelly] of Object.entries(this.crew)) {
      const flip = role === "driver" ? -1 : 1;
      if (m.ejected !== null) jelly.startle(0.2);
      jelly.update(dt, { pushX: -side * 0.7 * flip, pushZ: push * 0.6 * flip, mood });
    }

    // Shield flickers in its last second so nobody is surprised when it ends.
    const { uPower, uTime } = this.bubble.material.uniforms as { uPower: { value: number }; uTime: { value: number } };
    const flicker = m.shield < 1.2 ? 0.55 + 0.45 * Math.sin(this.time * 26) : 1;
    uPower.value = damp(uPower.value, m.shield > 0 ? flicker : 0, 14, dt);
    uTime.value = this.time;
    this.bubble.visible = uPower.value > 0.02;

    const thrust = damp(this.flames.scale.z, m.turbo ? 1 : 0.001, 12, dt);
    this.flames.visible = thrust > 0.03;
    this.flames.scale.set(1, 1, Math.max(0.001, thrust));
    this.flames.children.forEach((f, i) => f.scale.set(1, 1, 0.8 + 0.3 * Math.sin(this.time * 47 + i * 2)));

    this.rings.forEach((ring, i) => {
      ring.visible = m.magnet;
      const t = 1 - ((this.time * 0.9 + i / 3) % 1);
      ring.scale.setScalar(0.8 + t * RULES.abilities.magnet.radius * 0.75);
      ring.material.opacity = Math.sin(t * Math.PI) * 0.5;
    });
  }

  dispose() {
    this.hero.dispose();
    Object.values(this.crew).forEach((j) => j.dispose());
    this.owned.forEach((o) => o.dispose());
  }
}
