import { BufferAttribute, BufferGeometry, Group, InstancedMesh, Mesh, MeshStandardMaterial, type Color, type Matrix4, type Object3D } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const MODEL_FILES = {
  auto: "/assets/models/auto.glb",
  jellies: "/assets/models/jellies.glb",
  hazards: "/assets/models/hazards.glb",
  roadside: "/assets/models/roadside.glb",
} as const;

export type Surface = "matte" | "gloss" | "glass";
export type ModelPart = { surface: Surface; geometry: BufferGeometry };

/** One material per surface type, shared by the whole scene to keep state changes low. */
export const SURFACES: Record<Surface, MeshStandardMaterial> = {
  matte: new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.55 }),
  gloss: new MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.02, envMapIntensity: 0.9 }),
  glass: new MeshStandardMaterial({ vertexColors: true, roughness: 0.08, transparent: true, opacity: 0.32, depthWrite: false }),
};

/**
 * Pools need materials of their own. A material that is used for both pooled and single meshes, or with and without a tint,
 * makes Three.js look up its shader again at every switch, which cost more than drawing.
 */
const POOLED = { plain: new Map<MeshStandardMaterial, MeshStandardMaterial>(), tinted: new Map<MeshStandardMaterial, MeshStandardMaterial>() };
function pooled(material: MeshStandardMaterial, kind: keyof typeof POOLED): MeshStandardMaterial {
  let own = POOLED[kind].get(material);
  if (!own) POOLED[kind].set(material, (own = material.clone()));
  return own;
}

/** Unpacks compressed vertex data and applies the node transform, so the result can be instanced freely. */
function bake(mesh: Mesh): BufferGeometry {
  const out = new BufferGeometry();
  for (const [name, attribute] of Object.entries(mesh.geometry.attributes)) {
    const data = new Float32Array(attribute.count * 3);
    for (let i = 0; i < attribute.count; i++) {
      data[i * 3] = attribute.getX(i);
      data[i * 3 + 1] = attribute.getY(i);
      data[i * 3 + 2] = attribute.getZ(i);
    }
    out.setAttribute(name, new BufferAttribute(data, 3));
  }
  out.setIndex(mesh.geometry.index);
  mesh.updateWorldMatrix(true, false);
  const { position, color } = out.attributes;
  if (!position || !color) throw new Error(`Model "${mesh.name}" is missing vertex data`);
  position.applyMatrix4(mesh.matrixWorld);
  out.normalizeNormals();
  out.computeBoundingSphere();
  return out;
}

export class ModelLibrary {
  private readonly models = new Map<string, ModelPart[]>();
  private readonly pairs = new Map<number, BufferGeometry>();

  constructor(scenes: Object3D[]) {
    for (const scene of scenes) {
      scene.traverse((node) => {
        if (!(node instanceof Mesh)) return;
        const source = Array.isArray(node.material) ? node.material[0] : node.material;
        // GLTFLoader cleans ":" out of node names. The original name is kept in userData.
        const name = String(node.userData.name ?? node.name).split(":")[0]!;
        const surface = (source?.name in SURFACES ? source.name : "matte") as Surface;
        const parts = this.models.get(name) ?? [];
        parts.push({ surface, geometry: bake(node) });
        this.models.set(name, parts);
      });
    }
  }

  parts(name: string): ModelPart[] {
    const parts = this.models.get(name);
    if (!parts) throw new Error(`Missing model "${name}". Known models: ${[...this.models.keys()].join(", ")}`);
    return parts;
  }

  geometry(name: string): BufferGeometry {
    return this.parts(name)[0]!.geometry;
  }

  /** Both eyes with their pupils as one shape, so a whole face takes two draw calls. */
  eyes(gap: number): BufferGeometry {
    let eyes = this.pairs.get(gap);
    if (!eyes) {
      const piece = (name: string, x: number, z: number) => this.geometry(name).clone().translate(x, 0, z);
      eyes = mergeGeometries([-1, 1].flatMap((side) => [piece("eye", side * gap, 0), piece("pupil", side * (gap - 0.012), 0.035)]));
      this.pairs.set(gap, eyes);
    }
    return eyes;
  }

  letGo() {
    for (const parts of this.models.values()) for (const { geometry } of parts) geometry.dispose();
    for (const eyes of this.pairs.values()) eyes.dispose();
  }

  group(name: string, shadow = true): Group {
    const group = new Group();
    for (const { surface, geometry } of this.parts(name)) {
      const mesh = new Mesh(geometry, SURFACES[surface]);
      mesh.castShadow = shadow && surface !== "glass";
      mesh.receiveShadow = surface !== "glass";
      group.add(mesh);
    }
    return group;
  }
}

let library: Promise<ModelLibrary> | null = null;

/** Loads every model once per page. `onLoaded` is told after each file. */
export function loadModels(onLoaded: (name: keyof typeof MODEL_FILES) => void): Promise<ModelLibrary> {
  return (library ??= (async () => {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const names = Object.keys(MODEL_FILES) as (keyof typeof MODEL_FILES)[];
    const files = await Promise.all(
      names.map(async (name) => {
        const file = await loader.loadAsync(MODEL_FILES[name]);
        onLoaded(name);
        return file.scene;
      }),
    );
    return new ModelLibrary(files);
  })());
}

/**
 * Models and materials live as long as the page, but each renderer that used them listens to them, and would stay in memory
 * together with its whole screen. Telling them "dispose" makes the renderers let go. The next one uploads them again.
 */
export function letGo(): void {
  for (const m of [...Object.values(SURFACES), ...POOLED.plain.values(), ...POOLED.tinted.values()]) m.dispose();
  void library?.then((models) => models.letGo());
}

/** A fixed-size pool of one model, drawn in one call per surface. Call begin(), put() many times, then end(). */
export class Pool {
  readonly group = new Group();
  private readonly meshes: InstancedMesh[];
  private readonly shadow: boolean;
  private readonly base: MeshStandardMaterial[];
  private count = 0;
  private near = 0;

  constructor(parts: ModelPart[], readonly capacity: number, options: { shadow?: boolean; material?: MeshStandardMaterial } = {}) {
    this.shadow = options.shadow ?? true;
    this.group.matrixAutoUpdate = false;
    this.base = parts.map(({ surface }) => options.material ?? SURFACES[surface]);
    this.meshes = parts.map(({ geometry }, i) => {
      const mesh = new InstancedMesh(geometry, options.material ?? pooled(this.base[i]!, "plain"), capacity);
      mesh.matrixAutoUpdate = false;
      mesh.castShadow = this.shadow;
      mesh.receiveShadow = true;
      // Instances are spread along the road, so one bounding sphere cannot describe them.
      mesh.frustumCulled = false;
      mesh.count = 0;
      // The shadow map only covers the road near the auto, so far instances skip the shadow pass.
      mesh.onBeforeShadow = () => void (mesh.count = this.near);
      mesh.onAfterShadow = () => void (mesh.count = this.count);
      this.group.add(mesh);
      return mesh;
    });
  }

  castShadows(on: boolean) {
    for (const mesh of this.meshes) mesh.castShadow = on && this.shadow;
  }

  begin() {
    this.count = this.near = 0;
  }

  /** Put items in road order. `near` marks the ones close enough to cast a visible shadow. */
  put(matrix: Matrix4, color?: Color, near = true): boolean {
    if (this.count >= this.capacity) return false;
    this.meshes.forEach((mesh, i) => {
      mesh.setMatrixAt(this.count, matrix);
      if (!color) return;
      if (!mesh.instanceColor) mesh.material = pooled(this.base[i]!, "tinted");
      mesh.setColorAt(this.count, color);
    });
    this.count++;
    if (near) this.near = this.count;
    return true;
  }

  end() {
    for (const mesh of this.meshes) {
      mesh.count = this.count;
      mesh.visible = this.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  dispose() {
    for (const mesh of this.meshes) mesh.dispose();
  }
}
