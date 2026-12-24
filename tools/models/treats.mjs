import * as THREE from "three";
import { C, ball, bx, cyl, dome, leaf, lump, make, strut } from "./kit.mjs";

const TREE = "#8a5a34";

/** Things to pick up, about 0.55 m tall, with the origin in their middle. */
export function treats() {
  const out = [];
  const gloss = { surface: "gloss" };
  const kit = (name, build) => {
    const m = make(name);
    build((g, color, o = {}) => m.add(g, color, { ...gloss, ...o }));
    out.push(m);
  };
  const cup = (add, liquid, body = C.cream, w = 0.17) => add(cyl(w, w * 0.72, 0.36, 12), body, { at: [0, -0.02, 0] }).add(cyl(w * 0.86, w * 0.86, 0.02, 12), liquid, { at: [0, 0.165, 0], ...gloss });
  const plate = (add, y = -0.2) => add(cyl(0.3, 0.22, 0.05, 12), C.steel, { at: [0, y, 0] });

  kit("mango", (add) => (add(ball(0.24, 10), "#ffb21a", { scale: [0.9, 1.1, 0.85], rot: [0, 0, 0.3], tint: { color: "#ff7a2f", from: 0, to: 0.3 } }), add(leaf(0.22, 0.12, 0.08, 0.05), C.leaf, { at: [-0.06, 0.24, 0], rot: [0, 1.2, 0] })));
  kit("kulfi", (add) => (add(cyl(0.09, 0.14, 0.38, 10), "#f7dfa5", { at: [0, 0.07, 0] }), add(dome(0.09, 9), "#f7dfa5", { at: [0, 0.26, 0] }), add(bx(0.05, 0.22, 0.02), "#d9a86a", { at: [0, -0.2, 0] }), [[0.09, 0.2], [-0.1, 0.05], [0.06, -0.02]].forEach(([x, y]) => add(lump(0.028, 0), "#7cb342", { at: [x, y, 0.09] }))));
  kit("jalebi", (add) => (add(new THREE.TorusGeometry(0.21, 0.048, 5, 13), "#ff8a1f"), add(new THREE.TorusGeometry(0.1, 0.045, 5, 9), "#ffa53d", { at: [0.03, 0, 0.02] })));
  kit("lassi", (add) => (add(cyl(0.18, 0.13, 0.4, 12), "#c96a4a", { at: [0, -0.04, 0] }), add(cyl(0.19, 0.19, 0.05, 12), "#a5492e", { at: [0, 0.14, 0] }), add(dome(0.16, 10), "#fff8ea", { at: [0, 0.16, 0], scale: [1, 0.55, 1] }), add(lump(0.03, 0), "#ffb21a", { at: [0.05, 0.25, 0.04] })));
  kit("laddoo", (add) => { for (const [x, y, z] of [[-0.14, -0.1, 0.05], [0.14, -0.1, 0.05], [0, 0.12, 0.02]]) add(ball(0.155, 7), "#ffa51f", { at: [x, y, z], flat: true }); });
  kit("chai", (add) => { cup(add, "#c77a35", "#b5653f"); add(cyl(0.12, 0.12, 0.035, 10), "#e8b96a", { at: [0.07, 0.22, 0], rot: [Math.PI / 2 - 0.2, 0, 0.3] }); });
  kit("samosa", (add) => (add(new THREE.ConeGeometry(0.3, 0.44, 3), "#e0a045", { rot: [0, 0.3, 0], flat: true, tint: { color: "#f4c778", from: -0.1, to: 0.2 } }), add(new THREE.ConeGeometry(0.07, 0.03, 8), "#3fae3a", { at: [0.18, -0.2, 0.2] })));
  kit("dosa", (add) => (add(cyl(0.12, 0.12, 0.62, 12), "#eab25c", { rot: [0, 0, 1.25] }), add(cyl(0.085, 0.085, 0.63, 10), "#c9822f", { rot: [0, 0, 1.25] }), add(cyl(0.09, 0.07, 0.09, 8), "#f4efe2", { at: [0.16, -0.16, 0.12] })));
  kit("vada_pav", (add) => (add(dome(0.23, 10), "#e0a055", { at: [0, 0.05, 0], scale: [1, 0.8, 1] }), add(ball(0.19, 7), "#ffc23a", { at: [0, 0, 0], scale: [1.08, 0.55, 1.08] }), add(cyl(0.23, 0.2, 0.1, 10), "#eab878", { at: [0, -0.12, 0] }), add(new THREE.ConeGeometry(0.025, 0.2, 5), "#3fae3a", { at: [0.12, 0.24, 0.05], rot: [0, 0, -0.9] })));
  kit("momo", (add) => { add(dome(0.25, 10), "#fff3de", { at: [0, -0.12, 0], scale: [1, 0.95, 1] }); add(cyl(0.24, 0.17, 0.07, 12), "#f0dfc2", { at: [0, -0.15, 0] }); for (let i = 0; i < 6; i++) add(bx(0.03, 0.13, 0.12), "#f0dfc2", { at: [Math.cos(i * 1.047) * 0.09, 0.09, Math.sin(i * 1.047) * 0.09], rot: [0, -i * 1.047, 0.5] }); });
  kit("apple", (add) => (add(ball(0.24, 11), "#e02f3a", { scale: [1.05, 0.95, 1.05] }), add(cyl(0.015, 0.015, 0.12, 5), TREE, { at: [0, 0.26, 0] }), add(leaf(0.18, 0.1, 0.05, 0.03), C.leaf, { at: [0, 0.25, 0], rot: [0, 1.4, 0] })));
  kit("orange", (add) => (add(ball(0.25, 11), "#ff8a1f"), add(lump(0.04, 0), C.leafDark, { at: [0, 0.25, 0] }), add(leaf(0.18, 0.1, 0.03, 0.03), C.leaf, { at: [0, 0.25, 0], rot: [0, 1.4, 0] })));
  kit("banana", (add) => { for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(0.25, 0.055, 5, 6, 1.7), i % 2 ? "#ffe04a" : "#ffd21f", { at: [-0.12, -0.12, -0.08 + i * 0.08], rot: [0, (i - 1) * 0.35, -0.1] }); add(lump(0.05, 0), "#6b4a2a", { at: [-0.14, 0.14, 0] }); });
  kit("pineapple", (add) => { add(ball(0.19, 8), "#eda52a", { at: [0, -0.08, 0], scale: [1, 1.25, 1], flat: true }); for (let i = 0; i < 5; i++) add(new THREE.ConeGeometry(0.05, 0.24, 4), i % 2 ? C.leaf : C.leafDark, { at: [Math.cos(i * 1.256) * 0.06, 0.24, Math.sin(i * 1.256) * 0.06], rot: [Math.sin(i * 1.256) * 0.5, 0, -Math.cos(i * 1.256) * 0.5] }); });
  kit("coffee", (add) => { add(cyl(0.2, 0.17, 0.12, 12), "#c98a3f", { at: [0, -0.18, 0] }); add(cyl(0.13, 0.1, 0.3, 12), "#e0a94f", { at: [0, 0, 0] }); add(cyl(0.15, 0.13, 0.03, 12), "#c98a3f", { at: [0, 0.15, 0] }); add(dome(0.115, 10), "#f4e3c5", { at: [0, 0.15, 0], scale: [1, 0.7, 1] }); });
  kit("saffron", (add) => { for (let i = 0; i < 6; i++) add(lump(0.13, 0), i % 2 ? "#a86fe0" : "#8f55cf", { at: [Math.cos(i * 1.047) * 0.13, 0.05, Math.sin(i * 1.047) * 0.13], scale: [0.7, 1.6, 0.7], rot: [Math.sin(i * 1.047) * 0.45, 0, -Math.cos(i * 1.047) * 0.45] }); for (let i = 0; i < 3; i++) add(strut([0, 0, 0], [Math.cos(i * 2.1) * 0.07, 0.3, Math.sin(i * 2.1) * 0.07], 0.03), "#ff5a1f"); add(cyl(0.025, 0.02, 0.24, 5), C.leaf, { at: [0, -0.18, 0] }); });
  kit("rasgulla", (add) => { cup(add, "#ffe9b0", "#c96a4a", 0.23); for (const [x, z] of [[-0.09, 0.05], [0.09, 0.05], [0, -0.09]]) add(ball(0.1, 6), C.white, { at: [x, 0.2, z] }); });
  kit("coconut_water", (add) => (add(ball(0.24, 9), "#5fa63c", { at: [0, -0.04, 0], scale: [1, 1.08, 1] }), add(cyl(0.12, 0.17, 0.06, 9), "#fff8ea", { at: [0, 0.19, 0] }), add(strut([0.02, 0.18, 0], [0.12, 0.42, 0], 0.035), C.pink)));
  kit("litchi", (add) => { for (const [x, y, z] of [[-0.12, 0, 0.04], [0.12, 0.02, 0.04], [0, -0.17, 0]]) add(ball(0.13, 7), "#e2465a", { at: [x, y, z], flat: true }); add(strut([0, 0.1, 0], [0.02, 0.28, 0], 0.03), TREE); add(leaf(0.24, 0.12, 0.05, 0.08), C.leaf, { at: [0, 0.2, 0], rot: [0, 1.4, 0] }); });
  kit("cashew", (add) => (add(ball(0.17, 9), "#ff7a2f", { at: [0, 0.1, 0], scale: [1, 1.15, 1], tint: { color: "#ffd21f", from: 0.05, to: 0.3 } }), add(new THREE.TorusGeometry(0.1, 0.055, 6, 7, 3.4), "#d9b88a", { at: [0, -0.1, 0], rot: [0, 0, 2.9] })));
  kit("corn", (add) => (add(cyl(0.05, 0.11, 0.46, 9), "#ffd21f", { at: [0, 0.05, 0], flat: true }), add(leaf(0.42, 0.2, 0.3, 0.05), C.leafLight, { at: [0.02, -0.2, -0.02], rot: [-0.6, 0.6, 0] }), add(leaf(0.42, 0.2, 0.3, 0.05), C.leaf, { at: [-0.02, -0.2, -0.02], rot: [-0.6, -0.9, 0] }), add(cyl(0.04, 0.03, 0.12, 6), TREE, { at: [0, -0.24, 0] })));
  kit("dhokla", (add) => { for (const [x, y, z] of [[-0.12, -0.1, 0], [0.13, -0.1, 0.02], [0, 0.1, 0]]) add(bx(0.24, 0.17, 0.24), "#ffd94a", { at: [x, y, z], rot: [0, x * 2, 0], flat: true }); for (let i = 0; i < 4; i++) add(lump(0.03, 0), i % 2 ? "#3fae3a" : "#3a2a30", { at: [-0.07 + i * 0.05, 0.2, 0.05 - (i % 2) * 0.1] }); plate(add, -0.21); });
  kit("idli", (add) => { plate(add); for (const [x, y, z] of [[-0.1, -0.11, 0.05], [0.12, -0.11, 0], [0, 0.02, 0]]) add(ball(0.15, 7), "#fffaf0", { at: [x, y, z], scale: [1, 0.5, 1] }); add(lump(0.04, 0), "#3fae3a", { at: [0, 0.11, 0] }); });
  kit("tea_leaf", (add) => (add(leaf(0.42, 0.22, 0.32, 0), "#6fbf3f", { at: [0, -0.12, 0], rot: [-0.5, 0, 0] }), add(leaf(0.32, 0.2, 0.26, 0.05), C.leaf, { at: [0, -0.12, 0], rot: [0, 1.5, 0] }), add(leaf(0.32, 0.2, 0.26, 0.05), C.leafLight, { at: [0, -0.12, 0], rot: [0, -1.5, 0] }), add(cyl(0.02, 0.02, 0.2, 5), C.leafDark, { at: [0, -0.18, 0] })));
  kit("sugarcane", (add) => { for (let i = 0; i < 3; i++) { add(cyl(0.05, 0.05, 0.54, 6), "#a9c653", { at: [-0.09 + i * 0.09, 0, i % 2 ? 0.05 : 0], rot: [0, 0, (i - 1) * -0.16] }); for (const y of [-0.12, 0.08]) add(cyl(0.057, 0.057, 0.025, 6), "#7d9436", { at: [-0.09 + i * 0.09 + (i - 1) * y * 0.16, y, i % 2 ? 0.05 : 0], rot: [0, 0, (i - 1) * -0.16] }); } add(bx(0.3, 0.05, 0.16), C.red, { at: [0, -0.02, 0.02] }); });
  kit("lime_soda", (add) => (add(cyl(0.15, 0.12, 0.42, 12), "#c8f08a", { at: [0, -0.05, 0] }), add(cyl(0.155, 0.155, 0.03, 12), C.white, { at: [0, 0.16, 0] }), add(cyl(0.11, 0.11, 0.035, 12), "#8fd04f", { at: [0.13, 0.2, 0], rot: [Math.PI / 2, 0, 0] }), add(strut([-0.03, 0.05, 0], [-0.1, 0.36, 0], 0.035), C.pink)));
  return out;
}
