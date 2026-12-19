import * as THREE from 'three';
import type { CreatureDef, EvolutionStage } from '../core/types';
import { STAGE_SCALE } from '../core/constants';
import { hashString, mulberry32 } from '../core/rng';
import { GeoLib, MatBag, stdMat, glowMat, basicMat, part } from './util';
import {
  buildMats, addPattern, addEars, addHorns, addWings, addTail, addArms, addExtras, addInstrument, makeOrbital,
  type CoreAnchors, type OrbitalSeed, type PartMats,
} from './creatureParts';

export interface Orbital {
  obj: THREE.Object3D;
  speed: number;
  radius: number;
  y: number;
  phase: number;
}

export interface CreatureRig {
  root: THREE.Group;
  body: THREE.Group;
  face: THREE.Group;
  eyeL: THREE.Group | null;
  eyeR: THREE.Group | null;
  pupilL: THREE.Mesh | null;
  pupilR: THREE.Mesh | null;
  mouth: THREE.Mesh | null;
  mouthBaseX: number;
  mouthBaseY: number;
  wingL: THREE.Object3D | null;
  wingR: THREE.Object3D | null;
  armL: THREE.Object3D | null;
  armR: THREE.Object3D | null;
  tail: THREE.Object3D | null;
  earL: THREE.Object3D | null;
  earR: THREE.Object3D | null;
  orbitals: Orbital[];
  glowMats: THREE.MeshStandardMaterial[];
  mats: MatBag<THREE.Material>;
  float: number;
  scale: number;
  bodyY: number;
  height: number;
  radius: number;
  plan: string;
  faceRestY: number;
  bodyRestY: number;
}

interface EyeRefs {
  eyeL: THREE.Group;
  eyeR: THREE.Group;
  pupilL: THREE.Mesh;
  pupilR: THREE.Mesh;
}

function makeEyes(face: THREE.Object3D, M: PartMats, geo: GeoLib, x: number, y: number, z: number, eR: number): EyeRefs {
  const mk = (side: number): { g: THREE.Group; p: THREE.Mesh } => {
    const g = new THREE.Group();
    g.position.set(side * x, y, z);
    g.scale.setScalar(eR);
    g.userData.baseScale = eR;
    part(g, geo.sphere(16, 12), M.white, 0, 0, 0, 1, 1, 0.9, 0, 0, 0, false);
    const p = part(g, geo.sphere(14, 10), M.pupil, 0.05 * side, 0.02, 0.7, 0.56, 0.64, 0.46, 0, 0, 0, false);
    p.userData.baseX = 0.05 * side;
    p.userData.baseY = 0.02;
    part(g, geo.sphere(8, 6), M.white, 0.22 * side, 0.26, 0.98, 0.2, 0.2, 0.14, 0, 0, 0, false);
    part(g, geo.sphere(8, 6), M.white, -0.16 * side, -0.14, 1.0, 0.1, 0.1, 0.08, 0, 0, 0, false);
    face.add(g);
    return { g, p };
  };
  const l = mk(-1);
  const r = mk(1);
  return { eyeL: l.g, eyeR: r.g, pupilL: l.p, pupilR: r.p };
}

function makeMouth(face: THREE.Object3D, M: PartMats, geo: GeoLib, y: number, z: number, w: number, h: number): THREE.Mesh {
  return part(face, geo.sphere(12, 8), M.mouth, 0, y, z, w, h, 0.1, 0, 0, 0, false);
}

export function buildCreatureRig(def: CreatureDef, stage: EvolutionStage, skinId: string | undefined, geo: GeoLib): CreatureRig {
  const spec = def.model;
  const f = spec.features;
  const skin = skinId ? def.skins?.find((s) => s.id === skinId) : undefined;
  const { M, materials } = buildMats(spec, skin);
  const mats = new MatBag<THREE.Material>();
  for (const m of materials) mats.add(m);
  const glowMats: THREE.MeshStandardMaterial[] = [];
  const rawOrbitals: OrbitalSeed[] = [];
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const face = new THREE.Group();
  body.add(face);
  const rnd = mulberry32(hashString(def.id + ':pat'));
  const plan = spec.bodyPlan;

  let c: CoreAnchors = {
    plan, bodyY: 0.7, rx: 0.42, ry: 0.42, rz: 0.4,
    faceY: 0.8, faceZ: 0.3, hr: 0.36, hasHead: false,
    wingX: 0.4, wingY: 0.8, wingZ: -0.06,
    tailY: 0.5, tailZ: -0.3,
    armX: 0.42, armY: 0.66, armZ: 0.12,
    topY: 1.2, backZ: -0.4,
  };
  let eyes: EyeRefs | null = null;
  let mouth: THREE.Mesh | null = null;
  let armL: THREE.Object3D | null = null;
  let armR: THREE.Object3D | null = null;
  let ears: { earL: THREE.Object3D | null; earR: THREE.Object3D | null } = { earL: null, earR: null };
  let wings: { wingL: THREE.Object3D | null; wingR: THREE.Object3D | null } = { wingL: null, wingR: null };
  let tail: THREE.Object3D | null = null;
  let float = 0;
  let height = 1.6;
  let radius = 0.6;
  const legKind = f.legs ?? 'stubby';
  const footMat = legKind === 'hoof' ? M.dark : M.body;

  // ================================================================ BODY PLANS
  if (plan === 'blob') {
    const r = 0.62;
    const bodyY = 0.1 + r * 0.92;
    const rx = r, ry = r * 0.94, rz = r;
    c = {
      plan, bodyY, rx, ry, rz, faceY: bodyY + r * 0.2, faceZ: r * 0.56, hr: r * 0.62, hasHead: false,
      wingX: r * 0.9, wingY: bodyY + r * 0.1, wingZ: -r * 0.15,
      tailY: bodyY - r * 0.1, tailZ: -r * 0.86,
      armX: r * 0.92, armY: bodyY + r * 0.02, armZ: r * 0.18,
      topY: bodyY + ry, backZ: -rz,
    };
    part(body, geo.sphere(20, 14), M.body, 0, bodyY, 0, rx, ry, rz);
    part(body, geo.sphere(16, 10), M.belly, 0, bodyY - ry * 0.1, rz * 0.62, rx * 0.64, ry * 0.58, rz * 0.4, 0, 0, 0, false);
    for (const side of [-1, 1]) {
      part(body, geo.sphere(12, 8), M.body, side * 0.25, 0.08, 0.15, 0.17, 0.1, 0.23);
    }
    face.position.set(0, c.faceY, c.faceZ);
    eyes = makeEyes(face, M, geo, c.hr * 0.46, c.hr * 0.08, c.hr * 0.44, c.hr * 0.32);
    mouth = makeMouth(face, M, geo, -c.hr * 0.3, c.hr * 0.5, c.hr * 0.24, c.hr * 0.12);
    height = bodyY + ry + 0.7;
    radius = r * 1.1;
  } else if (plan === 'biped') {
    const legH = 0.34;
    const bodyY = legH + 0.42;
    c = {
      plan, bodyY, rx: 0.4, ry: 0.48, rz: 0.36, faceY: bodyY + 0.72, faceZ: 0.06, hr: 0.36, hasHead: true,
      wingX: 0.37, wingY: bodyY + 0.26, wingZ: -0.24,
      tailY: bodyY - 0.2, tailZ: -0.32,
      armX: 0.42, armY: bodyY + 0.14, armZ: 0.04,
      topY: bodyY + 0.72 + 0.36, backZ: -0.36,
    };
    for (const side of [-1, 1]) {
      part(body, geo.capsule(10), M.body, side * 0.19, legH * 0.5, 0.0, 0.1, legH / 3, 0.1);
      part(body, geo.sphere(12, 8), footMat, side * 0.19, 0.075, 0.1, 0.16, 0.09, 0.22);
      if (f.legs === 'claw') {
        for (let t = -1; t <= 1; t++) part(body, geo.sphere(8, 6), M.belly, side * 0.19 + t * 0.07, 0.06, 0.28, 0.055, 0.05, 0.07, 0, 0, 0, false);
      }
    }
    part(body, geo.sphere(20, 14), M.body, 0, bodyY, 0, c.rx, c.ry, c.rz);
    part(body, geo.sphere(16, 10), M.belly, 0, bodyY - 0.02, 0.23, 0.27, 0.33, 0.17, 0, 0, 0, false);
    face.position.set(0, c.faceY, c.faceZ);
    part(face, geo.sphere(20, 14), M.body, 0, 0, 0, 0.36, 0.34, 0.34);
    eyes = makeEyes(face, M, geo, c.hr * 0.38, 0.05, c.hr * 0.8, c.hr * 0.27);
    mouth = makeMouth(face, M, geo, -c.hr * 0.34, c.hr * 0.88, c.hr * 0.26, c.hr * 0.13);
    height = c.topY + 0.5;
    radius = 0.62;
  } else if (plan === 'quadruped') {
    const legH = 0.36;
    const bodyY = legH + 0.32;
    c = {
      plan, bodyY, rx: 0.33, ry: 0.32, rz: 0.4, faceY: bodyY + 0.3, faceZ: 0.44, hr: 0.3, hasHead: true,
      wingX: 0.3, wingY: bodyY + 0.14, wingZ: -0.08,
      tailY: bodyY + 0.08, tailZ: -0.4,
      armX: 0.36, armY: bodyY - 0.05, armZ: 0.18,
      topY: bodyY + 0.3 + 0.3, backZ: -0.44,
    };
    part(body, geo.sphere(20, 14), M.body, 0, bodyY, 0.0, c.rx, c.ry, c.rz * 1.18);
    part(body, geo.sphere(18, 12), M.body, 0, bodyY + 0.03, 0.28, 0.34, 0.33, 0.33);
    part(body, geo.sphere(18, 12), M.body, 0, bodyY + 0.01, -0.3, 0.32, 0.31, 0.3);
    part(body, geo.sphere(16, 10), M.belly, 0, bodyY - c.ry * 0.42, 0.06, c.rx * 0.78, c.ry * 0.55, c.rz * 0.82, 0, 0, 0, false);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const lz = sz * 0.25;
        part(body, geo.capsule(8), M.body, sx * 0.2, legH * 0.5, lz, 0.085, legH / 3, 0.085);
        part(body, geo.sphere(12, 8), footMat, sx * 0.2, 0.065, lz + 0.035, 0.115, 0.085, 0.14);
        if (f.legs === 'claw') {
          for (let t = -1; t <= 1; t++) part(body, geo.sphere(8, 6), M.belly, sx * 0.2 + t * 0.05, 0.05, lz + 0.16, 0.045, 0.04, 0.06, 0, 0, 0, false);
        }
      }
    }
    face.position.set(0, c.faceY, c.faceZ);
    part(face, geo.sphere(20, 14), M.body, 0, 0, 0, 0.31, 0.29, 0.3);
    part(face, geo.sphere(14, 10), M.belly, 0, -0.08, 0.24, 0.17, 0.12, 0.14);
    part(face, geo.sphere(8, 6), M.dark, 0, -0.02, 0.37, 0.05, 0.04, 0.035, 0, 0, 0, false);
    eyes = makeEyes(face, M, geo, c.hr * 0.4, 0.09, c.hr * 0.74, c.hr * 0.25);
    mouth = makeMouth(face, M, geo, -0.17, 0.36, 0.09, 0.05);
    height = c.topY + 0.55;
    radius = 0.7;
  } else if (plan === 'bird') {
    const legH = 0.3;
    const bodyY = legH + 0.36;
    c = {
      plan, bodyY, rx: 0.36, ry: 0.4, rz: 0.38, faceY: bodyY + 0.4, faceZ: 0.08, hr: 0.28, hasHead: true,
      wingX: 0.37, wingY: bodyY + 0.08, wingZ: -0.04,
      tailY: bodyY - 0.12, tailZ: -0.32,
      armX: 0.36, armY: bodyY, armZ: 0.1,
      topY: bodyY + 0.4 + 0.28, backZ: -0.38,
    };
    for (const side of [-1, 1]) {
      part(body, geo.cyl(8), M.gold, side * 0.12, legH * 0.5, 0.02, 0.035, legH, 0.035);
      part(body, geo.sphere(10, 6), M.gold, side * 0.12, 0.045, 0.1, 0.1, 0.045, 0.15, 0, 0, 0, false);
    }
    part(body, geo.sphere(20, 14), M.body, 0, bodyY, 0, c.rx, c.ry, c.rz);
    part(body, geo.sphere(16, 10), M.belly, 0, bodyY - 0.06, 0.2, 0.26, 0.3, 0.22, 0, 0, 0, false);
    face.position.set(0, c.faceY, c.faceZ);
    part(face, geo.sphere(20, 14), M.body, 0, 0, 0, 0.28, 0.27, 0.28);
    eyes = makeEyes(face, M, geo, c.hr * 0.4, 0.07, c.hr * 0.8, c.hr * 0.27);
    if (f.ears === 'tuft') {
      for (const side of [-1, 1]) {
        part(face, geo.cone(10), M.accent, side * c.hr * 0.55, c.hr * 0.88, -c.hr * 0.05, c.hr * 0.16, c.hr * 0.5, c.hr * 0.14, 0, 0, -side * 0.4, false);
      }
    }
    mouth = part(face, geo.cone(12), M.accent, 0, -c.hr * 0.1, c.hr * 1.02, c.hr * 0.3, c.hr * 0.64, c.hr * 0.26, Math.PI / 2, 0, 0, false) as THREE.Mesh;
    mouth.userData.isBeak = true;
    height = c.topY + 0.5;
    radius = 0.62;
  } else if (plan === 'floating') {
    const bodyY = 1.0;
    float = 0.22;
    c = {
      plan, bodyY, rx: 0.42, ry: 0.42, rz: 0.4, faceY: bodyY + 0.12, faceZ: 0.3, hr: 0.4, hasHead: false,
      wingX: 0.41, wingY: bodyY + 0.06, wingZ: -0.06,
      tailY: bodyY - 0.36, tailZ: -0.06,
      armX: 0.42, armY: bodyY - 0.02, armZ: 0.14,
      topY: bodyY + 0.42, backZ: -0.4,
    };
    part(body, geo.sphere(20, 14), M.body, 0, bodyY, 0, c.rx, c.ry, c.rz);
    part(body, geo.sphere(16, 10), M.belly, 0, bodyY - 0.04, 0.24, 0.27, 0.28, 0.2, 0, 0, 0, false);
    // small floating wisps instead of feet
    for (const side of [-1, 1]) part(body, geo.sphere(10, 8), M.body, side * 0.2, bodyY - 0.46, 0.02, 0.12, 0.08, 0.12, 0, 0, 0, false);
    face.position.set(0, c.faceY, c.faceZ);
    eyes = makeEyes(face, M, geo, c.hr * 0.42, c.hr * 0.06, c.hr * 0.5, c.hr * 0.3);
    mouth = makeMouth(face, M, geo, -c.hr * 0.34, c.hr * 0.56, c.hr * 0.26, c.hr * 0.13);
    height = c.topY + 0.9;
    radius = 0.65;
  } else if (plan === 'insectoid') {
    c = {
      plan, bodyY: 0.6, rx: 0.34, ry: 0.32, rz: 0.4, faceY: 0.72, faceZ: 0.42, hr: 0.23, hasHead: true,
      wingX: 0.12, wingY: 0.84, wingZ: 0.06,
      tailY: 0.5, tailZ: -0.56,
      armX: 0.26, armY: 0.64, armZ: 0.16,
      topY: 0.72 + 0.23, backZ: -0.6,
    };
    float = 0.06;
    part(body, geo.sphere(20, 14), M.body, 0, 0.6, -0.2, 0.34, 0.32, 0.4);
    part(body, geo.sphere(16, 12), M.body, 0, 0.64, 0.16, 0.24, 0.23, 0.24);
    part(body, geo.sphere(14, 10), M.belly, 0, 0.58, 0.36, 0.17, 0.17, 0.1, 0, 0, 0, false);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        part(body, geo.capsule(8), M.body, side * 0.3, 0.22, 0.14 - i * 0.22, 0.04, 0.1, 0.04, 0, 0, side * 0.5);
      }
    }
    face.position.set(0, c.faceY, c.faceZ);
    part(face, geo.sphere(18, 12), M.body, 0, 0, 0, 0.24, 0.22, 0.23);
    eyes = makeEyes(face, M, geo, c.hr * 0.42, 0.06, c.hr * 0.78, c.hr * 0.32);
    mouth = makeMouth(face, M, geo, -c.hr * 0.34, c.hr * 0.88, c.hr * 0.22, c.hr * 0.11);
    height = c.topY + 0.65;
    radius = 0.5;
  } else if (plan === 'crab') {
    const bodyY = 0.4;
    c = {
      plan, bodyY, rx: 0.56, ry: 0.3, rz: 0.44, faceY: 0.62, faceZ: 0.3, hr: 0.3, hasHead: false,
      wingX: 0.5, wingY: 0.5, wingZ: -0.1,
      tailY: 0.32, tailZ: -0.42,
      armX: 0.52, armY: 0.4, armZ: 0.22,
      topY: 1.0, backZ: -0.44,
    };
    part(body, geo.sphere(22, 14), M.body, 0, bodyY, 0, c.rx, c.ry, c.rz);
    part(body, geo.sphere(16, 10), M.belly, 0, bodyY - 0.06, 0.2, 0.38, 0.2, 0.24, 0, 0, 0, false);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        part(body, geo.capsule(8), M.body, side * 0.46, 0.16, -0.2 + i * 0.2, 0.055, 0.09, 0.055, 0, 0, side * 0.6);
      }
    }
    face.position.set(0, c.faceY, c.faceZ);
    // eye stalks
    const eyeY = 0.3;
    for (const side of [-1, 1]) part(face, geo.cyl(8), M.body, side * 0.2, 0.1, 0, 0.04, 0.34, 0.04, 0, 0, side * 0.08, false);
    const mkEye = (side: number): { g: THREE.Group; p: THREE.Mesh } => {
      const g = new THREE.Group();
      g.position.set(side * 0.22, eyeY + 0.12, 0.02);
      g.scale.setScalar(0.115);
      g.userData.baseScale = 0.115;
      part(g, geo.sphere(14, 10), M.white, 0, 0, 0, 1, 1, 0.9, 0, 0, 0, false);
      const p = part(g, geo.sphere(12, 8), M.pupil, 0.05 * side, 0.02, 0.68, 0.56, 0.64, 0.46, 0, 0, 0, false);
      p.userData.baseX = 0.05 * side;
      p.userData.baseY = 0.02;
      part(g, geo.sphere(8, 6), M.white, 0.22 * side, 0.26, 0.98, 0.2, 0.2, 0.14, 0, 0, 0, false);
      face.add(g);
      return { g, p };
    };
    const l = mkEye(-1);
    const r = mkEye(1);
    eyes = { eyeL: l.g, eyeR: r.g, pupilL: l.p, pupilR: r.p };
    mouth = makeMouth(face, M, geo, -0.02, 0.17, 0.11, 0.045);
    // claws
    const mkClaw = (side: number): THREE.Group => {
      const g = new THREE.Group();
      g.position.set(side * 0.5, 0.42, 0.22);
      body.add(g);
      part(g, geo.capsule(10), M.body, side * 0.16, 0.1, 0.06, 0.085, 0.1, 0.085, 0.3, 0, side * -0.95);
      part(g, geo.sphere(14, 10), M.body, side * 0.36, 0.2, 0.14, 0.17, 0.12, 0.14, 0, 0, side * 0.35);
      part(g, geo.sphere(12, 8), M.belly, side * 0.4, 0.29, 0.14, 0.14, 0.055, 0.12, 0, 0, side * -0.2);
      return g;
    };
    armL = mkClaw(-1);
    armR = mkClaw(1);
    height = 1.35;
    radius = 0.78;
  } else {
    // serpent
    float = 0.08;
    const pts: [number, number, number, number][] = [
      [0, 0.32, 0.3, 0.33], [0.1, 0.62, 0.06, 0.32], [-0.08, 0.96, -0.1, 0.31], [0.05, 1.3, -0.02, 0.3],
    ];
    part(body, geo.sphere(18, 12), M.body, 0, 0.2, 0.12, 0.44, 0.22, 0.44);
    part(body, geo.sphere(14, 10), M.belly, 0, 0.13, 0.2, 0.3, 0.12, 0.3, 0, 0, 0, false);
    for (const [px, py, pz, pr] of pts) part(body, geo.sphere(18, 12), M.body, px, py, pz, pr, pr * 0.95, pr);
    part(body, geo.sphere(14, 10), M.belly, 0.0, 0.7, 0.32, 0.2, 0.26, 0.14, 0, 0, 0, false);
    c = {
      plan, bodyY: 1.0, rx: 0.36, ry: 0.52, rz: 0.34, faceY: 1.64, faceZ: 0.16, hr: 0.32, hasHead: true,
      wingX: 0.2, wingY: 1.26, wingZ: -0.12,
      tailY: 0.3, tailZ: -0.28,
      armX: 0.3, armY: 1.12, armZ: 0.18,
      topY: 1.98, backZ: -0.34,
    };
    face.position.set(0, c.faceY, c.faceZ);
    part(face, geo.sphere(20, 14), M.body, 0, 0, 0, 0.34, 0.3, 0.38);
    part(face, geo.sphere(14, 10), M.belly, 0, -0.07, 0.3, 0.2, 0.14, 0.18);
    eyes = makeEyes(face, M, geo, c.hr * 0.4, 0.11, c.hr * 0.76, c.hr * 0.25);
    mouth = makeMouth(face, M, geo, -0.11, c.hr * 0.96, 0.085, 0.04);
    height = 2.35;
    radius = 0.72;
  }

  // ================================================================ SHARED FEATURES
  // soft cheek blush for every creature
  if (plan !== 'crab') {
    const blushMat = mats.add(stdMat('#ff8fab', { rough: 0.9, transparent: true, opacity: 0.55, depthWrite: false, emissive: '#ff6f91', emissiveIntensity: 0.2 }));
    const bz = plan === 'serpent' ? c.hr * 0.95 : c.hasHead ? c.hr * 0.84 : plan === 'blob' ? c.hr * 0.56 : c.hr * 0.12;
    const by = c.hasHead ? -c.hr * 0.12 : -c.hr * 0.16;
    for (const side of [-1, 1]) {
      part(face, geo.sphere(10, 6), blushMat, side * c.hr * 0.62, by, bz, c.hr * 0.2, c.hr * 0.11, c.hr * 0.1, 0, side * 0.35, 0, false);
    }
  }
  addPattern(body, c, M, geo, spec.pattern, rnd);
  ears = addEars(face, c, M, geo, f.ears);
  addHorns(face, c, M, geo, f.horns);
  wings = addWings(body, c, M, geo, f.wings);
  tail = addTail(body, c, M, geo, f.tail);
  if (plan !== 'crab') {
    const arms = addArms(body, c, M, geo, f.arms);
    armL = arms.armL;
    armR = arms.armR;
  }
  addExtras(face, body, c, M, geo, f.extra ?? [], rawOrbitals, glowMats, 0);
  addInstrument(body, face, c, M, geo, spec.instrument, spec.accessoryColor ?? '#ffd166');

  // ================================================================ STAGE ORNAMENTS
  if (stage >= 3) {
    for (let i = 0; i < 3; i++) {
      const s = makeOrbital(body, geo, M.glowGold, c.bodyY + 0.3 + i * 0.14, Math.max(c.rx, c.rz) * 1.35 + 0.14, 1.1 + i * 0.35, 0.05);
      s.phase = i * 2.09;
      rawOrbitals.push(s);
    }
    if (!glowMats.includes(M.glowGold)) glowMats.push(M.glowGold);
  }
  if (stage >= 5) {
    // extra crown halo for legendary form
    part(face, geo.torus(0.14, Math.PI * 2, 8, 28), M.glowGold, 0, c.hr * 1.85, 0, c.hr * 0.5, c.hr * 0.5, c.hr * 0.5, Math.PI / 2 + 0.18, 0, 0, false);
    if (!glowMats.includes(M.glowGold)) glowMats.push(M.glowGold);
  }
  if (stage >= 4) {
    const ma = basicMat(new THREE.Color(M.glowCool.color).getHexString(), { opacity: 0.1, additive: true });
    const s = Math.max(c.rx, c.ry, c.rz) * 1.75 + 0.1;
    const aura = new THREE.Mesh(geo.sphere(18, 12), ma);
    aura.position.set(0, c.bodyY, 0);
    aura.scale.setScalar(s);
    aura.userData.ownMat = true;
    body.add(aura);
  }

  // collect pulsing glow materials
  for (const gm of [M.glowAccent, M.glowWarm, M.glowCool, M.glowGold]) {
    gm.userData.baseEI = gm.emissiveIntensity;
    if (!glowMats.includes(gm)) glowMats.push(gm);
  }
  for (const gm of glowMats) if (gm.userData.baseEI === undefined) gm.userData.baseEI = gm.emissiveIntensity;

  const scale = spec.size * STAGE_SCALE[stage];
  root.scale.setScalar(scale);

  // position root so the creature's feet/coil sit on y=0 (floating plans hover)
  root.position.y = 0;

  const orbitals: Orbital[] = rawOrbitals.map((o) => ({ obj: o.obj, speed: o.speed, radius: o.radius, y: o.y, phase: o.phase }));

  const mBase = mouth;
  return {
    root, body, face,
    eyeL: eyes?.eyeL ?? null, eyeR: eyes?.eyeR ?? null, pupilL: eyes?.pupilL ?? null, pupilR: eyes?.pupilR ?? null,
    mouth: mBase,
    mouthBaseX: mBase ? mBase.scale.x : 0.1,
    mouthBaseY: mBase ? mBase.scale.y : 0.05,
    wingL: wings.wingL, wingR: wings.wingR,
    armL, armR, tail,
    earL: ears.earL, earR: ears.earR,
    orbitals, glowMats, mats,
    float, scale, bodyY: c.bodyY, height, radius, plan,
    faceRestY: face.position.y, bodyRestY: body.position.y,
  };
}
