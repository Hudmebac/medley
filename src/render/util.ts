import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GRID_CELL, GRID_SIZE } from '../core/constants';

/** World-space half extent of the build grid (24x24 area -> 12). */
export const HALF_EXTENT = (GRID_SIZE * GRID_CELL) / 2;
export const WORLD_SIZE = GRID_SIZE * GRID_CELL;

export function cellCenterX(gx: number): number {
  return (gx + 0.5) * GRID_CELL - HALF_EXTENT;
}
export function cellCenterZ(gy: number): number {
  return (gy + 0.5) * GRID_CELL - HALF_EXTENT;
}
/** World centre of a grid block starting at gridX,gridY with (rotated) footprint rw x rh. */
export function blockCenter(gridX: number, gridY: number, rw: number, rh: number): { x: number; z: number } {
  return {
    x: (gridX + rw / 2) * GRID_CELL - HALF_EXTENT,
    z: (gridY + rh / 2) * GRID_CELL - HALF_EXTENT,
  };
}
export function worldToGrid(x: number, z: number): { x: number; y: number } {
  return { x: Math.floor((x + HALF_EXTENT) / GRID_CELL), y: Math.floor((z + HALF_EXTENT) / GRID_CELL) };
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
export function damp(a: number, b: number, lambda: number, dt: number): number {
  return lerp(a, b, 1 - Math.exp(-lambda * dt));
}
export function lerpAngle(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
export function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/** Shared unit-geometry library. Created once per renderer and never disposed. */
export class GeoLib {
  private cache = new Map<string, THREE.BufferGeometry>();
  private get(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
    let g = this.cache.get(key);
    if (!g) {
      g = make();
      this.cache.set(key, g);
    }
    return g;
  }
  sphere(seg = 18, rings = 12): THREE.BufferGeometry {
    return this.get(`s${seg}_${rings}`, () => new THREE.SphereGeometry(1, seg, rings));
  }
  sphereLo(): THREE.BufferGeometry {
    return this.sphere(9, 6);
  }
  hemi(seg = 16): THREE.BufferGeometry {
    return this.get(`h${seg}`, () => new THREE.SphereGeometry(1, seg, 8, 0, Math.PI * 2, 0, Math.PI / 2));
  }
  circle(seg = 32): THREE.BufferGeometry {
    return this.get(`c${seg}`, () => new THREE.CircleGeometry(1, seg));
  }
  plane(ws = 1, hs = 1): THREE.BufferGeometry {
    return this.get(`p${ws}_${hs}`, () => new THREE.PlaneGeometry(1, 1, ws, hs));
  }
  cone(seg = 14): THREE.BufferGeometry {
    return this.get(`cone${seg}`, () => new THREE.ConeGeometry(1, 1, seg));
  }
  /** Unit cylinder radius 1, height 1, centred. taper = top radius ratio. */
  cyl(seg = 14, taper = 1): THREE.BufferGeometry {
    return this.get(`cy${seg}_${taper}`, () => new THREE.CylinderGeometry(taper, 1, 1, seg));
  }
  /** Capsule radius 1, cylinder length 1 (total height 3), centred. */
  capsule(seg = 10): THREE.BufferGeometry {
    return this.get(`cap${seg}`, () => new THREE.CapsuleGeometry(1, 1, 4, seg));
  }
  box(): THREE.BufferGeometry {
    return this.get('box', () => new THREE.BoxGeometry(1, 1, 1));
  }
  rounded(radius = 0.22, seg = 2): THREE.BufferGeometry {
    return this.get(`rb${radius}_${seg}`, () => new RoundedBoxGeometry(1, 1, 1, seg, radius));
  }
  torus(tube = 0.25, arc = Math.PI * 2, radial = 8, tubular = 26): THREE.BufferGeometry {
    return this.get(`t${tube}_${arc}_${radial}_${tubular}`, () => new THREE.TorusGeometry(1, tube, radial, tubular, arc));
  }
  ring(inner = 0.8, outer = 1, seg = 40): THREE.BufferGeometry {
    return this.get(`ring${inner}_${outer}_${seg}`, () => new THREE.RingGeometry(inner, outer, seg));
  }
  octa(): THREE.BufferGeometry {
    return this.get('octa', () => new THREE.OctahedronGeometry(1, 0));
  }
  icosa(detail = 0): THREE.BufferGeometry {
    return this.get(`ico${detail}`, () => new THREE.IcosahedronGeometry(1, detail));
  }
  tetra(): THREE.BufferGeometry {
    return this.get('tetra', () => new THREE.TetrahedronGeometry(1, 0));
  }
  /** Flat rounded square, 1x1, in the XY plane (rotate -PI/2 on X for ground tiles). */
  roundedSquare(radius = 0.2): THREE.BufferGeometry {
    return this.get(`rs${radius}`, () => {
      const h = 0.5;
      const r = radius;
      const s = new THREE.Shape();
      s.moveTo(-h + r, -h);
      s.lineTo(h - r, -h);
      s.quadraticCurveTo(h, -h, h, -h + r);
      s.lineTo(h, h - r);
      s.quadraticCurveTo(h, h, h - r, h);
      s.lineTo(-h + r, h);
      s.quadraticCurveTo(-h, h, -h, h - r);
      s.lineTo(-h, -h + r);
      s.quadraticCurveTo(-h, -h, -h + r, -h);
      return new THREE.ShapeGeometry(s, 5);
    });
  }
  /** Flat rounded-square frame (ring), 1x1, XY plane. */
  roundedFrame(radius = 0.2, thickness = 0.06): THREE.BufferGeometry {
    return this.get(`rf${radius}_${thickness}`, () => {
      const h = 0.5;
      const r = radius;
      const t = thickness;
      const shape = new THREE.Shape();
      shape.moveTo(-h + r, -h);
      shape.lineTo(h - r, -h);
      shape.quadraticCurveTo(h, -h, h, -h + r);
      shape.lineTo(h, h - r);
      shape.quadraticCurveTo(h, h, h - r, h);
      shape.lineTo(-h + r, h);
      shape.quadraticCurveTo(-h, h, -h, h - r);
      shape.lineTo(-h, -h + r);
      shape.quadraticCurveTo(-h, -h, -h + r, -h);
      const hole = new THREE.Path();
      const i = h - t;
      const ir = Math.max(0.02, r - t);
      hole.moveTo(-i + ir, -i);
      hole.lineTo(i - ir, -i);
      hole.quadraticCurveTo(i, -i, i, -i + ir);
      hole.lineTo(i, i - ir);
      hole.quadraticCurveTo(i, i, i - ir, i);
      hole.lineTo(-i + ir, i);
      hole.quadraticCurveTo(-i, i, -i, i - ir);
      hole.lineTo(-i, -i + ir);
      hole.quadraticCurveTo(-i, -i, -i + ir, -i);
      shape.holes.push(hole);
      return new THREE.ShapeGeometry(shape, 5);
    });
  }
}

export interface MatOpts {
  rough?: number;
  metal?: number;
  emissive?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  flat?: boolean;
  double?: boolean;
  depthWrite?: boolean;
  fog?: boolean;
  side?: THREE.Side;
}

export function stdMat(color: THREE.ColorRepresentation, o: MatOpts = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: o.rough ?? 0.62,
    metalness: o.metal ?? 0.0,
    flatShading: !!o.flat,
  });
  if (o.emissive !== undefined) {
    m.emissive.set(o.emissive);
    m.emissiveIntensity = o.emissiveIntensity ?? 1;
  }
  if (o.side !== undefined) m.side = o.side;
  if (o.double) m.side = THREE.DoubleSide;
  if (o.transparent || o.opacity !== undefined) {
    m.transparent = true;
    m.opacity = o.opacity ?? 1;
  }
  if (o.depthWrite === false) m.depthWrite = false;
  if (o.fog === false) m.fog = false;
  return m;
}

/** Emissive self-lit material used for glow accents. */
export function glowMat(color: THREE.ColorRepresentation, intensity = 1.3, o: MatOpts = {}): THREE.MeshStandardMaterial {
  return stdMat(color, { rough: 0.4, ...o, emissive: o.emissive ?? (color as string), emissiveIntensity: intensity });
}

export function basicMat(color: THREE.ColorRepresentation, o: { opacity?: number; additive?: boolean; double?: boolean; depthWrite?: boolean; side?: THREE.Side; fog?: boolean } = {}): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({
    color,
    transparent: o.opacity !== undefined || !!o.additive,
    opacity: o.opacity ?? 1,
    depthWrite: o.depthWrite ?? !o.additive,
    blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  if (o.double) m.side = THREE.DoubleSide;
  if (o.side !== undefined) m.side = o.side;
  if (o.fog === false) m.fog = false;
  return m;
}

/** Add a mesh child. Position, scale and Euler rotation are given as plain numbers. */
export function part(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x = 0, y = 0, z = 0,
  sx = 1, sy = sx, sz = sx,
  rx = 0, ry = 0, rz = 0,
  shadow = true,
): THREE.Mesh {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.set(rx, ry, rz);
  m.castShadow = shadow;
  m.receiveShadow = false;
  parent.add(m);
  return m;
}

/** Dispose all materials in a tree. Geometries are shared (GeoLib) unless marked ownGeo. */
export function disposeTree(root: THREE.Object3D): void {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) m?.dispose();
      if (mesh.userData?.ownGeo) mesh.geometry?.dispose();
    }
  });
  root.removeFromParent();
}

/** Create a canvas-based radial sprite texture (for soft glows). Caller disposes. */
export function makeGlowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.45, inner);
    grad.addColorStop(1, outer);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build a textured material list helper with automatic disposal tracking. */
export class MatBag<T extends THREE.Material = THREE.Material> {
  readonly list: T[] = [];
  add<M extends T>(m: M): M {
    this.list.push(m);
    return m;
  }
  dispose(): void {
    for (const m of this.list) m.dispose();
    this.list.length = 0;
  }
}
