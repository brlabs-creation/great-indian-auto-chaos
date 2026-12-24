import * as THREE from "three";
import { C, CAMEL, ball, bx, cyl, dome, lump, make, niche, strut, tube } from "./kit.mjs";

const SAND = "#e8bd7c";
const STONE = "#dba462";
const DEEP = "#b8763c";

/** Half-open balcony with a small dome, as on old merchant houses. */
const balcony = (m, x, y, z, w = 1.2) => {
  m.add(bx(w, 0.16, 0.75), DEEP, { at: [x, y, z + 0.32] }).add(bx(w * 0.92, 0.42, 0.66), "#f3d3a0", { at: [x, y + 0.28, z + 0.32] });
  m.add(bx(w * 0.8, 0.8, 0.5), "#5a3440", { at: [x, y + 0.88, z + 0.24] });
  for (const dx of [-0.45, 0, 0.45]) m.add(bx(0.09, 0.85, 0.09), "#f3d3a0", { at: [x + dx * w, y + 0.9, z + 0.58] });
  m.add(bx(w * 1.1, 0.13, 0.85), DEEP, { at: [x, y + 1.36, z + 0.34] }).add(dome(w * 0.4, 9), SAND, { at: [x, y + 1.42, z + 0.3], scale: [1, 0.85, 0.85] });
};
const pavilion = (m, x, y, z, r, color = SAND) => {
  for (let i = 0; i < 6; i++) m.add(cyl(r * 0.09, r * 0.11, r * 1.3, 5), color, { at: [x + Math.cos(i * 1.047) * r * 0.78, y + r * 0.65, z + Math.sin(i * 1.047) * r * 0.78] });
  m.add(cyl(r * 1.15, r * 1.05, r * 0.16, 12), DEEP, { at: [x, y + r * 1.36, z] }).add(dome(r * 0.82, 12), color, { at: [x, y + r * 1.42, z] }).add(lump(r * 0.12, 0), DEEP, { at: [x, y + r * 2.3, z] });
};

export function desert() {
  const out = [];
  const model = (name) => (out.push(make(name)), out.at(-1));

  const haveli = model("haveli");
  haveli.add(bx(8, 7.4, 5), SAND, { at: [0, 3.7, 0] }).add(bx(8.3, 0.4, 5.3), DEEP, { at: [0, 0.2, 0] }).add(bx(8.3, 0.2, 5.3), DEEP, { at: [0, 3.6, 0] }).add(bx(8.4, 0.3, 5.4), DEEP, { at: [0, 7.4, 0] });
  haveli.add(bx(2, 2.9, 0.14), "#f3d3a0", { at: [0, 1.7, 2.52] });
  niche(haveli, 0, 0.3, 2.58, 1.3, 2.4, "#1f7a78");
  for (const x of [-2.7, 2.7]) for (const dx of [-0.55, 0.55]) niche(haveli, x + dx, 1, 2.52, 0.6, 1.5);
  for (const x of [-2.7, 0, 2.7]) balcony(haveli, x, 4.1, 2.5, x ? 1.7 : 2);
  for (let i = 0; i < 9; i++) haveli.add(bx(0.5, 0.45, 0.2), STONE, { at: [-3.8 + i * 0.95, 7.75, 2.5] });
  pavilion(haveli, -2.8, 7.55, -0.5, 1);
  pavilion(haveli, 2.8, 7.55, -0.5, 1);

  const house = model("sandstone_house");
  house.add(bx(5.4, 3.2, 4.4), STONE, { at: [0, 1.6, 0] }).add(bx(3, 2.4, 3), SAND, { at: [-1.1, 4.4, -0.5] }).add(bx(5.7, 0.2, 4.7), DEEP, { at: [0, 3.2, 0] }).add(bx(3.2, 0.2, 3.2), DEEP, { at: [-1.1, 5.6, -0.5] });
  niche(house, -1.3, 0, 2.22, 1.1, 2.1, "#2a6f9a");
  niche(house, 0.6, 1, 2.22, 0.7, 1.3);
  niche(house, 1.8, 1, 2.22, 0.7, 1.3);
  niche(house, -1.1, 3.7, 1.02, 0.8, 1.4);
  for (let i = 0; i < 7; i++) house.add(cyl(0.07, 0.07, 0.4, 5), C.woodDark, { at: [-2.4 + i * 0.8, 2.85, 2.3], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 6; i++) house.add(bx(0.4, 0.35, 0.16), SAND, { at: [-2.4 + i * 0.96, 3.45, 2.25] });
  house.add(cyl(0.3, 0.2, 0.5, 8), C.orange, { at: [2.3, 0.25, 2.7] }).add(cyl(0.24, 0.16, 0.4, 8), "#c96a4a", { at: [2.75, 0.2, 2.5] });

  const fort = model("fort_wall");
  fort.add(bx(12, 5, 1.6), STONE, { at: [0, 2.5, 0], tint: { color: SAND, from: 0, to: 5 } }).add(bx(12.1, 0.25, 1.8), DEEP, { at: [0, 4.3, 0] });
  for (const x of [-5.6, 0, 5.6]) {
    const h = x ? 6.4 : 5.6;
    fort.add(cyl(1.35, 1.7, h, 12), STONE, { at: [x, h / 2, 0.5], tint: { color: SAND, from: 0, to: 6 } }).add(cyl(1.5, 1.4, 0.3, 12), DEEP, { at: [x, h - 0.6, 0.5] });
    for (let i = 0; i < 8; i++) fort.add(bx(0.55, 0.6, 0.3), SAND, { at: [x + Math.cos(i * 0.785) * 1.25, h + 0.3, 0.5 + Math.sin(i * 0.785) * 1.25], rot: [0, Math.PI / 2 - i * 0.785, 0] });
  }
  for (const x of [-3.6, -2.7, -1.9, 1.9, 2.7, 3.6]) fort.add(bx(0.55, 0.65, 0.4), SAND, { at: [x, 5.3, 0.55] }).add(bx(0.12, 0.7, 0.1), "#5a3440", { at: [x, 3, 0.82] });

  const chhatri = model("chhatri").add(bx(4.4, 0.5, 4.4), DEEP, { at: [0, 0.25, 0] }).add(bx(3.8, 0.4, 3.8), STONE, { at: [0, 0.65, 0] });
  pavilion(chhatri, 0, 0.85, 0, 1.8);

  const khejri = model("khejri").add(tube([[0, 0, 0], [0.15, 1, 0.05], [-0.1, 2, 0]], 0.16, 5), "#7a5637").add(strut([-0.1, 1.8, 0], [-0.9, 2.7, 0.2], 0.12), "#7a5637").add(strut([-0.1, 1.8, 0], [0.8, 2.8, -0.2], 0.12), "#7a5637");
  for (const [x, y, z, r] of [[-1.0, 2.9, 0.2, 0.75], [0.9, 3.0, -0.2, 0.8], [0, 3.35, 0, 0.85]]) khejri.add(lump(r, 1), "#6f8a3a", { at: [x, y, z], scale: [1.15, 0.42, 1], flat: true, tint: { color: "#a4b559", from: 2.7, to: 3.7 } });
  const thorn = model("thorn_bush");
  for (let i = 0; i < 9; i++) thorn.add(strut([0, 0, 0], [Math.cos(i * 0.7) * (0.45 + (i % 3) * 0.12), 0.55 + (i % 4) * 0.13, Math.sin(i * 0.7) * 0.6], 0.045), i % 2 ? "#a58a55" : "#8a7d45");
  thorn.add(lump(0.38, 0), "#99a05a", { at: [0, 0.35, 0], scale: [1.3, 0.8, 1.2], flat: true });

  const dune = new THREE.SphereGeometry(1, 22, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(7, 3, 4.6);
  const p = dune.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i), p.getY(i)];
    p.setXYZ(i, x + (y / 3) * 1.4, y * y * 0.33 - 0.05, p.getZ(i) + Math.sin(x * 0.7) * 0.5);
  }
  dune.computeVertexNormals();
  model("dune").add(dune, "#d99f5a", { tint: { color: "#f4cd90", from: 0, to: 2.6 } });

  const sit = model("camel_sit");
  sit.add(ball(1, 9), CAMEL.coat, { at: [0, 0.48, 0], scale: [0.5, 0.42, 0.95] }).add(ball(1, 8), CAMEL.coat, { at: [0, 0.95, 0.05], scale: [0.28, 0.42, 0.34] }).pair(bx(0.24, 0.2, 0.7), CAMEL.coat, { at: [0.36, 0.1, -0.42] }).pair(bx(0.26, 0.24, 0.6), CAMEL.coat, { at: [0.38, 0.12, 0.45] });
  sit.add(strut([0, 0.5, -0.75], [0, 0.75, -1.15], 0.26), CAMEL.coat).add(strut([0, 0.7, -1.15], [0, 1.5, -1.2], 0.22), CAMEL.coat).add(bx(0.27, 0.27, 0.5), CAMEL.coat, { at: [0, 1.58, -1.34] }).add(bx(0.22, 0.16, 0.16), "#e2b98a", { at: [0, 1.52, -1.62] }).pair(lump(0.045, 0), C.ink, { at: [0.14, 1.65, -1.38] }).pair(bx(0.05, 0.16, 0.08), CAMEL.coat, { at: [0.1, 1.76, -1.18] });
  sit.add(bx(1.05, 0.3, 0.7), C.pink, { at: [0, 0.72, 0.05] }).add(bx(1.08, 0.1, 0.74), C.marigold, { at: [0, 0.58, 0.05] });

  const hut = model("bhunga").add(cyl(2.3, 2.4, 2.3, 18), "#f6e3c0", { at: [0, 1.15, 0] }).add(cyl(2.42, 2.46, 0.4, 18), "#b5532f", { at: [0, 0.3, 0] }).add(cyl(2.36, 2.36, 0.16, 18), "#b5532f", { at: [0, 1.95, 0] }).add(new THREE.ConeGeometry(3, 2.1, 14), "#c99b4f", { at: [0, 3.2, 0], flat: true, tint: { color: "#e8c98a", from: 2.2, to: 4.2 } });
  niche(hut, 0, 0, 2.36, 0.9, 1.75, "#4a2f3f");
  for (let i = 0; i < 12; i++) {
    const a = Math.PI / 2 + (i < 6 ? -1 : 1) * (0.42 + (i % 6) * 0.19);
    hut.add(bx(0.2, 0.2, 0.1), i % 2 ? "#bfeaff" : C.pinkDeep, { at: [Math.cos(a) * 2.36, 1.2 + (i % 2) * 0.35, Math.sin(a) * 2.36], rot: [0, Math.PI / 2 - a, Math.PI / 4] });
  }
  model("salt_mound").add(new THREE.ConeGeometry(1.7, 1.5, 12), "#d7e0ea", { at: [0, 0.75, 0], flat: true, tint: { color: C.white, from: 0, to: 1 } }).add(new THREE.ConeGeometry(1.1, 0.95, 10), "#d7e0ea", { at: [1.5, 0.47, 0.7], flat: true, tint: { color: C.white, from: 0, to: 0.7 } });
  const mill = model("windmill").add(cyl(0.22, 0.5, 16, 10), C.white, { at: [0, 8, 0] }).add(bx(0.7, 0.7, 1.7), C.white, { at: [0, 16.2, 0.1] }).add(cyl(0.3, 0.36, 0.4, 10), C.orange, { at: [0, 16.2, 1.1], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 3; i++) {
    const a = 0.4 + (i * Math.PI * 2) / 3;
    mill.add(cyl(0.12, 0.38, 6.4, 4), C.white, { at: [Math.sin(a) * 3.4, 16.2 + Math.cos(a) * 3.4, 1.15], rot: [0, 0, -a], scale: [1, 1, 0.3] }).add(cyl(0.13, 0.18, 0.8, 4), C.red, { at: [Math.sin(a) * 6, 16.2 + Math.cos(a) * 6, 1.15], rot: [0, 0, -a], scale: [1.05, 1, 0.5] });
  }
  return out;
}
