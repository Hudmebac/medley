// Draws the Helios: Medley app icon in code (no image files) and writes
// build/icon.png (256 px) and build/icon.ico (256, 128, 64, 48, 32, 16 px).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'build');

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const clamp01 = (x) => clamp(x, 0, 1);
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const blend = (a, b, t) => {
  const k = clamp01(t);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};

function sdRoundBox(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const t = clamp01((pax * bax + pay * bay) / (bax * bax + bay * bay));
  return Math.hypot(pax - bax * t, pay - bay * t);
}

function inPoly(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function star(px, py, cx, cy, r) {
  const dx = Math.abs(px - cx);
  const dy = Math.abs(py - cy);
  return dx / r + dy / (r * 0.3) <= 1 || dx / (r * 0.3) + dy / r <= 1;
}

const INK = hex('#2a2038');
const FLAG = [
  [130.5, 72],
  [173, 87],
  [168, 102],
  [156, 127],
  [153.5, 100],
  [130.5, 93],
];

// Colour of one point in the 256 x 256 design space. Alpha is 0 or 1;
// anti-aliasing comes from supersampling.
function colorAt(x, y) {
  const tile = sdRoundBox(x, y, 128, 128, 120, 120, 54);
  if (tile > 0) return [0, 0, 0, 0];

  // Deep violet rounded tile with a soft sheen and a light rim.
  let c = blend(hex('#3a2c92'), hex('#141033'), clamp01(y / 256));
  const sheen = clamp01(1 - Math.hypot(x - 66, y - 34) / 220);
  c = blend(c, hex('#9a86ff'), sheen * 0.35);
  if (-tile < 4) c = blend(c, hex('#ffffff'), 0.22 * (1 + tile / 4));

  // Sun seal: concentric warm gradient with an ink outline.
  const sx = 128;
  const sy = 118;
  const sr = 80;
  const sd = Math.hypot(x - sx, y - sy);
  if (sd <= sr) {
    const t = sd / sr;
    if (t < 0.42) c = blend(hex('#fffbe8'), hex('#ffd166'), t / 0.42);
    else if (t < 0.74) c = blend(hex('#ffd166'), hex('#ffb347'), (t - 0.42) / 0.32);
    else c = blend(hex('#ffb347'), hex('#ff7a90'), (t - 0.74) / 0.26);
    if (sd > sr - 4.5) c = INK;
  }

  // Eighth note in ink, the icon of every creature's voice.
  const hx = 112;
  const hy = 158;
  const ang = -0.34;
  const dx = x - hx;
  const dy = y - hy;
  const xr = dx * Math.cos(ang) + dy * Math.sin(ang);
  const yr = -dx * Math.sin(ang) + dy * Math.cos(ang);
  const head = (xr / 22) ** 2 + (yr / 16.5) ** 2 <= 1;
  const stem = sdSegment(x, y, 130.5, 150, 130.5, 78) <= 6;
  if (head || stem || inPoly(x, y, FLAG)) c = INK;

  // Sparkles outside the sun.
  if (star(x, y, 202, 58, 13) || star(x, y, 56, 198, 9)) c = hex('#fff1c9');
  else if (Math.hypot(x - 208, y - 202) <= 5) c = hex('#ff9fc8');
  else if (Math.hypot(x - 40, y - 54) <= 3.5) c = hex('#9fe8ff');

  return [c[0], c[1], c[2], 1];
}

function render(size) {
  const out = Buffer.alloc(size * size * 4);
  const ss = 4;
  const n = ss * ss;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const x = ((px + (sx + 0.5) / ss) / size) * 256;
          const y = ((py + (sy + 0.5) / ss) / size) * 256;
          const [cr, cg, cb, ca] = colorAt(x, y);
          r += cr * ca;
          g += cg * ca;
          b += cb * ca;
          a += ca;
        }
      }
      const o = (py * size + px) * 4;
      if (a > 0) {
        out[o] = Math.round(r / a);
        out[o + 1] = Math.round(g / a);
        out[o + 2] = Math.round(b / a);
        out[o + 3] = Math.round((a / n) * 255);
      }
    }
  }
  return out;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const name = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])), 0);
  return Buffer.concat([len, name, data, crc]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function encodeIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries = Buffer.alloc(16 * images.length);
  let offset = 6 + 16 * images.length;
  images.forEach((img, i) => {
    const e = i * 16;
    entries.writeUInt8(img.size >= 256 ? 0 : img.size, e);
    entries.writeUInt8(img.size >= 256 ? 0 : img.size, e + 1);
    entries.writeUInt8(0, e + 2);
    entries.writeUInt8(0, e + 3);
    entries.writeUInt16LE(1, e + 4);
    entries.writeUInt16LE(32, e + 6);
    entries.writeUInt32LE(img.data.length, e + 8);
    entries.writeUInt32LE(offset, e + 12);
    offset += img.data.length;
  });
  return Buffer.concat([header, entries, ...images.map((img) => img.data)]);
}

function makeIcon() {
  fs.mkdirSync(outDir, { recursive: true });
  const sizes = [256, 128, 64, 48, 32, 16];
  const images = sizes.map((size) => ({ size, data: encodePng(size, size, render(size)) }));
  const icoPath = path.join(outDir, 'icon.ico');
  const pngPath = path.join(outDir, 'icon.png');
  fs.writeFileSync(icoPath, encodeIco(images));
  fs.writeFileSync(pngPath, images[0].data);
  return { icoPath, pngPath };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { icoPath, pngPath } = makeIcon();
  console.log(`Wrote ${path.relative(root, icoPath)} and ${path.relative(root, pngPath)}`);
}

export { makeIcon };
