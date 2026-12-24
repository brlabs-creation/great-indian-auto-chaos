import * as THREE from "three";
import { C, awning, ball, bx, cyl, lump, make, person, rod, soft, strut, wheels } from "./kit.mjs";

/** Stalls, signs and street furniture that fit anywhere in India. */
export function stops() {
  const out = [];
  const model = (name) => (out.push(make(name)), out.at(-1));

  const chai = model("chai_stall");
  chai.add(bx(3, 0.95, 1), C.tealDeep, { at: [0, 0.48, 0] }).add(bx(3.2, 0.1, 1.2), C.marigold, { at: [0, 1, 0] });
  for (let i = 0; i < 5; i++) chai.add(bx(0.4, 0.5, 0.04), i % 2 ? C.pink : C.cream, { at: [-1.2 + i * 0.6, 0.5, 0.52], rot: [0, 0, Math.PI / 4] });
  chai.pair(cyl(0.05, 0.05, 1.7, 6), C.woodDark, { at: [1.5, 1.8, 0.5] }).pair(cyl(0.05, 0.05, 2, 6), C.woodDark, { at: [1.5, 1.95, -0.5] });
  awning(chai, 3.5, 2.75, 0.1, [C.red, C.white], { depth: 2 });
  chai.add(cyl(0.2, 0.26, 0.34, 10), C.steel, { at: [-0.9, 1.22, 0] }).add(cyl(0.06, 0.12, 0.1, 8), C.ink, { at: [-0.9, 1.43, 0] }).add(strut([-0.7, 1.2, 0], [-0.46, 1.4, 0], 0.06), C.steel);
  for (let i = 0; i < 4; i++) chai.add(cyl(0.07, 0.05, 0.15, 6), "#c77a35", { at: [-0.1 + i * 0.22, 1.12, 0.3] });
  chai.add(cyl(0.14, 0.14, 0.34, 8), "#f2d9a0", { at: [1.1, 1.22, -0.1] });
  person(chai, [-0.5, 0, 1.5], "#9a5cff", { wave: true });
  person(chai, [0.8, 0, 1.4], "#21b8f5", { wave: true, yaw: 0.3 });

  const cow = model("cow_rest");
  cow.add(ball(1, 10), C.cream, { at: [0, 0.42, 0], scale: [0.55, 0.45, 0.95] }).add(ball(1, 8), "#b5764a", { at: [0.2, 0.52, 0.25], scale: [0.42, 0.38, 0.4] });
  cow.pair(bx(0.2, 0.16, 0.6), C.cream, { at: [0.48, 0.1, -0.5] }).add(strut([0, 0.55, -0.7], [0, 0.95, -1.1], 0.32), C.cream);
  cow.add(soft(0.32, 0.32, 0.5, 0.09), C.cream, { at: [0, 1.02, -1.24] }).add(bx(0.26, 0.18, 0.16), "#e9b9a8", { at: [0, 0.94, -1.5] });
  cow.pair(lump(0.05, 0), C.ink, { at: [0.17, 1.1, -1.32] }).pair(bx(0.26, 0.06, 0.13), "#b5764a", { at: [0.27, 1.1, -1.06], rot: [0, 0, -0.3] }).pair(strut([0.1, 1.15, -1.1], [0.22, 1.4, -1.14], 0.07), C.stone, { at: [0, 0, 0] });
  cow.add(new THREE.TorusGeometry(0.24, 0.05, 5, 10), C.marigold, { at: [0, 0.8, -0.95], rot: [0.9, 0, 0] });

  const wall = model("wall_advert");
  wall.add(bx(6, 2.2, 0.24), C.wall, { at: [0, 1.3, 0] }).add(bx(6.3, 0.3, 0.5), C.stoneDark, { at: [0, 0.1, 0] }).add(bx(6.2, 0.14, 0.4), C.orange, { at: [0, 2.46, 0] });
  wall.pair(bx(0.4, 2.6, 0.44), C.stone, { at: [3.1, 1.3, 0] });

  const film = model("film_poster");
  film.pair(rod([1.35, 0, -0.1], [1.35, 5.5, -0.1], 0.07, 6), C.straw, { at: [0, 0, 0] }).add(bx(3.24, 4.24, 0.1), C.woodDark, { at: [0, 3.2, 0] }).add(bx(3, 4, 0.1), C.cream, { at: [0, 3.2, 0.05] });
  film.pair(strut([1.2, 3, -0.1], [1.2, 0, -1.6], 0.09), C.straw, { at: [0, 0, 0] });
  for (let i = 0; i < 9; i++) film.add(lump(0.11, 0), i % 2 ? C.marigold : C.pink, { at: [-1.5 + i * 0.375, 5.32 - Math.abs(Math.sin(i * 0.785)) * 0.14, 0.14] });

  const lorry = model("lorry_parked");
  lorry.add(bx(2.2, 0.24, 6), C.ink, { at: [0, 0.75, 0] }).add(bx(2.3, 1.9, 1.5), C.orange, { at: [0, 1.8, -2.2] }).add(bx(2, 0.7, 0.06), "#26324f", { at: [0, 2.1, -2.97] });
  lorry.add(bx(2.4, 0.5, 0.7), C.pinkDeep, { at: [0, 2.95, -2.4] }).add(bx(2.4, 0.28, 0.2), C.steel, { at: [0, 0.75, -3.05] }).pair(ball(0.16, 8), C.cream, { at: [0.8, 1.2, -2.98] });
  for (let i = 0; i < 5; i++) lorry.add(cyl(0.16, 0.16, 0.06, 8), i % 2 ? C.marigold : C.teal, { at: [-0.88 + i * 0.44, 2.95, -2.77], rot: [Math.PI / 2, 0, 0] });
  lorry.add(bx(2.4, 1.9, 4.3), C.tealDeep, { at: [0, 1.85, 0.8] }).add(bx(2.48, 0.18, 4.4), C.marigold, { at: [0, 2.8, 0.8] }).add(bx(2.48, 0.18, 4.4), C.pink, { at: [0, 0.98, 0.8] });
  for (let i = 0; i < 4; i++) {
    const z = -0.7 + i;
    lorry.pair(bx(0.05, 1.2, 0.82), i % 2 ? C.cream : "#ffd98a", { at: [1.21, 1.88, z] }).pair(bx(0.07, 0.5, 0.5), i % 2 ? C.pink : C.teal, { at: [1.22, 1.88, z], rot: [Math.PI / 4, 0, 0] }).pair(bx(0.09, 0.2, 0.2), C.marigold, { at: [1.23, 1.88, z], rot: [Math.PI / 4, 0, 0] });
  }
  for (let i = 0; i < 6; i++) lorry.add(lump(0.62, 1), i % 2 ? "#e6c48e" : "#d8b176", { scale: [0.95, 0.6, 1.05], at: [i % 2 ? 0.58 : -0.58, 3.1, -0.6 + Math.floor(i / 2) * 1.35] });
  for (let i = 0; i < 6; i++) lorry.add(cyl(0.3, 0.3, 0.08, 8), C.pink, { at: [Math.cos(i * 1.047) * 0.4, 1.85 + Math.sin(i * 1.047) * 0.4, 2.97], rot: [Math.PI / 2, 0, 0] });
  lorry.add(cyl(0.27, 0.27, 0.12, 8), C.marigold, { at: [0, 1.85, 2.97], rot: [Math.PI / 2, 0, 0] });
  wheels(lorry, 1.05, [-2.1, 1.2, 2.2], 0.48, C.marigold);

  const bus = model("school_bus");
  bus.add(soft(2.3, 2.1, 6.2, 0.2), "#ffc21a", { at: [0, 1.75, 0] }).add(bx(2.36, 0.14, 6), C.ink, { at: [0, 1.25, 0] }).add(bx(2, 0.8, 0.06), "#26324f", { at: [0, 2.15, -3.09] }).add(bx(2.2, 0.24, 0.16), C.ink, { at: [0, 0.75, -3.12] });
  for (let i = 0; i < 6; i++) bus.pair(bx(0.06, 0.7, 0.74), "#26324f", { at: [1.14, 2.15, -2.25 + i * 0.9] });
  bus.add(bx(1.7, 0.7, 0.06), "#26324f", { at: [0, 2.15, 3.09] }).pair(bx(0.3, 0.2, 0.06), C.red, { at: [0.85, 1.2, 3.11] }).pair(ball(0.14, 8), C.cream, { at: [0.8, 1.15, -3.08] });
  person(bus, [0, 2.7, -1], "#ff7fb2", { wave: true, yaw: Math.PI / 2, scale: 0.8 });
  wheels(bus, 1.05, [-1.9, 1.9], 0.46, C.steel);

  const rail = model("rail_crossing");
  rail.add(bx(0.5, 1.2, 0.5), C.white, { at: [0, 0.6, 0] }).add(bx(0.54, 0.3, 0.54), C.red, { at: [0, 0.75, 0] });
  for (let i = 0; i < 8; i++) rail.add(bx(0.14, 0.72, 0.14), i % 2 ? C.white : C.red, { at: [0.28 + i * 0.2, 1.2 + i * 0.68, 0], rot: [0, 0, -0.286] });
  rail.add(bx(0.5, 0.5, 0.4), C.ink, { at: [-0.35, 0.95, 0] }).add(cyl(0.06, 0.06, 3, 6), C.steel, { at: [-1.4, 1.5, 0] }).add(bx(1, 0.4, 0.16), C.ink, { at: [-1.4, 2.7, 0] });
  for (const x of [-1.68, -1.12]) rail.add(cyl(0.15, 0.15, 0.1, 10), C.red, { at: [x, 2.7, 0.1], rot: [Math.PI / 2, 0, 0] });
  for (const r of [0.7, -0.7]) rail.add(bx(1.5, 0.2, 0.05), C.white, { at: [-1.4, 3.35, 0], rot: [0, 0, r] }).add(bx(0.4, 0.21, 0.06), C.red, { at: [-1.4, 3.35, 0], rot: [0, 0, r] });

  const fruit = model("fruit_cart");
  fruit.add(bx(2.4, 0.14, 1.2), C.wood, { at: [0, 0.95, 0] }).add(bx(2.4, 0.3, 0.06), C.teal, { at: [0, 0.98, 0.62] });
  for (const x of [-0.85, 0.85]) fruit.add(new THREE.TorusGeometry(0.38, 0.05, 5, 12), C.ink, { at: [x, 0.42, 0.55] }).add(strut([x, 0.08, 0.55], [x, 0.78, 0.55], 0.05), C.steel).add(strut([x - 0.35, 0.42, 0.55], [x + 0.35, 0.42, 0.55], 0.05), C.steel).add(bx(0.08, 0.9, 0.08), C.woodDark, { at: [x, 0.45, -0.5] });
  [["#ff8a1f", -0.85], ["#ffd21f", -0.28], ["#e8363d", 0.28], ["#7cc53a", 0.85]].forEach(([color, x]) => {
    for (const [dx, y, z] of [[-0.14, 1.12, 0.2], [0.14, 1.12, 0.2], [0, 1.12, -0.12], [0, 1.32, 0.08]]) fruit.add(lump(0.17, 0), color, { at: [x + dx, y, z] });
  });
  fruit.add(cyl(0.04, 0.04, 2, 6), C.woodDark, { at: [0, 1.9, -0.3] });
  fruit.add(new THREE.ConeGeometry(1.6, 0.6, 10), C.pink, { at: [0, 2.95, -0.1], flat: true }).add(cyl(1.62, 1.62, 0.09, 10), C.cream, { at: [0, 2.66, -0.1] });

  const kites = model("kites");
  for (const x of [-2.6, 2.6]) kites.add(cyl(0.07, 0.1, 6, 6), C.woodDark, { at: [x, 3, 0] });
  for (const y of [5.6, 5.9]) kites.add(strut([-2.6, y, 0], [2.6, y, 0], 0.035), C.ink);
  [[-1.7, 5.2, C.pink, C.marigold], [-0.5, 6.4, C.teal, C.cream], [0.8, 5.0, C.marigold, C.red], [1.9, 6.3, "#9a5cff", C.marigold]].forEach(([x, y, a, b], i) => {
    kites.add(bx(0.62, 0.62, 0.05), a, { at: [x, y, 0.1], rot: [0.15, 0.2 - i * 0.12, Math.PI / 4 + i * 0.1] }).add(bx(0.32, 0.32, 0.08), b, { at: [x, y, 0.11], rot: [0.15, 0.2 - i * 0.12, Math.PI / 4 + i * 0.1] });
    for (let k = 0; k < 3; k++) kites.add(bx(0.12, 0.08, 0.04), k % 2 ? a : b, { at: [x + Math.sin(k + i) * 0.1, y - 0.58 - k * 0.2, 0.1], rot: [0, 0, k] });
  });

  const shops = model("shop_row");
  [["#f0a35e", C.tealDeep, "#7fb6c9"], ["#8fc7b5", C.pinkDeep, C.straw], ["#e9c86f", "#3f5aa8", "#d98b7c"]].forEach(([paint, trim, shutter], i) => {
    const x = (i - 1) * 3.1;
    const h = [3.9, 4.6, 4.1][i];
    shops.add(bx(3.05, h, 3.4), paint, { at: [x, h / 2, -1.7] }).add(bx(3.15, 0.2, 3.6), trim, { at: [x, h, -1.7] }).add(bx(2.4, 1.95, 0.08), "#3c2b4d", { at: [x, 1.15, 0.02] });
    if (i !== 1) for (let k = 0; k < 4; k++) shops.add(bx(2.3, 0.2, 0.08), shutter, { at: [x, 1.98 - k * 0.24, 0.05] });
    else for (let k = 0; k < 4; k++) shops.add(soft(0.5, 0.42, 0.5, 0.12), [C.red, C.marigold, C.leaf, C.cream][k], { at: [x - 0.85 + k * 0.57, 0.36, 0.42] });
    shops.add(bx(2.8, 0.76, 0.12), trim, { at: [x, 2.95, 0.05] }).add(bx(2.6, 0.6, 0.12), C.cream, { at: [x, 2.95, 0.09] }).add(bx(3.05, 0.2, 0.9), C.stone, { at: [x, 0.1, 0.4] });
    for (let k = 0; k < 5; k++) shops.add(bx(0.56, 0.06, 0.95), k % 2 ? C.white : trim, { at: [x - 1.12 + k * 0.56, 2.38, 0.5], rot: [0.28, 0, 0] });
  });

  const stop = model("stop_stall");
  stop.add(bx(3.4, 2.7, 0.14), C.tealDeep, { at: [0, 1.35, -0.75] }).pair(bx(0.14, 2.7, 1.5), C.teal, { at: [1.65, 1.35, -0.05] }).add(bx(3.6, 0.16, 1.9), C.marigold, { at: [0, 2.72, 0] });
  stop.add(bx(2.1, 0.95, 0.55), C.pink, { at: [-0.55, 0.48, 0.5] }).add(bx(2.25, 0.1, 0.75), C.cream, { at: [-0.55, 1, 0.5] });
  for (let i = 0; i < 4; i++) stop.add(cyl(0.17, 0.17, 0.04, 10), i % 2 ? C.marigold : C.cream, { at: [-1.3 + i * 0.5, 0.5, 0.79], rot: [Math.PI / 2, 0, 0] });
  stop.add(soft(0.95, 1.8, 0.75, 0.08), C.white, { at: [1.05, 0.92, 0.3] }).add(bx(0.74, 1.3, 0.06), "#a9e4f2", { at: [1.05, 1.02, 0.68] });
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) stop.add(cyl(0.075, 0.075, 0.22, 6), [C.pink, C.marigold, "#12b5a6"][(r + k) % 3], { at: [0.83 + k * 0.22, 0.62 + r * 0.4, 0.72] });
  for (let i = 0; i < 3; i++) stop.add(bx(1.6, 0.05, 0.3), C.wood, { at: [-0.6, 1.5 + i * 0.4, -0.55] });
  for (let i = 0; i < 6; i++) stop.add(cyl(0.09, 0.09, 0.24, 6), [C.orange, C.pink, C.marigold][i % 3], { at: [-1.2 + (i % 3) * 0.55, 1.65 + Math.floor(i / 3) * 0.4, -0.52] });
  awning(stop, 3.6, 2.45, 1.1, [C.pink, C.white], { depth: 1.1, tilt: 0.35 });
  stop.add(bx(3.2, 0.9, 0.12), C.pinkDeep, { at: [0, 3.1, 0.66] }).add(bx(3, 0.7, 0.1), C.cream, { at: [0, 3.1, 0.7] });
  person(stop, [-0.6, 0.55, -0.1], "#6fd32f", { wave: true, scale: 0.95 });

  const flag = model("stop_flag");
  flag.add(cyl(0.05, 0.06, 4.6, 6), C.steel, { at: [0, 2.3, 0] }).add(cyl(0.35, 0.4, 0.14, 10), C.ink, { at: [0, 0.07, 0] });
  const feather = new THREE.Shape([[0.04, 0.9], [0.85, 1.1], [0.95, 3.2], [0.72, 4.2], [0.25, 4.75], [0, 4.7]].map(([x, y]) => new THREE.Vector2(x, y)));
  flag.add(new THREE.ExtrudeGeometry(feather, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025), C.pink).add(bx(0.5, 0.5, 0.08), C.marigold, { at: [0.46, 3.3, 0], rot: [0, 0, Math.PI / 4] }).add(bx(0.86, 0.22, 0.07), C.cream, { at: [0.46, 1.6, 0] });

  const side = model("bridge_side");
  side.add(bx(0.34, 0.3, 4), C.concrete, { at: [0, 0.15, 0] }).add(bx(0.16, 0.14, 4), C.white, { at: [0, 1.24, 0] }).add(bx(0.1, 0.1, 4), C.marigold, { at: [0, 0.8, 0] });
  for (const z of [-1.95, 0]) side.add(bx(0.3, 1.36, 0.3), C.white, { at: [0, 0.68, z] }).add(bx(0.34, 0.2, 0.34), C.red, { at: [0, 1.12, z] });
  for (const z of [-1.3, -0.65, 0.65, 1.3]) side.add(bx(0.08, 0.95, 0.08), C.steel, { at: [0, 0.75, z] });

  const round = model("roundabout");
  round.add(cyl(8, 8.1, 0.24, 40), C.concrete, { at: [0, 0.12, 0] }).add(cyl(7.5, 7.5, 0.1, 32), "#7fbf52", { at: [0, 0.29, 0] });
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    round.add(bx(1.72, 0.34, 0.4), i % 2 ? C.ink : "#ffd21f", { at: [Math.cos(a) * 7.8, 0.18, Math.sin(a) * 7.8], rot: [0, Math.PI / 2 - a, 0] });
  }
  round.add(new THREE.TorusGeometry(5.4, 0.42, 5, 24), C.leafDark, { at: [0, 0.45, 0], rot: [Math.PI / 2, 0, 0], flat: true });
  for (let i = 0; i < 18; i++) round.add(lump(0.3, 0), [C.pink, C.marigold, C.white][i % 3], { at: [Math.cos(i * 0.349) * 3.6, 0.48, Math.sin(i * 0.349) * 3.6], flat: true });
  round.add(cyl(1.6, 1.8, 0.5, 14), C.stone, { at: [0, 0.5, 0] }).add(cyl(1.4, 1.4, 0.06, 14), "#5cc4ec", { at: [0, 0.76, 0] }).add(cyl(0.2, 0.35, 1.5, 8), C.stone, { at: [0, 1.3, 0] }).add(cyl(0.8, 0.3, 0.3, 12), C.stone, { at: [0, 2.05, 0] }).add(ball(0.32, 8), "#a5e3f7", { at: [0, 2.35, 0] });

  const signal = model("signal");
  signal.add(cyl(0.09, 0.11, 3.6, 8), C.ink, { at: [0, 1.8, 0] }).add(soft(0.6, 1.5, 0.4, 0.08), C.ink, { at: [0, 4.1, 0] });
  [C.red, C.marigold, "#35c46a"].forEach((c, i) => signal.add(cyl(0.17, 0.17, 0.1, 12), c, { at: [0, 4.55 - i * 0.45, 0.2], rot: [Math.PI / 2, 0, 0] }));
  signal.add(cyl(0.14, 0.14, 0.4, 8), "#ffd21f", { at: [0, 0.4, 0] });

  model("street_lamp").add(cyl(0.07, 0.12, 6, 7), C.steel, { at: [0, 3, 0] }).add(strut([0, 5.9, 0], [0, 6.4, 1.4], 0.09), C.steel).add(bx(0.34, 0.14, 0.8), C.ink, { at: [0, 6.4, 1.6] }).add(bx(0.26, 0.06, 0.66), "#fff3c4", { at: [0, 6.31, 1.6] });

  const bunting = model("bunting");
  bunting.pair(cyl(0.08, 0.1, 6.7, 6), C.woodDark, { at: [7, 3.35, 0] });
  let last = [-7, 6.6, 0];
  for (let i = 1; i <= 20; i++) {
    const x = -7 + i * 0.7;
    const at = [x, 6.05 + 0.55 * (x / 7) ** 2, 0];
    if (i % 2 === 0) {
      bunting.add(strut(last, at, 0.03), C.ink);
      last = at;
    }
    if (i < 20) bunting.add(new THREE.CylinderGeometry(0.27, 0.27, 0.03, 3).rotateX(Math.PI / 2), [C.pink, C.marigold, C.teal, C.cream, C.red][i % 5], { at: [x, at[1] - 0.18, 0], rot: [0, 0, Math.PI] });
  }
  return out;
}

/** Ornaments the game hangs on the auto. */
export function dressing() {
  const charm = make("charm").add(cyl(0.006, 0.006, 0.3, 4), C.ink, { at: [0, -0.15, 0] }).add(ball(0.045, 8), "#ffe03a", { at: [0, -0.1, 0], scale: [1, 1.2, 1] });
  for (let i = 0; i < 5; i++) charm.add(new THREE.ConeGeometry(0.014, 0.13, 5), i === 2 ? C.red : "#3fae3a", { at: [(i % 2 ? 0.035 : -0.035), -0.18 - i * 0.022, 0.01], rot: [Math.PI, 0, i % 2 ? 0.7 : -0.7] });
  const tassel = make("tassel").add(cyl(0.006, 0.006, 0.08, 4), C.ink, { at: [0, -0.04, 0] }).add(lump(0.035, 1), C.marigold, { at: [0, -0.09, 0] }).add(cyl(0.02, 0.05, 0.14, 8), C.pink, { at: [0, -0.18, 0] }).add(cyl(0.052, 0.055, 0.03, 8), C.teal, { at: [0, -0.25, 0] });
  const panel = make("side_panel").add(bx(0.03, 0.34, 1.1), C.tealDeep, { at: [0, 0, 0] }).add(bx(0.03, 0.29, 1.05), C.marigold, { at: [0.004, 0, 0] }).add(bx(0.03, 0.27, 0.64), C.cream, { at: [0.009, 0, 0] });
  for (const z of [-0.42, 0.42]) {
    for (let i = 0; i < 6; i++) panel.add(cyl(0.034, 0.034, 0.02, 7), i % 2 ? C.pink : C.pinkDeep, { at: [0.02, Math.sin((i * Math.PI) / 3) * 0.062, z + Math.cos((i * Math.PI) / 3) * 0.062], rot: [0, 0, Math.PI / 2] });
    panel.add(cyl(0.034, 0.034, 0.03, 8), C.cream, { at: [0.022, 0, z], rot: [0, 0, Math.PI / 2] });
    for (const y of [-0.11, 0.11]) panel.add(bx(0.02, 0.03, 0.16), C.leaf, { at: [0.014, y, z] });
  }
  return [charm, tassel, panel];
}
