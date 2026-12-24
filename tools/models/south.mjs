import * as THREE from "three";
import { C, bx, cyl, gable, hip, hull, leaf, lump, make, niche, pane, person, strut } from "./kit.mjs";

const TILE = "#b5532f";

export function south() {
  const out = [];
  const model = (name) => (out.push(make(name)), out.at(-1));
  const flat = { flat: true };
  const crown = (m, at, n, make_, colors) => {
    for (let i = 0; i < n; i++) m.add(make_(i), colors[i % colors.length], { at, rot: [0, (i / n) * Math.PI * 2 + (i % 2) * 0.12, 0] });
  };

  const coconut = model("coconut").add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0.35, 1.8, 0], [0.95, 3.8, 0.05], [1.8, 5.8, 0.1]].map((p) => new THREE.Vector3(...p))), 6, 0.15, 6), "#9b7650");
  crown(coconut, [1.8, 5.8, 0.1], 8, (i) => leaf(2.5, 0.72, i % 2 ? 0.9 : 0.5, i % 2 ? 1.9 : 2.1), [C.leaf, C.leafDark, C.leafLight]);
  for (let i = 0; i < 3; i++) coconut.add(lump(0.19, 0), i ? "#7fae3c" : "#8a5a34", { at: [1.8 + Math.cos(i * 2.1) * 0.24, 5.62, 0.1 + Math.sin(i * 2.1) * 0.24] });
  const areca = model("areca").add(cyl(0.08, 0.11, 6, 6), "#b7a98d", { at: [0, 3, 0] }).add(cyl(0.12, 0.1, 0.9, 6), "#6fa54b", { at: [0, 6.2, 0] }).add(lump(0.2, 0), C.orange, { at: [0.12, 5.7, 0.08], scale: [1, 1.4, 1] });
  crown(areca, [0, 6.6, 0], 6, () => leaf(1.6, 0.55, 1.2, 1.3), [C.leaf, C.leafLight]);
  const banana = model("banana_plant").add(cyl(0.13, 0.2, 1.7, 7), "#a4bb5c", { at: [0, 0.85, 0] });
  crown(banana, [0, 1.6, 0], 7, (i) => leaf(1.9, 0.95, 1.3 + (i % 3) * 0.25, 1.7), [C.leafLight, C.leaf]);
  banana.add(lump(0.24, 0), "#ffd21f", { at: [0.3, 1.45, 0.25], scale: [0.8, 1.5, 0.8], ...flat }).add(new THREE.ConeGeometry(0.1, 0.3, 6), "#8a2f55", { at: [0.32, 0.98, 0.27], rot: [Math.PI, 0, 0] });

  const kerala = model("kerala_house");
  kerala.add(bx(7.6, 0.5, 6), "#a5492e", { at: [0, 0.25, 0.3] }).add(bx(6, 2.5, 4), "#fdf6e3", { at: [0, 1.75, -0.4] }).add(hip(8.6, 1.9, 7, 0.42), TILE, { at: [0, 2.9, 0.2], ...flat, tint: { color: "#d0713f", from: 2.9, to: 4.8 } });
  kerala.add(bx(3.4, 1, 2.2), "#fdf6e3", { at: [0, 4.9, 0.1] }).add(hip(4.8, 1.5, 3.8, 0.5), TILE, { at: [0, 5.3, 0.1], ...flat, tint: { color: "#d0713f", from: 5.3, to: 6.8 } }).add(gable(2.6, 0.8, 1.5), C.wood, { at: [0, 6.6, 0.1] });
  for (let i = 0; i < 5; i++) kerala.add(cyl(0.12, 0.14, 2.4, 7), C.woodDark, { at: [-3.2 + i * 1.6, 1.7, 2.8] });
  kerala.add(bx(1.1, 1.9, 0.1), C.woodDark, { at: [0, 1.5, 1.62] }).add(bx(6.4, 0.3, 0.12), C.wood, { at: [0, 0.75, 2.8] });
  for (const x of [-2, 2]) pane(kerala, x, 1.85, 1.62, 1.1, 1, C.wood, "#3a2a30");
  for (const x of [-1, 0, 1]) kerala.add(bx(0.6, 0.6, 0.1), C.wood, { at: [x, 4.9, 1.2] });
  for (let i = 0; i < 3; i++) kerala.add(bx(1.6, 0.17, 0.35), C.stone, { at: [0, 0.42 - i * 0.16, 3.4 + i * 0.3] });

  const tamil = model("tamil_house");
  tamil.add(bx(6.4, 3.3, 4.4), "#ffcf5a", { at: [0, 1.65, -0.6] }).add(bx(6.4, 0.7, 1.7), "#d9604a", { at: [0, 0.35, 2.2] }).add(bx(6.7, 0.2, 4.7), "#2f7f9e", { at: [0, 3.35, -0.6] });
  tamil.add(bx(7, 0.12, 2.6), TILE, { at: [0, 2.72, 2.35], rot: [0.32, 0, 0] });
  for (let i = 0; i < 8; i++) tamil.add(bx(0.16, 0.16, 2.6), "#d0713f", { at: [-3.2 + i * 0.914, 2.78, 2.35], rot: [0.32, 0, 0] });
  for (const x of [-2.7, -0.95, 0.95, 2.7]) tamil.add(cyl(0.13, 0.16, 1.7, 8), "#2f8f86", { at: [x, 1.45, 2.85] }).add(bx(0.42, 0.18, 0.42), C.cream, { at: [x, 2.32, 2.85] });
  tamil.add(bx(1.2, 2.1, 0.12), C.woodDark, { at: [0, 1.75, 1.64] }).add(bx(1.5, 0.24, 0.16), C.pink, { at: [0, 2.86, 1.64] });
  for (const x of [-2, 2]) pane(tamil, x, 1.95, 1.64, 1, 1, "#2f7f9e", "#3a2a30");
  for (let i = 0; i < 9; i++) tamil.add(bx(0.4, 0.4, 0.14), i % 2 ? C.pink : "#2f8f86", { at: [-2.9 + i * 0.725, 3.75, 1.5] });
  tamil.add(bx(6.4, 0.1, 0.16), C.cream, { at: [0, 4, 1.5] });
  for (const x of [-2, 0, 2]) tamil.add(bx(0.9, 0.02, 0.4), C.white, { at: [x, 0.02, 3.4], rot: [0, Math.PI / 4, 0] });

  const boat = model("houseboat").add(hull(11, 3, 0.9, 0.9), "#5a3a26");
  const roof = new THREE.CylinderGeometry(1.5, 1.5, 6.2, 12, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
  boat.add(bx(2.6, 1.5, 5.4), "#d9a85a", { at: [0, 1.5, 0.3] }).add(roof, "#c08a45", { at: [0, 2.1, 0.3], scale: [1, 0.95, 1], ...flat, tint: { color: "#e6bd78", from: 2.1, to: 3.5 } });
  for (let i = 0; i < 4; i++) boat.pair(bx(0.08, 0.75, 0.8), "#4a2f2a", { at: [1.31, 1.65, -1.7 + i * 1.3] }).add(new THREE.TorusGeometry(1.5, 0.06, 4, 10, Math.PI), "#8a5a2c", { at: [0, 2.12, -2.6 + i * 1.95] });
  for (const z of [-3.6, -4.3]) boat.pair(cyl(0.05, 0.05, 1.4, 5), C.wood, { at: [0.75, 1.6, z] });
  boat.add(bx(1.9, 0.1, 1.5), "#d9a85a", { at: [0, 2.35, -3.95] });
  person(boat, [0, 0.95, -3.9], "#6fd32f", { wave: true, yaw: 0.9 });

  const tower = model("gateway_tower").add(bx(7.4, 3.6, 4.4), "#e8c79a", { at: [0, 1.8, 0] }).add(bx(7.8, 0.4, 4.8), C.stoneDark, { at: [0, 0.2, 0] });
  niche(tower, 0, 0.3, 2.2, 2, 3, "#4a2f3f");
  for (const x of [-2.7, 2.7]) for (const dx of [-0.5, 0.5]) tower.add(bx(0.3, 2.6, 0.24), "#f7e2bb", { at: [x + dx, 1.9, 2.2] });
  const tones = [["#e2685f", "#ffd36b"], ["#3fa7a0", "#ffe9b8"], ["#f0a03c", "#e2685f"], ["#5a8fd0", "#ffd36b"], ["#e2685f", "#3fa7a0"]];
  tones.forEach(([body, trim], i) => {
    const w = 6.6 - i * 0.95;
    const y = 3.6 + i * 1.65;
    tower.add(bx(w, 1.45, 3.9 - i * 0.5), body, { at: [0, y + 0.72, 0] }).add(bx(w + 0.5, 0.24, 4.3 - i * 0.5), trim, { at: [0, y + 1.5, 0] });
    const n = 6 - i;
    for (let k = 0; k < n; k++) tower.add(bx(0.5, 0.95, 0.22), k % 2 ? trim : "#fff1d6", { at: [(k - (n - 1) / 2) * (w / n), y + 0.68, (3.9 - i * 0.5) / 2 + 0.05] });
  });
  tower.add(cyl(0.95, 0.95, 2.6, 12), "#ffd36b", { at: [0, 12.3, 0], rot: [0, 0, Math.PI / 2] });
  for (let i = 0; i < 4; i++) tower.add(new THREE.ConeGeometry(0.17, 0.6, 6), C.marigold, { at: [-0.9 + i * 0.6, 13.45, 0] });

  const tea = model("tea_row");
  for (let i = 0; i < 4; i++) tea.add(lump(0.72, 1), "#2f8748", { at: [i % 2 ? 0.05 : -0.05, 0.35, -1.5 + i], scale: [1, 0.75, 1.02], ...flat, tint: { color: "#8fd04f", from: 0.2, to: 0.85 } });
  const coffee = model("coffee_bush").add(cyl(0.06, 0.09, 0.6, 5), C.woodDark, { at: [0, 0.3, 0] }).add(lump(0.75, 1), "#1f5f3a", { at: [0, 1, 0], scale: [1, 1.05, 1], ...flat, tint: { color: "#4f9c4b", from: 0.4, to: 1.7 } });
  for (let i = 0; i < 9; i++) coffee.add(lump(0.09, 0), C.red, { at: [Math.cos(i * 2.4) * 0.74, 0.65 + (i % 4) * 0.22, Math.sin(i * 2.4) * 0.74] });

  const fishing = model("fishing_boat").add(hull(5.6, 1.5, 0.75, 0.8), "#2f8fd0").add(hull(5.2, 1.25, 0.6, 0.78), "#e8b777", { at: [0, 0.22, 0] }).pair(bx(0.05, 0.16, 3), C.marigold, { at: [0.72, 0.68, 0] });
  for (const z of [-1, 0.2, 1.3]) fishing.add(bx(1.2, 0.08, 0.28), C.cream, { at: [0, 0.86, z] });
  fishing.add(cyl(0.05, 0.05, 2.6, 5), C.wood, { at: [0, 1.9, -0.5] }).add(bx(0.04, 0.5, 0.8), C.pink, { at: [0, 2.9, -0.1] }).add(lump(0.35, 0), "#7fc7b5", { at: [0.1, 0.95, 0.75], scale: [1.3, 0.6, 1], ...flat }).add(new THREE.TorusGeometry(0.22, 0.07, 5, 10), C.orange, { at: [0.78, 0.75, 1.2], rot: [0, Math.PI / 2, 0] });

  const net = model("fishing_net").add(bx(3, 0.16, 3), C.wood, { at: [0, 0.9, -1.5] });
  for (const x of [-1.3, 1.3]) for (const z of [-2.8, -0.3]) net.add(cyl(0.09, 0.1, 1.1, 5), C.woodDark, { at: [x, 0.45, z] });
  net.pair(strut([1.2, 0.9, -1], [0, 5, 0.8], 0.13), C.woodDark, { at: [0, 0, 0] }).add(strut([0, 1, -2.6], [0, 6, 3.6], 0.15), C.wood).add(strut([0, 5, 0.8], [0, 1.6, -3.4], 0.05), C.ink);
  const tip = [0, 5.7, 3.5];
  const corner = [[-2.6, 3, 1.4], [2.6, 3, 1.4], [2.6, 3, 5.8], [-2.6, 3, 5.8]];
  corner.forEach((c, i) => {
    net.add(strut(tip, c, 0.08), C.woodDark).add(strut(c, corner[(i + 1) % 4], 0.05), "#e6f4f1");
    net.add(strut(c, [0, 1.6, 3.6], 0.045), "#e6f4f1").add(strut([(c[0] + corner[(i + 1) % 4][0]) / 2, 3, (c[2] + corner[(i + 1) % 4][2]) / 2], [0, 1.6, 3.6], 0.04), "#e6f4f1");
  });
  for (const t of [0.35, 0.7]) corner.forEach((c, i) => {
    const mix = (a) => a.map((v, k) => v + ([0, 1.6, 3.6][k] - v) * t);
    net.add(strut(mix(c), mix(corner[(i + 1) % 4]), 0.04), "#e6f4f1");
  });
  for (let i = 0; i < 3; i++) net.add(lump(0.22, 0), C.stone, { at: [-0.3 + i * 0.3, 1.5, -3.3] });

  const light = model("lighthouse").add(bx(5, 0.8, 5), C.stone, { at: [0, 0.4, 0] });
  for (let i = 0; i < 6; i++) light.add(cyl(1.55 - (i + 1) * 0.12, 1.55 - i * 0.12, 2, 14), i % 2 ? C.white : C.red, { at: [0, 1.8 + i * 2, 0] });
  light.add(cyl(1.35, 1.1, 0.3, 14), C.ink, { at: [0, 12.95, 0] }).add(cyl(0.62, 0.62, 1.2, 10), "#fff3a8", { at: [0, 13.7, 0] }).add(new THREE.ConeGeometry(1, 0.8, 12), C.red, { at: [0, 14.7, 0] });
  for (let i = 0; i < 8; i++) light.add(bx(0.07, 0.55, 0.07), C.white, { at: [Math.cos(i * 0.785) * 1.25, 13.35, Math.sin(i * 0.785) * 1.25] });
  for (const y of [3.6, 7.6, 10.6]) light.add(bx(0.4, 0.7, 0.2), "#29425f", { at: [0, y, 1.5 - y * 0.055] });
  light.add(bx(1, 1.6, 0.3), "#2f7f9e", { at: [0, 1.6, 1.5] });
  return out;
}
