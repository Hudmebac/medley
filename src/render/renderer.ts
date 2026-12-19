import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { EvolutionStage, IslandDef, IslandState, PlacedBuilding } from '../core/types';
import type { PlacementPreview, PickedThing, RenderCreature, WorldRendererLike } from '../core/services';
import { GRID_CELL, GRID_SIZE } from '../core/constants';
import { isCellUnlocked, rotatedSize } from '../core/grid';
import { hashString } from '../core/rng';
import { CREATURES } from '../data/creatures';
import { BUILDINGS } from '../data/buildings';
import {
  GeoLib, blockCenter, cellCenterX, cellCenterZ, worldToGrid,
  basicMat, disposeTree, clamp, damp, lerp, lerpAngle, smoothstep,
} from './util';
import { IslandWorld } from './world';
import { ParticlePool } from './effects';
import { CreatureActor, type ReactionKind } from './creatures';
import { BuildingVisual, createBuildingVisual } from './buildings';
import {
  CREATURE_PAD, findWalkPath, footprintRect, insideRect, isBlocked, jamSpot, pushOut, stageApproach, stageSpot, type Footprint,
} from './collision';

type Quality = 'low' | 'medium' | 'high';

interface AnchorTarget {
  x: number;
  z: number;
  y: number;
  facing: number | null;
  onStage: boolean;
  /** Walk faster than the normal stage stroll (bandstand jam guests). */
  hurry?: boolean;
  stage?: { uid: string; centerX: number; centerZ: number; halfDepth: number; approach: { x: number; z: number } };
}

interface CamPose {
  target: THREE.Vector3;
  dist: number;
  yaw: number;
  pitch: number;
}
interface PointerRec {
  x: number;
  y: number;
}

const DEFAULT_POSE = { x: 0, y: 0.7, z: 0.7, dist: 30, yaw: 0, pitch: 0.62 };

function clonePose(p: CamPose): CamPose {
  return { target: p.target.clone(), dist: p.dist, yaw: p.yaw, pitch: p.pitch };
}

/**
 * Three.js implementation of WorldRendererLike.
 * Owns the scene, camera, orbit controller, post-processing and all visual actors.
 */
export class HeliosRenderer implements WorldRendererLike {
  private canvas: HTMLCanvasElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(42, 1, 0.1, 420);
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private geo = new GeoLib();

  private world: IslandWorld | null = null;
  private island: IslandDef | null = null;
  private islandState: IslandState | null = null;
  private actors = new Map<string, CreatureActor>();
  private buildings = new Map<string, BuildingVisual>();
  private tokenBadges = new Map<string, number>();
  private creatureList: RenderCreature[] = [];
  /** Building footprints on the current island (world rectangles) for creature collision. */
  private colliders: Footprint[] = [];
  private pool: ParticlePool | null = null;

  private quality: Quality = 'high';
  private reducedMotion = false;
  private particlesOn = true;

  private raf: number | null = null;
  private time = 0;
  private lastMs = 0;
  private running = true;
  private contextLost = false;
  private disposed = false;

  // beat state
  private beatFloat = 0;
  private beatEnergy = 0;
  private beatAt = 0;

  // camera
  private cam: CamPose = { target: new THREE.Vector3(DEFAULT_POSE.x, DEFAULT_POSE.y, DEFAULT_POSE.z), dist: DEFAULT_POSE.dist, yaw: DEFAULT_POSE.yaw, pitch: DEFAULT_POSE.pitch };
  private dst: CamPose = { target: new THREE.Vector3(DEFAULT_POSE.x, DEFAULT_POSE.y, DEFAULT_POSE.z), dist: DEFAULT_POSE.dist, yaw: DEFAULT_POSE.yaw, pitch: DEFAULT_POSE.pitch };
  private pointers = new Map<number, PointerRec>();
  private down: { x: number; y: number; t: number; button: number; id: number; moved: boolean; pan: boolean } | null = null;
  private pinchDist = 0;
  private pinchMid = { x: 0, y: 0 };
  private dragging = false;
  private flyT = 0;
  private showcaseUid: string | null = null;
  private showcaseT = 0;
  private showcaseYaw = 0;
  private savedDst: CamPose | null = null;
  private tmpV3 = new THREE.Vector3();
  private ray = new THREE.Raycaster();
  private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  // selection & highlights
  private selection: { type: 'creature' | 'building' | 'plot'; id: string } | null = null;
  private selRing: THREE.Mesh | null = null;
  private selFrame: THREE.Mesh | null = null;
  private selMat: THREE.MeshBasicMaterial | null = null;

  // placement ghost
  private preview: PlacementPreview | null = null;
  private ghostKey = '';
  private ghost: THREE.Group | null = null;
  private ghostMats: THREE.Material[] = [];
  private ghostTint = true;
  private ghostCells: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];

  // plot highlight pool
  private plotTiles: { mesh: THREE.Mesh; mat: THREE.Material; kind: 'valid' | 'invalid' | 'range' }[] = [];

  private pickCb: ((p: PickedThing) => void) | null = null;
  private listeners: (() => void)[] = [];
  private resizeObs: ResizeObserver | null = null;

  // ------------------------------------------------------------------ lifecycle
  mount(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    canvas.style.touchAction = 'none';
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 420);
    this.scene.add(this.camera);
    this.pool = new ParticlePool(this.scene, 440);

    this.attachEvents();
    this.resize();
    this.lastMs = performance.now();
    this.loop(this.lastMs);
  }

  private attachEvents(): void {
    const canvas = this.canvas;
    if (!canvas) return;
    const on = <K extends keyof WindowEventMap>(target: Window | Document | HTMLElement, type: string, fn: (e: Event) => void, opts?: AddEventListenerOptions) => {
      target.addEventListener(type, fn as EventListener, opts);
      this.listeners.push(() => target.removeEventListener(type, fn as EventListener, opts));
    };
    on(window, 'resize', () => this.resize());
    on(canvas, 'contextmenu', (e) => e.preventDefault());
    const onVis = () => { this.lastMs = performance.now(); };
    on(document, 'visibilitychange', onVis);
    on(canvas, 'webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
      console.warn('[Helios renderer] WebGL context lost; pausing until it is restored.');
    });
    on(canvas, 'webglcontextrestored', () => {
      this.contextLost = false;
      console.info('[Helios renderer] WebGL context restored.');
    });
    on(canvas, 'pointerdown', (e) => this.onPointerDown(e as PointerEvent));
    on(canvas, 'pointermove', (e) => this.onPointerMove(e as PointerEvent));
    on(canvas, 'pointerup', (e) => this.onPointerUp(e as PointerEvent, true));
    on(canvas, 'pointercancel', (e) => this.onPointerUp(e as PointerEvent, false));
    on(canvas, 'pointerleave', () => this.setCreatureHover(null));
    on(canvas, 'wheel', (e) => this.onWheel(e as WheelEvent), { passive: false });
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObs = new ResizeObserver(() => this.resize());
      this.resizeObs.observe(canvas);
    }
  }

  private resolveQuality(q: 'auto' | 'low' | 'medium' | 'high' | undefined): Quality {
    if (q === 'low' || q === 'medium' || q === 'high') return q;
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
    return mobile ? 'medium' : 'high';
  }

  private setupPostFX(): void {
    this.disposeComposer();
    if (!this.renderer || this.quality === 'low') return;
    try {
      const w = this.canvas?.clientWidth || window.innerWidth || 1280;
      const h = this.canvas?.clientHeight || window.innerHeight || 720;
      const composer = new EffectComposer(this.renderer);
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.3, 0.7, 0.86);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      this.composer = composer;
      this.bloomPass = bloom;
      composer.setPixelRatio(this.renderer.getPixelRatio());
      composer.setSize(w, h);
    } catch (err) {
      console.warn('[Helios renderer] Post-processing unavailable; rendering directly.', err);
      this.composer = null;
      this.bloomPass = null;
    }
  }

  private disposeComposer(): void {
    try {
      this.composer?.dispose();
    } catch {
      /* ignore */
    }
    this.composer = null;
    this.bloomPass = null;
  }

  resize(): void {
    const canvas = this.canvas;
    const r = this.renderer;
    if (!canvas || !r) return;
    const w = Math.max(1, canvas.clientWidth || window.innerWidth || 1280);
    const h = Math.max(1, canvas.clientHeight || window.innerHeight || 720);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    r.setSize(w, h, false);
    if (this.composer) {
      this.composer.setPixelRatio(r.getPixelRatio());
      this.composer.setSize(w, h);
    }
  }

  async loadIsland(
    island: IslandDef,
    state: IslandState,
    opts?: { reducedMotion?: boolean; particles?: boolean; quality?: 'low' | 'medium' | 'high' },
  ): Promise<void> {
    this.island = island;
    this.islandState = state;
    this.reducedMotion = !!opts?.reducedMotion;
    this.particlesOn = opts?.particles !== false;
    const q = this.resolveQuality(opts?.quality);
    const qualityChanged = q !== this.quality;
    this.quality = q;

    // clear dynamic content
    this.setSelected(null);
    this.setPlacement(null);
    this.setPlotHighlight(null);
    this.tokenBadges.clear();
    if (this.showcaseUid) this.showcaseCreature(null);
    for (const a of this.actors.values()) a.dispose();
    this.actors.clear();
    for (const b of this.buildings.values()) b.dispose();
    this.buildings.clear();
    this.creatureList = [];
    this.colliders = [];
    if (this.world) {
      this.world.dispose();
      this.world = null;
    }

    const r = this.renderer;
    if (r) {
      const pr = Math.min(window.devicePixelRatio || 1, q === 'high' ? 2 : q === 'medium' ? 1.5 : 1);
      r.setPixelRatio(pr);
      if (qualityChanged || !this.composer) {
        if (q !== 'low') this.setupPostFX();
        else this.disposeComposer();
      }
      r.shadowMap.enabled = true;
      r.toneMapping = THREE.ACESFilmicToneMapping;
      r.toneMappingExposure = 1.05;
    }
    this.resize();

    const world = new IslandWorld(island, state, this.geo, { reducedMotion: this.reducedMotion, particles: this.particlesOn });
    world.configureShadows(q === 'high' ? 2048 : 1024);
    this.world = world;
    this.scene.add(world.group);
    this.scene.fog = world.fog;
    this.scene.background = new THREE.Color(island.palette.skyHorizon);

    // reset camera & give a cinematic approach
    this.dst = { target: new THREE.Vector3(DEFAULT_POSE.x, DEFAULT_POSE.y, DEFAULT_POSE.z), dist: DEFAULT_POSE.dist, yaw: DEFAULT_POSE.yaw, pitch: DEFAULT_POSE.pitch };
    this.cam = clonePose(this.dst);
    if (!this.reducedMotion) this.flyIn();
    this.updateCamera(1);

    // resolve after two rendered frames
    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve();
      };
      const tick = () => {
        if (this.disposed || !this.running || !this.renderer) {
          finish();
          return;
        }
        try {
          this.renderFrame(0.016);
        } catch (err) {
          console.warn('[Helios renderer] render error', err);
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      setTimeout(finish, 2500);
    });
  }

  // ------------------------------------------------------------------ main loop
  private loop = (now: number): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden || !this.running || this.contextLost || !this.renderer) {
      this.lastMs = now;
      return;
    }
    const rawDt = (now - this.lastMs) / 1000;
    this.lastMs = now;
    const dt = clamp(rawDt, 0, 0.05);
    this.time += dt;
    try {
      this.renderFrame(dt);
    } catch (err) {
      // Do not let a single bad frame kill the loop.
      if (!this.frameErrorLogged) {
        this.frameErrorLogged = true;
        console.warn('[Helios renderer] frame error', err);
      }
    }
  };
  private frameErrorLogged = false;

  private renderFrame(dt: number): void {
    if (!this.renderer) return;
    const nowMs = performance.now();
    const active = nowMs - this.beatAt < 450 && this.beatEnergy > 0.02;
    const beatEnergy = active ? this.beatEnergy : 0;
    const beatInfo = { beatFloat: this.beatFloat, energy: beatEnergy };
    const now = Date.now();

    if (this.world) this.world.update(dt, this.time);

    // creatures
    const neighbours: CreatureActor[] = [];
    for (const a of this.actors.values()) neighbours.push(a);
    for (const a of neighbours) {
      a.setBeat(this.beatFloat, beatEnergy);
      a.update(dt, this.time, neighbours, active);
    }
    // keep every creature that is not on a stage or walking there outside the building footprints
    for (const a of neighbours) {
      if (a.onStage || a.walkingToStage) continue;
      const p = pushOut(this.colliders, a.pos.x, a.pos.y, CREATURE_PAD);
      if (p.moved) a.pos.set(p.x, p.z);
    }
    // buildings
    for (const b of this.buildings.values()) b.update(dt, this.time, beatInfo, now, active);
    // particles
    this.pool?.update(dt);
    // highlights
    this.updateHighlights(nowMs);
    // camera
    this.updateCamera(dt);
    // render
    if (this.composer) this.composer.render(dt);
    else this.renderer.render(this.scene, this.camera);
  }

  private updateHighlights(nowMs: number): void {
    const t = nowMs / 1000;
    // selection
    if (this.selMat) this.selMat.opacity = 0.72 + 0.25 * Math.sin(t * 4.5);
    if (this.selection?.type === 'creature') {
      const a = this.actors.get(this.selection.id);
      if (a && this.selRing) {
        const s = a.rig.scale;
        this.selRing.visible = true;
        this.selRing.position.set(a.pos.x, 0.07 + a.stageY, a.pos.y);
        const rad = Math.max(0.8, a.rig.radius * s * 1.45);
        this.selRing.scale.set(rad * 1.0, rad * 1.0, rad * 1.0);
      }
      if (this.selFrame) this.selFrame.visible = false;
    } else if (this.selection?.type === 'building') {
      if (this.selRing) this.selRing.visible = false;
      const v = this.buildings.get(this.selection.id);
      if (v && this.selFrame) {
        this.selFrame.visible = true;
        const def = v.def;
        const { w: rw, h: rh } = rotatedSize(def.w, def.h, v.placed.rotation);
        const c = blockCenter(v.placed.gridX, v.placed.gridY, rw, rh);
        this.selFrame.position.set(c.x, 0.07, c.z);
        this.selFrame.scale.set(rw * GRID_CELL + 0.5, rh * GRID_CELL + 0.5, 1);
      }
    } else if (this.selection?.type === 'plot') {
      if (this.selRing) this.selRing.visible = false;
      if (this.selFrame) {
        const [x, y] = this.selection.id.split(',').map(Number);
        this.selFrame.visible = true;
        this.selFrame.position.set(cellCenterX(x), 0.07, cellCenterZ(y));
        this.selFrame.scale.set(GRID_CELL + 0.2, GRID_CELL + 0.2, 1);
      }
    } else {
      if (this.selRing) this.selRing.visible = false;
      if (this.selFrame) this.selFrame.visible = false;
    }
    // placement ghost pulse
    if (this.ghost && this.preview) {
      const pulse = 0.5 + 0.12 * Math.sin(t * 5);
      for (const m of this.ghostMats) {
        const sm = m as THREE.MeshStandardMaterial;
        if (sm.isMeshStandardMaterial) sm.opacity = pulse;
        else (m as THREE.MeshBasicMaterial).opacity = Math.min(pulse, 0.7);
      }
      for (const c of this.ghostCells) c.mat.opacity = 0.26 + 0.1 * Math.sin(t * 5);
    }
    // plot tiles pulse
    for (const pt of this.plotTiles) {
      if (!pt.mesh.visible) continue;
      if (pt.kind === 'valid') (pt.mat as THREE.MeshBasicMaterial).opacity = 0.34 + 0.2 * Math.sin(t * 4);
      else if (pt.kind === 'range') (pt.mat as THREE.MeshBasicMaterial).opacity = 0.32 + 0.1 * Math.sin(t * 2);
    }
  }

  // ------------------------------------------------------------------ camera
  private updateCamera(dt: number): void {
    const c = this.cam;
    const dst = this.dst;
    let speed = 8;
    if (this.showcaseUid) {
      const a = this.actors.get(this.showcaseUid);
      if (a) {
        this.showcaseT += dt;
        a.getFocus(this.tmpV3);
        const s = Math.max(0.8, a.rig.scale);
        dst.target.set(this.tmpV3.x, this.tmpV3.y, this.tmpV3.z);
        dst.dist = 5.0 + s * 2.3;
        dst.yaw = this.showcaseYaw + this.showcaseT * 0.3;
        dst.pitch = 0.3;
        speed = 4.2;
      }
    }
    if (this.flyT > 0) {
      this.flyT -= dt;
      speed = 2.7;
    }
    const k = dt <= 0 ? 1 : 1 - Math.exp(-speed * dt);
    c.target.lerp(dst.target, k);
    c.dist = lerp(c.dist, dst.dist, k);
    c.yaw = lerpAngle(c.yaw, dst.yaw, k);
    c.pitch = lerp(c.pitch, dst.pitch, k);
    const drift = !this.reducedMotion && !this.dragging && !this.showcaseUid ? Math.sin(this.time * 0.09) * 0.035 : 0;
    const yaw = c.yaw + drift;
    const cp = Math.cos(c.pitch);
    this.camera.position.set(
      c.target.x + Math.sin(yaw) * cp * c.dist,
      c.target.y + Math.sin(c.pitch) * c.dist,
      c.target.z + Math.cos(yaw) * cp * c.dist,
    );
    this.camera.lookAt(c.target);
  }

  /** Move the view by (dx, dy) screen pixels: positive dx looks further right, positive dy looks further down. */
  panCamera(dx: number, dy: number): void {
    this.panBy(-dx, -dy);
  }

  zoomCamera(factor: number): void {
    this.dst.dist = clamp(this.dst.dist * factor, 9, 55);
  }

  resetCamera(): void {
    this.dst.target.set(DEFAULT_POSE.x, DEFAULT_POSE.y, DEFAULT_POSE.z);
    this.dst.dist = DEFAULT_POSE.dist;
    this.dst.yaw = DEFAULT_POSE.yaw;
    this.dst.pitch = DEFAULT_POSE.pitch;
  }

  private panBy(dx: number, dy: number): void {
    const yaw = this.dst.yaw;
    const speed = this.dst.dist * 0.0012;
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    this.dst.target.x += (-dx * rx + dy * fx) * speed;
    this.dst.target.z += (-dx * rz + dy * fz) * speed;
    const panLimit = GRID_SIZE - 1;
    this.dst.target.x = clamp(this.dst.target.x, -panLimit, panLimit);
    this.dst.target.z = clamp(this.dst.target.z, -panLimit, panLimit);
  }

  private onPointerDown(e: PointerEvent): void {
    if (!this.canvas) return;
    this.setCreatureHover(null);
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.down = { x: e.clientX, y: e.clientY, t: performance.now(), button: e.button, id: e.pointerId, moved: false, pan: e.button === 2 || e.shiftKey };
    this.dragging = true;
    if (this.pointers.size === 2) {
      const pts = [...this.pointers.values()];
      this.pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      this.pinchMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
    }
  }

  private onPointerMove(e: PointerEvent): void {
    // Mouse hover (no button held): report the ground cell under the cursor for placement previews.
    if (!this.down && e.pointerType !== 'touch') {
      if (this.hoverCb) {
        const hg = this.screenToGrid(e.clientX, e.clientY);
        const ok = hg && hg.x >= 0 && hg.y >= 0 && hg.x < GRID_SIZE && hg.y < GRID_SIZE ? { x: hg.x, y: hg.y } : null;
        const hk = ok ? `${ok.x},${ok.y}` : '';
        if (hk !== this.lastHoverKey) {
          this.lastHoverKey = hk;
          this.hoverCb(ok);
        }
      }
      // Creature under the cursor: the UI shows its name and level.
      this.setCreatureHover(this.creatureAt(e.clientX, e.clientY), e.clientX, e.clientY);
    }
    const prev = this.pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;
    if (this.pointers.size >= 2) {
      const pts = [...this.pointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      if (this.pinchDist > 0 && dist > 0) {
        this.dst.dist = clamp(this.dst.dist * (this.pinchDist / dist), 9, 55);
      }
      if (this.pinchMid.x !== 0) this.panBy(mid.x - this.pinchMid.x, mid.y - this.pinchMid.y);
      this.pinchDist = dist;
      this.pinchMid = mid;
      if (this.down) this.down.moved = true;
      return;
    }
    if (!this.down || this.down.id !== e.pointerId) return;
    if (!this.down.moved && Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 6) this.down.moved = true;
    if (!this.down.moved) return;
    if (this.down.pan) {
      this.panBy(dx, dy);
    } else {
      this.dst.yaw -= dx * 0.0058;
      this.dst.pitch = clamp(this.dst.pitch + dy * 0.004, 0.16, 1.32);
    }
  }

  private onPointerUp(e: PointerEvent, allowPick: boolean): void {
    this.pointers.delete(e.pointerId);
    const down = this.down;
    if (down && down.id === e.pointerId) {
      this.down = null;
      this.dragging = false;
      const dt = performance.now() - down.t;
      if (allowPick && !down.moved && dt < 400 && down.button === 0) this.handlePick(e.clientX, e.clientY);
    }
    if (this.pointers.size === 0) {
      this.dragging = false;
      this.down = null;
    }
  }

  private onWheel(e: WheelEvent): void {
    e.preventDefault();
    const factor = Math.exp(clamp(e.deltaY, -120, 120) * 0.0011);
    this.dst.dist = clamp(this.dst.dist * factor, 9, 55);
  }

  private handlePick(cx: number, cy: number): void {
    if (!this.pickCb || !this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((cx - rect.left) / rect.width) * 2 - 1;
    const ny = -((cy - rect.top) / rect.height) * 2 + 1;
    this.ray.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    // Ground cell under the cursor. It travels with every pick, so placing and moving
    // still work when the click lands on a creature or a building.
    const planeHit = this.ray.ray.intersectPlane(this.plane, this.tmpV3);
    const g = planeHit ? worldToGrid(planeHit.x, planeHit.z) : null;
    const inGrid = !!g && g.x >= 0 && g.y >= 0 && g.x < GRID_SIZE && g.y < GRID_SIZE;
    const targets: THREE.Object3D[] = [];
    for (const a of this.actors.values()) targets.push(a.hit);
    for (const b of this.buildings.values()) {
      targets.push(b.hit);
      for (const t of b.extraPickTargets) targets.push(t);
    }
    const hits = this.ray.intersectObjects(targets, false);
    if (hits.length > 0) {
      const h = hits[0];
      const ud = h.object.userData as { pickType?: string; id?: string };
      if (ud.pickType === 'creature' && ud.id) {
        this.pickCb({ type: 'creature', id: ud.id, grid: inGrid ? g! : undefined });
        return;
      }
      if (ud.pickType === 'building' && ud.id) {
        this.pickCb({ type: 'building', id: ud.id, grid: inGrid ? g! : undefined });
        return;
      }
      if (ud.pickType === 'token' && ud.id) {
        this.pickCb({ type: 'token', id: ud.id, grid: inGrid ? g! : undefined });
        return;
      }
    }
    if (!g) return;
    if (inGrid) {
      const unlocked = this.island && this.islandState ? isCellUnlocked(this.island, this.islandState.expansions, g.x, g.y) : true;
      if (!unlocked) {
        this.pickCb({ type: 'plot', grid: g });
        return;
      }
    }
    this.pickCb({ type: 'ground', grid: g });
  }

  /** Id of the creature under a screen point, or null. */
  private creatureAt(cx: number, cy: number): string | null {
    if (!this.canvas) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const nx = ((cx - rect.left) / rect.width) * 2 - 1;
    const ny = -((cy - rect.top) / rect.height) * 2 + 1;
    this.ray.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    const targets: THREE.Object3D[] = [];
    for (const a of this.actors.values()) targets.push(a.hit);
    const hits = this.ray.intersectObjects(targets, false);
    for (const h of hits) {
      const ud = h.object.userData as { pickType?: string; id?: string };
      if (ud.pickType === 'creature' && ud.id) return ud.id;
    }
    return null;
  }

  /** Screen position (CSS pixels) of a creature's chest. Used by the hover tooltip and tests. */
  /** Test helper: creature positions and building footprints of the current island. */
  layoutSnapshot(): {
    creatures: { uid: string; x: number; z: number; onStage: boolean; walking: boolean }[];
    footprints: { uid: string; minX: number; maxX: number; minZ: number; maxZ: number }[];
  } {
    return {
      creatures: [...this.actors.values()].map((a) => ({ uid: a.uid, x: a.pos.x, z: a.pos.y, onStage: a.onStage, walking: a.walkingToStage })),
      footprints: this.colliders.map((c) => ({ ...c })),
    };
  }

  creatureToScreen(uid: string): { x: number; y: number } | null {
    if (!this.canvas) return null;
    const a = this.actors.get(uid);
    if (!a) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const v = a.getFocus(this.tmpV3).project(this.camera);
    if (!Number.isFinite(v.x) || !Number.isFinite(v.y)) return null;
    return { x: rect.left + (v.x * 0.5 + 0.5) * rect.width, y: rect.top + (-v.y * 0.5 + 0.5) * rect.height };
  }

  screenToGrid(clientX: number, clientY: number): { x: number; y: number } | null {
    if (!this.canvas) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.ray.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    const hit = this.ray.ray.intersectPlane(this.plane, this.tmpV3);
    if (!hit) return null;
    return worldToGrid(hit.x, hit.z);
  }

  /** Screen position (CSS pixels) of the point at `height` above the centre of a grid cell. Used by tests and focus helpers. */
  gridToScreen(gridX: number, gridY: number, height = 1): { x: number; y: number } | null {
    if (!this.canvas) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const v = this.tmpV3.set(cellCenterX(gridX), height, cellCenterZ(gridY)).project(this.camera);
    if (!Number.isFinite(v.x) || !Number.isFinite(v.y)) return null;
    return { x: rect.left + (v.x * 0.5 + 0.5) * rect.width, y: rect.top + (-v.y * 0.5 + 0.5) * rect.height };
  }

  focusOn(target: { type: 'creature' | 'building' | 'point'; id?: string; x?: number; z?: number; zoom?: number }): void {
    if (this.showcaseUid) this.showcaseCreature(null);
    if (target.type === 'creature' && target.id) {
      const a = this.actors.get(target.id);
      if (a) {
        a.getFocus(this.tmpV3);
        this.dst.target.set(this.tmpV3.x, this.tmpV3.y, this.tmpV3.z);
      }
    } else if (target.type === 'building' && target.id) {
      const v = this.buildings.get(target.id);
      if (v) {
        this.dst.target.set(v.group.position.x, Math.min(2.4, v.hitHeight * 0.45), v.group.position.z);
      }
    } else if (target.type === 'point') {
      this.dst.target.set(target.x ?? this.dst.target.x, 0.6, target.z ?? this.dst.target.z);
    }
    const zoom = clamp(target.zoom ?? 15, 9, 46);
    this.dst.dist = zoom;
    this.dst.pitch = clamp(this.dst.pitch, 0.3, 0.85);
    this.flyT = 0;
    this.ensureSelectionRings();
  }

  showcaseCreature(uid: string | null): void {
    if (uid) {
      if (!this.actors.has(uid)) return;
      if (this.showcaseUid) {
        this.showcaseUid = uid;
        this.showcaseT = 0;
        return;
      }
      this.savedDst = clonePose(this.dst);
      this.showcaseUid = uid;
      this.showcaseT = 0;
      this.showcaseYaw = this.cam.yaw + 0.5;
      this.flyT = 0;
    } else if (this.showcaseUid) {
      this.showcaseUid = null;
      if (this.savedDst) {
        this.dst = this.savedDst;
        this.savedDst = null;
      }
    }
  }

  flyIn(): void {
    if (this.reducedMotion) {
      this.cam = clonePose(this.dst);
      this.flyT = 0;
      return;
    }
    this.cam.yaw = this.dst.yaw - 0.95;
    this.cam.pitch = 0.98;
    this.cam.dist = 50;
    this.cam.target.set(this.dst.target.x - 3, 2.2, this.dst.target.z + 6);
    this.flyT = 2.6;
  }

  // ------------------------------------------------------------------ buildings & creatures sync
  syncBuildings(buildings: PlacedBuilding[]): void {
    if (!this.scene) return;
    const seen = new Set<string>();
    for (const p of buildings) {
      const def = BUILDINGS[p.defId];
      if (!def) continue;
      seen.add(p.uid);
      let v = this.buildings.get(p.uid);
      if (v && v.def.id !== p.defId) {
        v.dispose();
        this.buildings.delete(p.uid);
        v = undefined;
      }
      if (!v) {
        v = createBuildingVisual(p.uid, def, p, this.geo, this.island ?? undefined);
        this.buildings.set(p.uid, v);
        this.scene.add(v.group);
      } else {
        v.setPlaced(p);
      }
      v.setTokenAmount(this.tokenBadges.get(p.uid) ?? 0);
      const { w: rw, h: rh } = rotatedSize(def.w, def.h, p.rotation);
      const c = blockCenter(p.gridX, p.gridY, rw, rh);
      v.group.position.set(c.x, 0, c.z);
      v.group.rotation.y = -p.rotation * Math.PI * 0.5;
    }
    for (const [uid, v] of [...this.buildings]) {
      if (!seen.has(uid)) {
        v.dispose();
        this.buildings.delete(uid);
      }
    }
    this.colliders = [];
    for (const p of buildings) {
      const def = BUILDINGS[p.defId];
      if (!def) continue;
      const { w: rw, h: rh } = rotatedSize(def.w, def.h, p.rotation);
      const c = blockCenter(p.gridX, p.gridY, rw, rh);
      this.colliders.push(footprintRect(p.uid, c.x, c.z, rw, rh));
    }
    this.reanchorCreatures();
  }

  private anchorFor(rc: RenderCreature): AnchorTarget {
    // Band members stand on the stage platform.
    if (rc.bandUid) {
      const v = this.buildings.get(rc.bandUid);
      if (v?.def.stage) {
        const { w: rw, h: rh } = rotatedSize(v.def.w, v.def.h, v.placed.rotation);
        const c = blockCenter(v.placed.gridX, v.placed.gridY, rw, rh);
        const s = stageSpot(c.x, c.z, v.placed.rotation, rc.bandSlot ?? 0);
        const halfDepth = (rh * GRID_CELL) / 2;
        const rawApproach = stageApproach(c.x, c.z, v.placed.rotation, halfDepth);
        const free = pushOut(this.colliders, rawApproach.x, rawApproach.z, CREATURE_PAD + 0.06);
        const approach = { x: free.x, z: free.z };
        return {
          x: s.x, z: s.z, y: s.y, facing: s.facing, onStage: true,
          stage: { uid: v.uid, centerX: c.x, centerZ: c.z, halfDepth, approach },
        };
      }
    }
    // Bandstand jam guests gather on the ground in front of the bandstand and face it.
    if (rc.jamUid) {
      const v = this.buildings.get(rc.jamUid);
      if (v?.def.stage) {
        const { w: rw, h: rh } = rotatedSize(v.def.w, v.def.h, v.placed.rotation);
        const c = blockCenter(v.placed.gridX, v.placed.gridY, rw, rh);
        const halfDepth = (rh * GRID_CELL) / 2;
        const raw = jamSpot(c.x, c.z, v.placed.rotation, halfDepth, rc.jamSlot ?? 0);
        const free = pushOut(this.colliders, raw.x, raw.z, CREATURE_PAD + 0.06);
        const facing = Math.atan2(c.x - free.x, c.z - free.z);
        return {
          x: free.x, z: free.z, y: 0, facing, onStage: true, hurry: true,
          stage: { uid: v.uid, centerX: c.x, centerZ: c.z, halfDepth, approach: { x: free.x, z: free.z } },
        };
      }
    }
    if (rc.habitatUid) {
      const v = this.buildings.get(rc.habitatUid);
      if (v) {
        const def = v.def;
        const { w: rw, h: rh } = rotatedSize(def.w, def.h, v.placed.rotation);
        const c = blockCenter(v.placed.gridX, v.placed.gridY, rw, rh);
        const hw = (rw * GRID_CELL) / 2;
        const hd = (rh * GRID_CELL) / 2;
        const slot = Math.max(0, rc.slot);
        const a = 0.75 + slot * 2.399 + (hashString(rc.uid) % 100) * 0.003;
        const dx = Math.cos(a);
        const dz = Math.sin(a);
        // start 1 unit outside the habitat wall and step further out for other slots or a neighbour building
        const edge = Math.min(hw / Math.max(0.0001, Math.abs(dx)), hd / Math.max(0.0001, Math.abs(dz)));
        let r = edge + 1.0 + 0.45 * (slot % 2);
        for (let i = 0; i < 8 && isBlocked(this.colliders, c.x + dx * r, c.z + dz * r); i++) r += 0.6;
        const p = pushOut(this.colliders, c.x + dx * r, c.z + dz * r);
        return { x: p.x, z: p.z, y: 0, facing: null, onStage: false };
      }
    }
    const h = hashString(rc.uid);
    const a = ((h % 628) / 100) * 1.0;
    const r = 1.1 + ((h >> 4) % 7) * 0.3;
    const p = pushOut(this.colliders, Math.cos(a) * r, Math.sin(a) * r);
    return { x: p.x, z: p.z, y: 0, facing: null, onStage: false };
  }

  private applyAnchor(a: CreatureActor, an: AnchorTarget): void {
    if (an.onStage && an.facing !== null && an.stage) {
      if (a.isStageTarget(an.x, an.z)) return;
      let path: { x: number; z: number }[];
      const fp = this.colliders.find((c) => c.uid === an.stage!.uid);
      const alreadyOnStage = a.onStage || (!!fp && insideRect(fp, a.pos.x, a.pos.y));
      if (alreadyOnStage) {
        // Slot change on the stage: walk straight across the platform.
        path = [{ x: an.x, z: an.z }];
      } else {
        const walkPad = CREATURE_PAD + 0.06;
        const start = pushOut(this.colliders, a.pos.x, a.pos.y, walkPad);
        if (start.moved) a.pos.set(start.x, start.z);
        const toApproach = findWalkPath(this.colliders, { x: a.pos.x, z: a.pos.y }, an.stage.approach, walkPad);
        path = [...toApproach, { x: an.x, z: an.z }];
      }
      a.setBandSpot(
        { x: an.x, z: an.z, y: an.y, facing: an.facing },
        { path, centerX: an.stage.centerX, centerZ: an.stage.centerZ, halfDepth: an.stage.halfDepth, speed: an.hurry ? 3.4 : undefined },
      );
    } else {
      a.clearBandSpot();
      a.setAnchor(an.x, an.z);
    }
  }

  private reanchorCreatures(): void {
    for (const rc of this.creatureList) {
      const a = this.actors.get(rc.uid);
      if (!a) continue;
      this.applyAnchor(a, this.anchorFor(rc));
    }
  }

  syncCreatures(creatures: RenderCreature[]): void {
    if (!this.scene) return;
    this.creatureList = creatures;
    const seen = new Set<string>();
    for (const rc of creatures) {
      const def = CREATURES[rc.speciesId];
      if (!def) continue;
      seen.add(rc.uid);
      const anchor = this.anchorFor(rc);
      let a = this.actors.get(rc.uid);
      if (!a) {
        // New band members start at their home spot (not on the stage) and walk there.
        const spawn = rc.bandUid ? this.anchorFor({ ...rc, bandUid: null, bandSlot: 0 }) : anchor;
        a = new CreatureActor(
          rc.uid, def,
          { stage: rc.stage, level: rc.level, skinId: rc.skinId, playing: rc.playing, hunger: rc.hunger, happiness: rc.happiness, anchorX: spawn.x, anchorZ: spawn.z, name: rc.name },
          this.geo, (actor, kind) => this.onCreatureFx(actor, kind),
        );
        this.actors.set(rc.uid, a);
        this.scene.add(a.group);
        a.setBlocker((x, z) => isBlocked(this.colliders, x, z, CREATURE_PAD));
        this.applyAnchor(a, anchor);
      } else {
        a.setStage(rc.stage);
        a.setSkin(rc.skinId);
        a.setPlaying(rc.playing);
        a.setVitals(rc.hunger, rc.happiness);
        this.applyAnchor(a, anchor);
        a.level = rc.level;
        a.name = rc.name;
      }
    }
    for (const [uid, a] of [...this.actors]) {
      if (!seen.has(uid)) {
        a.dispose();
        this.actors.delete(uid);
        if (this.lastHoverCreature === uid) this.setCreatureHover(null);
      }
    }
  }

  // ------------------------------------------------------------------ selection / placement / plot highlight
  private ensureSelectionRings(): void {
    if (this.selRing || !this.scene) return;
    this.selMat = basicMat('#ffe08a', { opacity: 0.9, additive: true, double: true, depthWrite: false });
    const ring = new THREE.Mesh(this.geo.torus(0.07, Math.PI * 2, 8, 44), this.selMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.07;
    ring.visible = false;
    ring.renderOrder = 6;
    this.scene.add(ring);
    this.selRing = ring;
    const frame = new THREE.Mesh(this.geo.roundedFrame(0.16, 0.035), this.selMat);
    frame.rotation.x = -Math.PI / 2;
    frame.position.y = 0.07;
    frame.visible = false;
    frame.renderOrder = 6;
    this.scene.add(frame);
    this.selFrame = frame;
  }

  setSelected(sel: { type: 'creature' | 'building' | 'plot'; id: string } | null): void {
    this.selection = sel;
    if (!sel) {
      if (this.selRing) this.selRing.visible = false;
      if (this.selFrame) this.selFrame.visible = false;
      return;
    }
    this.ensureSelectionRings();
  }

  setPlacement(preview: PlacementPreview | null): void {
    this.preview = preview;
    if (!preview) {
      if (this.ghost) this.ghost.visible = false;
      for (const c of this.ghostCells) c.mesh.visible = false;
      return;
    }
    const def = BUILDINGS[preview.defId];
    if (!def || !this.scene) return;
    const key = `${preview.defId}`;
    if (this.ghostKey !== key || !this.ghost) {
      this.clearGhost();
      this.ghostKey = key;
      const fake: PlacedBuilding = { uid: 'ghost_preview', defId: preview.defId, gridX: 0, gridY: 0, rotation: 0, level: 1, builtAt: 0 };
      const gv = createBuildingVisual('ghost_preview', def, fake, this.geo, this.island ?? undefined);
      const ghost = gv.group;
      ghostMatsSetup(ghost, this.ghostMats);
      gv.hit.visible = false;
      ghost.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
      ghost.visible = true;
      this.scene.add(ghost);
      this.ghost = ghost;
    }
    this.ghost.visible = true;
    this.ghostTint = preview.valid;
    const tint = preview.valid ? '#3dff9a' : '#ff4d5a';
    for (const m of this.ghostMats) {
      const sm = m as THREE.MeshStandardMaterial;
      if (sm.isMeshStandardMaterial) {
        sm.emissive.set(tint);
        sm.emissiveIntensity = 0.55;
      } else if ((m as THREE.MeshBasicMaterial).isMeshBasicMaterial) {
        (m as THREE.MeshBasicMaterial).color.set(tint);
      }
    }
    const { w: rw, h: rh } = rotatedSize(def.w, def.h, preview.rotation);
    const c = blockCenter(preview.gridX, preview.gridY, rw, rh);
    this.ghost.position.set(c.x, 0.02, c.z);
    this.ghost.rotation.y = -preview.rotation * Math.PI * 0.5;

    // footprint tiles
    const cells: { x: number; y: number }[] = [];
    for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) cells.push({ x: preview.gridX + x, y: preview.gridY + y });
    while (this.ghostCells.length < cells.length && this.scene) {
      const mat = basicMat(preview.valid ? '#3dff9a' : '#ff4d5a', { opacity: 0.3, depthWrite: false, double: false });
      const mesh = new THREE.Mesh(this.geo.roundedSquare(0.2), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.05;
      mesh.renderOrder = 4;
      mesh.visible = false;
      this.scene.add(mesh);
      this.ghostCells.push({ mesh, mat });
    }
    const col = preview.valid ? '#3dff9a' : '#ff4d5a';
    for (let i = 0; i < this.ghostCells.length; i++) {
      const gc = this.ghostCells[i];
      if (i < cells.length) {
        gc.mesh.visible = true;
        gc.mesh.position.set(cellCenterX(cells[i].x), 0.05, cellCenterZ(cells[i].y));
        gc.mesh.scale.set(GRID_CELL * 0.96, GRID_CELL * 0.96, 1);
        gc.mat.color.set(col);
      } else {
        gc.mesh.visible = false;
      }
    }
  }

  private clearGhost(): void {
    if (this.ghost) {
      disposeTree(this.ghost);
      this.ghost = null;
    }
    this.ghostMats.length = 0;
    this.ghostKey = '';
  }

  /** Floating coin badges above habitats: shows how many coins are ready to collect. */
  setTokenBadges(items: { uid: string; amount: number }[]): void {
    this.tokenBadges.clear();
    for (const it of items) this.tokenBadges.set(it.uid, Math.max(0, Math.floor(it.amount)));
    for (const [uid, v] of this.buildings) {
      v.setTokenAmount(this.tokenBadges.get(uid) ?? 0);
    }
  }

  /** Small gold particle burst above a building (used when coins are collected). */
  coinBurst(uid: string): void {
    if (!this.pool || !this.particlesOn) return;
    const v = this.buildings.get(uid);
    if (!v) return;
    const p = v.group.position;
    this.pool.emit(p.x, v.hitHeight + 0.8, p.z, {
      count: 14, colors: ['#ffd23f', '#ffe08a', '#fff3c4'], speed: 1.5, up: 1.6, gravity: -2.8, life: 0.9, size: 0.45, radius: 0.35, drag: 0.9,
    });
  }

  setPlotHighlight(cells: { x: number; y: number; kind: 'valid' | 'invalid' | 'range' }[] | null): void {
    if (!this.scene) return;
    if (!cells || cells.length === 0) {
      for (const t of this.plotTiles) t.mesh.visible = false;
      return;
    }
    // grow pool
    while (this.plotTiles.length < cells.length) {
      const validMat = basicMat('#ffd54a', { opacity: 0.42, depthWrite: false, additive: true });
      const mesh = new THREE.Mesh(this.geo.roundedSquare(0.2), validMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.06;
      mesh.renderOrder = 5;
      mesh.visible = false;
      this.scene.add(mesh);
      this.plotTiles.push({ mesh, mat: validMat, kind: 'valid' });
    }
    for (let i = 0; i < this.plotTiles.length; i++) {
      const t = this.plotTiles[i];
      if (i >= cells.length) {
        t.mesh.visible = false;
        continue;
      }
      const c = cells[i];
      t.mesh.visible = true;
      t.mesh.position.set(cellCenterX(c.x), 0.06, cellCenterZ(c.y));
      if (c.kind === 'range') {
        t.mesh.geometry = this.geo.roundedFrame(0.2, 0.045);
        t.mesh.scale.set(GRID_CELL * 0.98, GRID_CELL * 0.98, 1);
        if (t.kind !== 'range') {
          t.mat.dispose();
          const m = basicMat('#ffffff', { opacity: 0.34, depthWrite: false });
          t.mesh.material = m;
          t.mat = m;
          t.kind = 'range';
        }
      } else {
        if (t.kind === 'range' || t.kind !== c.kind) {
          t.mesh.geometry = this.geo.roundedSquare(0.2);
          t.mat.dispose();
          const m = basicMat(c.kind === 'valid' ? '#ffd54a' : '#ff4d5a', { opacity: c.kind === 'valid' ? 0.42 : 0.36, depthWrite: false, additive: c.kind === 'valid' });
          t.mesh.material = m;
          t.mat = m;
          t.kind = c.kind;
        }
        t.mesh.scale.set(GRID_CELL * 0.96, GRID_CELL * 0.96, 1);
      }
    }
  }

  // ------------------------------------------------------------------ interactions & beat
  private hoverCb: ((grid: { x: number; y: number } | null) => void) | null = null;
  private lastHoverKey = '';
  private hoverCreatureCb: ((hit: { id: string; x: number; y: number } | null) => void) | null = null;
  private lastHoverCreature = '';

  /** Hover cell callback (ground cell under the mouse while no button is held). */
  onHover(cb: (grid: { x: number; y: number } | null) => void): void {
    this.hoverCb = cb;
  }

  /** Hover callback for the creature under the mouse (no button held, mouse or pen only). */
  onCreatureHover(cb: (hit: { id: string; x: number; y: number } | null) => void): void {
    this.hoverCreatureCb = cb;
  }

  private setCreatureHover(id: string | null, cx = 0, cy = 0): void {
    if (!this.hoverCreatureCb) return;
    if (id === null && this.lastHoverCreature === '') return;
    this.lastHoverCreature = id ?? '';
    this.hoverCreatureCb(id ? { id, x: cx, y: cy } : null);
  }

  onPick(cb: (p: PickedThing) => void): void {
    this.pickCb = cb;
  }

  setBeat(info: { beatFloat: number; energy: number }): void {
    this.beatFloat = info.beatFloat;
    this.beatEnergy = info.energy;
    this.beatAt = performance.now();
  }

  react(uid: string, reaction: 'sing' | 'happy' | 'celebrate' | 'feed' | 'pet' | 'levelup' | 'evolve' | 'work'): void {
    const a = this.actors.get(uid);
    if (a) a.react(reaction);
  }

  private onCreatureFx(actor: CreatureActor, kind: ReactionKind): void {
    if (!this.pool || !this.particlesOn) return;
    const p = actor.getFocus(this.tmpV3);
    const accent = actor.def.model.accentColor;
    const x = p.x;
    const y = p.y + 0.3;
    const z = p.z;
    switch (kind) {
      case 'sing':
        this.pool.emit(x, y, z, { count: 5, colors: [accent, '#ffffff', '#ffe08a'], speed: 1.0, up: 1.3, gravity: -0.8, life: 0.85, size: 0.45, radius: 0.25 });
        break;
      case 'happy':
      case 'pet':
        this.pool.emit(x, y + 0.25, z, { count: 7, colors: ['#ff5fa2', '#ff9fc8', '#ffd0e4'], speed: 0.9, up: 1.5, gravity: -1.1, life: 1.1, size: 0.6, radius: 0.3, drag: 1.6 });
        break;
      case 'celebrate':
        this.pool.emit(x, y + 0.3, z, { count: 26, colors: ['#ffd23f', '#ff5fa2', '#4fd1ff', '#7bff9a', '#b7a6ff', '#ffffff'], speed: 2.1, up: 2.4, gravity: -3.4, life: 1.5, size: 0.5, radius: 0.3, drag: 0.5 });
        break;
      case 'work':
        this.pool.emit(x, y + 0.15, z, { count: 14, colors: ['#7bd65a', '#ffd45e', '#fff1a8', '#c8f29a'], speed: 1.5, up: 1.7, gravity: -2.2, life: 1.1, size: 0.5, radius: 0.32, drag: 0.8 });
        break;
      case 'feed':
        this.pool.emit(x, y - 0.1, z, { count: 6, colors: ['#ffd166', '#ffb347', '#fff1c9'], speed: 1.1, up: 0.9, gravity: -3.2, life: 0.6, size: 0.32, radius: 0.2 });
        break;
      case 'levelup':
        this.pool.emit(x, y + 0.2, z, { count: 18, colors: ['#ffe08a', '#ffffff', '#ffd23f'], speed: 1.8, up: 2.2, gravity: -1.5, life: 1.3, size: 0.65, radius: 0.35, drag: 1.0 });
        break;
      case 'evolve':
        this.pool.emit(x, y + 0.2, z, { count: 34, colors: [accent, '#ffffff', '#ffe08a', '#7bdcff'], speed: 2.5, up: 2.3, gravity: -0.8, life: 1.7, size: 0.7, radius: 0.45, drag: 1.1 });
        break;
    }
  }

  // ------------------------------------------------------------------ disposal
  dispose(): void {
    this.disposed = true;
    if (this.raf !== null) cancelAnimationFrame(this.raf);
    this.raf = null;
    for (const off of this.listeners) off();
    this.listeners = [];
    this.resizeObs?.disconnect();
    this.resizeObs = null;
    for (const a of this.actors.values()) a.dispose();
    this.actors.clear();
    for (const b of this.buildings.values()) b.dispose();
    this.buildings.clear();
    this.world?.dispose();
    this.world = null;
    this.pool?.dispose();
    this.pool = null;
    this.clearGhost();
    for (const t of this.plotTiles) {
      t.mesh.removeFromParent();
      t.mat.dispose();
    }
    this.plotTiles = [];
    for (const c of this.ghostCells) {
      c.mesh.removeFromParent();
      c.mat.dispose();
    }
    this.ghostCells = [];
    if (this.selRing) {
      this.selRing.removeFromParent();
      this.selRing.geometry.dispose();
    }
    if (this.selFrame) {
      this.selFrame.removeFromParent();
      this.selFrame.geometry.dispose();
    }
    this.selMat?.dispose();
    this.disposeComposer();
    this.renderer?.dispose();
    this.renderer = null;
  }
}

/** Make all materials in a ghost model translucent and collect them for tinting. */
function ghostMatsSetup(root: THREE.Object3D, out: THREE.Material[]): void {
  const seen = new Set<THREE.Material>();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m || seen.has(m)) continue;
      seen.add(m);
      const sm = m as THREE.MeshStandardMaterial;
      if (sm.isMeshStandardMaterial) {
        sm.transparent = true;
        sm.opacity = 0.6;
        sm.depthWrite = true;
      } else if ((m as THREE.MeshBasicMaterial).isMeshBasicMaterial) {
        const bm = m as THREE.MeshBasicMaterial;
        bm.transparent = true;
        bm.opacity = Math.min(bm.opacity ?? 1, 0.55);
        bm.depthWrite = false;
      }
      out.push(m);
    }
  });
}

export function createRenderer(): WorldRendererLike {
  return new HeliosRenderer();
}
