import * as THREE from "three";
import { C, CAMEL, animal, ball, bx, cloth, cyl, fit, flatBlob, group, hull, lump, make, person, slab, soft, strut, wheels } from "./kit.mjs";

const GLASS = "#26324f";
const gloss = { surface: "gloss" };
const lights = (m, x, y, z) => m.pair(soft(0.28, 0.16, 0.08, 0.03), C.cream, { at: [x, y, -z], ...gloss }).pair(bx(0.26, 0.16, 0.06), C.red, { at: [x, y, z], ...gloss });

/** Traffic. It drives towards -Z and fits 2.2 by 4.2 metres. */
export function vehicles() {
  const out = [];
  const model = (name) => (out.push(make(name)), out.at(-1));

  const taxi = model("taxi");
  taxi.add(slab([[-1.9, 0.4], [-1.92, 0.8], [-1.05, 0.98], [1.75, 1.0], [1.9, 0.82], [1.88, 0.38]], 1.75, 0.08), "#2a2536", gloss);
  taxi.add(slab([[-1.0, 0.95], [-0.5, 1.5], [0.95, 1.52], [1.45, 0.98]], 1.5, 0.06), GLASS, gloss).add(slab([[-0.6, 1.46], [-0.45, 1.6], [0.9, 1.62], [1.08, 1.46]], 1.56, 0.05), "#ffc21a", gloss);
  taxi.add(soft(0.5, 0.18, 0.26, 0.05), C.cream, { at: [0, 1.74, 0.1], ...gloss }).pair(bx(0.03, 0.12, 3.4), "#ffc21a", { at: [0.88, 0.72, 0], ...gloss }).add(bx(1.8, 0.14, 0.12), C.steel, { at: [0, 0.45, 1.93], ...gloss }).add(bx(1.8, 0.14, 0.12), C.steel, { at: [0, 0.45, -1.95], ...gloss });
  lights(taxi, 0.62, 0.76, 1.94);
  wheels(taxi, 0.8, [-1.2, 1.15], 0.34, C.steel);

  const bus = (name, paint, band, roof) => {
    const m = model(name);
    m.add(soft(2.1, 2.05, 4.15, 0.16), paint, { at: [0, 1.6, 0], ...gloss }).add(bx(2.14, 0.32, 4), band, { at: [0, 1.0, 0] }).add(bx(1.8, 0.8, 0.06), GLASS, { at: [0, 2, -2.08], ...gloss }).add(bx(1.5, 0.66, 0.06), GLASS, { at: [0, 2.05, 2.08], ...gloss });
    for (let i = 0; i < 4; i++) m.pair(bx(0.05, 0.66, 0.78), GLASS, { at: [1.05, 2.05, -1.38 + i * 0.92], ...gloss });
    m.add(bx(2.12, 0.2, 0.12), C.ink, { at: [0, 0.6, 2.08] }).add(bx(2.12, 0.2, 0.12), C.ink, { at: [0, 0.6, -2.08] });
    lights(m, 0.78, 1.0, 2.1);
    wheels(m, 0.94, [-1.25, 1.25], 0.42, C.steel);
    roof(m);
    return fit(m, 1, 1, 0.98);
  };
  bus("city_bus", C.red, C.cream, (m) => m.add(bx(1.5, 0.12, 1), C.cream, { at: [0, 2.67, 0.4] }).add(bx(1.3, 0.24, 0.05), "#ffd21f", { at: [0, 2.5, -2.09] }));
  bus("tourist_bus", C.cream, "#2f9bd8", (m) => {
    m.pair(bx(0.05, 0.12, 3), C.steel, { at: [0.85, 2.85, 0] });
    [[-0.4, C.pink, -0.9], [0.4, C.teal, -0.6], [-0.35, C.wood, 0.15], [0.35, C.marigold, 0.4], [0, "#9a5cff", 1.15]].forEach(([x, c, z]) => m.add(soft(0.72, 0.4, 0.62, 0.08), c, { at: [x, 2.85, z] }));
  });

  const jeep = model("jeep");
  jeep.add(soft(1.75, 0.6, 3.5, 0.1), "#7d8f3e", { at: [0, 0.85, 0], ...gloss }).add(soft(1.45, 0.35, 1.2, 0.08), "#8fa24a", { at: [0, 1.25, -1.15], ...gloss }).add(bx(1.5, 0.6, 0.05), GLASS, { at: [0, 1.65, -0.5], rot: [-0.15, 0, 0], ...gloss });
  for (const z of [-0.45, 1.6]) jeep.pair(strut([0.75, 1.1, z], [0.75, 2.05, z], 0.08), C.ink, { at: [0, 0, 0] });
  jeep.add(bx(1.75, 0.1, 2.3), "#d9c08a", { at: [0, 2.1, 0.55] }).add(cyl(0.38, 0.38, 0.22, 14), C.tyre, { at: [0, 1.15, 1.85], rot: [Math.PI / 2, 0, 0] }).add(cyl(0.16, 0.16, 0.25, 8), C.steel, { at: [0, 1.15, 1.86], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 5; i++) jeep.add(bx(0.07, 0.3, 0.04), C.ink, { at: [-0.3 + i * 0.15, 0.98, -1.77] });
  lights(jeep, 0.66, 0.98, 1.76);
  wheels(jeep, 0.8, [-1.15, 1.1], 0.42, C.steel);

  const bigWheels = (m, x, z, r) => {
    for (const s of [-1, 1]) {
      m.add(new THREE.TorusGeometry(r, 0.07, 4, 12), C.woodDark, { at: [s * x, r, z], rot: [0, Math.PI / 2, 0] }).add(cyl(0.12, 0.12, 0.16, 8), C.marigold, { at: [s * x, r, z], rot: [0, 0, Math.PI / 2] });
      for (let i = 0; i < 3; i++) m.add(bx(0.05, r * 1.9, 0.07), C.wood, { at: [s * x, r, z], rot: [(i * Math.PI) / 3, 0, 0] });
    }
  };
  const camelCart = model("camel_cart");
  animal(camelCart, { at: [0, 0, -0.85], scale: 0.95 }, { ...CAMEL, neck: [0.8, 0.25], extra: cloth(C.pink, C.marigold) });
  camelCart.pair(strut([0.5, 1.1, -1.1], [0.62, 0.95, 0.6], 0.09), C.wood, { at: [0, 0, 0] }).add(bx(1.7, 0.16, 1.9), C.wood, { at: [0, 0.95, 1.1] }).pair(bx(0.08, 0.36, 1.9), C.pinkDeep, { at: [0.85, 1.2, 1.1] }).add(bx(1.7, 0.42, 0.08), C.marigold, { at: [0, 1.22, 2.04] });
  for (let i = 0; i < 4; i++) camelCart.add(soft(0.7, 0.5, 0.75, 0.16), i % 2 ? "#e6c48e" : "#c96a4a", { at: [i % 2 ? 0.38 : -0.38, 1.28, 0.65 + Math.floor(i / 2) * 0.85] });
  bigWheels(camelCart, 0.95, 1.15, 0.52);

  const bullock = model("bullock_cart");
  for (const x of [-0.5, 0.5]) animal(bullock, { at: [x, 0, -1.05], scale: 0.86 }, { coat: C.cream, horns: C.marigold, hump: 0.25, legs: 0.7, girth: 0.36, length: 1.2, neck: [0.25, 0.2] });
  bullock.add(bx(1.6, 0.12, 0.12), C.wood, { at: [0, 1.32, -1.35] }).add(strut([0, 1.25, -1.35], [0, 0.95, 0.6], 0.1), C.wood).add(bx(1.7, 0.14, 1.9), C.wood, { at: [0, 0.95, 1.1] }).add(ball(1, 8), C.straw, { at: [0, 1.25, 1.1], scale: [0.95, 0.85, 1], flat: true });
  bigWheels(bullock, 0.95, 1.15, 0.55);

  const milk = model("milk_van");
  milk.add(soft(1.7, 1.2, 1.2, 0.16), "#4aa7e0", { at: [0, 1.15, -1.25], ...gloss }).add(bx(1.45, 0.5, 0.06), GLASS, { at: [0, 1.42, -1.86], ...gloss }).add(bx(1.7, 0.12, 2.3), C.ink, { at: [0, 0.7, 0.6] }).add(bx(1.75, 0.35, 0.06), C.white, { at: [0, 0.92, 1.76] }).pair(bx(0.06, 0.35, 2.2), C.white, { at: [0.85, 0.92, 0.65] });
  for (let i = 0; i < 6; i++) milk.add(cyl(0.29, 0.31, 0.7, 10), C.steel, { at: [i % 2 ? 0.4 : -0.4, 1.1, 0 + Math.floor(i / 2) * 0.68], ...gloss }).add(cyl(0.17, 0.24, 0.18, 10), C.white, { at: [i % 2 ? 0.4 : -0.4, 1.52, Math.floor(i / 2) * 0.68] });
  lights(milk, 0.62, 0.82, 1.84);
  wheels(milk, 0.76, [-1.2, 1.05], 0.34, C.cream);

  const cane = model("cane_truck");
  cane.add(bx(2.1, 0.22, 4.1), C.ink, { at: [0, 0.65, 0] }).add(soft(2.1, 1.4, 1.2, 0.14), "#2f9e8f", { at: [0, 1.4, -1.45], ...gloss }).add(bx(1.8, 0.55, 0.05), GLASS, { at: [0, 1.65, -2.05], ...gloss }).add(bx(1.9, 0.3, 0.5), C.pink, { at: [0, 2.2, -1.55] });
  for (const z of [-0.6, 0.6, 1.8]) cane.pair(bx(0.1, 1.6, 0.1), C.marigold, { at: [1.02, 1.5, z] });
  cane.add(bx(1.9, 0.5, 2.7), "#7fa03c", { at: [0, 1.05, 0.7] });
  for (let i = 0; i < 26; i++) cane.add(cyl(0.085, 0.085, 2.6 + (i % 4) * 0.08, 5), ["#a9c653", "#8fae44", "#c7b05a"][i % 3], { at: [-0.85 + (i % 9) * 0.21, 1.4 + Math.floor(i / 9) * 0.3, 0.65 + (i % 3) * 0.05], rot: [Math.PI / 2, 0, (i % 5) * 0.02 - 0.04] });
  for (let i = 0; i < 5; i++) cane.add(new THREE.ConeGeometry(0.28, 0.7, 5), C.leaf, { at: [-0.8 + i * 0.4, 2.1, 1.75], rot: [1.1, 0, 0], flat: true });
  lights(cane, 0.8, 0.95, 2.08);
  wheels(cane, 0.95, [-1.35, 1.3], 0.42, C.marigold);
  return out;
}

/** Things that stand or lie in one lane: solid ones up to 2.4 m wide, flat ones about 1.75 m in radius. Animals face +X. */
export function blockers() {
  const out = [];
  const model = (name) => (out.push(make(name)), out.at(-1));
  const flat = { flat: true };
  const shade = (color, from, to) => ({ flat: true, tint: { color, from, to } });
  const cross = { yaw: -Math.PI / 2 };

  model("rocks").add(lump(0.75, 1), "#7d7068", { at: [-0.35, 0.5, 0], scale: [1, 1, 0.8], ...shade("#b0a294", 0, 1.2) }).add(lump(0.55, 1), "#6f635c", { at: [0.6, 0.35, 0.05], ...shade("#a3968a", 0, 0.9) }).add(lump(0.3, 0), "#978a7e", { at: [0.1, 0.2, 0.5], ...flat }).add(lump(0.24, 0), "#8b7e73", { at: [-0.95, 0.15, 0.35], ...flat }).add(lump(0.2, 0), "#a3968a", { at: [1.05, 0.12, 0.4], ...flat });
  animal(model("camel"), { ...cross, at: [-0.15, 0, 0] }, { ...CAMEL, extra: cloth(C.teal, C.pink) });
  animal(model("cattle"), { ...cross, at: [-0.2, 0, 0] }, { coat: C.cream, patch: "#b5764a", horns: C.stone, length: 1.6, hump: 0.2, neck: [0.28, 0.2] });
  animal(model("yak"), { ...cross, at: [-0.15, 0, 0] }, { coat: "#4a3a3a", dark: "#2f2428", horns: C.stone, legs: 0.6, girth: 0.52, length: 1.6, neck: [0.1, 0.18], long: true, hump: 0.3, nose: "#8d7a78", extra: (p, back) => p.add(bx(1.14, 0.34, 0.6), C.red, { at: [0, back + 0.2, 0.15] }).add(bx(1.17, 0.1, 0.64), C.marigold, { at: [0, back + 0.03, 0.15] }) });
  model("snow_pile").add(ball(1, 10), "#cfe3f2", { at: [-0.25, 0, 0], scale: [0.95, 0.95, 0.6], tint: { color: C.white, from: 0.1, to: 0.7 } }).add(ball(1, 9), "#cfe3f2", { at: [0.62, 0, 0.05], scale: [0.6, 0.62, 0.55], tint: { color: C.white, from: 0.1, to: 0.5 } }).add(lump(0.2, 0), "#8f8a92", { at: [0.15, 0.3, 0.52], ...flat }).add(cyl(0.035, 0.035, 1.3, 5), C.red, { at: [-0.3, 1.3, 0] }).add(bx(0.4, 0.26, 0.04), C.orange, { at: [-0.08, 1.8, 0] });

  const logs = model("logs");
  [[-0.0, 0.22, -0.3], [0, 0.22, 0.1], [0, 0.22, 0.5], [0.05, 0.58, -0.1], [-0.05, 0.58, 0.3], [0, 0.94, 0.1]].forEach(([x, y, z], i) => logs.add(cyl(0.21, 0.21, 2.3 - (i % 3) * 0.12, 8), i % 2 ? C.wood : C.woodDark, { at: [x, y, z], rot: [0, 0, Math.PI / 2] }).add(cyl(0.16, 0.16, 2.34 - (i % 3) * 0.12, 8), "#e3b983", { at: [x, y, z], rot: [0, 0, Math.PI / 2] }));

  const work = model("roadwork");
  work.add(ball(1, 9), "#8a6a4d", { at: [0.45, 0, -0.3], scale: [0.8, 0.7, 0.5], ...flat }).add(bx(2.2, 0.36, 0.08), C.white, { at: [0, 0.95, 0.3] });
  for (let i = 0; i < 4; i++) work.add(bx(0.26, 0.365, 0.09), C.red, { at: [-0.82 + i * 0.55, 0.95, 0.302] });
  for (const x of [-0.95, 0.95]) work.add(strut([x, 0, 0.55], [x, 1.2, 0.3], 0.08), C.ink).add(strut([x, 0, 0.05], [x, 1.2, 0.3], 0.08), C.ink).add(lump(0.12, 1), C.marigold, { at: [x, 1.3, 0.3] });
  work.add(strut([0.2, 0.3, -0.3], [0.75, 1.35, -0.45], 0.05), C.wood).add(bx(0.26, 0.3, 0.05), C.steel, { at: [0.8, 1.45, -0.46], rot: [0, 0, -0.45] });

  model("hay_spill").add(soft(1.05, 0.62, 0.7, 0.1), C.straw, { at: [-0.55, 0.31, 0], rot: [0, 0.2, 0] }).add(soft(1.0, 0.6, 0.7, 0.1), "#ddb044", { at: [0.6, 0.3, 0.05], rot: [0, -0.25, 0] }).add(soft(1.0, 0.58, 0.68, 0.1), "#f7d374", { at: [0, 0.88, 0], rot: [0, 0.1, 0.06] }).add(bx(0.07, 0.65, 0.73), C.red, { at: [-0.55, 0.31, 0], rot: [0, 0.2, 0] }).add(lump(0.3, 0), C.straw, { at: [0, 0.12, 0.5], scale: [1.6, 0.6, 1], ...flat }).add(lump(0.2, 0), C.straw, { at: [1.05, 0.1, 0.45], ...flat });

  const nuts = model("coconuts").add(cyl(0.55, 0.4, 0.6, 10), C.wood, { at: [-0.65, 0.32, 0], rot: [0, 0, 0.5] }).add(cyl(0.5, 0.5, 0.06, 10), C.straw, { at: [-0.52, 0.58, 0], rot: [0, 0, 0.5] });
  [[0.05, 0.2, 0], [0.45, 0.2, 0.2], [0.45, 0.2, -0.25], [0.85, 0.2, 0], [0.25, 0.52, 0], [0.65, 0.52, 0], [0.45, 0.82, 0], [-0.1, 0.18, 0.45], [1.05, 0.18, 0.4]].forEach((at, i) => nuts.add(lump(0.23, 1), i % 3 ? "#5fa63c" : "#8a5a34", { at, scale: [1, 1.1, 1] }));

  const boat = model("boat_trolley");
  group(boat, { at: [0, 0.55, 0], yaw: Math.PI / 2 }, (p) => p.add(hull(2.35, 0.95, 0.5, 0.35), "#2f8fd0").add(hull(2.1, 0.78, 0.4, 0.33), C.wood, { at: [0, 0.14, 0] }).add(bx(0.7, 0.07, 0.24), C.cream, { at: [0, 0.6, 0.3] }).add(bx(0.7, 0.07, 0.24), C.cream, { at: [0, 0.6, -0.4] }));
  boat.add(bx(1.7, 0.12, 0.7), C.ink, { at: [0, 0.48, 0] });
  for (const x of [-0.6, 0.6]) for (const z of [-0.42, 0.42]) boat.add(cyl(0.26, 0.26, 0.12, 10), C.tyre, { at: [x, 0.26, z], rot: [Math.PI / 2, 0, 0] }).add(cyl(0.11, 0.11, 0.15, 8), C.marigold, { at: [x, 0.26, z], rot: [Math.PI / 2, 0, 0] });

  const bike = model("cyclist");
  for (const x of [-0.62, 0.62]) bike.add(new THREE.TorusGeometry(0.38, 0.05, 5, 14), C.ink, { at: [x, 0.42, 0] }).add(bx(0.7, 0.03, 0.03), C.steel, { at: [x, 0.42, 0] }).add(bx(0.03, 0.7, 0.03), C.steel, { at: [x, 0.42, 0] });
  bike.add(strut([-0.62, 0.42, 0], [-0.2, 0.95, 0], 0.06), C.red).add(strut([-0.2, 0.95, 0], [0.45, 0.95, 0], 0.06), C.red).add(strut([-0.1, 0.42, 0], [0.45, 0.95, 0], 0.06), C.red).add(strut([0.62, 0.42, 0], [0.42, 1.15, 0], 0.06), C.red).add(bx(0.08, 0.06, 0.6), C.ink, { at: [0.4, 1.18, 0] }).add(bx(0.5, 0.06, 0.4), C.steel, { at: [-0.7, 0.92, 0] });
  for (const [x, z, c] of [[-0.8, 0.28, C.marigold], [-0.8, -0.28, C.marigold], [-0.75, 0, C.pink]]) bike.add(soft(0.42, 0.44, 0.34, 0.08), c, { at: [x, z ? 0.78 : 1.16, z] });
  person(bike, [-0.15, 0.92, 0], "#9a5cff", { yaw: Math.PI / 2 });

  const band = model("baraat");
  person(band, [-0.8, 0.08, 0], "#ff3d8b", { wave: true, scale: 1.05 });
  person(band, [0, 0.16, 0.12], "#ffb21a", { wave: true, scale: 1.1 });
  person(band, [0.8, 0.02, 0], "#12b5a6", { wave: true, scale: 1.05 });
  band.add(cyl(0.24, 0.24, 0.36, 10), C.red, { at: [-0.8, 0.42, 0.5], rot: [0, 0, Math.PI / 2] }).pair(cyl(0.25, 0.25, 0.05, 10), C.cream, { at: [0.0, 0.42, 0.5], rot: [0, 0, Math.PI / 2] });
  band.add(strut([0.5, 0.5, 0], [0.5, 2.1, 0], 0.05), C.wood).add(new THREE.ConeGeometry(0.95, 0.45, 10), C.pinkDeep, { at: [0.2, 2.2, 0], ...flat }).add(cyl(0.96, 0.96, 0.08, 10), C.marigold, { at: [0.2, 1.98, 0] });
  for (let i = 0; i < 6; i++) band.add(lump(0.08, 0), "#fff3a8", { at: [0.2 + Math.cos(i * 1.047) * 0.9, 1.86, Math.sin(i * 1.047) * 0.9] });
  for (const [x, c] of [[-0.8, C.marigold], [0, C.pinkDeep], [0.8, C.orange]]) band.add(cyl(0.2, 0.25, 0.16, 8), c, { at: [x, 0.98, 0] });
  fit(band, 0.88, 0.96, 0.72);

  const crates = model("produce");
  for (const [x, y, z, r] of [[-0.6, 0.22, 0, 0.1], [0.65, 0.22, -0.05, -0.2], [-0.45, 0.64, 0, -0.1]]) {
    group(crates, { at: [x, y, z], yaw: r }, (p) => {
      p.add(bx(0.95, 0.4, 0.62), C.wood).add(bx(0.98, 0.09, 0.65), "#d49a5f", { at: [0, 0.1, 0] }).add(bx(0.98, 0.09, 0.65), "#d49a5f", { at: [0, -0.1, 0] });
      for (let i = 0; i < 3; i++) p.add(lump(0.16, 0), "#ff8a1f", { at: [-0.28 + i * 0.28, 0.24, i % 2 ? 0.1 : -0.1] });
    });
  }
  for (let i = 0; i < 8; i++) crates.add(lump(0.14, 1), i % 2 ? "#ff8a1f" : "#ffa53d", { at: [-0.2 + (i % 5) * 0.27, 0.13, 0.42 + (i % 3) * 0.09] });

  const puddle = (name, layers) => {
    const m = model(name);
    layers.forEach(([r, seed, color, at = [0, 0], stretch = 1.05], i) => m.add(flatBlob(r, seed, 0.1), color, { at: [at[0], 0.014 + i * 0.008, at[1]], scale: [1, 1, stretch] }));
    return m;
  };
  const ice = puddle("ice", [[1.75, 3, C.white], [1.52, 3.2, "#5fbdec"], [0.75, 5, "#a6e0f8", [0.35, -0.5]]]);
  for (const [a, b] of [[[-0.9, -1], [0.1, -0.1]], [[0.1, -0.1], [0.9, 0.3]], [[0.1, -0.1], [-0.3, 1.1]], [[-0.4, -0.55], [-1.1, 0.1]]]) ice.add(strut([a[0], 0.034, a[1]], [b[0], 0.034, b[1]], 0.035), C.white);
  const sand = puddle("sand_drift", [[1.75, 2, "#dba55c"], [1.45, 2.4, "#efc27c"]]);
  for (let i = 0; i < 5; i++) sand.add(cyl(0.12, 0.12, 2 - Math.abs(i - 2) * 0.45, 6), i % 2 ? "#e2b068" : "#f7d496", { at: [(i % 2) * 0.15, 0, -1.3 + i * 0.62], rot: [0, 0.12, Math.PI / 2], scale: [1, 1, 1.7] });
  puddle("mud", [[1.75, 4, "#6b4a33"], [1.4, 4.4, "#543726"], [0.6, 2, "#8c6a4e", [-0.4, 0.5]], [0.35, 1, "#8c6a4e", [0.6, -0.7]]]);
  const salt = puddle("salt", [[1.75, 1.5, "#d99f94"], [1.45, 1.8, "#f7d3c8"]]);
  for (let i = 0; i < 5; i++) salt.add(strut([Math.cos(i * 1.256) * 0.2, 0.03, Math.sin(i * 1.256) * 0.2], [Math.cos(i * 1.256) * 1.25, 0.03, Math.sin(i * 1.256) * 1.4], 0.04), "#d99f94");
  return out;
}
