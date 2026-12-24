import * as THREE from "three";
import { C, archWall, awning, bx, cyl, dome, group, hull, lump, make, niche, pane, person, prism, soft, strut, wheels } from "./kit.mjs";

const GLASS = "#4d7fa6";
const PINK = "#ef9a86";

export function city() {
  const out = [];
  const model = (name) => (out.push(make(name)), out.at(-1));
  const flat = { flat: true };

  const a = model("tower_a").add(bx(8, 1.2, 8), C.concrete, { at: [0, 0.6, 0] }).add(bx(7, 24, 7), GLASS, { at: [0, 12.5, 0], tint: { color: "#9fd4e8", from: 0, to: 25 } });
  for (let i = 0; i < 12; i++) a.add(bx(7.3, 0.55, 7.3), i % 6 === 5 ? C.marigold : "#f2ede4", { at: [0, 2.6 + i * 2, 0] });
  a.pair(bx(0.5, 24, 7.4), "#f2ede4", { at: [3.45, 12.5, 0] }).add(bx(3, 1.6, 3), C.concrete, { at: [0, 25.3, 0] }).add(cyl(0.08, 0.12, 4, 5), C.red, { at: [0, 28, 0] });
  const b = model("tower_b").add(bx(9, 1, 7), C.concrete, { at: [0, 0.5, 0] }).add(bx(4.6, 27, 6), "#3f6f97", { at: [-1.9, 14, 0], tint: { color: "#8cc7e2", from: 0, to: 28 } }).add(bx(4, 19, 5.4), "#e6d2b6", { at: [2.3, 10, 0] });
  for (let i = 0; i < 6; i++) b.add(bx(0.18, 27, 0.3), C.white, { at: [-4 + i * 0.84, 14, 3.05] });
  for (let i = 0; i < 9; i++) b.add(bx(4.2, 0.95, 5.6), i % 3 === 2 ? C.teal : "#6d8ba3", { at: [2.3, 2.4 + i * 2, 0] });
  b.add(bx(4.9, 0.5, 6.3), C.white, { at: [-1.9, 27.6, 0] }).add(bx(2, 1.2, 2), C.concrete, { at: [2.4, 20, 0] });

  const block = model("modern_block").add(bx(15, 9.2, 5.4), "#5f7180", { at: [0, 5.1, -0.6] }).add(bx(15.6, 0.5, 7), C.concrete, { at: [0, 9.9, 0] });
  for (let i = 0; i < 4; i++) block.add(bx(15.4, 0.32, 6.4), "#e2dbcf", { at: [0, 0.9 + i * 2.85, 0.1] });
  for (let i = 0; i < 13; i++) block.add(bx(0.26, 8.8, 1.5), "#d3cbbd", { at: [-7.4 + i * 1.233, 5.2, 2.7] });
  [[1, 0, "#e8573f"], [4, 1, "#f2b52e"], [8, 2, "#3d8f6b"], [10, 0, "#f2b52e"], [6, 1, "#3f79b8"], [2, 2, "#3f79b8"]].forEach(([x, y, c]) => block.add(bx(1, 1.1, 0.3), c, { at: [-6.78 + x * 1.233, 2 + y * 2.85, 2.5] }));
  for (const x of [-6.5, -2.2, 2.2, 6.5]) block.add(bx(0.5, 1, 1), C.concrete, { at: [x, 0.5, 2.3] });

  const bungalow = model("bungalow").add(bx(7.4, 3, 5), "#fbeed3", { at: [0, 1.5, -0.4] }).add(bx(4, 2.7, 4), "#f0b98a", { at: [-1.5, 4.4, -0.7] }).add(bx(8, 0.24, 6.6), C.white, { at: [0, 3.05, 0.2] }).add(bx(4.6, 0.24, 4.8), C.white, { at: [-1.5, 5.8, -0.5] });
  bungalow.add(bx(1.2, 2.1, 0.12), C.woodDark, { at: [-0.4, 1.1, 2.12] }).pair(bx(0.3, 3, 0.3), C.white, { at: [3.6, 1.5, 3.1] });
  pane(bungalow, -2.4, 1.7, 2.12, 1.5, 1.2);
  pane(bungalow, 1.9, 1.7, 2.12, 1.7, 1.2);
  pane(bungalow, -2.3, 4.5, 1.32, 1, 1.3);
  pane(bungalow, -0.6, 4.5, 1.32, 1, 1.3);
  for (let i = 0; i < 6; i++) bungalow.add(lump(0.35, 0), i % 2 ? C.pink : C.leaf, { at: [1.2 + i * 0.5, 3.4, 2.9], ...flat });
  bungalow.pair(bx(2.9, 0.9, 0.2), "#fbeed3", { at: [2.6, 0.45, 4.6] });

  const old = model("colonial_block").add(bx(14, 8.4, 5), "#e7b36c", { at: [0, 4.2, -0.5] }).add(bx(14.4, 0.3, 5.6), C.cream, { at: [0, 4, -0.3] }).add(bx(14.6, 0.45, 5.9), C.cream, { at: [0, 8.4, -0.3] });
  for (let i = 0; i < 6; i++) {
    const x = -5.75 + i * 2.3;
    niche(old, x, 0, 2.02, 1.5, 3.2);
    old.add(bx(0.4, 4, 0.5), C.cream, { at: [x - 1.15, 2, 2.1] }).add(bx(1, 2, 0.12), "#3f8a78", { at: [x, 6, 2.02] }).add(bx(1.4, 0.2, 0.4), C.cream, { at: [x, 7.15, 2.1] });
  }
  old.add(bx(0.4, 4, 0.5), C.cream, { at: [6.9, 2, 2.1] }).add(prism([[-0.2, 0], [0.2, 0], [0.2, 1.6], [-0.2, 1.6]], 3.4), C.cream, { at: [0, 8.6, 1.9] }).add(cyl(0.9, 0.9, 0.45, 14), "#e7b36c", { at: [0, 10.1, 1.92], rot: [Math.PI / 2, 0, 0] });

  const cafe = model("cafe").add(bx(6, 3.6, 4), "#8a5a44", { at: [0, 1.8, -1.4] }).add(bx(6.3, 0.2, 4.3), C.cream, { at: [0, 3.65, -1.4] }).add(bx(3.4, 2, 0.1), "#ffe7a8", { at: [0.9, 1.5, 0.62] }).add(bx(1.1, 2.2, 0.12), C.tealDeep, { at: [-1.9, 1.1, 0.63] }).add(bx(4.4, 0.66, 0.14), C.ink, { at: [0, 3.2, 0.66] });
  for (const x of [0.3, 1.5]) cafe.add(bx(0.1, 2, 0.14), C.woodDark, { at: [x, 1.5, 0.63] });
  awning(cafe, 6, 2.65, 1.2, [C.teal, C.cream], { depth: 1.4, tilt: 0.3 });
  for (const x of [-0.6, 1.8]) {
    cafe.add(cyl(0.6, 0.6, 0.08, 10), C.cream, { at: [x, 0.82, 2.5] }).add(cyl(0.05, 0.05, 0.8, 5), C.ink, { at: [x, 0.4, 2.5] }).add(cyl(0.09, 0.07, 0.16, 6), C.orange, { at: [x, 0.95, 2.5] });
    person(cafe, [x + 0.95, 0.2, 2.5], x > 0 ? "#ff3d8b" : "#21b8f5", { yaw: 0.4, scale: 0.95 });
  }
  for (let i = 0; i < 5; i++) cafe.add(lump(0.07, 0), "#fff3a8", { at: [-2.4 + i * 1.2, 2.35, 1.95] });

  const stand = model("auto_stand").add(bx(6, 0.16, 2.2), C.marigold, { at: [0, 2.9, -1.4] }).add(bx(6, 0.36, 0.1), C.ink, { at: [0, 2.85, -0.28] });
  for (const x of [-2.8, 0, 2.8]) stand.add(bx(0.12, 2.9, 0.12), C.ink, { at: [x, 1.45, -2.3] });
  stand.add(bx(4.6, 0.12, 0.5), C.wood, { at: [0, 0.6, -2] });
  for (const x of [-1.5, 1.5]) group(stand, { at: [x, 0, 0.7], yaw: 0.25 * Math.sign(x) }, (p) => {
    p.add(prism([[-1.2, 0.35], [-1.15, 0.95], [-0.8, 1.05], [-0.7, 0.5], [0, 0.5], [0.1, 0.95], [1.15, 0.95], [1.2, 0.35]], 1.3), "#2f9e55").add(soft(1.42, 0.3, 2.1, 0.1), "#ffc21a", { at: [0, 1.75, 0.1] }).add(bx(1.2, 0.5, 0.04), "#bfeaff", { at: [0, 1.32, -0.88] });
    p.pair(bx(0.07, 0.8, 0.07), C.ink, { at: [0.62, 1.3, -0.85] }).pair(bx(0.07, 0.8, 0.07), C.ink, { at: [0.62, 1.3, 1.05] }).add(bx(1.2, 0.6, 0.1), "#ffc21a", { at: [0, 1.25, 1.05] }).add(lump(0.12, 1), C.cream, { at: [0, 0.8, -1.2] });
    wheels(p, 0.6, [0.75], 0.28);
    p.add(cyl(0.28, 0.28, 0.16, 12), C.tyre, { at: [0, 0.28, -0.95], rot: [0, 0, Math.PI / 2] });
  });

  const via = model("viaduct").add(cyl(0.95, 1.05, 6, 12), C.concrete, { at: [0, 3, 0] }).add(cyl(2.3, 0.95, 1, 4), C.concrete, { at: [0, 6.4, 0], rot: [0, Math.PI / 4, 0], ...flat }).add(bx(5.2, 0.7, 20), "#e6dfd3", { at: [0, 7.35, 0] }).pair(bx(0.24, 0.8, 20), "#cfc6b8", { at: [2.5, 8, 0] }).pair(bx(0.1, 0.14, 20), C.marigold, { at: [2.63, 7.7, 0] }).pair(bx(0.12, 0.14, 20), C.steel, { at: [0.75, 7.77, 0] });
  for (let i = 0; i < 3; i++) via.add(bx(2.14 - i * 0.02, 0.25, 2.14), i % 2 ? C.ink : "#ffd21f", { at: [0, 0.4 + i * 0.25, 0], scale: [1, 1, 1] });

  const train = model("train").add(soft(2.9, 2.7, 18, 0.25), "#efe6d6", { at: [0, 2.3, 0] }).add(bx(2.96, 0.5, 17.8), "#7a3fa0", { at: [0, 1.35, 0] }).add(bx(2.96, 0.14, 17.8), C.marigold, { at: [0, 1.72, 0] }).add(bx(2.2, 0.3, 17), C.steel, { at: [0, 3.72, 0] });
  for (const z of [-5.6, 0, 5.6]) train.pair(bx(0.08, 2, 1.4), "#3a2a4a", { at: [1.46, 2.1, z] });
  for (const z of [-7.8, -3.4, -2.1, 2.1, 3.4, 7.8]) train.pair(bx(0.08, 0.85, 1), "#2c4560", { at: [1.46, 2.55, z] });
  for (const z of [-5.6, 0, 5.6]) train.pair(lump(0.3, 1), [C.pink, "#21b8f5", "#6fd32f"][(z + 5.6) / 5.6], { at: [1.5, 2.1, z + 0.3] });
  for (const z of [-9, 9]) train.add(bx(2.1, 1, 0.1), "#2c4560", { at: [0, 2.7, z] }).pair(cyl(0.16, 0.16, 0.12, 8), "#fff3a8", { at: [0.95, 1.4, z], rot: [Math.PI / 2, 0, 0] });
  for (const z of [-6.8, -5, 5, 6.8]) train.pair(cyl(0.45, 0.45, 0.2, 12), C.ink, { at: [0.75, 0.45, z], rot: [0, 0, Math.PI / 2] });
  train.pair(bx(0.3, 0.5, 3), C.ink, { at: [0.9, 0.75, 5.9] }).pair(bx(0.3, 0.5, 3), C.ink, { at: [0.9, 0.75, -5.9] });

  const front = model("palace_front").add(bx(14, 6, 2.6), PINK, { at: [0, 3, 0] }).add(bx(14.4, 0.4, 3), C.cream, { at: [0, 0.2, 0] });
  for (const [w, y, h] of [[10.5, 6, 2.2], [7.2, 8.2, 2.1], [4, 10.3, 2]]) front.add(bx(w, h, 2.3), PINK, { at: [0, y + h / 2, -0.1] }).add(bx(w + 0.3, 0.18, 2.6), C.cream, { at: [0, y, -0.05] });
  front.add(bx(14.3, 0.18, 2.9), C.cream, { at: [0, 3, 0] });
  [[8, 3.5, 1.1, 14], [6, 6.3, 1, 10.5], [4, 8.5, 1, 7.2], [2, 10.7, 1, 4]].forEach(([n, y, s, w], row) => {
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (w / n);
      front.add(bx(1.15, 1.7, 0.6), "#f7b3a0", { at: [x, y + 0.85, 1.35 - (row ? 0.25 : 0)] });
      for (const dx of [-0.3, 0.3]) front.add(bx(0.32, 0.85 * s, 0.1), "#7a3a4a", { at: [x + dx, y + 0.9, 1.66 - (row ? 0.25 : 0)] });
      front.add(dome(0.55, 5), C.cream, { at: [x, y + 1.7, 1.3 - (row ? 0.25 : 0)], scale: [1, 0.7, 0.6] });
    }
  });
  for (const x of [-4.6, 0, 4.6]) niche(front, x, 0.4, 1.32, 1.5, 2.3, "#7a3a4a");

  const palace = model("palace_domes").add(bx(20, 5.6, 6), "#f0d9b0", { at: [0, 2.8, -0.5] }).add(bx(20.5, 0.4, 6.6), "#c9a06a", { at: [0, 5.6, -0.4] }).add(bx(20.4, 0.4, 6.4), "#c9a06a", { at: [0, 0.2, -0.4] }).add(bx(5.4, 8, 6.8), "#f7e6c6", { at: [0, 4, -0.3] }).add(bx(5.8, 0.4, 7.2), "#c9a06a", { at: [0, 8, -0.3] });
  for (const x of [-8.1, -6.2, -4.3, 4.3, 6.2, 8.1]) {
    niche(palace, x, 0.4, 2.52, 1.2, 2.4);
    pane(palace, x, 4.2, 2.52, 0.9, 1.2, C.cream, "#5a3440");
  }
  niche(palace, 0, 0.4, 3.12, 2.4, 4.4);
  for (const x of [-1.5, 0, 1.5]) niche(palace, x, 5.4, 3.12, 0.8, 1.7);
  for (const [x, y, r] of [[0, 8.2, 2], [-8.6, 5.8, 1.35], [8.6, 5.8, 1.35]]) palace.add(cyl(r * 1.02, r * 1.02, 0.9, 14), "#f7e6c6", { at: [x, y + 0.45, -0.3] }).add(dome(r, 14), "#c0504a", { at: [x, y + 0.9, -0.3], scale: [1, 1.05, 1] }).add(cyl(0.05, 0.14, 0.9, 5), C.marigold, { at: [x, y + 1.3 + r, -0.3] });

  model("arch_gate").add(archWall(8, 11, 3, 3.6, 8), "#e3c190").pair(bx(2.5, 0.9, 3.6), "#c79f68", { at: [3.05, 0.45, 0] }).add(bx(8.8, 0.6, 3.7), "#c79f68", { at: [0, 8.9, 0] }).add(bx(9, 0.5, 3.9), "#c79f68", { at: [0, 11, 0] }).add(bx(6.4, 1.1, 2.8), "#e3c190", { at: [0, 11.8, 0] }).add(bx(4, 0.8, 2), "#c79f68", { at: [0, 12.7, 0] }).pair(bx(1.3, 3.2, 0.14), "#c79f68", { at: [2.9, 5.2, 1.5] }).pair(bx(1.3, 3.2, 0.14), "#c79f68", { at: [2.9, 5.2, -1.5] });

  const four = model("four_towers");
  for (const y of [0, Math.PI / 2]) for (const s of [-1, 1]) group(four, { yaw: y }, (p) => p.add(archWall(7, 6.6, 0.8, 3.2, 5.2).translate(0, 0, s * 3.1), "#f2dfb8"));
  four.add(bx(7.6, 0.4, 7.6), "#c9a06a", { at: [0, 6.7, 0] }).add(bx(6.8, 1.6, 6.8), "#f2dfb8", { at: [0, 7.6, 0] }).add(bx(7.3, 0.3, 7.3), "#c9a06a", { at: [0, 8.5, 0] });
  for (const x of [-3.5, 3.5]) for (const z of [-3.5, 3.5]) {
    four.add(cyl(0.62, 0.75, 15, 9), "#f7e8c8", { at: [x, 7.5, z] }).add(dome(0.72, 9), "#f7e8c8", { at: [x, 15.4, z], scale: [1, 1.25, 1] });
    for (const y of [6.7, 10, 13.2]) four.add(cyl(1, 0.8, 0.35, 9), "#c9a06a", { at: [x, y, z] });
    four.add(cyl(0.8, 0.8, 0.2, 9), "#c9a06a", { at: [x, 15.3, z] });
  }

  const truss = model("truss_bridge");
  const steel = "#8794a8";
  for (const x of [-7.2, 7.2]) {
    for (const z of [-3, 0, 3]) truss.add(bx(0.5, 9, 0.5), steel, { at: [x, 4.5, z] });
    for (const y of [1.2, 6.4, 9]) truss.add(bx(0.4, 0.4, 6.4), steel, { at: [x, y, 0] });
    for (const z of [-3, 0]) truss.add(strut([x, 1.2, z], [x, 6.4, z + 3], 0.26), "#a5b0c2").add(strut([x, 6.4, z], [x, 1.2, z + 3], 0.26), "#a5b0c2").add(strut([x, 6.4, z], [x, 9, z + 1.5], 0.22), "#a5b0c2").add(strut([x, 9, z + 1.5], [x, 6.4, z + 3], 0.22), "#a5b0c2");
    truss.add(bx(1, 0.8, 7), C.stone, { at: [x * 1.035, 0.4, 0] });
  }
  for (const z of [-3, 3]) {
    for (const y of [6.4, 9]) truss.add(bx(14.4, 0.4, 0.4), steel, { at: [0, y, z] });
    for (let i = 0; i < 6; i++) truss.add(strut([-7.2 + i * 2.4, i % 2 ? 9 : 6.4, z], [-4.8 + i * 2.4, i % 2 ? 6.4 : 9, z], 0.24), "#a5b0c2");
  }
  for (const s of [-1, 1]) truss.add(strut([-7.2, 9, -3 * s], [0, 9, 3 * s], 0.2), "#a5b0c2").add(strut([0, 9, -3 * s], [7.2, 9, 3 * s], 0.2), "#a5b0c2");

  const clock = model("clock_tower").add(bx(4, 1, 4), C.stone, { at: [0, 0.5, 0] }).add(bx(3, 9, 3), "#d9785f", { at: [0, 5.5, 0] }).add(bx(3.5, 0.35, 3.5), C.cream, { at: [0, 6, 0] }).add(bx(3.4, 3, 3.4), C.cream, { at: [0, 11.5, 0] }).add(bx(3.9, 0.35, 3.9), "#b4553f", { at: [0, 13.1, 0] }).add(dome(1.5, 12), "#3f8f88", { at: [0, 13.3, 0], scale: [1, 1.1, 1] }).add(cyl(0.05, 0.12, 1.1, 5), C.marigold, { at: [0, 15.4, 0] });
  for (const r of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) group(clock, { yaw: r }, (p) => {
    p.add(cyl(1.15, 1.15, 0.12, 16), C.ink, { at: [0, 11.5, 1.7], rot: [Math.PI / 2, 0, 0] }).add(cyl(1, 1, 0.16, 16), C.white, { at: [0, 11.5, 1.7], rot: [Math.PI / 2, 0, 0] }).add(bx(0.1, 0.75, 0.06), C.ink, { at: [0, 11.82, 1.8] }).add(bx(0.55, 0.1, 0.06), C.ink, { at: [0.24, 11.5, 1.8] });
    niche(p, 0, 7, 1.5, 1, 2.2);
    niche(p, 0, 1, 1.5, 1.3, 3.2);
  });

  const ghat = model("ghat_steps");
  for (let i = 0; i < 8; i++) ghat.add(bx(15 - (i % 2) * 0.05, 0.45, 1.2), i % 2 ? "#dcae78" : "#e9c18f", { at: [0, 0.1 + i * 0.42, 1.5 - i * 0.95] }).add(bx(15 - (i % 2) * 0.05, 0.5 * i + 0.2, 0.3), "#c99a66", { at: [0, i * 0.2, 1 - i * 0.95] });
  ghat.add(bx(15, 4.4, 2.6), "#d9a066", { at: [0, 2.2, -7.4] });
  for (const [x, c, h] of [[-5.5, "#e8c06a", 4.6], [0, "#e58f6a", 5.6], [5.2, "#8fc0b5", 4.2]]) {
    ghat.add(bx(4, h, 3), c, { at: [x, 3.2 + h / 2, -8] }).add(bx(4.3, 0.25, 3.3), C.cream, { at: [x, 3.3 + h, -8] });
    for (const dx of [-1.1, 0, 1.1]) niche(ghat, x + dx, 4.4, -6.48, 0.7, 1.6);
  }
  for (const [x, z, yaw, c] of [[-3.5, 4, 1.3, "#3f8fd0"], [3, 5.2, 1.75, C.pinkDeep]]) group(ghat, { at: [x, 0, z], yaw }, (p) => p.add(hull(4.4, 1.2, 0.55, 0.5), c).add(hull(4, 1, 0.4, 0.48), C.wood, { at: [0, 0.2, 0] }).add(bx(0.95, 0.07, 0.3), C.cream, { at: [0, 0.68, 0.6] }));
  for (const [x, c] of [[-6, C.orange], [-1.2, C.marigold], [5.5, C.pink]]) ghat.add(cyl(0.05, 0.05, 2.2, 5), C.wood, { at: [x, 2.7, -2.4] }).add(new THREE.ConeGeometry(1.2, 0.5, 9), c, { at: [x, 3.9, -2.4], ...flat });

  const portico = model("portico").add(bx(13, 5.6, 4), "#9fa6a8", { at: [0, 2.8, -3] });
  for (let i = 0; i < 8; i++) portico.add(bx(0.5, 6.6, 4), i % 3 === 1 ? "#e8573f" : i % 3 === 2 ? "#f2b52e" : C.concrete, { at: [-6.3 + i * 1.8, 3.3, 1] });
  portico.add(prism([[-5, 8.4], [-3, 7.2], [0, 6.7], [2.2, 7], [4, 8.2], [4.2, 8.7], [2, 7.6], [0, 7.3], [-3, 7.8], [-5, 9]], 15), "#ded6c8", flat).add(bx(16, 0.4, 9), C.concrete, { at: [0, 0.1, 0] }).add(bx(12, 0.06, 2.6), "#7cc4e0", { at: [0, 0.32, 5.4] }).add(bx(12.6, 0.24, 3.2), C.concrete, { at: [0, 0.14, 5.4] });

  const tomb = model("stepped_tomb").add(bx(16, 1, 12), "#c96a4a", { at: [0, 0.5, 0] }).add(bx(10, 6, 7), "#d9785f", { at: [0, 4, -0.5] }).add(bx(3.6, 7.4, 7.6), "#d9785f", { at: [0, 4.7, -0.4] }).add(bx(10.4, 0.35, 7.4), C.cream, { at: [0, 7, -0.5] }).add(bx(3.9, 0.35, 7.9), C.cream, { at: [0, 8.4, -0.4] });
  tomb.add(bx(2.9, 5.6, 0.14), C.cream, { at: [0, 4, 3.4] });
  niche(tomb, 0, 1.1, 3.46, 2.2, 5, "#5a3440");
  for (const x of [-3.5, 3.5]) for (const y of [1.3, 4.2]) niche(tomb, x, y, 3.02, 1.3, 2.3, "#5a3440");
  tomb.add(cyl(2.1, 2.2, 1.6, 16), C.cream, { at: [0, 8.4, -1] }).add(dome(2.4, 16), C.white, { at: [0, 9.2, -1], scale: [1, 1.15, 1] }).add(cyl(0.05, 0.2, 1, 6), C.marigold, { at: [0, 12.4, -1] });
  for (const x of [-4.2, 4.2]) tomb.add(cyl(0.9, 0.9, 0.15, 8), C.cream, { at: [x, 8.1, 2] }).add(dome(0.75, 10), C.white, { at: [x, 8.2, 2] }).pair(cyl(0.08, 0.08, 1, 5), "#d9785f", { at: [x + 0.55, 7.6, 2.4] });
  for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 0.5) niche(tomb, -7 + i * 1.75, 0.05, 6.02, 0.9, 0.85, "#8f4632");
  for (let i = 0; i < 3; i++) tomb.add(bx(2, 0.33, 0.6), C.cream, { at: [0, 0.8 - i * 0.33, 6.3 + i * 0.5] });
  return out;
}
