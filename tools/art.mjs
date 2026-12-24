/**
 * Renders the still pictures of the website from the game's own models: landing, lobby, character and share cards.
 * node tools/art.mjs [name…]    GAME_SRC=other/copy/of/apps/web/src/game    OUT=folder for a trial run
 */
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright";
import sharp from "sharp";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const GAME = resolve(ROOT, process.env.GAME_SRC ?? "apps/web/src/game");
const OUT = resolve(ROOT, process.env.OUT ?? "apps/web/public/assets/images");
const CARDS = process.env.OUT ? OUT : resolve(ROOT, "apps/web/src/server/art");
const wanted = process.argv.slice(2);

const LOOKS = ["none", "marigold", "cap", "shades", "bow", "party"];
const ROLES = ["driver", "navigator", "jelly_master", "chaos_manager"];
/** Camera and target are [metres ahead of the auto, metres to the right of the road's middle, metres up]. */
const LOBBY = { w: 1200, h: 900, world: false, auto: { s: 0, x: 0 }, camera: [-6.3, -4.3, 1.5], target: [0.02, 0, 1.36], fov: 26, turned: -0.45 };
export const SHOTS = {
  // The whole picture, for the still behind the menus and for event cards.
  "hero-wide": { shot: { w: 2560, h: 1440, auto: { s: 1.8, x: -0.4, yaw: 0.16 }, camera: [-8.2, -2.4, 2.1], target: [9, -4.6, 3.1], fov: 50 }, size: [1920, 1080], quality: 78 },
  "hero-tall": { shot: { w: 1240, h: 2680, auto: { s: 0.6, x: -0.3 }, camera: [-8.8, 1.3, 2.7], target: [8, 0.1, 1.5], fov: 85 }, size: [900, 1945], quality: 76 },
  "landing-wide": { shot: { w: 2560, h: 1440, auto: { s: 1.8, x: -0.4, yaw: 0.16 }, camera: [-8.2, -2.4, 2.1], target: [9, -4.6, 3.1], fov: 50, layer: "back" }, size: [1920, 1080], quality: 80 },
  "landing-wide-auto": { shot: { w: 2560, h: 1440, auto: { s: 1.8, x: -0.4, yaw: 0.16 }, camera: [-8.2, -2.4, 2.1], target: [9, -4.6, 3.1], fov: 50, layer: "auto" }, size: [1920, 1080], quality: 82 },
  "landing-tall": { shot: { w: 1240, h: 2680, auto: { s: 0.6, x: -0.3 }, camera: [-8.8, 1.3, 2.7], target: [8, 0.1, 1.5], fov: 85, layer: "back" }, size: [900, 1945], quality: 80 },
  "landing-tall-auto": { shot: { w: 1240, h: 2680, auto: { s: 0.6, x: -0.3 }, camera: [-8.8, 1.3, 2.7], target: [8, 0.1, 1.5], fov: 85, layer: "auto" }, size: [900, 1945], quality: 82 },
  // Another crew waits at the gate and looks at you.
  "rival-wide": { shot: { w: 2560, h: 1440, auto: { s: 5.4, x: 0.9, yaw: 2.72 }, camera: [-9.6, -1.4, 1.8], target: [6, -3.9, 2.9], fov: 53, faceFront: true, crew: "cheer" }, size: [1920, 1080], quality: 78 },
  "rival-tall": { shot: { w: 1240, h: 2680, auto: { s: 4.6, x: 0.1, yaw: 2.8 }, camera: [-8.4, 0.3, 2.2], target: [8, 0, 1.3], fov: 87, faceFront: true, crew: "cheer" }, size: [900, 1945], quality: 76 },
  "card-arrived": { shot: { w: 2400, h: 1260, auto: { s: 1268, x: 3.4, yaw: 0.35 }, camera: [-6.6, 0.4, 2.2], target: [3, 2.2, 2.35], fov: 48, confetti: true, crew: "cheer" }, size: [1200, 630], format: "jpg" },
  "card-fell": { shot: { w: 2400, h: 1260, auto: { s: 60, x: 3.4, yaw: 0.22 }, camera: [-10.6, -1.2, 1.25], target: [2, -0.4, 1.6], fov: 42, hero: "road", fell: [4.6, 0.9], crew: "shocked" }, size: [1200, 630], format: "jpg" },
  "card-won": { shot: { w: 2400, h: 1260, auto: { s: 1231, x: 2.7, yaw: 0.2 }, camera: [-6.6, -0.6, 1.35], target: [6, -0.1, 3.3], fov: 56, confetti: true, crew: "cheer" }, size: [1200, 630], format: "jpg" },
  "story-arrived": { shot: { w: 1080, h: 1920, auto: { s: 1268, x: 2.6, yaw: 0.35 }, camera: [-8.2, 0.6, 2.4], target: [3, 4.6, 0.9], fov: 74, confetti: true, crew: "cheer" }, size: [1080, 1920], format: "jpg" },
  "story-fell": { shot: { w: 1080, h: 1920, auto: { s: 60, x: 0.9, yaw: 0.22 }, camera: [-11, 0.4, 1.9], target: [2, 0.5, -0.7], fov: 66, hero: "road", fell: [4.4, -0.2], crew: "shocked" }, size: [1080, 1920], format: "jpg" },
  "story-won": { shot: { w: 1080, h: 1920, auto: { s: 1230, x: 0.2 }, camera: [-7.8, 0.9, 2.2], target: [9, 0.1, 1.6], fov: 78, confetti: true, crew: "cheer" }, size: [1080, 1920], format: "jpg" },
  // Wrong turn: the jelly has missed its auto.
  "lost-wide": { shot: { w: 2560, h: 1440, auto: { s: 60, x: 3.4, yaw: 0.22 }, camera: [-10.6, -1.2, 1.25], target: [2, -0.4, 1.9], fov: 46, hero: "road", fell: [4.6, 0.9], crew: "calm" }, size: [1920, 1080], quality: 76 },
  "lost-tall": { shot: { w: 1240, h: 2680, auto: { s: 60, x: 0.9, yaw: 0.22 }, camera: [-11, 0.4, 1.9], target: [2, 0.3, 0.6], fov: 72, hero: "road", fell: [5.8, 0.3], crew: "calm" }, size: [900, 1945], quality: 74 },
  "auto-side": { shot: { w: 1000, h: 1000, world: false, auto: { s: 0, x: 0 }, camera: [0.1, 9, 1.7], target: [0.1, 0, 1.5], fov: 24 }, size: [320, 320], quality: 84 },
  "lobby/auto": { shot: { ...LOBBY, only: "base", crew: "none" }, size: [1000, 750], quality: 82 },
  ...Object.fromEntries(ROLES.flatMap((role) => LOOKS.map((look) => [`lobby/${role}-${look}`, { shot: { ...LOBBY, only: role, look }, size: [1000, 750], quality: 80 }]))),
  "me/body": { portrait: ["none", "body"], size: [560, 560], quality: 84 },
  ...Object.fromEntries(LOOKS.slice(1).map((look) => [`me/${look}`, { portrait: [look, "hat"], size: [560, 560], quality: 84 }])),
};

const { outputFiles } = await build({
  entryPoints: [resolve(ROOT, "tools/art/scene.ts")],
  bundle: true, write: false, format: "esm", target: "chrome120", logLevel: "error",
  alias: { GAME, "@auto-chaos/shared": resolve(ROOT, "packages/shared/src/looks.ts") },
  nodePaths: [resolve(ROOT, "node_modules")],
  external: [],
});
const FONT = resolve(ROOT, "node_modules/@fontsource-variable/baloo-2/files");
const page_ = `<!doctype html><style>
@font-face{font-family:"Baloo 2 Variable";src:url(/font/latin) format("woff2");font-weight:400 800;unicode-range:U+0000-00FF,U+2000-206F}
@font-face{font-family:"Baloo 2 Variable";src:url(/font/devanagari) format("woff2");font-weight:400 800;unicode-range:U+0900-097F}
body{margin:0}</style><canvas></canvas><script type="module" src="/scene.js"></script>`;
const server = createServer(async (req, res) => {
  const url = req.url.split("?")[0];
  try {
    if (url === "/") return res.setHeader("content-type", "text/html").end(page_);
    if (url === "/scene.js") return res.setHeader("content-type", "text/javascript").end(outputFiles[0].text);
    if (url.startsWith("/font/")) return res.end(await readFile(`${FONT}/baloo-2-${url.slice(6)}-wght-normal.woff2`));
    res.end(await readFile(resolve(ROOT, `apps/web/public${url}`)));
  } catch {
    res.writeHead(404).end();
  }
}).listen(0);
const browser = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist"] });
const page = await browser.newPage();
page.on("pageerror", (e) => console.error("page:", e.message));
await page.goto(`http://localhost:${server.address().port}/`);
await page.waitForFunction(() => window.artReady);
await page.evaluate(() => Promise.all([document.fonts.load('800 20px "Baloo 2 Variable"', "CHALO"), document.fonts.load('800 20px "Baloo 2 Variable"', "चलो")]));
for (const [name, { shot, portrait, size, quality = 82, format = "webp" }] of Object.entries(SHOTS)) {
  if (wanted.length && !wanted.some((w) => name.startsWith(w))) continue;
  const url = await page.evaluate(async ([shot, portrait]) => {
    if (portrait) await window.portrait(1120, ...portrait);
    else await window.shoot(shot);
    return document.querySelector("canvas").toDataURL("image/png");
  }, [shot, portrait]);
  // Share cards are drawn on the server, so their art lies next to the card's fonts.
  const path = resolve(/^(card|story)-/.test(name) ? CARDS : OUT, `${name}.${format}`);
  await mkdir(resolve(path, ".."), { recursive: true });
  const picture = sharp(Buffer.from(url.split(",")[1], "base64")).resize(...size);
  const file = await (format === "jpg" ? picture.flatten({ background: "#8fd8f7" }).jpeg({ quality, mozjpeg: true }) : picture.webp({ quality, alphaQuality: 90, effort: 6 })).toBuffer();
  await writeFile(path, file);
  console.log(`${name}.${format} ${Math.round(file.length / 1024)} KB`);
}
if (!wanted.length || wanted.includes("wordmark")) {
  // The painted name as a picture, for the share cards.
  const { outputFiles: [code] } = await build({
    stdin: { contents: `import { Wordmark } from "./apps/web/src/components/Wordmark"; import { renderToStaticMarkup } from "react-dom/server"; export default renderToStaticMarkup(<Wordmark />);`, loader: "tsx", resolveDir: ROOT },
    bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic", logLevel: "error",
  });
  const painted = { exports: {} };
  new Function("module", "exports", "require", code.text)(painted, painted.exports, createRequire(import.meta.url));
  const picture = painted.exports.default.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
  await sharp(Buffer.from(picture), { density: 110 }).resize(760).png({ palette: true }).toFile(resolve(CARDS, "wordmark.png"));
  console.log("wordmark.png");
}
await browser.close();
server.close();
