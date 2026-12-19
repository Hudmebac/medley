import * as THREE from 'three';
import type { CreatureDef, EvolutionStage } from '../core/types';
import { GeoLib, damp, lerpAngle, disposeTree } from './util';
import { buildCreatureRig, type CreatureRig } from './creatureModel';
import { STAGE_RAMP } from './collision';

export type ReactionKind = 'sing' | 'happy' | 'celebrate' | 'feed' | 'pet' | 'levelup' | 'evolve' | 'work';

export interface ActorOpts {
  stage: EvolutionStage;
  level: number;
  skinId?: string;
  playing: boolean;
  hunger: number;
  happiness: number;
  anchorX: number;
  anchorZ: number;
  name?: string;
}

const REACT_DUR: Record<ReactionKind, number> = {
  sing: 1.2, happy: 0.95, celebrate: 1.6, feed: 1.0, pet: 0.85, levelup: 1.3, evolve: 2.0, work: 1.15,
};

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const t = x - 1;
  return 1 + c3 * t * t * t + c1 * t * t;
}

/** A living creature on the island: model + procedural animation + gentle AI. */
export class CreatureActor {
  readonly uid: string;
  readonly group = new THREE.Group();
  readonly def: CreatureDef;
  readonly anchor = new THREE.Vector2();
  readonly pos = new THREE.Vector2();
  rig!: CreatureRig;
  hit!: THREE.Mesh;
  playing: boolean;
  hunger: number;
  happiness: number;
  stage: EvolutionStage;
  level: number;
  skinId?: string;
  name?: string;
  /** True while the creature performs on a stage. */
  onStage = false;
  /** Height of the surface under the creature (the stage platform, or 0). */
  stageY = 0;

  private geo: GeoLib;
  private hitMat: THREE.MeshBasicMaterial;
  private shadow: THREE.Mesh;
  private shadowMat: THREE.MeshBasicMaterial;
  private onFx: (a: CreatureActor, k: ReactionKind) => void;
  private state: 'idle' | 'move' = 'idle';
  private wait = 0.4 + Math.random() * 2.2;
  private target = new THREE.Vector2();
  private facing = Math.random() * Math.PI * 2;
  private targetFacing = 0;
  private phase = Math.random() * 20;
  private seeded = Math.random();
  private anchored = false;
  private blinkT = 1 + Math.random() * 3;
  private blinkAnim = 0;
  private lookTarget = 0;
  private lookCur = 0;
  private lookT = 1;
  private mouthOpen = 0;
  private reactKind: ReactionKind | null = null;
  private reactT = 0;
  private reactDur = 1;
  private spawnT = 0;
  private beat = 0;
  private energy = 0;
  private glowBoost = 0;
  private sitAmt = 0;
  private armRaise = 0;
  private disposed = false;
  private stageFacing = 0;
  private stageTarget: { x: number; z: number; y: number; facing: number } | null = null;
  private stageCenterX = 0;
  private stageCenterZ = 0;
  private stageHalfDepth = 3;
  private stagePath: THREE.Vector2[] = [];
  private walkingStage = false;
  private stageSpeed = 2.2;
  private leavingStage = false;
  private moveT = 0;
  private blocker: ((x: number, z: number) => boolean) | null = null;

  constructor(uid: string, def: CreatureDef, opts: ActorOpts, geo: GeoLib, onFx: (a: CreatureActor, k: ReactionKind) => void) {
    this.uid = uid;
    this.def = def;
    this.geo = geo;
    this.onFx = onFx;
    this.stage = opts.stage;
    this.level = opts.level;
    this.skinId = opts.skinId;
    this.playing = opts.playing;
    this.hunger = opts.hunger;
    this.happiness = opts.happiness;
    this.name = opts.name;
    this.group.userData = { pickType: 'creature', id: uid };
    this.hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.group.add(this.makeHit());
    this.shadowMat = new THREE.MeshBasicMaterial({ color: '#141024', transparent: true, opacity: 0.22, depthWrite: false });
    this.shadow = new THREE.Mesh(this.geo.circle(20), this.shadowMat);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.02;
    this.shadow.castShadow = false;
    this.shadow.receiveShadow = false;
    this.group.add(this.shadow);
    this.buildRig();
    this.anchor.set(opts.anchorX, opts.anchorZ);
    this.pos.set(opts.anchorX + (Math.random() - 0.5) * 0.5, opts.anchorZ + (Math.random() - 0.5) * 0.5);
    this.facing = Math.random() * Math.PI * 2;
    this.group.position.set(this.pos.x, 0, this.pos.y);
    this.group.rotation.y = this.facing;
  }

  private makeHit(): THREE.Mesh {
    this.hit = new THREE.Mesh(this.geo.sphere(12, 8), this.hitMat);
    this.hit.userData = { pickType: 'creature', id: this.uid };
    this.hit.castShadow = false;
    return this.hit;
  }

  private buildRig(): void {
    const rig = buildCreatureRig(this.def, this.stage, this.skinId, this.geo);
    this.rig = rig;
    this.group.add(rig.root);
    const s = rig.scale;
    this.hit.scale.set(s * 1.05, s * 1.25, s * 1.05);
    this.hit.position.set(0, s * (rig.bodyY + 0.12) + 0.12, 0);
    const sr = rig.radius * s * 1.15;
    this.shadow.scale.set(sr, sr, 1);
    this.spawnT = 0;
    this.facing = this.group.rotation.y;
  }

  private rebuild(): void {
    const old = this.rig;
    if (old) {
      old.root.removeFromParent();
      disposeTree(old.root);
    }
    this.buildRig();
  }

  setStage(stage: EvolutionStage): void {
    if (stage === this.stage) return;
    this.stage = stage;
    this.rebuild();
    this.spawnT = 0.55;
  }

  setSkin(skinId: string | undefined): void {
    if (skinId === this.skinId) return;
    this.skinId = skinId;
    this.rebuild();
    this.spawnT = 1;
  }

  setPlaying(v: boolean): void {
    this.playing = v;
  }

  setVitals(hunger: number, happiness: number): void {
    this.hunger = hunger;
    this.happiness = happiness;
  }

  setAnchor(x: number, z: number): void {
    const jumped = !this.anchored || this.leavingStage;
    if (!this.anchored) this.anchored = true;
    this.leavingStage = false;
    this.anchor.set(x, z);
    // Snap when first placed, after leaving a stage, or when the anchor moved far away.
    if (jumped || this.pos.distanceTo(this.anchor) > 3.4) {
      this.pos.set(x, z);
      this.state = 'idle';
      this.wait = 0.8 + Math.random() * 1.5;
    }
  }

  /** Test used to keep wander targets outside buildings. */
  setBlocker(fn: ((x: number, z: number) => boolean) | null): void {
    this.blocker = fn;
  }

  /** True while the creature walks from its home spot to the stage. */
  get walkingToStage(): boolean {
    return this.walkingStage;
  }

  /** True when this creature already stands on or walks to the given stage spot. */
  isStageTarget(x: number, z: number): boolean {
    return !!this.stageTarget && Math.hypot(this.stageTarget.x - x, this.stageTarget.z - z) < 0.01;
  }

  /**
   * Send the creature to a stage spot. It follows `path` waypoints (the last one is the spot),
   * climbs the front steps and then faces the stage front and performs.
   */
  setBandSpot(
    spot: { x: number; z: number; y: number; facing: number },
    opts: { path: { x: number; z: number }[]; centerX: number; centerZ: number; halfDepth: number; speed?: number },
  ): void {
    this.stageSpeed = opts.speed ?? 2.2;
    const same = this.stageTarget
      && Math.abs(this.stageTarget.x - spot.x) < 0.01
      && Math.abs(this.stageTarget.z - spot.z) < 0.01
      && Math.abs(this.stageTarget.y - spot.y) < 0.01;
    if (same && (this.onStage || this.walkingStage)) return;
    this.stageTarget = { ...spot };
    this.stageFacing = spot.facing;
    this.stageCenterX = opts.centerX;
    this.stageCenterZ = opts.centerZ;
    this.stageHalfDepth = opts.halfDepth;
    this.leavingStage = false;
    this.anchor.set(spot.x, spot.z);
    this.stagePath = opts.path.map((p) => new THREE.Vector2(p.x, p.z));
    const last = this.stagePath[this.stagePath.length - 1];
    if (!last || Math.hypot(last.x - spot.x, last.y - spot.z) > 0.001) {
      this.stagePath.push(new THREE.Vector2(spot.x, spot.z));
    }
    this.walkingStage = true;
    this.onStage = false;
    this.state = 'idle';
    this.spawnT = Math.min(this.spawnT, 0.5);
  }

  /** Leave the stage. The next setAnchor() snaps the creature back to its home spot. */
  clearBandSpot(): void {
    if (!this.onStage && !this.walkingStage && !this.stageTarget) return;
    this.onStage = false;
    this.walkingStage = false;
    this.stageTarget = null;
    this.stagePath.length = 0;
    this.stageY = 0;
    this.leavingStage = true;
  }

  setBeat(beatFloat: number, energy: number): void {
    this.beat = beatFloat;
    this.energy = energy;
  }

  react(kind: ReactionKind): void {
    this.reactKind = kind;
    this.reactT = 0;
    this.reactDur = REACT_DUR[kind];
    if (kind === 'levelup' || kind === 'evolve') this.glowBoost = 1;
    this.onFx(this, kind);
  }

  /** World-space point near the creature's chest for camera focus and particles. */
  getFocus(out: THREE.Vector3): THREE.Vector3 {
    const s = this.rig.scale;
    return out.set(this.pos.x, this.stageY + s * (this.rig.bodyY + 0.25) + 0.15, this.pos.y);
  }

  update(dt: number, time: number, neighbours: CreatureActor[], musicOn: boolean): void {
    if (this.disposed) return;
    const d = Math.min(dt, 0.05);
    const rig = this.rig;
    const energy = musicOn ? this.energy : 0;
    const sit = !this.playing && !this.reactKind && !this.walkingStage;
    this.sitAmt = damp(this.sitAmt, sit ? 1 : 0, 6, d);
    const hungry = this.hunger < 25;
    if (this.spawnT < 1) this.spawnT = Math.min(1, this.spawnT + d * 2.2);

    // ------------------------------------------------ walk to the stage along the path, then climb up
    if (this.walkingStage && this.stageTarget) {
      const speed = this.stageSpeed * (hungry ? 0.72 : 1) * Math.max(0.75, Math.min(1.25, rig.scale));
      let remaining = speed * d;
      while (remaining > 0 && this.stagePath.length) {
        const wp = this.stagePath[0];
        const dx = wp.x - this.pos.x;
        const dz = wp.y - this.pos.y;
        const dd = Math.hypot(dx, dz);
        if (dd <= Math.max(remaining, 0.02)) {
          this.pos.set(wp.x, wp.y);
          remaining -= dd;
          this.stagePath.shift();
          if (dd > 0.001) this.targetFacing = Math.atan2(dx, dz);
        } else {
          this.pos.x += (dx / dd) * remaining;
          this.pos.y += (dz / dd) * remaining;
          this.targetFacing = Math.atan2(dx, dz);
          remaining = 0;
        }
      }
      if (this.stagePath.length === 0) {
        this.pos.set(this.stageTarget.x, this.stageTarget.z);
        this.stageY = this.stageTarget.y;
        this.onStage = true;
        this.walkingStage = false;
        this.state = 'idle';
        this.wait = 0.6 + Math.random() * 1.2;
      } else {
        // rise smoothly on the front steps: local z goes from the footprint front edge to the platform edge
        const ox = this.pos.x - this.stageCenterX;
        const oz = this.pos.y - this.stageCenterZ;
        const localZ = ox * Math.sin(this.stageFacing) + oz * Math.cos(this.stageFacing);
        const ramp = Math.max(0, Math.min(1, (this.stageHalfDepth - localZ) / STAGE_RAMP));
        this.stageY = this.stageTarget.y * ramp;
      }
    }
    // ------------------------------------------------ gentle wandering (not on a stage)
    if (!sit && !this.reactKind && !this.onStage && !this.walkingStage) {
      if (this.state === 'idle') {
        this.wait -= d;
        if (this.wait <= 0) {
          let ok = false;
          for (let i = 0; i < 8 && !ok; i++) {
            const r = Math.random();
            if (r < 0.62) {
              const a = Math.random() * Math.PI * 2;
              const rad = 0.35 + Math.random() * 0.85;
              this.target.set(this.anchor.x + Math.cos(a) * rad, this.anchor.y + Math.sin(a) * rad);
            } else {
              this.target.set(this.anchor.x, this.anchor.y);
            }
            ok = !this.blocker || !this.blocker(this.target.x, this.target.y);
          }
          if (ok) {
            this.state = 'move';
            this.moveT = 0;
          } else {
            this.wait = 0.8 + Math.random() * 1.5;
          }
        }
      } else {
        const tx = this.target.x - this.pos.x;
        const tz = this.target.y - this.pos.y;
        const dist = Math.hypot(tx, tz);
        const speed = (hungry ? 0.5 : Math.hypot(tx, tz) > 0 ? 0.95 : 0.95) * Math.max(0.75, Math.min(1.25, rig.scale)) * (musicOn && energy > 0.2 ? 1.12 : 1);
        this.moveT += d;
        if (dist < 0.06 || this.moveT > 5) {
          this.state = 'idle';
          this.wait = 1.3 + Math.random() * 3.4;
        } else {
          const step = Math.min(dist, speed * d);
          this.pos.x += (tx / dist) * step;
          this.pos.y += (tz / dist) * step;
          this.targetFacing = Math.atan2(tx, tz);
        }
      }
    }
    // separation from neighbours and a loose leash to the anchor (not for stage performers or walkers)
    if (!this.onStage && !this.walkingStage) {
      const sepR = 0.7 * Math.max(0.8, Math.min(1.25, rig.scale / 0.9));
      for (const o of neighbours) {
        if (o === this) continue;
        const dx = this.pos.x - o.pos.x;
        const dz = this.pos.y - o.pos.y;
        const dd = Math.hypot(dx, dz);
        if (dd > 0.001 && dd < sepR) {
          const push = (sepR - dd) * 0.5 * d * 6;
          this.pos.x += (dx / dd) * push;
          this.pos.y += (dz / dd) * push;
        }
      }
      const lx = this.pos.x - this.anchor.x;
      const lz = this.pos.y - this.anchor.y;
      const ld = Math.hypot(lx, lz);
      if (ld > 2.7 && this.anchored) {
        this.pos.x = this.anchor.x + (lx / ld) * 2.7;
        this.pos.y = this.anchor.y + (lz / ld) * 2.7;
      }
    }
    if (this.walkingStage) {
      this.facing = lerpAngle(this.facing, this.targetFacing, 1 - Math.exp(-9 * d));
    } else if (this.onStage) {
      this.facing = lerpAngle(this.facing, this.stageFacing, 1 - Math.exp(-6 * d));
    } else if (this.state === 'move' && !sit && !this.reactKind) {
      this.facing = lerpAngle(this.facing, this.targetFacing, 1 - Math.exp(-9 * d));
    }

    // ------------------------------------------------ reactions & groove
    let rp = -1;
    let rk: ReactionKind | null = null;
    if (this.reactKind) {
      this.reactT += d;
      rp = this.reactT / this.reactDur;
      if (rp >= 1) {
        this.reactKind = null;
        rp = -1;
      } else {
        rk = this.reactKind;
      }
    }
    const beatWave = musicOn && energy > 0.04 ? Math.pow(Math.abs(Math.sin(Math.PI * this.beat)), 3) : 0;
    this.glowBoost = damp(this.glowBoost, 0, 4, d);

    const role = this.def.music.role;
    const bounceFactor = role === 'drums' || role === 'percussion' ? 1.7 : role === 'bass' ? 0.7 : role === 'electronic' ? 1.25 : 1.0;
    const groove = (1 - this.sitAmt * 0.8);
    let hop = beatWave * energy * 0.11 * bounceFactor * groove;
    let sy = 1 + Math.sin(time * (1.6 + (1 - this.sitAmt) * 1.3) + this.phase) * (0.016 + 0.022 * this.sitAmt);
    let sxz = 1;
    let spin = 0;
    let mouth = beatWave * energy * (role === 'vocals' || role === 'melody' ? 0.85 : role === 'bass' ? 0.4 : role === 'percussion' ? 0.25 : 0);
    let glow = beatWave * energy * 0.5;
    let raise = beatWave > 0.55 ? 0.55 : 0;
    sy -= beatWave * energy * 0.045 * bounceFactor * groove;
    if (hungry && !rk) sy -= 0.025;
    if (rk && rp >= 0) {
      const p = rp;
      if (rk === 'sing') {
        const b = Math.abs(Math.sin(p * Math.PI * 3));
        hop += b * 0.22;
        sy -= b * 0.05;
        mouth = Math.max(mouth, 1);
        if (p < 0.65) raise = 1;
      } else if (rk === 'happy') {
        const b = Math.abs(Math.sin(p * Math.PI * 2));
        hop += b * 0.34;
        sy -= b * 0.04;
        raise = Math.max(raise, 0.8);
      } else if (rk === 'celebrate') {
        spin = p * Math.PI * 4;
        hop += Math.abs(Math.sin(p * Math.PI * 3)) * 0.42;
        raise = 1;
        mouth = Math.max(mouth, 0.8);
      } else if (rk === 'work') {
        const b = Math.abs(Math.sin(p * Math.PI * 2));
        hop += b * 0.3;
        sy -= b * 0.03;
        raise = Math.max(raise, 0.9);
        mouth = Math.max(mouth, 0.5);
      } else if (rk === 'feed') {
        const n = Math.abs(Math.sin(p * Math.PI * 5)) * (1 - p);
        sy *= 1 - n * 0.05;
        mouth = Math.max(mouth, 0.3 + n * 0.5);
      } else if (rk === 'pet') {
        const s = Math.sin(p * Math.PI);
        sy -= s * 0.16;
        sxz += s * 0.1;
        mouth = Math.max(mouth, 0.5 * s);
      } else if (rk === 'levelup') {
        hop += Math.sin(p * Math.PI) * 0.55;
        glow += Math.sin(p * Math.PI) * 1.5;
        raise = 1;
        mouth = Math.max(mouth, 0.8);
      } else if (rk === 'evolve') {
        hop += Math.sin(p * Math.PI) * 0.45;
        glow += (1 - p) * 2.2;
        mouth = Math.max(mouth, 0.6);
      }
    }
    // spawn-in pop
    const sp = this.spawnT;
    const pop = sp >= 1 ? 1 : Math.max(0.001, easeOutBack(sp));

    const base = rig.scale;
    rig.root.scale.set(base * pop * sxz, base * pop * sy, base * pop * sxz);
    const hover = rig.plan === 'floating' ? Math.sin(time * 1.8 + this.phase) * 0.06 : Math.sin(time * 1.4 + this.phase) * 0.018;
    rig.root.position.y = rig.float + hop + hover - this.sitAmt * base * 0.04;
    rig.root.rotation.x = -this.sitAmt * 0.1;
    const lift = Math.max(0, hop + (rig.float > 0 ? hover : 0));
    const shScale = rig.radius * base * 1.15 * (1 - Math.min(0.35, lift * 0.6));
    this.shadow.scale.set(shScale, shScale, 1);
    this.shadowMat.opacity = 0.22 * (1 - Math.min(0.5, lift * 0.8));
    this.group.position.set(this.pos.x, this.stageY, this.pos.y);
    this.group.rotation.y = this.facing + spin;

    // ------------------------------------------------ face: blink, look, mouth
    this.blinkT -= d;
    if (this.blinkT <= 0) {
      this.blinkT = 2 + Math.random() * 3.5;
      this.blinkAnim = 0.13;
    }
    if (this.blinkAnim > 0) this.blinkAnim -= d;
    const eyeOpen = this.blinkAnim > 0 ? 0.1 : hungry ? 0.68 : Math.max(0.08, 1 - this.sitAmt * 0.82);
    for (const e of [rig.eyeL, rig.eyeR]) {
      if (!e) continue;
      const b = e.userData.baseScale as number;
      e.scale.set(b, Math.max(0.02, b * eyeOpen), b);
    }
    this.lookT -= d;
    if (this.lookT <= 0) {
      this.lookT = 1.2 + Math.random() * 2.8;
      this.lookTarget = (this.state === 'move' || this.walkingStage) ? 0 : (Math.random() - 0.5) * 0.75;
    }
    this.lookCur = damp(this.lookCur, this.lookTarget, 5, d);
    for (const p of [rig.pupilL, rig.pupilR]) {
      if (!p) continue;
      p.position.x = (p.userData.baseX as number) + this.lookCur * 0.34;
      p.position.y = (p.userData.baseY as number) + Math.sin(time * 0.9 + this.phase) * 0.08;
    }
    rig.face.rotation.y = this.lookCur * 0.35;
    rig.face.rotation.z = Math.sin(time * 1.3 + this.phase) * 0.03;
    rig.face.position.y = rig.faceRestY + Math.sin(time * 1.7 + this.phase) * 0.012 + (rk === 'sing' && rp >= 0 ? Math.abs(Math.sin(rp * Math.PI * 3)) * 0.03 : 0);

    this.mouthOpen = Math.max(this.mouthOpen, Math.min(1, mouth));
    this.mouthOpen = Math.max(0, this.mouthOpen - d * 2.8);
    if (rig.mouth) {
      const m = rig.mouth;
      const mo = this.mouthOpen;
      const k = m.userData.isBeak ? 0.7 : 1.5;
      m.scale.y = rig.mouthBaseY * (1 + mo * k);
      m.scale.x = rig.mouthBaseX * (1 + mo * 0.15);
    }

    // ------------------------------------------------ limbs & ornaments
    if (rig.wingL && rig.wingR) {
      const flap = Math.sin(time * (5 + (1 - this.sitAmt) * 3) + this.phase) * (0.15 + energy * 0.22 + (rk ? 0.22 : 0));
      rig.wingL.rotation.z = 0.26 + flap;
      rig.wingR.rotation.z = -0.26 - flap;
    }
    this.armRaise = damp(this.armRaise, raise, 9, d);
    if (rig.armL && rig.armR) {
      if (rig.plan === 'crab') {
        rig.armL.rotation.z = -this.armRaise * 0.6 + Math.sin(time * 2 + this.phase) * 0.06;
        rig.armR.rotation.z = this.armRaise * 0.6 - Math.sin(time * 2 + this.phase) * 0.06;
      } else {
        const swing = Math.sin(time * 2.1 + this.phase) * 0.14 * (1 - this.armRaise);
        rig.armL.rotation.z = -(0.12 + this.armRaise * 1.75) + Math.sin(time * 1.8 + this.phase) * 0.05;
        rig.armR.rotation.z = 0.12 + this.armRaise * 1.75 - Math.sin(time * 1.8 + this.phase) * 0.05;
        rig.armL.rotation.x = swing - this.armRaise * 0.35;
        rig.armR.rotation.x = -swing - this.armRaise * 0.35;
      }
    }
    if (rig.tail) {
      rig.tail.rotation.y = Math.sin(time * 2.6 + this.phase) * 0.28;
      rig.tail.rotation.x = Math.sin(time * 1.9 + this.phase) * 0.07;
    }
    if (rig.earL) rig.earL.rotation.z = Math.sin(time * 2.4 + this.phase) * 0.09;
    if (rig.earR) rig.earR.rotation.z = -Math.sin(time * 2.4 + this.phase + 0.4) * 0.09;
    for (const o of rig.orbitals) {
      const a = time * o.speed + o.phase;
      o.obj.position.set(Math.cos(a) * o.radius, o.y + Math.sin(time * 1.5 + o.phase) * 0.07, Math.sin(a) * o.radius);
      o.obj.rotation.y = time * 1.5;
    }
    if (rig.glowMats.length) {
      const g = 1 + 0.16 * Math.sin(time * 3 + this.phase) + glow + this.glowBoost * 1.6 - this.sitAmt * 0.45;
      for (const m of rig.glowMats) m.emissiveIntensity = Math.max(0.05, ((m.userData.baseEI as number) ?? 1) * g);
    }
    void this.seeded;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    disposeTree(this.rig.root);
    this.hitMat.dispose();
    this.shadowMat.dispose();
    this.group.removeFromParent();
  }
}
