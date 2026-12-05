// THE WORLD IN ONE DAY - SATURDAY 5 DECEMBER 2026
// A visual newspaper: 36 dated stories, 12 flat picture scenes, a world map
// and a markets panel, drawn from scratch with a hand-made 5x7 bitmap font.
// Node 22 stdlib only. Deterministic: same bytes on every run.
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024, H = 1024;

// ---------- palette ----------
const PAPER = [247, 242, 230];
const INK = [20, 20, 22];
const NAVY = [20, 33, 61];
const RED = [185, 28, 28];
const DARKRED = [127, 29, 29];
const BLUE = [30, 64, 175];
const TEAL = [13, 116, 128];
const GREEN = [21, 101, 52];
const ORANGE = [194, 65, 12];
const GOLD = [180, 130, 29];
const WHITE = [255, 255, 255];
const GREY = [90, 90, 96];
const LIGHT = [232, 226, 208];
const OCEAN = [186, 214, 235];
const LAND = [168, 196, 138];

// ---------- framebuffer ----------
const fb = new Uint8Array(W * H * 3);
function px(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  fb[i] = c[0]; fb[i + 1] = c[1]; fb[i + 2] = c[2];
}
function fillRect(x, y, w, h, c) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c);
}
function rect(x, y, w, h, c) {
  fillRect(x, y, w, 1, c); fillRect(x, y + h - 1, w, 1, c);
  fillRect(x, y, 1, h, c); fillRect(x + w - 1, y, 1, h, c);
}
function hline(x, y, len, c) { fillRect(x, y, len, 1, c); }
function vline(x, y, len, c) { fillRect(x, y, 1, len, c); }
function line(x0, y0, x1, y1, c) {
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = x0, y = y0;
  for (;;) {
    px(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}
function disc(cx, cy, r, c) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++)
    if (x * x + y * y <= r * r) px(cx + x, cy + y, c);
}
function ellipse(cx, cy, rx, ry, c) {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++)
    if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) px(cx + x, cy + y, c);
}
function tri(x0, y0, x1, y1, x2, y2, c) {
  const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
  const d = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const a = ((x1 - x) * (y2 - y) - (y1 - y) * (x2 - x)) / d;
    const b = ((x2 - x) * (y0 - y) - (y2 - y) * (x0 - x)) / d;
    const g = 1 - a - b;
    if (a >= 0 && b >= 0 && g >= 0) px(x, y, c);
  }
}

// ---------- 5x7 bitmap font (hand-made) ----------
const FONT = {
  "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  "G": ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  "J": ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  "Q": ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  "W": ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "<": ["00001", "00010", "00100", "01000", "00100", "00010", "00001"],
  ">": ["10000", "01000", "00100", "00010", "00100", "01000", "10000"],
};
function textW(s, sc) { return s.length * 6 * sc - sc; }
function text(x, y, s, sc, c) {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch] || FONT["?"];
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++)
      if (g[r][col] === "1") fillRect(cx + col * sc, y + r * sc, sc, sc, c);
    cx += 6 * sc;
  }
}
function textC(x, y, w, s, sc, c) { text(x + Math.floor((w - textW(s, sc)) / 2), y, s, sc, c); }
// Wrap words to maxWidth; throws if a word alone is too wide or lines exceed maxLines.
function wrap(s, sc, maxWidth, maxLines) {
  const words = s.split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    if (textW(w, sc) > maxWidth) throw new Error("word too wide: " + w);
    const cand = cur ? cur + " " + w : w;
    if (textW(cand, sc) <= maxWidth) cur = cand;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) throw new Error("headline does not fit: " + s);
  return lines;
}

// ---------- PNG encoder (zlib, deterministic) ----------
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG() {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(fb.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- pictogram helpers ----------
function flame(x, y, s, c1, c2) {
  tri(x, y + 2 * s, x + s, y, x + 2 * s, y + 2 * s, c1);
  tri(x + s / 2, y + 2 * s, x + s, y + s, x + 3 * s / 2, y + 2 * s, c2);
}
function jet(x, y, s, c) {
  // side view jet, nose right
  tri(x + 6 * s, y + s, x + 9 * s, y + 2 * s, x + 6 * s, y + 3 * s, c);
  fillRect(x, y + s, 6 * s, 2 * s, c);
  tri(x + 2 * s, y, x + 4 * s, y + s, x + 2 * s, y + s, c);
  tri(x + 2 * s, y + 3 * s, x + 4 * s, y + 3 * s, x + 2 * s, y + 4 * s, c);
  fillRect(x, y + s, s, 2 * s, c);
}
function building(x, y, w, h, c, win) {
  fillRect(x, y, w, h, c);
  for (let wy = y + 5; wy < y + h - 4; wy += 9)
    for (let wx = x + 4; wx < x + w - 4; wx += 9) fillRect(wx, wy, 5, 5, win);
}
function burst(cx, cy, r, c) {
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    tri(cx, cy,
      Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r),
      Math.round(cx + Math.cos(a + 0.5) * r * 0.7), Math.round(cy + Math.sin(a + 0.5) * r * 0.7), c);
  }
  disc(cx, cy, Math.round(r * 0.45), c);
}
function tent(x, y, s, c) {
  tri(x, y + 2 * s, x + 2 * s, y, x + 4 * s, y + 2 * s, c);
  fillRect(x, y + 2 * s, 4 * s, s, c);
}
function wave(x, y, w, c) {
  for (let i = 0; i < w; i += 8) {
    line(x + i, y + 4, x + i + 4, y, c);
    line(x + i + 4, y, x + i + 8, y + 4, c);
  }
}

// Safety net: every fixed string must fit its box; fail loudly, never clip silently.
function mustFit(s, sc, maxW, what) {
  if (textW(s, sc) > maxW) throw new Error(what + " does not fit: " + s);
}
function validateFits() {
  mustFit("THE WORLD IN ONE DAY", 5, W, "masthead");
  mustFit("SATURDAY 5 DECEMBER 2026", 2, W, "date line");
  mustFit("36 STORIES - 12 PICTURES - 6 CONTINENTS - ONE DAY", 3, 992, "footer");
  for (const s of SCENES) {
    mustFit(s.tag, 2, CELL_W - 12, "scene tag " + s.tag);
    mustFit(s.num, 3, CELL_W - 12, "scene number " + s.num);
    mustFit(s.cap, 2, CELL_W - 12, "scene caption " + s.cap);
  }
  for (const s of BRIEF) mustFit(s, 2, 486, "brief line");
  for (const [n, v] of MARKETS) { mustFit(n, 2, 160, "market name"); mustFit(v, 2, 160, "market value"); }
  for (const [, , label] of DOTS) mustFit(label, 2, 120, "map label");
  if (SCENES.length !== 12) throw new Error("need 12 scenes");
  if (BRIEF.length !== 22) throw new Error("need 22 brief lines");
  if (MARKETS.length !== 6) throw new Error("need 6 market rows");
}

// ---------- layout ----------
fillRect(0, 0, W, H, PAPER);

// Masthead
fillRect(0, 0, W, 78, NAVY);
textC(0, 10, W, "THE WORLD IN ONE DAY", 5, WHITE);
textC(0, 52, W, "SATURDAY 5 DECEMBER 2026", 2, [255, 214, 64]);
fillRect(0, 78, W, 4, RED);

// Lead stories: two big panels
const LEAD_Y = 86, LEAD_H = 146;
// Left: F-16 Hormuz
fillRect(16, LEAD_Y, 492, LEAD_H, [16, 42, 90]);
fillRect(16, LEAD_Y, 492, 20, RED);
text(28, LEAD_Y + 3, "LEAD - MIDDLE EAST", 2, WHITE);
jet(330, LEAD_Y + 48, 6, [255, 214, 64]);
text(344, LEAD_Y + 84, "F-16", 2, [255, 214, 64]);
fillRect(330, LEAD_Y + 104, 150, 3, [120, 170, 220]);
fillRect(330, LEAD_Y + 112, 150, 3, [120, 170, 220]);
const lead1 = wrap("F-16 DOWN OVER THE STRAIT OF HORMUZ", 3, 320, 3);
lead1.forEach((l, i) => text(28, LEAD_Y + 30 + i * 24, l, 3, WHITE));
text(28, LEAD_Y + 112, "PILOT SAVED BY US DRONE SHIP", 2, [255, 214, 64]);
text(28, LEAD_Y + 128, "OFF THE COAST OF OMAN", 2, [255, 214, 64]);
// Right: Fujian tunnel fire
fillRect(516, LEAD_Y, 492, LEAD_H, DARKRED);
fillRect(516, LEAD_Y, 492, 20, [255, 214, 64]);
text(528, LEAD_Y + 3, "LEAD - CHINA", 2, INK);
fillRect(880, LEAD_Y + 40, 110, 70, [40, 20, 20]);
tri(880, LEAD_Y + 110, 935, LEAD_Y + 40, 990, LEAD_Y + 110, [40, 20, 20]);
flame(905, LEAD_Y + 58, 8, [255, 120, 0], [255, 214, 64]);
flame(945, LEAD_Y + 66, 6, [255, 120, 0], [255, 214, 64]);
fillRect(895, LEAD_Y + 96, 70, 14, [200, 200, 200]);
const lead2 = wrap("TUNNEL TRUCK FIRE KILLS 26 IN FUJIAN", 3, 340, 3);
lead2.forEach((l, i) => text(528, LEAD_Y + 30 + i * 24, l, 3, WHITE));
text(528, LEAD_Y + 112, "TRUCK FIRE IN A HIGHWAY TUNNEL", 2, [255, 214, 64]);
text(528, LEAD_Y + 128, "26 DEAD IN FUJIAN PROVINCE", 2, [255, 214, 64]);

// ---------- 12 picture scenes ----------
const SCENES = [
  { tag: "KYIV, UKRAINE", color: BLUE, num: "4 DEAD", cap: "MISSILE HITS MALL", pic: "mall" },
  { tag: "SAROV, RUSSIA", color: ORANGE, num: "5 DEAD", cap: "NUKE CENTRE BLAST", pic: "blast" },
  { tag: "GAZA", color: TEAL, num: "2,800+", cap: "SHELTERS FLOODED", pic: "flood" },
  { tag: "PAPUA, INDONESIA", color: RED, num: "62 DEAD", cap: "RIOT TOLL RISES", pic: "riot" },
  { tag: "NVIDIA, USA", color: GREEN, num: "200+", cap: "HUANG: NO RECALL", pic: "chip" },
  { tag: "GAMBIA", color: GOLD, num: "1.1M", cap: "PRESIDENTIAL VOTE", pic: "vote" },
  { tag: "SPACE", color: NAVY, num: "1ST TEST", cap: "SPACE WEAPON TEST", pic: "sat" },
  { tag: "BITCOIN", color: ORANGE, num: "<$43,000", cap: "DOWN 16% IN A DAY", pic: "coin" },
  { tag: "SYDNEY, AUSTRALIA", color: RED, num: "40C", cap: "TOTAL FIRE BAN", pic: "sun" },
  { tag: "HONG KONG", color: DARKRED, num: "LIFE TERMS", cap: "ABBY CHOI: 3 JAILED", pic: "court" },
  { tag: "TUNISIA", color: BLUE, num: "23 DEAD", cap: "MIGRANTS DROWN", pic: "sea" },
  { tag: "USA", color: TEAL, num: "RECORD HIGH", cap: "MEASLES CASES SURGE", pic: "measles" },
];
function drawPic(kind, x, y, w, h) {
  const cx = x + w / 2, cy = y + h / 2;
  if (kind === "mall") {
    building(x + 60, y + 8, 120, 34, [70, 70, 78], [255, 214, 64]);
    burst(x + 150, y + 12, 16, [255, 120, 0]);
    fillRect(x + 20, y + 38, 200, 4, [120, 120, 120]);
  } else if (kind === "blast") {
    building(x + 80, y + 18, 80, 24, [90, 90, 100], [255, 255, 255]);
    disc(x + 120, y + 16, 8, [255, 214, 64]);
    burst(x + 120, y + 14, 20, [255, 120, 0]);
    fillRect(x + 20, y + 40, 200, 2, [120, 120, 120]);
  } else if (kind === "flood") {
    tent(x + 30, y + 4, 7, [220, 120, 60]);
    tent(x + 110, y + 4, 7, [60, 120, 180]);
    tent(x + 180, y + 4, 7, [120, 120, 120]);
    wave(x + 10, y + 26, 220, BLUE);
    wave(x + 10, y + 34, 220, BLUE);
  } else if (kind === "riot") {
    building(x + 30, y + 10, 60, 32, [90, 90, 100], [255, 255, 255]);
    building(x + 150, y + 10, 60, 32, [110, 110, 118], [255, 255, 255]);
    flame(x + 100, y + 14, 7, [255, 120, 0], [255, 214, 64]);
    flame(x + 130, y + 20, 5, [255, 120, 0], [255, 214, 64]);
  } else if (kind === "chip") {
    fillRect(x + 96, y + 4, 48, 36, [30, 30, 34]);
    fillRect(x + 108, y + 14, 24, 16, [0, 180, 120]);
    for (let i = 0; i < 4; i++) { vline(x + 104 + i * 12, y, 4, [180, 180, 180]); vline(x + 104 + i * 12, y + 40, 4, [180, 180, 180]); }
    line(x + 180, y + 40, x + 210, y + 10, RED);
    line(x + 210, y + 10, x + 196, y + 10, RED); line(x + 210, y + 10, x + 210, y + 24, RED);
  } else if (kind === "vote") {
    fillRect(x + 96, y + 8, 52, 32, [180, 130, 29]);
    fillRect(x + 106, y + 4, 32, 6, [120, 85, 20]);
    line(x + 108, y + 34, x + 116, y + 26, WHITE);
    line(x + 116, y + 26, x + 134, y + 12, WHITE);
    fillRect(x + 40, y + 36, 160, 3, [120, 120, 120]);
  } else if (kind === "sat") {
    disc(x + 120, y + 20, 10, [200, 200, 210]);
    fillRect(x + 96, y + 18, 14, 4, BLUE); fillRect(x + 134, y + 18, 14, 4, BLUE);
    line(x + 120, y + 30, x + 170, y + 40, RED);
    burst(x + 176, y + 41, 8, [255, 120, 0]);
    disc(x + 60, y + 12, 2, WHITE); disc(x + 190, y + 8, 2, WHITE);
  } else if (kind === "coin") {
    disc(cx, cy - 2, 18, [255, 190, 0]);
    disc(cx, cy - 2, 14, [230, 160, 0]);
    text(cx - 9, cy - 12, "B", 3, [120, 70, 0]);
    line(x + 200, y + 6, x + 220, y + 38, RED);
    line(x + 220, y + 38, x + 210, y + 38, RED); line(x + 220, y + 38, x + 220, y + 28, RED);
  } else if (kind === "sun") {
    disc(cx, cy - 4, 14, [255, 190, 0]);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      line(Math.round(cx + Math.cos(a) * 18), Math.round(cy - 4 + Math.sin(a) * 18),
        Math.round(cx + Math.cos(a) * 24), Math.round(cy - 4 + Math.sin(a) * 24), [255, 140, 0]);
    }
    fillRect(x + 20, y + 36, 200, 4, [255, 140, 0]);
  } else if (kind === "court") {
    fillRect(x + 70, y + 6, 100, 6, [90, 90, 100]);
    for (let i = 0; i < 4; i++) fillRect(x + 76 + i * 24, y + 12, 6, 28, [90, 90, 100]);
    fillRect(x + 66, y + 40, 108, 4, [90, 90, 100]);
    tri(x + 70, y, x + 120, y - 8, x + 170, y, [90, 90, 100]);
  } else if (kind === "sea") {
    wave(x + 10, y + 6, 220, BLUE);
    wave(x + 10, y + 16, 220, BLUE);
    wave(x + 10, y + 26, 220, BLUE);
    wave(x + 10, y + 36, 220, [30, 64, 175]);
    disc(x + 120, y + 10, 4, RED);
  } else if (kind === "measles") {
    disc(cx - 30, cy - 6, 8, RED); disc(cx + 10, cy - 12, 6, RED); disc(cx + 34, cy, 7, RED);
    disc(cx - 8, cy + 8, 5, [200, 60, 60]); disc(cx + 22, cy + 12, 4, [200, 60, 60]);
    line(x + 20, y + 40, x + 220, y + 40, [120, 120, 120]);
  }
}
const CELL_W = 242, CELL_H = 108, GAP = 8, GRID_X = 16, GRID_Y = 238;
SCENES.forEach((s, i) => {
  const col = i % 4, row = Math.floor(i / 4);
  const x = GRID_X + col * (CELL_W + GAP), y = GRID_Y + row * (CELL_H + GAP);
  fillRect(x, y, CELL_W, CELL_H, WHITE);
  rect(x, y, CELL_W, CELL_H, [200, 192, 168]);
  fillRect(x, y, CELL_W, 20, s.color);
  text(x + 6, y + 3, s.tag, 2, WHITE);
  drawPic(s.pic, x, y + 22, CELL_W, 44);
  text(x + 6, y + 68, s.num, 3, s.color === GOLD ? [150, 105, 20] : s.color);
  text(x + 6, y + 90, s.cap, 2, INK);
});

// ---------- The day in brief: 22 more stories ----------
const BRIEF_Y = 580;
fillRect(16, BRIEF_Y, 992, 22, NAVY);
text(28, BRIEF_Y + 4, "THE DAY IN BRIEF - 22 MORE STORIES", 2, WHITE);
text(700, BRIEF_Y + 4, "5 DEC 2026", 2, [255, 214, 64]);
const BRIEF = [
  "PAKISTAN: 30 HOSTAGES AT REKO DIQ MINE",
  "US FIRMS CUT 6,000 JOBS IN NOVEMBER",
  "MARKETS: S&P -1.47%, NASDAQ -2.37%",
  "RUSSIA EXPANDS BASES NEAR FINLAND",
  "CUBA: PLANE DROPS LEAFLETS OVER HAVANA",
  "JOHN BOLTON JAILED 6 MONTHS",
  "MIKE WALTZ IS NEW WHITE HOUSE SPOKESMAN",
  "TRUMP SEEKS $1.5 TRILLION DEFENCE BUDGET",
  "INDIA TO SIGN EU TRADE DEAL IN BRUSSELS",
  "TSMC: $265BN US INVESTMENT, 78,000 JOBS",
  "FORT HOOD EXECUTION FIRST SINCE 1961",
  "SOUTH SUDAN: 3,161 VOTER CENTRES CLOSE",
  "ICC LINKS EX-PRESIDENT TO DEATH SQUADS",
  "ICE AGENT SHOOTS MAN IN TEXAS; HOSPITAL",
  "DOHA FORUM OPENS: 'GLOBAL TRUST'",
  "SPICEJET GROUNDS FLIGHTS FOR 6 DAYS",
  "BOTSWANA CHEETAH HAS 4 CUBS IN INDIA",
  "POST-QUANTUM CRYPTO CRISIS SPARKS PANIC",
  "OECD CUTS ARGENTINA GROWTH TO 0.8%",
  "JAPAN EYES 100,000 YEN A YEAR",
  "BILL GATES WARNS ON AI AT AXIOS SUMMIT",
  "GOLDMAN: NIFTY 50 TO 28,500 BY END 2027",
];
BRIEF.forEach((s, i) => {
  const col = i < 11 ? 0 : 1;
  const row = i % 11;
  const x = 16 + col * 500, y = BRIEF_Y + 28 + row * 18;
  if (i % 2 === 0) fillRect(x, y - 2, 492, 17, [238, 232, 214]);
  text(x + 6, y, s, 2, INK);
});

// ---------- World map + markets ----------
const MAP_Y = 822, MAP_H = 150;
fillRect(16, MAP_Y, 640, MAP_H, OCEAN);
rect(16, MAP_Y, 640, MAP_H, [150, 170, 190]);
text(28, MAP_Y + 6, "WHERE IT HAPPENED - 6 CONTINENTS", 2, NAVY);
// rough continents
ellipse(120, MAP_Y + 62, 78, 34, LAND);   // North America
ellipse(210, MAP_Y + 116, 34, 24, LAND);  // South America
ellipse(330, MAP_Y + 52, 26, 18, LAND);   // Europe
ellipse(352, MAP_Y + 96, 42, 34, LAND);   // Africa
ellipse(480, MAP_Y + 66, 110, 36, LAND);  // Asia
ellipse(556, MAP_Y + 124, 34, 14, LAND);  // Australia
const DOTS = [
  [468, MAP_Y + 52, "FUJIAN", 1, -14], [400, MAP_Y + 62, "HORMUZ", 1, 0],
  [336, MAP_Y + 42, "KYIV", 0, 0], [388, MAP_Y + 72, "GAZA", 0, 0],
  [560, MAP_Y + 108, "PAPUA", 0, 0], [312, MAP_Y + 96, "GAMBIA", 0, 0],
  [566, MAP_Y + 138, "SYDNEY", 0, 0], [492, MAP_Y + 66, "HONG KONG", 1, 8],
];
for (const [dx, dy, label, right, ldy] of DOTS) {
  disc(dx, dy, 4, RED);
  disc(dx, dy, 2, WHITE);
  const lx = right ? dx + 8 : dx - 8 - textW(label, 2);
  text(lx, dy - 6 + ldy, label, 2, INK);
}
// Markets panel
fillRect(664, MAP_Y, 344, MAP_H, WHITE);
rect(664, MAP_Y, 344, MAP_H, [200, 192, 168]);
fillRect(664, MAP_Y, 344, 22, RED);
text(676, MAP_Y + 4, "MARKETS - 5 DEC", 2, WHITE);
const MARKETS = [
  ["S&P 500", "-1.47%", RED], ["NASDAQ", "-2.37%", RED],
  ["NIKKEI", "-2.70%", RED], ["FTSE", "+0.46%", GREEN],
  ["BRENT", "$91.63", INK], ["GOLD", "$3,783.30", INK],
];
MARKETS.forEach(([name, val, c], i) => {
  const y = MAP_Y + 28 + i * 20;
  text(676, y, name, 2, INK);
  const vx = 664 + 344 - 12 - textW(val, 2);
  text(vx, y, val, 2, c);
});

// ---------- Footer ----------
fillRect(0, 978, W, 46, RED);
textC(0, 990, W, "36 STORIES - 12 PICTURES - 6 CONTINENTS - ONE DAY", 3, WHITE);

// ---------- write ----------
validateFits();
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "out";
mkdirSync(outDir, { recursive: true });
writeFileSync(outDir + "/entry.png", encodePNG());
