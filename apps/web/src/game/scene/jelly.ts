import { Color, Group, Mesh, MeshStandardMaterial, Vector2 } from "three";
import type { Look } from "@auto-chaos/shared";
import { SURFACES, type ModelLibrary } from "./assets";
import { Spring } from "./spring";

export type JellyShape = "pudding" | "drop" | "cube" | "bean" | "star";
export type Mood = "calm" | "worried" | "shocked";

/** Where the face sits on each body: height, distance out, and gap between the eyes. */
const FACE: Record<JellyShape, { y: number; z: number; gap: number; size: number }> = {
  pudding: { y: 0.36, z: 0.47, gap: 0.15, size: 1.25 },
  drop: { y: 0.3, z: 0.385, gap: 0.13, size: 1.1 },
  cube: { y: 0.4, z: 0.325, gap: 0.15, size: 1.15 },
  bean: { y: 0.42, z: 0.39, gap: 0.14, size: 1.15 },
  star: { y: 0.42, z: 0.21, gap: 0.13, size: 1.05 },
};

/** Bends and ripples the body in the vertex shader and adds a cheap light-through-jelly glow. */
function jellyMaterial(color: string) {
  const uniforms = { uBend: { value: new Vector2() }, uRipple: { value: 0 }, uTime: { value: 0 } };
  const material = new MeshStandardMaterial({ color: new Color(color), vertexColors: true, roughness: 0.16, envMapIntensity: 1.1 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform vec2 uBend;\nuniform float uRipple;\nuniform float uTime;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        float jellyH = max(transformed.y, 0.0);
        transformed.xz += uBend * jellyH * jellyH;
        transformed.xz *= 1.0 + uRipple * sin(uTime * 24.0 - jellyH * 9.0) * jellyH;`,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      float jellyRim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0);
      totalEmissiveRadiance += diffuseColor.rgb * (0.16 + 0.6 * jellyRim);`,
    );
  };
  return { material, uniforms };
}

/** Where a hat sits on each body. */
const TOP: Record<JellyShape, number> = { pudding: 0.7, drop: 0.6, cube: 0.64, bean: 0.71, star: 0.8 };

export class Jelly {
  readonly group = new Group();
  private readonly body = new Group();
  private readonly face = new Group();
  private readonly eyes: Group[] = [];
  private readonly smile: Mesh;
  private readonly gasp: Mesh;
  private readonly topping: Mesh | null = null;
  private readonly skin: ReturnType<typeof jellyMaterial>;
  private readonly at: (typeof FACE)[JellyShape];
  private readonly squash = new Spring(190, 9);
  private readonly swayX = new Spring(120, 6);
  private readonly swayZ = new Spring(120, 6);
  private ripple = 0;
  private time: number;
  private nextBlink: number;
  private shock = 0;
  private worn: Look = "none";
  private extra: Group | null = null;

  constructor(private readonly models: ModelLibrary, private readonly shape: JellyShape, color: string, phase = 0) {
    this.time = phase * 1.7;
    this.nextBlink = 1.5 + phase;
    this.at = FACE[shape];
    this.skin = jellyMaterial(color);
    const part = (name: string, material = SURFACES.gloss) => {
      const mesh = new Mesh(models.geometry(name), material);
      mesh.castShadow = true;
      return mesh;
    };
    this.body.add(part(shape, this.skin.material));
    for (const side of [-1, 1]) {
      const eye = new Group();
      const pupil = part("pupil");
      pupil.position.set(side * -0.012, 0, 0.035);
      eye.add(part("eye"), pupil);
      eye.position.x = side * this.at.gap;
      this.eyes.push(eye);
      this.face.add(eye);
    }
    this.smile = part("smile");
    this.smile.position.set(0, -0.1, 0.045);
    this.gasp = part("gasp");
    this.gasp.position.set(0, -0.15, 0.045);
    this.face.add(this.smile, this.gasp);
    this.face.scale.setScalar(this.at.size);
    this.body.add(this.face);
    if (shape === "pudding") {
      this.topping = part("cherry");
      this.body.add(this.topping);
    }
    this.group.add(this.body);
  }

  wear(look: Look) {
    if (look === this.worn) return;
    this.worn = look;
    this.extra?.removeFromParent();
    this.extra = look === "none" ? null : this.models.group(`look_${look}`);
    if (!this.extra) return;
    if (look === "shades") {
      this.extra.position.z = 0.075;
      this.face.add(this.extra);
    } else {
      this.extra.position.y = TOP[this.shape];
      this.body.add(this.extra);
    }
  }

  /** Positive squashes the body flat, negative stretches it tall. */
  impulse(strength: number) {
    this.squash.kick(-strength);
    this.ripple = Math.min(0.09, this.ripple + Math.abs(strength) * 0.012);
  }

  startle(seconds = 0.8) {
    this.shock = seconds;
  }

  /** `pushX` and `pushZ` are the accelerations the jelly feels, `lean` runs from -1 to 1. */
  update(dt: number, motion: { pushX?: number; pushZ?: number; lean?: number; mood?: Mood } = {}) {
    this.time += dt;
    this.shock = Math.max(0, this.shock - dt);
    this.ripple *= Math.exp(-3 * dt);
    const breathe = Math.sin(this.time * 2.6) * 0.018;
    const stretch = Math.max(0.55, Math.min(1.5, 1 + this.squash.step(dt) + breathe));
    const wide = 1 / Math.sqrt(stretch);
    this.body.scale.set(wide, stretch, wide);

    const lean = motion.lean ?? 0;
    this.body.rotation.z = -lean * 0.5;
    const bendX = this.swayX.step(dt, (motion.pushX ?? 0) + lean * 0.42);
    const bendZ = this.swayZ.step(dt, motion.pushZ ?? 0);
    const { uBend, uRipple, uTime } = this.skin.uniforms;
    uBend.value.set(bendX, bendZ);
    uRipple.value = this.ripple;
    uTime.value = this.time;

    const { y, z } = this.at;
    this.face.position.set(bendX * y * y, y, z + bendZ * y * y);
    this.topping?.position.set(bendX * 0.44, 0.64, bendZ * 0.44);

    if (this.extra && this.worn !== "shades") this.extra.position.set(bendX * TOP[this.shape] ** 2, TOP[this.shape], bendZ * TOP[this.shape] ** 2);

    const mood: Mood = this.shock > 0 ? "shocked" : (motion.mood ?? "calm");
    this.smile.visible = mood === "calm";
    this.gasp.visible = mood !== "calm";
    this.gasp.scale.setScalar(mood === "shocked" ? 1.35 : 0.8);
    this.nextBlink -= dt;
    if (this.nextBlink < -0.12) this.nextBlink = 1.8 + ((this.time * 7.3) % 2.4);
    const open = mood === "shocked" ? 1.3 : this.nextBlink < 0 ? 0.12 : mood === "worried" ? 1.12 : 1;
    for (const eye of this.eyes) eye.scale.set(mood === "shocked" ? 1.2 : 1, open, 1);
  }

  dispose() {
    this.skin.material.dispose();
  }
}
