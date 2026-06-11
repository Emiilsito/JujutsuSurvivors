/* Mide columnas exactas (frames) y el y ajustado para filas concretas del sheet.
   Uso: node measure.js  (las filas están listadas dentro) */
const fs = require('fs');
const buf = fs.readFileSync('C:/Users/labora2/Pruebas2/tools/sukuna.bin');
const nl = buf.indexOf(0x0a);
const [W, H, STRIDE] = buf.slice(0, nl).toString('ascii').trim().split(/\s+/).map(Number);
const px = buf.slice(nl + 1);
const get = (x, y) => { const o = y * STRIDE + x * 3; return [px[o + 2], px[o + 1], px[o]]; };
const BR = 54, BG = 51, BB = 61, T = 46;
const fg = (x, y) => { const [r, g, b] = get(x, y); const dr = r - BR, dg = g - BG, db = b - BB; return dr * dr + dg * dg + db * db > T * T; };

// filas a medir: nombre, y0, y1, xMax
const rows = [
  ['idle', 395, 478, 400],
  ['walk', 480, 568, 900],
  ['punch', 1235, 1300, 260],
  ['slash', 1766, 1838, 400],
  ['fugaSign', 1935, 2022, 320],
  ['fugaShoot', 2130, 2210, 260],
  ['domainSign', 2246, 2312, 260]
];

for (const [name, y0, y1, xMax] of rows) {
  // y ajustado
  let ty0 = y1, ty1 = y0;
  for (let y = y0; y <= y1; y++) { let any = false; for (let x = 0; x < xMax; x++) if (fg(x, y)) { any = true; break; } if (any) { if (y < ty0) ty0 = y; if (y > ty1) ty1 = y; } }
  // columnas (gap mínimo 2, ancho mínimo 8)
  const cc = new Int32Array(xMax);
  for (let x = 0; x < xMax; x++) { let c = 0; for (let y = ty0; y <= ty1; y++) if (fg(x, y)) c++; cc[x] = c; }
  const cols = []; let cs = -1, gap = 0;
  for (let x = 0; x < xMax; x++) {
    if (cc[x] > 1) { if (cs < 0) cs = x; gap = 0; }
    else { if (cs >= 0) { gap++; if (gap >= 3) { if (x - gap - cs + 1 >= 8) cols.push([cs, x - gap]); cs = -1; } } }
  }
  if (cs >= 0) cols.push([cs, xMax - 1]);
  const frames = cols.map(c => `[${c[0]},${c[1] - c[0] + 1}]`).join(', ');
  console.log(`${name}: y=${ty0} h=${ty1 - ty0 + 1}  (${cols.length} frames)  frames: [${frames}]`);
}
