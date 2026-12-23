"use client";

import { Environment as Surroundings, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ROLES, type Role } from "@auto-chaos/game-core";
import type { Environment, Look } from "@auto-chaos/shared";
import { Suspense, lazy, useEffect, useMemo, useRef } from "react";
import { BackSide, Color, NeutralToneMapping, PCFShadowMap, type DirectionalLight, type Mesh, type PerspectiveCamera } from "three";
import { director } from "../director";
import { useOnline } from "../online/store";
import { useGame } from "../store";
import { useModelLibrary } from "./assets";
import { GameWorld } from "./world";

const Effects = lazy(() => import("./Effects"));

const SUN = [26, 38, 16] as const;

/** Colours only. The road and the rules are the same in both. */
const PALETTE: Record<Environment, { top: string; mid: string; haze: string; sun: string; sunPower: number; ground: string; air: string; glow: string }> = {
  day: { top: "#2f9bea", mid: "#8fd8f7", haze: "#ffe9c9", sun: "#ffeecb", sunPower: 2.35, ground: "#d9a964", air: "#c4e6ff", glow: "#a9d8f5" },
  sunset: { top: "#4b3f9e", mid: "#f58a7a", haze: "#ffd0a0", sun: "#ffd2a1", sunPower: 2.35, ground: "#c99a7a", air: "#dcc6f2", glow: "#d9b7d8" },
};

/** Sky dome, sun disc and far hills. It travels with the camera, so it never gets closer. */
function Sky({ colors }: { colors: (typeof PALETTE)[Environment] }) {
  const ref = useRef<Mesh>(null);
  const uniforms = useMemo(() => ({ uTop: { value: new Color(colors.top) }, uMid: { value: new Color(colors.mid) }, uHaze: { value: new Color(colors.haze) } }), [colors]);
  useFrame(({ camera }) => ref.current?.position.copy(camera.position));
  return (
    <mesh ref={ref} scale={400} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[1, 40, 24]} />
      <shaderMaterial
        side={BackSide}
        depthWrite={false}
        depthTest={false}
        fog={false}
        uniforms={uniforms}
        vertexShader="varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
        fragmentShader={`varying vec3 vDir; uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHaze;
          float ridge(float a, float f, float p){ return 0.5 + 0.28*sin(a*f+p) + 0.16*sin(a*f*2.7+p*2.0) + 0.06*sin(a*f*6.1+p); }
          float puff(vec2 p, vec2 c, float r){ vec2 d = (p-c)*vec2(1.0, 2.6); return smoothstep(r, r*0.86, length(d)); }
          void main(){
            vec3 d = normalize(vDir); float a = atan(d.x, -d.z); float y = d.y;
            vec3 col = mix(uHaze, uMid, smoothstep(0.0, 0.2, y)); col = mix(col, uTop, smoothstep(0.16, 0.75, y));
            float sun = max(dot(d, normalize(vec3(-0.45, 0.42, -0.8))), 0.0);
            col += vec3(1.0,0.82,0.5) * (pow(sun, 420.0) * 2.0 + pow(sun, 14.0) * 0.22);
            float c = 0.0;
            for (int i = 0; i < 9; i++) { float k = float(i); vec2 at = vec2(-3.0 + k*0.72, 0.2 + 0.13*fract(k*0.618));
              vec2 p = vec2(a, y); c = max(c, puff(p, at, 0.11)); c = max(c, puff(p, at + vec2(0.1, -0.008), 0.085)); c = max(c, puff(p, at - vec2(0.1, 0.012), 0.075)); }
            col = mix(col, vec3(1.0, 0.98, 0.94), c * 0.9);
            float far = ridge(a, 3.0, 1.0) * 0.095 + 0.012; float near = ridge(a, 5.0, 4.0) * 0.05 + 0.004;
            col = mix(col, mix(uHaze, vec3(0.45,0.68,0.86), 0.62), smoothstep(far+0.002, far-0.002, y));
            col = mix(col, mix(uHaze, vec3(0.42,0.72,0.5), 0.6), smoothstep(near+0.002, near-0.002, y));
            col = mix(col, uHaze, smoothstep(0.012, -0.02, y));
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
}

function World() {
  const models = useModelLibrary();
  const runId = useGame((s) => s.runId);
  const tier = useGame((s) => s.tier);
  const sun = useRef<DirectionalLight>(null);
  const live = useRef<GameWorld | null>(null);
  const frames = useRef(0);
  const { scene } = useThree();
  const colors = PALETTE[useGame((s) => s.environment)];
  const room = useOnline((s) => s.room);
  const mode = useGame((s) => s.mode);
  const myLook = useGame((s) => s.look);
  const looks = useRef<Partial<Record<Role, Look>>>({});
  useEffect(() => {
    looks.current = room ? Object.fromEntries(room.crew.map((p) => [p.role, p.look])) : mode === "all" ? Object.fromEntries(ROLES.map((r) => [r, myLook])) : { [mode]: myLook };
  }, [room, mode, myLook]);

  useEffect(() => {
    const session = director.session;
    if (!session) return;
    const world = new GameWorld(session.course, models, { density: useGame.getState().tier === "high" ? 1 : 0.6 });
    live.current = world;
    scene.add(world.group);
    return () => {
      scene.remove(world.group);
      world.dispose();
      live.current = null;
    };
  }, [models, runId, scene]);

  useFrame(({ camera }, delta) => {
    const events = director.tick(delta);
    const world = live.current;
    if (!world || !director.session) return;
    world.setRealShadows(tier === "high");
    world.wear(looks.current);
    const { phase, calm } = useGame.getState();
    const paused = phase === "paused";
    world.update(paused ? 0 : Math.min(delta, 0.1), { session: director.session, events, phase, calm, camera: camera as PerspectiveCamera });
    if (sun.current) {
      sun.current.position.set(world.focus.x + SUN[0], world.focus.y + SUN[1], world.focus.z + SUN[2]);
      sun.current.target.position.copy(world.focus);
      sun.current.target.updateMatrixWorld();
    }
    // Leave the loading screen only after the scene has really been drawn.
    if (++frames.current === 3) void document.fonts.ready.then(() => director.loaded());
  });

  return (
    <directionalLight ref={sun} intensity={colors.sunPower} color={colors.sun} castShadow={tier === "high"} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}>
      <orthographicCamera attach="shadow-camera" args={[-24, 24, 30, -30, 4, 110]} />
    </directionalLight>
  );
}

/** Measures real frame times and steps quality down once if the device cannot keep up. */
function FrameMonitor() {
  const setDpr = useThree((s) => s.setDpr);
  const box = useRef({ frames: 0, time: 0, worst: 0, slow: 0, dpr: 0 });
  useFrame(({ gl }, delta) => {
    const b = box.current;
    const { calls, triangles } = gl.info.render;
    gl.info.reset();
    if (delta > 0.5) return;
    b.frames++;
    b.time += delta;
    b.worst = Math.max(b.worst, delta);
    if (b.time < 1) return;
    const fps = b.frames / b.time;
    Object.assign(director.perf, { fps, worstMs: b.worst * 1000, calls, triangles });
    const { phase, quality, tier } = useGame.getState();
    b.slow = phase === "playing" && fps < 45 ? b.slow + 1 : 0;
    if (b.slow >= 3 && quality === "auto") {
      b.slow = 0;
      if (tier === "high") useGame.setState({ tier: "low" });
      else if (b.dpr !== 0.75) setDpr((b.dpr = b.dpr === 1 ? 0.75 : 1));
    }
    b.frames = b.time = b.worst = 0;
  });
  return null;
}

export default function GameCanvas() {
  const tier = useGame((s) => s.tier);
  const high = tier === "high";
  const colors = PALETTE[useGame((s) => s.environment)];
  return (
    <Canvas
      className="!absolute inset-0"
      style={{ touchAction: "none" }}
      shadows={{ type: PCFShadowMap }}
      dpr={high ? [1, 1.75] : [1, 1.25]}
      gl={{ antialias: true, powerPreference: "high-performance", toneMapping: NeutralToneMapping }}
      camera={{ fov: 46, near: 0.3, far: 600, position: [4, 3, 7] }}
      onCreated={({ gl }) => {
        // FrameMonitor resets the counters, because post-processing draws several passes per frame.
        gl.info.autoReset = false;
        const el = gl.domElement;
        el.setAttribute("aria-hidden", "true");
        el.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          director.fail("context_lost");
        });
        el.addEventListener("webglcontextrestored", () => director.recovered());
      }}
    >
      <color attach="background" args={[colors.haze]} />
      <fog attach="fog" args={[colors.haze, 95, 245]} />
      <hemisphereLight args={[colors.air, colors.ground, 0.75]} />
      <Sky colors={colors} />
      <Surroundings resolution={64} frames={1}>
        <color attach="background" args={[colors.glow]} />
        <Lightformer intensity={3} color="#fff4dd" position={[4, 5, 3]} scale={[4, 3, 1]} />
        <Lightformer intensity={1.4} color="#ffffff" position={[-5, 3, 2]} scale={[2, 5, 1]} />
        <Lightformer intensity={0.8} color="#e8b777" position={[0, -4, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
      </Surroundings>
      <Suspense fallback={null}>
        <World />
      </Suspense>
      {high && (
        <Suspense fallback={null}>
          <Effects />
        </Suspense>
      )}
      <FrameMonitor />
    </Canvas>
  );
}
