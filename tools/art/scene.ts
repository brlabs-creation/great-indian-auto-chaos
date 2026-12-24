/** Poses the game's own models for still pictures. Bundled and run by tools/art.mjs, never shipped. */
import { createCourse, placeById, type Role } from "@auto-chaos/game-core";
import type { Look } from "@auto-chaos/shared";
import * as THREE from "three";
import { loadModels } from "GAME/scene/assets";
import { AutoRig } from "GAME/scene/auto";
import { DecorSystem } from "GAME/scene/decor";
import { RoadFrame } from "GAME/scene/frame";
import { Land } from "GAME/scene/land";
import { Particles } from "GAME/scene/particles";
import { RoadSystem } from "GAME/scene/road";
import { reflections } from "GAME/scene/surroundings";

type V = [number, number, number];
export type Shot = {
  w: number; h: number; camera: V; target: V; fov: number;
  /** Metres along the road and sideways, and extra turn in radians. */
  auto?: { s: number; x: number; yaw?: number };
  world?: boolean;
  /** For the landing page: the road without the auto, or the auto with its shadow and nothing else. */
  layer?: "back" | "auto";
  only?: Role | "hat" | "body" | "base"; look?: Look;
  hero?: "calm" | "shocked" | "road"; crew?: "calm" | "shocked" | "cheer" | "none"; confetti?: boolean;
  /** Where the fallen jelly sits: metres behind the auto and to the right of the road's middle. */
  fell?: [number, number];
  faceFront?: boolean;
  turned?: number;
};

const ROLES: Role[] = ["driver", "navigator", "jelly_master", "chaos_manager"];
const canvas = document.querySelector("canvas")!;
const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
gl.toneMapping = THREE.NeutralToneMapping;
gl.shadowMap.enabled = true;
gl.shadowMap.type = THREE.PCFShadowMap;
const COLORS = { top: "#2f9bea", mid: "#8fd8f7", haze: "#ffe9c9" };

function sky() {
  return new THREE.Mesh(new THREE.SphereGeometry(400, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { t: { value: new THREE.Color(COLORS.top) }, m: { value: new THREE.Color(COLORS.mid) }, z: { value: new THREE.Color(COLORS.haze) } },
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 d; uniform vec3 t; uniform vec3 m; uniform vec3 z;
      float ridge(float a, float f, float p){ return 0.5 + 0.28*sin(a*f+p) + 0.16*sin(a*f*2.7+p*2.0) + 0.06*sin(a*f*6.1+p); }
      float puff(vec2 p, vec2 c, float r){ vec2 q = (p-c)*vec2(1.0, 2.6); return smoothstep(r, r*0.86, length(q)); }
      void main(){ vec3 n = normalize(d); float a = atan(n.x, -n.z); float y = n.y;
        vec3 col = mix(z, m, smoothstep(0.0, 0.2, y)); col = mix(col, t, smoothstep(0.16, 0.75, y));
        float c = 0.0; for (int i = 0; i < 9; i++) { float k = float(i); vec2 at = vec2(-3.0 + k*0.72, 0.2 + 0.13*fract(k*0.618)); vec2 p = vec2(a, y);
          c = max(c, puff(p, at, 0.11)); c = max(c, puff(p, at + vec2(0.1, -0.008), 0.085)); c = max(c, puff(p, at - vec2(0.1, 0.012), 0.075)); }
        col = mix(col, vec3(1.0, 0.98, 0.94), c * 0.9);
        float far = ridge(a, 3.0, 1.0) * 0.095 + 0.012; float near = ridge(a, 5.0, 4.0) * 0.05 + 0.004;
        col = mix(col, mix(z, vec3(0.45,0.68,0.86), 0.62), smoothstep(far+0.002, far-0.002, y));
        col = mix(col, mix(z, vec3(0.42,0.72,0.5), 0.6), smoothstep(near+0.002, near-0.002, y));
        col = mix(col, z, smoothstep(0.012, -0.02, y)); gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
}

export async function shoot(shot: Shot, seed = "CHALO"): Promise<void> {
  const models = await loadModels(() => {});
  gl.setSize(shot.w, shot.h, false);
  const scene = new THREE.Scene();
  const light = reflections(gl, "#a9d8f5");
  scene.environment = light.texture;
  scene.add(new THREE.HemisphereLight("#c4e6ff", "#d9a964", 0.75));
  const sun = new THREE.DirectionalLight("#ffeecb", 2.35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 4, far: 120 });
  scene.add(sun, sun.target);

  const course = createCourse(seed);
  const frame = new RoadFrame(course);
  const s = shot.auto?.s ?? 2;
  if (shot.layer === "auto") {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: "#241547", opacity: 0.42 }));
    frame.point(s, 0, 0.012, ground.position);
    ground.receiveShadow = true;
    scene.add(ground);
  } else if (shot.world !== false) {
    scene.fog = new THREE.Fog(COLORS.haze, 95, 245);
    scene.add(sky());
    const land = new Land(course, placeById(course.placeId).scenery);
    const road = new RoadSystem(course, frame, land);
    const decor = new DecorSystem(course, frame, models, land, 1, null);
    road.update(s);
    decor.update(s);
    scene.add(road.group, decor.group);
  }
  const rig = new AutoRig(models);
  const look = shot.look ?? "none";
  rig.wear(Object.fromEntries(ROLES.map((r) => [r, look])));
  const at = frame.point(s, shot.auto?.x ?? 0, 0, new THREE.Vector3());
  rig.group.position.copy(at);
  frame.rotation(s, shot.auto?.yaw ?? 0, rig.group.quaternion);
  const motion = { view: { s, offset: 0, x: 0, lateralVelocity: 0, speed: 0, lean: 0, air: 0 }, drift: 0, stability: shot.hero === "calm" ? 100 : 80, shield: 0, turbo: false, magnet: false, ejected: null, arrived: null, squat: 0, brace: false, lights: false, calm: true } as never;
  const crew = (rig as unknown as { crew: Record<Role, { group: THREE.Group; startle(s: number): void; impulse(n: number): void }> }).crew;
  for (let i = 0; i < 40; i++) {
    if (shot.hero === "shocked" || shot.hero === "road") rig.hero.startle(1);
    if (shot.crew === "shocked") ROLES.forEach((r) => crew[r].startle(1));
    rig.update(1 / 60, motion);
  }
  if (shot.faceFront) for (const jelly of [rig.hero, ...ROLES.map((r) => crew[r])]) jelly.group.rotation.y = Math.PI;
  // In the waiting room everyone looks at the camera, the Driver over the shoulder.
  if (shot.turned !== undefined) for (const [i, r] of ROLES.entries()) crew[r].group.rotation.y = shot.turned * (i ? 1 : 1.5);
  if (shot.crew === "cheer") ROLES.forEach((r, i) => ((crew[r].group.position.y += 0.1 + (i % 3) * 0.09), (crew[r].group.rotation.z = (i - 1.5) * 0.12)));
  if (shot.crew === "none") ROLES.forEach((r) => (crew[r].group.visible = false));
  if (shot.layer !== "back") scene.add(rig.group);
  if (shot.hero === "road") {
    // The jelly has left the auto and sits on the road behind it.
    const hero = rig.hero.group;
    scene.attach(hero);
    frame.point(s - (shot.fell?.[0] ?? 5), shot.fell?.[1] ?? 1, 0, hero.position);
    hero.rotation.set(0, 0.25, 0.16);
    hero.scale.setScalar(1.35);
  }
  // The hands were placed for bodies that look the other way.
  if (shot.faceFront || shot.turned !== undefined) rig.group.traverse((o) => void ((o as THREE.InstancedMesh).isInstancedMesh && (o.visible = false)));
  fresh(scene);
  if (shot.only) isolate(rig, crew, shot.only);

  const camera = new THREE.PerspectiveCamera(shot.fov, shot.w / shot.h, 0.1, 900);
  const place = ([forward, right, up]: V, out: THREE.Vector3) => frame.point(s + forward, right, up, out);
  place(shot.camera, camera.position);
  camera.lookAt(place(shot.target, new THREE.Vector3()));
  if (shot.confetti) {
    const p = new Particles();
    for (const [dx, up] of [[-2.4, 3.6], [0, 4.6], [2.4, 3.6]] as const) p.planks.burst(frame.point(s, (shot.auto?.x ?? 0) + dx, up, new THREE.Vector3()), -9, { count: 30, colors: ["#ff3d8b", "#ffb21a", "#12b5a6", "#9a5cff", "#ffffff", "#6fd32f"], speed: 3, up: 3, size: 0.1, life: 3, gravity: 5 });
    for (let i = 0; i < 14; i++) p.update(1 / 60, camera);
    scene.add(p.planks.mesh);
  }
  scene.children.filter((o) => (o as THREE.Mesh).geometry?.type === "SphereGeometry" && (o as THREE.Mesh).scale.x === 1).forEach((o) => o.position.copy(camera.position));
  const focus = frame.point(s + 6, 0, 0, new THREE.Vector3());
  sun.target.position.copy(focus);
  sun.position.copy(focus).add(new THREE.Vector3(26, 38, 16));
  gl.setClearColor(0, 0);
  gl.render(scene, camera);
  gl.render(scene, camera);
  light.dispose();
}

/** The game's shared materials remember the scene they were first drawn in. Each picture is a new scene, so it gets its own. */
function fresh(scene: THREE.Scene) {
  const own = new Map<THREE.Material, THREE.Material>();
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshStandardMaterial) || Object.hasOwn(o.material, "onBeforeCompile")) return;
    let copy = own.get(o.material);
    if (!copy) own.set(o.material, (copy = o.material.clone()));
    o.material = copy;
  });
}

/** Leaves only one thing visible. Everything else still hides what is behind it, so the layers fit back together exactly. */
function isolate(rig: AutoRig, crew: Record<Role, { group: THREE.Group }>, only: NonNullable<Shot["only"]>) {
  const mine = (o: THREE.Object3D) => {
    for (const r of ROLES) {
      let inside = false;
      crew[r].group.traverse((c) => void (inside ||= c === o));
      if (inside) return only === r;
    }
    return only === "base";
  };
  rig.group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (mine(o)) return;
    const material = o.material as THREE.Material;
    const isCrew = ROLES.some((r) => { let hit = false; crew[r].group.traverse((c) => void (hit ||= c === o)); return hit; });
    if (isCrew || material.transparent) return void (o.visible = false);
    const cover = material.clone();
    cover.colorWrite = false;
    o.material = cover;
    o.renderOrder = -5;
  });
}

/** One big jelly for the character screen: the body, or only what it wears. */
export async function portrait(size: number, look: Look, part: "body" | "hat"): Promise<void> {
  const models = await loadModels(() => {});
  gl.setSize(size, size, false);
  const scene = new THREE.Scene();
  const light = reflections(gl, "#d9d3ff");
  scene.environment = light.texture;
  scene.add(new THREE.HemisphereLight("#ffffff", "#d9a964", 0.9));
  const sun = new THREE.DirectionalLight("#fff4dd", 2.4);
  sun.position.set(2, 4, 4);
  scene.add(sun);
  const { Jelly } = await import("GAME/scene/jelly");
  const { CREW } = await import("GAME/scene/auto");
  const jelly = new Jelly(models, CREW.jelly_master.shape, CREW.jelly_master.color, 1);
  jelly.wear(look);
  for (let i = 0; i < 20; i++) jelly.update(1 / 60, {});
  scene.add(jelly.group);
  fresh(scene);
  const extra = (jelly as unknown as { extra: THREE.Object3D | null }).extra;
  jelly.group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    let hat = false;
    extra?.traverse((c) => void (hat ||= c === o));
    if (part === "body" ? hat : !hat) {
      if (part === "body") return void (o.visible = false);
      const cover = (o.material as THREE.Material).clone();
      cover.colorWrite = false;
      o.material = cover;
      o.renderOrder = -5;
    }
  });
  jelly.group.rotation.y = 0.22;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.85, 2.75);
  camera.lookAt(0, 0.5, 0);
  gl.setClearColor(0, 0);
  gl.render(scene, camera);
  gl.render(scene, camera);
  light.dispose();
}

Object.assign(window, { shoot, portrait, artReady: true });
