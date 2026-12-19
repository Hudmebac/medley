import * as THREE from 'three';
import { BUILDINGS } from '../data/buildings';
import { FOODS } from '../data/foods';
import { part, clamp } from './util';
import { kitMats, M, G, B, glass, ringPos, COL, type BuiltModel, type BuildCtx } from './buildingKit';

/** A tower-ish habitat: the creature's cosy home, tinted by its primary element. */
export function buildHabitat(ctx: BuildCtx): BuiltModel {
  const { geo, def, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const icon = def.icon;
  const wall = M(ctx, '#fff0d4');
  const roof = M(ctx, accent);
  const accentDark = M(ctx, '#000000');
  accentDark.color.set(accent).multiplyScalar(0.55);
  const doorGlow = G(ctx, accent, 1.1);
  const warmGlow = G(ctx, '#ffdf9a', 1.3);

  // base + round hut
  part(g, geo.cyl(20), K.stone, 0, 0.11, 0, 1.85, 0.22, 1.85);
  part(g, geo.cyl(20), K.stoneLight, 0, 0.26, 0, 1.62, 0.1, 1.62);
  let wallH = 1.25;
  let roofY = 1.42;
  if (icon === 'hab-aerie') { wallH = 1.9; roofY = 2.12; }
  part(g, geo.cyl(20, 0.9), wall, 0, 0.3 + wallH / 2, 0, 1.22, wallH, 1.22);
  // wooden base band
  part(g, geo.torus(0.13, Math.PI * 2, 8, 26), K.wood, 0, 0.42, 0, 1.2, 1.2, 0.8, Math.PI / 2, 0, 0, false);
  // roof dome
  const roofR = 1.55;
  part(g, geo.hemi(22), roof, 0, roofY, 0, roofR, icon === 'hab-aerie' ? 1.5 : 1.05, roofR);
  part(g, geo.torus(0.12, Math.PI * 2, 8, 30), accentDark, 0, roofY + 0.02, 0, roofR, roofR, 0.6, Math.PI / 2, 0, 0, false);
  // door with glowing interior
  const zf = 1.2;
  part(g, geo.rounded(0.3, 2), accentDark, 0, 0.74, zf - 0.02, 0.72, 0.98, 0.2);
  const door = part(g, geo.rounded(0.3, 2), doorGlow, 0, 0.72, zf + 0.06, 0.48, 0.74, 0.08, 0, 0, 0, false);
  // windows
  for (const side of [-1, 1]) {
    part(g, geo.sphere(12, 8), warmGlow, side * 0.72, 1.08, 0.86, 0.13, 0.13, 0.08, 0, side * 0.7, 0, false);
  }
  // flower boxes under the windows
  for (const side of [-1, 1]) {
    part(g, geo.rounded(0.15, 1), K.wood, side * 0.72, 0.88, 0.92, 0.36, 0.1, 0.16);
    for (let i = -1; i <= 1; i++) {
      part(g, geo.sphere(8, 6), G(ctx, i === 0 ? '#ffe08a' : '#ff8fab', 0.6), side * 0.72 + i * 0.1, 0.97, 0.95, 0.06, 0.05, 0.06, 0, 0, 0, false);
    }
  }
  // nest cushions around the hut where creatures gather
  const cushion = M(ctx, '#000000');
  cushion.color.set(accent).lerp(new THREE.Color('#ffffff'), 0.45);
  for (const a of [0.9, 2.25, 3.6, 5.0]) {
    const [cx, cz] = ringPos(1.5, a);
    part(g, geo.sphere(12, 8), cushion, cx, 0.34, cz, 0.3, 0.1, 0.3);
  }
  const extras: THREE.Object3D[] = [];
  let topY = roofY + (icon === 'hab-aerie' ? 1.5 : 1.05);
  if (icon === 'hab-grove') {
    // leafy roof crown and flowers
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + 0.3;
      const [lx, lz] = ringPos(0.5, a);
      part(g, geo.sphere(12, 8), i % 2 ? K.leaf : K.leafDark, lx, roofY + 0.95 + (i % 2) * 0.12, lz, 0.36, 0.24, 0.36);
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.4;
      const [fx, fz] = ringPos(1.2, a);
      part(g, geo.sphere(8, 6), i % 2 ? G(ctx, '#ff8fab', 0.7) : G(ctx, '#ffe08a', 0.7), fx, roofY + 0.62, fz, 0.1, 0.1, 0.1, 0, 0, 0, false);
    }
  } else if (icon === 'hab-forge') {
    part(g, geo.cyl(12), K.stoneDark, -0.62, roofY + 0.9, -0.3, 0.2, 0.85, 0.2);
    part(g, geo.cyl(12), K.stoneDark, 0.58, roofY + 0.72, -0.4, 0.16, 0.55, 0.16);
    part(g, geo.sphere(10, 8), G(ctx, '#ff7b3d', 1.8), -0.62, roofY + 1.36, -0.3, 0.17, 0.14, 0.17, 0, 0, 0, false);
    part(g, geo.torus(0.2, Math.PI * 2, 8, 20), K.woodDark, 0.85, 0.6, 1.15, 0.34, 0.34, 0.34, 0, 0.5, 0.3, false);
    part(g, geo.cyl(10), K.woodDark, 0.95, 0.42, 1.3, 0.3, 0.28, 0.3);
  } else if (icon === 'hab-lagoon') {
    // bubbles & shell spiral on the roof
    for (let i = 0; i < 4; i++) {
      const [bx, bz] = ringPos(0.7 + (i % 2) * 0.3, i * 1.5);
      const bub = part(g, geo.sphere(10, 8), B(ctx, '#c9f4ff', 0.4), bx, roofY + 1.15 + i * 0.12, bz, 0.16, 0.16, 0.16, 0, 0, 0, false);
      extras.push(bub);
    }
    part(g, geo.cone(14), M(ctx, '#fff0f6'), 0, roofY + 1.25, 0, 0.42, 0.75, 0.42, 0.2, 0, 0.3);
    part(g, geo.torus(0.25, Math.PI * 1.7, 8, 16), M(ctx, '#ffd0e4'), 0.12, roofY + 1.12, 0.1, 0.3, 0.3, 0.3, 0.4, 0.5, 0.2, false);
  } else if (icon === 'hab-sanctum') {
    for (const side of [-1, 1]) {
      part(g, geo.cyl(10), K.gold, side * 0.62, 0.78, zf + 0.1, 0.09, 1.0, 0.09);
      part(g, geo.sphere(8, 6), K.gold, side * 0.62, 1.32, zf + 0.1, 0.13, 0.13, 0.13, 0, 0, 0, false);
    }
    part(g, geo.sphere(16, 12), G(ctx, '#ffe08a', 1.5), 0, roofY + 1.05, 0, 0.3, 0.36, 0.3, 0, 0, 0, false);
    const halo = part(g, geo.torus(0.13, Math.PI * 2, 8, 28), G(ctx, '#fff3c4', 1.6), 0, roofY + 1.7, 0, 0.52, 0.52, 0.52, Math.PI / 2 + 0.2, 0, 0, false);
    extras.push(halo);
  } else if (icon === 'hab-umbra') {
    roof.color.set('#4b3a7a');
    for (let i = 0; i < 3; i++) {
      const [mx, mz] = ringPos(0.75, i * 2.1 + 0.5);
      part(g, geo.cyl(8), K.cream, mx, roofY + 0.95 + (i % 2) * 0.08, mz, 0.05, 0.2, 0.05, 0, 0, 0, false);
      part(g, geo.hemi(12), G(ctx, i % 2 ? '#b7a6ff' : '#ff7ad1', 1.2), mx, roofY + 1.05 + (i % 2) * 0.08, mz, 0.2, 0.14, 0.2, 0, 0, 0, false);
    }
    part(g, geo.octa(), G(ctx, '#b7a6ff', 1.4), 0.55, 0.46, 1.75, 0.15, 0.32, 0.15, 0, 0, 0.25);
  } else {
    // hab-aerie: cone roof, feather wings, perch ring
    part(g, geo.cone(18), M(ctx, '#ffd9a0'), 0, roofY + 0.55, 0, 1.5, 1.35, 1.5);
    const feather = M(ctx, '#fff4dd');
    for (const side of [-1, 1]) {
      part(g, geo.sphere(12, 8), feather, side * 1.1, 1.45, -0.15, 0.5, 0.2, 0.34, 0, 0, side * 0.55);
      part(g, geo.sphere(10, 6), M(ctx, accent), side * 1.25, 1.7, -0.2, 0.3, 0.14, 0.22, 0, 0, side * 0.8, false);
    }
    part(g, geo.torus(0.16, Math.PI * 2, 8, 26), K.wood, 0, 0.75, 0, 1.28, 1.28, 0.7, Math.PI / 2, 0, 0, false);
    part(g, geo.sphere(12, 8), K.gold, 0, roofY + 1.32, 0, 0.14, 0.14, 0.14, 0, 0, 0, false);
    topY = roofY + 1.4;
  }

  return {
    group: g, hitHeight: Math.max(2.2, topY + 0.3),
    tick: (dt, time, _beat, _placed, _now, active) => {
      doorGlow.emissiveIntensity = 0.95 + Math.sin(time * 1.8) * 0.2 + (active ? 0.15 : 0);
      warmGlow.emissiveIntensity = 1.1 + Math.sin(time * 2.3 + 1) * 0.2;
      for (let i = 0; i < extras.length; i++) {
        const e = extras[i];
        e.position.y += Math.sin(time * 1.6 + i * 1.7) * dt * 0.22;
        e.rotation.y += dt * 0.6;
      }
    },
  };
}

export function buildNest(ctx: BuildCtx): BuiltModel {
  const { geo } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const twig = M(ctx, '#9a6b3f');
  const twig2 = M(ctx, '#b9834f');
  // woven bowl
  part(g, geo.cyl(18, 1.2), M(ctx, '#e8c98f'), 0, 0.3, 0, 1.25, 0.34, 1.25);
  part(g, geo.torus(0.4, Math.PI * 2, 10, 30), twig, 0, 0.52, 0, 1.28, 1.28, 0.72, Math.PI / 2, 0, 0);
  part(g, geo.torus(0.22, Math.PI * 2, 8, 30), twig2, 0, 0.72, 0, 1.18, 1.18, 0.8, Math.PI / 2, 0, 0);
  part(g, geo.cyl(18), M(ctx, '#f3dfae'), 0, 0.42, 0, 1.1, 0.12, 1.1);
  // twigs sticking out around the rim
  const rnd = ctx.rnd;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rnd() * 0.2;
    const [x, z] = ringPos(1.5, a);
    part(g, geo.cyl(6), i % 2 ? twig : twig2, x, 0.62 + rnd() * 0.14, z, 0.05, 0.75 + rnd() * 0.3, 0.05, Math.cos(a) * 0.3, a, Math.sin(a) * 0.3);
  }
  // three pastel eggs
  const eggColors = [COL.eggA, COL.eggB, COL.eggC];
  const eggs: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.6;
    const egg = part(g, geo.sphere(16, 12), M(ctx, eggColors[i], { rough: 0.35 }), Math.cos(a) * 0.52, 0.72, Math.sin(a) * 0.52, 0.26, 0.34, 0.26, 0.12 * Math.cos(a), 0, 0.12 * Math.sin(a));
    eggs.push(egg);
  }
  // leaf flag on a twig
  part(g, geo.cyl(8), twig, -1.35, 1.05, -0.5, 0.045, 1.0, 0.045, 0, 0, 0.22);
  part(g, geo.sphere(10, 6), K.leaf, -1.55, 1.5, -0.5, 0.26, 0.12, 0.06, 0, 0, 0.5);
  // soft warm glow inside the nest + loose feathers
  const nestGlow = G(ctx, '#ffdf9a', 0.7);
  part(g, geo.sphere(14, 8), nestGlow, 0, 0.62, 0, 0.82, 0.16, 0.82, 0, 0, 0, false);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.5;
    const [fx2, fz2] = ringPos(1.42, a);
    part(g, geo.sphere(10, 6), M(ctx, i % 2 ? '#fff4e2' : '#ffd6e8'), fx2, 0.66, fz2, 0.2, 0.05, 0.1, 0.2, a, 0.3, false);
  }
  return {
    group: g, hitHeight: 2.0,
    tick: (_dt, time, beat, placed, now, active) => {
      const busy = !!(placed.breed && now < placed.breed.endsAt);
      nestGlow.emissiveIntensity = (busy ? 1.1 : 0.55) + Math.sin(time * 2.2) * 0.12;
      for (let i = 0; i < eggs.length; i++) {
        eggs[i].rotation.z = Math.sin(time * (busy ? 5 : 1.2) + i * 2) * (busy ? 0.08 : 0.02);
      }
      if (active && beat.energy > 0.1) {
        eggs[0].position.y = 0.72 + Math.abs(Math.sin(Math.PI * beat.beatFloat)) * 0.02 * beat.energy;
      }
    },
  };
}

export function buildChamber(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const glassMat = glass(ctx, '#d6f1ff', 0.32);
  const coreGlow = G(ctx, accent, 1.7);
  part(g, geo.cyl(28), K.stoneLight, 0, 0.15, 0, 2.55, 0.3, 2.55);
  part(g, geo.cyl(24), M(ctx, '#e9e2ff'), 0, 0.34, 0, 2.2, 0.12, 2.2);
  part(g, geo.torus(0.14, Math.PI * 2, 8, 36), K.gold, 0, 0.42, 0, 2.15, 2.15, 0.7, Math.PI / 2, 0, 0, false);
  const glowFloor = part(g, geo.cyl(24), G(ctx, accent, 0.6), 0, 0.41, 0, 1.75, 0.02, 1.75, 0, 0, 0, false);
  // front steps + potted plants
  part(g, geo.rounded(0.15, 2), K.stoneLight, 0, 0.12, 2.72, 1.5, 0.16, 0.42);
  part(g, geo.rounded(0.15, 2), K.stone, 0, 0.06, 3.0, 1.7, 0.12, 0.34);
  for (const sx of [-1, 1]) {
    part(g, geo.cyl(10, 1.2), M(ctx, COL.terracotta), sx * 1.9, 0.36, 1.9, 0.18, 0.28, 0.18);
    part(g, geo.sphere(12, 8), K.leaf, sx * 1.9, 0.62, 1.9, 0.26, 0.22, 0.26);
    part(g, geo.sphere(10, 6), K.leafDark, sx * 1.9 + 0.1, 0.74, 1.86, 0.16, 0.14, 0.16);
  }
  // glass dome + ribs
  const dome = part(g, geo.hemi(26), glassMat, 0, 0.42, 0, 2.1, 2.5, 2.1, 0, 0, 0, false);
  for (let i = 0; i < 4; i++) {
    part(g, geo.torus(0.05, Math.PI, 6, 26), K.gold, 0, 0.44, 0, 2.08, 2.45, 2.08, 0, (i / 4) * Math.PI, 0, false);
  }
  // floating core
  const core = new THREE.Group();
  core.position.y = 1.6;
  g.add(core);
  part(core, geo.sphere(20, 14), coreGlow, 0, 0, 0, 0.55, 0.55, 0.55, 0, 0, 0, false);
  part(core, geo.sphere(14, 10), G(ctx, '#ffffff', 1.8), 0, 0, 0, 0.3, 0.3, 0.3, 0, 0, 0, false);
  const ring = part(core, geo.torus(0.1, Math.PI * 2, 8, 30), K.gold, 0, 0, 0, 0.85, 0.85, 0.85, Math.PI / 2 + 0.35, 0, 0.2, false);
  // crystals around the rim
  const crystals: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const [x, z] = ringPos(2.38, a);
    const cr = part(g, geo.octa(), G(ctx, accent, 1.3), x, 0.82 + (i % 2) * 0.16, z, 0.17, 0.48 + (i % 2) * 0.14, 0.17, 0.12 * Math.cos(a), a, 0.15 * Math.sin(a));
    crystals.push(cr);
  }
  part(g, geo.sphere(14, 10), K.gold, 0, 2.98, 0, 0.24, 0.24, 0.24);
  return {
    group: g, hitHeight: 3.1, pulse: true,
    tick: (_dt, time, beat, _placed, _now, active) => {
      const e = active ? beat.energy : 0;
      core.position.y = 1.6 + Math.sin(time * 1.6) * 0.12;
      core.rotation.y += _dt * (0.6 + e);
      ring.rotation.z += _dt * 0.8;
      coreGlow.emissiveIntensity = 1.4 + Math.sin(time * 2.4) * 0.25 + e * 0.6;
      (glowFloor.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.45 + 0.2 * Math.sin(time * 2) + e * 0.4;
      dome.rotation.y = Math.sin(time * 0.4) * 0.02;
      void crystals;
    },
  };
}

export function buildFusion(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const stone = M(ctx, '#8d86b8', { rough: 0.8 });
  const coreGlow = G(ctx, accent, 1.9);
  part(g, geo.cyl(8), K.stone, 0, 0.11, 0, 2.6, 0.22, 2.6, 0, Math.PI / 8, 0);
  part(g, geo.cyl(8), stone, 0, 0.34, 0, 2.1, 0.22, 2.1, 0, Math.PI / 8, 0);
  part(g, geo.cyl(8), K.stoneDark, 0, 0.55, 0, 1.55, 0.2, 1.55, 0, Math.PI / 8, 0);
  const pillars: THREE.Vector3[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    const [x, z] = ringPos(1.9, a);
    pillars.push(new THREE.Vector3(x, 0, z));
    part(g, geo.cyl(6, 0.82), stone, x, 1.7, z, 0.36, 2.45, 0.36);
    part(g, geo.torus(0.2, Math.PI * 2, 8, 18), G(ctx, accent, 1.1), x, 1.25, z, 0.36, 0.36, 0.5, Math.PI / 2, 0, 0, false);
    part(g, geo.torus(0.2, Math.PI * 2, 8, 18), G(ctx, accent, 1.1), x, 2.05, z, 0.34, 0.34, 0.5, Math.PI / 2, 0, 0, false);
    part(g, geo.octa(), G(ctx, accent, 1.5), x, 3.15, z, 0.2, 0.42, 0.2);
    part(g, geo.cyl(8), K.stoneLight, x, 0.78, z, 0.44, 0.24, 0.44);
  }
  // core + orbiting rings
  const core = new THREE.Group();
  core.position.y = 1.65;
  g.add(core);
  part(core, geo.sphere(22, 16), coreGlow, 0, 0, 0, 0.6, 0.6, 0.6, 0, 0, 0, false);
  part(core, geo.sphere(14, 10), G(ctx, '#ffffff', 1.8), 0, 0, 0, 0.28, 0.28, 0.28, 0, 0, 0, false);
  const r1 = new THREE.Group();
  const r2 = new THREE.Group();
  core.add(r1, r2);
  part(r1, geo.torus(0.07, Math.PI * 2, 8, 34), G(ctx, '#ffffff', 1.4), 0, 0, 0, 0.98, 0.98, 0.98, Math.PI / 2, 0, 0, false);
  part(r2, geo.torus(0.07, Math.PI * 2, 8, 34), G(ctx, '#ffe08a', 1.4), 0, 0, 0, 1.28, 1.28, 1.28, Math.PI / 2, 0, 0, false);
  const runeRing = part(g, geo.torus(0.06, Math.PI * 2, 8, 36), G(ctx, accent, 1.2), 0, 0.67, 0, 1.5, 1.5, 0.5, Math.PI / 2, 0, 0, false);
  return {
    group: g, hitHeight: 3.3, pulse: true,
    tick: (dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      core.position.y = 1.65 + Math.sin(time * 1.5) * 0.14;
      core.rotation.y += dt * (0.7 + e);
      r1.rotation.set(time * 0.9, 0, time * 0.5);
      r2.rotation.set(-time * 0.6, time * 0.7, 0);
      coreGlow.emissiveIntensity = 1.6 + Math.sin(time * 3) * 0.3 + e * 0.8;
      runeRing.rotation.z += dt * 0.5;
      (runeRing.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.0 + Math.sin(time * 2.2) * 0.3 + e * 0.5;
    },
  };
}

export function buildTemple(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const sand = M(ctx, '#d9c7a3', { rough: 0.85 });
  const sandDark = M(ctx, '#bca886', { rough: 0.9 });
  const doorGlow = G(ctx, accent, 1.3);
  part(g, geo.rounded(0.12, 2), sand, 0, 0.16, 0, 5.3, 0.32, 5.3);
  part(g, geo.rounded(0.12, 2), sandDark, 0, 0.48, 0, 4.3, 0.32, 4.3);
  part(g, geo.rounded(0.1, 2), sand, 0, 0.8, 0, 3.3, 0.32, 3.3);
  // shrine body
  part(g, geo.rounded(0.2, 2), K.stoneLight, 0, 1.68, -0.1, 2.1, 1.4, 1.9);
  part(g, geo.rounded(0.25, 2), M(ctx, '#4a3a5a'), 0, 1.55, 0.86, 0.8, 1.0, 0.14);
  part(g, geo.rounded(0.25, 2), doorGlow, 0, 1.52, 0.94, 0.54, 0.76, 0.06, 0, 0, 0, false);
  // columns
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    part(g, geo.cyl(12, 0.85), K.stoneLight, sx * 1.62, 1.62, sz * 1.55 - 0.1, 0.2, 1.7, 0.2);
    part(g, geo.rounded(0.15, 2), K.stoneLight, sx * 1.62, 2.5, sz * 1.55 - 0.1, 0.52, 0.16, 0.52);
    part(g, geo.rounded(0.15, 2), sandDark, sx * 1.62, 0.98, sz * 1.55 - 0.1, 0.52, 0.14, 0.52);
  }
  // stepped pyramid roof
  part(g, geo.cone(4), M(ctx, '#7fa88a'), 0, 2.85, -0.1, 2.5, 0.85, 2.5, 0, Math.PI / 4, 0);
  part(g, geo.cone(4), M(ctx, '#6c9780'), 0, 3.38, -0.1, 1.45, 0.55, 1.45, 0, Math.PI / 4, 0);
  part(g, geo.cone(4), K.gold, 0, 3.76, -0.1, 0.6, 0.3, 0.6, 0, Math.PI / 4, 0);
  const orb = part(g, geo.sphere(18, 12), G(ctx, '#ffe08a', 1.6), 0, 4.25, -0.1, 0.3, 0.3, 0.3, 0, 0, 0, false);
  const halo = part(g, geo.torus(0.12, Math.PI * 2, 8, 26), G(ctx, '#fff3c4', 1.5), 0, 4.25, -0.1, 0.55, 0.55, 0.55, Math.PI / 2 + 0.25, 0, 0, false);
  // vines & moss
  for (let i = 0; i < 4; i++) {
    const sx = i % 2 ? 1 : -1;
    const sz = i < 2 ? 1 : -1;
    part(g, geo.torus(0.16, Math.PI * 0.8, 6, 18), K.leaf, sx * 1.62, 1.5 + (i % 2) * 0.3, sz * 1.55 - 0.1, 0.3, 0.55, 0.3, 0.3 * sz, 0.8 * sx, 0.4, false);
  }
  part(g, geo.sphere(12, 8), K.leafDark, -1.2, 0.98, 1.1, 0.3, 0.12, 0.3);
  part(g, geo.sphere(12, 8), K.leaf, 1.25, 0.98, 0.9, 0.24, 0.1, 0.24);
  // rune stones
  for (const side of [-1, 1]) {
    part(g, geo.octa(), G(ctx, accent, 1.2), side * 2.35, 0.55, 1.5, 0.13, 0.3, 0.13);
  }
  // hanging lanterns + petals on the steps
  const lanterns: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    part(g, geo.cyl(6), K.woodDark, sx * 1.62, 2.35, 1.45, 0.02, 0.42, 0.02, 0, 0, 0, false);
    lanterns.push(part(g, geo.sphere(12, 8), G(ctx, '#ffdf9a', 1.5), sx * 1.62, 2.08, 1.45, 0.13, 0.16, 0.13, 0, 0, 0, false));
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + 0.4;
    part(g, geo.sphere(8, 6), M(ctx, i % 2 ? '#ffb3d1' : '#ffe08a'), Math.cos(a) * 1.9, 0.36, 1.9 + Math.sin(a) * 0.5, 0.07, 0.025, 0.05, 0, a, 0, false);
  }
  return {
    group: g, hitHeight: 3.8, pulse: true,
    tick: (dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      orb.position.y = 4.25 + Math.sin(time * 1.7) * 0.1;
      orb.rotation.y += dt * 0.8;
      halo.rotation.z += dt * 0.5;
      (orb.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.4 + 0.25 * Math.sin(time * 2.5) + e * 0.7;
      doorGlow.emissiveIntensity = 1.15 + 0.2 * Math.sin(time * 2) + e * 0.4;
      for (let i = 0; i < lanterns.length; i++) lanterns[i].position.y = 2.08 + Math.sin(time * 1.8 + i * 1.6) * 0.04;
    },
  };
}

export function buildPortal(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const ringMat = M(ctx, '#d9c2ff', { rough: 0.35, metal: 0.3, emissive: '#6a3fd0', emissiveIntensity: 0.35 });
  part(g, geo.cyl(24), K.stoneLight, 0, 0.15, 0, 2.3, 0.3, 2.3);
  part(g, geo.cyl(24), M(ctx, '#b9a8e8'), 0, 0.42, 0, 1.8, 0.26, 1.8);
  part(g, geo.torus(0.12, Math.PI * 2, 8, 34), G(ctx, accent, 1.1), 0, 0.5, 0, 1.75, 1.75, 0.7, Math.PI / 2, 0, 0, false);
  // standing ring
  part(g, geo.torus(0.24, Math.PI * 2, 10, 40), ringMat, 0, 2.35, 0, 1.85, 1.85, 1.85);
  // portal surface
  const portalMat = B(ctx, '#9a6bff', 0.85);
  const disc = part(g, geo.circle(36), portalMat, 0, 2.35, 0.02, 1.62, 1.62, 1, 0, 0, 0, false);
  const swirl = new THREE.Group();
  swirl.position.set(0, 2.35, 0.06);
  g.add(swirl);
  const swirlMat = G(ctx, '#7bdcff', 1.6);
  for (let i = 0; i < 3; i++) {
    part(swirl, geo.torus(0.15, Math.PI * 1.4, 6, 22), swirlMat, 0, 0, i * 0.01, 0.5 + i * 0.33, 0.5 + i * 0.33, 0.4, 0, 0, i * 2.1, false);
  }
  const sparks: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    sparks.push(part(swirl, geo.octa(), G(ctx, i % 2 ? '#ffe08a' : '#ff9ff3', 1.5), Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0.08, 0.08, 0.08, 0.08, 0, 0, 0, false));
  }
  // rune crystals around the ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    part(g, geo.octa(), G(ctx, accent, 1.3), Math.cos(a) * 1.85, 2.35 + Math.sin(a) * 1.85, 0, 0.11, 0.2, 0.11, 0, 0, a);
  }
  for (const side of [-1, 1]) {
    part(g, geo.octa(), G(ctx, '#b7a6ff', 1.4), side * 1.95, 1.05, 0.4, 0.2, 0.62, 0.2, 0, 0, side * 0.3);
    part(g, geo.cyl(10), K.stoneDark, side * 1.95, 0.62, 0.4, 0.3, 0.2, 0.3);
  }
  return {
    group: g, hitHeight: 4.4,
    tick: (dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      swirl.rotation.z = time * (0.5 + e * 0.6);
      const s = 1 + Math.sin(time * 2.2) * 0.04 + e * 0.05;
      disc.scale.set(1.62 * s, 1.62 * s, 1);
      portalMat.opacity = 0.75 + 0.12 * Math.sin(time * 2.8) + e * 0.1;
      swirlMat.emissiveIntensity = 1.4 + Math.sin(time * 3) * 0.3;
      for (let i = 0; i < sparks.length; i++) {
        const a = time * 1.3 + (i / sparks.length) * Math.PI * 2;
        sparks[i].position.set(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0.08);
      }
      void dt;
    },
  };
}

export function buildNursery(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const blanket = M(ctx, '#ffe0ec');
  const stripe = M(ctx, '#000000');
  stripe.color.set(accent).lerp(new THREE.Color('#ffffff'), 0.35);
  // cradle
  part(g, geo.rounded(0.3, 3), K.wood, 0, 0.26, 0, 2.7, 0.3, 2.0);
  for (const side of [-1, 1]) {
    part(g, geo.torus(0.14, Math.PI * 0.9, 8, 22), K.woodDark, side * 1.0, 0.08, 0, 0.85, 0.5, 1.4, 0, Math.PI / 2, Math.PI / 2, false);
  }
  part(g, geo.cyl(18, 1.18), M(ctx, '#fff4e2'), 0, 0.72, 0, 1.05, 0.72, 0.82);
  part(g, geo.torus(0.14, Math.PI * 2, 8, 28), stripe, 0, 0.42, 0, 1.04, 0.82, 0.7, Math.PI / 2, 0, 0, false);
  part(g, geo.sphere(16, 10), blanket, 0, 1.1, 0, 0.82, 0.26, 0.62, 0, 0, 0, false);
  // hood
  part(g, geo.torus(0.16, Math.PI, 8, 26), stripe, 0, 1.0, -0.5, 0.95, 1.1, 0.9, 0, 0, 0);
  part(g, geo.sphere(14, 8), K.gold, 0, 1.95, -0.5, 0.1, 0.1, 0.1, 0, 0, 0, false);
  // mobile
  part(g, geo.cyl(8), K.wood, -1.05, 1.25, -0.7, 0.05, 1.7, 0.05);
  const mobile = new THREE.Group();
  mobile.position.set(-1.05, 2.12, -0.7);
  g.add(mobile);
  part(mobile, geo.box(), K.wood, -0.45, 0, 0, 0.95, 0.05, 0.05);
  part(mobile, geo.box(), K.wood, -0.95, 0, 0, 0.05, 0.05, 0.95);
  const stars: THREE.Mesh[] = [];
  const starCols = ['#ffd166', '#ff9ff3', '#7bdcff', '#b7f5a8'];
  for (let i = 0; i < 4; i++) {
    const sx = -(i % 2) * 0.5 + (i < 2 ? -0.1 : -0.8);
    const sz = i < 2 ? -0.85 : -0.1;
    part(mobile, geo.cyl(6), K.cream, sx, 0.15, sz, 0.012, 0.32, 0.012, 0, 0, 0, false);
    stars.push(part(mobile, geo.octa(), G(ctx, starCols[i], 1.3), sx, 0.02, sz, 0.1, 0.15, 0.1, 0, 0, 0, false));
  }
  return {
    group: g, hitHeight: 2.3,
    ready: (placed, now) => !!placed.hatch && now >= placed.hatch.readyAt,
    tick: (dt, time, _b, placed, _now, _active) => {
      mobile.rotation.y = Math.sin(time * 0.7) * 0.5;
      const hatching = !!placed.hatch;
      for (let i = 0; i < stars.length; i++) {
        stars[i].position.y = 0.02 + Math.sin(time * (hatching ? 4 : 1.5) + i * 1.5) * 0.03;
        stars[i].rotation.y += dt * (hatching ? 3 : 1.2);
      }
    },
  };
}

export function buildFarm(ctx: BuildCtx): BuiltModel {
  const { geo, def, placed } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const hw = def.w; // half width in world units (2 cells = 4 wide -> half 2)
  const hd = def.h;
  const W = def.w * 2;
  const D = def.h * 2;
  const icon = def.icon;
  // frame + soil bed
  part(g, geo.rounded(0.2, 2), K.wood, 0, 0.08, 0, W - 0.25, 0.16, D - 0.25);
  part(g, geo.rounded(0.2, 2), M(ctx, '#7a563c', { rough: 0.95 }), 0, 0.19, 0, W - 0.55, 0.18, D - 0.55);
  // fence / low wall around the bed (greenhouse has its own glass frame)
  const fx = W / 2 - 0.12;
  const fz = D / 2 - 0.12;
  if (icon !== 'farm-greenhouse') {
    const postMat = icon === 'farm-terrace' ? K.stoneLight : K.woodDark;
    const railMat = icon === 'farm-terrace' ? K.stone : K.wood;
    const posts: [number, number][] = [
      [-fx, -fz], [0, -fz], [fx, -fz],
      [-fx, 0], [fx, 0],
      [-fx, fz], [-0.55, fz], [0.55, fz], [fx, fz],
    ];
    for (const [px, pz] of posts) {
      part(g, geo.rounded(0.15, 1), postMat, px, 0.42, pz, 0.14, 0.62, 0.14);
      part(g, geo.sphere(8, 6), K.gold, px, 0.76, pz, 0.07, 0.07, 0.07, 0, 0, 0, false);
    }
    for (const y of [0.32, 0.5]) {
      part(g, geo.box(), railMat, 0, y, -fz, fx * 2, 0.06, 0.06);
      part(g, geo.box(), railMat, -fx, y, 0, 0.06, 0.06, fz * 2);
      part(g, geo.box(), railMat, fx, y, 0, 0.06, 0.06, fz * 2);
      const seg = fx - 0.55;
      part(g, geo.box(), railMat, -(fx + 0.55) / 2, y, fz, seg, 0.06, 0.06);
      part(g, geo.box(), railMat, (fx + 0.55) / 2, y, fz, seg, 0.06, 0.06);
    }
  }
  if (icon === 'farm-terrace') {
    // stone steps at the front
    part(g, geo.rounded(0.15, 2), K.stoneLight, 0, 0.14, D / 2 + 0.12, 1.5, 0.16, 0.42);
    part(g, geo.rounded(0.15, 2), K.stone, 0, 0.07, D / 2 + 0.42, 1.7, 0.14, 0.36);
  }
  if (icon === 'farm-meadow') {
    // flowers around the edge + a scarecrow at the back
    const cols = ['#ff8fab', '#ffe08a', '#b7a6ff', '#ffffff'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const px = Math.cos(a) * (W / 2 + 0.28);
      const pz = Math.sin(a) * (D / 2 + 0.28);
      part(g, geo.cyl(6), K.leaf, px, 0.12, pz, 0.02, 0.24, 0.02, 0, 0, 0, false);
      part(g, geo.sphere(8, 6), G(ctx, cols[i % 4], 0.6), px, 0.25, pz, 0.085, 0.06, 0.085, 0, 0, 0, false);
    }
    part(g, geo.cyl(8), K.woodDark, 0, 0.85, -D / 2 - 0.15, 0.05, 1.7, 0.05);
    part(g, geo.box(), K.woodDark, 0, 1.25, -D / 2 - 0.15, 0.95, 0.06, 0.06);
    part(g, geo.sphere(12, 8), M(ctx, '#f3dfae'), 0, 1.55, -D / 2 - 0.15, 0.19, 0.2, 0.19);
    part(g, geo.cone(12), M(ctx, '#d9a441'), 0, 1.8, -D / 2 - 0.15, 0.34, 0.3, 0.34);
    part(g, geo.rounded(0.2, 1), M(ctx, ctx.accent), 0, 1.02, -D / 2 - 0.15, 0.44, 0.5, 0.16);
    for (const sx of [-1, 1]) part(g, geo.sphere(8, 6), M(ctx, '#f3dfae'), sx * 0.46, 1.25, -D / 2 - 0.15, 0.08, 0.08, 0.08, 0, 0, 0, false);
  }
  if (icon === 'farm-greenhouse') {
    const glassMat = glass(ctx, '#d9f5ff', 0.26);
    part(g, geo.hemi(20), glassMat, 0, 0.26, 0, hw - 0.08, 1.55, hd - 0.08, 0, 0, 0, false);
    for (let i = 0; i < 3; i++) {
      part(g, geo.torus(0.035, Math.PI, 6, 24), K.cream, 0, 0.27, -(hd - 0.6) + i * (hd - 0.6), hw - 0.1, 1.52, hd - 0.1, 0, Math.PI / 2, 0, false);
    }
    part(g, geo.box(), K.cream, 0, 1.82, 0, 0.08, 0.08, (hd - 0.1) * 2);
    // door frame + glass door at the front
    const dz = hd - 0.12;
    for (const sx of [-1, 1]) part(g, geo.rounded(0.12, 1), K.cream, sx * 0.42, 0.72, dz, 0.1, 1.1, 0.12);
    part(g, geo.rounded(0.12, 1), K.cream, 0, 1.3, dz, 0.94, 0.1, 0.12);
    part(g, geo.rounded(0.2, 1), glass(ctx, '#e6fbff', 0.4), 0, 0.72, dz + 0.02, 0.72, 1.0, 0.06, 0, 0, 0, false);
    part(g, geo.sphere(8, 6), K.gold, 0.28, 0.74, dz + 0.08, 0.05, 0.05, 0.04, 0, 0, 0, false);
    // flower pots by the door
    for (const sx of [-1, 1]) {
      part(g, geo.cyl(10, 1.2), M(ctx, COL.terracotta), sx * 1.15, 0.34, D / 2 + 0.2, 0.16, 0.24, 0.16);
      part(g, geo.sphere(10, 8), K.leaf, sx * 1.15, 0.52, D / 2 + 0.2, 0.2, 0.16, 0.2);
      part(g, geo.sphere(8, 6), G(ctx, sx < 0 ? '#ff8fab' : '#ffe08a', 0.7), sx * 1.15, 0.64, D / 2 + 0.2, 0.09, 0.07, 0.09, 0, 0, 0, false);
    }
  }
  if (icon === 'farm-orchard') {
    for (const sx of [-1, 1]) {
      part(g, geo.cyl(10, 0.8), K.woodDark, sx * (hw - 0.75), 0.95, -(hd - 0.75), 0.13, 1.4, 0.13);
      part(g, geo.sphere(14, 10), K.leaf, sx * (hw - 0.75), 1.95, -(hd - 0.75), 0.62, 0.52, 0.62);
      part(g, geo.sphere(12, 8), K.leafDark, sx * (hw - 0.55), 2.12, -(hd - 0.95), 0.4, 0.34, 0.4);
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + (sx > 0 ? 0.5 : 0);
        part(g, geo.sphere(10, 8), G(ctx, ctx.accent, 0.5), sx * (hw - 0.75) + Math.cos(a) * 0.42, 1.78 + (i % 2) * 0.16, -(hd - 0.75) + Math.sin(a) * 0.42, 0.15, 0.15, 0.15, 0, 0, 0, false);
      }
    }
    // fruit basket at the front
    part(g, geo.cyl(12, 1.25), K.wood, -hw + 0.55, 0.36, hd - 0.45, 0.24, 0.22, 0.24);
    part(g, geo.torus(0.14, Math.PI * 2, 6, 18), K.woodDark, -hw + 0.55, 0.47, hd - 0.45, 0.24, 0.24, 0.5, Math.PI / 2, 0, 0, false);
    for (let i = 0; i < 3; i++) part(g, geo.sphere(10, 8), G(ctx, ctx.accent, 0.5), -hw + 0.45 + i * 0.1, 0.5, hd - 0.45 + (i % 2) * 0.08, 0.1, 0.1, 0.1, 0, 0, 0, false);
  }
  // watering can prop
  if (icon !== 'farm-greenhouse') {
    const wx = W / 2 - 0.55;
    const wz = D / 2 - 0.42;
    part(g, geo.cyl(12), K.stoneLight, wx, 0.36, wz, 0.17, 0.26, 0.17);
    part(g, geo.cyl(8, 0.5), K.stoneLight, wx - 0.22, 0.4, wz, 0.05, 0.34, 0.05, 0, 0, 1.0);
    part(g, geo.torus(0.2, Math.PI * 1.2, 6, 16), K.stoneLight, wx + 0.14, 0.42, wz, 0.16, 0.16, 0.16, 0, 0, 0.4, false);
  }
  // plots
  const farm = def.farm!;
  const n = farm.plots;
  type PlotGroup = {
    group: THREE.Group; bulbMat: THREE.MeshStandardMaterial; cropId: string;
    shapes: Record<string, THREE.Object3D>; spark: THREE.Mesh;
  };
  const plotGroups: PlotGroup[] = [];
  const cols = Math.min(n, def.w >= 3 ? 3 : 2);
  const rows = Math.ceil(n / cols);
  // keep every plot inside the fence
  const spanX = hw * 0.82;
  const spanZ = hd * 0.82;
  const sparkMat = G(ctx, '#fff3c4', 1.7);
  for (let i = 0; i < n; i++) {
    const ci = i % cols;
    const ri = Math.floor(i / cols);
    const px = cols === 1 ? 0 : (ci / (cols - 1) - 0.5) * spanX * 1.6;
    const pz = rows === 1 ? 0 : (ri / (rows - 1) - 0.5) * spanZ * 1.5;
    // soil mound + furrow ridges
    part(g, geo.sphere(14, 8), M(ctx, '#5a3d2b', { rough: 1 }), px, 0.25, pz, 0.46, 0.1, 0.46, 0, 0, 0, false);
    for (const dz of [-0.3, 0.3]) part(g, geo.sphere(10, 6), M(ctx, '#4a3122', { rough: 1 }), px, 0.23, pz + dz, 0.34, 0.06, 0.09, 0, 0, 0, false);
    const pg = new THREE.Group();
    pg.position.set(px, 0.3, pz);
    pg.visible = false;
    g.add(pg);
    const leafMat = M(ctx, '#4fae5a');
    const bulbMat = G(ctx, '#ffcc66', 0.25);
    // stem + leaves
    part(pg, geo.cyl(8, 0.75), leafMat, 0, 0.22, 0, 0.055, 0.46, 0.055);
    part(pg, geo.sphere(10, 6), leafMat, 0.16, 0.3, 0, 0.2, 0.06, 0.11, 0, 0, 0.5);
    part(pg, geo.sphere(10, 6), leafMat, -0.16, 0.24, 0.04, 0.2, 0.06, 0.11, 0, 0, -0.5);
    part(pg, geo.sphere(10, 6), leafMat, 0.0, 0.36, -0.14, 0.18, 0.055, 0.11, 0.5, 0, 0);
    // crop shapes: only the shape for the planted crop is visible
    const shapes: Record<string, THREE.Object3D> = {};
    const berries = new THREE.Group();
    for (let b = 0; b < 3; b++) {
      const a = b * 2.1 + 0.4;
      part(berries, geo.sphere(12, 8), bulbMat, Math.cos(a) * 0.15, 0.46 + (b === 0 ? 0.08 : 0), Math.sin(a) * 0.15, 0.13, 0.13, 0.13, 0, 0, 0, false);
    }
    pg.add(berries);
    shapes.sunberry = berries;
    const corn = new THREE.Group();
    part(corn, geo.capsule(10), bulbMat, 0, 0.56, 0, 0.1, 0.17, 0.1, 0, 0, 0.12, false);
    part(corn, geo.sphere(10, 6), leafMat, 0.1, 0.44, 0, 0.16, 0.05, 0.09, 0, 0, 0.9, false);
    part(corn, geo.sphere(10, 6), leafMat, -0.1, 0.44, 0, 0.16, 0.05, 0.09, 0, 0, -0.9, false);
    pg.add(corn);
    shapes.glowcorn = corn;
    const root = new THREE.Group();
    part(root, geo.sphere(12, 8), bulbMat, 0, 0.16, 0.06, 0.2, 0.17, 0.2, 0, 0, 0, false);
    part(root, geo.sphere(10, 6), leafMat, 0.12, 0.34, 0, 0.17, 0.05, 0.09, 0, 0, 0.7, false);
    part(root, geo.sphere(10, 6), leafMat, -0.12, 0.34, 0, 0.17, 0.05, 0.09, 0, 0, -0.7, false);
    pg.add(root);
    shapes.emberroot = root;
    const melon = new THREE.Group();
    part(melon, geo.sphere(14, 10), bulbMat, 0, 0.36, 0.06, 0.27, 0.25, 0.27, 0, 0, 0, false);
    part(melon, geo.torus(0.12, Math.PI * 2, 6, 20), leafMat, 0, 0.36, 0.06, 0.27, 0.27, 0.4, 0, 0, 0.5, false);
    pg.add(melon);
    shapes.moonmelon = melon;
    const pear = new THREE.Group();
    for (let b = 0; b < 3; b++) {
      const a = b * 2.1 + 0.4;
      part(pear, geo.octa(), bulbMat, Math.cos(a) * 0.15, 0.46 + (b === 0 ? 0.08 : 0), Math.sin(a) * 0.15, 0.11, 0.17, 0.11, 0, 0, 0, false);
    }
    pg.add(pear);
    shapes.crystalpear = pear;
    // ready sparkle
    const spark = part(pg, geo.octa(), sparkMat, 0, 0.86, 0, 0.07, 0.11, 0.07, 0, 0, 0, false);
    spark.visible = false;
    // crop tag on a little stake
    part(g, geo.cyl(6), K.woodDark, px + 0.34, 0.36, pz + 0.34, 0.018, 0.34, 0.018, 0, 0, 0, false);
    part(g, geo.rounded(0.15, 1), bulbMat, px + 0.34, 0.54, pz + 0.34, 0.16, 0.12, 0.03, 0, 0.5, 0, false);
    plotGroups.push({ group: pg, bulbMat, cropId: '', shapes, spark });
  }
  const defaultCrop = farm.recipes[0];
  return {
    group: g, hitHeight: 2.0,
    ready: (p, now) => !!p.farm && p.farm.plots.some((pl) => !!pl && now >= pl.readyAt),
    tick: (_dt, time, beat, p, now, active) => {
      const plots = p.farm?.plots ?? [];
      for (let i = 0; i < plotGroups.length; i++) {
        const pg = plotGroups[i];
        const pl = plots[i];
        if (!pl) {
          pg.group.visible = false;
          continue;
        }
        pg.group.visible = true;
        const crop = FOODS[pl.cropId] ?? FOODS[defaultCrop];
        if (pg.cropId !== pl.cropId) {
          pg.cropId = pl.cropId;
          pg.bulbMat.color.set(crop.color);
          pg.bulbMat.emissive.set(crop.color);
          for (const key of Object.keys(pg.shapes)) pg.shapes[key].visible = key === pl.cropId;
          if (!pg.shapes[pl.cropId]) pg.shapes.sunberry.visible = true;
        }
        const prog = clamp((now - pl.plantedAt) / Math.max(1, pl.readyAt - pl.plantedAt), 0, 1);
        const ready = prog >= 1;
        const s = 0.35 + prog * 0.8;
        const bounce = ready ? Math.abs(Math.sin(time * 4 + i * 1.3)) * 0.06 : 0;
        pg.group.scale.set(s, s + bounce, s);
        pg.bulbMat.emissiveIntensity = ready ? 0.9 + 0.45 * Math.sin(time * 5 + i) + (active ? beat.energy * 0.3 : 0) : 0.12;
        pg.group.rotation.z = Math.sin(time * 2 + i * 2) * 0.04;
        pg.spark.visible = ready;
        if (ready) {
          pg.spark.position.y = 0.86 + Math.sin(time * 3 + i) * 0.08;
          pg.spark.rotation.y = time * 1.6 + i;
        }
      }
      void placed;
    },
  };
}

export function buildKitchen(ctx: BuildCtx): BuiltModel {
  const { geo, def, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const bw = Math.min(def.w * 2 - 0.8, 3.2);
  const bd = Math.min(def.h * 2 - 0.8, 3.2);
  const wallMat = M(ctx, '#fff0d4');
  const roofMat = M(ctx, COL.roofRed);
  part(g, geo.rounded(0.25, 2), K.stone, 0, 0.12, 0, bw + 0.35, 0.24, bd + 0.35);
  part(g, geo.rounded(0.25, 3), wallMat, 0, 0.82, 0, bw, 1.25, bd);
  part(g, geo.rounded(0.2, 2), K.wood, 0, 0.36, 0, bw + 0.06, 0.24, bd + 0.06);
  // roof
  part(g, geo.cone(4), roofMat, 0, 2.02, 0, bw * 0.82, 1.05, bd * 0.82, 0, Math.PI / 4, 0);
  part(g, geo.cone(4), M(ctx, '#c24e36'), 0, 2.52, 0, bw * 0.42, 0.5, bd * 0.42, 0, Math.PI / 4, 0);
  // door + window
  part(g, geo.rounded(0.3, 2), K.woodDark, -bw * 0.16, 0.78, bd / 2, 0.56, 0.86, 0.12);
  part(g, geo.sphere(8, 6), K.gold, -bw * 0.16 + 0.16, 0.8, bd / 2 + 0.07, 0.05, 0.05, 0.04, 0, 0, 0, false);
  const winGlow = G(ctx, '#ffdf9a', 1.3);
  part(g, geo.rounded(0.3, 2), winGlow, bw * 0.22, 0.98, bd / 2 + 0.01, 0.52, 0.44, 0.06, 0, 0, 0, false);
  part(g, geo.box(), K.woodDark, bw * 0.22, 0.98, bd / 2 + 0.04, 0.5, 0.05, 0.04, 0, 0, 0, false);
  part(g, geo.box(), K.woodDark, bw * 0.22, 0.98, bd / 2 + 0.04, 0.05, 0.44, 0.04, 0, 0, 0, false);
  // chimney + smoke puffs
  part(g, geo.rounded(0.15, 1), K.stoneDark, -bw * 0.26, 2.35, -bd * 0.18, 0.36, 1.0, 0.36);
  part(g, geo.box(), K.stone, -bw * 0.26, 2.88, -bd * 0.18, 0.48, 0.12, 0.48);
  const smoke: THREE.Mesh[] = [];
  const smokeMat = M(ctx, '#ffffff', { transparent: true, opacity: 0.45, rough: 1 });
  for (let i = 0; i < 4; i++) {
    smoke.push(part(g, geo.sphere(10, 8), smokeMat.clone(), -bw * 0.26, 3.0, -bd * 0.18, 0.16, 0.16, 0.16, 0, 0, 0, false));
  }
  ctx.bag.add(smoke[0].material as THREE.Material);
  // hanging herbs by the door + a plate on the sill
  for (let i = 0; i < 3; i++) {
    part(g, geo.cyl(6), K.leafDark, bw * 0.42 + i * 0.1, 1.28, bd / 2 + 0.02, 0.03, 0.24, 0.03, 0, 0, 0, false);
    part(g, geo.sphere(8, 6), i % 2 ? K.leaf : M(ctx, '#ff8fab'), bw * 0.42 + i * 0.1, 1.14, bd / 2 + 0.02, 0.07, 0.09, 0.05, 0, 0, 0, false);
  }
  part(g, geo.cyl(14), K.cream, bw * 0.22, 0.74, bd / 2 + 0.12, 0.16, 0.04, 0.16);
  part(g, geo.sphere(10, 8), G(ctx, accent, 0.4), bw * 0.22, 0.79, bd / 2 + 0.12, 0.09, 0.07, 0.09, 0, 0, 0, false);
  // pot + fire glow at the side
  const px = bw / 2 + 0.35;
  const pz = bd * 0.28;
  part(g, geo.sphere(14, 10), K.pot, px, 0.42, pz, 0.42, 0.34, 0.42);
  part(g, geo.torus(0.16, Math.PI * 2, 8, 22), K.stoneDark, px, 0.66, pz, 0.4, 0.4, 0.5, Math.PI / 2, 0, 0);
  const soupMat = G(ctx, accent, 0.8);
  part(g, geo.cyl(16), soupMat, px, 0.7, pz, 0.33, 0.04, 0.33, 0, 0, 0, false);
  const fireMat = G(ctx, '#ff9a3d', 1.6);
  for (let i = 0; i < 3; i++) {
    part(g, geo.box(), K.woodDark, px + Math.cos(i * 2.1) * 0.12, 0.1, pz + Math.sin(i * 2.1) * 0.12, 0.5, 0.09, 0.09, 0, i * 1.1, 0);
  }
  part(g, geo.cone(10), fireMat, px, 0.16, pz, 0.16, 0.34, 0.16, 0, 0, 0, false);
  // steam puffs rising from the pot
  const steam: THREE.Mesh[] = [];
  const steamMat = M(ctx, '#ffffff', { transparent: true, opacity: 0.35, rough: 1 });
  for (let i = 0; i < 3; i++) {
    const sm = part(g, geo.sphere(8, 6), steamMat.clone(), px, 0.8, pz, 0.1, 0.1, 0.1, 0, 0, 0, false);
    ctx.bag.add(sm.material as THREE.Material);
    steam.push(sm);
  }
  return {
    group: g, hitHeight: 3.0,
    ready: (p, now) => !!p.farm && p.farm.plots.some((pl) => !!pl && now >= pl.readyAt),
    tick: (_dt, time, _beat, p, now, active) => {
      for (let i = 0; i < steam.length; i++) {
        const k = (time * 0.5 + i / steam.length) % 1;
        steam[i].position.set(px + Math.sin(time * 1.5 + i * 2) * 0.08, 0.8 + k * 0.6, pz + Math.cos(time + i) * 0.05);
        const sc = 0.07 + k * 0.14;
        steam[i].scale.setScalar(sc);
        (steam[i].material as THREE.MeshStandardMaterial).opacity = 0.4 * (1 - k);
      }
      for (let i = 0; i < smoke.length; i++) {
        const k = ((time * 0.35 + i / smoke.length) % 1);
        smoke[i].position.y = 3.0 + k * 1.1;
        smoke[i].position.x = -bw * 0.26 + Math.sin(time + i * 2) * 0.1 + k * 0.25;
        const sc = 0.12 + k * 0.26;
        smoke[i].scale.setScalar(sc);
        (smoke[i].material as THREE.MeshStandardMaterial).opacity = 0.5 * (1 - k);
      }
      const cooking = !!p.farm?.plots.some((pl) => !!pl);
      const ready = !!p.farm?.plots.some((pl) => !!pl && now >= pl.readyAt);
      fireMat.emissiveIntensity = (cooking ? 1.6 : 0.6) + Math.sin(time * 9) * 0.25;
      soupMat.emissiveIntensity = cooking ? (ready ? 1.4 : 0.6 + Math.sin(time * 4) * 0.2) + (active ? 0.1 : 0) : 0.15;
      void winGlow;
    },
  };
}

export function buildVault(ctx: BuildCtx): BuiltModel {
  const { geo } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const chest = M(ctx, '#c98a3a', { rough: 0.5, metal: 0.25 });
  part(g, geo.rounded(0.2, 2), K.stone, 0, 0.14, 0, 3.0, 0.28, 2.6);
  part(g, geo.rounded(0.3, 3), chest, 0, 1.05, 0, 2.3, 1.3, 1.8);
  part(g, geo.hemi(20), M(ctx, '#b5742c', { rough: 0.5, emissive: '#5a3410', emissiveIntensity: 0.3 }), 0, 1.7, 0, 1.16, 0.78, 0.91);
  for (const x of [-0.75, 0, 0.75]) part(g, geo.rounded(0.15, 1), K.gold, x, 1.05, 0, 0.16, 1.32, 1.86, 0, 0, 0, false);
  part(g, geo.rounded(0.15, 1), K.gold, 0, 1.72, 0, 2.34, 0.14, 1.86, 0, 0, 0, false);
  const lock = G(ctx, '#ffe08a', 1.5);
  part(g, geo.rounded(0.3, 2), lock, 0, 1.25, 0.93, 0.34, 0.38, 0.1, 0, 0, 0, false);
  // coin stacks
  for (let i = 0; i < 3; i++) {
    const cx = -1.05 + i * 0.35;
    for (let j = 0; j < 3 - i % 2; j++) {
      part(g, geo.cyl(14), K.gold, cx, 0.36 + j * 0.09, 1.32, 0.17, 0.07, 0.17, 0, 0, 0, false);
    }
  }
  // gem pile beside the chest
  const gemCols = ['#7bdcff', '#ff9ff3', '#b7f5a8'];
  for (let i = 0; i < 3; i++) {
    part(g, geo.octa(), G(ctx, gemCols[i], 1.2), 1.15 + (i % 2) * 0.16, 0.32 + (i === 1 ? 0.08 : 0), 1.05 - i * 0.12, 0.11, 0.2, 0.11, 0.1 * i, 0.4 * i, 0.15, false);
  }
  const coinMat = G(ctx, '#ffe08a', 1.4);
  return {
    group: g, hitHeight: 2.5,
    ready: (p) => !!p.gen && p.gen.stored >= 1,
    tick: (_dt, time, _beat, _p, _n, active) => {
      lock.emissiveIntensity = 1.2 + Math.sin(time * 2.2) * 0.3 + (active ? 0.15 : 0);
      coinMat.emissiveIntensity = 1.2 + Math.sin(time * 3.1) * 0.4;
    },
  };
}

export function buildWellspring(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const water = G(ctx, accent, 1.0);
  part(g, geo.cyl(20), K.stone, 0, 0.36, 0, 1.15, 0.72, 1.15);
  part(g, geo.torus(0.26, Math.PI * 2, 8, 28), K.stoneLight, 0, 0.74, 0, 1.05, 1.05, 0.8, Math.PI / 2, 0, 0);
  const pool = part(g, geo.cyl(20), water, 0, 0.7, 0, 0.84, 0.06, 0.84, 0, 0, 0, false);
  for (const side of [-1, 1]) part(g, geo.cyl(10), K.wood, side * 0.98, 1.22, 0, 0.09, 1.2, 0.09);
  part(g, geo.cyl(8), K.wood, 0, 1.8, 0, 0.06, 2.0, 0.06, 0, 0, Math.PI / 2);
  part(g, geo.cyl(8), K.woodDark, 0, 1.8, 0, 0.14, 0.3, 0.14, 0, 0, Math.PI / 2);
  part(g, geo.cone(4), M(ctx, COL.roofRed), 0, 2.3, 0, 1.55, 0.7, 1.4, 0, Math.PI / 4, 0);
  // droplets orbiting the pool
  const drops: THREE.Mesh[] = [];
  const dropMat = B(ctx, '#bfeeff', 0.75);
  for (let i = 0; i < 5; i++) drops.push(part(g, geo.sphere(10, 8), dropMat, 0, 1.2, 0, 0.07, 0.11, 0.07, 0, 0, 0, false));
  // bucket on a rope + lily pads
  const bucket = new THREE.Group();
  bucket.position.set(0.62, 1.25, 0.1);
  g.add(bucket);
  part(bucket, geo.cyl(8), K.cream, 0, 0.37, 0, 0.012, 0.54, 0.012, 0, 0, 0, false);
  part(bucket, geo.cyl(12, 1.15), K.wood, 0, 0, 0, 0.15, 0.2, 0.15);
  part(bucket, geo.torus(0.14, Math.PI * 2, 6, 16), K.gold, 0, 0.08, 0, 0.15, 0.15, 0.4, Math.PI / 2, 0, 0, false);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.5;
    part(g, geo.cyl(10), K.leaf, Math.cos(a) * 0.55, 0.75, Math.sin(a) * 0.55, 0.16, 0.02, 0.16, 0, 0, 0, false);
  }
  return {
    group: g, hitHeight: 2.7,
    ready: (p) => !!p.gen && p.gen.stored >= 1,
    tick: (_dt, time, _beat, _p, _n, active) => {
      water.emissiveIntensity = 0.85 + Math.sin(time * 2) * 0.25 + (active ? 0.15 : 0);
      pool.rotation.y = time * 0.3;
      bucket.rotation.z = Math.sin(time * 1.3) * 0.08;
      bucket.position.y = 1.25 + Math.sin(time * 1.1) * 0.03;
      for (let i = 0; i < drops.length; i++) {
        const k = (time * 0.5 + i / drops.length) % 1;
        const a = i * 1.9 + time * 0.4;
        drops[i].position.set(Math.cos(a) * (0.4 + k * 0.5), 0.85 + k * 0.9, Math.sin(a) * (0.4 + k * 0.5));
      }
    },
  };
}

export function buildEcho(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const ringMat = G(ctx, accent, 1.3);
  part(g, geo.cyl(6), K.stone, 0, 0.2, 0, 1.35, 0.4, 1.35);
  part(g, geo.cyl(6), K.stoneLight, 0, 0.56, 0, 0.95, 0.32, 0.95);
  part(g, geo.cyl(8, 0.7), K.stoneLight, 0, 1.32, 0, 0.42, 1.25, 0.42);
  const orb = part(g, geo.sphere(18, 12), G(ctx, accent, 1.7), 0, 2.25, 0, 0.3, 0.3, 0.3, 0, 0, 0, false);
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    rings.push(part(g, geo.torus(0.05, Math.PI * 2, 8, 34), ringMat, 0, 1.5 + i * 0.42, 0, 0.72 + i * 0.26, 0.72 + i * 0.26, 0.72 + i * 0.26, Math.PI / 2 + 0.3 * (i - 1), 0, 0.3 * i, false));
  }
  for (const side of [-1, 1]) part(g, geo.octa(), G(ctx, '#b7a6ff', 1.2), side * 1.05, 0.72, 0.5, 0.15, 0.36, 0.15, 0, 0, side * 0.3);
  return {
    group: g, hitHeight: 2.8, pulse: true,
    ready: (p) => !!p.gen && p.gen.stored >= 1,
    tick: (dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      orb.position.y = 2.25 + Math.sin(time * 1.8) * 0.1;
      orb.rotation.y += dt;
      ringMat.emissiveIntensity = 1.15 + Math.sin(time * 2.5) * 0.3 + e * 0.5;
      for (let i = 0; i < rings.length; i++) {
        rings[i].rotation.z += dt * (0.4 + i * 0.25);
        rings[i].rotation.y += dt * 0.3 * (i % 2 ? 1 : -1);
      }
    },
  };
}

export function buildStarlamp(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  part(g, geo.cyl(16), K.stone, 0, 0.16, 0, 0.72, 0.32, 0.72);
  part(g, geo.cyl(12, 0.6), M(ctx, '#6c5ce7'), 0, 1.4, 0, 0.14, 2.3, 0.14);
  part(g, geo.torus(0.2, Math.PI * 2, 8, 24), K.gold, 0, 2.5, 0, 0.34, 0.34, 0.34, Math.PI / 2, 0, 0, false);
  part(g, geo.cyl(10), K.gold, 0, 2.62, 0, 0.06, 0.3, 0.06);
  const starMat = G(ctx, '#ffe08a', 1.8);
  const star = new THREE.Group();
  star.position.y = 3.05;
  g.add(star);
  part(star, geo.octa(), starMat, 0, 0, 0, 0.34, 0.56, 0.14, 0, 0, 0, false);
  part(star, geo.octa(), starMat, 0, 0, 0, 0.2, 0.3, 0.2, Math.PI / 2, 0, 0, false);
  const minis: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    minis.push(part(g, geo.octa(), G(ctx, i % 2 ? accent : '#ffffff', 1.5), 0.55, 2.6 + i * 0.22, 0, 0.07, 0.1, 0.07, 0, 0, 0, false));
  }
  return {
    group: g, hitHeight: 3.6,
    ready: (p) => !!p.gen && p.gen.stored >= 1,
    tick: (dt, time, _b, _p, _n, active) => {
      star.rotation.y += dt * 0.9;
      star.position.y = 3.05 + Math.sin(time * 1.6) * 0.08;
      starMat.emissiveIntensity = 1.6 + Math.sin(time * 2.8) * 0.35 + (active ? 0.15 : 0);
      for (let i = 0; i < minis.length; i++) {
        const a = time * 0.8 + i * 2.1;
        minis[i].position.set(Math.cos(a) * 0.62, 2.7 + Math.sin(time * 1.4 + i) * 0.3 + i * 0.12, Math.sin(a) * 0.62);
      }
    },
  };
}

export function buildSilo(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const band = M(ctx, accent);
  part(g, geo.cyl(20), K.stone, 0, 0.14, 0, 1.3, 0.28, 1.3);
  part(g, geo.cyl(20, 0.94), M(ctx, '#fff4e0'), 0, 1.4, 0, 1.05, 2.25, 1.05);
  for (let i = 0; i < 3; i++) part(g, geo.torus(0.08, Math.PI * 2, 6, 28), band, 0, 0.62 + i * 0.72, 0, 1.04, 1.04, 0.6, Math.PI / 2, 0, 0, false);
  part(g, geo.cone(20), M(ctx, '#f6a6a0'), 0, 2.95, 0, 1.25, 0.9, 1.25);
  part(g, geo.sphere(12, 8), K.gold, 0, 3.46, 0, 0.16, 0.16, 0.16);
  part(g, geo.rounded(0.3, 2), K.woodDark, 0, 0.78, 1.02, 0.6, 0.86, 0.14);
  part(g, geo.rounded(0.2, 1), K.gold, 0, 0.8, 1.1, 0.12, 0.14, 0.05, 0, 0, 0, false);
  // little wheat sheaf beside the door
  for (let i = 0; i < 3; i++) part(g, geo.cone(8), M(ctx, '#ffd166'), -0.9 + i * 0.14, 0.42, 1.15, 0.08, 0.52, 0.08, 0, 0, (i - 1) * 0.2);
  // ladder on the side + hay bale
  for (const dz of [-0.2, 0.2]) part(g, geo.cyl(8), K.woodDark, 1.12, 1.35, dz, 0.035, 2.2, 0.035);
  for (let i = 0; i < 5; i++) part(g, geo.box(), K.wood, 1.12, 0.45 + i * 0.42, 0, 0.07, 0.05, 0.44, 0, 0, 0, false);
  part(g, geo.rounded(0.2, 2), M(ctx, '#e8c56b', { rough: 0.95 }), -1.05, 0.26, 0.85, 0.62, 0.42, 0.46, 0, 0.4, 0);
  for (const dx of [-0.14, 0.14]) part(g, geo.box(), K.woodDark, -1.05 + dx * 0.9, 0.26, 0.85 + dx * 0.4, 0.04, 0.44, 0.48, 0, 0.4, 0, false);
  return { group: g, hitHeight: 3.5 };
}

/** Registry of the food/resource/breeding models (buildingsA). */
export const BUILDERS_A: Record<string, (ctx: BuildCtx) => BuiltModel> = {
  habitat: buildHabitat,
  nest: buildNest,
  chamber: buildChamber,
  fusion: buildFusion,
  temple: buildTemple,
  portal: buildPortal,
  nursery: buildNursery,
  farm: buildFarm,
  kitchen: buildKitchen,
  vault: buildVault,
  wellspring: buildWellspring,
  echo: buildEcho,
  starlamp: buildStarlamp,
  silo: buildSilo,
};

void BUILDINGS;
