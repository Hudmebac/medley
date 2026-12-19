import * as THREE from 'three';
import { FOODS, type FarmBadgeState } from '../data/foods';

const W = 340;
const H = 148;
const RATIO = H / W;
const TAU = Math.PI * 2;
const GROW_W = 2.25;
const READY_W = 2.65;

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x + r, y + r, r, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();
}

function star4(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.34;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

/** Small procedural food icon for the floating farm badge (matches the food colors). */
export function drawFoodIcon(ctx: CanvasRenderingContext2D, foodId: string, cx: number, cy: number, r: number): void {
  const col = FOODS[foodId]?.color ?? '#ffd166';
  const ink = '#2b2340';
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(r / 32, r / 32);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = 4.2;
  ctx.strokeStyle = ink;
  const fill = (c: string, lw = 4.2): void => {
    ctx.fillStyle = c;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = ink;
    ctx.stroke();
  };
  switch (foodId) {
    case 'sunberry': {
      ctx.beginPath();
      ctx.moveTo(1, -13);
      ctx.quadraticCurveTo(11, -27, 23, -20);
      ctx.quadraticCurveTo(16, -7, 2, -8);
      ctx.closePath();
      fill('#63c76a', 3.6);
      for (const [bx, by, br] of [[-11, 6, 12], [11, 6, 12], [0, -5, 13]] as const) {
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, TAU);
        fill(col);
        ctx.beginPath();
        ctx.arc(bx - br * 0.32, by - br * 0.35, br * 0.24, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,.65)';
        ctx.fill();
      }
      break;
    }
    case 'glowcorn': {
      ctx.beginPath();
      ctx.moveTo(-6, 2);
      ctx.quadraticCurveTo(-27, 2, -24, -14);
      ctx.quadraticCurveTo(-12, -8, -3, 2);
      ctx.closePath();
      fill('#63c76a', 3.6);
      ctx.beginPath();
      ctx.moveTo(6, 2);
      ctx.quadraticCurveTo(27, 2, 24, -14);
      ctx.quadraticCurveTo(12, -8, 3, 2);
      ctx.closePath();
      fill('#63c76a', 3.6);
      ctx.beginPath();
      ctx.ellipse(0, -3, 13, 21, 0, 0, TAU);
      fill(col);
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      for (let row = 0; row < 5; row++) {
        for (let k = 0; k < 3; k++) {
          const kx = (k - 1) * 6.5 + (row % 2 ? 2.5 : -1.5);
          const ky = -16 + row * 6.4;
          if ((kx * kx) / 121 + ((ky + 3) * (ky + 3)) / 361 < 0.78) {
            ctx.beginPath();
            ctx.arc(kx, ky, 2, 0, TAU);
            ctx.fill();
          }
        }
      }
      break;
    }
    case 'emberroot': {
      ctx.beginPath();
      ctx.moveTo(-1, -15);
      ctx.quadraticCurveTo(-16, -27, -22, -14);
      ctx.quadraticCurveTo(-10, -8, -2, -11);
      ctx.closePath();
      fill('#63c76a', 3.6);
      ctx.beginPath();
      ctx.moveTo(1, -15);
      ctx.quadraticCurveTo(14, -29, 23, -21);
      ctx.quadraticCurveTo(16, -8, 3, -9);
      ctx.closePath();
      fill('#63c76a', 3.6);
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.bezierCurveTo(19, -11, 22, 9, 3, 26);
      ctx.bezierCurveTo(-16, 12, -19, -9, 0, -15);
      ctx.closePath();
      fill(col);
      ctx.strokeStyle = 'rgba(120, 44, 22, .45)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-8, -2);
      ctx.quadraticCurveTo(0, -7, 8, -2);
      ctx.moveTo(-6, 5);
      ctx.quadraticCurveTo(0, 1, 6, 5);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-7, -3, 2.5, 5, 0.4, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,.45)';
      ctx.fill();
      break;
    }
    case 'moonmelon': {
      ctx.beginPath();
      ctx.arc(0, 3, 20, 0, TAU);
      fill(col);
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 3, 20, 0, TAU);
      ctx.clip();
      ctx.strokeStyle = 'rgba(22, 88, 112, .4)';
      ctx.lineWidth = 3.2;
      for (const dx of [-12, 0, 12]) {
        ctx.beginPath();
        ctx.moveTo(dx * 0.55, -20);
        ctx.quadraticCurveTo(dx * 1.8, 3, dx * 0.55, 26);
        ctx.stroke();
      }
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, 3, 20, 0, TAU);
      ctx.lineWidth = 4.2;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-8, -4, 6, 3.5, -0.6, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-2, -16);
      ctx.quadraticCurveTo(4, -27, 16, -24);
      ctx.quadraticCurveTo(10, -14, 2, -13);
      ctx.closePath();
      fill('#63c76a', 3.6);
      break;
    }
    case 'crystalpear': {
      ctx.beginPath();
      ctx.moveTo(13, -9);
      ctx.lineTo(23, -1);
      ctx.lineTo(19, 14);
      ctx.lineTo(10, 8);
      ctx.lineTo(8, -3);
      ctx.closePath();
      fill('#8fd8ff');
      ctx.beginPath();
      ctx.moveTo(-2, -25);
      ctx.lineTo(10, -8);
      ctx.lineTo(6, 19);
      ctx.lineTo(-3, 26);
      ctx.lineTo(-12, 17);
      ctx.lineTo(-13, -8);
      ctx.closePath();
      fill(col);
      ctx.strokeStyle = 'rgba(255,255,255,.7)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-2, -25);
      ctx.lineTo(-2, 25);
      ctx.moveTo(-13, -8);
      ctx.lineTo(-2, 2);
      ctx.lineTo(10, -8);
      ctx.stroke();
      break;
    }
    case 'berrytart': {
      ctx.beginPath();
      ctx.moveTo(-23, 3);
      ctx.lineTo(23, 3);
      ctx.quadraticCurveTo(23, 22, 0, 22);
      ctx.quadraticCurveTo(-23, 22, -23, 3);
      ctx.closePath();
      fill('#ffcf70');
      ctx.beginPath();
      ctx.moveTo(-19, 3);
      ctx.quadraticCurveTo(-17, -9, 0, -9);
      ctx.quadraticCurveTo(17, -9, 19, 3);
      ctx.closePath();
      fill(col);
      for (const bx of [-10, 0, 10]) {
        ctx.beginPath();
        ctx.arc(bx, -2, 4, 0, TAU);
        ctx.fillStyle = '#ff5c7a';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx - 1.2, -3.4, 1.3, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,.7)';
        ctx.fill();
      }
      break;
    }
    case 'glowloaf': {
      ctx.beginPath();
      ctx.moveTo(-23, 13);
      ctx.quadraticCurveTo(-25, -9, 0, -19);
      ctx.quadraticCurveTo(25, -9, 23, 13);
      ctx.quadraticCurveTo(0, 23, -23, 13);
      ctx.closePath();
      fill(col);
      ctx.beginPath();
      ctx.ellipse(-7, -8, 10, 4.5, -0.35, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,.45)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(150, 82, 16, .65)';
      ctx.lineWidth = 3;
      for (const sx of [-9, 0, 9]) {
        ctx.beginPath();
        ctx.moveTo(sx - 2, -12);
        ctx.lineTo(sx + 2, -2);
        ctx.stroke();
      }
      break;
    }
    case 'melodybisque': {
      ctx.beginPath();
      ctx.moveTo(-23, 3);
      ctx.lineTo(23, 3);
      ctx.quadraticCurveTo(19, 24, 0, 24);
      ctx.quadraticCurveTo(-19, 24, -23, 3);
      ctx.closePath();
      fill(col);
      ctx.beginPath();
      ctx.ellipse(0, 3, 21, 5, 0, 0, TAU);
      fill('#e8fbff', 3.4);
      ctx.strokeStyle = 'rgba(63, 143, 166, .8)';
      ctx.lineWidth = 3;
      for (const sx of [-9, 0, 9]) {
        ctx.beginPath();
        ctx.moveTo(sx, -9);
        ctx.quadraticCurveTo(sx - 4, -15, sx, -21);
        ctx.stroke();
      }
      break;
    }
    case 'starfeast': {
      ctx.beginPath();
      ctx.moveTo(-23, 6);
      ctx.lineTo(23, 6);
      ctx.quadraticCurveTo(18, 23, 0, 23);
      ctx.quadraticCurveTo(-18, 23, -23, 6);
      ctx.closePath();
      fill(col);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? 14 : 6;
        const px = Math.cos(a) * rad;
        const py = -8 + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      fill('#ffd166');
      break;
    }
    default: {
      ctx.beginPath();
      ctx.arc(0, 2, 18, 0, TAU);
      fill(col);
    }
  }
  ctx.restore();
}

/** Floating food badge above a farm or kitchen: a timer while growing, a bright ready icon when ripe. */
export class FarmBadgeSprite {
  readonly sprite: THREE.Sprite;
  private readonly canvas: HTMLCanvasElement;
  private readonly tex: THREE.CanvasTexture;
  private readonly mat: THREE.SpriteMaterial;
  private state: FarmBadgeState | null = null;
  private drawnKey = '';

  constructor(uid: string) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = W;
    this.canvas.height = H;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mat = new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
    this.sprite = new THREE.Sprite(this.mat);
    this.sprite.scale.set(GROW_W, GROW_W * RATIO, 1);
    this.sprite.renderOrder = 31;
    this.sprite.userData = { pickType: 'building', id: uid };
    this.sprite.visible = false;
  }

  /** Update the badge from the latest farm state. Pass null to hide it. */
  set(state: FarmBadgeState | null): void {
    if (!state) {
      this.state = null;
      this.sprite.visible = false;
      return;
    }
    this.state = state;
    const key = `${state.mode}|${state.cropId}|${state.label}`;
    if (key !== this.drawnKey) {
      this.drawnKey = key;
      this.draw(state);
    }
    this.sprite.visible = true;
  }

  /** Gentle bob and pulse; ready badges are larger and pulse more. */
  animate(time: number, baseY: number): void {
    const ready = this.state?.mode === 'ready';
    if (ready) {
      const s = 1 + Math.sin(time * 4.2) * 0.05;
      this.sprite.scale.set(READY_W * s, READY_W * s * RATIO, 1);
      this.sprite.position.set(0, baseY + 1.28 + Math.sin(time * 3.2) * 0.1, 0);
      this.mat.rotation = Math.sin(time * 2.1) * 0.025;
    } else {
      this.sprite.scale.set(GROW_W, GROW_W * RATIO, 1);
      this.sprite.position.set(0, baseY + 1.12 + Math.sin(time * 2.2) * 0.06, 0);
      this.mat.rotation = 0;
    }
  }

  private draw(state: FarmBadgeState): void {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    const ready = state.mode === 'ready';
    const x = 14, y = 24, w = W - 28, h = 100;
    const cx = 74, cy = y + h / 2;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.textBaseline = 'middle';

    // pill body with a soft drop shadow, or a bright glow when ready
    ctx.save();
    ctx.shadowColor = ready ? 'rgba(146, 255, 178, 0.95)' : 'rgba(8, 4, 30, 0.55)';
    ctx.shadowBlur = ready ? 26 : 14;
    ctx.shadowOffsetY = ready ? 0 : 6;
    pill(ctx, x, y, w, h);
    if (ready) {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, '#fff2a8');
      g.addColorStop(0.52, '#c6ffd0');
      g.addColorStop(1, '#89e8ab');
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = 'rgba(30, 22, 80, 0.94)';
    }
    ctx.fill();
    ctx.restore();

    pill(ctx, x, y, w, h);
    ctx.lineWidth = ready ? 6 : 5;
    ctx.strokeStyle = ready ? '#245c3f' : '#ffd166';
    ctx.stroke();
    if (ready) {
      pill(ctx, x + 4, y + 4, w - 8, h - 8);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.stroke();
    }

    // round icon plate with the food icon
    const disc = ready ? 40 : 37;
    ctx.save();
    if (ready) {
      ctx.shadowColor = 'rgba(255, 246, 190, .9)';
      ctx.shadowBlur = 12;
    }
    const dg = ctx.createRadialGradient(cx - 12, cy - 14, 5, cx, cy, disc);
    if (ready) {
      dg.addColorStop(0, '#ffffff');
      dg.addColorStop(0.6, '#fff8dc');
      dg.addColorStop(1, '#ffe59a');
    } else {
      dg.addColorStop(0, '#fffaf0');
      dg.addColorStop(0.65, '#ffecc4');
      dg.addColorStop(1, '#ffd88f');
    }
    ctx.beginPath();
    ctx.arc(cx, cy, disc, 0, TAU);
    ctx.fillStyle = dg;
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, disc, 0, TAU);
    ctx.lineWidth = ready ? 4 : 3.5;
    ctx.strokeStyle = ready ? '#245c3f' : '#ffd166';
    ctx.stroke();
    drawFoodIcon(ctx, state.cropId, cx, cy + 1, ready ? 28 : 25);

    // countdown or ready text, shrinks to fit
    const right = x + w - 10;
    const left = cx + disc + 4;
    const tx = left + (right - left) / 2;
    const avail = right - left - 4;
    let fs = ready ? 48 : 50;
    ctx.font = `900 ${fs}px "Trebuchet MS", Verdana, sans-serif`;
    while (ctx.measureText(state.label).width > avail && fs > 24) {
      fs -= 2;
      ctx.font = `900 ${fs}px "Trebuchet MS", Verdana, sans-serif`;
    }
    ctx.textAlign = 'center';
    ctx.lineWidth = 7;
    if (ready) {
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.strokeText(state.label, tx, cy + 2);
      ctx.fillStyle = '#173524';
      ctx.fillText(state.label, tx, cy + 2);
    } else {
      ctx.strokeStyle = 'rgba(16, 10, 42, .9)';
      ctx.strokeText(state.label, tx, cy + 2);
      ctx.fillStyle = '#fff6dc';
      ctx.fillText(state.label, tx, cy + 2);
    }

    if (ready) {
      ctx.save();
      ctx.shadowColor = '#fff8c4';
      ctx.shadowBlur = 10;
      star4(ctx, 314, 31, 12, '#fffbe6');
      star4(ctx, 326, 97, 8, '#fff3a8');
      star4(ctx, 36, 34, 8, '#ffffff');
      ctx.restore();
    }
    ctx.restore();
    this.tex.needsUpdate = true;
  }

  dispose(): void {
    this.tex.dispose();
    this.mat.dispose();
  }
}
