/* ============================================================
   assets.js — Generación procedural de sprites (pixel-art chibi)
   + carga e integración del spritesheet real de Gojo.
   Sin dependencias: todo se dibuja en canvas offscreen.
   ============================================================ */
(function () {
  const Assets = {};
  const S = 32;            // tamaño base del sprite en px
  const SCALE = 1;         // se escala al dibujar en el mundo

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  // helper de "pixel" para look retro
  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
  }

  /* ---- Dibujante chibi parametrizable ----
     palette: { hair, hairShade, skin, skinShade, outfit, outfitShade, accent, eyes }
     pose: 'idle0','idle1','walk0','walk1','attack' controla brazos/piernas
  */
  function drawChibi(ctx, p, pose, facing) {
    const f = facing < 0 ? -1 : 1;
    ctx.save();
    // centramos en 32x32; el "suelo" del personaje en y=30
    // sombra
    px(ctx, 9, 29, 14, 3, 'rgba(0,0,0,0.35)');

    const bob = (pose === 'walk0') ? -1 : (pose === 'walk1') ? 0 : (pose === 'idle1') ? -1 : 0;

    // PIERNAS
    let lLeg = 0, rLeg = 0;
    if (pose === 'walk0') { lLeg = -2; rLeg = 2; }
    if (pose === 'walk1') { lLeg = 2; rLeg = -2; }
    px(ctx, 12 + lLeg, 24 + bob, 3, 6, p.outfitShade);
    px(ctx, 17 + rLeg, 24 + bob, 3, 6, p.outfitShade);
    px(ctx, 12 + lLeg, 29 + bob, 3, 2, '#1a1320'); // zapatos
    px(ctx, 17 + rLeg, 29 + bob, 3, 2, '#1a1320');

    // TORSO (chaqueta)
    px(ctx, 11, 16 + bob, 10, 9, p.outfit);
    px(ctx, 11, 16 + bob, 10, 2, p.outfitShade); // hombros
    px(ctx, 15, 17 + bob, 2, 7, p.accent);       // cremallera/detalle

    // BRAZOS
    if (pose === 'attack') {
      // brazo de ataque extendido al frente (lado de facing)
      const ax = f > 0 ? 20 : 7;
      px(ctx, ax, 17 + bob, 6, 3, p.outfit);
      px(ctx, ax + (f > 0 ? 5 : -2), 17 + bob, 3, 3, p.skin); // puño
      // brazo trasero
      px(ctx, f > 0 ? 8 : 21, 17 + bob, 3, 6, p.outfit);
    } else {
      let swing = (pose === 'walk0') ? 1 : (pose === 'walk1') ? -1 : 0;
      px(ctx, 8, 17 + bob + swing, 3, 6, p.outfit);
      px(ctx, 21, 17 + bob - swing, 3, 6, p.outfit);
      px(ctx, 8, 22 + bob + swing, 3, 2, p.skin);
      px(ctx, 21, 22 + bob - swing, 3, 2, p.skin);
    }

    // CABEZA
    px(ctx, 11, 7 + bob, 10, 9, p.skin);
    px(ctx, 11, 7 + bob, 10, 2, p.skinShade);
    // ojos
    const ey = 11 + bob;
    px(ctx, f > 0 ? 17 : 12, ey, 2, 2, p.eyes);
    px(ctx, f > 0 ? 13 : 18, ey, 1, 2, p.eyes);
    // PELO
    p.hairFn(ctx, p, bob, f);

    ctx.restore();
  }

  /* ---- Peinados por personaje ---- */
  const hairs = {
    yuji(ctx, p, bob, f) { // pelo rosado puntiagudo
      px(ctx, 10, 5 + bob, 12, 4, p.hair);
      px(ctx, 10, 4 + bob, 3, 4, p.hair);
      px(ctx, 14, 3 + bob, 3, 4, p.hair);
      px(ctx, 18, 4 + bob, 3, 4, p.hair);
      px(ctx, 10, 7 + bob, 2, 4, p.hairShade);
      px(ctx, 20, 7 + bob, 2, 4, p.hairShade);
    },
    nobara(ctx, p, bob, f) { // melena naranja corta con flequillo
      px(ctx, 9, 5 + bob, 14, 5, p.hair);
      px(ctx, 9, 9 + bob, 2, 6, p.hair);
      px(ctx, 21, 9 + bob, 2, 6, p.hair);
      px(ctx, 11, 8 + bob, 10, 2, p.hairShade); // flequillo
      px(ctx, 9, 5 + bob, 14, 1, p.accent);
    },
    megumi(ctx, p, bob, f) { // pelo negro pinchudo
      px(ctx, 10, 4 + bob, 12, 5, p.hair);
      px(ctx, 11, 3 + bob, 2, 3, p.hair);
      px(ctx, 14, 2 + bob, 2, 4, p.hair);
      px(ctx, 17, 3 + bob, 2, 3, p.hair);
      px(ctx, 20, 3 + bob, 2, 3, p.hair);
      px(ctx, 10, 8 + bob, 12, 1, p.hairShade);
    },
    gojo(ctx, p, bob, f) { // pelo blanco + venda azul (fallback procedural)
      px(ctx, 9, 4 + bob, 14, 5, p.hair);
      px(ctx, 9, 3 + bob, 4, 4, p.hair);
      px(ctx, 14, 2 + bob, 3, 4, p.hair);
      px(ctx, 19, 3 + bob, 4, 4, p.hair);
      px(ctx, 11, 10 + bob, 10, 2, p.accent); // venda
    }
  };

  const PALETTES = {
    yuji: { hair:'#f2879b', hairShade:'#c45c72', skin:'#f4c9a0', skinShade:'#d9a87f',
            outfit:'#2a2f3a', outfitShade:'#1c2029', accent:'#e34b5c', eyes:'#5a3a2a', hairFn:hairs.yuji },
    nobara: { hair:'#e8843c', hairShade:'#b85f24', skin:'#f6d0ac', skinShade:'#dcae86',
            outfit:'#2c2f3c', outfitShade:'#1d2029', accent:'#d94f6a', eyes:'#7a4520', hairFn:hairs.nobara },
    megumi: { hair:'#1c2233', hairShade:'#0d1018', skin:'#eec39a', skinShade:'#cfa074',
            outfit:'#23303a', outfitShade:'#16212a', accent:'#3a6b8c', eyes:'#243a4a', hairFn:hairs.megumi },
    gojo: { hair:'#f2f4ff', hairShade:'#c4c8e0', skin:'#f3cba2', skinShade:'#d7aa7e',
            outfit:'#141822', outfitShade:'#0b0e15', accent:'#3ca0ff', eyes:'#3ca0ff', hairFn:hairs.gojo },
    sukuna: { hair:'#e8616e', hairShade:'#b03a4a', skin:'#f0c49a', skinShade:'#d4a276',
            outfit:'#1b2230', outfitShade:'#10141d', accent:'#9c1828', eyes:'#1a1414', hairFn:hairs.megumi }
  };

  // Genera un set de frames para un personaje
  function buildCharacterSprites(key) {
    const pal = PALETTES[key];
    const poses = ['idle0', 'idle1', 'walk0', 'walk1', 'attack'];
    const out = {};
    for (const facing of [1, -1]) {
      out[facing] = {};
      for (const pose of poses) {
        const c = makeCanvas(S, S);
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        drawChibi(ctx, pal, pose, facing);
        out[facing][pose] = c;
      }
    }
    return out;
  }

  /* ---- Enemigos: espíritus malditos (curses) ---- */
  function buildCurse(kind) {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    px(ctx, 9, 27, 14, 3, 'rgba(0,0,0,0.3)');
    if (kind === 'grunt') {
      // ESPÍRITU MALDITO DE BAJO GRADO: blob amorfo gris-morado, boca dentada
      ctx.fillStyle = '#352c3e';
      ctx.beginPath(); ctx.arc(16, 17, 10, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(11, 12, 5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(22, 13, 4, 0, 7); ctx.fill();
      ctx.fillStyle = '#473a52'; ctx.beginPath(); ctx.arc(16, 15, 7, 0, 7); ctx.fill();
      // ojos dispares amarillentos
      px(ctx, 10, 12, 3, 3, '#e8d24a'); px(ctx, 18, 10, 4, 4, '#e8d24a');
      px(ctx, 11, 13, 1, 1, '#160c1e'); px(ctx, 19, 11, 2, 2, '#160c1e');
      // boca dentada
      px(ctx, 10, 19, 12, 5, '#140a18');
      ctx.fillStyle = '#e9e0d0';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(10 + i * 2.6, 19); ctx.lineTo(11.3 + i * 2.6, 23); ctx.lineTo(12.6 + i * 2.6, 19); ctx.fill(); }
    } else if (kind === 'fast') {
      // MALDICIÓN ÁGIL: cuerpo afilado rojo, ojo único, tentáculos
      ctx.fillStyle = '#6e1f2a';
      ctx.beginPath(); ctx.moveTo(16, 5); ctx.lineTo(23, 22); ctx.lineTo(9, 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8e2a38'; ctx.beginPath(); ctx.arc(16, 16, 5, 0, 7); ctx.fill();
      px(ctx, 13, 13, 7, 6, '#ffd24a');
      ctx.fillStyle = '#7a0010'; ctx.beginPath(); ctx.arc(16, 16, 2, 0, 7); ctx.fill();
      ctx.strokeStyle = '#6e1f2a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(10, 22); ctx.lineTo(7, 28); ctx.moveTo(16, 23); ctx.lineTo(16, 29); ctx.moveTo(22, 22); ctx.lineTo(25, 28); ctx.stroke();
      px(ctx, 12, 20, 2, 1, '#1a0008'); px(ctx, 18, 20, 2, 1, '#1a0008');
    } else if (kind === 'tank') {
      // PORTADOR DE DEDO (encarnación del dedo de Sukuna): carne marrón, varios ojos/bocas
      ctx.fillStyle = '#6b4a32'; ctx.beginPath(); ctx.arc(16, 17, 12, 0, 7); ctx.fill();
      ctx.fillStyle = '#7d5a3e'; ctx.beginPath(); ctx.arc(16, 15, 9, 0, 7); ctx.fill();
      [[10, 12], [20, 11], [14, 9], [22, 16], [9, 18]].forEach(([ex, ey]) => { px(ctx, ex, ey, 3, 3, '#f0e6c0'); px(ctx, ex + 1, ey + 1, 1, 1, '#101010'); });
      px(ctx, 11, 20, 10, 4, '#1a0e08');
      ctx.fillStyle = '#d8cba0';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(11 + i * 3, 20); ctx.lineTo(12.5 + i * 3, 23.5); ctx.lineTo(14 + i * 3, 20); ctx.fill(); }
      ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(8, 15); ctx.lineTo(12, 17); ctx.moveTo(24, 14); ctx.lineTo(20, 16); ctx.stroke();
    } else if (kind === 'jogo') {
      // JOGO — Grado Especial: cabeza de VOLCÁN con ojo y lava
      ctx.fillStyle = '#2c2530'; ctx.beginPath(); ctx.moveTo(8, 30); ctx.lineTo(11, 18); ctx.lineTo(21, 18); ctx.lineTo(24, 30); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a4332'; ctx.beginPath(); ctx.moveTo(7, 18); ctx.lineTo(16, 3); ctx.lineTo(25, 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6e5440'; ctx.beginPath(); ctx.moveTo(10, 18); ctx.lineTo(16, 6); ctx.lineTo(22, 18); ctx.closePath(); ctx.fill();
      px(ctx, 13, 3, 6, 3, '#ff7a1a'); px(ctx, 14, 1, 4, 2, '#ffd24a');
      ctx.strokeStyle = '#ff5a1a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(16, 7); ctx.lineTo(13, 14); ctx.moveTo(16, 7); ctx.lineTo(19, 13); ctx.stroke();
      px(ctx, 12, 12, 8, 4, '#1a0e08'); px(ctx, 15, 13, 3, 2, '#ffcf3a');
    } else if (kind === 'hanami') {
      // HANAMI — Grado Especial: maldición vegetal, pétalos y ojos redondos
      ctx.fillStyle = '#4f4226'; ctx.beginPath(); ctx.arc(16, 18, 10, 0, 7); ctx.fill();
      ctx.fillStyle = '#5f5230'; ctx.beginPath(); ctx.arc(16, 16, 7, 0, 7); ctx.fill();
      ctx.fillStyle = '#e8dcc0';
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ctx.save(); ctx.translate(16, 13); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, -7, 3, 5, 0, 0, 7); ctx.fill(); ctx.restore(); }
      ctx.fillStyle = '#caa86a'; ctx.beginPath(); ctx.arc(16, 13, 4, 0, 7); ctx.fill();
      px(ctx, 12, 11, 4, 4, '#ffffff'); px(ctx, 18, 11, 4, 4, '#ffffff'); px(ctx, 13, 12, 2, 2, '#2a1a0a'); px(ctx, 19, 12, 2, 2, '#2a1a0a');
      ctx.strokeStyle = '#3f3420'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(7, 19); ctx.lineTo(3, 23); ctx.moveTo(25, 19); ctx.lineTo(29, 23); ctx.stroke();
      px(ctx, 9, 21, 2, 2, '#5a8a3a'); px(ctx, 21, 21, 2, 2, '#5a8a3a');
    } else if (kind === 'mahito') {
      // MAHITO — Grado Especial: humanoide gris-azulado con costuras
      ctx.fillStyle = '#7e8895'; px(ctx, 11, 17, 10, 10, '#7e8895');
      ctx.beginPath(); ctx.arc(16, 18, 9, 0, 7); ctx.fillStyle = '#8a93a0'; ctx.fill();
      px(ctx, 11, 7, 10, 9, '#9aa3b0');
      // pelo gris desordenado (bob)
      px(ctx, 10, 5, 12, 4, '#b9c0cc'); px(ctx, 10, 7, 2, 5, '#b9c0cc'); px(ctx, 20, 7, 2, 5, '#b9c0cc');
      // costuras
      ctx.strokeStyle = '#2a3038'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(16, 8); ctx.lineTo(16, 15); ctx.moveTo(12, 11); ctx.lineTo(20, 11);
      ctx.moveTo(11, 20); ctx.lineTo(21, 20); ctx.moveTo(13, 24); ctx.lineTo(19, 24); ctx.stroke();
      [[16, 9], [16, 12], [14, 20], [18, 23]].forEach(([sx, sy]) => { px(ctx, sx, sy, 1, 2, '#2a3038'); px(ctx, sx - 1, sy + 1, 3, 1, '#2a3038'); });
      px(ctx, 12, 10, 2, 2, '#3aa0d0'); px(ctx, 18, 10, 2, 2, '#3aa0d0');
    }
    return c;
  }

  /* ---- Pickups ---- */
  function buildGem() {
    const c = makeCanvas(16, 16); const ctx = c.getContext('2d');
    ctx.fillStyle = '#3cc9ff';
    ctx.beginPath(); ctx.moveTo(8, 1); ctx.lineTo(15, 8); ctx.lineTo(8, 15); ctx.lineTo(1, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#bff0ff'; ctx.beginPath(); ctx.moveTo(8, 3); ctx.lineTo(8, 13); ctx.lineTo(4, 8); ctx.closePath(); ctx.fill();
    return c;
  }
  function buildCoin() {
    const c = makeCanvas(16, 16); const ctx = c.getContext('2d');
    ctx.fillStyle = '#b8860b'; ctx.beginPath(); ctx.arc(8, 8, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd86b'; ctx.beginPath(); ctx.arc(8, 8, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#8a6508'; ctx.font = 'bold 9px serif'; ctx.textAlign = 'center'; ctx.fillText('¥', 8, 11);
    return c;
  }

  // ====== GOJO SPRITESHEET ======
  // Cargamos la imagen real y definimos regiones aproximadas (slicing).
  // Si la imagen no carga (CORS/file), se usa el sprite procedural de Gojo.
  const gojoSheet = new Image();
  Assets.gojoReady = false;
  gojoSheet.onload = () => { Assets.gojoReady = true; };
  gojoSheet.onerror = () => { Assets.gojoReady = false; };
  // PNG con fondo transparente generado por tools/make-png.js (recorte limpio).
  gojoSheet.src = 'assets/gojo.png';
  Assets.gojoSheet = gojoSheet;

  // ====== SLICING FINO DEL SHEET DE GOJO ======
  // Coordenadas (en píxeles del JPEG original 454x1024) obtenidas por
  // análisis automático del spritesheet de FinhJ (ver carpeta tools/).
  // Gojo se renderiza con su arte REAL en juego (idle/walk/attack/hurt)
  // y sus técnicas usan los orbes reales (Azul/Morado) recortados del sheet.
  Assets.GOJO = {
    portrait: { x: 6, y: 8, w: 104, h: 95 },
    anims: {
      idle:   { y: 224, h: 38, frames: [[3,14],[22,14],[41,13],[59,13]] },
      walk:   { y: 274, h: 36, frames: [[3,17],[20,16],[43,13],[62,12],[82,11],[103,11],[124,16],[147,14]] },
      attack: { y: 644, h: 38, frames: [[4,13],[24,20],[52,24],[88,28],[120,27]] },
      punch:  { y: 596, h: 40, frames: [[4,15],[26,20],[51,18],[75,25],[104,25],[132,17]] },
      hurt:   { y: 496, h: 43, frames: [[5,19],[29,21],[55,21]] },
      // Expansión de Dominio: Gojo formando el signo de manos (mudra)
      domain: { y: 832, h: 40, frames: [[4,15],[27,19],[50,16],[77,18]] }
    },
    fx: {
      blue:        { x: 263, y: 782, w: 29, h: 29 },   // Maximum Output: Blue
      purpleBurst: { x: 257, y: 873, w: 52, h: 52 },   // Hollow: Purple 200%
      purpleDome:  { x: 318, y: 960, w: 70, h: 50 },   // núcleo del Dominio
      redBlue:     { x: 191, y: 958, w: 54, h: 38 }     // círculos Rojo+Azul
    }
  };

  // Dibuja un frame de Gojo desde el sheet, anclado en pies (bottom-center),
  // escalado a una altura objetivo y volteado según 'facing'.
  Assets.drawGojoSprite = function (ctx, anim, frameIdx, cx, footY, targetH, facing) {
    const A = Assets.GOJO.anims[anim] || Assets.GOJO.anims.idle;
    const fr = A.frames[frameIdx % A.frames.length];
    const sx = fr[0], sy = A.y, sw = fr[1], sh = A.h;
    const scale = targetH / sh;
    const dw = sw * scale, dh = sh * scale;
    ctx.save();
    ctx.translate(cx, footY);
    if (facing < 0) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(Assets.gojoSheet, sx, sy, sw, sh, -dw / 2, -dh, dw, dh);
    ctx.restore();
  };

  // ====== SUKUNA (Shibuya) — sheet de Delthablack ======
  const sukunaSheet = new Image();
  Assets.sukunaReady = false;
  sukunaSheet.onload = () => { Assets.sukunaReady = true; };
  sukunaSheet.onerror = () => { Assets.sukunaReady = false; };
  sukunaSheet.src = 'assets/sukuna.png';
  Assets.sukunaSheet = sukunaSheet;

  // helper: genera 'count' frames repartidos uniformemente en [x0,x1]
  function evenFrames(x0, x1, count) {
    const step = (x1 - x0) / count, w = Math.round(step * 0.92), out = [];
    for (let i = 0; i < count; i++) out.push([Math.round(x0 + i * step), w]);
    return out;
  }

  Assets.SUKUNA = {
    // Portada: el render grande de Sukuna con fuego (cara + torso)
    portrait: { x: 1230, y: 370, w: 340, h: 340 },
    anims: {
      idle:   { y: 410, h: 60, frames: [[11, 25], [37, 25], [67, 23], [95, 23]] },
      walk:   { y: 497, h: 66, frames: [[37, 27], [71, 26], [108, 24], [143, 22], [175, 22], [207, 26], [243, 26], [278, 24], [311, 22]] },
      punch:  { y: 1241, h: 58, frames: [[6, 33], [49, 38], [92, 42], [150, 45]] },
      // Desmantelar/Cortar: frames de tajo (Dismantle/Kai)
      slash:  { y: 1766, h: 72, frames: [[12, 36], [225, 38], [282, 37], [338, 47]] },
      // Fūga: sello de manos
      fugaSign: { y: 1939, h: 80, frames: [[8, 26], [37, 28], [96, 31], [132, 24], [161, 28], [194, 30]] },
      // Fūga: disparo de la flecha de fuego
      fugaShoot: { y: 2134, h: 72, frames: [[8, 40], [61, 41], [118, 42], [168, 67]] },
      // Dominio: Santuario Malévolo — sello de manos
      domainSign: { y: 2250, h: 60, frames: [[8, 23], [37, 28], [75, 32], [118, 24], [151, 24], [184, 24], [217, 24]] }
    },
    fx: {
      // frames de fuego (sobre negro → dibujar en aditivo)
      fire: [{ x: 533, y: 2033, w: 160, h: 93 }, { x: 722, y: 2033, w: 160, h: 93 }, { x: 904, y: 2033, w: 160, h: 93 }, { x: 1081, y: 2033, w: 160, h: 93 }],
      // Santuario Malévolo (伏魔御厨子)
      shrine: { x: 11, y: 2330, w: 274, h: 295 }
    }
  };

  Assets.drawSukunaSprite = function (ctx, anim, frameIdx, cx, footY, targetH, facing) {
    const A = Assets.SUKUNA.anims[anim] || Assets.SUKUNA.anims.idle;
    const fr = A.frames[((frameIdx % A.frames.length) + A.frames.length) % A.frames.length];
    const sx = fr[0], sy = A.y, sw = fr[1], sh = A.h;
    const scale = targetH / sh, dw = sw * scale, dh = sh * scale;
    ctx.save(); ctx.translate(cx, footY);
    if (facing < 0) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(Assets.sukunaSheet, sx, sy, sw, sh, -dw / 2, -dh, dw, dh);
    ctx.restore();
  };

  // Dibuja una región FX del sheet de Sukuna (fuego: additive=true; santuario: false)
  Assets.drawSukunaFx = function (ctx, region, x, y, size, rot, additive) {
    const r = region; const scale = size / Math.max(r.w, r.h);
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
    if (additive) ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(Assets.sukunaSheet, r.x, r.y, r.w, r.h, -r.w * scale / 2, -r.h * scale / 2, r.w * scale, r.h * scale);
    ctx.restore();
  };

  // Dibuja un orbe/efecto real del sheet centrado en (x,y) con tamaño 'size'.
  Assets.drawGojoFx = function (ctx, fxName, x, y, size, rot) {
    const r = Assets.GOJO.fx[fxName]; if (!r) return false;
    const scale = size / Math.max(r.w, r.h);
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(Assets.gojoSheet, r.x, r.y, r.w, r.h, -r.w * scale / 2, -r.h * scale / 2, r.w * scale, r.h * scale);
    ctx.restore();
    return true;
  };

  // ====== API pública ======
  Assets.sprites = {};
  Assets.curses = {};
  Assets.build = function () {
    ['yuji', 'nobara', 'megumi', 'gojo', 'sukuna'].forEach(k => { Assets.sprites[k] = buildCharacterSprites(k); });
    ['grunt', 'fast', 'tank', 'jogo', 'hanami', 'mahito'].forEach(k => { Assets.curses[k] = buildCurse(k); });
    Assets.gem = buildGem();
    Assets.coin = buildCoin();
  };

  // Dibuja un retrato grande para las tarjetas del menú
  Assets.drawPortrait = function (key, canvas) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Gojo: usa el retrato recortado del spritesheet real si ya cargó
    if (key === 'gojo' && Assets.gojoReady) {
      const r = Assets.GOJO.portrait;
      const sc = Math.min(canvas.width / r.w, canvas.height / r.h);
      const dw = r.w * sc, dh = r.h * sc;
      ctx.drawImage(Assets.gojoSheet, r.x, r.y, r.w, r.h,
        (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
      return;
    }
    if (key === 'sukuna' && Assets.sukunaReady) {
      const r = Assets.SUKUNA.portrait;
      const sc = Math.min(canvas.width / r.w, canvas.height / r.h);
      const dw = r.w * sc, dh = r.h * sc;
      ctx.drawImage(Assets.sukunaSheet, r.x, r.y, r.w, r.h,
        (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
      return;
    }
    const spr = Assets.sprites[key][1]['idle0'];
    const sc = canvas.width / S;
    ctx.drawImage(spr, 0, 0, S, S, 0, 0, S * sc, S * sc);
  };

  Assets.SIZE = S;
  window.Assets = Assets;
})();
