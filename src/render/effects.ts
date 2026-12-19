import * as THREE from 'three';
import type { GeoLib } from './util';

const POINT_VERT = /* glsl */ `
attribute float aSize;
attribute float aAlpha;
attribute vec3 aColor;
varying float vAlpha;
varying vec3 vColor;
void main() {
  vAlpha = aAlpha;
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * (420.0 / max(0.1, -mv.z));
  gl_Position = projectionMatrix * mv;
}
`;

const POINT_FRAG = /* glsl */ `
varying float vAlpha;
varying vec3 vColor;
uniform float uSoft;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float a = smoothstep(0.5, uSoft, d) * vAlpha;
  if (a < 0.012) discard;
  gl_FragColor = vec4(vColor, a);
}
`;

function makePointMaterial(soft: number, additive: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: POINT_VERT,
    fragmentShader: POINT_FRAG,
    uniforms: { uSoft: { value: soft } },
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

export interface EmitOpts {
  count?: number;
  colors?: (string | THREE.Color)[];
  speed?: number;
  spread?: number;
  up?: number;
  gravity?: number;
  life?: number;
  size?: number;
  radius?: number;
  drag?: number;
  soft?: number;
}

/** Pooled burst particles: hearts, confetti, stars, sparkles, crumbs. */
export class ParticlePool {
  readonly points: THREE.Points;
  private cap: number;
  private geo: THREE.BufferGeometry;
  private material: THREE.ShaderMaterial;
  private pos: Float32Array;
  private vel: Float32Array;
  private col: Float32Array;
  private size: Float32Array;
  private baseSize: Float32Array;
  private alpha: Float32Array;
  private life: Float32Array;
  private maxLife: Float32Array;
  private grav: Float32Array;
  private drag: Float32Array;
  private cursor = 0;
  private tmp = new THREE.Color();

  constructor(scene: THREE.Object3D, capacity = 420) {
    this.cap = capacity;
    this.pos = new Float32Array(capacity * 3);
    this.vel = new Float32Array(capacity * 3);
    this.col = new Float32Array(capacity * 3);
    this.size = new Float32Array(capacity);
    this.baseSize = new Float32Array(capacity);
    this.alpha = new Float32Array(capacity);
    this.life = new Float32Array(capacity);
    this.maxLife = new Float32Array(capacity);
    this.grav = new Float32Array(capacity);
    this.drag = new Float32Array(capacity);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    this.geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    this.geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    this.material = makePointMaterial(0.08, true);
    this.points = new THREE.Points(this.geo, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 20;
    scene.add(this.points);
  }

  emit(x: number, y: number, z: number, o: EmitOpts = {}): void {
    const count = Math.round(o.count ?? 8);
    const colors = o.colors ?? ['#ffffff'];
    const speed = o.speed ?? 1.4;
    const spread = o.spread ?? 0.15;
    const up = o.up ?? 1.6;
    const gravity = o.gravity ?? -2.2;
    const life = o.life ?? 1.0;
    const size = o.size ?? 0.5;
    const radius = o.radius ?? 0.12;
    const drag = o.drag ?? 1.2;
    for (let i = 0; i < count; i++) {
      const idx = this.cursor;
      this.cursor = (this.cursor + 1) % this.cap;
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.random() * radius;
      this.pos[idx * 3] = x + Math.cos(ang) * rad;
      this.pos[idx * 3 + 1] = y + (Math.random() - 0.5) * rad;
      this.pos[idx * 3 + 2] = z + Math.sin(ang) * rad;
      const sp = speed * (0.35 + Math.random() * 0.85);
      this.vel[idx * 3] = Math.cos(ang) * sp * (0.6 + spread * 2);
      this.vel[idx * 3 + 1] = up * (0.55 + Math.random() * 0.7);
      this.vel[idx * 3 + 2] = Math.sin(ang) * sp * (0.6 + spread * 2);
      const c = colors[Math.floor(Math.random() * colors.length)];
      if (c instanceof THREE.Color) this.tmp.copy(c);
      else this.tmp.set(c);
      this.col[idx * 3] = this.tmp.r;
      this.col[idx * 3 + 1] = this.tmp.g;
      this.col[idx * 3 + 2] = this.tmp.b;
      const l = life * (0.7 + Math.random() * 0.6);
      this.life[idx] = l;
      this.maxLife[idx] = l;
      const bs = size * (0.65 + Math.random() * 0.7);
      this.baseSize[idx] = bs;
      this.size[idx] = bs;
      this.alpha[idx] = 1;
      this.grav[idx] = gravity;
      this.drag[idx] = drag;
    }
    this.points.visible = true;
  }

  update(dt: number): void {
    let any = false;
    for (let i = 0; i < this.cap; i++) {
      if (this.life[i] <= 0) {
        if (this.alpha[i] !== 0) {
          this.alpha[i] = 0;
          this.size[i] = 0;
        }
        continue;
      }
      any = true;
      this.life[i] -= dt;
      const k = Math.max(0, this.life[i] / this.maxLife[i]);
      const d = Math.exp(-this.drag[i] * dt);
      this.vel[i * 3] *= d;
      this.vel[i * 3 + 2] *= d;
      this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * d + this.grav[i] * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      if (this.pos[i * 3 + 1] < 0.02 && this.grav[i] < 0) {
        this.pos[i * 3 + 1] = 0.02;
        this.vel[i * 3 + 1] *= -0.35;
      }
      this.alpha[i] = Math.min(1, k * 2.2) * (0.55 + 0.45 * Math.sin(k * 9 + i));
      this.size[i] = this.baseSize[i] * (0.6 + 0.5 * Math.min(1, k * 2.5));
    }
    if (any || this.points.visible) {
      this.geo.attributes.position.needsUpdate = true;
      this.geo.attributes.aColor.needsUpdate = true;
      this.geo.attributes.aSize.needsUpdate = true;
      this.geo.attributes.aAlpha.needsUpdate = true;
    }
  }

  dispose(): void {
    this.points.removeFromParent();
    this.geo.dispose();
    this.material.dispose();
  }
}

export type DriftMode = 'rise' | 'fall' | 'swirl' | 'orbit';

export interface DriftConfig {
  count: number;
  mode: DriftMode;
  colors: string[];
  size: number;
  additive?: boolean;
  radius?: number;
  yMin?: number;
  yMax?: number;
  speed?: number;
  twinkle?: number;
  soft?: number;
  innerRadius?: number;
}

/** Ambient drifting particles: floating motes, snow, embers, stars. CPU-animated, cheap. */
export class DriftField {
  readonly points: THREE.Points;
  private geo: THREE.BufferGeometry;
  private material: THREE.ShaderMaterial;
  private pos: Float32Array;
  private base: Float32Array;
  private col: Float32Array;
  private size: Float32Array;
  private alpha: Float32Array;
  private seed: Float32Array;
  private cfg: Required<DriftConfig>;
  private count: number;

  constructor(parent: THREE.Object3D, cfg: DriftConfig) {
    this.cfg = {
      additive: true, radius: 24, yMin: 0.2, yMax: 9, speed: 0.5, twinkle: 0.6, soft: 0.15, innerRadius: 0,
      ...cfg,
    } as Required<DriftConfig>;
    this.count = cfg.count;
    const c = this.cfg;
    this.pos = new Float32Array(this.count * 3);
    this.base = new Float32Array(this.count * 3);
    this.col = new Float32Array(this.count * 3);
    this.size = new Float32Array(this.count);
    this.alpha = new Float32Array(this.count);
    this.seed = new Float32Array(this.count);
    const tmp = new THREE.Color();
    for (let i = 0; i < this.count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = c.innerRadius + Math.sqrt(Math.random()) * (c.radius - c.innerRadius);
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      const y = c.yMin + Math.random() * (c.yMax - c.yMin);
      this.base[i * 3] = x;
      this.base[i * 3 + 1] = y;
      this.base[i * 3 + 2] = z;
      this.pos.set([x, y, z], i * 3);
      tmp.set(c.colors[Math.floor(Math.random() * c.colors.length)]);
      this.col[i * 3] = tmp.r;
      this.col[i * 3 + 1] = tmp.g;
      this.col[i * 3 + 2] = tmp.b;
      this.size[i] = c.size * (0.55 + Math.random() * 0.9);
      this.alpha[i] = 1;
      this.seed[i] = Math.random() * 100;
    }
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    this.geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    this.geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    this.material = makePointMaterial(c.soft, !!c.additive);
    this.points = new THREE.Points(this.geo, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 10;
    parent.add(this.points);
  }

  update(dt: number, time: number): void {
    const c = this.cfg;
    const span = c.yMax - c.yMin;
    for (let i = 0; i < this.count; i++) {
      const s = this.seed[i];
      const ix = i * 3;
      if (c.mode === 'fall') {
        let y = this.pos[ix + 1] - c.speed * (0.6 + (s % 1) * 0.8) * dt;
        if (y < c.yMin) y += span;
        this.pos[ix] = this.base[ix] + Math.sin(time * 0.7 + s) * 0.8;
        this.pos[ix + 1] = y;
        this.pos[ix + 2] = this.base[ix + 2] + Math.cos(time * 0.5 + s * 1.3) * 0.8;
        this.alpha[i] = 0.55 + 0.35 * Math.sin(time * 1.5 + s);
      } else if (c.mode === 'rise') {
        let y = this.pos[ix + 1] + c.speed * (0.6 + (s % 1) * 0.8) * dt;
        if (y > c.yMax) y -= span;
        this.pos[ix] = this.base[ix] + Math.sin(time * 0.5 + s) * 0.6;
        this.pos[ix + 1] = y;
        this.pos[ix + 2] = this.base[ix + 2] + Math.cos(time * 0.4 + s) * 0.6;
        const k = (y - c.yMin) / span;
        this.alpha[i] = Math.sin(k * Math.PI) * (0.6 + 0.4 * Math.sin(time * 2 + s * 2));
      } else if (c.mode === 'swirl') {
        const ang = time * c.speed * 0.25 + s;
        const r = Math.sqrt(this.base[ix] ** 2 + this.base[ix + 2] ** 2);
        const y = c.yMin + ((this.base[ix + 1] - c.yMin + time * c.speed * 0.35) % span);
        this.pos[ix] = Math.cos(ang) * r;
        this.pos[ix + 1] = y;
        this.pos[ix + 2] = Math.sin(ang) * r;
        this.alpha[i] = 0.35 + 0.45 * Math.sin(time * c.twinkle * 2 + s * 3);
      } else {
        // orbit: slow rotation of base positions
        const ang = time * c.speed * 0.08 * (0.6 + (s % 1));
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        this.pos[ix] = this.base[ix] * ca - this.base[ix + 2] * sa;
        this.pos[ix + 1] = this.base[ix + 1];
        this.pos[ix + 2] = this.base[ix] * sa + this.base[ix + 2] * ca;
        this.alpha[i] = 0.5 + 0.5 * Math.sin(time * c.twinkle * 2 + s * 5);
      }
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.aAlpha.needsUpdate = true;
  }

  dispose(): void {
    this.points.removeFromParent();
    this.geo.dispose();
    this.material.dispose();
  }
}

/** Selectable pooled ground tiles used for placement previews and plot highlights. */
export interface GroundTile {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
}
