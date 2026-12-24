import { forkAt, forkSpread, type Course } from "@auto-chaos/game-core";
import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshStandardMaterial, Vector3 } from "three";
import type { RoadFrame } from "./frame";
import { ROAD_TEXTURE, roadTexture } from "./textures";

const SEGMENT = 24;
const SEGMENTS = 13;
const ROWS = 12;
const HALF = ROAD_TEXTURE.width / 2;

/** Same as the road, so the land can never cut through the tarmac on a hill. */
const GROUND_ROWS = ROWS;
/** Sideways strips of land. Separate vertices per strip give crisp field edges. */
/** The land is level this far out, which covers both branches of a fork. */
const FLAT = 23;
const STRIPS = [-128, -92, -62, -40, -FLAT, 0, FLAT, 40, 62, 92, 128];
const FIELDS = ["#86b552", "#9dbd58", "#f0c64a", "#6fa54b", "#c4966a", "#b3c25e", "#e3b84a", "#5f9a4e"].map((c) => new Color(c));
const VERGE = [new Color("#8cb653"), new Color("#94bc58")];
const ASPHALT = new Color("#ffffff");
const DIRT = new Color("#ffc08a");

const ease = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Height of the land beside the road. Flat near the tarmac, rolling further out. */
export const landHeight = (s: number, offset: number) =>
  -0.06 + ease(FLAT, 62, Math.abs(offset)) * (2.6 * Math.sin(s / 41 + offset / 27) + 1.9 * Math.sin(s / 23 - offset / 33) + Math.abs(offset) * 0.045);

class Segment {
  readonly group = new Group();
  private readonly road: BufferGeometry;
  private readonly ground: BufferGeometry;
  private readonly roadMesh: Mesh;
  index = -999;

  constructor(roadMaterial: MeshStandardMaterial, groundMaterial: MeshStandardMaterial) {
    // Two ribbons of two columns. On the plain road they meet in the middle, at a fork they part.
    this.road = grid(2, 2, ROWS, true);
    this.ground = grid(STRIPS.length - 1, 2, GROUND_ROWS, false);
    this.roadMesh = new Mesh(this.road, roadMaterial);
    const groundMesh = new Mesh(this.ground, groundMaterial);
    this.roadMesh.receiveShadow = groundMesh.receiveShadow = true;
    // The points are already in world space, so there is nothing to move.
    this.group.matrixAutoUpdate = this.roadMesh.matrixAutoUpdate = groundMesh.matrixAutoUpdate = false;
    this.group.add(this.roadMesh, groundMesh);
  }

  build(index: number, course: Course, frame: RoadFrame) {
    this.index = index;
    const p = new Vector3();
    const c = new Color();
    const s0 = index * SEGMENT;

    const pos = this.road.attributes.position as BufferAttribute;
    const uv = this.road.attributes.uv as BufferAttribute;
    const col = this.road.attributes.color as BufferAttribute;
    let v = 0;
    for (const side of [-1, 1]) {
      for (let r = 0; r <= ROWS; r++) {
        const s = s0 + (r / ROWS) * SEGMENT;
        const fork = forkAt(course, s);
        const spread = fork ? forkSpread(fork, s) : 0;
        const risky = fork && (fork.risky === "left" ? -1 : 1) === side;
        const centre = side * spread;
        const inner = side < 0 ? Math.min(centre + HALF, 0) : Math.max(centre - HALF, 0);
        const edges = side < 0 ? [centre - HALF, inner] : [inner, centre + HALF];
        c.copy(ASPHALT).lerp(DIRT, risky ? ease(1.5, 7, spread) : 0);
        for (const edge of edges) {
          frame.point(s, edge, 0, p);
          pos.setXYZ(v, p.x, p.y, p.z);
          uv.setXY(v, (edge - centre + HALF) / (HALF * 2), s / ROAD_TEXTURE.length);
          col.setXYZ(v, c.r, c.g, c.b);
          v++;
        }
      }
    }
    pos.needsUpdate = uv.needsUpdate = col.needsUpdate = true;
    this.road.computeVertexNormals();
    this.road.computeBoundingSphere();

    const gp = this.ground.attributes.position as BufferAttribute;
    const gc = this.ground.attributes.color as BufferAttribute;
    v = 0;
    for (let i = 0; i < STRIPS.length - 1; i++) {
      const verge = STRIPS[i] === 0 || STRIPS[i + 1] === 0;
      const block = Math.floor(index / 2);
      c.copy(verge ? VERGE[index & 1]! : FIELDS[Math.floor(hash(block, i) * FIELDS.length)]!);
      for (let r = 0; r <= GROUND_ROWS; r++) {
        const s = s0 + (r / GROUND_ROWS) * SEGMENT;
        for (const edge of [STRIPS[i]!, STRIPS[i + 1]!]) {
          frame.point(s, edge, landHeight(s, edge), p);
          gp.setXYZ(v, p.x, p.y, p.z);
          gc.setXYZ(v, c.r, c.g, c.b);
          v++;
        }
      }
    }
    gp.needsUpdate = gc.needsUpdate = true;
    this.ground.computeVertexNormals();
    this.ground.computeBoundingSphere();
  }

  dispose() {
    this.road.dispose();
    this.ground.dispose();
  }
}

function grid(strips: number, columns: number, rows: number, uv: boolean): BufferGeometry {
  const vertices = strips * columns * (rows + 1);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(vertices * 3), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(vertices * 3), 3));
  if (uv) g.setAttribute("uv", new BufferAttribute(new Float32Array(vertices * 2), 2));
  const index: number[] = [];
  for (let k = 0; k < strips; k++) {
    for (let r = 0; r < rows; r++) {
      const a = k * columns * (rows + 1) + r * columns;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  g.setIndex(index);
  return g;
}

/** Road and land. A fixed ring of segments is recycled ahead of the auto, nothing is created mid-run. */
export class RoadSystem {
  readonly group = new Group();
  private readonly texture = roadTexture();
  private readonly roadMaterial = new MeshStandardMaterial({ map: this.texture, vertexColors: true, roughness: 0.92, envMapIntensity: 0.4 });
  private readonly groundMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.4 });
  private readonly segments = Array.from({ length: SEGMENTS }, () => new Segment(this.roadMaterial, this.groundMaterial));

  constructor(private readonly course: Course, private readonly frame: RoadFrame) {
    this.segments.forEach((s) => this.group.add(s.group));
    this.update(0);
  }

  update(s: number) {
    const first = Math.floor(s / SEGMENT) - 1;
    for (let index = first; index < first + SEGMENTS; index++) {
      const segment = this.segments[((index % SEGMENTS) + SEGMENTS) % SEGMENTS]!;
      if (segment.index !== index) segment.build(index, this.course, this.frame);
    }
  }

  dispose() {
    this.segments.forEach((s) => s.dispose());
    this.roadMaterial.dispose();
    this.groundMaterial.dispose();
    this.texture.dispose();
  }
}
