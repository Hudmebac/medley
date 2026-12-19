import * as THREE from 'three';
import type { BuildingDef, IslandDef, PlacedBuilding } from '../core/types';
import type { GeoLib, MatBag } from './util';
import { stdMat, glowMat, basicMat, type MatOpts } from './util';

export interface BeatInfo {
  beatFloat: number;
  energy: number;
}

export interface BuiltModel {
  group: THREE.Group;
  /** Per-frame animation. `active` is false when paused/no music. */
  tick?: (dt: number, time: number, beat: BeatInfo, placed: PlacedBuilding, now: number, active: boolean) => void;
  /** True when this building has something to collect / hatch. */
  ready?: (placed: PlacedBuilding, now: number) => boolean;
  /** Extra height for the pick hit-box and ready mote. */
  hitHeight: number;
  /** Musical building: pulses with the beat. */
  pulse?: boolean;
}

export interface BuildCtx {
  def: BuildingDef;
  placed: PlacedBuilding;
  geo: GeoLib;
  bag: MatBag<THREE.Material>;
  rnd: () => number;
  accent: string;
  /** Secondary accent: island element colour. */
  accent2: string;
  island?: IslandDef;
}

export interface KitMats {
  stone: THREE.MeshStandardMaterial;
  stoneDark: THREE.MeshStandardMaterial;
  stoneLight: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  cream: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  leaf: THREE.MeshStandardMaterial;
  leafDark: THREE.MeshStandardMaterial;
  white: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  pot: THREE.MeshStandardMaterial;
}

export function kitMats(ctx: BuildCtx): KitMats {
  const b = ctx.bag;
  return {
    stone: b.add(stdMat('#bdb6a8', { rough: 0.85 })),
    stoneDark: b.add(stdMat('#837c8f', { rough: 0.85 })),
    stoneLight: b.add(stdMat('#e6dfd0', { rough: 0.8 })),
    wood: b.add(stdMat('#b07a48', { rough: 0.75 })),
    woodDark: b.add(stdMat('#7a5230', { rough: 0.8 })),
    cream: b.add(stdMat('#fff1d6', { rough: 0.7 })),
    gold: b.add(stdMat('#ffd166', { rough: 0.35, metal: 0.45, emissive: '#7a5210', emissiveIntensity: 0.3 })),
    leaf: b.add(stdMat('#4fae5a', { rough: 0.75 })),
    leafDark: b.add(stdMat('#2f8a4a', { rough: 0.8 })),
    white: b.add(stdMat('#fffdf7', { rough: 0.6 })),
    soil: b.add(stdMat('#6b4a33', { rough: 0.95 })),
    dark: b.add(stdMat('#2e2a44', { rough: 0.55 })),
    pot: b.add(stdMat('#4a4458', { rough: 0.45 })),
  };
}

export function M(ctx: BuildCtx, color: string, o: MatOpts = {}): THREE.MeshStandardMaterial {
  return ctx.bag.add(stdMat(color, o));
}

export function G(ctx: BuildCtx, color: string, intensity = 1.35, o: MatOpts = {}): THREE.MeshStandardMaterial {
  const m = ctx.bag.add(glowMat(color, intensity, o));
  m.userData.baseEI = intensity;
  return m;
}

export function B(ctx: BuildCtx, color: string, opacity: number, additive = false): THREE.MeshBasicMaterial {
  return ctx.bag.add(basicMat(color, { opacity, additive, double: additive || opacity < 1 }));
}

/** Soft glassy/translucent material. */
export function glass(ctx: BuildCtx, color: string, opacity = 0.35): THREE.MeshStandardMaterial {
  return ctx.bag.add(stdMat(color, { transparent: true, opacity, rough: 0.08, depthWrite: false }));
}

/** Pick a random point on a circle. */
export function ringPos(r: number, angle: number): [number, number] {
  return [Math.cos(angle) * r, Math.sin(angle) * r];
}

export const COL = {
  terracotta: '#e2725b',
  roofRed: '#d95f43',
  finial: '#ffe08a',
  eggA: '#ffd6a5',
  eggB: '#bde0fe',
  eggC: '#ffc8dd',
  steel: '#cfd8e6',
  pot: '#4a4458',
  flameOuter: '#ff8c42',
  flameInner: '#ffe08a',
};
