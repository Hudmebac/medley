// Helios: Medley — cute character portraits.
// Builds an original, procedural SVG portrait for every species from its model data:
// body plan, colours, pattern, ears, horns, wings, tail, extras and instrument.
// No bitmap files and no external art: each portrait is drawn in code.
import type { CreatureModelSpec } from '../core/types';
import { CREATURES } from '../data/creatures';

const INK = '#2a2038';
const PINK = '#ff8fab';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function hexRgb(hex: string): [number, number, number] {
  const h = (hex || '#888888').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0').slice(0, 6);
  return [parseInt(full.slice(0, 2), 16) || 0, parseInt(full.slice(2, 4), 16) || 0, parseInt(full.slice(4, 6), 16) || 0];
}

function rgbHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** Mix two hex colours. t = 0 gives a, t = 1 gives b. */
export function mixColor(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexRgb(a);
  const [r2, g2, b2] = hexRgb(b);
  const k = clamp01(t);
  return rgbHex(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k);
}

function lighter(c: string, t = 0.35): string {
  return mixColor(c, '#ffffff', t);
}
function darker(c: string, t = 0.3): string {
  return mixColor(c, '#241a3d', t);
}
function luminance(c: string): number {
  const [r, g, b] = hexRgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const f = (v: number) => Math.round(v * 10) / 10;

function path(d: string, fillColor: string, strokeW = 2.1, extra = ''): string {
  return `<path d="${d}" fill="${fillColor}" stroke="${INK}" stroke-width="${strokeW}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
}
function stroke(d: string, color = INK, w = 2, extra = ''): string {
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
}
function ell(cx: number, cy: number, rx: number, ry: number, fillColor: string, strokeW = 2.1, extra = ''): string {
  const st = strokeW > 0 ? ` stroke="${INK}" stroke-width="${strokeW}"` : ' stroke="none"';
  return `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fillColor}"${st}${extra}/>`;
}
function circ(cx: number, cy: number, r: number, fillColor: string, strokeW = 2.1, extra = ''): string {
  const st = strokeW > 0 ? ` stroke="${INK}" stroke-width="${strokeW}"` : ' stroke="none"';
  return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fillColor}"${st}${extra}/>`;
}
function star4(cx: number, cy: number, r: number, color: string, opacity = 1): string {
  const k = r * 0.2;
  return `<path d="M${f(cx)} ${f(cy - r)} Q${f(cx + k)} ${f(cy - k)} ${f(cx + r)} ${f(cy)} Q${f(cx + k)} ${f(cy + k)} ${f(cx)} ${f(cy + r)} Q${f(cx - k)} ${f(cy + k)} ${f(cx - r)} ${f(cy)} Q${f(cx - k)} ${f(cy - k)} ${f(cx)} ${f(cy - r)} Z" fill="${color}" opacity="${opacity}"/>`;
}
function mirror(inner: string, right: boolean): string {
  return right ? `<g transform="translate(64 0) scale(-1 1)">${inner}</g>` : inner;
}

// ------------------------------------------------------------------ eyes and mouth

function eyesSvg(xl: number, xr: number, y: number, r: number, eyeColor: string, scale: number): string {
  const iris = luminance(eyeColor) > 0.72 ? darker(eyeColor, 0.4) : eyeColor;
  const out = [[xl, -1], [xr, 1]].map(([cx, side]) => {
    const rr = r * scale;
    const big = rr * 1.12;
    return `<ellipse cx="${f(cx)}" cy="${f(y)}" rx="${f(rr)}" ry="${f(big)}" fill="${iris}" stroke="${INK}" stroke-width="1.5"/>` +
      `<circle cx="${f(cx - rr * 0.34)}" cy="${f(y - big * 0.38)}" r="${f(rr * 0.38)}" fill="#fff"/>` +
      `<circle cx="${f(cx + rr * 0.32)}" cy="${f(y + big * 0.34)}" r="${f(rr * 0.17)}" fill="#fff" opacity=".85"/>` +
      `<path d="M${f(cx + side * rr * 0.95)} ${f(y - big * 0.72)} l${f(side * 1.6)} -1.2" stroke="${INK}" stroke-width="1.4" stroke-linecap="round" fill="none"/>`;
  });
  return out.join('');
}

function mouthSvg(kind: number, cx: number, y: number): string {
  if (kind === 0) return stroke(`M${f(cx - 3.4)} ${f(y - 0.6)} c1.4 2.4 4.8 2.4 6.8 0`, INK, 1.8);
  if (kind === 1) {
    return `<path d="M${f(cx - 3.1)} ${f(y - 0.8)} h6.2 c0 3 -1.3 4.4 -3.1 4.4 s-3.1 -1.4 -3.1 -4.4z" fill="#4b2746" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<ellipse cx="${f(cx)}" cy="${f(y + 2.1)}" rx="1.7" ry="0.9" fill="${PINK}"/>`;
  }
  return stroke(`M${f(cx - 3.2)} ${f(y - 0.4)} q1.6 2.1 3.2 0 q1.6 2.1 3.2 0`, INK, 1.8);
}

function blushSvg(xl: number, xr: number, y: number): string {
  return `<ellipse cx="${f(xl)}" cy="${f(y)}" rx="3.1" ry="1.9" fill="${PINK}" opacity=".58" transform="rotate(-12 ${f(xl)} ${f(y)})"/>` +
    `<ellipse cx="${f(xr)}" cy="${f(y)}" rx="3.1" ry="1.9" fill="${PINK}" opacity=".58" transform="rotate(12 ${f(xr)} ${f(y)})"/>`;
}

function sparkleEyesSvg(cx: number, cy: number, r: number, eyeColor: string): string {
  const iris = luminance(eyeColor) > 0.72 ? darker(eyeColor, 0.4) : eyeColor;
  return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="#fff" stroke="${INK}" stroke-width="1.6"/>` +
    `<circle cx="${f(cx + 0.2)}" cy="${f(cy + 0.2)}" r="${f(r * 0.58)}" fill="${iris}"/>` +
    `<circle cx="${f(cx - r * 0.24)}" cy="${f(cy - r * 0.28)}" r="${f(r * 0.24)}" fill="#fff"/>` +
    `<circle cx="${f(cx + r * 0.25)}" cy="${f(cy + r * 0.28)}" r="${f(r * 0.11)}" fill="#fff" opacity=".85"/>`;
}

// ------------------------------------------------------------------ ears, horns and fluff

function earsSvg(kind: string, cx: number, cy: number, rx: number, ry: number, body: string, belly: string, accent: string): string {
  if (kind === 'none') return '';
  let out = '';
  const inner = mixColor(belly, accent, 0.15);
  for (const side of [-1, 1]) {
    const bx = cx + side * rx * 0.64;
    const by = cy - ry * 0.54;
    if (kind === 'round') {
      const r = Math.max(5, rx * 0.37);
      out += circ(bx, by - r * 0.45, r, body, 2.1) + circ(bx, by - r * 0.35, r * 0.54, inner, 0);
    } else if (kind === 'pointed') {
      out += path(`M${f(bx - 5.2)} ${f(by + 3.4)} Q${f(bx + side * 1.2)} ${f(by - 1)} ${f(bx + side * 2.8)} ${f(by - 9.4)} Q${f(bx + side * 4.2)} ${f(by - 3)} ${f(bx + 5.2)} ${f(by + 3.4)} Z`, body) +
        path(`M${f(bx - 2.8)} ${f(by + 2)} Q${f(bx + side * 1)} ${f(by - 1)} ${f(bx + side * 2)} ${f(by - 5.6)} Q${f(bx + side * 2.8)} ${f(by - 2)} ${f(bx + 2.8)} ${f(by + 2)} Z`, inner, 0);
    } else if (kind === 'long') {
      out += `<ellipse cx="${f(bx)}" cy="${f(by - 5.6)}" rx="4" ry="9.2" fill="${body}" stroke="${INK}" stroke-width="2.1" transform="rotate(${side * 13} ${f(bx)} ${f(by - 5.6)})"/>` +
        `<ellipse cx="${f(bx)}" cy="${f(by - 6)}" rx="1.8" ry="6" fill="${inner}" transform="rotate(${side * 13} ${f(bx)} ${f(by - 6)})"/>`;
    } else if (kind === 'tuft') {
      out += path(`M${f(bx)} ${f(by + 2)} Q${f(bx + side * 1.4)} ${f(by - 6.8)} ${f(bx + side * 8)} ${f(by - 8.4)} Q${f(bx + side * 7.2)} ${f(by - 1.4)} ${f(bx)} ${f(by + 2)} Z`, accent, 1.9) +
        path(`M${f(bx + side * 1.2)} ${f(by + 1.4)} Q${f(bx + side * 3.4)} ${f(by - 3.8)} ${f(bx + side * 7.6)} ${f(by - 3.4)} Q${f(bx + side * 5.6)} ${f(by + 1.2)} ${f(bx + side * 1.2)} ${f(by + 1.4)} Z`, lighter(accent, 0.35), 1.6);
    }
  }
  return out;
}

function hornsSvg(kind: string, cx: number, cy: number, rx: number, ry: number, accent: string): string {
  if (kind === 'none') return '';
  const top = cy - ry;
  const horn = mixColor(accent, '#ffe6a3', 0.35);
  if (kind === 'single') {
    return path(`M${f(cx - 4.2)} ${f(top + 5)} Q${f(cx - 2.4)} ${f(top - 4)} ${f(cx + 0.4)} ${f(top - 10)} Q${f(cx + 2.2)} ${f(top - 3.4)} ${f(cx + 4.2)} ${f(top + 5)} Z`, horn, 2) +
      stroke(`M${f(cx - 1.8)} ${f(top + 0.6)} h3.6 M${f(cx - 2.7)} ${f(top + 3)} h5.4`, INK, 1.2, ' opacity=".45"');
  }
  if (kind === 'twin') {
    let out = '';
    for (const side of [-1, 1]) {
      const bx = cx + side * rx * 0.42;
      const by = top + 5;
      out += path(`M${f(bx - 2.6)} ${f(by + 1)} Q${f(bx - 3.2)} ${f(by - 6)} ${f(bx + side * 2)} ${f(by - 9.6)} Q${f(bx + side * 3.8)} ${f(by - 3.4)} ${f(bx + 2.8)} ${f(by + 1)} Z`, horn, 1.9);
    }
    return out;
  }
  if (kind === 'curled') {
    let out = '';
    for (const side of [-1, 1]) {
      const x = cx + side * rx * 0.82;
      const y = cy - ry * 0.22;
      out += circ(x, y, 5.2, horn, 2) + stroke(`M${f(x + side * 2.6)} ${f(y + 0.8)} a2.6 2.6 0 1 0 -2.2 -3.4`, INK, 1.4);
    }
    return out;
  }
  if (kind === 'crown') {
    return path(`M${f(cx - 8.4)} ${f(top + 2.2)} L${f(cx - 8.4)} ${f(top - 5.4)} L${f(cx - 3.6)} ${f(top - 2)} L${f(cx)} ${f(top - 7.4)} L${f(cx + 3.6)} ${f(top - 2)} L${f(cx + 8.4)} ${f(top - 5.4)} L${f(cx + 8.4)} ${f(top + 2.2)} Z`, '#ffd45e', 2) +
      circ(cx, top - 1.8, 1.7, accent, 1.1) + circ(cx - 5.6, top + 0.2, 1.2, '#7bdff2', 1) + circ(cx + 5.6, top + 0.2, 1.2, '#7bdff2', 1);
  }
  if (kind === 'antenna') {
    let out = '';
    for (const side of [-1, 1]) {
      const bx = cx + side * rx * 0.34;
      out += stroke(`M${f(bx)} ${f(top + 3.4)} Q${f(bx + side * 1.6)} ${f(top - 4)} ${f(bx + side * 5.6)} ${f(top - 8.4)}`, INK, 1.9) +
        circ(bx + side * 6, top - 9.2, 2.5, accent, 1.7) + `<circle cx="${f(bx + side * 6 - 0.8)}" cy="${f(top - 9.8)}" r=".8" fill="#fff" opacity=".8"/>`;
    }
    return out;
  }
  return '';
}

function fluffSvg(cx: number, cy: number, rx: number, ry: number, body: string): string {
  const top = cy - ry;
  return path(`M${f(cx - 3.2)} ${f(top + 1.8)} Q${f(cx - 3)} ${f(top - 3.4)} ${f(cx + 0.4)} ${f(top - 4.8)} Q${f(cx + 1.2)} ${f(top - 1.8)} ${f(cx + 3.8)} ${f(top - 2.6)} Q${f(cx + 3.2)} ${f(top + 1.2)} ${f(cx + 2.4)} ${f(top + 2.2)} Z`, lighter(body, 0.22), 1.8);
}

// ------------------------------------------------------------------ wings and tail

function wingsSvg(kind: string, body: string, belly: string, accent: string): string {
  if (kind === 'none') return '';
  let one = '';
  if (kind === 'feather') {
    const fillW = mixColor(belly, '#ffffff', 0.2);
    one = path('M22 30 C14 20 5 22 4 31 C3 39 11 43 21 38 Z', fillW, 2) +
      stroke('M8 39 C9 33 14 30 20 30 M10 34 C13 32 16 32 19 33', accent, 1.6) +
      path('M20 36 C13 38 8 36 6 31 C11 29 17 31 21 34 Z', lighter(accent, 0.2), 1.5);
  } else if (kind === 'membrane') {
    one = path('M21 29 C15 19 7 20 4 28 L8 27 L6 35 L11 32 L13 39 L17 34 L21 37 Z', accent, 2) +
      stroke('M7 27 L13 32 L19 29', INK, 1.3, ' opacity=".55"');
  } else if (kind === 'crystal') {
    one = path('M20 30 L10 18 L5 27 L12 34 Z', lighter(accent, 0.2), 2) +
      path('M19 35 L12 28 L7 39 L14 40 Z', accent, 1.8) +
      stroke('M10 21 L8 27', '#ffffff', 1.1, ' opacity=".65"');
  } else if (kind === 'energy') {
    one = `<path d="M21 29 C14 18 6 21 4 30 C4 37 11 40 20 37 Z" fill="${lighter(accent, 0.35)}" opacity=".78" stroke="${accent}" stroke-width="2" stroke-linejoin="round"/>` +
      stroke('M6 31 C9 27 14 26 18 28', '#ffffff', 1.4, ' opacity=".8"');
  } else if (kind === 'leaf') {
    const leaf = mixColor(belly, '#69cf67', 0.55);
    one = path('M21 35 C12 33 5 27 5 17 C14 17 21 23 22 32 Z', leaf, 2) +
      stroke('M20 33 C15 28 10 23 6 19 M12 25 L10 21', darker(leaf, 0.25), 1.4);
  }
  return mirror(one, false) + mirror(one, true);
}

function tailSvg(kind: string, body: string, belly: string, accent: string, right: boolean): string {
  if (kind === 'none') return '';
  let one = '';
  if (kind === 'fluffy') {
    one = circ(18, 45, 6.2, body, 2) + circ(12, 41, 5.4, body, 2) + circ(11, 49, 4.8, body, 2) + circ(8, 44.6, 4, lighter(belly, 0.1), 1.8);
  } else if (kind === 'long') {
    one = stroke('M23 46 C15 47 10 43 7 35', INK, 6.4) + stroke('M23 46 C15 47 10 43 7 35', body, 3.6) +
      circ(7, 33.6, 3.4, accent, 1.9);
  } else if (kind === 'fin') {
    one = path('M23 46 C17 47 11 43 7 35 C13 35 19 38 23 42 Z', accent, 2) + stroke('M12 40 L15 42', INK, 1.2, ' opacity=".55"');
  } else if (kind === 'club') {
    one = stroke('M23 46 C16 48 11 45 9 39', INK, 6.2) + stroke('M23 46 C16 48 11 45 9 39', body, 3.5) +
      ell(8, 35.5, 4.8, 4.2, body, 2) + circ(7, 34.4, 1.3, accent, 0) + circ(10.2, 36.2, 1, accent, 0);
  } else if (kind === 'flame') {
    one = stroke('M23 46 C16 48 11 44 10 38', INK, 6.2) + stroke('M23 46 C16 48 11 44 10 38', body, 3.5) +
      path('M10 39 C4 35 7 28 10 23 C10 28 15 29 14 34 C14 37 12 38 10 39 Z', '#ffb347', 2) +
      path('M10 37 C7 34 9 30 10 27 C11 31 13 33 12 35 C12 36 11 37 10 37 Z', '#ffe066', 0);
  } else if (kind === 'ribbon') {
    one = stroke('M23 45 C15 48 8 46 5 38 C3 33 8 31 10 35 C12 40 8 44 4 43', INK, 5.4) +
      stroke('M23 45 C15 48 8 46 5 38 C3 33 8 31 10 35 C12 40 8 44 4 43', accent, 2.8);
  }
  return mirror(one, right);
}

// ------------------------------------------------------------------ pattern and extras

function patternSvg(kind: string | undefined, marks: [number, number][], accent: string): string {
  if (!kind || kind === 'none') return '';
  const ink = lighter(accent, 0.12);
  if (kind === 'spots') {
    return marks.map(([x, y], i) => circ(x, y, 2.1 + (i % 2) * 0.5, ink, 0, ' opacity=".55"')).join('');
  }
  if (kind === 'stripes') {
    const [a, b] = marks;
    return stroke(`M${f(a[0] - 4)} ${f(a[1])} q4 -2.2 8 0 M${f(b[0] - 4)} ${f(b[1])} q4 -2.2 8 0`, ink, 2.8, ' opacity=".55"');
  }
  if (kind === 'scales') {
    return marks.map(([x, y]) => stroke(`M${f(x - 2.6)} ${f(y)} q2.6 -3 5.2 0`, ink, 1.7, ' opacity=".6"')).join('');
  }
  if (kind === 'gradient') {
    return ell(marks[0][0], marks[0][1], 5, 3.2, '#ffffff', 0, ' opacity=".22"');
  }
  return '';
}

type ExtraCtx = {
  cx: number; cy: number; rx: number; ry: number;
  bodyCx: number; bodyCy: number; bodyRx: number; bodyRy: number;
  body: string; belly: string; accent: string;
};

function extrasBack(extras: string[], c: ExtraCtx): string {
  let out = '';
  if (extras.includes('aura')) {
    out += circ(c.bodyCx, c.bodyCy - 1, 29, c.accent, 0, ' opacity=".17"');
    out += circ(c.bodyCx, c.bodyCy - 1, 24, '#ffffff', 0, ' opacity=".18"');
  }
  if (extras.includes('ring')) {
    out += `<ellipse cx="${f(c.bodyCx)}" cy="${f(c.bodyCy + 5)}" rx="27" ry="8.4" fill="none" stroke="${INK}" stroke-width="4.2" opacity=".45" transform="rotate(-17 ${f(c.bodyCx)} ${f(c.bodyCy + 5)})"/>` +
      `<ellipse cx="${f(c.bodyCx)}" cy="${f(c.bodyCy + 5)}" rx="27" ry="8.4" fill="none" stroke="${mixColor(c.accent, '#ffe88a', 0.4)}" stroke-width="2.4" transform="rotate(-17 ${f(c.bodyCx)} ${f(c.bodyCy + 5)})"/>`;
  }
  if (extras.includes('sparkles')) {
    out += star4(9.5, 14, 3.4, '#ffe88a', 0.95) + star4(55.5, 18, 2.8, '#ffffff', 0.9) + star4(54, 49, 2.6, '#ffe88a', 0.85);
  }
  if (extras.includes('bubbles')) {
    const b = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#c8f4ff" fill-opacity=".3" stroke="#f1fcff" stroke-width="1.3" stroke-opacity=".85"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.32}" r="${r * 0.22}" fill="#fff" opacity=".85"/>`;
    out += b(10, 24, 3.1) + b(55, 34, 2.4) + b(51, 10.5, 2);
  }
  if (extras.includes('ice')) {
    out += star4(10, 32, 3.4, '#bff0ff', 0.95) + star4(55, 28, 2.6, '#ffffff', 0.9);
  }
  return out;
}

function extrasFront(extras: string[], c: ExtraCtx): string {
  let out = '';
  const top = c.cy - c.ry;
  const skip = new Set(['aura', 'ring', 'sparkles', 'bubbles', 'ice', 'mane', 'gem']);
  const front = extras.filter((e) => !skip.has(e));
  if (front.includes('petals')) {
    const petal = mixColor(c.belly, '#7bd65a', 0.42);
    const p = (rot: number, fill: string, rx: number, ry: number, ox: number, oy: number) =>
      `<ellipse cx="${ox}" cy="${oy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${INK}" stroke-width="1.8" transform="translate(${f(c.cx)} ${f(top + 2)}) rotate(${rot})"/>`;
    out += p(-46, petal, 3.8, 7, -4.4, -4.2) + p(46, petal, 3.8, 7, 4.4, -4.2) + p(0, lighter(petal, 0.28), 4.2, 7.8, 0, -5.6) +
      circ(c.cx, top + 1.4, 2.4, c.accent, 1.6);
  }
  if (front.includes('mushroom')) {
    const g = `<g transform="translate(${f(c.cx - c.rx * 0.58)} ${f(top + 2)}) rotate(-12)">` +
      `<rect x="-2.2" y="-2" width="4.4" height="7.4" rx="2.2" fill="${c.belly}" stroke="${INK}" stroke-width="1.8"/>` +
      `<path d="M-8 0 C-8 -7 8 -7 8 0 Z" fill="${c.accent}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>` +
      circ(-3.2, -2.8, 1.3, c.belly, 0) + circ(2.2, -3.4, 1.6, c.belly, 0) + circ(4, -1.2, 1, c.belly, 0) + `</g>`;
    out += g;
  }
  if (front.includes('crystals')) {
    out += path(`M${f(c.cx + c.rx * 0.38)} ${f(top + 4)} L${f(c.cx + c.rx * 0.42)} ${f(top - 4.4)} L${f(c.cx + c.rx * 0.52)} ${f(top + 1.6)} Z`, lighter(c.accent, 0.2), 1.7) +
      path(`M${f(c.cx + c.rx * 0.56)} ${f(top + 4.4)} L${f(c.cx + c.rx * 0.7)} ${f(top - 1.2)} L${f(c.cx + c.rx * 0.74)} ${f(top + 3.4)} Z`, c.accent, 1.6) +
      circ(c.cx - c.rx * 0.52, top + 3.6, 2.1, lighter(c.accent, 0.3), 1.5);
  }
  if (front.includes('flames')) {
    out += `<g transform="translate(${f(c.cx - c.rx * 0.42)} ${f(top + 3)})">` +
      path('M0 2 C-5 -2 -2 -8 0 -11 C1 -7 5 -6 4 -2 C4 0 2 1 0 2 Z', '#ffb347', 1.8) +
      path('M0 1 C-2 -1 -1 -4 0 -6 C1 -4 2 -2 0 1 Z', '#ffe066', 0) + `</g>`;
  }
  if (front.includes('fin')) {
    out += path(`M${f(c.cx - 5)} ${f(top + 3)} Q${f(c.cx)} ${f(top - 8)} ${f(c.cx + 5)} ${f(top + 3)} Z`, c.accent, 1.9) +
      stroke(`M${f(c.cx - 2)} ${f(top + 1)} L${f(c.cx)} ${f(top - 3.4)}`, '#ffffff', 1.2, ' opacity=".7"');
  }
  if (extras.includes('halo')) {
    const hy = Math.max(5.5, top - 5);
    out += `<ellipse cx="${f(c.cx)}" cy="${f(hy)}" rx="9" ry="2.7" fill="none" stroke="${INK}" stroke-width="3.4" opacity=".4"/>` +
      `<ellipse cx="${f(c.cx)}" cy="${f(hy)}" rx="9" ry="2.7" fill="none" stroke="#ffd45e" stroke-width="2.2"/>` +
      star4(c.cx + 11, hy - 1, 2.2, '#fff3b0', 0.95);
  }
  if (extras.includes('gem')) {
    const gy = c.cy - c.ry * 0.42;
    out += path(`M${f(c.cx)} ${f(gy - 4)} L${f(c.cx + 3.4)} ${f(gy)} L${f(c.cx)} ${f(gy + 4.6)} L${f(c.cx - 3.4)} ${f(gy)} Z`, '#7bdff2', 1.6) +
      stroke(`M${f(c.cx - 1.8)} ${f(gy - 1.2)} L${f(c.cx)} ${f(gy - 2.2)}`, '#ffffff', 1.1, ' opacity=".8"');
  }
  if (extras.includes('shell')) {
    const sx = c.bodyCx + c.bodyRx - 1;
    const sy = c.bodyCy + c.bodyRy - 5;
    out += circ(sx, sy, 5, mixColor(c.belly, c.accent, 0.25), 1.9) +
      stroke(`M${f(sx + 2.6)} ${f(sy + 0.6)} a2.5 2.5 0 1 0 -2.2 -3`, INK, 1.3);
  }
  return out;
}

function maneSvg(c: ExtraCtx, accent: string): string {
  const col = mixColor(accent, '#ffe6a3', 0.25);
  return [
    [c.cx - c.rx * 0.85, c.cy - c.ry * 0.25, 5],
    [c.cx - c.rx * 0.7, c.cy - c.ry * 0.8, 5.2],
    [c.cx, c.cy - c.ry * 1.02, 5.4],
    [c.cx + c.rx * 0.7, c.cy - c.ry * 0.8, 5.2],
    [c.cx + c.rx * 0.85, c.cy - c.ry * 0.25, 5],
  ].map(([x, y, r]) => circ(x, y, r, col, 2)).join('');
}

// ------------------------------------------------------------------ tiny instrument charm

function charmSvg(kind: string, x: number, y: number, accRaw: string): string {
  if (kind === 'none') return '';
  const acc = accRaw || '#ffd166';
  const wrap = (inner: string, sc = 0.9) => `<g transform="translate(${f(x)} ${f(y)}) scale(${sc})">${inner}</g>`;
  const s1 = (d: string, w = 1.4) => stroke(d, INK, w);
  switch (kind) {
    case 'drum':
      return wrap(circ(0, 0, 4.3, acc, 1.6) + stroke('M-2.8 -2.4 L2.8 2.4 M2.8 -2.4 L-2.8 2.4', INK, 1.3) + circ(0, 0, 1.1, '#fff6e8', 0), 1);
    case 'xylophone':
      return wrap(path('M-5 2.4 L-3.4 -2 H3.4 L5 2.4 Z', acc, 1.5) + s1('M-2.4 -2 V1.6 M0 -2 V2 M2.4 -2 V1.6', 1.1));
    case 'horn':
      return wrap(path('M-4.4 2.2 C-4.4 -2.8 -0.8 -4 4 -3.2 L4 1 C1 0 -1 1.2 -1 3.2 Z', acc, 1.5) + circ(4, -1.1, 1.4, lighter(acc, 0.35), 1));
    case 'harp':
      return wrap(s1('M-3.4 4.4 V-4.2 C1.8 -4.2 4 -1.2 4 3.2', 2) + stroke('M-3.4 4.4 V-4.2 C1.8 -4.2 4 -1.2 4 3.2', acc, 1.2) + s1('M-1.4 4 V-2.6 M0.8 4 V-2.4 M2.8 3.6 V-1', 0.8));
    case 'flute':
      return wrap(`<g transform="rotate(-24)"><rect x="-5.2" y="-1.7" width="10.4" height="3.4" rx="1.7" fill="${acc}" stroke="${INK}" stroke-width="1.4"/><circle cx="-1.8" cy="0" r=".65" fill="${INK}"/><circle cx="1.2" cy="0" r=".65" fill="${INK}"/></g>`);
    case 'chime':
      return wrap(s1('M-4.4 -3 H4.4', 1.5) + s1('M-2.6 -2.6 V3 M0 -2.6 V4 M2.6 -2.6 V2', 1.2) + circ(-2.6, 3.4, 1.2, acc, 0.9) + circ(0, 4.4, 1.2, acc, 0.9) + circ(2.6, 2.4, 1.2, acc, 0.9));
    case 'keys':
      return wrap(`<rect x="-5.2" y="-3.2" width="10.4" height="6.4" rx="1.2" fill="#fff6e8" stroke="${INK}" stroke-width="1.5"/><rect x="-2.4" y="-3.2" width="1.5" height="3.4" fill="${INK}"/><rect x="0.4" y="-3.2" width="1.5" height="3.4" fill="${INK}"/>`);
    case 'maraca':
      return wrap(ell(0, -1.6, 3.1, 4, acc, 1.5) + s1('M0 2.2 V5', 2.4) + circ(-1, -2.5, 0.7, '#ffffff', 0) + circ(1.2, -1.2, 0.6, '#ffffff', 0));
    case 'bass':
      return wrap(circ(-2.6, 3, 1.9, acc, 1.3) + circ(2.6, 2, 1.9, acc, 1.3) + s1('M-0.7 3 V-4 M4.5 2 V-5 M-0.7 -4 H4.5', 1.5));
    case 'mask':
      return wrap(path('M-5 -1.6 C-3 -3 3 -3 5 -1.6 C5 1.6 2.6 3.4 0 3.4 C-2.6 3.4 -5 1.6 -5 -1.6 Z', acc, 1.5) + circ(-2.2, 0.4, 0.9, '#fff6e8', 0.8) + circ(2.2, 0.4, 0.9, '#fff6e8', 0.8));
    case 'conch':
      return wrap(path('M-4.2 1.8 C-4.4 -2.6 -0.6 -4.4 3.4 -3 C5.4 -2.2 5 1.8 2.6 3 C0.6 3.8 -2.2 3.4 -4.2 1.8 Z', acc, 1.5) + stroke('M2 -1.8 a1.8 1.8 0 1 0 -1.8 2.8', INK, 1));
    case 'bell':
      return wrap(path('M0 -4.6 C-3 -4.6 -4.2 -1.2 -4.2 1.8 H4.2 C4.2 -1.2 3 -4.6 0 -4.6 Z', acc, 1.5) + circ(0, 3.2, 1.5, acc, 1.2));
    case 'lute':
      return wrap(ell(0, 2, 3.5, 3.8, acc, 1.5) + s1('M0 0 V-5 M-1.4 -5 H1.4', 1.6) + stroke('M0 0 V3.4', '#fff6e8', 0.8));
    case 'pad':
      return wrap(`<rect x="-4.8" y="-3.2" width="9.6" height="6.4" rx="2" fill="${acc}" stroke="${INK}" stroke-width="1.5"/><circle cx="-2.4" cy="0" r="0.9" fill="#fff6e8"/><circle cx="0" cy="0" r="0.9" fill="#fff6e8"/><circle cx="2.4" cy="0" r="0.9" fill="#fff6e8"/>`);
    default:
      return '';
  }
}

// ------------------------------------------------------------------ body plans

type PlanResult = {
  back: string;
  body: string;
  head: string;
  face: string;
  ctx: ExtraCtx;
  earPlan: { cx: number; cy: number; rx: number; ry: number } | null;
  charm: [number, number];
};

function buildPlan(m: CreatureModelSpec, body: string, belly: string, accent: string, mouthKind: number, eyeScale: number, tailRight: boolean): PlanResult {
  const eye = m.eyeColor;
  const wingKind = m.features.wings ?? 'none';
  const tailKind = m.features.tail ?? 'none';
  const bellyFill = belly;
  const highlight = '#ffffff';
  let back = wingsSvg(wingKind, body, belly, accent);
  if (tailKind !== 'none') back = tailSvg(tailKind, body, belly, accent, tailRight) + back;

  if (m.bodyPlan === 'blob') {
    const cx = 32, cy = 34, rx = 16.5, ry = 15.5;
    const bodyShapes =
      ell(16, 35, 3.8, 5.2, body, 2.1, ` transform="rotate(-28 16 35)"`) +
      ell(48, 35, 3.8, 5.2, body, 2.1, ` transform="rotate(28 48 35)"`) +
      ell(23.5, 52.6, 5, 3.2, m.features.legs === 'hoof' ? darker(body, 0.3) : body, 2) +
      ell(40.5, 52.6, 5, 3.2, m.features.legs === 'hoof' ? darker(body, 0.3) : body, 2) +
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${body}" stroke="${INK}" stroke-width="2.2"/>` +
      ell(25.5, 23.2, 5, 3.2, highlight, 0, ' opacity=".25" transform="rotate(-24 25.5 23.2)"') +
      ell(cx, 42.6, 9, 7.1, bellyFill, 0);
    const ctx: ExtraCtx = { cx, cy, rx, ry, bodyCx: cx, bodyCy: cy + 4, bodyRx: rx, bodyRy: ry, body, belly, accent };
    return {
      back: extrasBack(m.features.extra ?? [], ctx) + backsMane(m.features.extra ?? [], ctx, accent) + back,
      body: bodyShapes + patternSvg(m.pattern, [[22, 24], [42, 23], [46, 40]], accent),
      head: '',
      face: eyesSvg(25.3, 38.7, 32.4, 3.6, eye, eyeScale) + mouthSvg(mouthKind, cx, 38.1) + blushSvg(20, 44, 37.4),
      ctx,
      earPlan: { cx, cy, rx, ry },
      charm: [cx, 43.6],
    };
  }

  if (m.bodyPlan === 'biped') {
    const cx = 32, hy = 24.6, hrx = 13, hry = 12.2;
    const bodyShapes =
      ell(26, 52.4, 4.6, 3.1, m.features.legs === 'hoof' ? darker(body, 0.3) : body, 2) +
      ell(38, 52.4, 4.6, 3.1, m.features.legs === 'hoof' ? darker(body, 0.3) : body, 2) +
      ell(18.8, 40.4, 3.5, 5.2, body, 2.1, ' transform="rotate(28 18.8 40.4)"') +
      ell(45.2, 40.4, 3.5, 5.2, body, 2.1, ' transform="rotate(-28 45.2 40.4)"') +
      ell(32, 41.8, 12, 11, body, 2.2) +
      ell(32, 43.2, 6.6, 7.2, bellyFill, 0) +
      ell(26.5, 35.2, 4, 2.5, highlight, 0, ' opacity=".22"');
    const headShapes =
      `<ellipse cx="${cx}" cy="${hy}" rx="${hrx}" ry="${hry}" fill="${body}" stroke="${INK}" stroke-width="2.2"/>` +
      ell(25.8, 15.4, 4.4, 2.8, highlight, 0, ' opacity=".25" transform="rotate(-24 25.8 15.4)"');
    const ctx: ExtraCtx = { cx, cy: hy, rx: hrx, ry: hry, bodyCx: 32, bodyCy: 42, bodyRx: 12, bodyRy: 11, body, belly, accent };
    const extras = m.features.extra ?? [];
    return {
      back: extrasBack(extras, ctx) + back,
      body: bodyShapes + patternSvg(m.pattern, [[20.6, 39.4], [43.4, 40.6], [38.5, 16.6]], accent),
      head: headShapes,
      face: eyesSvg(26, 38, 25.7, 3.5, eye, eyeScale) + mouthSvg(mouthKind, cx, 30.2) + blushSvg(20.8, 43.2, 29.5),
      ctx,
      earPlan: { cx, cy: hy, rx: hrx, ry: hry },
      charm: [32, 44.2],
    };
  }

  if (m.bodyPlan === 'quadruped') {
    const cx = 32, hy = 27.6, hrx = 12.6, hry = 12.4;
    const footColor = m.features.legs === 'hoof' ? darker(body, 0.3) : body;
    const bodyShapes =
      ell(21, 51.2, 4, 3, footColor, 2) + ell(27.8, 52.8, 4, 3, footColor, 2) +
      ell(36.2, 52.8, 4, 3, footColor, 2) + ell(43, 51.2, 4, 3, footColor, 2) +
      ell(32, 42.2, 15.5, 9.6, body, 2.2) +
      ell(32, 45.4, 9.2, 5.2, bellyFill, 0) +
      ell(23, 39.4, 4.4, 2.4, highlight, 0, ' opacity=".22" transform="rotate(-10 23 39.4)"');
    const headShapes =
      `<ellipse cx="${cx}" cy="${hy}" rx="${hrx}" ry="${hry}" fill="${body}" stroke="${INK}" stroke-width="2.2"/>` +
      ell(25.8, 17.8, 4.2, 2.6, highlight, 0, ' opacity=".25" transform="rotate(-24 25.8 17.8)"') +
      ell(32, 32.2, 5.4, 3.8, bellyFill, 1.6) +
      ell(32, 30.4, 2.1, 1.4, INK, 0);
    const ctx: ExtraCtx = { cx, cy: hy, rx: hrx, ry: hry, bodyCx: 32, bodyCy: 42.2, bodyRx: 15.5, bodyRy: 9.6, body, belly, accent };
    const extras = m.features.extra ?? [];
    return {
      back: extrasBack(extras, ctx) + back,
      body: bodyShapes + patternSvg(m.pattern, [[19.8, 41], [43.8, 40.2], [34, 17]], accent),
      head: headShapes,
      face: eyesSvg(25.9, 38.1, 26.2, 3.3, eye, eyeScale) +
        stroke('M29.4 34.2 q2.6 2 5.2 0', INK, 1.7) + blushSvg(20.9, 43.1, 30.8),
      ctx,
      earPlan: { cx, cy: hy, rx: hrx, ry: hry },
      charm: [32, 45.2],
    };
  }

  if (m.bodyPlan === 'bird') {
    const cx = 32, hy = 25.6, hrx = 11.8, hry = 11.4;
    const wingCol = mixColor(belly, accent, 0.2);
    const bodyShapes =
      stroke('M27.2 46.6 V52 M36.8 46.6 V52', INK, 3.2) + stroke('M27.2 46.6 V52 M36.8 46.6 V52', accent, 1.6) +
      ell(26.2, 52.4, 3.4, 1.8, accent, 1.8) + ell(37.8, 52.4, 3.4, 1.8, accent, 1.8) +
      ell(32, 38.2, 12.6, 11.2, body, 2.2) +
      ell(32, 40.4, 7.2, 7.4, bellyFill, 0) +
      ell(18.4, 37.2, 4.2, 7.4, wingCol, 2, ' transform="rotate(20 18.4 37.2)"') +
      ell(45.6, 37.2, 4.2, 7.4, wingCol, 2, ' transform="rotate(-20 45.6 37.2)"') +
      ell(24, 32.4, 4, 2.3, highlight, 0, ' opacity=".22"');
    const headShapes =
      `<ellipse cx="${cx}" cy="${hy}" rx="${hrx}" ry="${hry}" fill="${body}" stroke="${INK}" stroke-width="2.2"/>` +
      ell(25.8, 16.8, 4, 2.5, highlight, 0, ' opacity=".25" transform="rotate(-24 25.8 16.8)"');
    const ctx: ExtraCtx = { cx, cy: hy, rx: hrx, ry: hry, bodyCx: 32, bodyCy: 38.2, bodyRx: 12.6, bodyRy: 11.2, body, belly, accent };
    const extras = m.features.extra ?? [];
    return {
      back: extrasBack(extras, ctx) + back,
      body: bodyShapes + patternSvg(m.pattern, [[21, 38], [43, 38], [28, 17]], accent),
      head: headShapes,
      face: eyesSvg(26.1, 37.9, 25.2, 3.3, eye, eyeScale) +
        path('M28.4 28.6 H35.6 L32 34.2 Z', accent, 1.9) + stroke('M31.9 29.2 V33.4', INK, 1, ' opacity=".45"') +
        blushSvg(21.2, 42.8, 29.4),
      ctx,
      earPlan: { cx, cy: hy, rx: hrx, ry: hry },
      charm: [32, 41.4],
    };
  }

  if (m.bodyPlan === 'floating') {
    const cx = 32, cy = 31.2, rx = 15.6, ry = 14.6;
    const bodyShapes =
      ell(15.6, 32.4, 3.6, 5, body, 2, ' transform="rotate(-25 15.6 32.4)"') +
      ell(48.4, 32.4, 3.6, 5, body, 2, ' transform="rotate(25 48.4 32.4)"') +
      path(`M32 15.8 C42.4 15.8 48.4 22.2 48.4 31.2 C48.4 38.4 45.6 42.8 43.2 46 C41.8 48.6 38.2 48.2 37.2 45.6 C36.2 48.8 33.8 49.8 32 46.8 C30.2 49.8 27.8 48.8 26.8 45.6 C25.8 48.2 22.2 48.6 20.8 46 C18.4 42.8 15.6 38.4 15.6 31.2 C15.6 22.2 21.6 15.8 32 15.8 Z`, body, 2.2) +
      ell(25, 21, 4.8, 3, highlight, 0, ' opacity=".25" transform="rotate(-24 25 21)"') +
      ell(32, 40.2, 8, 6.4, bellyFill, 0);
    const ctx: ExtraCtx = { cx, cy, rx, ry, bodyCx: 32, bodyCy: 32, bodyRx: 15.6, bodyRy: 14.6, body, belly, accent };
    return {
      back: extrasBack(m.features.extra ?? [], ctx) + backsMane(m.features.extra ?? [], ctx, accent) + back,
      body: bodyShapes + patternSvg(m.pattern, [[21, 25], [43, 24.6], [44.2, 42]], accent),
      head: '',
      face: eyesSvg(25.6, 38.4, 30.4, 3.6, eye, eyeScale) + mouthSvg(mouthKind, cx, 36.2) + blushSvg(20.2, 43.8, 34.6),
      ctx,
      earPlan: { cx, cy, rx, ry },
      charm: [32, 41.6],
    };
  }

  if (m.bodyPlan === 'insectoid') {
    const cx = 32, hy = 25.8, hrx = 10.6, hry = 10.2;
    const wingCol = mixColor(accent, '#e8fbff', 0.4);
    const bodyShapes =
      stroke('M23.6 46.6 L18 50 M23.8 49.2 L19.6 52.6 M40.4 46.6 L46 50 M40.2 49.2 L44.4 52.6', INK, 3.8) +
      stroke('M23.6 46.6 L18 50 M23.8 49.2 L19.6 52.6 M40.4 46.6 L46 50 M40.2 49.2 L44.4 52.6', body, 2) +
      ell(17.2, 31.6, 5.6, 8.8, wingCol, 1.8, ' opacity=".78" transform="rotate(24 17.2 31.6)"') +
      ell(46.8, 31.6, 5.6, 8.8, wingCol, 1.8, ' opacity=".78" transform="rotate(-24 46.8 31.6)"') +
      ell(32, 42, 9.6, 9.2, body, 2.2) +
      ell(32, 42.4, 5.2, 5.8, bellyFill, 0) +
      ell(27, 38, 3, 1.9, highlight, 0, ' opacity=".22"');
    const headShapes =
      `<ellipse cx="${cx}" cy="${hy}" rx="${hrx}" ry="${hry}" fill="${body}" stroke="${INK}" stroke-width="2.2"/>` +
      ell(28, 18.6, 3.4, 2, highlight, 0, ' opacity=".25" transform="rotate(-24 28 18.6)"');
    const ctx: ExtraCtx = { cx, cy: hy, rx: hrx, ry: hry, bodyCx: 32, bodyCy: 42, bodyRx: 9.6, bodyRy: 9.2, body, belly, accent };
    return {
      back: extrasBack(m.features.extra ?? [], ctx) + back,
      body: bodyShapes + patternSvg(m.pattern, [[25.6, 40], [38.6, 40.6], [27.8, 18.4]], accent),
      head: headShapes,
      face: eyesSvg(26.5, 37.5, 26, 3.4, eye, eyeScale) + mouthSvg(mouthKind, cx, 30.8) + blushSvg(22.6, 41.4, 29.8),
      ctx,
      earPlan: { cx, cy: hy, rx: hrx, ry: hry },
      charm: [32, 42.8],
    };
  }

  if (m.bodyPlan === 'crab') {
    const cx = 32, cy = 37, rx = 17.6, ry = 12.2;
    const bodyShapes =
      stroke('M18 48.6 L13.6 51 M20.6 50.4 L17 53.4 M45.4 50.4 L49 53.4 M46 48.6 L50.4 51', INK, 3.4) +
      stroke('M18 48.6 L13.6 51 M20.6 50.4 L17 53.4 M45.4 50.4 L49 53.4 M46 48.6 L50.4 51', body, 1.8) +
      stroke('M17.2 38.4 L10.6 38.8', INK, 5.2) + stroke('M17.2 38.4 L10.6 38.8', body, 2.8) +
      ell(8.2, 36.4, 4.4, 6, body, 2.1, ' transform="rotate(-24 8.2 36.4)"') + path('M4 33.8 L10 36.2 L7.2 38 Z', lighter(belly, 0.1), 1.6) +
      stroke('M46.8 38.4 L53.4 38.8', INK, 5.2) + stroke('M46.8 38.4 L53.4 38.8', body, 2.8) +
      ell(55.8, 36.4, 4.4, 6, body, 2.1, ' transform="rotate(24 55.8 36.4)"') + path('M60 33.8 L54 36.2 L56.8 38 Z', lighter(belly, 0.1), 1.6) +
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${body}" stroke="${INK}" stroke-width="2.2"/>` +
      ell(32, 40.8, 10.8, 6.8, bellyFill, 0) +
      ell(23, 31.4, 4.6, 2.6, highlight, 0, ' opacity=".24" transform="rotate(-16 23 31.4)"') +
      stroke('M25 27.6 Q24 22.4 22.8 19.8', INK, 4.6) + stroke('M25 27.6 Q24 22.4 22.8 19.8', body, 2.4) +
      stroke('M39 27.6 Q40 22.4 41.2 19.8', INK, 4.6) + stroke('M39 27.6 Q40 22.4 41.2 19.8', body, 2.4) +
      sparkleEyesSvg(22.4, 18.2, 5.1, eye) + sparkleEyesSvg(41.6, 18.2, 5.1, eye);
    const ctx: ExtraCtx = { cx, cy, rx, ry, bodyCx: 32, bodyCy: 38, bodyRx: 17.6, bodyRy: 12.2, body, belly, accent };
    return {
      back: extrasBack(m.features.extra ?? [], ctx) + back,
      body: bodyShapes + patternSvg(m.pattern, [[17.6, 33.4], [46.6, 33.8], [31.4, 28.6]], accent),
      head: '',
      face: mouthSvg(mouthKind, cx, 35.6) + blushSvg(18.8, 45.2, 35.4),
      ctx,
      earPlan: null,
      charm: [32, 40.4],
    };
  }

  // serpent
  {
    const cx = 32, hy = 23.2, hrx = 11.8, hry = 11;
    const bodyShapes =
      ell(32, 51, 17.4, 7, body, 2.2) +
      ell(32, 51.4, 11, 3.8, bellyFill, 0) +
      stroke('M20 51.8 C24 48.8 40 48.8 44 51.8', INK, 1.4, ' opacity=".4"') +
      stroke('M29.6 46.6 C29.6 39 34.4 38 34.4 31.8 C34.4 28 33.2 25.6 32 24.4 C30.8 25.6 29.6 28 29.6 31.8 C29.6 38 34.4 39 34.4 46.6', INK, 12.4) +
      stroke('M29.6 46.6 C29.6 39 34.4 38 34.4 31.8 C34.4 28 33.2 25.6 32 24.4 C30.8 25.6 29.6 28 29.6 31.8 C29.6 38 34.4 39 34.4 46.6', body, 8.4) +
      stroke('M32 45.2 C32 39.6 31.6 38.8 31.8 32.4', lighter(belly, 0.05), 3.2, ' opacity=".85"');
    const headShapes =
      `<ellipse cx="${cx}" cy="${hy}" rx="${hrx}" ry="${hry}" fill="${body}" stroke="${INK}" stroke-width="2.2"/>` +
      ell(26, 16.4, 3.8, 2.4, highlight, 0, ' opacity=".25" transform="rotate(-24 26 16.4)"') +
      ell(32, 28.2, 4.8, 3, bellyFill, 1.5);
    const ctx: ExtraCtx = { cx, cy: hy, rx: hrx, ry: hry, bodyCx: 32, bodyCy: 40, bodyRx: 11.6, bodyRy: 13, body, belly, accent };
    return {
      back: extrasBack(m.features.extra ?? [], ctx) + back,
      body: bodyShapes + patternSvg(m.pattern, [[22, 49.4], [42, 49.6], [27.4, 16.4]], accent),
      head: headShapes,
      face: eyesSvg(26.6, 37.4, 22.6, 3.4, eye, eyeScale) + mouthSvg(mouthKind, cx, 27.2) + blushSvg(22.6, 41.4, 26.4),
      ctx,
      earPlan: { cx, cy: hy, rx: hrx, ry: hry },
      charm: [32, 51.2],
    };
  }
}

function backsMane(extras: string[], c: ExtraCtx, accent: string): string {
  return extras.includes('mane') ? maneSvg(c, accent) : '';
}

/** Draw a cute portrait SVG for one species (optional skin recolours). */
export function creaturePortrait(speciesId: string, skinId?: string): string {
  const def = CREATURES[speciesId];
  if (!def) return '';
  const skin = skinId ? def.skins?.find((s) => s.id === skinId) : undefined;
  const m = def.model;
  const body = skin?.bodyColor ?? m.bodyColor;
  const belly = skin?.bellyColor ?? m.bellyColor;
  const accent = skin?.accentColor ?? m.accentColor;
    const r = rng(hashStr(`${speciesId}:portrait`));
  r();
  const eyeScale = 0.94 + r() * 0.16;
  const mouthKind = Math.floor(r() * 3);
  const tailRight = r() < 0.5;
  const plan = buildPlan(m, body, belly, accent, mouthKind, eyeScale, tailRight);
  const extras = m.features.extra ?? [];
  const ears = m.bodyPlan === 'crab' ? '' : earsSvg(m.features.ears ?? 'none', plan.earPlan!.cx, plan.earPlan!.cy, plan.earPlan!.rx, plan.earPlan!.ry, body, belly, accent);
  const horns = m.bodyPlan === 'crab' ? '' : hornsSvg(m.features.horns ?? 'none', plan.earPlan!.cx, plan.earPlan!.cy, plan.earPlan!.rx, plan.earPlan!.ry, accent);
  const noEars = (m.features.ears ?? 'none') === 'none' && (m.features.horns ?? 'none') === 'none';
  const isBirdNoTuft = m.bodyPlan === 'bird' && (m.features.ears ?? 'none') === 'none';
  const fluff = m.bodyPlan !== 'crab' && (noEars || isBirdNoTuft) && plan.earPlan
    ? fluffSvg(plan.earPlan.cx, plan.earPlan.cy, plan.earPlan.rx, plan.earPlan.ry, body)
    : '';
  const frontExtras = extrasFront(extras, plan.ctx);
  const charm = charmSvg(m.instrument, plan.charm[0], plan.charm[1], m.accessoryColor ?? '#ffd166');
  const shadow = m.bodyPlan === 'floating'
    ? ell(32, 56.6, 10, 2.4, '#1b1438', 0, ' opacity=".2"')
    : ell(32, 56.6, 15.5, 2.8, '#1b1438', 0, ' opacity=".22"');
  const mane = extras.includes('mane') ? maneSvg(plan.ctx, accent) : '';
  if (plan.head) {
    // Separate head: mane and ears sit behind the head, fluff sits in front of the crown.
    return `<svg class="cport" viewBox="0 0 64 64" aria-hidden="true" focusable="false">` +
      `${plan.back}${shadow}${plan.body}${mane}${ears}${horns}${plan.head}${fluff}${plan.face}${frontExtras}${charm}</svg>`;
  }
  return `<svg class="cport" viewBox="0 0 64 64" aria-hidden="true" focusable="false">` +
    `${plan.back}${shadow}${mane}${ears}${horns}${plan.body}${fluff}${plan.face}${frontExtras}${charm}</svg>`;
}
