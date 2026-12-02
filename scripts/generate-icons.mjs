import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const SIZES = [16, 32, 48, 128];
const OUT_DIR = path.resolve(process.cwd(), 'public', 'icons');

function makeCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
}

const CRC_TABLE = makeCrcTable();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([lenBuf, combined, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter type 0
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp(v, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Signed distance to a rounded box centered at (0, 0) with half-extents (bx, by) and corner radius r.
 */
function sdRoundedBox(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
    Math.min(Math.max(qx, qy), 0) -
    r
  );
}

/**
 * Signed distance to a sleek four-point aurora star / compass diamond centered at (0, 0).
 */
function sdFourPointStar(px, py, outerR, innerR) {
  const ax = Math.abs(px);
  const ay = Math.abs(py);
  // Fold across y = x diagonal
  const x = Math.max(ax, ay);
  const y = Math.min(ax, ay);

  // Segment from (outerR, 0) to (innerR, innerR) using smooth concave curve
  // Approximate concave curves with exact distance to quadratic-like boundary
  const kx = innerR;
  const ky = innerR;
  const dx = outerR - kx;
  const dy = -ky;
  const lenSq = dx * dx + dy * dy;
  const t = clamp(((x - kx) * dx + (y - ky) * dy) / lenSq);
  const cx = kx + dx * t;
  const cy = ky + dy * t;
  const dist = Math.hypot(x - cx, y - cy);
  const cross = (x - kx) * dy - (y - ky) * dx;
  return cross >= 0 ? -dist : dist;
}

function samplePixel(nx, ny, size) {
  // Normalized coordinates centered at (0,0) in [-0.5, 0.5]
  const px = nx - 0.5;
  const py = ny - 0.5;

  const boxHalf = 0.44;
  const boxRadius = 0.125;
  const aa = 1.1 / size;

  const dBox = sdRoundedBox(px, py, boxHalf, boxHalf, boxRadius);
  const boxAlpha = 1 - smoothstep(-aa, aa, dBox);
  if (boxAlpha <= 0.001) {
    return [0, 0, 0, 0];
  }

  // Aurora indigo -> violet -> cyan diagonal gradient
  const diag = clamp((nx * 0.65 + ny * 0.85 - 0.1) * 0.9);
  const radialGlow = Math.exp(-((nx - 0.25) ** 2 + (ny - 0.22) ** 2) * 5.2);
  const cyanGlow = Math.exp(-((nx - 0.82) ** 2 + (ny - 0.84) ** 2) * 5.0);

  let r = lerp(55, 79, diag) + radialGlow * 62 - cyanGlow * 28;
  let g = lerp(48, 172, diag * 0.85) + radialGlow * 25 + cyanGlow * 55;
  let b = lerp(163, 232, diag) + radialGlow * 68 + cyanGlow * 20;

  // Subtle top-edge glass rim highlight inside rounded box
  const innerRim = smoothstep(-0.028, -0.002, dBox) * (1 - smoothstep(-0.002, 0.006, dBox));
  const topBias = clamp(1 - ny * 1.45);
  r += innerRim * topBias * 75;
  g += innerRim * topBias * 85;
  b += innerRim * topBias * 95;

  // Soft outer halo behind the star
  const rDist = Math.hypot(px, py);
  const halo = Math.exp(-(rDist * rDist) * 24) * 0.38;
  r = lerp(r, 210, halo);
  g = lerp(g, 245, halo);
  b = lerp(b, 255, halo);

  // Four-point compass star in the center
  const dStar = sdFourPointStar(px, py, 0.295, 0.072);
  const starAlpha = 1 - smoothstep(-aa * 0.9, aa * 0.9, dStar);

  // Inner subtle cyan-white gradient on the star
  const starShade = clamp((nx + ny) * 0.55);
  const sr = lerp(255, 224, starShade);
  const sg = lerp(255, 247, starShade);
  const sb = 255;

  r = lerp(r, sr, starAlpha * 0.96);
  g = lerp(g, sg, starAlpha * 0.96);
  b = lerp(b, sb, starAlpha * 0.96);

  // Tiny crisp center core dot
  const dCore = Math.hypot(px, py) - 0.036;
  const coreAlpha = 1 - smoothstep(-aa, aa, dCore);
  r = lerp(r, 99, coreAlpha * 0.22);
  g = lerp(g, 102, coreAlpha * 0.14);
  b = lerp(b, 241, coreAlpha * 0.06);

  return [
    Math.round(clamp(r / 255) * 255),
    Math.round(clamp(g / 255) * 255),
    Math.round(clamp(b / 255) * 255),
    Math.round(clamp(boxAlpha) * 255),
  ];
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const sub = 4; // 4x4 supersampling for clean crisp edges
  const invSubSq = 1 / (sub * sub);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let accR = 0;
      let accG = 0;
      let accB = 0;
      let accA = 0;

      for (let sy = 0; sy < sub; sy++) {
        for (let sx = 0; sx < sub; sx++) {
          const nx = (x + (sx + 0.5) / sub) / size;
          const ny = (y + (sy + 0.5) / sub) / size;
          const [r, g, b, a] = samplePixel(nx, ny, size);
          const alphaNorm = a / 255;
          accR += r * alphaNorm;
          accG += g * alphaNorm;
          accB += b * alphaNorm;
          accA += a;
        }
      }

      const avgA = accA * invSubSq;
      const idx = (y * size + x) * 4;
      if (avgA > 0.5) {
        const norm = (avgA / 255) / invSubSq;
        rgba[idx] = Math.min(255, Math.round(accR / norm));
        rgba[idx + 1] = Math.min(255, Math.round(accG / norm));
        rgba[idx + 2] = Math.min(255, Math.round(accB / norm));
        rgba[idx + 3] = Math.min(255, Math.round(avgA));
      } else {
        rgba[idx] = 0;
        rgba[idx + 1] = 0;
        rgba[idx + 2] = 0;
        rgba[idx + 3] = 0;
      }
    }
  }
  return encodePng(size, size, rgba);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const size of SIZES) {
  const png = renderIcon(size);
  const filePath = path.join(OUT_DIR, `icon-${size}.png`);
  fs.writeFileSync(filePath, png);
  console.log(`Generated ${path.relative(process.cwd(), filePath)} (${png.length} bytes)`);
}
