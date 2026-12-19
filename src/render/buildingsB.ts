import * as THREE from 'three';
import { part } from './util';
import { kitMats, M, G, B, glass, ringPos, COL, type BuiltModel, type BuildCtx } from './buildingKit';

export function buildLantern(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const orbMat = G(ctx, accent, 1.6);
  part(g, geo.cyl(14), K.stone, 0, 0.09, 0, 0.3, 0.18, 0.3);
  part(g, geo.cyl(10, 0.7), K.wood, 0, 0.72, 0, 0.075, 1.15, 0.075);
  const orb = part(g, geo.sphere(18, 12), orbMat, 0, 1.5, 0, 0.25, 0.27, 0.25, 0, 0, 0, false);
  part(g, geo.cone(10), K.woodDark, 0, 1.84, 0, 0.2, 0.16, 0.2);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57;
    part(g, geo.sphere(8, 6), M(ctx, '#ffb3d1'), Math.cos(a) * 0.3, 1.42, Math.sin(a) * 0.3, 0.13, 0.05, 0.09, 0, -a, 0.35, false);
  }
  return {
    group: g, hitHeight: 2.1,
    tick: (_dt, time, _b, _p, _n, active) => {
      orb.position.y = 1.5 + Math.sin(time * 1.5) * 0.03;
      orbMat.emissiveIntensity = 1.4 + Math.sin(time * 2.2) * 0.3 + (active ? 0.15 : 0);
    },
  };
}

export function buildFlowerbed(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const g = new THREE.Group();
  part(g, geo.sphere(16, 8), M(ctx, '#6b4a33', { rough: 1 }), 0, 0.08, 0, 0.82, 0.16, 0.82);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + 0.4;
    part(g, geo.sphere(8, 6), M(ctx, '#bdb6a8', { rough: 0.9 }), Math.cos(a) * 0.72, 0.1, Math.sin(a) * 0.72, 0.12, 0.08, 0.12);
  }
  const cols = [accent, '#ffb3d1', '#ffe08a', '#ffffff', '#b7a6ff', '#ff8f6b'];
  const stem = M(ctx, '#4fae5a');
  const flowers: THREE.Group[] = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.2;
    const r = 0.15 + (i % 3) * 0.22;
    const fg = new THREE.Group();
    fg.position.set(Math.cos(a) * r, 0.14, Math.sin(a) * r);
    g.add(fg);
    const h = 0.28 + (i % 3) * 0.09;
    part(fg, geo.cyl(6), stem, 0, h / 2, 0, 0.025, h, 0.025, 0, 0, 0, false);
    const petalMat = G(ctx, cols[i % cols.length], 0.45);
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      part(fg, geo.sphere(8, 6), petalMat, Math.cos(pa) * 0.1, h + 0.02, Math.sin(pa) * 0.1, 0.095, 0.045, 0.095, 0, 0, 0, false);
    }
    part(fg, geo.sphere(8, 6), G(ctx, '#ffe08a', 1.1), 0, h + 0.05, 0, 0.06, 0.05, 0.06, 0, 0, 0, false);
    flowers.push(fg);
  }
  return {
    group: g, hitHeight: 1.2,
    tick: (_dt, time, _b, _p, _n, _a) => {
      for (let i = 0; i < flowers.length; i++) {
        flowers[i].rotation.z = Math.sin(time * 1.6 + i * 1.1) * 0.07;
        flowers[i].rotation.x = Math.cos(time * 1.3 + i * 1.7) * 0.05;
      }
    },
  };
}

export function buildWindchime(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  part(g, geo.cyl(12, 0.75), K.woodDark, 0, 0.48, 0, 0.16, 0.95, 0.16);
  part(g, geo.sphere(16, 10), K.leaf, 0, 1.3, 0, 0.55, 0.42, 0.55);
  part(g, geo.sphere(14, 8), K.leafDark, 0.28, 1.55, -0.1, 0.38, 0.3, 0.38);
  part(g, geo.sphere(14, 8), M(ctx, accent), -0.26, 1.62, 0.08, 0.32, 0.27, 0.32);
  part(g, geo.cyl(8), K.woodDark, 0.42, 1.0, 0.1, 0.045, 0.8, 0.045, 0, 0, -1.1);
  const chimes = new THREE.Group();
  chimes.position.set(0.74, 1.2, 0.1);
  g.add(chimes);
  const chimeMats = [K.gold, K.cream, G(ctx, accent, 0.8), K.gold];
  for (let i = 0; i < 4; i++) {
    const len = 0.42 - (i % 2) * 0.1;
    part(chimes, geo.cyl(8), chimeMats[i], (i - 1.5) * 0.11, -len / 2, (i % 2) * 0.08 - 0.04, 0.03, len, 0.03, 0, 0, 0, false);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26;
    part(g, geo.sphere(8, 6), G(ctx, i % 2 ? accent : '#ffe08a', 0.9), Math.cos(a) * 0.5, 1.15 + Math.sin(i * 2.2) * 0.25, Math.sin(a) * 0.5, 0.07, 0.07, 0.07, 0, 0, 0, false);
  }
  return {
    group: g, hitHeight: 2.1, pulse: true,
    tick: (_dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      chimes.rotation.z = Math.sin(time * (1.8 + e * 2)) * (0.12 + e * 0.2);
      chimes.rotation.x = Math.cos(time * 1.4) * 0.08;
    },
  };
}

export function buildArch(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const half = ctx.def.w >= 2 ? 1.3 : 0.8;
  for (const side of [-1, 1]) {
    part(g, geo.rounded(0.2, 2), K.stoneLight, side * half, 0.85, 0, 0.34, 1.7, 0.34);
    part(g, geo.rounded(0.2, 2), K.stone, side * half, 0.1, 0, 0.5, 0.2, 0.5);
    part(g, geo.rounded(0.2, 2), K.gold, side * half, 1.62, 0, 0.42, 0.14, 0.42);
  }
  part(g, geo.torus(0.15, Math.PI, 8, 30), K.wood, 0, 1.66, 0, half, half * 1.05, half, 0, 0, 0);
  const cols = [accent, '#ffb3d1', '#ffe08a', '#ffffff'];
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (i / 8);
    const petal = G(ctx, cols[i % 4], 0.55);
    part(g, geo.sphere(10, 8), petal, -Math.cos(a) * half, 1.66 + Math.sin(a) * half * 1.05, 0.05, 0.15, 0.15, 0.1, 0, 0, 0, false);
    if (i % 2 === 0) part(g, geo.sphere(10, 6), K.leaf, -Math.cos(a) * (half + 0.12), 1.66 + Math.sin(a) * (half * 1.05 + 0.08), -0.05, 0.2, 0.1, 0.08, 0, 0, a, false);
  }
  return { group: g, hitHeight: 2.8 };
}

export function buildFountain(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const water = G(ctx, '#7bdcff', 0.8);
  part(g, geo.cyl(26), K.stoneLight, 0, 0.22, 0, 1.7, 0.44, 1.7);
  part(g, geo.torus(0.22, Math.PI * 2, 8, 34), K.stone, 0, 0.44, 0, 1.62, 1.62, 0.8, Math.PI / 2, 0, 0, false);
  part(g, geo.cyl(24), water, 0, 0.42, 0, 1.46, 0.05, 1.46, 0, 0, 0, false);
  part(g, geo.cyl(14, 0.7), K.stoneLight, 0, 0.9, 0, 0.3, 0.96, 0.3);
  part(g, geo.cyl(22), K.stoneLight, 0, 1.38, 0, 0.9, 0.2, 0.9);
  part(g, geo.cyl(20), water, 0, 1.47, 0, 0.76, 0.04, 0.76, 0, 0, 0, false);
  part(g, geo.cyl(10, 0.6), K.gold, 0, 1.72, 0, 0.1, 0.5, 0.1);
  part(g, geo.sphere(12, 8), G(ctx, accent, 1.2), 0, 2.02, 0, 0.15, 0.15, 0.15, 0, 0, 0, false);
  // lily pads + floating petals
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4;
    part(g, geo.cyl(10), K.leaf, Math.cos(a) * 1.05, 0.47, Math.sin(a) * 1.05, 0.2, 0.02, 0.2, 0, 0, 0, false);
    part(g, geo.sphere(8, 6), G(ctx, i % 2 ? '#ffb3d1' : '#ffffff', 0.5), Math.cos(a) * 1.05, 0.52, Math.sin(a) * 1.05, 0.07, 0.05, 0.07, 0, 0, 0, false);
  }
  const drops: THREE.Mesh[] = [];
  const dropMat = B(ctx, '#c4f0ff', 0.8);
  for (let i = 0; i < 8; i++) drops.push(part(g, geo.sphere(8, 6), dropMat, 0, 2, 0, 0.06, 0.09, 0.06, 0, 0, 0, false));
  return {
    group: g, hitHeight: 2.4,
    tick: (_dt, time, _b, _p, _n, active) => {
      water.emissiveIntensity = 0.65 + Math.sin(time * 2) * 0.18 + (active ? 0.12 : 0);
      for (let i = 0; i < drops.length; i++) {
        const k = (time * 0.75 + i / drops.length) % 1;
        const a = (i / drops.length) * Math.PI * 2;
        const r = k * 1.25;
        drops[i].position.set(Math.cos(a) * r, 2.05 + Math.sin(k * Math.PI) * 0.65 - k * 1.6, Math.sin(a) * r);
      }
    },
  };
}

export function buildStatue(ctx: BuildCtx): BuiltModel {
  const { geo } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const gold = G(ctx, '#ffd166', 0.35, { rough: 0.3, metal: 0.6 });
  part(g, geo.rounded(0.15, 2), K.stone, 0, 0.12, 0, 1.0, 0.24, 1.0);
  part(g, geo.rounded(0.15, 2), K.stoneLight, 0, 0.56, 0, 0.78, 0.72, 0.78);
  part(g, geo.capsule(12), gold, 0, 1.42, 0, 0.22, 0.2, 0.19);
  part(g, geo.sphere(16, 12), gold, 0, 2.0, 0.02, 0.21, 0.21, 0.21);
  part(g, geo.sphere(12, 8), gold, 0, 2.14, -0.12, 0.17, 0.15, 0.17);
  for (const side of [-1, 1]) {
    part(g, geo.sphere(12, 8), gold, side * 0.3, 1.62, -0.14, 0.08, 0.34, 0.22, 0.2, 0, side * 0.75);
    part(g, geo.capsule(8), gold, side * 0.27, 1.52, 0.08, 0.065, 0.16, 0.065, 0, 0, side * (side > 0 ? 2.2 : 0.4));
  }
  const halo = part(g, geo.torus(0.12, Math.PI * 2, 8, 26), G(ctx, '#fff3c4', 1.5), 0, 2.32, 0, 0.36, 0.36, 0.36, Math.PI / 2 + 0.15, 0, 0, false);
  // plaque + flowers at the base
  part(g, geo.rounded(0.15, 1), K.gold, 0, 0.42, 0.4, 0.34, 0.16, 0.04, 0, 0, 0, false);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.6;
    part(g, geo.sphere(8, 6), G(ctx, i % 2 ? '#ffb3d1' : '#ffe08a', 0.6), Math.cos(a) * 0.52, 0.28, Math.sin(a) * 0.52, 0.09, 0.07, 0.09, 0, 0, 0, false);
  }
  return {
    group: g, hitHeight: 2.6,
    tick: (_dt, time, _b, _p, _n, active) => {
      halo.rotation.z = time * 0.3;
      halo.position.y = 2.32 + Math.sin(time * 1.5) * 0.03;
      gold.emissiveIntensity = 0.3 + 0.1 * Math.sin(time * 2) + (active ? 0.12 : 0);
    },
  };
}

export function buildTotem(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const eyeMat = G(ctx, '#ffe08a', 1.6);
  const woods = [M(ctx, '#8a5a34'), M(ctx, '#a86f43'), M(ctx, '#6f4a2c')];
  for (let i = 0; i < 3; i++) {
    const y = 0.32 + i * 0.56;
    part(g, geo.rounded(0.2, 2), woods[i], 0, y, 0, 0.62 - i * 0.04, 0.56, 0.5 - i * 0.03);
    // each face has glowing eyes and an accent mouth/beak
    for (const side of [-1, 1]) part(g, geo.sphere(10, 8), eyeMat, side * 0.13, y + 0.08, 0.24 - i * 0.015, 0.07, 0.07, 0.04, 0, 0, 0, false);
    part(g, geo.cone(8), M(ctx, accent), 0, y - 0.08, 0.27 - i * 0.015, 0.08, 0.16, 0.08, Math.PI / 2, 0, 0, false);
    for (const side of [-1, 1]) part(g, geo.sphere(10, 6), woods[(i + 1) % 3], side * 0.36, y, 0, 0.08, 0.17, 0.14);
  }
  for (const side of [-1, 1]) part(g, geo.sphere(12, 8), M(ctx, accent), side * 0.42, 1.9, 0, 0.3, 0.12, 0.2, 0, 0, side * 0.5);
  part(g, geo.hemi(14), M(ctx, '#ffb347'), 0, 1.9, 0, 0.34, 0.24, 0.34);
  return {
    group: g, hitHeight: 2.3,
    tick: (_dt, time, _b, _p, _n, active) => {
      eyeMat.emissiveIntensity = 1.4 + Math.sin(time * 3) * 0.35 + (active ? 0.25 : 0);
    },
  };
}

export function buildStage(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  part(g, geo.rounded(0.2, 2), K.wood, 0, 0.24, 0, 5.2, 0.34, 4.0);
  for (let i = 0; i < 4; i++) part(g, geo.box(), M(ctx, '#c48a55'), -1.8 + i * 1.2, 0.43, 0, 1.1, 0.05, 3.8, 0, 0, 0, false);
  part(g, geo.box(), K.woodDark, 0, 0.12, 2.25, 3.0, 0.24, 0.6);
  part(g, geo.box(), K.woodDark, 0, 0.24, 2.5, 3.0, 0.24, 0.5);
  const posts: [number, number][] = [[-2.35, -1.7], [2.35, -1.7], [-2.35, 1.7], [2.35, 1.7]];
  for (const [px, pz] of posts) {
    part(g, geo.cyl(10), K.woodDark, px, 1.55, pz, 0.1, 2.4, 0.1);
    part(g, geo.sphere(10, 8), K.gold, px, 2.8, pz, 0.15, 0.15, 0.15);
  }
  const bulbs: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }[] = [];
  const bulbCols = ['#ffe08a', '#ff9ff3', '#7bdcff', accent, '#b7f5a8'];
  let bi = 0;
  const stringLights = (x0: number, z0: number, x1: number, z1: number) => {
    const n = 7;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const y = 2.72 - Math.sin(t * Math.PI) * 0.42;
      const mat = G(ctx, bulbCols[bi % bulbCols.length], 1.4);
      const m = part(g, geo.sphere(10, 8), mat, x, y, z, 0.1, 0.12, 0.1, 0, 0, 0, false);
      bulbs.push({ mesh: m, mat });
      bi++;
    }
  };
  stringLights(-2.35, -1.7, 2.35, -1.7);
  stringLights(-2.35, 1.7, 2.35, 1.7);
  stringLights(-2.35, -1.7, -2.35, 1.7);
  stringLights(2.35, -1.7, 2.35, 1.7);
  // back curtain arch + speakers
  part(g, geo.torus(0.18, Math.PI, 8, 30), M(ctx, '#b25a8f'), 0, 0.55, -1.75, 2.25, 2.4, 0.9, 0, 0, 0);
  for (const side of [-1, 1]) {
    part(g, geo.rounded(0.2, 2), K.dark, side * 1.75, 0.95, -1.45, 0.55, 0.9, 0.45);
    part(g, geo.sphere(12, 8), G(ctx, accent, 0.9), side * 1.75, 1.05, -1.21, 0.16, 0.22, 0.06, 0, 0, 0, false);
  }
  return {
    group: g, hitHeight: 3.2, pulse: true,
    tick: (_dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      for (let i = 0; i < bulbs.length; i++) {
        const b = bulbs[i];
        const wave = 0.5 + 0.5 * Math.sin(time * 3 - i * 0.7 + (active ? beat.beatFloat * 1.2 : 0));
        b.mat.emissiveIntensity = 0.75 + wave * 0.9 + e * 0.6;
        const s = 0.09 + wave * 0.025 + e * 0.02;
        b.mesh.scale.set(s, s * 1.2, s);
      }
    },
  };
}

export function buildTower(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const body = M(ctx, '#e9dcc6');
  part(g, geo.cyl(16), K.stone, 0, 0.25, 0, 1.45, 0.5, 1.45);
  part(g, geo.cyl(16), K.stoneLight, 0, 0.58, 0, 1.2, 0.2, 1.2);
  part(g, geo.rounded(0.2, 2), body, 0, 2.0, 0, 1.35, 2.7, 1.35);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    part(g, geo.cyl(10, 0.85), M(ctx, accent), sx * 0.62, 2.0, sz * 0.62, 0.14, 2.75, 0.14);
  }
  // openings showing the bells
  for (const [ox, oz, ry] of [[0, 0.69, 0], [0, -0.69, 0]] as [number, number, number][]) {
    part(g, geo.rounded(0.25, 2), K.dark, ox, 2.6, oz, 0.7, 0.95, 0.08, 0, ry, 0);
  }
  part(g, geo.rounded(0.2, 2), K.stoneLight, 0, 3.42, 0, 1.6, 0.2, 1.6);
  part(g, geo.cone(4), M(ctx, '#d95f43'), 0, 4.15, 0, 1.35, 1.25, 1.35, 0, Math.PI / 4, 0);
  part(g, geo.sphere(12, 8), K.gold, 0, 4.86, 0, 0.14, 0.2, 0.14);
  const bellMat = G(ctx, '#ffd166', 0.9, { rough: 0.35, metal: 0.5 });
  const bells: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const bg = new THREE.Group();
    bg.position.set((i - 1) * 0.34, 3.12, 0.5);
    g.add(bg);
    part(bg, geo.hemi(14), bellMat, 0, 0, 0, 0.17 - Math.abs(i - 1) * 0.03, 0.26, 0.17 - Math.abs(i - 1) * 0.03, Math.PI, 0, 0);
    part(bg, geo.sphere(8, 6), K.woodDark, 0, -0.24, 0, 0.05, 0.05, 0.05, 0, 0, 0, false);
    bells.push(bg);
  }
  part(g, geo.rounded(0.3, 2), K.woodDark, 0, 0.85, 0.68, 0.55, 0.8, 0.1);
  return {
    group: g, hitHeight: 5.0, pulse: true,
    tick: (_dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      for (let i = 0; i < bells.length; i++) {
        const k = active ? Math.abs(Math.sin(Math.PI * beat.beatFloat + i * 0.9)) * e : 0;
        bells[i].rotation.z = Math.sin(time * 2 + i * 1.7) * 0.1 + k * 0.35;
      }
      bellMat.emissiveIntensity = 0.8 + Math.sin(time * 2.4) * 0.2 + e * 0.5;
    },
  };
}

export function buildAmp(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const cab = M(ctx, '#2e2a44', { rough: 0.55 });
  for (let i = 0; i < 2; i++) {
    const y = 0.46 + i * 0.78;
    part(g, geo.rounded(0.18, 2), cab, 0, y, 0, 0.86 - i * 0.04, 0.72, 0.56);
    part(g, geo.box(), M(ctx, accent), 0, y + 0.34, 0.02, 0.9 - i * 0.04, 0.05, 0.6, 0, 0, 0, false);
  }
  const coneMats = [G(ctx, accent, 0.9), G(ctx, '#ffd166', 0.9)];
  const cones: THREE.Mesh[] = [];
  const cr = [0.26, 0.19];
  for (let i = 0; i < 2; i++) {
    const y = 0.52 + i * 0.78;
    part(g, geo.cyl(16), M(ctx, '#17142a'), 0, y, 0.275, cr[i], 0.05, cr[i], Math.PI / 2, 0, 0, false);
    const c = part(g, geo.cyl(16, 0.45), coneMats[i], 0, y, 0.3, cr[i] * 0.55, 0.07, cr[i] * 0.55, Math.PI / 2, 0, 0, false);
    cones.push(c);
  }
  part(g, geo.torus(0.1, Math.PI * 2, 8, 26), G(ctx, accent, 1.3), 0, 1.62, -0.05, 0.36, 0.3, 0.36, Math.PI / 2, 0, 0, false);
  return {
    group: g, hitHeight: 2.1, pulse: true,
    tick: (_dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      const w = active ? Math.pow(Math.abs(Math.sin(Math.PI * beat.beatFloat)), 2) : 0;
      for (let i = 0; i < cones.length; i++) {
        const s = 1 + w * 0.35 * (0.5 + e);
        cones[i].scale.set(cr[i] * 0.55 * s, 0.07, cr[i] * 0.55 * s);
      }
      coneMats[0].emissiveIntensity = 0.65 + w * 0.9 + Math.sin(time * 3) * 0.1;
      coneMats[1].emissiveIntensity = 0.55 + w * 0.6;
    },
  };
}

export function buildDrumcircle(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  // fire
  for (let i = 0; i < 3; i++) {
    part(g, geo.cyl(8), K.woodDark, Math.cos(i * 2.1) * 0.1, 0.1, Math.sin(i * 2.1) * 0.1, 0.08, 0.85, 0.08, Math.PI / 2, i * 1.05, 0.3);
  }
  const flame = G(ctx, COL.flameOuter, 1.7);
  const flameInner = G(ctx, COL.flameInner, 1.9);
  const f1 = part(g, geo.cone(12), flame, 0, 0.45, 0, 0.26, 0.62, 0.26, 0, 0, 0, false);
  const f2 = part(g, geo.cone(10), flameInner, 0.02, 0.36, 0.02, 0.14, 0.42, 0.14, 0, 0, 0, false);
  // drums
  const drums: THREE.Group[] = [];
  const cols = [accent, '#b07a48', '#6c5ce7'];
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.6;
    const [dx, dz] = ringPos(1.3, a);
    const dg = new THREE.Group();
    dg.position.set(dx, 0, dz);
    g.add(dg);
    part(dg, geo.cyl(16, 1.1), M(ctx, cols[i]), 0, 0.36, 0, 0.4, 0.62, 0.4);
    part(dg, geo.cyl(16), M(ctx, '#fff4e0'), 0, 0.68, 0, 0.42, 0.05, 0.42);
    part(dg, geo.torus(0.14, Math.PI * 2, 8, 22), K.woodDark, 0, 0.68, 0, 0.42, 0.42, 0.5, Math.PI / 2, 0, 0, false);
    part(dg, geo.torus(0.14, Math.PI * 2, 8, 22), K.woodDark, 0, 0.2, 0, 0.42, 0.42, 0.5, Math.PI / 2, 0, 0, false);
    for (const s of [-1, 1]) part(dg, geo.cyl(6), K.wood, s * 0.14, 0.78, 0.1, 0.025, 0.42, 0.025, 0.5, 0, s * 0.5, false);
    drums.push(dg);
  }
  return {
    group: g, hitHeight: 1.8, pulse: true,
    tick: (_dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      const w = active ? Math.pow(Math.abs(Math.sin(Math.PI * beat.beatFloat)), 2) : 0;
      f1.scale.set(0.26 + w * 0.04, 0.62 + Math.sin(time * 9) * 0.06 + w * 0.12, 0.26);
      f2.scale.set(0.14, 0.42 + Math.sin(time * 11 + 1) * 0.05 + w * 0.08, 0.14);
      f1.rotation.y = time * 1.5;
      flame.emissiveIntensity = 1.4 + Math.sin(time * 8) * 0.3;
      for (let i = 0; i < drums.length; i++) {
        drums[i].position.y = w * e * 0.05 * Math.abs(Math.sin(i * 1.7 + 1));
        drums[i].scale.y = 1 - w * e * 0.06;
      }
    },
  };
}

export function buildShell(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const shellMat = M(ctx, '#000000', { rough: 0.4 });
  shellMat.color.set(accent).lerp(new THREE.Color('#fff1e6'), 0.62);
  const innerMat = M(ctx, '#ffd9ec', { rough: 0.45 });
  part(g, geo.cyl(24), K.stoneLight, 0, 0.15, 0, 2.4, 0.3, 1.8);
  const grp = new THREE.Group();
  g.add(grp);
  const segs: [number, number, number, number][] = [
    [-0.6, 0.95, 0.0, 1.05], [0.25, 1.25, 0.1, 0.86], [0.85, 1.7, 0.0, 0.66], [1.15, 2.15, -0.08, 0.48], [1.12, 2.52, -0.12, 0.32],
  ];
  for (const [x, y, z, r] of segs) part(grp, geo.sphere(22, 14), shellMat, x, y, z, r, r, r * 0.92);
  for (const [x, y, z, r] of segs.slice(0, 4)) {
    part(grp, geo.torus(0.09, Math.PI, 6, 22), innerMat, x, y, z + r * 0.6, r * 0.9, r * 0.9, r * 0.5, 0.3, 0, Math.PI / 2 + 0.3, false);
  }
  const pearlMat = G(ctx, '#fff1f8', 1.3);
  part(grp, geo.sphere(20, 14), pearlMat, 0.15, 1.05, 0.78, 0.42, 0.42, 0.3, 0, 0, 0, false);
  const pearl = part(grp, geo.sphere(16, 12), G(ctx, accent, 1.5), 0.15, 1.78, 0.35, 0.24, 0.24, 0.24, 0, 0, 0, false);
  // little pearls orbiting
  const orbit: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) orbit.push(part(g, geo.sphere(10, 8), B(ctx, '#fff0fa', 0.8), 0, 2.4, 0, 0.09, 0.09, 0.09, 0, 0, 0, false));
  return {
    group: g, hitHeight: 3.0, pulse: true,
    tick: (_dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      grp.rotation.z = Math.sin(time * 0.8) * 0.02;
      pearl.position.y = 1.78 + Math.sin(time * 1.7) * 0.07 + e * 0.04;
      pearlMat.emissiveIntensity = 1.2 + Math.sin(time * 2.4) * 0.25;
      for (let i = 0; i < orbit.length; i++) {
        const a = time * 0.7 + i * 1.26;
        orbit[i].position.set(0.15 + Math.cos(a) * (1.2 + Math.sin(time + i) * 0.1), 2.15 + Math.sin(time * 1.3 + i * 1.4) * 0.35, Math.sin(a) * 0.7 + 0.2);
      }
    },
  };
}

export function buildSynth(ctx: BuildCtx): BuiltModel {
  const { geo, accent, def } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const hw = def.w;
  const cab = M(ctx, '#2e2a44', { rough: 0.5 });
  part(g, geo.cyl(16), K.stoneDark, 0, 0.1, 0, hw * 0.85, 0.2, 1.5);
  part(g, geo.rounded(0.2, 2), cab, 0, 0.62, -0.1, hw * 1.55, 0.86, 1.25);
  // slanted keybed
  const keyBed = new THREE.Group();
  keyBed.position.set(0, 1.06, 0.36);
  keyBed.rotation.x = 0.32;
  g.add(keyBed);
  part(keyBed, geo.rounded(0.1, 1), M(ctx, '#1e1b33'), 0, 0, 0, hw * 1.4, 0.1, 0.62);
  const whiteGlow = G(ctx, accent, 0.7);
  const keys: THREE.Mesh[] = [];
  const nKeys = 8;
  for (let i = 0; i < nKeys; i++) {
    const kx = (i - (nKeys - 1) / 2) * ((hw * 1.28) / nKeys);
    const m = i % 2 === 0 ? M(ctx, '#fff8ea') : G(ctx, accent, 0.85);
    keys.push(part(keyBed, geo.box(), m, kx, 0.07, 0.06, (hw * 1.28) / nKeys * 0.82, 0.07, 0.46, 0, 0, 0, false));
    if (i % 2 === 1) part(keyBed, geo.box(), M(ctx, '#17142a'), kx - (hw * 1.28) / nKeys * 0.45, 0.11, -0.08, (hw * 1.28) / nKeys * 0.4, 0.06, 0.24, 0, 0, 0, false);
  }
  // knobs & sliders
  for (let i = 0; i < 5; i++) {
    part(g, geo.sphere(10, 8), i % 2 ? G(ctx, '#7bdcff', 1.3) : G(ctx, '#ff9ff3', 1.3), -hw * 0.6 + i * (hw * 0.3), 1.12, -0.62, 0.09, 0.09, 0.09, 0, 0, 0, false);
  }
  for (let i = 0; i < 3; i++) part(g, geo.box(), K.cream, hw * 0.45 + i * 0.18, 1.08 + (i % 2) * 0.08, -0.62, 0.05, 0.24, 0.05, 0, 0, 0, false);
  // back arc glow
  const arc = part(g, geo.torus(0.12, Math.PI, 8, 30), G(ctx, accent, 1.4), 0, 1.1, -0.74, hw * 0.62, 1.15, 0.6, 0, 0, 0, false);
  const halo = part(g, geo.torus(0.1, Math.PI * 2, 8, 30), G(ctx, '#7bdcff', 1.4), 0, 2.42, -0.1, hw * 0.42, hw * 0.26, hw * 0.42, Math.PI / 2, 0, 0, false);
  void whiteGlow;
  return {
    group: g, hitHeight: 2.6, pulse: true,
    tick: (_dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      for (let i = 0; i < keys.length; i++) {
        const k = active ? 0.5 + 0.5 * Math.sin(beat.beatFloat * Math.PI * 0.5 - i * 0.9) : 0;
        keys[i].position.y = 0.07 + k * 0.04 * (0.4 + e);
      }
      (arc.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.1 + Math.sin(time * 2.6) * 0.3 + e * 0.6;
      halo.rotation.z = time * 0.5;
    },
  };
}

export function buildOrgan(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const pipeMatA = G(ctx, '#ffe08a', 0.35, { rough: 0.25, metal: 0.65 });
  const pipeMatB = G(ctx, '#dfe7f5', 0.3, { rough: 0.22, metal: 0.65 });
  part(g, geo.rounded(0.2, 2), K.wood, 0, 0.22, 0, 4.9, 0.44, 2.6);
  part(g, geo.rounded(0.2, 2), K.woodDark, 0, 0.5, 0, 4.5, 0.14, 2.3);
  // pipes of varying height in a slight arc
  const heights = [3.0, 3.6, 4.2, 4.6, 4.1, 3.4, 2.8];
  for (let i = 0; i < heights.length; i++) {
    const x = -1.65 + i * 0.55;
    const h = heights[i];
    const z = -0.5 + Math.pow(Math.abs(i - 3) / 3, 2) * 0.35;
    part(g, geo.cyl(16), i % 2 ? pipeMatA : pipeMatB, x, 0.55 + h / 2, z, 0.21, h, 0.21);
    part(g, geo.sphere(14, 8), i % 2 ? pipeMatA : pipeMatB, x, 0.55 + h, z, 0.21, 0.13, 0.21);
    part(g, geo.box(), K.dark, x, 1.05, z + 0.19, 0.2, 0.26, 0.06, 0, 0, 0, false);
  }
  // console
  part(g, geo.rounded(0.2, 2), K.dark, -1.5, 1.15, 0.72, 1.25, 0.85, 0.7, -0.28, 0.25, 0);
  for (let i = 0; i < 4; i++) part(g, geo.box(), K.cream, -1.85 + i * 0.24, 1.24, 0.98, 0.18, 0.05, 0.3, 0.3, 0.25, 0, false);
  part(g, geo.cyl(10), K.gold, 1.55, 0.9, 0.78, 0.06, 1.5, 0.06);
  const lamp = part(g, geo.sphere(14, 10), G(ctx, accent, 1.6), 1.55, 2.1, 0.78, 0.24, 0.3, 0.24, 0, 0, 0, false);
  for (const sx of [-1, 1]) {
    part(g, geo.rounded(0.2, 2), K.woodDark, sx * 2.15, 1.2, -0.2, 0.3, 1.9, 0.9);
    part(g, geo.octa(), G(ctx, accent, 1.4), sx * 2.15, 2.4, -0.2, 0.18, 0.4, 0.18);
  }
  return {
    group: g, hitHeight: 5.4, pulse: true,
    tick: (_dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      const w = active ? 0.5 + 0.5 * Math.sin(Math.PI * beat.beatFloat) : 0.3 + 0.3 * Math.sin(time * 1.5);
      pipeMatA.emissiveIntensity = 0.3 + w * 0.6 * (0.4 + e);
      pipeMatB.emissiveIntensity = 0.25 + (1 - w) * 0.45 * (0.4 + e);
      lamp.position.y = 2.1 + Math.sin(time * 1.5) * 0.06;
      (lamp.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.4 + w * 0.6;
    },
  };
}

export function buildSpire(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const white = M(ctx, '#fff4e2');
  part(g, geo.cyl(8), K.stoneLight, 0, 0.18, 0, 2.6, 0.36, 2.6, 0, Math.PI / 8, 0);
  part(g, geo.cyl(8), M(ctx, '#e9dfff'), 0, 0.5, 0, 1.95, 0.3, 1.95, 0, Math.PI / 8, 0);
  part(g, geo.cyl(16, 0.86), white, 0, 1.75, 0, 1.2, 2.3, 1.2);
  part(g, geo.torus(0.1, Math.PI * 2, 8, 30), K.gold, 0, 2.5, 0, 1.05, 1.05, 0.5, Math.PI / 2, 0, 0, false);
  part(g, geo.cyl(16, 0.8), white, 0, 3.7, 0, 0.82, 1.8, 0.82);
  part(g, geo.torus(0.1, Math.PI * 2, 8, 28), K.gold, 0, 4.3, 0, 0.7, 0.7, 0.5, Math.PI / 2, 0, 0, false);
  part(g, geo.cyl(14, 0.7), white, 0, 5.25, 0, 0.5, 1.4, 0.5);
  part(g, geo.cone(14), K.gold, 0, 6.2, 0, 0.34, 0.7, 0.34);
  // glowing orb & orbiting rings
  const orbMat = G(ctx, '#ffe08a', 1.8);
  const orb = part(g, geo.sphere(24, 16), orbMat, 0, 6.85, 0, 0.52, 0.52, 0.52, 0, 0, 0, false);
  const halo = part(g, geo.torus(0.08, Math.PI * 2, 8, 40), G(ctx, '#ffffff', 1.5), 0, 6.85, 0, 1.05, 1.05, 1.05, Math.PI / 2 + 0.3, 0, 0, false);
  const halo2 = part(g, geo.torus(0.06, Math.PI * 2, 8, 40), G(ctx, accent, 1.5), 0, 6.85, 0, 1.45, 1.45, 1.45, Math.PI / 2 - 0.35, 0.4, 0, false);
  // light beam
  const beamMat = B(ctx, '#ffe9a8', 0.16, true);
  const beam = part(g, geo.cyl(16), beamMat, 0, 11.0, 0, 0.42, 8.6, 0.42, 0, 0, 0, false);
  // floating crystals
  const crystals: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.4;
    crystals.push(part(g, geo.octa(), G(ctx, accent, 1.4), Math.cos(a) * 2.1, 1.9 + (i % 2) * 0.6, Math.sin(a) * 2.1, 0.18, 0.5, 0.18, 0.2, 0, 0.2, false));
  }
  return {
    group: g, hitHeight: 6.5, pulse: true,
    tick: (dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      orb.position.y = 6.85 + Math.sin(time * 1.3) * 0.12;
      orbMat.emissiveIntensity = 1.5 + Math.sin(time * 2.2) * 0.3 + e * 0.7;
      halo.rotation.z += dt * 0.6;
      halo.rotation.y += dt * 0.35;
      halo2.rotation.z -= dt * 0.45;
      halo2.rotation.x += dt * 0.2;
      beamMat.opacity = 0.12 + 0.05 * Math.sin(time * 1.8) + e * 0.08;
      glowMatScale(beam, 1 + e * 0.2 * Math.abs(Math.sin(Math.PI * beat.beatFloat)));
      for (let i = 0; i < crystals.length; i++) {
        crystals[i].rotation.y += dt * 0.7;
        crystals[i].position.y = 1.9 + (i % 2) * 0.6 + Math.sin(time * 1.4 + i * 1.6) * 0.14;
      }
    },
  };
}

function glowMatScale(m: THREE.Mesh, s: number): void {
  m.scale.set(0.42 * s, 8.6, 0.42 * s);
}

export function buildBeacon(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  const stripe = M(ctx, accent);
  part(g, geo.cyl(14), K.stoneDark, 0, 0.3, 0, 1.3, 0.6, 1.3);
  part(g, geo.cyl(18, 0.7), K.white, 0, 1.9, 0, 0.86, 2.7, 0.86);
  for (let i = 0; i < 3; i++) part(g, geo.cyl(18, 0.82), stripe, 0, 1.0 + i * 0.8, 0, 0.86 - i * 0.04, 0.3, 0.86 - i * 0.04, 0, 0, 0, true);
  part(g, geo.cyl(18), K.stoneDark, 0, 3.3, 0, 1.0, 0.16, 1.0);
  const lampMat = G(ctx, '#fff1b8', 1.8);
  part(g, geo.cyl(14), lampMat, 0, 3.62, 0, 0.56, 0.52, 0.56, 0, 0, 0, false);
  part(g, geo.cone(16), M(ctx, '#d95f43'), 0, 4.12, 0, 0.8, 0.56, 0.8);
  part(g, geo.sphere(10, 8), K.gold, 0, 4.45, 0, 0.12, 0.12, 0.12);
  const beamGroup = new THREE.Group();
  beamGroup.position.set(0, 3.62, 0);
  g.add(beamGroup);
  const beamMat = B(ctx, '#fff3c4', 0.2, true);
  part(beamGroup, geo.cone(18), beamMat, 1.9, 0, 0, 0.72, 3.8, 0.72, 0, 0, -Math.PI / 2, false);
  const door = part(g, geo.rounded(0.3, 2), G(ctx, '#ffdf9a', 1.0), 0, 0.85, 0.82, 0.44, 0.7, 0.12, 0, 0, 0, false);
  return {
    group: g, hitHeight: 4.6, pulse: true,
    tick: (dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      beamGroup.rotation.y += dt * 1.1;
      lampMat.emissiveIntensity = 1.6 + Math.sin(time * 2.4) * 0.3 + e * 0.5;
      beamMat.opacity = 0.16 + e * 0.08;
      (door.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.9 + Math.sin(time * 2) * 0.2;
    },
  };
}

export function buildHarmonyShrine(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  part(g, geo.cyl(18), K.stone, 0, 0.14, 0, 1.3, 0.28, 1.3);
  part(g, geo.rounded(0.2, 2), K.stoneLight, 0, 0.9, 0, 0.82, 1.3, 0.82);
  const lampMat = G(ctx, '#e9f6ff', 1.1);
  part(g, geo.rounded(0.25, 2), lampMat, 0, 1.82, 0, 0.68, 0.56, 0.68, 0, 0, 0, false);
  for (const side of [-1, 1]) part(g, geo.rounded(0.2, 1), K.stoneLight, side * 0.42, 1.82, 0.2, 0.1, 0.6, 0.46);
  part(g, geo.cone(4), M(ctx, '#6c6288'), 0, 2.42, 0, 1.2, 0.56, 1.2, 0, Math.PI / 4, 0);
  part(g, geo.sphere(10, 8), K.gold, 0, 2.76, 0, 0.12, 0.12, 0.12);
  // floating lotus
  const lotus = new THREE.Group();
  lotus.position.y = 3.2;
  g.add(lotus);
  const petalMat = G(ctx, accent, 0.6);
  const petalMat2 = G(ctx, '#ffe9f6', 0.6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    part(lotus, geo.sphere(12, 8), i % 2 ? petalMat : petalMat2, Math.cos(a) * 0.34, 0.04, Math.sin(a) * 0.34, 0.3, 0.08, 0.16, 0.25, -a, 0, false);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    part(lotus, geo.sphere(10, 6), petalMat2, Math.cos(a) * 0.17, 0.16, Math.sin(a) * 0.17, 0.18, 0.07, 0.1, 0.5, -a, 0, false);
  }
  part(lotus, geo.sphere(12, 8), G(ctx, '#ffe08a', 1.5), 0, 0.14, 0, 0.14, 0.12, 0.14, 0, 0, 0, false);
  const motes: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) motes.push(part(g, geo.octa(), G(ctx, accent, 1.1), 0, 2.6, 0, 0.06, 0.1, 0.06, 0, 0, 0, false));
  return {
    group: g, hitHeight: 3.4, pulse: true,
    tick: (_dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      lotus.rotation.y = time * 0.4;
      lotus.position.y = 3.2 + Math.sin(time * 1.4) * 0.08;
      lampMat.emissiveIntensity = 1.0 + Math.sin(time * 1.8) * 0.25 + e * 0.4;
      for (let i = 0; i < motes.length; i++) {
        const a = time * 0.6 + i * 1.57;
        motes[i].position.set(Math.cos(a) * 0.95, 2.2 + Math.sin(time * 1.5 + i * 1.3) * 0.5, Math.sin(a) * 0.95);
      }
    },
  };
}

export function buildResonator(ctx: BuildCtx): BuiltModel {
  const { geo, accent } = ctx;
  const K = kitMats(ctx);
  const g = new THREE.Group();
  part(g, geo.cyl(8), K.stoneDark, 0, 0.14, 0, 1.5, 0.28, 1.5, 0, Math.PI / 8, 0);
  const discMat = G(ctx, accent, 0.8);
  part(g, geo.cyl(24), discMat, 0, 0.3, 0, 1.1, 0.04, 1.1, 0, 0, 0, false);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.2;
    const [x, z] = ringPos(1.22, a);
    part(g, geo.rounded(0.2, 1), K.stone, x, 0.55, z, 0.24, 0.72 + (i % 2) * 0.2, 0.24, 0.06 * Math.sin(a), a, 0.06 * Math.cos(a));
  }
  const crystalMat = G(ctx, accent, 1.7);
  const crystal = part(g, geo.octa(), crystalMat, 0, 1.95, 0, 0.56, 1.12, 0.56, 0, 0, 0, false);
  part(g, geo.octa(), G(ctx, '#ffffff', 1.6), 0, 1.95, 0, 0.26, 0.56, 0.26, 0, 0, 0, false);
  const shards: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) shards.push(part(g, geo.octa(), crystalMat, 0, 1.9, 0, 0.14, 0.32, 0.14, 0, 0, 0, false));
  return {
    group: g, hitHeight: 3.3, pulse: true,
    ready: (p) => !!p.gen && p.gen.stored >= 1,
    tick: (dt, time, beat, _p, _n, active) => {
      const e = active ? beat.energy : 0;
      crystal.position.y = 1.95 + Math.sin(time * 1.4) * 0.14;
      crystal.rotation.y += dt * 0.6;
      crystalMat.emissiveIntensity = 1.5 + Math.sin(time * 2.5) * 0.3 + e * 0.7;
      for (let i = 0; i < shards.length; i++) {
        const a = time * (0.7 + i * 0.12) + i * 1.57;
        shards[i].position.set(Math.cos(a) * 1.0, 1.9 + Math.sin(time * 1.6 + i * 1.2) * 0.25, Math.sin(a) * 1.0);
        shards[i].rotation.y = a * 1.5;
      }
    },
  };
}

export const BUILDERS_B: Record<string, (ctx: BuildCtx) => BuiltModel> = {
  lantern: buildLantern,
  flowerbed: buildFlowerbed,
  windchime: buildWindchime,
  arch: buildArch,
  fountain: buildFountain,
  statue: buildStatue,
  totem: buildTotem,
  stage: buildStage,
  tower: buildTower,
  amp: buildAmp,
  drumcircle: buildDrumcircle,
  shell: buildShell,
  synth: buildSynth,
  organ: buildOrgan,
  spire: buildSpire,
  beacon: buildBeacon,
  harmonyshrine: buildHarmonyShrine,
  resonator: buildResonator,
};

void glass;
void ringPos;
