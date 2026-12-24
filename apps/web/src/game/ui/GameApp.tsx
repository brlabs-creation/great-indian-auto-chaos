"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Environment } from "@auto-chaos/shared";
import { director } from "../director";
import { identity } from "../identity";
import { useOnline } from "../online/store";
import { useGame } from "../store";
import { ControlPads } from "./ControlPads";
import { DevPanel } from "./DevPanel";
import { Hud } from "./Hud";
import { Lobby } from "./Lobby";
import { CrewMenu, type Entry } from "./CrewMenu";
import { Connecting, LostScreen, Reconnecting } from "./NetStatus";
import { Countdown, FaultScreen, Loading, PauseMenu, Results, RotatePrompt } from "./Overlays";
import { RoleSelect } from "./RoleSelect";

const GameCanvas = dynamic(() => import("../scene/GameCanvas"), { ssr: false });

const UPRIGHT_PHONE = "(orientation: portrait) and (pointer: coarse) and (max-width: 700px)";
const useMedia = (query: string) =>
  useSyncExternalStore(
    (notify) => {
      const list = matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () => matchMedia(query).matches,
    () => false,
  );

function hasWebGL2(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("The 3D scene failed", error);
    director.fail("load_failed");
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function GameApp({ road, dev, environment, ...entry }: Entry & { road: string | null; dev: boolean; environment: Environment }) {
  const phase = useGame((s) => s.phase);
  const mode = useGame((s) => s.mode);
  const fault = useGame((s) => s.fault);
  const calm = useGame((s) => s.calm);
  const result = useGame((s) => s.result);
  const announcement = useGame((s) => s.announcement);
  const menuOpen = useGame((s) => s.menuOpen);
  const link = useOnline((s) => s.link);
  const room = useOnline((s) => s.room);
  const [practice, setPractice] = useState(road !== null);
  const upright = useMedia(UPRIGHT_PHONE);
  const [stayUpright, setStayUpright] = useState(false);
  const inRun = phase === "countdown" || phase === "playing" || phase === "paused";
  const askToTurn = upright && !stayUpright && inRun;

  useEffect(() => {
    if (!hasWebGL2()) {
      director.fail("unsupported");
      return;
    }
    useGame.setState({ environment, look: identity.look });
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    director.boot({
      road,
      calm: matchMedia("(prefers-reduced-motion: reduce)").matches,
      weakDevice: matchMedia("(pointer: coarse)").matches || navigator.hardwareConcurrency <= 4 || memory <= 4,
    });
  }, [road, environment]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (director.key(e.code, e.type === "keydown", e.repeat)) e.preventDefault();
    };
    const away = () => {
      director.pad.releaseAll();
      if (document.hidden) director.pause();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("blur", away);
    document.addEventListener("visibilitychange", away);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", away);
      document.removeEventListener("visibilitychange", away);
      director.pause();
    };
  }, []);

  useEffect(() => {
    if (!askToTurn) return;
    director.stepAway();
    // Turning the phone, or choosing to stay upright, carries on: alone with a fresh countdown, online at once.
    return () => director.stepBack();
  }, [askToTurn]);

  return (
    <main className="game-root" data-calm={calm || undefined}>
      {fault !== "unsupported" && phase !== "boot" && (
        <SceneBoundary>
          <GameCanvas />
        </SceneBoundary>
      )}
      {(phase === "boot" || phase === "loading") && !fault && <Loading />}
      {phase === "role_select" && (link === "off" || link === "connecting") && (practice ? <RoleSelect dev={dev} onBack={() => setPractice(false)} /> : <CrewMenu {...entry} onPractice={() => setPractice(true)} />)}
      {phase === "role_select" && link === "connecting" && <Connecting />}
      {phase === "role_select" && (link === "online" || link === "reconnecting") && room && <Lobby room={room} />}
      {inRun && !askToTurn && <Hud />}
      {inRun && !askToTurn && phase !== "paused" && <ControlPads mode={mode} />}
      {phase === "countdown" && !askToTurn && <Countdown />}
      {(phase === "paused" || (menuOpen && inRun)) && !askToTurn && <PauseMenu />}
      {phase === "results" && result && <Results result={result} />}
      {askToTurn && <RotatePrompt onStay={() => setStayUpright(true)} />}
      {link === "reconnecting" && <Reconnecting />}
      {link === "lost" && <LostScreen />}
      {dev && <DevPanel />}
      {fault && <FaultScreen fault={fault} />}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </main>
  );
}
