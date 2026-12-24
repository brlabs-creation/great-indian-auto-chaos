/**
 * Takes the picture of every place for the map, in the running game: the autopilot drives up to the sight and the camera stops there.
 * Needs a development server. node tools/place-pictures.mjs http://localhost:3000 [place,place…]
 */
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";
import { PLACES } from "../packages/game-core/src/index.ts";

const [site = "http://localhost:3000", only] = process.argv.slice(2);
const OUT = fileURLToPath(new URL("../apps/web/public/assets/images/places/", import.meta.url));
await mkdir(OUT, { recursive: true });
const jobs = PLACES.map((p) => p.id).filter((id) => !only || only.split(",").includes(id));
const browser = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist"] });
let bytes = 0;
const failed = [];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
    for (let id; (id = jobs.shift()); ) {
      try {
        await page.goto(`${site}/play?road=CHAOS&place=${id}&dev=1`, { timeout: 60_000 });
        await page.getByText("Watch", { exact: true }).click({ timeout: 30_000 });
        await page.getByRole("button", { name: "Start the auto" }).click();
        await page.addStyleTag({ content: "main > *:not(:has(canvas)) { opacity: 0 !important }" });
        await page.waitForFunction(() => Number(/playings (\d+)/.exec(document.querySelector("details")?.textContent ?? "")?.[1]) >= 150, null, { timeout: 45_000, polling: 60 });
        const shot = await page.screenshot({ clip: { x: 0, y: 40, width: 960, height: 450 } });
        const file = await sharp(shot).resize(640, 300).webp({ quality: 74, effort: 6 }).toFile(`${OUT}${id}.webp`);
        bytes += file.size;
      } catch (error) {
        failed.push(id);
        console.error(id, error.message.split("\n")[0]);
      }
    }
  }),
);
await browser.close();
console.log(`${Math.round(bytes / 1024)} KB in all.${failed.length ? ` Failed: ${failed.join(",")}` : ""}`);
process.exitCode = failed.length ? 1 : 0;
