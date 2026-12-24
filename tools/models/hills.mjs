import * as THREE from "three";
import { C, bx, cyl, gable, hull, leaf, lump, make, pane, rod } from "./kit.mjs";

const SNOW = "#ffffff";
const ICE = "#c9def0";

export function hills() {
  const out = [];
  const model = (name) => (out.push(make(name)), out.at(-1));
  const flat = { flat: true };

  const conifer = (name, tiers, low, high, snow) => {
    const m = model(name).add(cyl(0.13, 0.2, 1.4, 6), C.woodDark, { at: [0, 0.7, 0] });
    tiers.forEach(([r, h, y], i) => {
      m.add(new THREE.ConeGeometry(r, h, 8), low, { at: [0, y, 0], rot: [0, i * 0.5, 0], flat: true, tint: { color: high, from: y - h / 2, to: y + h / 2 } });
      if (snow) m.add(new THREE.ConeGeometry(r * 0.74, h * 0.72, 8), ICE, { at: [0, y + h * 0.17, 0], rot: [0, i * 0.5, 0], flat: true, tint: { color: SNOW, from: y - h * 0.2, to: y + h * 0.2 } });
    });
  };
  conifer("pine", [[1.35, 2, 2], [1.1, 1.8, 3.1], [0.8, 1.6, 4.2], [0.48, 1.3, 5.2]], "#1f6b48", "#4f9c5f");
  conifer("deodar", [[2.1, 1.3, 2], [1.75, 1.2, 3], [1.35, 1.1, 4], [0.95, 1.1, 4.9], [0.5, 1.3, 5.9]], "#255e57", "#5c9d86");
  conifer("pine_snow", [[1.45, 2, 2], [1.15, 1.8, 3.1], [0.82, 1.6, 4.2], [0.48, 1.3, 5.2]], "#1f5f4a", "#3f8a63", true);

  const chalet = model("chalet");
  chalet.add(bx(6, 2.4, 4.6), "#b4553f", { at: [0, 1.2, 0] }).add(bx(6.1, 0.3, 4.7), C.stone, { at: [0, 0.15, 0] });
  for (const y of [0.9, 1.6]) chalet.add(bx(6.06, 0.12, 4.66), C.woodDark, { at: [0, y, 0] });
  chalet.add(bx(6.4, 2.2, 5), C.wood, { at: [0, 3.5, 0] }).add(bx(6.6, 0.18, 5.9), C.woodDark, { at: [0, 2.45, 0.35] });
  chalet.add(gable(7.4, 3.4, 6.6), C.woodDark, { at: [0, 4.55, 0] }).add(gable(7.5, 3.35, 6.3), SNOW, { at: [0, 4.85, 0] }).add(gable(6.2, 2.9, 5), C.wood, { at: [0, 4.6, 0] });
  for (const x of [-2, 0, 2]) pane(chalet, x, 3.6, 2.52, 0.95, 1.15, "#f3d9a8", "#3a2a3c");
  for (let i = 0; i < 11; i++) chalet.add(bx(0.09, 0.75, 0.09), "#e3b983", { at: [-3.1 + i * 0.62, 2.9, 3.25] });
  chalet.add(bx(6.4, 0.1, 0.12), "#e3b983", { at: [0, 3.3, 3.25] }).add(bx(1.1, 1.9, 0.12), C.woodDark, { at: [-1.4, 1.15, 2.32] });
  pane(chalet, 1.4, 1.35, 2.32);
  chalet.add(bx(0.7, 1.8, 0.7), "#b4553f", { at: [1.9, 7.2, -1] }).add(bx(0.8, 0.25, 0.8), SNOW, { at: [1.9, 8.15, -1] });

  const slate = model("hill_house");
  slate.add(bx(5.4, 2.3, 4), C.stone, { at: [0, 1.15, 0] }).add(bx(5.8, 2, 4.4), "#c98a4f", { at: [0, 3.3, 0] }).add(gable(6.8, 2, 6), "#4d5b6e", { at: [0, 4.3, 0] }).add(gable(5.8, 1.7, 4.4), "#c98a4f", { at: [0.03, 4.28, 0] });
  slate.add(bx(6, 0.16, 5.6), C.woodDark, { at: [0, 2.35, 0.55] }).add(bx(6, 0.1, 0.1), C.cream, { at: [0, 3.2, 3.2] });
  for (let i = 0; i < 10; i++) slate.add(bx(0.09, 0.8, 0.09), C.cream, { at: [-2.85 + i * 0.633, 2.8, 3.2] });
  slate.pair(bx(0.16, 1.9, 0.16), C.woodDark, { at: [2.8, 3.35, 3.2] }).pair(bx(0.18, 2.3, 0.18), C.stoneDark, { at: [2.8, 1.15, 3.2] });
  for (const x of [-1.7, 0, 1.7]) pane(slate, x, 3.35, 2.22, 0.9, 1.1, "#2f8f86", "#29425f");
  slate.add(bx(1, 1.8, 0.1), "#2f8f86", { at: [-1.4, 0.95, 2.02] });
  pane(slate, 1.2, 1.3, 2.02);
  for (let i = 0; i < 6; i++) slate.add(cyl(0.14, 0.14, 0.7, 6), i % 2 ? C.wood : "#e3b983", { at: [2.1 + (i % 3) * 0.26, 0.2 + Math.floor(i / 3) * 0.26, 2.5], rot: [Math.PI / 2, 0, 0] });

  const stone = model("stone_house");
  stone.add(bx(6, 3, 4.6), "#f7efe0", { at: [0, 1.5, 0] }).add(bx(3.6, 2.5, 3.6), "#fff8ea", { at: [-1.1, 4.2, -0.4] }).add(bx(6.2, 0.34, 4.8), "#7a4a35", { at: [0, 3.05, 0] }).add(bx(3.8, 0.34, 3.8), "#7a4a35", { at: [-1.1, 5.5, -0.4] }).add(bx(6.1, 0.4, 4.7), C.stoneDark, { at: [0, 0.2, 0] });
  for (const [x, y, z] of [[-1.9, 1.75, 2.32], [2, 1.75, 2.32], [-1.9, 4.3, 1.42], [-0.3, 4.3, 1.42]]) stone.add(bx(1.05, 1.3, 0.1), "#3a2a30", { at: [x, y, z] }).add(bx(0.7, 0.9, 0.14), "#5f8fae", { at: [x, y, z] }).add(bx(1.2, 0.14, 0.3), "#b4553f", { at: [x, y + 0.7, z + 0.06] });
  stone.add(bx(1, 1.9, 0.12), "#b4553f", { at: [0.1, 1, 2.32] });
  for (let i = 0; i < 6; i++) stone.add(cyl(0.12, 0.12, 4.6, 5), i % 2 ? C.straw : "#a98a52", { at: [1.2 + i * 0.3, 3.35, 0], rot: [Math.PI / 2, 0, 0] });

  model("snow_rock").add(lump(0.95, 1), "#7b7f8c", { at: [0, 0.4, 0], scale: [1.2, 0.9, 1], ...flat }).add(lump(0.85, 1), ICE, { at: [0, 0.82, 0], scale: [1.15, 0.6, 0.98], ...flat, tint: { color: SNOW, from: 0.6, to: 1.1 } });
  model("snow_mound").add(new THREE.SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2), ICE, { scale: [2.6, 0.95, 1.6], tint: { color: SNOW, from: 0, to: 0.6 } }).add(new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), ICE, { at: [1.9, 0, 0.5], scale: [1.4, 0.6, 1.1], tint: { color: SNOW, from: 0, to: 0.4 } });

  const shikara = model("shikara").add(hull(6.4, 1.5, 0.55, 0.75), C.wood).add(hull(6, 1.3, 0.45, 0.72), "#7a4a2f", { at: [0, 0.16, 0] });
  for (const z of [-0.9, 1.1]) shikara.pair(cyl(0.05, 0.05, 1.35, 6), C.marigold, { at: [0.6, 1.1, z] });
  shikara.add(bx(1.5, 0.1, 2.5), C.red, { at: [0, 1.82, 0.1] }).add(gable(2.6, 0.45, 1.6), C.marigold, { at: [0, 1.86, 0.1], rot: [0, Math.PI / 2, 0] });
  for (let i = 0; i < 6; i++) shikara.pair(bx(0.05, 0.22, 0.34), i % 2 ? C.pink : C.teal, { at: [0.76, 1.7, -0.95 + i * 0.42] });
  shikara.add(bx(1, 0.25, 1.4), C.pinkDeep, { at: [0, 0.62, 0.2] }).add(bx(1, 0.5, 0.18), C.pink, { at: [0, 0.9, 0.95] });

  const apple = model("apple_tree").add(cyl(0.13, 0.2, 1.3, 7), C.woodDark, { at: [0, 0.65, 0] }).add(lump(1.25, 1), C.leafDark, { at: [0, 2.1, 0], scale: [1.1, 0.88, 1.1], ...flat, tint: { color: C.leafLight, from: 1.3, to: 3 } }).add(lump(0.75, 1), C.leaf, { at: [0.85, 1.85, 0.3], ...flat });
  for (let i = 0; i < 7; i++) apple.add(lump(0.13, 0), C.red, { at: [Math.cos(i * 2.4) * 1.33, 1.75 + (i % 4) * 0.2, Math.sin(i * 2.4) * 1.33] });

  const cliff = model("cliff");
  [[0, 2.4, 0, 4.6, 4.6, 2.6], [-3, 1.8, 0.4, 2.8, 3.4, 2.2], [3.1, 2, 0.2, 2.7, 4.2, 2.3], [-1.1, 5.2, -0.5, 2.8, 3, 2], [1.8, 5.8, -0.7, 2.2, 2.3, 1.8], [-3.9, 0.6, 1.8, 1.4, 1.1, 1.2], [2.2, 0.5, 2.3, 1.2, 0.9, 1]].forEach(([x, y, z, a, b, c], i) => cliff.add(new THREE.DodecahedronGeometry(1, 0), "#6f6259", { at: [x, y, z], rot: [i * 0.7, i * 1.3, i * 0.4], scale: [a, b, c], ...flat, tint: { color: i % 2 ? "#a89684" : "#b9a891", from: 0, to: 8 } }));
  for (const [x, y, z] of [[-1, 7.9, -0.3], [2.5, 6.2, 1], [-3.6, 4.6, 0.8]]) cliff.add(lump(0.7, 1), C.leafDark, { at: [x, y, z], scale: [1.2, 0.6, 1], ...flat, tint: { color: C.leaf, from: y - 0.4, to: y + 0.4 } });

  const hut = model("bamboo_house").add(bx(5, 0.2, 4), C.wood, { at: [0, 1.4, 0] }).add(bx(4.2, 2, 3.2), "#d9b56a", { at: [0, 2.5, -0.2] }).add(gable(6, 2.4, 5.4), "#b08a46", { at: [0, 3.4, 0], tint: { color: "#e0bd74", from: 3.4, to: 5.6 } }).add(gable(4.2, 1.8, 3.2), "#d9b56a", { at: [0, 3.4, -0.2] });
  for (const x of [-2.2, 0, 2.2]) for (const z of [-1.7, 1.7]) hut.add(cyl(0.12, 0.14, 1.4, 6), C.woodDark, { at: [x, 0.7, z] });
  for (let i = 0; i < 9; i++) hut.add(bx(0.07, 1.96, 0.06), "#a9803c", { at: [-2 + i * 0.5, 2.5, 1.42] });
  hut.add(bx(0.95, 1.6, 0.1), "#4a2f2a", { at: [-0.9, 2.3, 1.44] });
  pane(hut, 1.1, 2.6, 1.44, 0.8, 0.8, C.woodDark, "#4a2f2a");
  for (let i = 0; i < 4; i++) hut.add(bx(1.1, 0.12, 0.35), C.wood, { at: [-0.9, 0.3 + i * 0.32, 3.1 - i * 0.32] });
  hut.pair(cyl(0.08, 0.08, 2.1, 5), C.woodDark, { at: [2.4, 2.45, 1.9] });

  const bamboo = model("bamboo");
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    const [x, z] = [Math.cos(a) * 0.35, Math.sin(a) * 0.35];
    const [tx, ty, tz] = [Math.cos(a) * 1.1, 4.6 + (i % 3) * 0.7, Math.sin(a) * 1.1];
    bamboo.add(rod([x, 0, z], [tx, ty, tz], 0.075, 4), i % 2 ? "#8fae44" : "#b3c25e");
    for (let k = 0; k < 2; k++) bamboo.add(leaf(1.5, 0.5, 0.2, 0.9), k ? C.leaf : C.leafLight, { at: [tx * (0.75 + k * 0.25), ty * (0.72 + k * 0.28), tz * (0.75 + k * 0.25)], rot: [0, a + k * 2.2, 0] });
  }
  return out;
}
