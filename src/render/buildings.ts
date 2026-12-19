import * as THREE from 'three';
import type { BuildingDef, IslandDef, PlacedBuilding } from '../core/types';
import { GRID_CELL } from '../core/constants';
import { hashString, mulberry32 } from '../core/rng';
import { ELEMENTS } from '../data/elements';
import { farmBadgeState } from '../data/foods';
import { type GeoLib, MatBag, stdMat, glowMat, basicMat, part, disposeTree, damp } from './util';
import { kitMats, M, G, type BeatInfo, type BuiltModel, type BuildCtx } from './buildingKit';
import { BUILDERS_A } from './buildingsA';
import { BUILDERS_B } from './buildingsB';
import { FarmBadgeSprite } from './farmBadge';

const ALL_BUILDERS: Record<string, (ctx: BuildCtx) => BuiltModel> = { ...BUILDERS_A, ...BUILDERS_B };

function fallbackModel(ctx: BuildCtx): BuiltModel {
  const { geo, def, accent } = ctx;
  const g = new THREE.Group();
  const stone = ctx.bag.add(stdMat('#bdb6a8', { rough: 0.85 }));
  part(g, geo.rounded(0.2, 2), stone, 0, 0.4, 0, def.w * 1.8, 0.8, def.h * 1.8);
  part(g, geo.sphere(16, 12), ctx.bag.add(glowMat(accent, 1.3)), 0, 1.15, 0, 0.42, 0.42, 0.42);
  return { group: g, hitHeight: 1.8 };
}

/** Shared detail pass for every building: contact shadow, category props and gentle motion. */
function enhanceBuilding(built: BuiltModel, ctx: BuildCtx): void {
  const { geo, def, accent, bag } = ctx;
  const g = built.group;
  const w = def.w * 2;
  const d = def.h * 2;
  const K = kitMats(ctx);

  // soft contact shadow under the footprint
  const shadowMat = bag.add(basicMat('#141024', { opacity: 0.2, depthWrite: false }));
  const sh = part(g, geo.roundedSquare(0.24), shadowMat, 0, 0.012, 0, w * 1.04, d * 1.04, 1, -Math.PI / 2, 0, 0, false);
  sh.renderOrder = -1;

  if (def.model === 'farm') return; // farms add their own fence, crops and props

  const cx = w / 2 + 0.3;
  const cz = d / 2 + 0.3;
  const anim: ((dt: number, time: number, beat: BeatInfo, active: boolean) => void)[] = [];
  const glow = (c: string, i = 1.3) => G(ctx, c, i);
  const tuft = (x: number, z: number, s = 1) => {
    for (let i = 0; i < 3; i++) {
      part(g, geo.cone(8), i % 2 ? K.leaf : K.leafDark, x + (i - 1) * 0.07 * s, 0.1 * s + 0.02, z + (i % 2) * 0.05 * s, 0.05 * s, 0.24 * s, 0.05 * s, 0, 0, (i - 1) * 0.35, false);
    }
  };
  const flower = (x: number, z: number, col: string, s = 1) => {
    part(g, geo.cyl(6), K.leaf, x, 0.1 * s, z, 0.018 * s, 0.2 * s, 0.018 * s, 0, 0, 0, false);
    part(g, geo.sphere(8, 6), glow(col, 0.6), x, 0.21 * s, z, 0.075 * s, 0.055 * s, 0.075 * s, 0, 0, 0, false);
    part(g, geo.sphere(6, 4), glow('#ffe08a', 0.9), x, 0.24 * s, z, 0.03 * s, 0.03 * s, 0.03 * s, 0, 0, 0, false);
  };
  const cat = def.category;

  if (cat === 'habitat') {
    tuft(-cx, -cz, 1.1); tuft(cx, -cz, 0.9);
    flower(-cx, cz, '#ff8fab'); flower(cx, cz, '#ffe08a');
    part(g, geo.cyl(6), K.cream, cx + 0.1, 0.08, -cz - 0.05, 0.03, 0.12, 0.03, 0, 0, 0, false);
    part(g, geo.hemi(10), glow(accent, 0.5), cx + 0.1, 0.14, -cz - 0.05, 0.11, 0.08, 0.11, 0, 0, 0, false);
  } else if (cat === 'breeding') {
    const orbs: THREE.Mesh[] = [];
    for (const [px, pz] of [[-cx, -cz], [cx, -cz]] as [number, number][]) {
      part(g, geo.cyl(8), K.woodDark, px, 0.45, pz, 0.055, 0.9, 0.055);
      part(g, geo.cone(10), K.woodDark, px, 0.96, pz, 0.16, 0.14, 0.16);
      orbs.push(part(g, geo.sphere(12, 8), glow(accent, 1.5), px, 0.84, pz, 0.11, 0.13, 0.11, 0, 0, 0, false));
    }
    anim.push((_dt, time) => {
      for (let i = 0; i < orbs.length; i++) orbs[i].position.y = 0.84 + Math.sin(time * 1.8 + i * 1.7) * 0.03;
    });
    flower(-cx, cz, '#ffb3d1'); flower(cx, cz, '#b7a6ff');
  } else if (cat === 'nursery') {
    part(g, geo.roundedSquare(0.3), M(ctx, '#ffe0ec', { rough: 0.95 }), 0, 0.025, d / 2 + 0.45, 1.1, 0.62, 1, -Math.PI / 2, 0, 0, false);
    const blockCols = [accent, '#ffd166', '#7bdcff'];
    for (let i = 0; i < 3; i++) {
      part(g, geo.rounded(0.18, 1), M(ctx, blockCols[i]), -0.3 + i * 0.3, 0.14 + (i === 1 ? 0.1 : 0), d / 2 + 0.45, 0.2, 0.2, 0.2, 0, i * 0.5, 0);
    }
    tuft(-cx, -cz, 0.9); flower(cx, -cz, '#ffe08a');
  } else if (cat === 'food') {
    const crate = M(ctx, '#b07a48', { rough: 0.8 });
    part(g, geo.rounded(0.15, 2), crate, -cx, 0.24, cz, 0.46, 0.42, 0.46, 0, 0.2, 0);
    part(g, geo.rounded(0.15, 2), K.woodDark, -cx, 0.46, cz, 0.5, 0.06, 0.5, 0, 0.2, 0);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.4;
      part(g, geo.sphere(10, 8), glow(i % 2 ? accent : '#ff8f6b', 0.35), -cx + Math.cos(a) * 0.13, 0.52, cz + Math.sin(a) * 0.13, 0.1, 0.1, 0.1, 0, 0, 0, false);
    }
    part(g, geo.cyl(12), K.wood, cx, 0.28, cz, 0.2, 0.46, 0.2);
    part(g, geo.torus(0.12, Math.PI * 2, 6, 18), K.gold, cx, 0.42, cz, 0.2, 0.2, 0.4, Math.PI / 2, 0, 0, false);
    part(g, geo.torus(0.12, Math.PI * 2, 6, 18), K.gold, cx, 0.16, cz, 0.2, 0.2, 0.4, Math.PI / 2, 0, 0, false);
    flower(-cx, -cz, '#ff8fab');
  } else if (cat === 'resource') {
    const base = M(ctx, '#8d86b8', { rough: 0.8 });
    part(g, geo.cyl(8), base, -cx, 0.1, -cz, 0.3, 0.2, 0.3);
    for (let i = 0; i < 3; i++) {
      part(g, geo.octa(), glow(i === 1 ? '#ffffff' : accent, 1.3), -cx + (i - 1) * 0.14, 0.32 + (i === 1 ? 0.12 : 0), -cz + (i % 2) * 0.08, 0.1, 0.28 + (i === 1 ? 0.12 : 0), 0.1, 0.15 * (i - 1), 0, 0.2 * (i - 1), false);
    }
    for (let i = 0; i < 3; i++) {
      part(g, geo.sphere(8, 6), K.stone, cx + (i - 1) * 0.14, 0.06, -cz + (i % 2) * 0.1, 0.12, 0.07, 0.1, 0, 0, 0, false);
    }
    const motes: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) motes.push(part(g, geo.octa(), glow(i % 2 ? accent : '#ffffff', 1.4), 0, 1.2, 0, 0.05, 0.08, 0.05, 0, 0, 0, false));
    anim.push((_dt, time) => {
      for (let i = 0; i < motes.length; i++) {
        const a = time * 0.7 + i * 2.1;
        motes[i].position.set(Math.cos(a) * (w * 0.45), 1.1 + Math.sin(time * 1.5 + i * 1.3) * 0.35, Math.sin(a) * (d * 0.45));
        motes[i].rotation.y = time * 1.4;
      }
    });
  } else if (cat === 'storage') {
    for (const sx of [-1, 1]) {
      const bx = sx * cx, bz = cz;
      part(g, geo.cyl(12), K.wood, bx, 0.26, bz, 0.2, 0.44, 0.2);
      part(g, geo.torus(0.12, Math.PI * 2, 6, 18), K.gold, bx, 0.38, bz, 0.2, 0.2, 0.4, Math.PI / 2, 0, 0, false);
      part(g, geo.torus(0.12, Math.PI * 2, 6, 18), K.gold, bx, 0.14, bz, 0.2, 0.2, 0.4, Math.PI / 2, 0, 0, false);
    }
    part(g, geo.rounded(0.2, 2), M(ctx, '#e8c56b', { rough: 0.95 }), -cx, 0.24, -cz, 0.6, 0.4, 0.44, 0, 0.3, 0);
    for (const dz of [-0.12, 0.12]) part(g, geo.box(), K.woodDark, -cx, 0.24, -cz + dz, 0.62, 0.42, 0.04, 0, 0.3, 0, false);
  } else if (cat === 'decoration') {
    flower(-cx, -cz, accent); flower(cx, -cz, '#ffb3d1'); flower(-cx, cz, '#ffe08a'); flower(cx, cz, '#b7a6ff');
    tuft(0, -cz, 1.1);
    const flies: THREE.Group[] = [];
    for (let i = 0; i < 2; i++) {
      const fg = new THREE.Group();
      g.add(fg);
      const wm = glow(i ? '#ffb3d1' : accent, 0.7);
      part(fg, geo.sphere(8, 6), wm, -0.07, 0, 0, 0.09, 0.07, 0.02, 0, 0, 0.4, false);
      part(fg, geo.sphere(8, 6), wm, 0.07, 0, 0, 0.09, 0.07, 0.02, 0, 0, -0.4, false);
      part(fg, geo.sphere(6, 4), K.dark, 0, 0, 0, 0.025, 0.05, 0.025, 0, 0, 0, false);
      flies.push(fg);
    }
    anim.push((_dt, time) => {
      for (let i = 0; i < flies.length; i++) {
        const a = time * (0.55 + i * 0.18) + i * 2.6;
        flies[i].position.set(Math.cos(a) * (w * 0.55 + 0.2), 0.95 + Math.sin(time * 1.9 + i * 1.4) * 0.28, Math.sin(a) * (d * 0.55 + 0.2));
        flies[i].rotation.y = -a;
        const flap = Math.sin(time * 16 + i) * 0.5;
        flies[i].children[0].rotation.z = 0.4 + flap;
        flies[i].children[1].rotation.z = -0.4 - flap;
      }
    });
  } else if (cat === 'musical') {
    const notes: THREE.Group[] = [];
    const noteCols = [accent, '#ffe08a', '#7bdcff'];
    for (let i = 0; i < 3; i++) {
      const ng = new THREE.Group();
      g.add(ng);
      const nm = glow(noteCols[i % noteCols.length], 1.4);
      part(ng, geo.sphere(10, 8), nm, 0, 0, 0, 0.085, 0.065, 0.085, 0, 0, 0.3, false);
      part(ng, geo.cyl(6), nm, 0.075, 0.16, 0, 0.016, 0.3, 0.016, 0, 0, 0, false);
      part(ng, geo.sphere(8, 6), nm, 0.13, 0.27, 0, 0.07, 0.035, 0.02, 0, 0, -0.5, false);
      notes.push(ng);
    }
    anim.push((_dt, time, beat, active) => {
      const e = active ? beat.energy : 0;
      for (let i = 0; i < notes.length; i++) {
        const a = time * (0.45 + i * 0.12) + i * 2.1;
        notes[i].position.set(Math.cos(a) * (w * 0.5 + 0.25), 1.5 + i * 0.35 + Math.sin(time * 1.6 + i * 1.7) * 0.14 + e * 0.1, Math.sin(a) * (d * 0.5 + 0.25));
        notes[i].rotation.y = Math.sin(time * 1.2 + i) * 0.4;
      }
    });
    flower(-cx, cz, accent);
  } else if (cat === 'monument') {
    const flags: THREE.Group[] = [];
    for (const sx of [-1, 1]) {
      const px = sx * cx, pz = -cz;
      part(g, geo.cyl(8), K.stoneLight, px, 0.95, pz, 0.05, 1.9, 0.05);
      part(g, geo.sphere(8, 6), K.gold, px, 1.94, pz, 0.09, 0.09, 0.09, 0, 0, 0, false);
      const fg = new THREE.Group();
      fg.position.set(px, 1.62, pz);
      g.add(fg);
      part(fg, geo.box(), M(ctx, accent, { rough: 0.8 }), sx * 0.26, 0, 0, 0.5, 0.34, 0.03, 0, 0, 0, false);
      part(fg, geo.box(), K.gold, sx * 0.26, 0.17, 0, 0.5, 0.04, 0.04, 0, 0, 0, false);
      flags.push(fg);
    }
    const fires: THREE.Mesh[] = [];
    for (const sx of [-1, 1]) {
      const px = sx * cx, pz = cz;
      part(g, geo.cyl(10), K.stoneDark, px, 0.2, pz, 0.16, 0.4, 0.16);
      part(g, geo.cyl(10, 1.3), K.stone, px, 0.44, pz, 0.2, 0.12, 0.2);
      fires.push(part(g, geo.cone(10), glow('#ff9a3d', 1.7), px, 0.62, pz, 0.12, 0.3, 0.12, 0, 0, 0, false));
    }
    anim.push((_dt, time) => {
      for (let i = 0; i < flags.length; i++) flags[i].rotation.y = Math.sin(time * 1.6 + i * 1.3) * 0.22;
      for (let i = 0; i < fires.length; i++) {
        const s = 1 + Math.sin(time * 9 + i * 2) * 0.12;
        fires[i].scale.set(0.12 * s, 0.3 * (1 + Math.sin(time * 11 + i) * 0.1), 0.12 * s);
      }
    });
  } else if (cat === 'elemental') {
    const stones: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const a = Math.PI * 0.75 + i * 0.55;
      const px = Math.cos(a) * (w * 0.5 + 0.25);
      const pz = Math.sin(a) * (d * 0.5 + 0.25);
      part(g, geo.cyl(8), K.stoneDark, px, 0.1, pz, 0.16, 0.2, 0.16);
      stones.push(part(g, geo.octa(), glow(accent, 1.3), px, 0.34, pz, 0.09, 0.24, 0.09, 0.1, 0, 0.12, false));
    }
    anim.push((_dt, time) => {
      for (let i = 0; i < stones.length; i++) {
        stones[i].position.y = 0.34 + Math.sin(time * 1.7 + i * 1.5) * 0.04;
        stones[i].rotation.y = time * 0.6 + i;
      }
    });
    flower(cx, cz, accent);
  } else {
    tuft(-cx, -cz, 0.9); flower(cx, cz, accent);
  }

  if (anim.length) {
    const baseTick = built.tick;
    built.tick = (dt, time, beat, placed, now, active) => {
      baseTick?.(dt, time, beat, placed, now, active);
      for (const fn of anim) fn(dt, time, beat, active);
    };
  }
}

function accentFor(def: BuildingDef, island?: IslandDef): { accent: string; accent2: string } {
  const el = def.habitat?.elements[0];
  const accent = el ? ELEMENTS[el].color : ELEMENTS[island?.element ?? 'light'].color;
  const accent2 = ELEMENTS[island?.secondaryElements?.[0] ?? 'air'].color;
  return { accent, accent2 };
}

/** A placed building: model + hit box + ready indicator + beat pulse. */
export class BuildingVisual {
  readonly uid: string;
  readonly def: BuildingDef;
  readonly group = new THREE.Group();
  placed: PlacedBuilding;
  readonly hitHeight: number;
  readonly hit: THREE.Mesh;
  private body: THREE.Group;
  private built: BuiltModel;
  private hitMat: THREE.MeshBasicMaterial;
  private mote: THREE.Group;
  private moteMat: THREE.MeshStandardMaterial;
  private pulseAmt = 0;
  private height: number;
  private tokenAmount = 0;
  private tokenBadge: THREE.Sprite | null = null;
  private tokenCanvas: HTMLCanvasElement | null = null;
  private tokenTex: THREE.CanvasTexture | null = null;
  private tokenSpriteMat: THREE.SpriteMaterial | null = null;
  private farmBadge: FarmBadgeSprite | null = null;

  constructor(uid: string, def: BuildingDef, placed: PlacedBuilding, geo: GeoLib, island?: IslandDef) {
    this.uid = uid;
    this.def = def;
    this.placed = placed;
    const bag = new MatBag<THREE.Material>();
    const { accent, accent2 } = accentFor(def, island);
    const ctx: BuildCtx = {
      def, placed, geo, bag,
      rnd: mulberry32(hashString(def.id + ':' + uid)),
      accent, accent2, island,
    };
    const builder = ALL_BUILDERS[def.model] ?? fallbackModel;
    const built = builder(ctx);
    enhanceBuilding(built, ctx);
    this.built = built;
    this.body = built.group;
    this.group.add(this.body);
    this.hitHeight = built.hitHeight;
    this.height = built.hitHeight;

    this.hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const rw = placed.rotation % 2 === 0 ? def.w : def.h;
    const rh = placed.rotation % 2 === 0 ? def.h : def.w;
    this.hit = new THREE.Mesh(geo.box(), this.hitMat);
    this.hit.scale.set(rw * GRID_CELL * 0.9, this.hitHeight, rh * GRID_CELL * 0.9);
    this.hit.position.set(0, this.hitHeight / 2, 0);
    this.hit.userData = { pickType: 'building', id: uid };
    this.hit.castShadow = false;
    this.group.add(this.hit);

    // ready mote floating above the building
    this.moteMat = glowMat('#ffe08a', 1.9);
    this.mote = new THREE.Group();
    this.mote.position.set(0, this.hitHeight + 0.5, 0);
    this.mote.visible = false;
    const m1 = part(this.mote, geo.octa(), this.moteMat, 0, 0, 0, 0.17, 0.26, 0.17, 0, 0, 0, false);
    const m2 = part(this.mote, geo.torus(0.14, Math.PI * 2, 8, 22), this.moteMat, 0, 0, 0, 0.34, 0.34, 0.34, Math.PI / 2, 0, 0, false);
    this.mote.userData = { pickType: 'building', id: uid };
    m1.userData = { pickType: 'building', id: uid };
    m2.userData = { pickType: 'building', id: uid };
    this.group.add(this.mote);
  }

  /** Extra pick targets (the floating ready mote and the coin badge) when visible. */
  get extraPickTargets(): THREE.Object3D[] {
    const out: THREE.Object3D[] = this.mote.visible ? [...this.mote.children] : [];
    if (this.tokenBadge?.visible) out.push(this.tokenBadge);
    if (this.farmBadge?.sprite.visible) out.push(this.farmBadge.sprite);
    return out;
  }

  /** Coins ready to collect from this habitat (0 = no badge). */
  get collectable(): number {
    return this.tokenAmount;
  }

  /** Show or hide the floating coin badge above the habitat. */
  setTokenAmount(amount: number): void {
    const n = Math.max(0, Math.floor(amount));
    if (n <= 0) {
      this.tokenAmount = 0;
      if (this.tokenBadge) this.tokenBadge.visible = false;
      return;
    }
    if (!this.tokenBadge) this.makeTokenBadge();
    if (!this.tokenBadge) return;
    this.tokenBadge.visible = true;
    if (n !== this.tokenAmount) {
      this.tokenAmount = n;
      this.drawTokenBadge(n);
    }
  }

  private makeTokenBadge(): void {
    const c = document.createElement('canvas');
    c.width = 288;
    c.height = 128;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(2.4, 1.0667, 1);
    sp.position.set(0, this.hitHeight + 1.0, 0);
    sp.renderOrder = 30;
    sp.userData = { pickType: 'token', id: this.uid };
    this.group.add(sp);
    this.tokenBadge = sp;
    this.tokenCanvas = c;
    this.tokenTex = tex;
    this.tokenSpriteMat = mat;
  }

  private drawTokenBadge(n: number): void {
    const c = this.tokenCanvas;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const W = c.width;
    const H = c.height;
    ctx.clearRect(0, 0, W, H);
    const label = n >= 100000 ? `${Math.round(n / 1000)}k` : n.toLocaleString('en-US');
    // dark pill with gold outline
    const pad = 14, y = 22, h = 84, r = h / 2;
    ctx.beginPath();
    ctx.moveTo(pad + r, y);
    ctx.lineTo(W - pad - r, y);
    ctx.arc(W - pad - r, y + r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(pad + r, y + h);
    ctx.arc(pad + r, y + r, r, Math.PI / 2, -Math.PI / 2);
    ctx.closePath();
    ctx.fillStyle = 'rgba(34,24,84,0.92)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffd166';
    ctx.stroke();
    // gold coin with a small sun seal
    const cx = pad + r + 2, cy = y + r;
    const g = ctx.createRadialGradient(cx - 8, cy - 10, 4, cx, cy, 32);
    g.addColorStop(0, '#fff6cf');
    g.addColorStop(0.55, '#ffd166');
    g.addColorStop(1, '#e39a25');
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#a86a12';
    ctx.stroke();
    ctx.fillStyle = '#a86a12';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rad = i % 2 === 0 ? 17 : 8;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    // amount text, shrinks to fit
    const textX = cx + 42;
    const avail = W - pad - 16 - textX;
    let fs = 46;
    ctx.font = `bold ${fs}px "Trebuchet MS", Verdana, sans-serif`;
    while (ctx.measureText(label).width > avail && fs > 22) {
      fs -= 2;
      ctx.font = `bold ${fs}px "Trebuchet MS", Verdana, sans-serif`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tx = textX + avail / 2;
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(34,24,84,0.9)';
    ctx.strokeText(label, tx, cy + 2);
    ctx.fillStyle = '#fff6dc';
    ctx.fillText(label, tx, cy + 2);
    if (this.tokenTex) this.tokenTex.needsUpdate = true;
  }

  update(dt: number, time: number, beat: BeatInfo, now: number, active: boolean): void {
    const b = this.built.tick;
    if (b) b(dt, time, beat, this.placed, now, active);
    const ready = this.built.ready ? this.built.ready(this.placed, now) : false;
    this.mote.visible = ready;
    if (ready) {
      this.mote.position.y = this.hitHeight + 0.5 + Math.sin(time * 2.6) * 0.1;
      this.mote.rotation.y = time * 1.4;
      this.moteMat.emissiveIntensity = 1.6 + Math.sin(time * 5) * 0.4;
    }
    if (this.tokenBadge && this.tokenBadge.visible) {
      this.tokenBadge.position.y = this.hitHeight + 1.0 + Math.sin(time * 2.4) * 0.08;
      const s = 1 + Math.sin(time * 3.4) * 0.04;
      this.tokenBadge.scale.set(2.4 * s, 1.0667 * s, 1);
      if (this.tokenSpriteMat) this.tokenSpriteMat.rotation = Math.sin(time * 1.3) * 0.035;
    }
    if (this.def.farm) {
      if (!this.farmBadge) {
        this.farmBadge = new FarmBadgeSprite(this.uid);
        this.group.add(this.farmBadge.sprite);
      }
      const badge = farmBadgeState(this.placed.farm?.plots ?? [], now);
      this.farmBadge.set(badge);
      if (badge) this.farmBadge.animate(time, this.hitHeight);
    }
    if (this.built.pulse) {
      const w = active ? Math.pow(Math.abs(Math.sin(Math.PI * beat.beatFloat)), 2) * beat.energy : 0;
      this.pulseAmt = damp(this.pulseAmt, w, 14, dt);
      const s = 1 + this.pulseAmt * 0.028;
      this.body.scale.set(s, 1 - this.pulseAmt * 0.035, s);
    }
  }

  setPlaced(p: PlacedBuilding): void {
    this.placed = p;
  }

  dispose(): void {
    disposeTree(this.group);
    this.moteMat.dispose();
    this.hitMat.dispose();
    if (this.tokenTex) this.tokenTex.dispose();
    if (this.tokenSpriteMat) this.tokenSpriteMat.dispose();
    this.farmBadge?.dispose();
    void this.height;
  }
}

export function createBuildingVisual(uid: string, def: BuildingDef, placed: PlacedBuilding, geo: GeoLib, island?: IslandDef): BuildingVisual {
  return new BuildingVisual(uid, def, placed, geo, island);
}
