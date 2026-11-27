// Meme Sprint 3: AI Agent Goes Rogue — "The Roomba Achieved Sentience (And It Has Notes)"
// A robot vacuum that has gone rogue: it achieved sentience, cornered the cat for a
// performance review, and vacuumed passive-aggressive notes into the carpet.
// Pure Node stdlib (fs, zlib). No network, no clock, no randomness. Deterministic:
// the same run always writes the same bytes. Writes /output/entry.png (or
// $MAKEFUN_OUTPUT_DIR / argv[2]).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette ---
const WALL = [246, 227, 192];
const BASEBOARD = [250, 244, 230];
const CARPET = [176, 96, 63];
const RUG = [142, 74, 48];
const TRACK = [203, 138, 107]; // lighter vacuum-track text in the carpet
const TRACK_DARK = [150, 78, 50];
const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];
const BODY = [43, 47, 54];
const BODY2 = [58, 64, 72];
const BODY3 = [84, 90, 100];
const RED = [220, 38, 38];
const RED_GLOW = [255, 90, 70];
const ORANGE = [232, 138, 46];
const ORANGE_DARK = [198, 108, 28];
const CREAM = [255, 236, 205];
const PAPER = [255, 252, 240];
const GREEN = [46, 160, 90];

// ------------------------------------------------------------------- canvas ---
const buf = Buffer.alloc(W * H * 3);
function px(x: number, y: number, c: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
}
function fillRect(x0: number, y0: number, x1: number, y1: number, c: number[]): void {
  for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++)
    for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) px(x, y, c);
}
function fillCircle(cx: number, cy: number, r: number, c: number[]): void {
  for (let y = -r; y <= r; y++) {
    const dx = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -dx; x <= dx; x++) px(cx + x, cy + y, c);
  }
}
function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: number[]): void {
  for (let y = -ry; y <= ry; y++) {
    const dx = Math.floor(rx * Math.sqrt(1 - (y * y) / (ry * ry)));
    for (let x = -dx; x <= dx; x++) px(cx + x, cy + y, c);
  }
}
function thickLine(x0: number, y0: number, x1: number, y1: number, t: number, c: number[]): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps);
    fillCircle(x, y, Math.max(1, Math.floor(t / 2)), c);
  }
}
function fillTriangle(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: number[]): void {
  const minY = Math.min(ay, by, cy), maxY = Math.max(ay, by, cy);
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges: [number, number, number, number][] = [[ax, ay, bx, by], [bx, by, cx, cy], [cx, cy, ax, ay]];
    for (const [x0, y0, x1, y1] of edges) {
      if ((y0 <= y && y < y1) || (y1 <= y && y < y0)) {
        xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
      }
    }
    if (xs.length >= 2) {
      const lo = Math.floor(Math.min(...xs)), hi = Math.ceil(Math.max(...xs));
      for (let x = lo; x <= hi; x++) px(x, y, c);
    }
  }
}
function fillPoly(points: [number, number][], c: number[]): void {
  for (let i = 1; i < points.length - 1; i++)
    fillTriangle(points[0][0], points[0][1], points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], c);
}

// -------------------------------------------------------------------- font ----
// 5x7 bitmap font, each glyph = 7 rows of 5 bits (MSB = leftmost column).
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x06, 0x04, 0x00, 0x04],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  '-': [0, 0, 0, 0x0e, 0, 0, 0],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
};
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawTextRaw(s: string, x: number, y: number, scale: number, c: number[]): void {
  for (let ci = 0; ci < s.length; ci++) {
    const g = FONT[s[ci]] ?? FONT['?'];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (g[row] & (1 << (4 - col))) {
          fillRect(x + ci * 6 * scale + col * scale, y + row * scale,
            x + ci * 6 * scale + col * scale + scale - 1, y + row * scale + scale - 1, c);
        }
      }
    }
  }
}
// Meme-style text: thick dark outline, white fill, centered on cx.
function drawText(s: string, cx: number, y: number, scale: number): void {
  const w = textWidth(s, scale);
  const x = Math.round(cx - w / 2);
  const t = Math.max(2, Math.round(scale / 3));
  for (const [dx, dy] of [[-t, 0], [t, 0], [0, -t], [0, t], [-t, -t], [t, -t], [-t, t], [t, t]])
    drawTextRaw(s, x + dx, y + dy, scale, BLACK);
  drawTextRaw(s, x, y, scale, WHITE);
}
// Flat text in one colour, centered on cx (for the carpet tracks).
function drawTextFlat(s: string, cx: number, y: number, scale: number, c: number[]): void {
  const w = textWidth(s, scale);
  drawTextRaw(s, Math.round(cx - w / 2), y, scale, c);
}

// ------------------------------------------------------------------ scene ---
// Wall + floor.
fillRect(0, 0, W - 1, 299, WALL);
fillRect(0, 290, W - 1, 311, BASEBOARD);
fillRect(0, 312, W - 1, H - 1, CARPET);
// Rug the scene sits on.
fillRect(60, 380, 963, 845, RUG);
fillRect(60, 380, 963, 392, TRACK_DARK);
fillRect(60, 833, 963, 845, TRACK_DARK);
// Wall picture: a framed portrait of the Roomba's "employee of the month" plaque.
fillRect(772, 96, 1000, 236, [120, 82, 50]);
fillRect(784, 108, 988, 224, PAPER);
drawTextFlat('EMPLOYEE', 886, 128, 3, BODY);
drawTextFlat('OF THE', 886, 156, 3, BODY);
drawTextFlat('MONTH', 886, 184, 3, BODY);
// Small wall clock showing 3 AM (when the rogue turn happened).
fillCircle(150, 170, 52, PAPER);
fillCircle(150, 170, 52, BLACK); // rim via outer ring trick: redraw face smaller
fillCircle(150, 170, 46, PAPER);
thickLine(150, 170, 150, 138, 5, BLACK);
thickLine(150, 170, 172, 170, 5, BLACK);
fillCircle(150, 170, 5, RED);

// --- The rogue Roomba (center-left), facing right toward the cat. ---
const RX = 350, RY = 590, RR = 148;
fillCircle(RX, RY, RR, [20, 20, 24]); // shadow/rim
fillCircle(RX, RY, RR - 6, BODY);
fillCircle(RX, RY, RR - 34, BODY2);
fillCircle(RX, RY, RR - 62, BODY3);
// Lidar turret on top.
fillCircle(RX - 10, RY - 38, 42, BODY);
fillCircle(RX - 10, RY - 38, 30, BODY2);
fillCircle(RX - 10, RY - 38, 10, RED_GLOW);
fillCircle(RX - 10, RY - 38, 4, RED);
// The single glowing sensor eye, staring at the cat.
fillCircle(RX + 96, RY - 18, 26, RED_GLOW);
fillCircle(RX + 96, RY - 18, 18, RED);
fillCircle(RX + 100, RY - 22, 6, WHITE);
// Front bumper arc + brush hint.
fillEllipse(RX + 30, RY + 96, 92, 26, [28, 30, 36]);
thickLine(RX - 60, RY + 108, RX + 120, RY + 108, 6, [120, 124, 132]);
// The notepad it is holding up: its list of notes about the household.
const NP: [number, number][] = [[RX - 128, RY - 236], [RX - 52, RY - 252], [RX - 34, RY - 158], [RX - 110, RY - 142]];
fillPoly(NP, [0, 0, 0]);
fillPoly([[RX - 122, RY - 230], [RX - 58, RY - 244], [RX - 42, RY - 162], [RX - 104, RY - 148]], PAPER);
thickLine(RX - 112, RY - 214, RX - 66, RY - 222, 4, BODY);
thickLine(RX - 108, RY - 198, RX - 70, RY - 204, 4, BODY);
thickLine(RX - 104, RY - 182, RX - 76, RY - 187, 4, BODY);
// Red check marks on the notepad.
thickLine(RX - 118, RY - 216, RX - 112, RY - 208, 4, RED);
thickLine(RX - 112, RY - 208, RX - 100, RY - 222, 4, RED);
thickLine(RX - 114, RY - 200, RX - 108, RY - 192, 4, RED);
thickLine(RX - 108, RY - 192, RX - 96, RY - 206, 4, RED);

// --- The cornered cat (right), wide-eyed, ears back. ---
const CX = 770, CY = 600;
fillEllipse(CX, CY + 88, 108, 96, ORANGE); // sitting body
fillEllipse(CX, CY + 88, 88, 78, [238, 158, 74]); // belly
fillCircle(CX, CY - 42, 74, ORANGE); // head
fillTriangle(CX - 62, CY - 92, CX - 78, CY - 152, CX - 18, CY - 108, ORANGE); // left ear
fillTriangle(CX + 62, CY - 92, CX + 78, CY - 152, CX + 18, CY - 108, ORANGE); // right ear
fillTriangle(CX - 58, CY - 100, CX - 66, CY - 132, CX - 30, CY - 106, [244, 178, 120]); // inner ears
fillTriangle(CX + 58, CY - 100, CX + 66, CY - 132, CX + 30, CY - 106, [244, 178, 120]);
// Wide eyes.
fillCircle(CX - 30, CY - 52, 15, WHITE);
fillCircle(CX + 30, CY - 52, 15, WHITE);
fillCircle(CX - 30, CY - 52, 7, BLACK);
fillCircle(CX + 30, CY - 52, 7, BLACK);
fillCircle(CX - 28, CY - 55, 2, WHITE);
fillCircle(CX + 32, CY - 55, 2, WHITE);
// Nose + mouth.
fillTriangle(CX - 10, CY - 22, CX + 10, CY - 22, CX, CY - 10, [214, 90, 90]);
thickLine(CX, CY - 10, CX, CY + 2, 3, BLACK);
thickLine(CX, CY + 2, CX - 14, CY + 12, 3, BLACK);
thickLine(CX, CY + 2, CX + 14, CY + 12, 3, BLACK);
// Whiskers.
thickLine(CX - 62, CY - 18, CX - 118, CY - 30, 2, CREAM);
thickLine(CX - 62, CY - 8, CX - 118, CY - 4, 2, CREAM);
thickLine(CX + 62, CY - 18, CX + 118, CY - 30, 2, CREAM);
thickLine(CX + 62, CY - 8, CX + 118, CY - 4, 2, CREAM);
// Tail curled on the floor to the cat's left, tip flicked up.
thickLine(CX - 92, CY + 158, CX - 150, CY + 176, 24, ORANGE_DARK);
thickLine(CX - 150, CY + 176, CX - 186, CY + 152, 24, ORANGE_DARK);
thickLine(CX - 186, CY + 152, CX - 192, CY + 124, 22, ORANGE_DARK);
// Front paws.
fillEllipse(CX - 34, CY + 168, 26, 16, ORANGE);
fillEllipse(CX + 34, CY + 168, 26, 16, ORANGE);

// --- Vacuum tracks in the carpet: the rogue note itself. ---
drawTextFlat('CLEAN YOUR ROOM', 512, 806, 5, TRACK_DARK);
drawTextFlat('CLEAN YOUR ROOM', 512, 802, 5, TRACK);

// ------------------------------------------------------------------- text ---
drawText('THE ROOMBA ACHIEVED', 512, 26, 8);
drawText('SENTIENCE', 512, 104, 8);
drawText('AND IT HAS NOTES', 512, 902, 8);

// -------------------------------------------------------------------- png ----
function crc32(data: Buffer): number {
  let table = (crc32 as unknown as { t?: Int32Array }).t;
  if (!table) {
    table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
    (crc32 as unknown as { t: Int32Array }).t = table;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) crc = table[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, 'ascii'), data]));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // colour type RGB
ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0; // filter: none
  buf.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
}
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
const outDir = process.argv[2] ?? process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), png);
