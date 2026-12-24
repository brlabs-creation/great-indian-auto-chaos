/** Makes the picture that chat apps show for a shared link, from our own landing art. Run tools/art.mjs first. node tools/share-image.mjs */
import { stat } from "node:fs/promises";
import sharp from "sharp";

const folder = new URL("../apps/web/public/assets/images/", import.meta.url);
const file = (name) => decodeURIComponent(new URL(name, folder).pathname).replace(/^\/([A-Z]:)/, "$1");
const scene = await sharp(file("landing-wide.webp")).composite([{ input: file("landing-wide-auto.webp") }]).png().toBuffer();
await sharp(scene).resize(1200, 630, { fit: "cover", position: "centre" }).jpeg({ quality: 82, mozjpeg: true }).toFile(file("share.jpg"));
console.log(`share.jpg ${Math.round((await stat(file("share.jpg"))).size / 1024)} KB`);
