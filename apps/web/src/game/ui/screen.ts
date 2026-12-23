import { audio } from "../audio/engine";

/** Phones start in fullscreen landscape where the browser allows it. iPhones refuse, and get the rotate prompt. */
export async function goLandscape() {
  audio.unlock();
  if (!matchMedia("(pointer: coarse)").matches) return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    await (screen.orientation as ScreenOrientation & { lock?(o: string): Promise<void> }).lock?.("landscape");
  } catch {}
}
