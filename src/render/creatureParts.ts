import * as THREE from 'three';
import type { CreatureModelSpec } from '../core/types';
import { GeoLib, stdMat, glowMat, basicMat, part } from './util';

export interface PartMats {
  body: THREE.MeshStandardMaterial;
  belly: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  pattern: THREE.MeshStandardMaterial;
  horn: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  light: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  pupil: THREE.MeshStandardMaterial;
  white: THREE.MeshStandardMaterial;
  mouth: THREE.MeshStandardMaterial;
  glowAccent: THREE.MeshStandardMaterial;
  glowWarm: THREE.MeshStandardMaterial;
  glowCool: THREE.MeshStandardMaterial;
  glowGold: THREE.MeshStandardMaterial;
  leaf: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
}

export interface CoreAnchors {
  plan: CreatureModelSpec['bodyPlan'];
  bodyY: number;
  rx: number;
  ry: number;
  rz: number;
  faceY: number;
  faceZ: number;
  hr: number;
  hasHead: boolean;
  wingX: number;
  wingY: number;
  wingZ: number;
  tailY: number;
  tailZ: number;
  armX: number;
  armY: number;
  armZ: number;
  topY: number;
  backZ: number;
}

export interface OrbitalSeed {
  obj: THREE.Object3D;
  speed: number;
  radius: number;
  y: number;
  phase: number;
}

const UP = new THREE.Vector3(0, 1, 0);

function tint(a: string, b: string, t: number): string {
  const ca = new THREE.Color(a);
  const cb = new THREE.Color(b);
  ca.lerp(cb, t);
  return `#${ca.getHexString()}`;
}

export function buildMats(spec: CreatureModelSpec, skin?: { bodyColor: string; bellyColor: string; accentColor: string }): { M: PartMats; materials: THREE.Material[] } {
  const bodyColor = skin?.bodyColor ?? spec.bodyColor;
  const bellyColor = skin?.bellyColor ?? spec.bellyColor;
  const accentColor = skin?.accentColor ?? spec.accentColor;
  const list: THREE.Material[] = [];
  const mk = <T extends THREE.Material>(m: T): T => {
    list.push(m);
    return m;
  };
  const M: PartMats = {
    body: mk(stdMat(bodyColor)),
    belly: mk(stdMat(bellyColor)),
    accent: mk(stdMat(accentColor)),
    pattern: mk(stdMat(tint(bodyColor, accentColor, 0.45))),
    horn: mk(stdMat(tint('#f4e6c8', accentColor, 0.32))),
    wood: mk(stdMat(tint('#a86f43', accentColor, 0.12))),
    gold: mk(stdMat('#ffd166', { metal: 0.5, rough: 0.34, emissive: '#7a5210', emissiveIntensity: 0.3 })),
    light: mk(stdMat('#fff8ea')),
    dark: mk(stdMat('#2c2540')),
    pupil: mk(stdMat('#171226', { rough: 0.22 })),
    white: mk(stdMat('#ffffff', { rough: 0.28, emissive: '#ffffff', emissiveIntensity: 0.22 })),
    mouth: mk(stdMat('#4a2236')),
    glowAccent: mk(glowMat(accentColor, 1.25)),
    glowWarm: mk(glowMat('#ffb347', 1.45)),
    glowCool: mk(glowMat(tint('#7bdcff', accentColor, 0.25), 1.35)),
    glowGold: mk(glowMat('#ffe08a', 1.5)),
    leaf: mk(stdMat(tint('#3fae5a', accentColor, 0.25))),
    glass: mk(stdMat('#ffffff', { transparent: true, opacity: 0.32, rough: 0.08 })),
  };
  return { M, materials: list };
}

export function makeOrbital(parent: THREE.Object3D, lib: GeoLib, mat: THREE.Material, y: number, radius: number, speed: number, size = 0.05, shape: 'octa' | 'sphere' = 'octa'): OrbitalSeed {
  const obj = new THREE.Mesh(shape === 'octa' ? lib.octa() : lib.sphere(10, 8), mat);
  obj.scale.setScalar(size);
  obj.position.set(radius, y, 0);
  parent.add(obj);
  return { obj, speed, radius, y, phase: 0 };
}

// ------------------------------------------------------------------ patterns
export function addPattern(
  torso: THREE.Object3D, c: CoreAnchors, M: PartMats, geo: GeoLib, pattern: string | undefined, rnd: () => number,
): void {
  if (!pattern || pattern === 'none') return;
  const tmpN = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const place = (theta: number, phi: number, size: number, mat: THREE.Material, flat = 0.28) => {
    const sx = Math.sin(phi) * Math.sin(theta);
    const sy = Math.cos(phi);
    const sz = Math.sin(phi) * Math.cos(theta);
    const px = c.rx * sx;
    const py = c.ry * sy;
    const pz = c.rz * sz;
    tmpN.set(sx / c.rx, sy / c.ry, sz / c.rz).normalize();
    q.setFromUnitVectors(UP, tmpN);
    const m = new THREE.Mesh(geo.sphereLo(), mat);
    m.position.set(px, py + c.bodyY, pz);
    m.scale.set(size, size * flat, size);
    m.quaternion.copy(q);
    m.castShadow = false;
    torso.add(m);
  };
  const axisZ = c.plan === 'quadruped' || c.plan === 'crab';
  if (pattern === 'spots') {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const theta = (axisZ ? Math.PI * (0.55 + rnd() * 0.9) : Math.PI * (0.6 + rnd() * 0.8));
      const phi = 0.25 + rnd() * 0.75;
      place(theta, phi, 0.1 + rnd() * 0.05, M.pattern);
    }
  } else if (pattern === 'stripes') {
    if (axisZ) {
      for (let i = 0; i < 3; i++) {
        const z = (i - 1) * c.rz * 0.55;
        part(torso, geo.torus(0.22, Math.PI * 2, 8, 22), M.accent, 0, c.bodyY + 0.005, z, c.rx * 1.02, c.ry * 1.02, 0.32, 0, 0, 0, false);
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const y = c.bodyY + (i - 1) * c.ry * 0.5;
        part(torso, geo.torus(0.22, Math.PI * 2, 8, 22), M.accent, 0, y, 0, c.rx * 1.02, c.rz * 1.02, 0.32, Math.PI / 2, 0, 0, false);
      }
    }
  } else if (pattern === 'scales') {
    for (let i = 0; i < 9; i++) {
      const theta = axisZ ? Math.PI * (0.6 + rnd() * 0.8) : Math.PI * (0.65 + rnd() * 0.7);
      const phi = 0.3 + rnd() * 0.85;
      place(theta, phi, 0.115 + rnd() * 0.035, i % 2 ? M.pattern : M.accent, 0.2);
    }
  } else if (pattern === 'gradient') {
    part(torso, geo.sphere(16, 10), M.belly, 0, c.bodyY - c.ry * 0.42, 0, c.rx * 0.97, c.ry * 0.62, c.rz * 0.97, 0, 0, 0, false);
  }
}

// ------------------------------------------------------------------ face features
export function addEars(face: THREE.Object3D, c: CoreAnchors, M: PartMats, geo: GeoLib, kind: CreatureModelSpec['features']['ears']): { earL: THREE.Object3D | null; earR: THREE.Object3D | null } {
  const hr = c.hr;
  const make = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * hr * 0.62, hr * 0.78, -hr * 0.04);
    face.add(g);
    return g;
  };
  if (!kind || kind === 'none') return { earL: null, earR: null };
  const L = make(-1);
  const R = make(1);
  for (const [g, side] of [[L, -1], [R, 1]] as [THREE.Group, number][]) {
    if (kind === 'round') {
      part(g, geo.sphere(), M.body, 0, hr * 0.08, 0, hr * 0.38, hr * 0.38, hr * 0.2);
      part(g, geo.sphere(), M.belly, 0, hr * 0.06, hr * 0.12, hr * 0.22, hr * 0.22, hr * 0.1, 0, 0, 0, false);
    } else if (kind === 'pointed') {
      part(g, geo.cone(12), M.body, side * hr * 0.08, hr * 0.24, 0, hr * 0.3, hr * 0.62, hr * 0.24, 0, 0, -side * 0.32);
      part(g, geo.cone(10), M.belly, side * hr * 0.09, hr * 0.2, hr * 0.06, hr * 0.15, hr * 0.36, hr * 0.1, 0, 0, -side * 0.32, false);
    } else if (kind === 'long') {
      part(g, geo.capsule(10), M.body, side * hr * 0.12, hr * 0.42, 0, hr * 0.19, hr * 0.5, hr * 0.15, 0, 0, -side * 0.26);
      part(g, geo.capsule(8), M.belly, side * hr * 0.13, hr * 0.42, hr * 0.08, hr * 0.09, hr * 0.36, hr * 0.07, 0, 0, -side * 0.26, false);
    } else if (kind === 'tuft') {
      part(g, geo.cone(10), M.accent, side * hr * 0.1, hr * 0.22, 0, hr * 0.16, hr * 0.5, hr * 0.14, 0, 0, -side * 0.42);
      part(g, geo.cone(10), M.accent, side * hr * 0.26, hr * 0.16, 0, hr * 0.12, hr * 0.38, hr * 0.11, 0, 0, -side * 0.78);
      part(g, geo.cone(10), M.belly, side * hr * 0.02, hr * 0.18, -hr * 0.06, hr * 0.1, hr * 0.34, hr * 0.1, 0, 0, -side * 0.1, false);
    }
  }
  return { earL: L, earR: R };
}

export function addHorns(face: THREE.Object3D, c: CoreAnchors, M: PartMats, geo: GeoLib, kind: CreatureModelSpec['features']['horns']): void {
  const hr = c.hr;
  if (!kind || kind === 'none') return;
  if (kind === 'single') {
    part(face, geo.cone(12), M.horn, 0, hr * 1.12, hr * 0.08, hr * 0.22, hr * 0.72, hr * 0.22, 0.16, 0, 0);
  } else if (kind === 'twin') {
    for (const side of [-1, 1]) {
      part(face, geo.cone(12), M.horn, side * hr * 0.42, hr * 0.98, 0, hr * 0.19, hr * 0.62, hr * 0.19, 0.05, 0, -side * 0.34);
    }
  } else if (kind === 'curled') {
    for (const side of [-1, 1]) {
      part(face, geo.torus(0.3, Math.PI * 1.45, 8, 16), M.horn, side * hr * 0.86, hr * 0.5, -hr * 0.02, hr * 0.56, hr * 0.56, hr * 0.6, 0, side * 0.55, side * -0.5);
    }
  } else if (kind === 'crown') {
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.42;
      const h = hr * (0.42 + 0.2 * Math.cos(a * 1.3));
      part(face, geo.cone(10), M.horn, Math.sin(a) * hr * 0.62, hr * 0.9 - Math.abs(a) * hr * 0.06, -hr * 0.06 + Math.cos(a) * hr * 0.1, hr * 0.14, h, hr * 0.14, 0, 0, -Math.sin(a) * 0.4);
    }
  } else if (kind === 'antenna') {
    for (const side of [-1, 1]) {
      part(face, geo.cyl(8), M.body, side * hr * 0.34, hr * 1.08, 0, hr * 0.055, hr * 0.8, hr * 0.055, 0, 0, -side * 0.3);
      part(face, geo.sphere(10, 8), M.glowAccent, side * hr * 0.58, hr * 1.45, 0, hr * 0.14, hr * 0.14, hr * 0.14, 0, 0, 0, false);
    }
  }
}

// ------------------------------------------------------------------ wings
export function addWings(body: THREE.Object3D, c: CoreAnchors, M: PartMats, geo: GeoLib, kind: CreatureModelSpec['features']['wings']): { wingL: THREE.Object3D | null; wingR: THREE.Object3D | null } {
  if (!kind || kind === 'none') return { wingL: null, wingR: null };
  const make = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * c.wingX, c.wingY, c.wingZ);
    body.add(g);
    return g;
  };
  const L = make(-1);
  const R = make(1);
  for (const [g, side] of [[L, -1], [R, 1]] as [THREE.Group, number][]) {
    if (kind === 'feather') {
      part(g, geo.sphere(12, 8), M.accent, side * 0.24, 0.16, -0.02, 0.34, 0.46, 0.07, 0, 0, side * 0.5);
      part(g, geo.sphere(12, 8), M.belly, side * 0.36, 0.0, -0.04, 0.26, 0.34, 0.06, 0, 0, side * 0.85);
      part(g, geo.sphere(12, 8), M.accent, side * 0.14, 0.32, -0.02, 0.22, 0.3, 0.06, 0, 0, side * 0.22);
    } else if (kind === 'membrane') {
      part(g, geo.sphere(14, 8), M.accent, side * 0.34, 0.12, 0, 0.46, 0.3, 0.06, 0, 0, side * 0.32);
      part(g, geo.sphere(10, 6), M.accent, side * 0.5, -0.04, 0.02, 0.28, 0.18, 0.05, 0, 0, side * 0.6);
    } else if (kind === 'crystal') {
      part(g, geo.octa(), M.glowAccent, side * 0.24, 0.16, 0, 0.13, 0.34, 0.1, 0, 0, side * 0.55);
      part(g, geo.octa(), M.glowAccent, side * 0.42, -0.02, 0, 0.1, 0.26, 0.08, 0, 0, side * 0.95);
      part(g, geo.octa(), M.accent, side * 0.14, 0.32, -0.03, 0.09, 0.2, 0.07, 0, 0, side * 0.25);
    } else if (kind === 'energy') {
      const m = basicMat(new THREE.Color(M.glowAccent.color).getHexString(), { opacity: 0.62, additive: true, double: true });
      m.userData.ownMat = true;
      part(g, geo.sphere(14, 8), m, side * 0.36, 0.14, 0, 0.48, 0.28, 0.04, 0, 0, side * 0.35, false);
      part(g, geo.sphere(12, 6), M.glowAccent, side * 0.3, 0.12, 0, 0.3, 0.15, 0.03, 0, 0, side * 0.35, false);
    } else if (kind === 'leaf') {
      part(g, geo.sphere(12, 8), M.leaf, side * 0.3, 0.14, 0, 0.38, 0.22, 0.05, 0, 0, side * 0.42);
      part(g, geo.sphere(12, 8), M.accent, side * 0.22, -0.02, 0.02, 0.24, 0.15, 0.04, 0, 0, side * 0.72);
    }
  }
  return { wingL: L, wingR: R };
}

// ------------------------------------------------------------------ tail
export function addTail(body: THREE.Object3D, c: CoreAnchors, M: PartMats, geo: GeoLib, kind: CreatureModelSpec['features']['tail']): THREE.Object3D | null {
  if (!kind || kind === 'none') return null;
  const g = new THREE.Group();
  g.position.set(0, c.tailY, c.tailZ);
  body.add(g);
  if (kind === 'fluffy') {
    part(g, geo.sphere(14, 10), M.belly, 0, 0.04, -0.12, 0.2, 0.2, 0.22);
    part(g, geo.sphere(12, 8), M.body, 0, 0.02, -0.02, 0.13, 0.13, 0.14);
  } else if (kind === 'long') {
    part(g, geo.sphere(12, 8), M.body, 0, 0.0, -0.12, 0.13, 0.13, 0.18);
    part(g, geo.sphere(12, 8), M.body, 0, 0.1, -0.3, 0.1, 0.1, 0.17);
    part(g, geo.sphere(12, 8), M.accent, 0, 0.24, -0.44, 0.11, 0.14, 0.15);
  } else if (kind === 'fin') {
    part(g, geo.cone(10), M.accent, 0, 0.08, -0.16, 0.2, 0.42, 0.07, -1.15, 0, 0);
    part(g, geo.cone(10), M.belly, 0, -0.04, -0.1, 0.13, 0.26, 0.05, -1.35, 0, 0, false);
  } else if (kind === 'club') {
    part(g, geo.cyl(10), M.body, 0, 0.04, -0.16, 0.075, 0.34, 0.075, Math.PI / 2 + 0.2, 0, 0);
    part(g, geo.sphere(12, 8), M.accent, 0, 0.13, -0.36, 0.17, 0.17, 0.17);
    part(g, geo.sphere(8, 6), M.glowWarm, 0, 0.2, -0.46, 0.09, 0.09, 0.09, 0, 0, 0, false);
  } else if (kind === 'flame') {
    part(g, geo.cone(10), M.glowWarm, 0, 0.28, -0.14, 0.15, 0.5, 0.15, -0.45, 0, 0, false);
    part(g, geo.cone(8), M.glowGold, 0, 0.22, -0.1, 0.08, 0.3, 0.08, -0.45, 0, 0, false);
  } else if (kind === 'ribbon') {
    part(g, geo.sphere(10, 8), M.accent, 0, 0.05, -0.12, 0.11, 0.07, 0.16);
    part(g, geo.sphere(10, 8), M.glowAccent, 0.04, -0.04, -0.3, 0.09, 0.06, 0.16, 0, 0, 0, false);
    part(g, geo.sphere(10, 8), M.accent, -0.03, 0.04, -0.5, 0.075, 0.055, 0.15);
  }
  return g;
}

// ------------------------------------------------------------------ arms
export function addArms(body: THREE.Object3D, c: CoreAnchors, M: PartMats, geo: GeoLib, kind: CreatureModelSpec['features']['arms']): { armL: THREE.Object3D | null; armR: THREE.Object3D | null } {
  if (!kind || kind === 'none') return { armL: null, armR: null };
  const make = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * c.armX, c.armY, c.armZ);
    body.add(g);
    return g;
  };
  const L = make(-1);
  const R = make(1);
  for (const [g, side] of [[L, -1], [R, 1]] as [THREE.Group, number][]) {
    if (kind === 'short') {
      part(g, geo.capsule(10), M.body, side * 0.03, -0.13, 0.02, 0.085, 0.1, 0.085, 0, 0, side * 0.25);
      part(g, geo.sphere(12, 8), M.body, side * 0.06, -0.3, 0.03, 0.1, 0.1, 0.1);
    } else if (kind === 'long') {
      part(g, geo.capsule(10), M.body, side * 0.03, -0.32, 0.02, 0.085, 0.26, 0.085, 0, 0, side * 0.12);
      part(g, geo.sphere(12, 8), M.belly, side * 0.04, -0.67, 0.03, 0.115, 0.115, 0.115);
    } else if (kind === 'flippers') {
      part(g, geo.sphere(12, 8), M.body, side * 0.16, -0.04, 0.03, 0.24, 0.07, 0.13, 0, 0, side * 0.35);
    }
  }
  return { armL: L, armR: R };
}

// ------------------------------------------------------------------ extras
export function addExtras(
  face: THREE.Object3D, body: THREE.Object3D, c: CoreAnchors, M: PartMats, geo: GeoLib,
  extras: NonNullable<CreatureModelSpec['features']['extra']>, orbitals: OrbitalSeed[], glowMats: THREE.MeshStandardMaterial[], cameraFacing: number,
): void {
  const hr = c.hr;
  const pushGlow = (m: THREE.MeshStandardMaterial) => {
    if (!glowMats.includes(m)) glowMats.push(m);
  };
  for (const ex of extras) {
    if (ex === 'halo') {
      part(face, geo.torus(0.12, Math.PI * 2, 8, 28), M.glowGold, 0, hr * 1.72, 0, hr * 0.62, hr * 0.62, hr * 0.62, Math.PI / 2 + 0.22, 0, 0, false);
      pushGlow(M.glowGold);
    } else if (ex === 'shell') {
      part(body, geo.hemi(14), M.accent, 0, c.bodyY + 0.02, -c.rz * 0.12, c.rx * 0.94, c.ry * 1.0, c.rz * 0.86, -0.35, 0, 0);
      part(body, geo.torus(0.12, Math.PI * 2, 8, 26), M.horn, 0, c.bodyY, 0, c.rx * 0.97, c.rz * 0.9, 0.5, Math.PI / 2, 0, 0, false);
    } else if (ex === 'mane') {
      const n = 7;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * 0.15 + (i / (n - 1)) * Math.PI * 1.7; // around back/top
        const x = Math.cos(a) * hr * 1.05;
        const y = Math.sin(a) * hr * 1.0;
        part(face, geo.sphere(12, 8), i % 2 ? M.accent : M.belly, x, y + hr * 0.05, -hr * 0.22, hr * 0.36, hr * 0.36, hr * 0.36);
      }
      part(face, geo.sphere(12, 8), M.accent, 0, -hr * 0.82, -hr * 0.28, hr * 0.42, hr * 0.38, hr * 0.34);
    } else if (ex === 'fin') {
      part(face, geo.sphere(10, 8), M.accent, 0, hr * 1.02, -hr * 0.28, hr * 0.09, hr * 0.5, hr * 0.44, 0.35, 0, 0);
    } else if (ex === 'crystals') {
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? 1 : -1;
        const bx = side * c.rx * (0.25 + (i > 1 ? 0.28 : 0.0));
        const bz = i > 1 ? -c.rz * 0.1 : -c.rz * 0.48;
        part(body, geo.octa(), M.glowAccent, bx, c.bodyY + c.ry * (0.86 + (i > 1 ? -0.1 : 0.14)), bz, 0.1, 0.24 + (i % 2) * 0.07, 0.1, 0.18 * side, 0, -0.32 * side, false);
      }
      pushGlow(M.glowAccent);
    } else if (ex === 'flames') {
      for (let i = 0; i < 3; i++) {
        const a = -0.5 + i * 0.5;
        part(face, geo.cone(10), M.glowWarm, Math.sin(a) * hr * 0.75, hr * 1.25 + (i === 1 ? hr * 0.25 : 0), -hr * 0.35, hr * 0.2, hr * (0.55 + (i === 1 ? 0.25 : 0)), hr * 0.2, -0.2, 0, Math.sin(a) * 0.25, false);
      }
      pushGlow(M.glowWarm);
    } else if (ex === 'bubbles') {
      const mb = basicMat('#bfefff', { opacity: 0.42, additive: false });
      for (let i = 0; i < 3; i++) {
        const o = new THREE.Mesh(geo.sphere(12, 8), mb);
        o.scale.setScalar(0.07 + i * 0.025);
        const orb = { obj: o, speed: 0.8 + i * 0.25, radius: c.rx * (0.9 + i * 0.22), y: c.bodyY + 0.2 + i * 0.22, phase: i * 2.1 };
        body.add(o);
        orbitals.push(orb);
      }
    } else if (ex === 'sparkles') {
      for (let i = 0; i < 4; i++) {
        const s = makeOrbital(body, geo, i % 2 ? M.glowGold : M.glowAccent, c.bodyY + 0.35 + i * 0.16, c.rx * 1.15 + 0.1, 1.1 + i * 0.3, 0.05);
        s.phase = i * 1.6;
        orbitals.push(s);
      }
      pushGlow(M.glowGold);
      pushGlow(M.glowAccent);
    } else if (ex === 'gem') {
      part(face, geo.octa(), M.glowAccent, 0, hr * 0.5, hr * 0.92, hr * 0.15, hr * 0.22, hr * 0.12, 0, 0, 0, false);
      pushGlow(M.glowAccent);
    } else if (ex === 'ring') {
      part(body, geo.torus(0.16, Math.PI * 2, 8, 30), M.glowAccent, 0, c.bodyY + c.ry * 0.05, 0, c.rx * 1.5, c.rz * 1.5, 0.3, Math.PI / 2 + 0.28, 0, 0.25, false);
      pushGlow(M.glowAccent);
    } else if (ex === 'petals') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        part(face, geo.sphere(10, 6), i % 2 ? M.accent : M.belly, Math.cos(a) * hr * 0.92, -hr * 0.55 + Math.sin(a) * hr * 0.24, -hr * 0.02 + Math.sin(a) * hr * 0.1, hr * 0.3, hr * 0.16, hr * 0.24, 0, 0, a, false);
      }
    } else if (ex === 'mushroom') {
      for (let i = 0; i < 3; i++) {
        const side = i - 1;
        const mx = side * c.rx * 0.42;
        const my = c.bodyY + c.ry * 0.92;
        const mz = -c.rz * (0.35 + (i % 2) * 0.2);
        part(body, geo.cyl(8), M.light, mx, my + 0.06, mz, 0.035, 0.14, 0.035, 0, 0, side * 0.2, false);
        part(body, geo.hemi(12), i === 1 ? M.accent : M.glowAccent, mx, my + 0.1, mz, 0.15, 0.11, 0.15, side * 0.15, 0, side * 0.15, false);
      }
      pushGlow(M.glowAccent);
    } else if (ex === 'aura') {
      const ma = basicMat(new THREE.Color(M.glowCool.color).getHexString(), { opacity: 0.13, additive: true });
      const s = Math.max(c.rx, c.ry, c.rz) * 1.55;
      const m = new THREE.Mesh(geo.sphere(18, 12), ma);
      m.position.set(0, c.bodyY, 0);
      m.scale.setScalar(s);
      body.add(m);
    } else if (ex === 'ice') {
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? 1 : -1;
        part(body, geo.octa(), M.glowCool, side * c.rx * (0.3 + (i > 1 ? 0.3 : 0)), c.bodyY + c.ry * (0.95 - (i > 1 ? 0.12 : 0)), -c.rz * (0.3 + (i > 1 ? 0 : 0.25)), 0.09, 0.26, 0.09, 0.2 * side, 0, -0.4 * side, false);
      }
      pushGlow(M.glowCool);
    }
  }
  void cameraFacing;
}

// ------------------------------------------------------------------ instruments
export function addInstrument(
  body: THREE.Object3D, face: THREE.Object3D, c: CoreAnchors, M: PartMats, geo: GeoLib,
  kind: CreatureModelSpec['instrument'], accentHex: string,
): void {
  if (!kind || kind === 'none') return;
  const accMat = stdMat(accentHex);
  const glowAcc = glowMat(accentHex, 1.2);
  const frontZ = c.rz + 0.18;
  const lowY = c.bodyY - c.ry * 0.12;
  if (kind === 'drum') {
    part(body, geo.cyl(14), accMat, 0, lowY - 0.02, frontZ, 0.24, 0.17, 0.24, Math.PI / 2, 0, 0);
    part(body, geo.circle(16), M.light, 0, lowY - 0.02, frontZ + 0.17, 0.225, 0.225, 1, 0, 0, 0, false);
    part(body, geo.torus(0.12, Math.PI * 2, 8, 22), M.gold, 0, lowY - 0.02, frontZ + 0.17, 0.24, 0.24, 0.5, 0, 0, 0, false);
    for (const side of [-1, 1]) part(body, geo.cyl(6), M.wood, side * 0.2, lowY + 0.16, frontZ - 0.02, 0.018, 0.3, 0.018, 0.3, 0, side * 0.7, false);
  } else if (kind === 'xylophone') {
    part(body, geo.rounded(0.2, 2), M.wood, 0, lowY - 0.06, frontZ, 0.56, 0.07, 0.26, 0.25, 0, 0);
    const cols = [M.accent, M.belly, M.glowGold, M.glowCool, M.white];
    for (let i = 0; i < 5; i++) {
      part(body, geo.rounded(0.15, 2), cols[i], (i - 2) * 0.1, lowY - 0.005 + (2 - i) * 0.006, frontZ + 0.03, 0.08, 0.05, 0.28 - Math.abs(i - 2) * 0.025, 0.25, 0, 0, false);
    }
  } else if (kind === 'horn') {
    part(body, geo.cone(14), accMat, 0.2, c.faceY - 0.06, c.faceZ + 0.38, 0.13, 0.46, 0.13, Math.PI / 2, 0, 0);
    part(body, geo.torus(0.22, Math.PI * 2, 8, 16), M.gold, 0.2, c.faceY - 0.06, c.faceZ + 0.57, 0.13, 0.13, 0.13, 0, 0, 0, false);
    part(body, geo.torus(0.18, Math.PI * 1.3, 8, 14), M.gold, 0.2, c.faceY - 0.06, c.faceZ + 0.24, 0.07, 0.07, 0.07, 0, 0, 0, false);
  } else if (kind === 'harp') {
    const g = new THREE.Group();
    g.position.set(c.rx + 0.12, lowY + 0.08, frontZ - 0.15);
    g.rotation.set(0, 0.55, sideRot(0.2));
    body.add(g);
    part(g, geo.torus(0.16, Math.PI * 1.35, 8, 20), M.gold, 0, 0, 0, 0.34, 0.42, 0.3, 0, 0, -0.6);
    for (let i = 0; i < 4; i++) part(g, geo.cyl(6), M.light, -0.06 + i * 0.075, 0.02, 0, 0.012, 0.42 - i * 0.04, 0.012, 0, 0, 0.12, false);
  } else if (kind === 'flute') {
    part(body, geo.cyl(8), accMat, 0.26, c.faceY - 0.1, c.faceZ + 0.34, 0.035, 0.6, 0.035, 0, 0, Math.PI / 2 - 0.18);
    part(body, geo.sphere(8, 6), M.gold, 0.5, c.faceY - 0.06, c.faceZ + 0.34, 0.05, 0.05, 0.05, 0, 0, 0, false);
  } else if (kind === 'chime') {
    part(body, geo.cyl(8), M.wood, c.rx + 0.18, lowY + 0.42, frontZ - 0.2, 0.025, 0.5, 0.025, 0, 0, 0.35);
    for (let i = 0; i < 3; i++) {
      part(body, geo.cyl(8), i === 1 ? M.gold : M.light, c.rx + 0.28 + i * 0.11, lowY + 0.3 - i * 0.05, frontZ - 0.2, 0.03, 0.26 - i * 0.04, 0.03, 0, 0, 0, false);
    }
    part(body, geo.sphere(8, 6), glowAcc, c.rx + 0.39, lowY + 0.16, frontZ - 0.2, 0.06, 0.06, 0.06, 0, 0, 0, false);
  } else if (kind === 'keys') {
    part(body, geo.rounded(0.2, 2), accMat, 0.06, lowY - 0.08, frontZ + 0.04, 0.72, 0.08, 0.22, 0.15, 0, -0.28);
    for (let i = 0; i < 6; i++) part(body, geo.box(), M.light, -0.2 + i * 0.085, lowY - 0.035 + i * 0.0, frontZ + 0.08, 0.06, 0.025, 0.13, 0.15, 0, -0.28, false);
    part(body, geo.box(), glowAcc, -0.14, lowY - 0.032, frontZ + 0.076, 0.3, 0.028, 0.03, 0.15, 0, -0.28, false);
  } else if (kind === 'maraca') {
    for (const side of [-1, 1]) {
      const mx = side * (c.armX + 0.14);
      part(body, geo.cyl(8), M.wood, mx, c.armY - 0.34, c.armZ + 0.12, 0.03, 0.26, 0.03, 0.3, 0, side * 0.35, false);
      part(body, geo.sphere(12, 8), accMat, mx + side * 0.06, c.armY - 0.2, c.armZ + 0.18, 0.1, 0.12, 0.1, 0, 0, side * 0.35);
    }
  } else if (kind === 'bass') {
    const g = new THREE.Group();
    g.position.set(c.rx + 0.2, c.bodyY + 0.05, frontZ - 0.3);
    g.rotation.z = -0.25;
    body.add(g);
    part(g, geo.sphere(14, 10), M.wood, 0, -0.18, 0, 0.3, 0.36, 0.16);
    part(g, geo.sphere(12, 8), accMat, 0, -0.38, 0.02, 0.22, 0.2, 0.14);
    part(g, geo.box(), M.dark, 0, 0.38, 0, 0.065, 0.62, 0.05);
    part(g, geo.sphere(10, 8), M.gold, 0, 0.72, 0, 0.09, 0.09, 0.07, 0, 0, 0, false);
    for (let i = 0; i < 3; i++) part(g, geo.cyl(6), M.light, (i - 1) * 0.025, 0.3, 0.035, 0.008, 0.84, 0.008, 0, 0, 0, false);
  } else if (kind === 'mask') {
    part(body, geo.sphere(12, 8), accMat, c.rx + 0.18, c.bodyY + 0.24, frontZ - 0.1, 0.18, 0.24, 0.06, 0, 0.5, 0.2);
  } else if (kind === 'conch') {
    const g = new THREE.Group();
    g.position.set(0.27, c.faceY - 0.1, c.faceZ + 0.28);
    g.rotation.set(0.5, 0, -0.6);
    body.add(g);
    part(g, geo.cone(14), accMat, 0, 0, 0, 0.15, 0.46, 0.15);
    part(g, geo.torus(0.25, Math.PI * 1.6, 8, 16), M.belly, 0, -0.12, 0, 0.2, 0.2, 0.2, Math.PI / 2, 0, 0);
    part(g, geo.sphere(8, 6), glowAcc, 0, 0.24, 0, 0.07, 0.07, 0.07, 0, 0, 0, false);
  } else if (kind === 'bell') {
    part(body, geo.hemi(14), M.gold, c.rx + 0.26, lowY + 0.18, frontZ - 0.12, 0.18, 0.24, 0.18, Math.PI, 0, 0);
    part(body, geo.sphere(8, 6), accMat, c.rx + 0.26, lowY + 0.04, frontZ - 0.12, 0.06, 0.06, 0.06, 0, 0, 0, false);
    part(body, geo.torus(0.2, Math.PI * 2, 6, 14), M.gold, c.rx + 0.26, lowY + 0.42, frontZ - 0.12, 0.05, 0.05, 0.05, 0, 0, 0, false);
  } else if (kind === 'lute') {
    const g = new THREE.Group();
    g.position.set(0.12, c.bodyY + 0.02, frontZ + 0.02);
    g.rotation.set(0.1, 0, -0.85);
    body.add(g);
    part(g, geo.sphere(14, 10), M.wood, 0, -0.1, 0, 0.24, 0.3, 0.12);
    part(g, geo.sphere(12, 8), accMat, 0, -0.22, 0.01, 0.27, 0.2, 0.11);
    part(g, geo.box(), M.wood, 0, 0.34, 0, 0.065, 0.56, 0.05);
    part(g, geo.box(), M.dark, 0, 0.64, 0, 0.1, 0.1, 0.06);
    for (let i = 0; i < 2; i++) part(g, geo.cyl(6), M.light, (i - 0.5) * 0.03, 0.14, 0.062, 0.008, 0.9, 0.008, 0, 0, 0, false);
  } else if (kind === 'pad') {
    const g = new THREE.Group();
    g.position.set(c.rx + 0.36, c.bodyY + 0.22, frontZ - 0.35);
    g.rotation.set(0.5, -0.4, 0.2);
    body.add(g);
    part(g, geo.rounded(0.3, 2), accMat, 0, 0, 0, 0.34, 0.05, 0.34);
    part(g, geo.torus(0.14, Math.PI * 2, 8, 24), glowAcc, 0, 0.04, 0, 0.24, 0.24, 0.24, Math.PI / 2, 0, 0, false);
    part(g, geo.octa(), glowAcc, 0, 0.14, 0, 0.07, 0.14, 0.07, 0, 0, 0, false);
  }
}

function sideRot(v: number): number {
  return v;
}

/** Blend helper used by model builder for decorative accents. */
export { tint };
export { GeoLib };
export { stdMat, glowMat, basicMat };
