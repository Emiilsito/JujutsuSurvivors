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
            outfit:'#141822', outfitShade:'#0b0e15', accent:'#3ca0ff', eyes:'#3ca0ff', hairFn:hairs.gojo }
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
    if (kind === 'grunt') { // mancha morada con ojos
      ctx.fillStyle = '#4a2b6e';
      ctx.beginPath(); ctx.arc(16, 16, 9, 0, 7); ctx.fill();
      ctx.fillStyle = '#6a3b9e';
      ctx.beginPath(); ctx.arc(16, 14, 6, 0, 7); ctx.fill();
      px(ctx, 12, 13, 3, 3, '#ffe34b'); px(ctx, 18, 13, 3, 3, '#ffe34b');
      px(ctx, 13, 14, 1, 1, '#000'); px(ctx, 19, 14, 1, 1, '#000');
      px(ctx, 12, 20, 8, 2, '#1a0d28');
    } else if (kind === 'fast') { // rojo, delgado
      ctx.fillStyle = '#7a1f2a';
      ctx.beginPath(); ctx.moveTo(16, 6); ctx.lineTo(24, 24); ctx.lineTo(8, 24); ctx.closePath(); ctx.fill();
      px(ctx, 12, 15, 3, 3, '#ff4b4b'); px(ctx, 18, 15, 3, 3, '#ff4b4b');
      px(ctx, 11, 21, 10, 2, '#3a0a10');
    } else if (kind === 'tank') { // gordo azul-gris
      ctx.fillStyle = '#34405a';
      ctx.beginPath(); ctx.arc(16, 17, 11, 0, 7); ctx.fill();
      ctx.fillStyle = '#48587a';
      ctx.beginPath(); ctx.arc(16, 15, 8, 0, 7); ctx.fill();
      px(ctx, 11, 14, 4, 4, '#cfe0ff'); px(ctx, 18, 14, 4, 4, '#cfe0ff');
      px(ctx, 12, 15, 2, 2, '#000'); px(ctx, 19, 15, 2, 2, '#000');
      px(ctx, 10, 22, 12, 3, '#1a2030');
    } else if (kind === 'boss') { // especial maldición de grado alto
      ctx.fillStyle = '#2a0e3e';
      ctx.beginPath(); ctx.arc(16, 16, 13, 0, 7); ctx.fill();
      ctx.fillStyle = '#6a1f4e';
      ctx.beginPath(); ctx.arc(16, 14, 9, 0, 7); ctx.fill();
      px(ctx, 10, 12, 4, 4, '#ff2b6e'); px(ctx, 18, 12, 4, 4, '#ff2b6e');
      px(ctx, 11, 13, 2, 2, '#fff'); px(ctx, 19, 13, 2, 2, '#fff');
      // cuernos
      px(ctx, 8, 4, 3, 6, '#1a0820'); px(ctx, 21, 4, 3, 6, '#1a0820');
      px(ctx, 10, 21, 12, 4, '#0e0418');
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
    ['yuji', 'nobara', 'megumi', 'gojo'].forEach(k => { Assets.sprites[k] = buildCharacterSprites(k); });
    ['grunt', 'fast', 'tank', 'boss'].forEach(k => { Assets.curses[k] = buildCurse(k); });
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
    const spr = Assets.sprites[key][1]['idle0'];
    const sc = canvas.width / S;
    ctx.drawImage(spr, 0, 0, S, S, 0, 0, S * sc, S * sc);
  };

  Assets.SIZE = S;
  window.Assets = Assets;
})();
