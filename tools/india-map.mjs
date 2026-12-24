// Turns the state boundaries of DataMeet India (CC BY 4.0) into small drawing paths for the map.
// Usage: node tools/india-map.mjs <folder with Admin2.shp and Admin2.dbf>
// Source: https://github.com/datameet/maps/tree/master/States
import { readFileSync, writeFileSync } from "node:fs";

const dir = process.argv[2];
if (!dir) throw new Error("Which folder holds Admin2.shp?");
const OUT = "apps/web/src/game/india/states.json";
const WIDTH = 1000;
const TOLERANCE = 0.9;
const SMALLEST = 1.2;
const KEEP_ISLANDS = new Set(["andaman-and-nicobar-islands", "lakshadweep", "dadra-and-nagar-haveli-and-daman-and-diu", "puducherry"]);

const dbf = readFileSync(`${dir}/Admin2.dbf`);
const count = dbf.readUInt32LE(4);
const head = dbf.readUInt16LE(8);
const size = dbf.readUInt16LE(10);
const fields = [];
for (let at = 32, from = 1; dbf[at] !== 13; at += 32) {
  const name = dbf.toString("latin1", at, at + 11).replace(/\0.*$/, "");
  fields.push({ name, from, length: dbf[at + 16] });
  from += dbf[at + 16];
}
const field = fields.find((f) => f.name === "ST_NM");
const names = Array.from({ length: count }, (_, i) => dbf.toString("utf8", head + i * size + field.from, head + i * size + field.from + field.length).trim());
const slug = (n) => n.replace(/&/g, "and").replace(/\bIslands?\b/g, "").trim().toLowerCase().replace(/[^a-z]+/g, "-").replace("andaman-and-nicobar", "andaman-and-nicobar-islands");

const shp = readFileSync(`${dir}/Admin2.shp`);
const shapes = [];
for (let at = 100; at < shp.length; ) {
  const bytes = shp.readUInt32BE(at + 4) * 2;
  const b = at + 8;
  const parts = shp.readUInt32LE(b + 36);
  const points = shp.readUInt32LE(b + 40);
  const starts = Array.from({ length: parts }, (_, i) => shp.readUInt32LE(b + 44 + i * 4));
  const from = b + 44 + parts * 4;
  shapes.push(starts.map((s, i) => Array.from({ length: (starts[i + 1] ?? points) - s }, (_, k) => [shp.readDoubleLE(from + (s + k) * 16), shp.readDoubleLE(from + (s + k) * 16 + 8)])));
  at = b + bytes;
}

// Lambert conformal conic, the usual projection for maps of India.
const rad = Math.PI / 180;
const [P1, P2, P0, L0] = [12.47 * rad, 35.17 * rad, 24 * rad, 80 * rad];
const t = (p) => Math.tan(Math.PI / 4 + p / 2);
const N = Math.log(Math.cos(P1) / Math.cos(P2)) / Math.log(t(P2) / t(P1));
const F = (Math.cos(P1) * t(P1) ** N) / N;
const R0 = F / t(P0) ** N;
const project = ([lon, lat]) => {
  const r = F / t(lat * rad) ** N;
  return [r * Math.sin(N * (lon * rad - L0)), -(R0 - r * Math.cos(N * (lon * rad - L0)))];
};
const flat = shapes.map((rings) => rings.map((ring) => ring.map(project)));
let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
for (const [x, y] of flat.flat(2)) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
const PAD = 20;
const scale = (WIDTH - 2 * PAD) / (x1 - x0);
const place = ([x, y]) => [(x - x0) * scale + PAD, (y - y0) * scale + PAD];
const height = Math.round((y1 - y0) * scale + 2 * PAD);

// Neighbours share their border point by point. Every border is cut at the points where three areas meet (or land meets sea)
// and simplified once, so both sides get the same line and no gaps open up.
const key = (p) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`;
const next = new Map();
for (const ring of shapes.flat())
  for (let i = 0; i + 1 < ring.length; i++) {
    const [a, b] = [key(ring[i]), key(ring[i + 1])];
    if (a === b) continue;
    (next.get(a) ?? next.set(a, new Set()).get(a)).add(b);
    (next.get(b) ?? next.set(b, new Set()).get(b)).add(a);
  }
const isNode = (k) => next.get(k).size !== 2;

function simplify(line) {
  if (line.length < 3) return line;
  const keep = new Uint8Array(line.length);
  keep[0] = keep[line.length - 1] = 1;
  const todo = [[0, line.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop();
    const [ax, ay] = line[a];
    const [dx, dy] = [line[b][0] - ax, line[b][1] - ay];
    const long = Math.hypot(dx, dy);
    let [worst, at] = [TOLERANCE, -1];
    for (let i = a + 1; i < b; i++) {
      const [px, py] = [line[i][0] - ax, line[i][1] - ay];
      const d = long ? Math.abs(px * dy - py * dx) / long : Math.hypot(px, py);
      if (d > worst) [worst, at] = [d, i];
    }
    if (at > 0) {
      keep[at] = 1;
      todo.push([a, at], [at, b]);
    }
  }
  return line.filter((_, i) => keep[i]);
}
/** The same direction for both neighbours, so both get the same result. */
function border(points, keys) {
  const back = keys[0] > keys.at(-1) || (keys[0] === keys.at(-1) && keys[1] > keys.at(-2));
  const line = simplify(back ? [...points].reverse() : points);
  return back ? line.reverse() : line;
}
const area = (r) => Math.abs(r.reduce((sum, [x, y], i) => sum + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * y, 0) / 2);

function outline(ring) {
  let raw = ring.filter((p, i) => i === 0 || key(p) !== key(ring[i - 1]));
  if (key(raw[0]) === key(raw.at(-1))) raw = raw.slice(0, -1);
  const keys = raw.map(key);
  let first = keys.findIndex(isNode);
  // A closed loop without a meeting point: start at the same point for everybody, and cut it in half.
  const loop = first < 0;
  if (loop) first = keys.indexOf([...keys].sort()[0]);
  const at = (i) => (first + i) % raw.length;
  const cuts = [0];
  for (let i = 1; i < raw.length; i++) if (loop ? i === raw.length >> 1 : isNode(keys[at(i)])) cuts.push(i);
  cuts.push(raw.length);
  const out = [];
  for (let c = 0; c + 1 < cuts.length; c++) {
    const span = Array.from({ length: cuts[c + 1] - cuts[c] + 1 }, (_, i) => at(cuts[c] + i));
    out.push(...border(span.map((i) => place(project(raw[i]))), span.map((i) => keys[i])).slice(0, -1));
  }
  return out;
}

const states = {};
shapes.forEach((rings, i) => {
  const id = slug(names[i]);
  const kept = rings
    .map((r) => ({ r, whole: area(r.map(project).map(place)) }))
    .sort((a, b) => b.whole - a.whole)
    .filter(({ whole }, n) => n === 0 || whole > (KEEP_ISLANDS.has(id) ? 0.12 : SMALLEST));
  let d = "";
  let [bx0, by0, bx1, by1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { r } of kept) {
    const line = outline(r);
    if (line.length < 3) continue;
    const nice = line.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
    for (const [x, y] of nice) [bx0, by0, bx1, by1] = [Math.min(bx0, x), Math.min(by0, y), Math.max(bx1, x), Math.max(by1, y)];
    d += nice.map(([x, y], n) => `${n ? "L" : "M"}${x} ${y}`).join("") + "Z";
  }
  states[id] = { d, box: [bx0, by0, bx1, by1].map((v) => Math.round(v)) };
});
writeFileSync(OUT, JSON.stringify({ width: WIDTH, height, projection: { n: N, f: F, r0: R0, lon0: 80, x0, y0, scale, pad: PAD }, states }) + "\n");
console.log(Object.keys(states).length, "areas,", Math.round(readFileSync(OUT).length / 1024), "KB", Object.keys(states).join(" "));
