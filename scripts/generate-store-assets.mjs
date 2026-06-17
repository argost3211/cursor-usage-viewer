import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const root = fileURLToPath(new URL("..", import.meta.url));
const iconDir = join(root, "assets", "icons");
const storeDir = join(root, "store");

mkdirSync(iconDir, { recursive: true });
mkdirSync(storeDir, { recursive: true });

const palette = {
  ink: "#171916",
  panel: "#22261f",
  panel2: "#2e342b",
  paper: "#f6f5ef",
  muted: "#686f63",
  line: "#d7d9ce",
  green: "#41c779",
  teal: "#4bd1c8",
  amber: "#f0b84a",
  blue: "#7aa7ff",
  white: "#ffffff"
};

const font = {
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "00000", "01100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "$": ["01110", "10100", "10100", "01110", "00101", "00101", "11110"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "/": ["00001", "00010", "00100", "01000", "10000", "00000", "00000"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10011", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"]
};

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function hexToRgba(hex, alpha = 255) {
  const value = hex.replace("#", "");
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
    alpha
  ];
}

class PngCanvas {
  constructor(width, height, background = "#ffffff") {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4);
    this.fill(background);
  }

  fill(color) {
    const [r, g, b, a] = hexToRgba(color);
    for (let i = 0; i < this.data.length; i += 4) {
      this.data[i] = r;
      this.data[i + 1] = g;
      this.data[i + 2] = b;
      this.data[i + 3] = a;
    }
  }

  pixel(x, y, color, alpha = 255) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const [r, g, b, sourceAlpha] = hexToRgba(color, alpha);
    const a = sourceAlpha / 255;
    const i = (y * this.width + x) * 4;
    this.data[i] = Math.round(r * a + this.data[i] * (1 - a));
    this.data[i + 1] = Math.round(g * a + this.data[i + 1] * (1 - a));
    this.data[i + 2] = Math.round(b * a + this.data[i + 2] * (1 - a));
    this.data[i + 3] = 255;
  }

  rect(x, y, width, height, color, alpha = 255) {
    for (let yy = Math.round(y); yy < Math.round(y + height); yy += 1) {
      for (let xx = Math.round(x); xx < Math.round(x + width); xx += 1) {
        this.pixel(xx, yy, color, alpha);
      }
    }
  }

  roundedRect(x, y, width, height, radius, color, alpha = 255) {
    const right = x + width - 1;
    const bottom = y + height - 1;
    for (let yy = Math.round(y); yy <= Math.round(bottom); yy += 1) {
      for (let xx = Math.round(x); xx <= Math.round(right); xx += 1) {
        const dx = xx < x + radius ? x + radius - xx : xx > right - radius ? xx - (right - radius) : 0;
        const dy = yy < y + radius ? y + radius - yy : yy > bottom - radius ? yy - (bottom - radius) : 0;
        if (dx * dx + dy * dy <= radius * radius) this.pixel(xx, yy, color, alpha);
      }
    }
  }

  circle(cx, cy, radius, color, alpha = 255) {
    const r2 = radius * radius;
    for (let y = cy - radius; y <= cy + radius; y += 1) {
      for (let x = cx - radius; x <= cx + radius; x += 1) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r2) this.pixel(x, y, color, alpha);
      }
    }
  }

  line(x1, y1, x2, y2, color, width = 1, alpha = 255) {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    for (let i = 0; i <= steps; i += 1) {
      const t = steps === 0 ? 0 : i / steps;
      const x = x1 + (x2 - x1) * t;
      const y = y1 + (y2 - y1) * t;
      this.rect(x - width / 2, y - width / 2, width, width, color, alpha);
    }
  }

  text(value, x, y, size, color, tracking = 1) {
    let cursor = x;
    for (const raw of String(value).toUpperCase()) {
      const glyph = font[raw] || font[" "];
      for (let row = 0; row < glyph.length; row += 1) {
        for (let col = 0; col < glyph[row].length; col += 1) {
          if (glyph[row][col] === "1") {
            this.rect(cursor + col * size, y + row * size, size, size, color);
          }
        }
      }
      cursor += 5 * size + tracking * size;
    }
  }

  save(path) {
    writeFileSync(path, encodePng(this.width, this.height, this.data));
  }
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crcValue = crc(Buffer.concat([typeBuffer, data]));
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crcValue);
  return Buffer.concat([length, typeBuffer, data, crcBuffer]);
}

function crc(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) {
    c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function encodePng(width, height, rgba) {
  const header = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const scanlines = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    scanlines[rowStart] = 0;
    rgba.copy(scanlines, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  return Buffer.concat([
    header,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(scanlines, { level: 9 })),
    chunk("IEND", Buffer.alloc(0))
  ]);
}

function drawIcon(size) {
  const c = new PngCanvas(size, size, palette.ink);
  const s = size / 128;
  c.roundedRect(8 * s, 8 * s, 112 * s, 112 * s, 24 * s, palette.panel);
  c.roundedRect(18 * s, 18 * s, 92 * s, 92 * s, 18 * s, "#111310");
  c.circle(36 * s, 35 * s, 7 * s, palette.teal);
  c.rect(32 * s, 84 * s, 12 * s, 16 * s, palette.green);
  c.rect(54 * s, 64 * s, 12 * s, 36 * s, palette.teal);
  c.rect(76 * s, 44 * s, 12 * s, 56 * s, palette.amber);
  c.line(28 * s, 76 * s, 58 * s, 58 * s, palette.white, Math.max(1, 4 * s), 210);
  c.line(58 * s, 58 * s, 86 * s, 36 * s, palette.white, Math.max(1, 4 * s), 210);
  c.save(join(iconDir, `icon-${size}.png`));
}

function drawPromoTile() {
  const c = new PngCanvas(440, 280, palette.paper);
  c.roundedRect(20, 20, 400, 240, 18, palette.ink);
  c.roundedRect(42, 48, 104, 104, 24, palette.panel);
  c.rect(67, 121, 12, 24, palette.green);
  c.rect(90, 101, 12, 44, palette.teal);
  c.rect(113, 79, 12, 66, palette.amber);
  c.line(62, 112, 96, 91, palette.white, 4, 220);
  c.line(96, 91, 127, 66, palette.white, 4, 220);
  c.text("CURSOR", 176, 66, 4, palette.white, 1);
  c.text("USAGE VIEWER", 176, 108, 3, palette.teal, 1);
  c.text("MODEL TOKENS COST", 176, 168, 2, "#dfe7d7", 1);
  c.roundedRect(176, 206, 188, 18, 9, palette.green, 220);
  c.text("LOCAL SUMMARY", 194, 211, 2, palette.ink, 1);
  c.save(join(storeDir, "promo-tile-440x280.png"));
}

function drawScreenshot() {
  const c = new PngCanvas(1280, 800, "#ebede4");
  c.roundedRect(48, 44, 1184, 712, 18, palette.white);
  c.rect(48, 44, 1184, 72, palette.ink);
  c.circle(82, 80, 7, "#ff6b5f");
  c.circle(106, 80, 7, "#f0c64a");
  c.circle(130, 80, 7, "#48c56f");
  c.text("CURSOR USAGE VIEWER", 178, 68, 4, palette.white, 1);

  c.roundedRect(84, 150, 280, 128, 12, palette.ink);
  c.text("REQUESTS", 112, 178, 3, "#aab3a5", 1);
  c.text("415", 112, 214, 8, palette.white, 1);
  c.roundedRect(112, 250, 184, 10, 5, palette.green);

  c.roundedRect(392, 150, 280, 128, 12, palette.ink);
  c.text("TOKENS", 420, 178, 3, "#aab3a5", 1);
  c.text("38.2M", 420, 214, 7, palette.teal, 1);
  c.roundedRect(420, 250, 132, 10, 5, palette.teal);

  c.roundedRect(700, 150, 280, 128, 12, palette.ink);
  c.text("COST", 728, 178, 3, "#aab3a5", 1);
  c.text("$24.18", 728, 214, 6, palette.amber, 1);
  c.roundedRect(728, 250, 162, 10, 5, palette.amber);

  c.roundedRect(1008, 150, 140, 128, 12, palette.ink);
  c.text("RANGE", 1034, 178, 3, "#aab3a5", 1);
  c.text("30D", 1034, 220, 6, palette.white, 1);

  c.roundedRect(84, 318, 1064, 372, 12, "#fafaf7");
  c.rect(84, 318, 1064, 52, "#eef0e8");
  c.text("MODEL", 116, 338, 3, palette.muted, 1);
  c.text("REQUESTS", 450, 338, 3, palette.muted, 1);
  c.text("TOKENS", 690, 338, 3, palette.muted, 1);
  c.text("COST", 940, 338, 3, palette.muted, 1);

  const rows = [
    ["COMPOSER-2.5", "221", "22.9M", "$12.42", palette.teal],
    ["GPT-4.1", "92", "7.8M", "$5.60", palette.green],
    ["CLAUDE-4", "64", "5.1M", "$4.22", palette.amber],
    ["GEMINI-2.5", "38", "2.4M", "$1.94", palette.blue]
  ];

  rows.forEach((row, index) => {
    const y = 392 + index * 68;
    c.rect(112, y - 15, 996, 1, palette.line);
    c.circle(126, y + 8, 8, row[4]);
    c.text(row[0], 152, y, 4, palette.ink, 1);
    c.text(row[1], 462, y, 4, palette.ink, 1);
    c.text(row[2], 696, y, 4, palette.ink, 1);
    c.text(row[3], 946, y, 4, palette.ink, 1);
    c.roundedRect(152, y + 32, 420 - index * 55, 8, 4, row[4], 210);
  });

  c.roundedRect(84, 708, 240, 28, 14, palette.ink);
  c.text("SCAN PAGES", 112, 716, 3, palette.white, 1);
  c.save(join(storeDir, "screenshot-1280x800.png"));
}

[16, 32, 48, 128].forEach(drawIcon);
drawPromoTile();
drawScreenshot();

console.log(`Generated icons in ${iconDir}`);
console.log(`Generated store assets in ${storeDir}`);
