/**
 * Records the silent six-second loop of the landing page from the real game, using Chrome's own video encoder.
 * Start the game first. node tools/loop.mjs    BASE_URL=http://localhost:3000    ROAD=code of a road
 */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = fileURLToPath(new URL("../apps/web/public/assets/images/", import.meta.url));
const SECONDS = 6;
const browser = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
await page.addInitScript(() => localStorage.setItem("auto-chaos:settings", JSON.stringify({ quality: "medium", muted: true })));
await page.goto(`${BASE}/play?dev=1&road=${process.env.ROAD ?? "CHAI7"}`);
await page.getByText("Watch", { exact: true }).click({ timeout: 90000 });
await page.locator("[data-scene]").waitFor({ timeout: 90000 });
await page.getByRole("button", { name: "Start the auto" }).click();
// Past the countdown and into the first obstacles.
await page.waitForTimeout(Number(process.env.WAIT ?? 9000));
if (process.env.LOOK) await page.screenshot({ path: process.env.LOOK });
// The still that shows first, and stays for people who ask for less motion.
const hide = await page.addStyleTag({ content: "body *:not(:has(canvas), canvas) { visibility: hidden !important }" });
await sharp(await page.screenshot()).webp({ quality: 74 }).toFile(`${OUT}loop.webp`);
await hide.evaluate((el) => el.remove());
for (const [ext, type] of [["webm", "video/webm;codecs=vp9"], ["mp4", "video/mp4;codecs=avc1.42E01F"]]) {
  const data = await page.evaluate(async ([type, ms]) => {
    if (!MediaRecorder.isTypeSupported(type)) return null;
    const recorder = new MediaRecorder(document.querySelector("canvas").captureStream(30), { mimeType: type, videoBitsPerSecond: 1_500_000 });
    const parts = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    const done = new Promise((r) => (recorder.onstop = r));
    recorder.start();
    await new Promise((r) => setTimeout(r, ms));
    recorder.stop();
    await done;
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    let text = "";
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(text);
  }, [type, SECONDS * 1000]);
  if (!data) {
    console.log(`${ext}: this Chrome cannot encode it`);
    continue;
  }
  const file = Buffer.from(data, "base64");
  await writeFile(`${OUT}loop.${ext}`, file);
  console.log(`loop.${ext} ${Math.round(file.length / 1024)} KB`);
}
await browser.close();
