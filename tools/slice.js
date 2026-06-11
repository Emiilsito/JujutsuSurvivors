/* Genérico: analiza un .bin (BGR+stride) y detecta filas de animación y frames.
   Uso: node slice.js <bin> <out.json> */
const fs = require('fs');
const binPath = process.argv[2], outPath = process.argv[3];
const XMIN = process.argv[4] ? +process.argv[4] : 0;
const buf = fs.readFileSync(binPath);
const nl = buf.indexOf(0x0a);
const [W, H, STRIDE] = buf.slice(0, nl).toString('ascii').trim().split(/\s+/).map(Number);
const px = buf.slice(nl + 1);
const XMAX = process.argv[5] ? +process.argv[5] : W;
const get = (x, y) => { const o = y * STRIDE + x * 3; return [px[o + 2], px[o + 1], px[o]]; };

// bg = moda de los bordes
const counts = new Map();
const key = (r, g, b) => (r >> 3) + ',' + (g >> 3) + ',' + (b >> 3);
for (let x = 0; x < W; x += 3) for (const y of [3, 8, H - 4, H - 9]) { const [r, g, b] = get(x, y); const k = key(r, g, b); counts.set(k, (counts.get(k) || 0) + 1); }
let bgK = null, bgN = -1; for (const [k, n] of counts) if (n > bgN) { bgN = n; bgK = k; }
let br = 0, bg = 0, bb = 0, bc = 0;
for (let x = 0; x < W; x += 3) for (const y of [3, 8, H - 4, H - 9]) { const [r, g, b] = get(x, y); if (key(r, g, b) === bgK) { br += r; bg += g; bb += b; bc++; } }
br = Math.round(br / bc); bg = Math.round(bg / bc); bb = Math.round(bb / bc);
const T = 50;
const isFg = (x, y) => { const [r, g, b] = get(x, y); const dr = r - br, dg = g - bg, db = b - bb; return dr * dr + dg * dg + db * db > T * T; };

console.log('size', W, H, 'bg=', br, bg, bb);

// proyección de filas
const ROWMIN = Math.max(4, W * 0.004);
const rowCount = new Int32Array(H);
for (let y = 0; y < H; y++) { let c = 0; for (let x = XMIN; x < XMAX; x++) if (isFg(x, y)) c++; rowCount[y] = c; }
const bands = []; let s = -1;
for (let y = 0; y < H; y++) { if (rowCount[y] > ROWMIN) { if (s < 0) s = y; } else { if (s >= 0) { bands.push([s, y - 1]); s = -1; } } }
if (s >= 0) bands.push([s, H - 1]);
const merged = [];
for (const b of bands) { if (merged.length && b[0] - merged[merged.length - 1][1] <= 8) merged[merged.length - 1][1] = b[1]; else merged.push(b.slice()); }

function cols(y0, y1) {
  const cc = new Int32Array(W);
  for (let x = XMIN; x < XMAX; x++) { let c = 0; for (let y = y0; y <= y1; y++) if (isFg(x, y)) c++; cc[x] = c; }
  const out = []; let cs = -1;
  for (let x = XMIN; x < XMAX; x++) { if (cc[x] > 1) { if (cs < 0) cs = x; } else { if (cs >= 0) { out.push([cs, x - 1]); cs = -1; } } }
  if (cs >= 0) out.push([cs, W - 1]);
  const mc = [];
  for (const c of out) { if (mc.length && c[0] - mc[mc.length - 1][1] <= 6) mc[mc.length - 1][1] = c[1]; else mc.push(c.slice()); }
  return mc.filter(c => c[1] - c[0] >= 10);
}

const result = [];
merged.forEach(([y0, y1], i) => {
  const h = y1 - y0 + 1; if (h < 20) return;       // saltar etiquetas finas
  const cs = cols(y0, y1);
  result.push({ band: i, y0, y1, h, frames: cs.length, cols: cs });
  console.log(`band#${i} y=${y0}..${y1} (h=${h}) frames=${cs.length} :: ` + cs.map(c => `[${c[0]}-${c[1]} w${c[1] - c[0] + 1}]`).join(' '));
});
fs.writeFileSync(outPath, JSON.stringify({ W, H, bg: [br, bg, bb], bands: result }, null, 1));
