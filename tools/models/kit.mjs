import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/** Colours, surfaces and shapes shared by every model builder. */
export const C = {
  pink: "#ff3d8b", pinkDeep: "#d81b6c", pinkLight: "#ff7fb2", cream: "#fff1d6", marigold: "#ffb21a", orange: "#ff7a2f",
  teal: "#12b5a6", tealDeep: "#0b7f7c", ink: "#241547", tyre: "#2b2438", steel: "#b9bfd0", white: "#ffffff", red: "#e8363d",
  wood: "#a9683a", woodDark: "#74452a", leaf: "#4fae3f", leafLight: "#86cf4d", leafDark: "#2f8748", straw: "#f0c552",
  stone: "#b7a894", stoneDark: "#8f8172", wall: "#ffe2b0", wallBlue: "#8fd3e8", wallPink: "#ffb3a7", concrete: "#d8d0c4", glass: "#bfeaff",
};

/* ---------- small modelling kit ---------- */

export const SURFACES = {
  matte: { roughness: 0.82, metalness: 0 },
  gloss: { roughness: 0.28, metalness: 0.05 },
  glass: { roughness: 0.08, metalness: 0, alpha: 0.35 },
};

export class Model {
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

export const box = (w, h, d, r = 0.05) => (r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d));
export const cyl = (r1, r2, h, n = 16) => new THREE.CylinderGeometry(r1, r2, h, n);
export const ball = (r, d = 14) => new THREE.SphereGeometry(r, d, Math.ceil(d * 0.7));
export const lump = (r, detail = 1) => new THREE.IcosahedronGeometry(r, detail);
export const rod = (a, b, r = 0.03, n = 8) => new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b)), 1, r, n);
export const tube = (points, r = 0.03, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), n, r, 8);
/** Extrudes a side profile given as [z, y] points across the width, with soft edges. */
export const slab = (points, width, bevel = 0.05, curve = false) => {
  const shape = new THREE.Shape();
  const v = points.map(([z, y]) => new THREE.Vector2(-z, y));
  if (curve) shape.splineThru([...v, v[0]]);
  else shape.setFromPoints(v);
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  g.rotateY(Math.PI / 2);
  return g;
};
export const blobShape = (radius, seed, wobble = 0.16, n = 22) => {
  const shape = new THREE.Shape();
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const r = radius * (1 + wobble * Math.sin(a * 3 + seed) + wobble * 0.6 * Math.sin(a * 5 + seed * 2.3));
    return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  });
  shape.setFromPoints(pts);
  return shape;
};
export const flatBlob = (radius, seed, wobble) => new THREE.ShapeGeometry(blobShape(radius, seed, wobble)).rotateX(-Math.PI / 2);
export const flower = (m, at, size, petals, core, rotY = 0) => {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    m.add(cyl(size * 0.36, size * 0.36, 0.03, 12), petals, { at: [at[0] + Math.cos(a) * size * 0.5, at[1] + Math.sin(a) * size * 0.5, at[2]], rot: [Math.PI / 2, rotY, 0] });
  }
  m.add(cyl(size * 0.32, size * 0.32, 0.05, 14), core, { at, rot: [Math.PI / 2, rotY, 0] });
};


/* ---------- cheaper shapes for things that stand beside the road ---------- */

export const make = (name) => new Model(name);
/** A plain box: 12 triangles. */
export const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
/** A box with one bevel. */
export const soft = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 1, r);
/** A side profile given as [z, y] points, extruded across X without a bevel. */
export const prism = (points, width) => {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(-z, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -width / 2).rotateY(Math.PI / 2);
};
/** Gabled roof with its ridge along X. The origin is in the middle of its underside. */
export const gable = (w, h, d) => prism([[-d / 2, 0], [d / 2, 0], [0, h]], w);
/** Roof that slopes to all four sides. */
export const hip = (w, h, d, top = 0.35) => new THREE.CylinderGeometry(top * Math.SQRT1_2, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).scale(w, h, d).translate(0, h / 2, 0);
export const dome = (r, n = 14) => new THREE.SphereGeometry(r, n, Math.ceil(n / 2.6), 0, Math.PI * 2, 0, Math.PI / 2);
/** A square beam between two points. */
export const strut = (a, b, t = 0.1) => {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const g = new THREE.BoxGeometry(t, t, from.distanceTo(to));
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), to.clone().sub(from).normalize()));
  return g.translate(...from.add(to).multiplyScalar(0.5).toArray());
};
/** A leaf along +Z that rises, droops and gets narrow at both ends. */
export const leaf = (length, width, up, droop) => {
  const g = new THREE.BoxGeometry(width, 0.03, length, 1, 1, 4).translate(0, 0, length / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getZ(i) / length;
    p.setXYZ(i, p.getX(i) * (0.25 + Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)) * 0.85), p.getY(i) + up * t - droop * t * t, p.getZ(i) * (1 - 0.12 * t));
  }
  g.computeVertexNormals();
  return g;
};
/** Boat body along Z with raised, pointed ends. */
export const hull = (length, width, height, rise = 0.6) => {
  const g = new THREE.BoxGeometry(width, height, length, 2, 1, 8).translate(0, height / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = Math.abs(p.getZ(i)) / (length / 2);
    const low = p.getY(i) < height / 2;
    p.setXYZ(i, p.getX(i) * Math.sqrt(Math.max(0.01, 1 - t * t * 0.96)) * (low ? 0.6 : 1), p.getY(i) + t * t * rise, p.getZ(i) * (low ? 0.9 : 1));
  }
  return g;
};
/** A wall panel with an arched opening, facing +Z, standing on the ground. */
export const archWall = (w, h, d, holeW, holeH) => {
  const shape = new THREE.Shape([[-w / 2, 0], [-holeW / 2, 0], [-holeW / 2, holeH - holeW / 2]].map(([x, y]) => new THREE.Vector2(x, y)));
  shape.absarc(0, holeH - holeW / 2, holeW / 2, Math.PI, 0, true);
  for (const [x, y] of [[holeW / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]]) shape.lineTo(x, y);
  return new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -d / 2);
};

/** Builds a group of parts and places it as one. */
export function group(m, { at = [0, 0, 0], yaw = 0, scale = 1 }, build) {
  const part = new Model("part");
  build(part);
  const move = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3().setScalar(scale));
  for (const [surface, list] of Object.entries(part.parts)) for (const g of list) (m.parts[surface] ??= []).push(g.applyMatrix4(move));
  return m;
}

/** Squeezes a finished model a little, to fit the space the game keeps for it. */
export function fit(m, x, y, z) {
  for (const list of Object.values(m.parts)) for (const g of list) g.scale(x, y, z);
  return m;
}

/** A small jelly person, facing +Z, standing at the origin. */
export function person(m, at, color, { wave = false, yaw = 0, scale = 1 } = {}) {
  return group(m, { at, yaw, scale }, (p) => {
    p.add(ball(0.34, 9), color, { at: [0, 0.4, 0], scale: [1, 1.2, 1] });
    p.pair(lump(0.075, 1), C.white, { at: [0.12, 0.52, 0.28] }).pair(lump(0.04, 0), C.ink, { at: [0.12, 0.52, 0.35] });
    p.add(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 6, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), C.ink, { at: [0, 0.41, 0.33] });
    p.add(strut([0.28, 0.42, 0], wave ? [0.52, 0.86, 0.05] : [0.44, 0.24, 0.12], 0.09), color).add(strut([-0.28, 0.42, 0], [-0.44, 0.24, 0.12], 0.09), color);
  });
}

export const wheels = (m, x, zs, r, hub = C.cream) => {
  for (const z of zs) m.pair(cyl(r, r, 0.24, 14), C.tyre, { at: [x, r, z], rot: [0, 0, Math.PI / 2] }).pair(cyl(r * 0.5, r * 0.5, 0.28, 8), hub, { at: [x, r, z], rot: [0, 0, Math.PI / 2] });
};
export const awning = (m, w, y, z, colors, { depth = 1.5, tilt = 0.22, n = 8 } = {}) => {
  for (let i = 0; i < n; i++) m.add(bx(w / n, 0.07, depth), colors[i % colors.length], { at: [-w / 2 + (w / n) * (i + 0.5), y, z], rot: [tilt, 0, 0] });
};
/** Dark window in a coloured frame, on a wall that faces +Z. */
export const pane = (m, x, y, z, w = 0.8, h = 0.95, frame = C.white, glass = "#29425f") => m.add(bx(w, h, 0.1), frame, { at: [x, y, z] }).add(bx(w * 0.72, h * 0.76, 0.14), glass, { at: [x, y, z] });
/** Dark arched opening on a wall that faces +Z. `y` is its floor. */
export const niche = (m, x, y, z, w, h, color = "#4a2f3f") => m.add(bx(w, h - w / 2, 0.12), color, { at: [x, y + (h - w / 2) / 2, z] }).add(cyl(w / 2, w / 2, 0.12, 12), color, { at: [x, y + h - w / 2, z], rot: [Math.PI / 2, 0, 0] });

/** A four-legged animal facing -Z. */
export function animal(m, { at = [0, 0, 0], yaw = 0, scale = 1 } = {}, o) {
  return group(m, { at, yaw, scale }, (p) => {
    const { coat, dark = C.ink, legs = 0.75, girth = 0.42, length = 1.5, neck = [0.35, 0.35], face = coat, horns, hump = 0, long = false, patch } = o;
    const back = legs + girth;
    p.add(ball(1, 8), coat, { at: [0, back, 0], scale: [girth, girth * 1.05, length / 2] });
    if (hump) p.add(ball(1, 6), coat, { at: [0, back + girth * 0.75, 0.05], scale: [girth * 0.6, hump, length * 0.24] });
    if (patch) p.add(ball(1, 6), patch, { at: [girth * 0.35, back + 0.08, 0.2], scale: [girth * 0.75, girth * 0.8, length * 0.2] }).add(ball(1, 6), patch, { at: [-girth * 0.4, back + 0.02, -0.25], scale: [girth * 0.7, girth * 0.7, length * 0.16] });
    if (long) p.add(cyl(girth * 1.03, girth * 0.88, legs + girth * 0.55, 9), dark, { at: [0, legs * 0.68, 0], scale: [1, 1, (length / 2 / girth) * 0.95] });
    for (const z of [-length * 0.3, length * 0.32]) p.pair(cyl(0.085, 0.07, legs + 0.1, 5), long ? dark : coat, { at: [girth * 0.55, legs / 2, z] }).pair(bx(0.18, 0.1, 0.18), dark, { at: [girth * 0.55, 0.05, z] });
    const head = [0, back + neck[0], -length / 2 - neck[1]];
    p.add(strut([0, back, -length * 0.36], head, girth * 0.62), coat);
    p.add(soft(0.3, 0.3, 0.5, 0.09), face, { at: [0, head[1] + 0.05, head[2] - 0.12], rot: [0.25, 0, 0] }).add(bx(0.24, 0.17, 0.16), o.nose ?? "#e9b9a8", { at: [0, head[1] - 0.05, head[2] - 0.36] });
    p.pair(lump(0.05, 0), C.ink, { at: [0.155, head[1] + 0.12, head[2] - 0.2] }).pair(bx(0.24, 0.05, 0.12), coat, { at: [0.24, head[1] + 0.13, head[2] + 0.06], rot: [0, 0, -0.35] });
    if (horns) p.pair(strut([0.1, head[1] + 0.18, head[2]], [0.3, head[1] + 0.3, head[2] - 0.04], 0.075), horns, { at: [0, 0, 0] }).pair(strut([0.29, head[1] + 0.28, head[2] - 0.04], [0.27, head[1] + 0.5, head[2] - 0.1], 0.055), horns, { at: [0, 0, 0] });
    p.add(strut([0, back + 0.1, length * 0.48], [0.06, legs * 0.65, length * 0.56], 0.05), coat).add(lump(0.08, 0), dark, { at: [0.06, legs * 0.62, length * 0.56] });
    o.extra?.(p, back);
  });
}
export const CAMEL = { coat: "#cf9550", dark: "#8d5d2c", legs: 1.05, girth: 0.4, length: 1.35, neck: [0.75, 0.42], hump: 0.42 };
/** Bright saddle cloth for a working animal. */
export const cloth = (a, b) => (p, back) => p.add(bx(0.9, 0.42, 0.62), a, { at: [0, back + 0.06, 0.05] }).add(bx(0.93, 0.12, 0.66), b, { at: [0, back - 0.12, 0.05] });
