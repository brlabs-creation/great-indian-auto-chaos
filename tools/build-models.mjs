/**
 * Source of every 3D model in the game. Run `npm run models` to rebuild the GLB files.
 *
 * All shapes are original and built here from primitives, so nothing carries a third-party licence.
 * Conventions: metres, +Y up, forward is -Z, origin on the ground at the model's centre.
 * Each model becomes one node per surface type, named `<model>` or `<model>:<surface>`.
 */
import { mkdirSync, statSync } from "node:fs";
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const OUT = new URL("../apps/web/public/assets/models/", import.meta.url);

const C = {
  pink: "#ff3d8b", pinkDeep: "#d81b6c", pinkLight: "#ff7fb2", cream: "#fff1d6", marigold: "#ffb21a", orange: "#ff7a2f",
  teal: "#12b5a6", tealDeep: "#0b7f7c", ink: "#241547", tyre: "#2b2438", steel: "#b9bfd0", white: "#ffffff", red: "#e8363d",
  wood: "#a9683a", woodDark: "#74452a", leaf: "#4fae3f", leafLight: "#86cf4d", leafDark: "#2f8748", straw: "#f0c552",
  stone: "#b7a894", stoneDark: "#8f8172", wall: "#ffe2b0", wallBlue: "#8fd3e8", wallPink: "#ffb3a7", concrete: "#d8d0c4", glass: "#bfeaff",
};

/* ---------- small modelling kit ---------- */

const SURFACES = {
  matte: { roughness: 0.82, metalness: 0 },
  gloss: { roughness: 0.28, metalness: 0.05 },
  glass: { roughness: 0.08, metalness: 0, alpha: 0.35 },
};

class Model {
  constructor(name) {
    this.name = name;
    this.parts = {};
  }
  add(geometry, color, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, surface = "matte", flat = false, tint } = {}) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const key of Object.keys(g.attributes)) if (key !== "position" && key !== "normal") g.deleteAttribute(key);
    const s = Array.isArray(scale) ? scale : [scale, scale, scale];
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...at),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
        new THREE.Vector3(...s),
      ),
    );
    if (flat) g.computeVertexNormals();
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const base = new THREE.Color(color);
    const other = tint && new THREE.Color(tint.color);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      c.copy(base);
      if (other) c.lerp(other, THREE.MathUtils.clamp((pos.getY(i) - tint.from) / (tint.to - tint.from), 0, 1));
      c.toArray(col, i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    (this.parts[surface] ??= []).push(g);
    return this;
  }
  /** Adds a copy mirrored across X. */
  pair(geometry, color, options) {
    const [x, y, z] = options.at;
    const [rx, ry, rz] = options.rot ?? [0, 0, 0];
    return this.add(geometry, color, options).add(geometry, color, { ...options, at: [-x, y, z], rot: [rx, -ry, -rz] });
  }
}

const box = (w, h, d, r = 0.05) => (r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d));
const cyl = (r1, r2, h, n = 16) => new THREE.CylinderGeometry(r1, r2, h, n);
const ball = (r, d = 14) => new THREE.SphereGeometry(r, d, Math.ceil(d * 0.7));
const lump = (r, detail = 1) => new THREE.IcosahedronGeometry(r, detail);
const rod = (a, b, r = 0.03, n = 8) => new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b)), 1, r, n);
const tube = (points, r = 0.03, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), n, r, 8);
/** Extrudes a side profile given as [z, y] points across the width, with soft edges. */
const slab = (points, width, bevel = 0.05, curve = false) => {
  const shape = new THREE.Shape();
  const v = points.map(([z, y]) => new THREE.Vector2(-z, y));
  if (curve) shape.splineThru([...v, v[0]]);
  else shape.setFromPoints(v);
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  g.rotateY(Math.PI / 2);
  return g;
};
const blobShape = (radius, seed, wobble = 0.16, n = 22) => {
  const shape = new THREE.Shape();
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const r = radius * (1 + wobble * Math.sin(a * 3 + seed) + wobble * 0.6 * Math.sin(a * 5 + seed * 2.3));
    return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  });
  shape.setFromPoints(pts);
  return shape;
};
const flatBlob = (radius, seed, wobble) => new THREE.ShapeGeometry(blobShape(radius, seed, wobble)).rotateX(-Math.PI / 2);
const flower = (m, at, size, petals, core, rotY = 0) => {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    m.add(cyl(size * 0.36, size * 0.36, 0.03, 12), petals, { at: [at[0] + Math.cos(a) * size * 0.5, at[1] + Math.sin(a) * size * 0.5, at[2]], rot: [Math.PI / 2, rotY, 0] });
  }
  m.add(cyl(size * 0.32, size * 0.32, 0.05, 14), core, { at, rot: [Math.PI / 2, rotY, 0] });
};

/* ---------- the auto ---------- */

function auto() {
  const m = new Model("auto");
  // Tub: nose, footwell and rear body in one side profile.
  m.add(slab([[-1.3, 0.42], [-1.36, 0.62], [-1.22, 0.98], [-1.04, 1.02], [-0.92, 0.5], [-0.1, 0.46], [0.02, 0.86], [1.22, 0.9], [1.32, 0.78], [1.3, 0.4], [1.1, 0.32], [-1.1, 0.32]], 1.46, 0.07), C.pink, { surface: "gloss" });
  // Painted waistline and lower skirt
  m.pair(box(0.03, 0.09, 1.24, 0.012), C.marigold, { at: [0.74, 0.74, 0.65] });
  m.pair(box(0.03, 0.05, 1.24, 0.012), C.cream, { at: [0.74, 0.64, 0.65] });
  m.pair(box(0.1, 0.1, 2.3, 0.04), C.ink, { at: [0.68, 0.33, 0] });
  // Rear wheel arches
  m.pair(new THREE.TorusGeometry(0.36, 0.055, 8, 18, Math.PI), C.pinkDeep, { at: [0.74, 0.34, 0.82], rot: [0, Math.PI / 2, 0], surface: "gloss" });
  // Nose: headlight, mudguard, badge
  m.add(cyl(0.17, 0.2, 0.14, 20), C.steel, { at: [0, 0.82, -1.36], rot: [Math.PI / 2 - 0.25, 0, 0], surface: "gloss" });
  m.add(ball(0.15), C.cream, { at: [0, 0.83, -1.41], scale: [1, 1, 0.45], surface: "gloss" });
  m.pair(ball(0.06, 10), C.orange, { at: [0.45, 0.8, -1.33], surface: "gloss" });
  m.add(new THREE.TorusGeometry(0.33, 0.07, 8, 18, Math.PI), C.pinkDeep, { at: [0, 0.34, -1.1], rot: [0, Math.PI / 2, 0], scale: [1, 1, 1.6], surface: "gloss" });
  // Windscreen and pillars
  m.add(box(1.2, 0.6, 0.02, 0), C.glass, { at: [0, 1.33, -1.0], rot: [0.24, 0, 0], surface: "glass" });
  m.pair(rod([0.68, 0.98, -1.1], [0.66, 1.74, -0.88], 0.045), C.pinkDeep, { at: [0, 0, 0], surface: "gloss" });
  m.pair(rod([0.7, 0.86, 1.18], [0.68, 1.74, 1.08], 0.045), C.pinkDeep, { at: [0, 0, 0], surface: "gloss" });
  m.pair(rod([0.7, 0.84, 0.06], [0.68, 1.74, 0.06], 0.035), C.pinkDeep, { at: [0, 0, 0], surface: "gloss" });
  // Canopy: soft roof with a scalloped, painted fringe
  m.add(slab([[-1.12, 1.72], [-1.02, 1.8], [-0.5, 1.87], [0.5, 1.87], [1.12, 1.82], [1.2, 1.72]], 1.62, 0.06), C.cream);
  m.pair(box(0.03, 0.06, 2.2, 0.01), C.pink, { at: [0.82, 1.76, 0.04] });
  for (let i = 0; i < 11; i++) m.pair(cyl(0.085, 0.085, 0.025, 12), i % 2 ? C.marigold : C.teal, { at: [0.815, 1.69, -0.98 + i * 0.205], rot: [0, 0, Math.PI / 2] });
  for (let i = 0; i < 8; i++) m.add(cyl(0.085, 0.085, 0.025, 12), i % 2 ? C.marigold : C.teal, { at: [-0.7 + i * 0.2, 1.69, 1.235], rot: [Math.PI / 2, 0, 0] });
  // Seats, dash, handlebar
  m.add(box(1.3, 0.14, 0.5, 0.05), C.tealDeep, { at: [0, 0.92, 0.72] });
  m.add(box(0.5, 0.12, 0.36, 0.05), C.tealDeep, { at: [0, 0.8, -0.42] });
  m.add(box(0.4, 0.34, 0.24, 0.06), C.ink, { at: [0, 0.6, -0.42] });
  m.add(rod([-0.36, 1.12, -0.86], [0.36, 1.12, -0.86], 0.028), C.ink);
  m.add(rod([0, 0.7, -1.05], [0, 1.12, -0.86], 0.035), C.ink);
  // Mirrors
  m.pair(rod([0.68, 1.2, -1.04], [0.9, 1.3, -1.08], 0.016), C.ink, { at: [0, 0, 0] });
  m.pair(box(0.15, 0.2, 0.05, 0.05), C.pinkDeep, { at: [0.93, 1.34, -1.08], surface: "gloss" });
  // Tail: lights, bumper, number plate, painted flowers. This side faces the camera all game.
  m.pair(box(0.17, 0.12, 0.06, 0.04), C.red, { at: [0.6, 0.74, 1.4], surface: "gloss" });
  m.pair(box(0.17, 0.07, 0.06, 0.03), C.marigold, { at: [0.6, 0.62, 1.4], surface: "gloss" });
  m.add(box(1.52, 0.1, 0.1, 0.045), C.steel, { at: [0, 0.38, 1.44], surface: "gloss" });
  m.add(box(0.62, 0.16, 0.03, 0.02), C.marigold, { at: [0, 0.5, 1.42] });
  m.add(box(1.0, 0.26, 0.03, 0.02), C.ink, { at: [0, 0.73, 1.405] });
  // Roof rack: the tray the jelly rides on
  m.add(box(1.2, 0.05, 1.2, 0.02), C.wood, { at: [0, 1.96, 0.22] });
  for (const y of [2.0, 2.14]) {
    m.add(tube([[-0.62, y, -0.4], [0, y, -0.44], [0.62, y, -0.4], [0.66, y, 0.22], [0.62, y, 0.84], [0, y, 0.88], [-0.62, y, 0.84], [-0.66, y, 0.22], [-0.62, y, -0.4]], 0.026, 48), C.steel, { surface: "gloss" });
  }
  for (const [x, z] of [[0.62, -0.4], [0.62, 0.84], [0.66, 0.22]]) m.pair(rod([x, 1.86, z], [x, 2.14, z], 0.022), C.steel, { at: [0, 0, 0], surface: "gloss" });

  const wheel = new Model("wheel");
  wheel.add(new THREE.TorusGeometry(0.21, 0.095, 10, 24), C.tyre, { rot: [0, Math.PI / 2, 0] });
  wheel.add(cyl(0.18, 0.18, 0.12, 20), C.cream, { rot: [0, 0, Math.PI / 2] });
  wheel.add(cyl(0.07, 0.07, 0.16, 12), C.pink, { rot: [0, 0, Math.PI / 2], surface: "gloss" });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    wheel.add(ball(0.026, 6), C.ink, { at: [0.06, Math.cos(a) * 0.125, Math.sin(a) * 0.125] }).add(ball(0.026, 6), C.ink, { at: [-0.06, Math.cos(a) * 0.125, Math.sin(a) * 0.125] });
  }
  return [m, wheel];
}

/* ---------- jellies: bodies are white so the game can tint them; the face looks along +Z ---------- */

function jellies() {
  const lathe = (pts, n = 40) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(26), n);
  const deform = (g, fn) => {
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...fn(v.fromBufferAttribute(p, i)).toArray());
    g.computeVertexNormals();
    return g;
  };
  const body = (name, g) => new Model(name).add(g, "#ffffff", { surface: "gloss" });

  // The hero: a fluted jelly-mould pudding.
  const pudding = deform(lathe([[0.001, 0], [0.5, 0], [0.56, 0.06], [0.52, 0.3], [0.44, 0.56], [0.4, 0.66], [0.3, 0.72], [0.14, 0.7], [0.001, 0.67]], 80), (v) => {
    const a = Math.atan2(v.z, v.x);
    const r = Math.hypot(v.x, v.z);
    const k = 1 + 0.075 * Math.cos(a * 10) * THREE.MathUtils.smoothstep(r, 0.1, 0.4);
    return v.set(v.x * k, v.y, v.z * k);
  });
  const drop = lathe([[0.001, 0], [0.32, 0], [0.42, 0.08], [0.4, 0.3], [0.24, 0.56], [0.08, 0.76], [0.001, 0.82]]);
  const cube = new RoundedBoxGeometry(0.72, 0.66, 0.66, 6, 0.17).translate(0, 0.33, 0);
  const bean = deform(new THREE.SphereGeometry(0.42, 32, 24), (v) => {
    const ear = Math.exp(-((Math.abs(v.x) - 0.24) ** 2) / 0.008) * THREE.MathUtils.smoothstep(v.y, 0.2, 0.4);
    return v.set(v.x, Math.max(-0.33, v.y) + 0.33 + ear * 0.24, v.z);
  });
  const star = new THREE.Shape();
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * Math.PI * 2 + Math.PI / 2;
    const r = 0.36 + 0.11 * Math.cos((a - Math.PI / 2) * 5);
    star[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  const starG = new THREE.ExtrudeGeometry(star, { depth: 0.16, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.13, bevelSegments: 5, curveSegments: 4 }).translate(0, 0.4, -0.08);

  const eye = new Model("eye").add(ball(0.09, 18), "#ffffff", { scale: [1, 1.15, 0.5], surface: "gloss" });
  const pupil = new Model("pupil").add(ball(0.05, 14), C.ink, { scale: [1, 1.15, 0.45], surface: "gloss" }).add(ball(0.017, 8), "#ffffff", { at: [0.018, 0.022, 0.02], surface: "gloss" });
  const smile = new Model("smile").add(new THREE.TorusGeometry(0.085, 0.022, 8, 16, Math.PI), C.ink, { rot: [0, 0, Math.PI] });
  const gasp = new Model("gasp").add(ball(0.06, 14), C.ink, { scale: [1, 1.3, 0.4] }).add(ball(0.035, 10), "#ff5d73", { at: [0, -0.03, 0.012], scale: [1, 0.8, 0.5] });
  const cherry = new Model("cherry")
    .add(ball(0.13, 18), C.red, { at: [0, 0.1, 0], surface: "gloss" })
    .add(tube([[0, 0.2, 0], [0.03, 0.32, 0], [0.11, 0.4, 0.02]], 0.014, 10), C.leafDark)
    .add(ball(0.08, 10), C.leaf, { at: [0.17, 0.4, 0.02], scale: [1, 0.25, 0.55], rot: [0, 0, 0.3] });
  const pickup = new Model("pickup").add(lathe([[0.001, -0.3], [0.2, -0.24], [0.27, -0.06], [0.2, 0.12], [0.07, 0.32], [0.001, 0.42]], 18), "#ffffff", { surface: "gloss" });
  // Things a guest can wear. The origin sits on top of the head, or between the eyes for the shades.
  const marigold = new Model("look_marigold");
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    marigold.add(lump(0.075, 1), i % 2 ? C.orange : C.marigold, { at: [Math.cos(a) * 0.2, 0.03, Math.sin(a) * 0.2], flat: true });
  }
  const cap = new Model("look_cap")
    .add(new THREE.SphereGeometry(0.23, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), C.pinkDeep, { scale: [1, 0.85, 1] })
    .add(cyl(0.2, 0.2, 0.035, 20), C.marigold, { at: [0, 0.02, 0.2], scale: [0.95, 1, 1] })
    .add(ball(0.035, 8), C.marigold, { at: [0, 0.2, 0] });
  const shades = new Model("look_shades")
    .pair(box(0.2, 0.13, 0.04, 0.02), "#17102b", { at: [0.13, 0, 0], surface: "gloss" })
    .add(box(0.1, 0.03, 0.04, 0.01), C.marigold, { at: [0, 0.03, 0] });
  const bow = new Model("look_bow")
    .pair(ball(0.13, 12), C.pink, { at: [0.13, 0.08, 0], scale: [1, 0.8, 0.5], rot: [0, 0, 0.3] })
    .add(ball(0.06, 10), C.marigold, { at: [0, 0.07, 0.03] });
  const party = new Model("look_party")
    .add(new THREE.ConeGeometry(0.17, 0.42, 18), C.teal, { at: [0, 0.18, 0] })
    .add(new THREE.TorusGeometry(0.165, 0.025, 8, 20), C.marigold, { at: [0, -0.01, 0], rot: [Math.PI / 2, 0, 0] })
    .add(lump(0.07, 1), C.pink, { at: [0, 0.41, 0], flat: true });
  return [marigold, cap, shades, bow, party, body("pudding", pudding), body("drop", drop), body("cube", cube), body("bean", bean), body("star", starG), eye, pupil, smile, gasp, cherry, pickup];
}

/* ---------- hazards ---------- */

function hazards() {
  const pothole = new Model("pothole")
    .add(flatBlob(1.08, 1, 0.13), "#8d8596", { at: [0, 0.012, 0], scale: [1, 1, 0.86] })
    .add(flatBlob(0.9, 1.4, 0.14), "#4a3f55", { at: [0, 0.02, 0], scale: [1, 1, 0.84] })
    .add(flatBlob(0.68, 2, 0.16), "#211a2e", { at: [0.03, 0.028, 0.05], scale: [1, 1, 0.8] });
  for (let i = 0; i < 9; i++) {
    const a = i * 0.72;
    pothole.add(lump(0.07 + (i % 3) * 0.03, 0), "#9b93a4", { at: [Math.cos(a) * 1.05, 0.03, Math.sin(a) * 0.9], flat: true });
  }

  const breaker = new Model("breaker");
  const n = 12;
  for (let i = 0; i < n; i++) {
    const w = 9.2 / n;
    breaker.add(cyl(0.55, 0.55, w, 20), i % 2 ? C.ink : "#ffd21f", { at: [-4.6 + w * (i + 0.5), 0, 0], rot: [0, 0, Math.PI / 2], scale: [0.36, 1, 1] });
  }

  const water = new Model("water").add(flatBlob(1.75, 3, 0.1), "#ffffff", { at: [0, 0.02, 0], scale: [1, 1, 1.25], surface: "gloss" }).add(flatBlob(0.5, 5, 0.12), "#ffffff", { at: [1.5, 0.02, 1.7], surface: "gloss" });

  const barrier = new Model("barrier");
  for (const y of [0.62, 1.02]) {
    barrier.add(box(2.4, 0.28, 0.08, 0.03), C.white, { at: [0, y, 0] });
    for (let i = 0; i < 5; i++) barrier.add(slab([[-0.045, -0.14], [0.045, -0.14], [0.045, 0.14], [-0.045, 0.14]], 0.24, 0), C.red, { at: [-0.98 + i * 0.49, y, 0], scale: [1, 1, 1.06] });
  }
  barrier.pair(rod([1.0, 0, 0.32], [1.0, 1.26, 0], 0.04), C.ink, { at: [0, 0, 0] }).pair(rod([1.0, 0, -0.32], [1.0, 1.26, 0], 0.04), C.ink, { at: [0, 0, 0] });
  barrier.pair(ball(0.12, 12), C.marigold, { at: [1.0, 1.36, 0], surface: "gloss" });

  const cone = new Model("cone")
    .add(box(0.44, 0.05, 0.44, 0.02), C.ink, { at: [0, 0.03, 0] })
    .add(cyl(0.04, 0.17, 0.62, 16), C.orange, { at: [0, 0.35, 0] })
    .add(cyl(0.085, 0.118, 0.13, 16), C.white, { at: [0, 0.4, 0], scale: [1.06, 1, 1.06] });

  const wheelPair = (m, x, z, r) => m.pair(cyl(r, r, 0.26, 18), C.tyre, { at: [x, r, z], rot: [0, 0, Math.PI / 2] }).pair(cyl(r * 0.5, r * 0.5, 0.29, 12), C.marigold, { at: [x, r, z], rot: [0, 0, Math.PI / 2] });

  const truck = new Model("truck");
  truck.add(box(2.1, 0.22, 4.3, 0.05), C.ink, { at: [0, 0.62, 0] });
  truck.add(box(2.1, 1.35, 1.25, 0.16), C.marigold, { at: [0, 1.35, -1.5], surface: "gloss" });
  truck.add(box(1.8, 0.56, 0.05, 0.02), "#26324f", { at: [0, 1.62, -2.13], surface: "gloss" });
  truck.add(box(1.9, 0.32, 0.5, 0.08), C.red, { at: [0, 2.14, -1.6] });
  truck.add(box(2.2, 0.24, 0.16, 0.06), C.steel, { at: [0, 0.62, -2.2], surface: "gloss" });
  truck.pair(ball(0.13, 12), C.cream, { at: [0.72, 0.98, -2.13], surface: "gloss" });
  truck.add(box(2.2, 1.45, 2.85, 0.06), C.tealDeep, { at: [0, 1.45, 0.75] });
  truck.add(box(2.26, 0.14, 2.92, 0.04), C.marigold, { at: [0, 2.16, 0.75] }).add(box(2.26, 0.14, 2.92, 0.04), C.red, { at: [0, 0.82, 0.75] });
  for (let i = 0; i < 5; i++) truck.pair(box(0.06, 1.2, 0.08, 0.02), C.teal, { at: [1.12, 1.48, -0.45 + i * 0.6] });
  truck.add(lump(1.05, 1), C.straw, { at: [0, 2.2, 0.4], scale: [0.95, 0.5, 0.9], flat: true }).add(lump(0.9, 1), C.straw, { at: [0.1, 2.2, 1.35], scale: [0.95, 0.45, 0.8], flat: true });
  truck.add(box(1.9, 0.9, 0.04, 0.02), C.cream, { at: [0, 1.5, 2.19] });
  flower(truck, [-0.62, 1.32, 2.22], 0.3, C.pink, C.marigold);
  flower(truck, [0.62, 1.32, 2.22], 0.3, C.pink, C.marigold);
  truck.pair(box(0.24, 0.14, 0.06, 0.03), C.red, { at: [0.85, 0.66, 2.18], surface: "gloss" });
  wheelPair(truck, 0.95, -1.4, 0.42);
  wheelPair(truck, 0.95, 1.35, 0.42);

  const car = new Model("car");
  car.add(slab([[-1.9, 0.4], [-1.92, 0.78], [-1.0, 0.95], [1.75, 0.98], [1.9, 0.8], [1.88, 0.38]], 1.75, 0.1), "#3f8fe8", { surface: "gloss" });
  car.add(slab([[-1.0, 0.92], [-0.45, 1.5], [0.95, 1.52], [1.55, 0.95]], 1.5, 0.08), "#26324f", { surface: "gloss" });
  car.add(slab([[-0.5, 1.46], [-0.4, 1.56], [0.9, 1.58], [1.05, 1.46]], 1.5, 0.05), "#3f8fe8", { surface: "gloss" });
  car.pair(box(0.3, 0.16, 0.06, 0.04), C.cream, { at: [0.6, 0.72, -1.96], surface: "gloss" }).pair(box(0.26, 0.18, 0.06, 0.04), C.red, { at: [0.68, 0.78, 1.96], surface: "gloss" });
  car.add(box(1.78, 0.14, 0.12, 0.05), C.ink, { at: [0, 0.42, 1.92] }).add(box(1.78, 0.14, 0.12, 0.05), C.ink, { at: [0, 0.42, -1.94] }).add(box(0.5, 0.14, 0.03, 0.01), C.cream, { at: [0, 0.62, 1.99] });
  wheelPair(car, 0.8, -1.2, 0.34);
  wheelPair(car, 0.8, 1.15, 0.34);

  const tractor = new Model("tractor");
  tractor.add(box(0.8, 0.62, 1.5, 0.12), C.red, { at: [0, 1.05, -1.2], surface: "gloss" }).add(box(0.62, 0.4, 0.06, 0.02), C.ink, { at: [0, 1.05, -1.96] });
  tractor.add(cyl(0.05, 0.05, 0.6), C.ink, { at: [0.26, 1.6, -1.5] }).add(box(1.0, 0.3, 0.8, 0.1), C.ink, { at: [0, 0.85, -0.2] }).add(box(0.6, 0.4, 0.12, 0.05), C.tealDeep, { at: [0, 1.22, 0.1] });
  tractor.pair(cyl(0.62, 0.62, 0.34, 22), C.tyre, { at: [0.68, 0.62, -0.2], rot: [0, 0, Math.PI / 2] }).pair(cyl(0.32, 0.32, 0.37, 14), C.marigold, { at: [0.68, 0.62, -0.2], rot: [0, 0, Math.PI / 2] });
  wheelPair(tractor, 0.55, -1.6, 0.34);
  tractor.add(box(1.9, 0.62, 1.7, 0.05), C.teal, { at: [0, 0.95, 1.28] }).add(box(1.98, 0.1, 1.78, 0.03), C.marigold, { at: [0, 1.27, 1.28] });
  tractor.add(lump(1, 1), C.straw, { at: [0, 1.35, 1.28], scale: [0.98, 0.95, 0.86], flat: true });
  wheelPair(tractor, 0.86, 1.4, 0.34);
  return [pothole, breaker, water, barrier, cone, truck, car, tractor];
}

/* ---------- roadside ---------- */

function roadside() {
  const out = [];
  const model = (name) => (out.push(new Model(name)), out.at(-1));
  const shade = (top, from, to) => ({ tint: { color: top, from, to } });

  model("tree_round").add(cyl(0.16, 0.26, 1.9, 8), C.woodDark, { at: [0, 0.95, 0] })
    .add(lump(1.35), C.leafDark, { at: [0, 2.6, 0], scale: [1, 0.85, 1], flat: true, ...shade(C.leafLight, 1.8, 3.9) })
    .add(lump(0.95), C.leafDark, { at: [0.85, 2.3, 0.3], flat: true, ...shade(C.leaf, 1.6, 3.2) })
    .add(lump(0.9), C.leafDark, { at: [-0.8, 2.4, -0.25], flat: true, ...shade(C.leafLight, 1.6, 3.4) });
  model("tree_tall").add(cyl(0.1, 0.17, 1.4, 8), C.wood, { at: [0, 0.7, 0] })
    .add(lump(1), C.leafDark, { at: [0, 3.0, 0], scale: [0.75, 2.2, 0.75], flat: true, ...shade(C.leaf, 1, 5) });

  const palm = model("palm").add(tube([[0, 0, 0], [0.12, 1.4, 0], [0.4, 2.8, 0.05], [0.85, 4.1, 0.1]], 0.12, 14), C.wood);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const leaf = slab([[0, 0], [0.9, 0.34], [1.9, -0.25], [0.9, 0.2]], 0.34, 0.01, true);
    palm.add(leaf, i % 2 ? C.leaf : C.leafDark, { at: [0.88, 4.12, 0.1], rot: [0, a, 0] });
  }
  for (let i = 0; i < 3; i++) palm.add(ball(0.13, 8), C.woodDark, { at: [0.85 + Math.cos(i * 2.1) * 0.18, 3.95, 0.1 + Math.sin(i * 2.1) * 0.18] });

  model("bush").add(lump(0.6), C.leafDark, { at: [0, 0.32, 0], scale: [1.1, 0.8, 1], flat: true, ...shade(C.leafLight, 0, 0.9) }).add(lump(0.42), C.leafDark, { at: [0.55, 0.22, 0.15], flat: true, ...shade(C.leaf, 0, 0.7) });
  const crop = model("crop");
  for (let i = 0; i < 7; i++) {
    const [x, z] = [Math.cos(i * 2.4) * 0.26 * Math.sqrt(i), Math.sin(i * 2.4) * 0.26 * Math.sqrt(i)];
    crop.add(new THREE.ConeGeometry(0.1, 0.75, 5), C.leafDark, { at: [x, 0.36, z], flat: true, ...shade(C.leafLight, 0, 0.7) }).add(lump(0.11, 0), "#ffd429", { at: [x, 0.78, z], flat: true });
  }
  model("rock").add(lump(0.6, 1), C.stoneDark, { at: [0, 0.2, 0], scale: [1.2, 0.75, 0.9], flat: true, ...shade(C.stone, 0, 0.6) });
  model("haystack").add(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), C.straw, { scale: [1.15, 1.5, 1.15], flat: true, ...shade("#ffe08a", 0, 1.5) }).add(cyl(0.05, 0.05, 0.6, 6), C.woodDark, { at: [0, 1.6, 0] });
  model("milestone").add(slab([[-0.09, 0], [0.09, 0], [0.09, 0.8], [-0.09, 0.8]], 0.52, 0.03), C.white, { at: [0, 0, 0] })
    .add(cyl(0.26, 0.26, 0.22, 20), "#ffd21f", { at: [0, 0.78, 0], rot: [Math.PI / 2, 0, 0] });
  model("pole").add(cyl(0.08, 0.12, 6.2, 8), C.concrete, { at: [0, 3.1, 0] }).add(box(1.7, 0.1, 0.1, 0.02), C.woodDark, { at: [0, 5.7, 0] })
    .pair(cyl(0.05, 0.05, 0.16, 8), C.teal, { at: [0.72, 5.82, 0] }).add(cyl(0.05, 0.05, 0.16, 8), C.teal, { at: [0, 5.82, 0] });
  model("guard").add(box(0.07, 0.3, 4, 0.03), C.steel, { at: [0, 0.62, 0], surface: "matte" }).add(box(0.09, 0.07, 4, 0.02), C.red, { at: [0, 0.62, 0] })
    .add(box(0.1, 0.7, 0.12, 0.02), C.stoneDark, { at: [0.06, 0.32, -1] }).add(box(0.1, 0.7, 0.12, 0.02), C.stoneDark, { at: [0.06, 0.32, 1] });

  // Signs: faces are left blank, the game draws the lettering.
  model("billboard").pair(cyl(0.1, 0.12, 3, 8), C.woodDark, { at: [1.5, 1.5, -0.06] }).add(box(4.4, 2.3, 0.14, 0.06), C.pinkDeep, { at: [0, 3.5, 0] }).add(box(4.1, 2.0, 0.06, 0.03), C.cream, { at: [0, 3.5, 0.07] });
  model("warning").add(cyl(0.05, 0.05, 1.9, 8), C.steel, { at: [0, 0.95, -0.04] })
    .add(cyl(0.62, 0.62, 0.06, 3), C.red, { at: [0, 2.0, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1] }).add(cyl(0.44, 0.44, 0.07, 3), C.white, { at: [0, 2.0, 0.01], rot: [Math.PI / 2, 0, 0] });
  model("gantry").pair(cyl(0.14, 0.17, 6, 10), C.teal, { at: [6.4, 3, 0] }).add(box(13, 0.2, 0.2, 0.05), C.teal, { at: [0, 5.9, 0] }).add(box(13, 0.12, 0.12, 0.03), C.teal, { at: [0, 5.3, 0] })
    .pair(box(4.9, 1.7, 0.14, 0.08), C.ink, { at: [2.95, 5.2, 0.12] });
  const gate = model("gate").pair(box(0.8, 6.2, 0.8, 0.1), C.pink, { at: [6.2, 3.1, 0] }).add(box(13.6, 1.7, 0.6, 0.12), C.pinkDeep, { at: [0, 6.2, 0] }).add(box(14, 0.2, 0.8, 0.06), C.marigold, { at: [0, 7.1, 0] }).add(box(14, 0.2, 0.8, 0.06), C.marigold, { at: [0, 5.3, 0] });
  for (let i = 0; i < 5; i++) gate.pair(box(0.86, 0.16, 0.86, 0.04), i % 2 ? C.teal : C.marigold, { at: [6.2, 0.6 + i * 0.95, 0] });
  for (let i = 0; i < 17; i++) gate.add(ball(0.16, 8), i % 2 ? C.orange : C.marigold, { at: [-5.4 + i * 0.675, 5.06 - Math.abs(Math.sin((i / 16) * Math.PI * 4)) * 0.38, 0.3] });

  const window_ = (m, x, y, z, side = false) => m.add(box(side ? 0.08 : 0.8, 0.9, side ? 0.8 : 0.08, 0.02), C.tealDeep, { at: [x, y, z] }).add(box(side ? 0.1 : 0.6, 0.7, side ? 0.6 : 0.1, 0.02), "#29425f", { at: [x, y, z] });
  for (const [name, wall, trim] of [["house_a", C.wall, C.orange], ["house_b", C.wallBlue, C.pinkDeep], ["house_c", C.wallPink, C.teal]]) {
    const h = model(name);
    const tall = name !== "house_a";
    const top = tall ? 5.2 : 3;
    h.add(box(5, top, 4.4, 0.06), wall, { at: [0, top / 2, 0] }).add(box(5.3, 0.22, 4.7, 0.05), trim, { at: [0, top, 0] }).add(box(5.02, 0.4, 4.42, 0.03), C.stoneDark, { at: [0, 0.2, 0] });
    h.add(box(1.0, 1.9, 0.1, 0.03), C.woodDark, { at: [-1.2, 1.1, 2.2] });
    window_(h, 1.1, 1.7, 2.2);
    window_(h, 2.5, 1.7, 0, true);
    window_(h, -2.5, 1.7, 0, true);
    if (tall) {
      h.add(box(5.2, 0.16, 5.4, 0.04), trim, { at: [0, 2.75, 0.4] }).add(box(5, 0.08, 0.08, 0.02), C.white, { at: [0, 3.55, 3] });
      for (let i = 0; i < 9; i++) h.add(box(0.06, 0.8, 0.06, 0), C.white, { at: [-2.4 + i * 0.6, 3.15, 3] });
      window_(h, -1.2, 4, 2.2);
      window_(h, 1.1, 4, 2.2);
    }
    h.add(cyl(0.62, 0.68, 1.1, 14), C.ink, { at: [1.5, top + 0.7, -1] }).add(cyl(0.3, 0.6, 0.2, 14), C.ink, { at: [1.5, top + 1.34, -1] });
  }

  const dhaba = model("dhaba");
  dhaba.add(box(8, 3, 4, 0.06), C.wall, { at: [0, 1.5, -1.6] }).add(box(8.3, 0.2, 4.3, 0.05), C.pinkDeep, { at: [0, 3.05, -1.6] }).add(box(6.6, 1.3, 0.2, 0.05), C.pink, { at: [0, 3.9, 0.3] });
  dhaba.add(box(2.4, 1.8, 0.1, 0.02), "#3c2b4d", { at: [-1.8, 1.5, 0.42] }).add(box(2.4, 1.8, 0.1, 0.02), "#3c2b4d", { at: [1.8, 1.5, 0.42] });
  for (let i = 0; i < 10; i++) dhaba.add(box(0.8, 0.07, 2.2, 0.02), i % 2 ? C.white : C.orange, { at: [-3.6 + i * 0.8, 2.62, 1.45], rot: [0.18, 0, 0] });
  dhaba.pair(cyl(0.06, 0.06, 2.4, 8), C.woodDark, { at: [3.8, 1.2, 2.45] });
  for (const x of [-2.4, 2.2]) {
    dhaba.add(box(1.7, 0.1, 0.9, 0.03), C.teal, { at: [x, 0.78, 3.1] }).add(cyl(0.07, 0.07, 0.78, 8), C.ink, { at: [x, 0.39, 3.1] });
    for (const dx of [-1.15, 1.15]) dhaba.add(cyl(0.22, 0.2, 0.46, 12), C.red, { at: [x + dx, 0.23, 3.1] });
  }
  const stall = model("stall").add(box(2.2, 0.9, 1.1, 0.05), C.teal, { at: [0, 0.75, 0] }).add(box(2.4, 0.1, 1.3, 0.03), C.marigold, { at: [0, 1.24, 0] });
  for (let i = 0; i < 6; i++) stall.add(box(0.44, 0.06, 1.8, 0.02), i % 2 ? C.white : C.red, { at: [-1.1 + i * 0.44, 2.45, 0], rot: [0.12, 0, 0] });
  stall.pair(cyl(0.04, 0.04, 1.3, 8), C.woodDark, { at: [1.05, 1.85, 0.5] }).pair(cyl(0.04, 0.04, 1.3, 8), C.woodDark, { at: [1.05, 1.85, -0.5] });
  stall.add(cyl(0.2, 0.24, 0.34, 14), C.steel, { at: [-0.5, 1.45, 0], surface: "matte" }).add(cyl(0.13, 0.1, 0.2, 10), C.orange, { at: [0.3, 1.38, 0.1] }).add(cyl(0.13, 0.1, 0.2, 10), C.orange, { at: [0.6, 1.38, -0.1] });
  stall.pair(cyl(0.3, 0.3, 0.1, 16), C.woodDark, { at: [1.0, 0.3, 0.6], rot: [Math.PI / 2, 0, 0] });
  return out;
}

/* ---------- export ---------- */

async function write(file, models) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene(file);
  const materials = {};
  let triangles = 0;
  for (const model of models) {
    for (const [surface, geometries] of Object.entries(model.parts)) {
      const g = mergeGeometries(geometries);
      const { roughness, metalness, alpha } = SURFACES[surface];
      materials[surface] ??= doc.createMaterial(surface).setRoughnessFactor(roughness).setMetallicFactor(metalness).setBaseColorFactor([1, 1, 1, alpha ?? 1]).setAlphaMode(alpha ? "BLEND" : "OPAQUE");
      const attr = (name) => doc.createAccessor().setType("VEC3").setArray(new Float32Array(g.attributes[name].array)).setBuffer(buffer);
      const prim = doc.createPrimitive().setAttribute("POSITION", attr("position")).setAttribute("NORMAL", attr("normal")).setAttribute("COLOR_0", attr("color")).setMaterial(materials[surface]);
      const only = Object.keys(model.parts).length === 1;
      const name = only ? model.name : `${model.name}:${surface}`;
      scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
      triangles += g.attributes.position.count / 3;
    }
  }
  await MeshoptEncoder.ready;
  await doc.transform(dedup({ keepUniqueNames: true }), weld(), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  const path = new URL(file, OUT);
  await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder }).write(process.platform === "win32" ? decodeURI(path.pathname.slice(1)) : decodeURI(path.pathname), doc);
  console.log(`${file.padEnd(14)} ${models.length} models  ${triangles} triangles  ${(statSync(path).size / 1024).toFixed(1)} KB`);
}

mkdirSync(OUT, { recursive: true });
await write("auto.glb", auto());
await write("jellies.glb", jellies());
await write("hazards.glb", hazards());
await write("roadside.glb", roadside());
