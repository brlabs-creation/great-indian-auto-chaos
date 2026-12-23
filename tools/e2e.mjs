/**
 * Plays the built game in a real browser and checks controls, layout and failure screens.
 * Start the game first (`npm run build && npm start`), then run `npm run test:e2e`.
 * Set BASE_URL to test another address. Uses the installed Chrome. The checks run side by side.
 */
import assert from "node:assert/strict";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const LANDSCAPE = { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const browser = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist"] });
const problems = [];

async function open(options = {}, { path = "/play?road=CHAOS&dev=1", init, ready = "Pick your seat" } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...options });
  const page = await context.newPage();
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  if (init) await page.addInitScript(init);
  await page.goto(BASE + path);
  await page.getByText(ready).waitFor({ timeout: 40000 });
  return page;
}
async function start(page, seat) {
  await page.getByText(seat, { exact: true }).click();
  await page.getByRole("button", { name: "Start the auto" }).click();
  await page.locator("summary").click();
  await page.waitForFunction(() => /playing/.test(document.querySelector("details")?.textContent ?? ""), null, { timeout: 15000 });
}
/** Reads the developer panel, which refreshes twice a second. */
async function telemetry(page) {
  await page.waitForTimeout(550);
  const text = await page.locator("details").textContent();
  const [, s, x, lean] = /s (-?\d+) · x (-?[\d.]+) · lean (-?[\d.]+)/.exec(text);
  return { s: +s, x: +x, lean: +lean };
}

/** Waits for the auto to get somewhere, however slow the test machine is. */
async function until(page, condition) {
  for (let i = 0; i < 12; i++) {
    const now = await telemetry(page);
    if (condition(now)) return now;
  }
  assert.fail(`never happened: ${condition}`);
}

const checks = {
  async "keyboard steers, pause freezes the run"() {
    const page = await open();
    await start(page, "Driver");
    await page.keyboard.down("ArrowRight");
    await until(page, (t) => t.x > 1);
    await page.keyboard.up("ArrowRight");
    await page.keyboard.down("KeyA");
    await until(page, (t) => t.x < -1);
    await page.keyboard.up("KeyA");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog", { name: "Paused" }).waitFor();
    const before = await telemetry(page);
    const after = await telemetry(page);
    assert.equal(after.s, before.s);
    await page.getByRole("button", { name: "Keep going" }).click();
    await until(page, (t) => t.s > after.s);
  },

  async "a seat rejects inputs that belong to other roles"() {
    const page = await open();
    await start(page, "Driver");
    await page.getByRole("button", { name: "Test seat ownership" }).click();
    const reply = await page.locator("details pre").textContent();
    assert.match(reply, /driver: accepted/);
    assert.equal(reply.match(/not_role_owner/g)?.length, 3);
  },

  async "two fingers hold two touch controls at once"() {
    const page = await open(LANDSCAPE);
    await start(page, "Driver");
    const middle = async (name) => {
      const b = await page.getByRole("button", { name, exact: true }).boundingBox();
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    };
    const touch = await page.context().newCDPSession(page);
    const points = [{ ...(await middle("Right")), id: 1 }, { ...(await middle("Brake")), id: 2 }];
    const from = await telemetry(page);
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: points });
    assert.equal(await page.locator(".pad[data-pressed]").count(), 2);
    await until(page, (t) => t.x > from.x + 0.5);
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    assert.equal(await page.locator(".pad[data-pressed]").count(), 0);
  },

  async "the Navigator chooses a road at the split"() {
    const page = await open();
    await start(page, "Navigator");
    await page.getByText(/Choose a road/).waitFor({ timeout: 40000 });
    await page.keyboard.press("ArrowLeft");
    await page.getByText("Going left").waitFor({ timeout: 2000 });
  },

  async "controls never overlap and the road stays visible"() {
    for (const [width, height] of [[1440, 810], [844, 390], [667, 375], [390, 844], [360, 640], [1024, 768]]) {
      const touch = width < 1000;
      const page = await open({ viewport: { width, height }, isMobile: touch, hasTouch: touch }, { path: "/play?road=CHAOS" });
      await page.getByText("All four seats").click();
      const go = page.getByRole("button", { name: "Start the auto" });
      await go.click();
      if (touch && height > width) await page.getByText("Play upright anyway").click();
      await page.waitForTimeout(4200);
      const report = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll(".pad, .btn:not(.pad), .board")].map((el) => ({ name: el.textContent.slice(0, 14), r: el.getBoundingClientRect() }));
        const bad = [];
        boxes.forEach(({ name, r }, i) => {
          if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) bad.push(`${name} is off screen`);
          if (r.width < 44 || r.height < 44) bad.push(`${name} is too small to touch`);
          for (const o of boxes.slice(i + 1)) if (r.left < o.r.right && o.r.left < r.right && r.top < o.r.bottom && o.r.top < r.bottom) bad.push(`${name} overlaps ${o.name}`);
        });
        for (const fx of [0.42, 0.5, 0.58]) for (const fy of [0.3, 0.45, 0.6]) if (document.elementFromPoint(innerWidth * fx, innerHeight * fy)?.tagName !== "CANVAS") bad.push(`view is covered at ${fx}, ${fy}`);
        return bad;
      });
      assert.deepEqual(report, [], `${width}x${height}`);
      await page.context().close();
    }
  },

  async "lost graphics show a message and recover"() {
    const page = await open();
    await start(page, "Driver");
    await page.evaluate(() => {
      const lose = document.querySelector("canvas").getContext("webgl2").getExtension("WEBGL_lose_context");
      lose.loseContext();
      setTimeout(() => lose.restoreContext(), 1200);
    });
    await page.getByText("The graphics stopped").waitFor();
    await page.getByText("The graphics stopped").waitFor({ state: "detached", timeout: 8000 });
    await page.getByRole("button", { name: "Keep going" }).click();
    await until(page, (t) => t.s > 0);
  },

  async "a browser without WebGL 2 gets an explanation"() {
    const page = await open({}, {
      ready: "This browser cannot show 3D",
      init: () => {
        const real = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
          return type === "webgl2" ? null : real.call(this, type, ...rest);
        };
      },
    });
    await page.getByRole("link", { name: "Back to the start" }).click();
    await page.getByRole("heading", { name: "The Great Indian Auto Chaos" }).waitFor();
  },

  async "a full run reaches the results and can start again"() {
    const page = await open();
    await start(page, "Watch");
    const results = page.getByRole("dialog", { name: "Results" });
    await results.waitFor({ timeout: 110000 });
    assert.match(await results.textContent(), /Pahunch gaye/);
    assert.equal(await results.locator("li").count(), 4);
    await page.getByRole("button", { name: "New road" }).click();
    await results.waitFor({ state: "detached" });
    await until(page, (t) => t.s > 0);
  },
};

let failed = 0;
const only = process.argv[2];
await Promise.all(
  Object.entries(checks).filter(([name]) => !only || name.includes(only)).map(async ([name, run]) => {
    const at = Date.now();
    try {
      await run();
      console.log(`ok    ${name} (${((Date.now() - at) / 1000).toFixed(0)} s)`);
    } catch (error) {
      failed++;
      console.log(`FAIL  ${name}\n      ${error.message.split("\n").slice(0, 12).join("\n      ")}`);
    }
  }),
);
await browser.close();
if (problems.length) console.log("Browser errors:\n" + [...new Set(problems)].join("\n"));
process.exitCode = failed || problems.length ? 1 : 0;
