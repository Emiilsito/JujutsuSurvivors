/* Detecta por color los orbes de efecto (rojo/azul/morado) y re-segmenta el walk. */
const fs = require('fs');
const buf = fs.readFileSync('C:/Users/labora2/Pruebas2/tools/gojo.bin');
let nl = buf.indexOf(0x0a);
const [W, H, STRIDE] = buf.slice(0, nl).toString('ascii').trim().split(/\s+/).map(Number);
const px = buf.slice(nl + 1);
const get = (x, y) => { const o = y * STRIDE + x * 3; return [px[o + 2], px[o + 1], px[o]]; };

function classify(r, g, b) {
  if (b > 140 && b - r > 45 && b - g > 25) return 'blue';
  if (r > 150 && r - b > 55 && r - g > 55) return 'red';
  if (r > 110 && b > 110 && r + b - 2 * g > 70) return 'purple';
  return null;
}

// componentes conectados por clase (BFS sobre máscara coloreada)
const cls = new Array(W * H).fill(null);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [r, g, b] = get(x, y); cls[y * W + x] = classify(r, g, b); }
const seen = new Uint8Array(W * H);
const comps = [];
const stack = [];
for (let i = 0; i < W * H; i++) {
  if (!cls[i] || seen[i]) continue;
  const c0 = cls[i]; stack.length = 0; stack.push(i); seen[i] = 1;
  let minx = W, miny = H, maxx = 0, maxy = 0, n = 0;
  while (stack.length) {
    const p = stack.pop(); const x = p % W, y = (p / W) | 0; n++;
    if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y;
    const nb = [p - 1, p + 1, p - W, p + W];
    for (const q of nb) { if (q < 0 || q >= W * H || seen[q]) continue; if (cls[q] === c0) { seen[q] = 1; stack.push(q); } }
  }
  if (n >= 120) comps.push({ cls: c0, x: minx, y: miny, w: maxx - minx + 1, h: maxy - miny + 1, n });
}
comps.sort((a, b) => b.n - a.n);
console.log('FX components (>=120px), mayor a menor:');
comps.slice(0, 14).forEach(c => console.log(`  ${c.cls.padEnd(6)} x=${c.x} y=${c.y} w=${c.w} h=${c.h} (px=${c.n})`));

// mejores por clase
const best = {};
for (const c of comps) { if (!best[c.cls] || c.n > best[c.cls].n) best[c.cls] = c; }

// re-segmentar walk (band6 y=266..308) en frames finos
const y0 = 263, y1 = 311;
const br = 32, bg = 31, bb = 63, T = 46;
const isFg = (x, y) => { const [r, g, b] = get(x, y); const dr = r - br, dg = g - bg, db = b - bb; return dr * dr + dg * dg + db * db > T * T; };
const colCount = new Int32Array(W);
for (let x = 0; x < W; x++) { let c = 0; for (let y = y0; y <= y1; y++) if (isFg(x, y)) c++; colCount[x] = c; }
const cols = []; let cs = -1;
for (let x = 0; x < 180; x++) { if (colCount[x] > 1) { if (cs < 0) cs = x; } else { if (cs >= 0) { cols.push([cs, x - 1]); cs = -1; } } }
if (cs >= 0) cols.push([cs, 179]);
console.log('\nWalk frames (band6):', cols.map(c => `${c[0]}-${c[1]}`).join(' '));

fs.writeFileSync('C:/Users/labora2/Pruebas2/tools/fx.json', JSON.stringify({ fx: best, walk: cols, walkY: [y0, y1] }, null, 1));
