/* Genera assets/sukuna.png con fondo transparente (flood-fill del gris del sheet).
   Igual que make-png.js de Gojo pero parametrizado para Sukuna. */
const fs = require('fs');
const zlib = require('zlib');
const buf = fs.readFileSync('C:/Users/labora2/Pruebas2/tools/sukuna.bin');
const nl = buf.indexOf(0x0a);
const [W, H, STRIDE] = buf.slice(0, nl).toString('ascii').trim().split(/\s+/).map(Number);
const px = buf.slice(nl + 1);
const R = (x, y) => px[y * STRIDE + x * 3 + 2];
const G = (x, y) => px[y * STRIDE + x * 3 + 1];
const B = (x, y) => px[y * STRIDE + x * 3 + 0];
const BR = 54, BG = 51, BB = 61;
const d2 = (x, y) => { const dr = R(x, y) - BR, dg = G(x, y) - BG, db = B(x, y) - BB; return dr * dr + dg * dg + db * db; };
const T_FLOOD = 40 * 40, T_STRICT = 22 * 22;

const alpha = new Uint8Array(W * H).fill(255);
const transp = new Uint8Array(W * H);
const stack = [];
for (let x = 0; x < W; x++) { stack.push(x); stack.push((H - 1) * W + x); }
for (let y = 0; y < H; y++) { stack.push(y * W); stack.push(y * W + W - 1); }
while (stack.length) {
  const p = stack.pop(); if (transp[p]) continue;
  const x = p % W, y = (p / W) | 0;
  if (d2(x, y) > T_FLOOD) continue;
  transp[p] = 1; alpha[p] = 0;
  if (x > 0) stack.push(p - 1); if (x < W - 1) stack.push(p + 1);
  if (y > 0) stack.push(p - W); if (y < H - 1) stack.push(p + W);
}
for (let p = 0; p < W * H; p++) { if (!transp[p]) { const x = p % W, y = (p / W) | 0; if (d2(x, y) < T_STRICT) { transp[p] = 1; alpha[p] = 0; } } }
// suavizado de borde
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const p = y * W + x; if (transp[p]) continue;
  const near = (x > 0 && transp[p - 1]) || (x < W - 1 && transp[p + 1]) || (y > 0 && transp[p - W]) || (y < H - 1 && transp[p + W]);
  if (near && d2(x, y) < 60 * 60) alpha[p] = 130;
}

const raw = Buffer.alloc(H * (1 + W * 4));
let o = 0;
for (let y = 0; y < H; y++) { raw[o++] = 0; for (let x = 0; x < W; x++) { const p = y * W + x; raw[o++] = R(x, y); raw[o++] = G(x, y); raw[o++] = B(x, y); raw[o++] = alpha[p]; } }
const idat = zlib.deflateSync(raw, { level: 8 });
const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = crcTable[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0); const body = Buffer.concat([Buffer.from(type, 'ascii'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0); return Buffer.concat([len, body, crc]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
fs.writeFileSync('C:/Users/labora2/Pruebas2/assets/sukuna.png', png);
let tc = 0; for (let i = 0; i < transp.length; i++) if (transp[i]) tc++;
console.log(`sukuna.png ${W}x${H} escrito. transparente: ${(tc / (W * H) * 100).toFixed(1)}%`);
