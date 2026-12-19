import * as THREE from 'three';
import type { IslandDef, IslandState } from '../core/types';
import { cellOrder, unlockedCells } from '../core/grid';
import { hashString, mulberry32 } from '../core/rng';
import { GeoLib, stdMat, glowMat, basicMat, part, clamp, lerp, disposeTree, HALF_EXTENT, cellCenterX, cellCenterZ } from './util';
import { DriftField, type DriftConfig } from './effects';

/** Signed distance to a rounded rectangle centred at origin (2D, x/z). */
function sdRoundBox(x: number, z: number, half: number, r: number): number {
  const qx = Math.abs(x) - half + r;
  const qz = Math.abs(z) - half + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
}

/** Distance from origin to the rounded-rect boundary (inset) along an angle. */
function boundaryR(angle: number, half: number, corner: number, inset = 0): number {
  const dx = Math.cos(angle);
  const dz = Math.sin(angle);
  let lo = 0;
  let hi = 40;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (sdRoundBox(dx * mid, dz * mid, half, corner) <= -inset) lo = mid;
    else hi = mid;
  }
  return lo;
}

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const SKY_FRAG = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uBottom;
uniform float uFlash;
varying vec3 vDir;
void main() {
  float h = normalize(vDir).y;
  vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.6, h));
  col = mix(col, uBottom, smoothstep(0.02, -0.3, h));
  col += uHorizon * 0.22 * smoothstep(0.3, 0.0, abs(h));
  col += vec3(0.8, 0.85, 1.0) * uFlash * (0.35 + 0.65 * smoothstep(-0.1, 0.5, h));
  gl_FragColor = vec4(col, 1.0);
}
`;

const WATER_VERT = /* glsl */ `
varying vec2 vXZ;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vXZ = wp.xz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;
const WATER_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uFoam;
uniform vec3 uGlow;
uniform float uHalf;
uniform float uCorner;
varying vec2 vXZ;
float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
  vec2 p = vXZ;
  float d = sdRoundBox(p, vec2(uHalf), uCorner);
  float dist = max(d, 0.0);
  float w1 = sin(p.x * 0.32 + uTime * 0.85) * 0.5 + 0.5;
  float w2 = sin(p.y * 0.48 - uTime * 0.6 + sin(p.x * 0.21 + uTime * 0.3) * 1.6) * 0.5 + 0.5;
  float w3 = sin((p.x + p.y) * 0.85 + uTime * 1.25) * 0.5 + 0.5;
  float wave = w1 * 0.42 + w2 * 0.36 + w3 * 0.22;
  float depthMix = smoothstep(0.0, 30.0, dist);
  vec3 col = mix(uShallow, uDeep, clamp(depthMix * 0.85 + wave * 0.14, 0.0, 1.0));
  float spark = pow(max(0.0, sin(p.x * 1.6 + uTime * 1.5 + w2 * 3.0) * sin(p.y * 1.85 - uTime * 1.1 + w1 * 3.0)), 6.0);
  col += uGlow * spark * 0.55;
  float foamBand = smoothstep(3.0, 0.0, dist);
  float foamWave = 0.5 + 0.5 * sin(dist * 4.5 - uTime * 2.1 + w2 * 3.2);
  float foam = foamBand * smoothstep(0.35, 0.82, foamWave) * 0.9;
  col = mix(col, uFoam, foam);
  col += uFoam * 0.08 * smoothstep(0.9, 1.0, w2 * w3 * 1.55);
  gl_FragColor = vec4(col, 0.95);
}
`;

const FLOW_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const FLOW_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uColA;
uniform vec3 uColB;
uniform float uSpeed;
uniform float uDensity;
uniform float uOpacity;
varying vec2 vUv;
void main() {
  float streak = sin(vUv.x * uDensity + sin(vUv.y * 8.0 + uTime * 1.6) * 1.4) * 0.5 + 0.5;
  float flow = sin(vUv.y * 11.0 + uTime * uSpeed + streak * 2.6) * 0.5 + 0.5;
  vec3 col = mix(uColA, uColB, streak * 0.72);
  col += vec3(flow * 0.22);
  float edge = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
  float fade = smoothstep(0.0, 0.1, vUv.y);
  gl_FragColor = vec4(col, edge * fade * uOpacity);
}
`;

const AURORA_VERT = /* glsl */ `
uniform float uTime;
uniform float uPhase;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position;
  p.z += sin(p.x * 0.08 + uTime * 0.33 + uPhase) * 5.0;
  p.y += sin(p.x * 0.11 + uTime * 0.5 + uPhase * 2.0) * 1.7;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;
const AURORA_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uColA;
uniform vec3 uColB;
uniform float uOpacity;
varying vec2 vUv;
void main() {
  float band = sin(vUv.x * 18.0 + uTime * 0.45) * 0.5 + 0.5;
  float curtain = pow(max(0.0, sin(vUv.x * 46.0 + uTime * 0.75) * 0.5 + 0.5), 2.0);
  float v = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
  float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
  vec3 col = mix(uColA, uColB, clamp(vUv.y * 0.8 + band * 0.2, 0.0, 1.0));
  float a = (0.32 + 0.48 * curtain) * v * edge * uOpacity;
  gl_FragColor = vec4(col, a);
}
`;

function roundedRectShape(hw: number, hh: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

interface Swayer {
  obj: THREE.Object3D;
  phase: number;
  amp: number;
  axis: 'z' | 'x';
}
interface Bobber {
  obj: THREE.Object3D;
  baseY: number;
  phase: number;
  amp: number;
  orbitR?: number;
  orbitSpeed?: number;
  baseAngle?: number;
}

/** The complete visual environment of one island. */
export class IslandWorld {
  readonly group = new THREE.Group();
  readonly fog: THREE.Fog;
  readonly island: IslandDef;
  private geo: GeoLib;
  private state: IslandState;
  private reducedMotion: boolean;
  private fields: DriftField[] = [];
  private swayers: Swayer[] = [];
  private bobbers: Bobber[] = [];
  private clouds: { obj: THREE.Object3D; a: number; r: number; speed: number }[] = [];
  private lockedDecor: { obj: THREE.Object3D; unlockAt: number }[] = [];
  private lastExpansions = -1;
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private fill: THREE.DirectionalLight;
  private hemiBase = 0.95;
  private sunBase = 2.1;
  private flash = 0;
  private flashT = 4 + Math.random() * 5;
  private flashDouble = 0;
  private skyMat: THREE.ShaderMaterial;
  private waterMat: THREE.ShaderMaterial;
  private skyTime = 0;
  private time = 0;
  private rnd: () => number;
  private anim: ((dt: number, t: number) => void)[] = [];

  constructor(island: IslandDef, state: IslandState, geo: GeoLib, opts: { reducedMotion?: boolean; particles?: boolean } = {}) {
    this.island = island;
    this.state = state;
    this.geo = geo;
    this.reducedMotion = !!opts.reducedMotion;
    this.rnd = mulberry32(hashString('world:' + island.id));
    const pal = island.palette;
    const f = island.features;
    this.fog = new THREE.Fog(new THREE.Color(pal.fog), 46, 150);

    // ------------------------------------------------------------ lights
    this.hemi = new THREE.HemisphereLight(new THREE.Color(pal.skyHorizon), new THREE.Color(pal.ground), this.hemiBase);
    this.group.add(this.hemi);
    this.sun = new THREE.DirectionalLight(new THREE.Color(pal.sunColor), this.sunBase);
    this.sun.position.set(18, 28, 14);
    this.sun.castShadow = true;
    this.group.add(this.sun);
    this.group.add(this.sun.target);
    this.fill = new THREE.DirectionalLight(new THREE.Color(pal.accent), 0.55);
    this.fill.position.set(-16, 12, -16);
    this.group.add(this.fill);

    // ------------------------------------------------------------ sky
    const skyGeo = new THREE.SphereGeometry(260, 24, 16);
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(pal.skyTop) },
        uHorizon: { value: new THREE.Color(pal.skyHorizon) },
        uBottom: { value: new THREE.Color(pal.fog).multiplyScalar(0.7) },
        uFlash: { value: 0 },
      },
    });
    const sky = new THREE.Mesh(skyGeo, this.skyMat);
    sky.userData.ownGeo = true;
    sky.renderOrder = -10;
    sky.frustumCulled = false;
    this.group.add(sky);

    // sun disc + glow
    const sunDir = new THREE.Vector3(0.55, 0.55, 0.62).normalize();
    const sunDisc = new THREE.Mesh(geo.sphere(18, 12), basicMat(pal.sunColor, { opacity: 1, fog: false }));
    sunDisc.position.copy(sunDir).multiplyScalar(215);
    sunDisc.scale.setScalar(11);
    sunDisc.userData.ownMat = true;
    sunDisc.userData.ownGeo = false;
    this.group.add(sunDisc);
    const sunGlowMat = basicMat(pal.sunColor, { opacity: 0.22, additive: true, fog: false });
    sunGlowMat.fog = false;
    const sunGlow = new THREE.Mesh(geo.sphere(18, 12), sunGlowMat);
    sunGlow.position.copy(sunDisc.position);
    sunGlow.scale.setScalar(22);
    this.group.add(sunGlow);
    this.swayers.push({ obj: sunDisc, phase: 0, amp: 0, axis: 'z' });

    // clouds
    const cloudMat = stdMat('#ffffff', { rough: 1, emissive: pal.skyHorizon, emissiveIntensity: 0.3, transparent: true, opacity: 0.93, fog: false });
    for (let i = 0; i < 10; i++) {
      const cg = new THREE.Group();
      const n = 4 + Math.floor(this.rnd() * 3);
      for (let j = 0; j < n; j++) {
        const m = new THREE.Mesh(geo.sphere(12, 8), cloudMat);
        m.position.set((j - n / 2) * 2.4 + this.rnd() * 1.2, this.rnd() * 1.2, (this.rnd() - 0.5) * 2.6);
        const s = 2.2 + this.rnd() * 2.2;
        m.scale.set(s * 1.5, s * 0.72, s);
        cg.add(m);
      }
      const a = (i / 10) * Math.PI * 2 + this.rnd();
      const r = 55 + this.rnd() * 55;
      cg.position.set(Math.cos(a) * r, 24 + this.rnd() * 14, Math.sin(a) * r);
      this.group.add(cg);
      this.clouds.push({ obj: cg, a, r, speed: 0.008 + this.rnd() * 0.012 });
    }

    // stars for celestial islands
    if (f.stars) {
      this.addField({
        count: 420, mode: 'orbit', colors: ['#ffffff', '#dbe4ff', pal.particle, '#fff3c4'], size: 1.9, additive: true,
        innerRadius: 90, radius: 200, yMin: 16, yMax: 140, speed: 0.25, twinkle: 1.1, soft: 0.1,
      });
    }

    // aurora ribbons
    if (f.aurora) {
      const cols = [pal.accent, '#7bffcf', '#b7a6ff', pal.skyHorizon];
      for (let i = 0; i < 3; i++) {
        const mat = new THREE.ShaderMaterial({
          vertexShader: AURORA_VERT, fragmentShader: AURORA_FRAG, transparent: true, depthWrite: false,
          blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
          uniforms: {
            uTime: { value: 0 }, uPhase: { value: i * 2.1 },
            uColA: { value: new THREE.Color(cols[i % 2]) }, uColB: { value: new THREE.Color(cols[(i + 1) % cols.length + 1 >= cols.length ? 0 : i + 2 >= cols.length ? 1 : i + 2]) },
            uOpacity: { value: 0.9 - i * 0.15 },
          },
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(85, 20, 40, 6), mat);
        mesh.userData.ownGeo = true;
        const ang = -0.9 + i * 0.75;
        mesh.position.set(Math.sin(ang) * 95, 34 + i * 4, -Math.cos(ang) * 95);
        mesh.lookAt(0, 26, 0);
        mesh.renderOrder = -5;
        this.group.add(mesh);
        this.anim.push((_dt, t) => { mat.uniforms.uTime.value = t; });
      }
    }

    // ------------------------------------------------------------ land
    this.buildLand();

    // ------------------------------------------------------------ water
    const waterGeo = new THREE.CircleGeometry(170, 72);
    this.waterMat = new THREE.ShaderMaterial({
      vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, transparent: true, fog: false,
      uniforms: {
        uTime: { value: 0 },
        uShallow: { value: new THREE.Color(pal.water) },
        uDeep: { value: new THREE.Color(pal.waterDeep) },
        uFoam: { value: new THREE.Color(f.lava ? '#ffe0a8' : '#ffffff') },
        uGlow: { value: new THREE.Color(pal.sunColor) },
        uHalf: { value: 17.9 },
        uCorner: { value: 5.8 },
      },
    });
    const water = new THREE.Mesh(waterGeo, this.waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = -1.05;
    water.userData.ownGeo = true;
    water.receiveShadow = true;
    this.group.add(water);
    this.anim.push((_dt, t) => { this.waterMat.uniforms.uTime.value = t * 0.85; });

    // ------------------------------------------------------------ water features
    const wfAng = -0.95;
    const wfPos = this.waterFeatures(wfAng, f);

    // ------------------------------------------------------------ ring vegetation & decor
    this.buildDecor(wfAng, wfPos);

    // ------------------------------------------------------------ environment particles
    this.addField({
      count: this.reducedMotion ? 46 : 130, mode: 'rise', colors: [pal.particle, pal.accent, '#ffffff'], size: 0.75, additive: true,
      radius: 19, yMin: 0.3, yMax: 8.5, speed: 0.42, twinkle: 1.1, soft: 0.2,
    });
    if (f.snow) {
      this.addField({
        count: this.reducedMotion ? 140 : 420, mode: 'fall', colors: ['#ffffff', '#e6f4ff'], size: 0.9, additive: false,
        radius: 30, yMin: -0.5, yMax: 22, speed: 1.5, twinkle: 0.6, soft: 0.2,
      });
    }
    if (f.embers) {
      const eg = new THREE.Group();
      this.group.add(eg);
      const ef = new DriftField(eg, {
        count: this.reducedMotion ? 40 : 110, mode: 'rise', colors: ['#ffb347', '#ff7b3d', '#ffe08a'], size: 0.7, additive: true,
        innerRadius: 8, radius: 22, yMin: 0.2, yMax: 10, speed: 1.3, twinkle: 2.2, soft: 0.15,
      });
      this.fields.push(ef);
      this.anim.push((dt, t) => ef.update(dt, t));
    }

    // ------------------------------------------------------------ shadow setup
    this.configureShadows(2048);
    this.refreshLand(true);
  }

  configureShadows(mapSize: number): void {
    const s = this.sun.shadow;
    s.mapSize.set(mapSize, mapSize);
    s.camera.left = -21;
    s.camera.right = 21;
    s.camera.top = 21;
    s.camera.bottom = -21;
    s.camera.near = 1;
    s.camera.far = 80;
    s.bias = -0.0006;
    s.normalBias = 0.035;
    if (s.map) {
      s.map.dispose();
      s.map = null as unknown as THREE.WebGLRenderTarget['texture'] & null as never;
    }
    s.needsUpdate = true;
  }

  private addField(cfg: DriftConfig): DriftField {
    const fld = new DriftField(this.group, cfg);
    this.fields.push(fld);
    this.anim.push((dt, t) => fld.update(dt, t));
    return fld;
  }

  private buildLand(): void {
    const { geo, island } = this;
    const pal = island.palette;
    const rnd = this.rnd;
    const g = this.group;

    // grass plateau
    const grassGeo = new THREE.ShapeGeometry(roundedRectShape(16.7, 16.7, 5.2), 12);
    const grassMat = stdMat(pal.ground, { rough: 0.95 });
    const grass = new THREE.Mesh(grassGeo, grassMat);
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = 0;
    grass.receiveShadow = true;
    grass.userData.ownGeo = true;
    g.add(grass);

    // soft lawn variation patches on the border ring
    const patchMats = [
      stdMat(pal.groundAlt, { rough: 0.95, transparent: true, opacity: 0.65, depthWrite: false }),
      stdMat(new THREE.Color(pal.ground).multiplyScalar(0.82), { rough: 0.95, transparent: true, opacity: 0.5, depthWrite: false }),
    ];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + rnd() * 0.3;
      const rb = boundaryR(a, 16.7, 5.2, 0.8);
      const r = lerp(13.3, rb, rnd());
      const size = 1.4 + rnd() * 2.4;
      const m = new THREE.Mesh(geo.circle(20), patchMats[i % 2]);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = rnd() * 3;
      m.position.set(Math.cos(a) * r, 0.012, Math.sin(a) * r);
      m.scale.set(size * (1 + rnd() * 0.5), size, 1);
      m.receiveShadow = true;
      g.add(m);
    }

    // plaza ring at centre (flat, under buildings)
    const plazaMat = stdMat(new THREE.Color(pal.groundAlt).lerp(new THREE.Color('#ffffff'), 0.35), { rough: 0.9, transparent: true, opacity: 0.55, depthWrite: false });
    const plaza = new THREE.Mesh(geo.circle(36), plazaMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.018;
    plaza.scale.setScalar(2.25);
    plaza.receiveShadow = true;
    g.add(plaza);
    const plazaRing = new THREE.Mesh(geo.torus(0.22, Math.PI * 2, 8, 40), stdMat(pal.accent, { rough: 0.8 }));
    plazaRing.rotation.x = Math.PI / 2;
    plazaRing.position.y = 0.03;
    plazaRing.scale.set(2.25, 2.25, 0.3);
    plazaRing.castShadow = false;
    g.add(plazaRing);

    // sand rim layers
    const sandA = stdMat(new THREE.Color(pal.cliff).lerp(new THREE.Color('#f6e7bd'), 0.72), { rough: 0.95 });
    const sandB = stdMat(new THREE.Color(pal.cliff).lerp(new THREE.Color('#e6cf9a'), 0.55), { rough: 0.95 });
    const rimA = new THREE.Mesh(new THREE.ShapeGeometry(roundedRectShape(17.95, 17.95, 5.8), 12), sandA);
    rimA.rotation.x = -Math.PI / 2;
    rimA.position.y = -0.16;
    rimA.receiveShadow = true;
    rimA.userData.ownGeo = true;
    g.add(rimA);
    const rimB = new THREE.Mesh(new THREE.ShapeGeometry(roundedRectShape(19.2, 19.2, 6.4), 12), sandB);
    rimB.rotation.x = -Math.PI / 2;
    rimB.position.y = -0.6;
    rimB.receiveShadow = true;
    rimB.userData.ownGeo = true;
    g.add(rimB);

    // cliff skirt
    const N = 96;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const rTop = boundaryR(a, 19.2, 6.4, 0.05);
      const x = Math.cos(a);
      const z = Math.sin(a);
      pos.push(x * rTop, -0.58, z * rTop);
      pos.push(x * rTop * 0.87, -3.6, z * rTop * 0.87);
      pos.push(x * rTop * 0.7, -6.2, z * rTop * 0.7);
      if (i < N) {
        const k = i * 3;
        // quad top->mid
        idx.push(k, k + 1, k + 3, k + 1, k + 4, k + 3);
        // quad mid->deep
        idx.push(k + 1, k + 2, k + 4, k + 2, k + 5, k + 4);
      }
    }
    const cliffGeo = new THREE.BufferGeometry();
    cliffGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    cliffGeo.setIndex(idx);
    cliffGeo.computeVertexNormals();
    const cliffMat = stdMat(pal.cliff, { rough: 0.95, flat: true, side: THREE.DoubleSide });
    const cliff = new THREE.Mesh(cliffGeo, cliffMat);
    cliff.receiveShadow = true;
    cliff.userData.ownGeo = true;
    g.add(cliff);
  }

  private waterFeatures(wfAng: number, f: IslandDef['features']): { x: number; z: number; angle: number } {
    const { geo, island } = this;
    const pal = island.palette;
    const g = this.group;
    const wfX = Math.cos(wfAng);
    const wfZ = Math.sin(wfAng);
    const baseR = boundaryR(wfAng, 16.7, 5.2, 0.7);
    const basePos = { x: wfX * baseR, z: wfZ * baseR, angle: wfAng };

    // decorative stream / lava river running along the border ring
    if (f.river || f.lava) {
      const a0 = wfAng - 0.42;
      const a1 = wfAng + 0.62;
      const R = 14.75;
      const halfW = 0.62;
      const segs = 30;
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const a = lerp(a0, a1, t);
        const rIn = R - halfW - Math.sin(t * Math.PI) * 0.25;
        const rOut = R + halfW + Math.sin(t * Math.PI) * 0.25;
        positions.push(Math.cos(a) * rIn, 0.035, Math.sin(a) * rIn);
        positions.push(Math.cos(a) * rOut, 0.035, Math.sin(a) * rOut);
        uvs.push(0, t * 2.2, 1, t * 2.2);
        if (i < segs) {
          const k = i * 2;
          indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
      const sgeo = new THREE.BufferGeometry();
      sgeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      sgeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      sgeo.setIndex(indices);
      sgeo.computeVertexNormals();
      const mat = new THREE.ShaderMaterial({
        vertexShader: FLOW_VERT, fragmentShader: FLOW_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uColA: { value: new THREE.Color(f.lava ? '#ff5a1f' : pal.waterDeep) },
          uColB: { value: new THREE.Color(f.lava ? '#ffd23f' : pal.water) },
          uSpeed: { value: f.lava ? 0.4 : 1.6 },
          uDensity: { value: f.lava ? 8 : 14 },
          uOpacity: { value: 0.94 },
        },
      });
      const stream = new THREE.Mesh(sgeo, mat);
      stream.userData.ownGeo = true;
      stream.renderOrder = 2;
      g.add(stream);
      this.anim.push((_dt, t) => { mat.uniforms.uTime.value = t; });
      // glowing bank stones
      const bankMat = f.lava ? glowMat('#ff8c42', 1.1, { flat: true }) : stdMat(new THREE.Color(pal.cliff).lerp(new THREE.Color('#ffffff'), 0.2), { rough: 0.9, flat: true });
      for (let i = 0; i < 10; i++) {
        const t = (i + 0.5) / 10;
        const a = lerp(a0, a1, t);
        const rr = R + (i % 2 ? 1 : -1) * (halfW + 0.25) + (this.rnd() - 0.5) * 0.2;
        const s = 0.18 + this.rnd() * 0.16;
        part(g, geo.icosa(0), bankMat, Math.cos(a) * rr, 0.08, Math.sin(a) * rr, s * 1.3, s, s * 1.1, this.rnd(), this.rnd() * 3, 0);
      }
    }

    if (f.waterfall) {
      // rocky outcrop holding the waterfall source
      const rockMat = stdMat(new THREE.Color(pal.cliff).multiplyScalar(0.92), { rough: 0.95, flat: true });
      const rockDark = stdMat(new THREE.Color(pal.cliff).multiplyScalar(0.72), { rough: 0.95, flat: true });
      const ox = wfX * (baseR - 0.2);
      const oz = wfZ * (baseR - 0.2);
      const och = new THREE.Group();
      och.position.set(ox, 0, oz);
      g.add(och);
      part(och, geo.icosa(1), rockMat, 0, 1.1, 0, 2.5, 2.2, 2.0, 0, wfAng, 0);
      part(och, geo.icosa(1), rockDark, 0.9, 2.5, -0.3, 1.5, 1.9, 1.5, 0.3, wfAng + 0.5, 0.2);
      part(och, geo.icosa(1), rockMat, -1.1, 2.6, 0.2, 1.35, 1.8, 1.4, 0.2, wfAng - 0.4, -0.2);
      part(och, geo.icosa(0), rockDark, -1.8, 0.8, 0.9, 0.9, 0.7, 0.9, 0.4, 0.2, 0.1);
      part(och, geo.icosa(0), rockMat, 1.8, 0.7, 0.8, 0.8, 0.65, 0.8, 0.1, 0.7, 0.3);
      // source pool glow
      part(och, geo.cyl(18), glowMat(f.lava ? '#ff8c42' : pal.water, 0.9), 0, 3.58, 0, 1.25, 0.14, 1.0, 0, 0, 0, false);
      // waterfall ribbons
      const ribMat = new THREE.ShaderMaterial({
        vertexShader: FLOW_VERT, fragmentShader: FLOW_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uColA: { value: new THREE.Color(f.lava ? '#ff5a1f' : pal.water) },
          uColB: { value: new THREE.Color(f.lava ? '#ffe066' : '#ffffff') },
          uSpeed: { value: f.lava ? 0.8 : 4.2 },
          uDensity: { value: f.lava ? 9 : 20 },
          uOpacity: { value: 0.95 },
        },
      });
      this.anim.push((_dt, t) => { ribMat.uniforms.uTime.value = t; });
      const falls = [
        { off: 0, w: 1.9, h: 5.0, out: 2.1 },
        { off: -0.55, w: 1.0, h: 4.4, out: 2.0 },
        { off: 0.6, w: 0.95, h: 4.6, out: 2.05 },
      ];
      for (const fl of falls) {
        const rgeo = new THREE.PlaneGeometry(fl.w, fl.h, 2, 10);
        const rm = new THREE.Mesh(rgeo, ribMat);
        rm.userData.ownGeo = true;
        const ang = wfAng + fl.off * 0.22;
        const rr = baseR + fl.out * 0.55;
        rm.position.set(Math.cos(ang) * rr - wfX * 0.3 + Math.cos(wfAng + Math.PI / 2) * fl.off, 3.55 - fl.h / 2, Math.sin(ang) * rr - wfZ * 0.3 + Math.sin(wfAng + Math.PI / 2) * fl.off);
        rm.lookAt(rm.position.x + wfX, rm.position.y + 0.6, rm.position.z + wfZ);
        rm.rotation.z = 0;
        const pos3 = rgeo.attributes.position;
        for (let i = 0; i < pos3.count; i++) {
          // bulge the falling sheet outward at the bottom
          const ny = pos3.getY(i);
          const k = (fl.h / 2 - ny) / fl.h; // 0 top .. 1 bottom
          pos3.setZ(i, Math.sin(k * Math.PI) * 0.55 + k * 1.05);
          pos3.setY(i, ny);
        }
        pos3.needsUpdate = true;
        rgeo.computeVertexNormals();
        g.add(rm);
      }
      // splash pool at the base
      const poolMat = glowMat(f.lava ? '#ff7b3d' : pal.water, 0.7, { transparent: true, opacity: 0.85 });
      part(g, geo.circle(26), poolMat, Math.cos(wfAng) * (baseR + 2.9), 0.035, Math.sin(wfAng) * (baseR + 2.9), 2.2, 1.7, 1, -Math.PI / 2, 0, -wfAng + Math.PI / 2, false);
      // mist
      const mg = new THREE.Group();
      const mx = Math.cos(wfAng) * (baseR + 2.8);
      const mz = Math.sin(wfAng) * (baseR + 2.8);
      mg.position.set(mx, 0, mz);
      g.add(mg);
      const mist = new DriftField(mg, {
        count: this.reducedMotion ? 12 : 30, mode: 'rise', colors: f.lava ? ['#ffd9a8', '#ffb347'] : ['#ffffff', pal.water, '#e9fbff'], size: 2.0, additive: f.lava,
        radius: 1.8, yMin: -0.5, yMax: 3.2, speed: 0.65, twinkle: 0.5, soft: 0.05,
      });
      this.fields.push(mist);
      this.anim.push((dt, t) => mist.update(dt, t));
      if (f.lava) {
        const pl = new THREE.PointLight(new THREE.Color('#ff8c42'), 25, 16, 1.8);
        pl.position.set(mx, 1.6, mz);
        g.add(pl);
      }
    }
    return basePos;
  }

  private buildDecor(wfAng: number, wfPos: { x: number; z: number; angle: number }): void {
    const { geo, island } = this;
    const pal = island.palette;
    const f = island.features;
    const g = this.group;
    const rnd = this.rnd;
    const maxR = 16.35;
    const blocked = (x: number, z: number): boolean => {
      // keep the waterfall outcrop & stream clear
      const dx = x - wfPos.x;
      const dz = z - wfPos.z;
      if (dx * dx + dz * dz < 9.5) return true;
      if (f.river || f.lava) {
        const a = Math.atan2(z, x);
        let diff = a - wfAng;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (diff > -0.55 && diff < 0.75) {
          const d = Math.abs(Math.hypot(x, z) - 14.75);
          if (d < 1.4) return true;
        }
      }
      return false;
    };
    const ringPoint = (margin: number): { x: number; z: number; a: number } | null => {
      for (let tries = 0; tries < 10; tries++) {
        const a = rnd() * Math.PI * 2;
        const c = Math.abs(Math.cos(a));
        const s = Math.abs(Math.sin(a));
        const d = HALF_EXTENT / Math.max(c, s, 0.0001);
        const rb = boundaryR(a, 16.7, 5.2, margin);
        const hi = Math.min(rb, 19.2);
        if (hi - d < 0.55) continue;
        const r = d + 0.5 + rnd() * (hi - d - 0.5);
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (blocked(x, z)) continue;
        return { x, z, a };
      }
      return null;
    };

    // shared materials
    const trunkMats = [stdMat(new THREE.Color(pal.cliff).multiplyScalar(0.72), { rough: 0.9 }), stdMat(new THREE.Color(pal.cliff).multiplyScalar(0.55), { rough: 0.9 })];
    const leafMats = pal.foliage.map((c) => stdMat(c, { rough: 0.8 }));
    const stoneMat = stdMat(new THREE.Color(pal.cliff).lerp(new THREE.Color(pal.ground), 0.18), { rough: 0.92, flat: true });
    const glowAccent = glowMat(pal.accent, 1.25);
    const glowCool = glowMat(pal.particle, 1.1);

    const makeTree = (x: number, z: number, scale: number, tall = false): THREE.Group => {
      const tg = new THREE.Group();
      tg.position.set(x, 0, z);
      g.add(tg);
      const th = (tall ? 3.2 : 1.5 + rnd() * 0.8) * scale;
      const tr = (tall ? 0.32 : 0.18 + rnd() * 0.08) * scale;
      part(tg, geo.cyl(10, 0.62), trunkMats[Math.floor(rnd() * 2)], 0, th / 2, 0, tr, th, tr);
      const blobs = tall ? 5 : 3 + Math.floor(rnd() * 2);
      const baseR = (tall ? 1.5 : 0.78 + rnd() * 0.3) * scale;
      for (let i = 0; i < blobs; i++) {
        const a = (i / blobs) * Math.PI * 2 + rnd();
        const rr = i === 0 ? 0 : baseR * (0.55 + rnd() * 0.25);
        const s = baseR * (i === 0 ? 1.0 : 0.68 + rnd() * 0.25);
        const m = leafMats[Math.floor(rnd() * leafMats.length)];
        part(tg, geo.sphere(14, 10), m, Math.cos(a) * rr, th + (tall ? 0.7 : 0.35) * scale + (i === 0 ? baseR * 0.45 : rnd() * baseR * 0.6), Math.sin(a) * rr, s, s * 0.86, s);
      }
      this.swayers.push({ obj: tg, phase: rnd() * 6, amp: tall ? 0.012 : 0.028, axis: 'z' });
      return tg;
    };

    // trees around the ring
    const treeCount = f.giantTrees ? 18 : 24;
    for (let i = 0; i < treeCount; i++) {
      const p = ringPoint(0.9);
      if (!p) continue;
      makeTree(p.x, p.z, 0.85 + rnd() * 0.5);
    }
    // giant trees
    if (f.giantTrees) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.7 + rnd() * 0.4;
        const rb = boundaryR(a, 16.7, 5.2, 1.1);
        const d = HALF_EXTENT / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)), 0.0001);
        if (rb - d < 1.2) continue;
        const r = Math.min(rb, d + 1.3);
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (blocked(x, z)) continue;
        const tg = new THREE.Group();
        tg.position.set(x, 0, z);
        g.add(tg);
        const th = 7.5 + rnd() * 1.8;
        part(tg, geo.cyl(12, 0.55), trunkMats[1], 0, th / 2, 0, 0.62, th, 0.62);
        for (let k = 0; k < 5; k++) {
          const a2 = (k / 5) * Math.PI * 2;
          part(tg, geo.cyl(8, 0.5), trunkMats[1], Math.cos(a2) * 0.9, 0.35, Math.sin(a2) * 0.9, 0.2, 0.9, 0.2, Math.sin(a2) * 0.5, 0, -Math.cos(a2) * 0.5);
        }
        for (let k = 0; k < 7; k++) {
          const a2 = (k / 7) * Math.PI * 2 + rnd();
          const rr = k === 0 ? 0 : 1.3 + rnd() * 1.4;
          const s = 1.6 + rnd() * 1.0;
          part(tg, geo.sphere(16, 12), leafMats[Math.floor(rnd() * leafMats.length)], Math.cos(a2) * rr, th + (k === 0 ? 1.4 : rnd() * 2.4), Math.sin(a2) * rr, s, s * 0.85, s);
        }
        this.swayers.push({ obj: tg, phase: rnd() * 6, amp: 0.008, axis: 'z' });
      }
    }

    // bushes
    for (let i = 0; i < 14; i++) {
      const p = ringPoint(0.45);
      if (!p) continue;
      const bg = new THREE.Group();
      bg.position.set(p.x, 0, p.z);
      g.add(bg);
      for (let k = 0; k < 3; k++) {
        const s = 0.34 + rnd() * 0.28;
        part(bg, geo.sphere(12, 8), leafMats[Math.floor(rnd() * leafMats.length)], (k - 1) * 0.32, s * 0.75, (rnd() - 0.5) * 0.3, s, s * 0.8, s);
      }
      this.swayers.push({ obj: bg, phase: rnd() * 6, amp: 0.02, axis: 'x' });
    }

    // rocks (instanced)
    {
      const rockGeo = geo.icosa(0);
      const rockMat = stdMat(new THREE.Color(pal.cliff).lerp(new THREE.Color('#ffffff'), 0.08), { rough: 0.95, flat: true });
      const count = 26;
      const im = new THREE.InstancedMesh(rockGeo, rockMat, count);
      const dummy = new THREE.Object3D();
      let n = 0;
      for (let i = 0; i < count * 3 && n < count; i++) {
        const p = ringPoint(0.35);
        if (!p) continue;
        const s = 0.22 + rnd() * 0.55;
        dummy.position.set(p.x, s * 0.35, p.z);
        dummy.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
        dummy.scale.set(s * (1 + rnd() * 0.7), s * (0.6 + rnd() * 0.5), s * (1 + rnd() * 0.5));
        dummy.updateMatrix();
        im.setMatrixAt(n++, dummy.matrix);
      }
      im.count = n;
      im.castShadow = true;
      im.receiveShadow = true;
      g.add(im);
    }

    // mushrooms
    if (f.mushrooms) {
      const capMats = [glowMat(pal.foliage[3] ?? '#ff8fab', 0.65), glowMat(pal.accent, 0.65), stdMat('#fff1e0')];
      for (let i = 0; i < 9; i++) {
        const p = ringPoint(0.5);
        if (!p) continue;
        const cg = new THREE.Group();
        cg.position.set(p.x, 0, p.z);
        g.add(cg);
        const cnt = 2 + Math.floor(rnd() * 2);
        for (let k = 0; k < cnt; k++) {
          const s = 0.5 + rnd() * 0.55;
          const ox = (rnd() - 0.5) * 0.8;
          const oz = (rnd() - 0.5) * 0.8;
          part(cg, geo.cyl(10, 0.8), stdMat('#fff3e0', { rough: 0.7 }), ox, 0.3 * s, oz, 0.11 * s, 0.6 * s, 0.11 * s);
          part(cg, geo.hemi(16), capMats[Math.floor(rnd() * capMats.length)], ox, 0.56 * s, oz, 0.42 * s, 0.3 * s, 0.42 * s);
        }
      }
    }

    // crystals
    if (f.crystals) {
      const cryMats = [glowMat(pal.accent, 1.15, { flat: true }), glowAccent, glowCool];
      for (let i = 0; i < 8; i++) {
        const p = ringPoint(0.5);
        if (!p) continue;
        const cg = new THREE.Group();
        cg.position.set(p.x, 0, p.z);
        g.add(cg);
        const cnt = 2 + Math.floor(rnd() * 2);
        for (let k = 0; k < cnt; k++) {
          const h = 0.6 + rnd() * 1.1;
          part(cg, geo.octa(), cryMats[Math.floor(rnd() * cryMats.length)], (rnd() - 0.5) * 0.7, h * 0.55, (rnd() - 0.5) * 0.7, 0.22 + rnd() * 0.14, h, 0.22 + rnd() * 0.14, (rnd() - 0.5) * 0.5, rnd() * 3, (rnd() - 0.5) * 0.5);
        }
      }
    }

    // flowers (instanced)
    {
      const count = this.reducedMotion ? 70 : 150;
      const im = new THREE.InstancedMesh(geo.cone(6), stdMat('#ffffff', { rough: 0.7 }), count);
      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      const colors = [...pal.foliage, pal.accent, '#ffffff', '#ffb3d1'];
      let n = 0;
      for (let i = 0; i < count * 3 && n < count; i++) {
        const p = ringPoint(0.3);
        if (!p) continue;
        const s = 0.1 + rnd() * 0.1;
        dummy.position.set(p.x, 0.12, p.z);
        dummy.rotation.set(0, rnd() * 3, (rnd() - 0.5) * 0.3);
        dummy.scale.set(s * 1.1, s * 2.0, s * 1.1);
        dummy.updateMatrix();
        im.setMatrixAt(n, dummy.matrix);
        col.set(colors[Math.floor(rnd() * colors.length)]);
        im.setColorAt(n, col);
        n++;
      }
      im.count = n;
      im.castShadow = false;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      g.add(im);
    }
    // grass tufts (instanced)
    {
      const count = this.reducedMotion ? 90 : 220;
      const im = new THREE.InstancedMesh(geo.cone(5), stdMat(new THREE.Color(pal.groundAlt).multiplyScalar(0.92), { rough: 0.9 }), count);
      const dummy = new THREE.Object3D();
      let n = 0;
      for (let i = 0; i < count * 3 && n < count; i++) {
        const p = ringPoint(0.2);
        if (!p) continue;
        const s = 0.16 + rnd() * 0.18;
        dummy.position.set(p.x, s * 0.9, p.z);
        dummy.rotation.set((rnd() - 0.5) * 0.3, rnd() * 3, (rnd() - 0.5) * 0.3);
        dummy.scale.set(s * 0.7, s * 2.4, s * 0.7);
        dummy.updateMatrix();
        im.setMatrixAt(n++, dummy.matrix);
      }
      im.count = n;
      im.castShadow = false;
      g.add(im);
    }

    // floating rocks
    if (f.floatingRocks) {
      const cnt = 7;
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * Math.PI * 2 + rnd() * 0.5;
        const r = 17.5 + rnd() * 9;
        const fg = new THREE.Group();
        const y = 5.5 + rnd() * 8;
        fg.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        g.add(fg);
        const s = 0.9 + rnd() * 1.3;
        part(fg, geo.icosa(1), stoneMat, 0, 0, 0, s, s * 0.7, s, rnd(), rnd() * 3, 0);
        part(fg, geo.icosa(0), stoneMat, s * 0.4, -s * 0.5, s * 0.2, s * 0.45, s * 0.5, s * 0.45, rnd(), 0, rnd());
        if (rnd() < 0.7) {
          part(fg, geo.cyl(8, 0.6), trunkMats[0], 0, s * 0.62, 0, 0.1 * s, 0.6 * s, 0.1 * s);
          part(fg, geo.sphere(12, 8), leafMats[Math.floor(rnd() * leafMats.length)], 0, s * 0.62 + 0.6 * s, 0, 0.45 * s, 0.38 * s, 0.45 * s);
        }
        this.bobbers.push({ obj: fg, baseY: y, phase: rnd() * 6, amp: 0.55, orbitR: r, orbitSpeed: 0.012 + rnd() * 0.012, baseAngle: a });
      }
    }

    // distant islets for depth
    {
      const distantMat = stdMat(new THREE.Color(pal.cliff).lerp(new THREE.Color(pal.fog), 0.35), { rough: 1, flat: true });
      const distantLeaf = stdMat(new THREE.Color(pal.ground).lerp(new THREE.Color(pal.fog), 0.3), { rough: 1 });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + rnd() * 0.6;
        const r = 46 + rnd() * 44;
        const ig = new THREE.Group();
        const h = 4 + rnd() * 9;
        ig.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        g.add(ig);
        const w = 3 + rnd() * 5;
        part(ig, geo.cone(7), distantMat, 0, h * 0.42 - 1.2, 0, w, h, w, 0, rnd() * 3, 0, false);
        part(ig, geo.cyl(8), distantLeaf, 0, h * 0.86 - 1.0, 0, w * 0.34, 0.7, w * 0.34, 0, rnd() * 3, 0, false);
        if (rnd() < 0.6) part(ig, geo.sphere(10, 8), distantLeaf, w * 0.12, h * 0.86 + 1.0, 0, w * 0.22, w * 0.2, w * 0.22, 0, 0, 0, false);
      }
    }

    // wild, darker land and decor on locked (not yet unlocked) grid cells — hidden automatically when land expands
    const order = cellOrder();
    const unlockedCount = unlockedCells(island, this.state.expansions).length;
    const cellRnd = mulberry32(hashString('locked:' + island.id));
    const wildMat = stdMat(new THREE.Color(pal.ground).multiplyScalar(0.7), { rough: 1, transparent: true, opacity: 0.4, depthWrite: false });
    for (let i = unlockedCount; i < order.length; i++) {
      const cell = order[i];
      const cellCx = cellCenterX(cell.x);
      const cellCz = cellCenterZ(cell.y);
      // darker wild grass patch so locked land looks clearly different from open land
      const patch = new THREE.Mesh(geo.roundedSquare(0.2), wildMat);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(cellCx, 0.026, cellCz);
      patch.scale.set(1.94, 1.94, 1);
      g.add(patch);
      this.lockedDecor.push({ obj: patch, unlockAt: i + 1 });
      const roll = cellRnd();
      if (roll > 0.72) continue;
      const cx = cellCx + (cellRnd() - 0.5) * 0.9;
      const cz = cellCz + (cellRnd() - 0.5) * 0.9;
      const kind = cellRnd();
      const dg = new THREE.Group();
      dg.position.set(cx, 0, cz);
      g.add(dg);
      if (kind < 0.42) {
        const s = 0.36 + cellRnd() * 0.45;
        part(dg, geo.icosa(0), stoneMat, 0, s * 0.35, 0, s, s * 0.65, s, cellRnd(), cellRnd() * 3, 0, false);
        if (cellRnd() < 0.5) part(dg, geo.icosa(0), stoneMat, s * 0.7, s * 0.2, s * 0.3, s * 0.45, s * 0.4, s * 0.45, 0, cellRnd() * 3, 0, false);
      } else if (kind < 0.78) {
        const s = 0.34 + cellRnd() * 0.34;
        part(dg, geo.cone(6), glowMat(pal.foliage[3] ?? pal.accent, 0.4), 0, s, 0, s * 0.6, s * 2, s * 0.6, 0, cellRnd() * 3, 0, false);
        part(dg, geo.cone(6), leafMats[i % leafMats.length], 0.3, s * 0.7, 0.2, s * 0.45, s * 1.5, s * 0.45, 0, 0, 0.2, false);
      } else {
        const s = 0.4 + cellRnd() * 0.34;
        part(dg, geo.sphere(10, 8), leafMats[(i + 1) % leafMats.length], 0, s * 0.6, 0, s, s * 0.75, s, 0, 0, 0, false);
        part(dg, geo.sphere(8, 6), leafMats[(i + 2) % leafMats.length], s * 0.62, s * 0.45, 0.16, s * 0.5, s * 0.45, s * 0.5, 0, 0, 0, false);
      }
      this.lockedDecor.push({ obj: dg, unlockAt: i + 1 });
    }
    void wfPos;
  }

  /** Hide locked-cell decor when expansions grow. Call when state.expansions changes. */
  refreshLand(force = false): void {
    const exp = this.state.expansions ?? 0;
    if (!force && exp === this.lastExpansions) return;
    this.lastExpansions = exp;
    const n = unlockedCells(this.island, exp).length;
    for (const d of this.lockedDecor) d.obj.visible = n < d.unlockAt;
  }

  update(dt: number, time: number): void {
    this.time = time;
    const d = Math.min(dt, 0.05);
    this.refreshLand();
    // lightning
    if (this.island.features.lightning) {
      this.flashT -= d;
      if (this.flashT <= 0) {
        this.flash = 1;
        this.flashDouble = 0.16;
        this.flashT = 4.5 + Math.random() * 7;
      }
      if (this.flashDouble > 0) {
        this.flashDouble -= d;
        if (this.flashDouble <= 0) this.flash = Math.max(this.flash, 0.85);
      }
      this.flash = Math.max(0, this.flash - d * 2.6);
      this.skyMat.uniforms.uFlash.value = this.flash;
      this.hemi.intensity = this.hemiBase + this.flash * 1.8;
      this.sun.intensity = this.sunBase + this.flash * 2.6;
    }
    // clouds drift
    for (const c of this.clouds) {
      c.a += c.speed * d;
      c.obj.position.x = Math.cos(c.a) * c.r;
      c.obj.position.z = Math.sin(c.a) * c.r;
    }
    // swayers
    if (!this.reducedMotion) {
      for (const s of this.swayers) {
        if (s.amp <= 0) continue;
        const v = Math.sin(time * 0.9 + s.phase) * s.amp;
        if (s.axis === 'z') s.obj.rotation.z = v;
        else s.obj.rotation.x = v;
      }
    }
    // bobbers (floating rocks)
    for (const b of this.bobbers) {
      b.obj.position.y = b.baseY + Math.sin(time * 0.45 + b.phase) * b.amp;
      if (b.orbitR !== undefined && b.baseAngle !== undefined && b.orbitSpeed) {
        const a = b.baseAngle + time * b.orbitSpeed;
        b.obj.position.x = Math.cos(a) * b.orbitR;
        b.obj.position.z = Math.sin(a) * b.orbitR;
        b.obj.rotation.y = time * 0.05 + b.phase;
      }
    }
    for (const fn of this.anim) fn(d, time);
    void this.skyTime;
  }

  dispose(): void {
    for (const f of this.fields) f.dispose();
    this.fields.length = 0;
    disposeTree(this.group);
    for (const m of [this.skyMat, this.waterMat]) m.dispose();
    this.group.removeFromParent();
  }
}
