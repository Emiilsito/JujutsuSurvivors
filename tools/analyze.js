/* Analiza gojo.bin (BGR + stride) y detecta filas de animación y frames por columna. */
const fs = require('fs');
const buf = fs.readFileSync('C:/Users/labora2/Pruebas2/tools/gojo.bin');
// cabecera "W H STRIDE\n"
let nl = buf.indexOf(0x0a);
const [W, H, STRIDE] = buf.slice(0, nl).toString('ascii').trim().split(/\s+/).map(Number);
const px = buf.slice(nl + 1);
function get(x, y) { const o = y * STRIDE + x * 3; return [px[o + 2], px[o + 1], px[o]]; } // RGB (origen BGR)

// --- color de fondo: moda de los bordes ---
const counts = new Map();
function key(r, g, b) { return (r >> 3) + ',' + (g >> 3) + ',' + (b >> 3); }
for (let x = 0; x < W; x += 2) { for (const y of [2, 6, H - 3, H - 7]) { const [r, g, b] = get(x, y); const k = key(r, g, b); counts.set(k, (counts.get(k) || 0) + 1); } }
let bgK = null, bgN = -1; for (const [k, n] of counts) if (n > bgN) { bgN = n; bgK = k; }
// color medio del cluster de fondo
let br = 0, bg = 0, bb = 0, bc = 0;
for (let x = 0; x < W; x += 2) { for (const y of [2, 6, H - 3, H - 7]) { const [r, g, b] = get(x, y); if (key(r, g, b) === bgK) { br += r; bg += g; bb += b; bc++; } } }
br = Math.round(br / bc); bg = Math.round(bg / bc); bb = Math.round(bb / bc);
const T = 46; // tolerancia
function isFg(x, y) { const [r, g, b] = get(x, y); const dr = r - br, dg = g - bg, db = b - bb; return (dr * dr + dg * dg + db * db) > T * T; }

console.log('size', W, H, 'bg=', br, bg, bb);

// --- máscara y proyección de filas ---
const rowCount = new Int32Array(H);
for (let y = 0; y < H; y++) { let c = 0; for (let x = 0; x < W; x++) if (isFg(x, y)) c++; rowCount[y] = c; }
// bandas: y consecutivos con rowCount > umbral
const ROWMIN = 4;
const bands = [];
let s = -1;
for (let y = 0; y < H; y++) {
  if (rowCount[y] > ROWMIN) { if (s < 0) s = y; }
  else { if (s >= 0) { bands.push([s, y - 1]); s = -1; } }
}
if (s >= 0) bands.push([s, H - 1]);
// fusionar bandas muy cercanas (gaps < 4)
const merged = [];
for (const b of bands) { if (merged.length && b[0] - merged[merged.length - 1][1] <= 4) merged[merged.length - 1][1] = b[1]; else merged.push(b.slice()); }

// para cada banda alta (sprite row), segmentar columnas
function segmentColumns(y0, y1) {
  const colCount = new Int32Array(W);
  for (let x = 0; x < W; x++) { let c = 0; for (let y = y0; y <= y1; y++) if (isFg(x, y)) c++; colCount[x] = c; }
  const cols = []; let cs = -1;
  for (let x = 0; x < W; x++) {
    if (colCount[x] > 1) { if (cs < 0) cs = x; }
    else { if (cs >= 0) { cols.push([cs, x - 1]); cs = -1; } }
  }
  if (cs >= 0) cols.push([cs, W - 1]);
  // fusionar columnas separadas por gap pequeño (<=3) -> mismo sprite
  const mc = [];
  for (const c of cols) { if (mc.length && c[0] - mc[mc.length - 1][1] <= 3) mc[mc.length - 1][1] = c[1]; else mc.push(c.slice()); }
  // descartar columnas demasiado estrechas (ruido/texto)
  return mc.filter(c => c[1] - c[0] >= 6);
}

const result = [];
merged.forEach(([y0, y1], i) => {
  const h = y1 - y0 + 1;
  const cols = segmentColumns(y0, y1);
  result.push({ band: i, y0, y1, h, frames: cols.length, cols });
  console.log(`band#${i} y=${y0}..${y1} (h=${h}) frames=${cols.length} ::`,
    cols.map(c => `[${c[0]}-${c[1]} w${c[1] - c[0] + 1}]`).join(' '));
});
fs.writeFileSync('C:/Users/labora2/Pruebas2/tools/bands.json', JSON.stringify({ W, H, bg: [br, bg, bb], bands: result }, null, 1));
