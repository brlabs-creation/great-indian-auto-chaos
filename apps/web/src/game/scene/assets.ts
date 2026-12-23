import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import { BufferAttribute, BufferGeometry, Group, InstancedMesh, Mesh, MeshStandardMaterial, type Color, type Matrix4, type Object3D } from "three";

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

export function useModelLibrary(): ModelLibrary {
  const files = useGLTF(Object.values(MODEL_FILES), false, true);
  return useMemo(() => new ModelLibrary(files.map((f) => f.scene)), [files]);
}

/** A fixed-size pool of one model, drawn in one call per surface. Call begin(), put() many times, then end(). */
export class Pool {
  readonly group = new Group();
  private readonly meshes: InstancedMesh[];
  private count = 0;
  private near = 0;

  constructor(parts: ModelPart[], readonly capacity: number, options: { shadow?: boolean; material?: MeshStandardMaterial } = {}) {
    this.meshes = parts.map(({ geometry, surface }) => {
      const mesh = new InstancedMesh(geometry, options.material ?? SURFACES[surface], capacity);
      mesh.castShadow = options.shadow ?? true;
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

  begin() {
    this.count = this.near = 0;
  }

  /** Put items in road order. `near` marks the ones close enough to cast a visible shadow. */
  put(matrix: Matrix4, color?: Color, near = true): boolean {
    if (this.count >= this.capacity) return false;
    for (const mesh of this.meshes) {
      mesh.setMatrixAt(this.count, matrix);
      if (color) mesh.setColorAt(this.count, color);
    }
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
