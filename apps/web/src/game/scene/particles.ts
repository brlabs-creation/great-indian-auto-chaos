import { BoxGeometry, Color, IcosahedronGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3, Euler, type BufferGeometry } from "three";

type Particle = { pos: Vector3; vel: Vector3; spin: number; size: number; life: number; max: number; gravity: number; floor: number };

export type Burst = {
  count: number;
  colors: readonly string[];
  speed: number;
  up: number;
  size: number;
  life: number;
  gravity?: number;
  /** Starting velocity shared by the whole burst, for example the auto's own speed. */
  carry?: Vector3;
};

const palette = new Map<string, Color>();
const colorOf = (hex: string) => {
  let c = palette.get(hex);
  if (!c) palette.set(hex, (c = new Color(hex)));
  return c;
};

/** A fixed ring of particles drawn in one call. The oldest one is reused when the ring is full. */
class Emitter {
  readonly mesh: InstancedMesh<BufferGeometry, MeshBasicMaterial>;
  private readonly items: Particle[];
  private next = 0;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly e = new Euler();
  private readonly scale = new Vector3();

  constructor(geometry: BufferGeometry, capacity: number) {
    this.mesh = new InstancedMesh(geometry, new MeshBasicMaterial({ toneMapped: false }), capacity);
    this.mesh.frustumCulled = false;
    this.items = Array.from({ length: capacity }, () => ({ pos: new Vector3(), vel: new Vector3(), spin: 0, size: 0, life: 0, max: 1, gravity: 0, floor: -99 }));
    for (let i = 0; i < capacity; i++) this.mesh.setColorAt(i, colorOf("#ffffff"));
  }

  burst(at: Vector3, floor: number, b: Burst) {
    for (let i = 0; i < b.count; i++) {
      const index = this.next;
      this.next = (this.next + 1) % this.items.length;
      const p = this.items[index]!;
      const angle = Math.random() * Math.PI * 2;
      const speed = b.speed * (0.4 + Math.random() * 0.8);
      p.pos.copy(at);
      p.vel.set(Math.cos(angle) * speed, b.up * (0.5 + Math.random() * 0.8), Math.sin(angle) * speed);
      if (b.carry) p.vel.add(b.carry);
      p.spin = Math.random() * 12 - 6;
      p.size = b.size * (0.6 + Math.random() * 0.8);
      p.life = p.max = b.life * (0.7 + Math.random() * 0.6);
      p.gravity = b.gravity ?? 14;
      p.floor = floor;
      this.mesh.setColorAt(index, colorOf(b.colors[i % b.colors.length]!));
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt: number) {
    let alive = false;
    this.items.forEach((p, i) => {
      if (p.life > 0) {
        alive = true;
        p.life -= dt;
        p.vel.y -= p.gravity * dt;
        p.pos.addScaledVector(p.vel, dt);
        if (p.pos.y < p.floor) {
          p.pos.y = p.floor;
          p.vel.set(p.vel.x * 0.6, Math.abs(p.vel.y) * 0.35, p.vel.z * 0.6);
        }
      }
      const t = Math.max(0, p.life / p.max);
      this.e.set(p.spin * t, p.spin * t * 1.3, 0);
      this.m.compose(p.pos, this.q.setFromEuler(this.e), this.scale.setScalar(p.size * Math.min(1, t * 2.2)));
      this.mesh.setMatrixAt(i, this.m);
    });
    this.mesh.visible = alive;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}

export class Particles {
  readonly blobs = new Emitter(new IcosahedronGeometry(1, 1), 220);
  readonly planks = new Emitter(new BoxGeometry(2.6, 0.5, 0.22), 90);

  update(dt: number) {
    this.blobs.update(dt);
    this.planks.update(dt);
  }

  dispose() {
    this.blobs.dispose();
    this.planks.dispose();
  }
}
