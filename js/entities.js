/* ============================================================
   entities.js — clases del mundo. Game.js las orquesta.
   ============================================================ */
(function () {
  const S = 32;

  /* Orbe de energía maldita totalmente procedural y animado.
     fx: 'blue' (atrae), 'red' (repele), 'purple' (hollow). */
  function drawCursedOrb(ctx, x, y, radius, fx, color, t, dir) {
    const pulse = 1 + Math.sin(t * 22) * 0.12;
    const r = radius * pulse;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = 'lighter';

    // halo exterior
    const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.1);
    glow.addColorStop(0, color);
    glow.addColorStop(0.5, color + '');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, r * 2.1, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;

    // anillos de energía giratorios
    ctx.lineWidth = Math.max(1.5, r * 0.12);
    ctx.strokeStyle = color;
    for (let i = 0; i < 2; i++) {
      const a0 = t * (i ? -5 : 6) + i * 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * (1.15 + i * 0.28), a0, a0 + Math.PI * 1.2);
      ctx.stroke();
    }

    if (fx === 'red') {
      // REPULSIÓN: púas hacia afuera
      ctx.strokeStyle = '#ffd0d0'; ctx.lineWidth = Math.max(1, r * 0.1);
      for (let i = 0; i < 8; i++) {
        const a = t * 4 + i * Math.PI / 4;
        const o1 = r * 1.2, o2 = r * (1.7 + Math.sin(t * 12 + i) * 0.2);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * o1, Math.sin(a) * o1);
        ctx.lineTo(Math.cos(a) * o2, Math.sin(a) * o2);
        ctx.stroke();
      }
    } else if (fx === 'blue') {
      // ATRACCIÓN: partículas espiral entrando
      ctx.fillStyle = '#cfeaff';
      for (let i = 0; i < 6; i++) {
        const a = -t * 7 + i * Math.PI / 3;
        const dd = r * (1.9 - ((t * 1.5 + i * 0.16) % 1) * 1.4);
        ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.arc(Math.cos(a) * dd, Math.sin(a) * dd, Math.max(1, r * 0.13), 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (fx === 'purple') {
      // HOLLOW: crepitar de relámpagos
      ctx.strokeStyle = '#e8c8ff'; ctx.lineWidth = Math.max(1, r * 0.08);
      for (let k = 0; k < 4; k++) {
        const base = t * 3 + k * 1.7;
        ctx.beginPath();
        let px2 = 0, py2 = 0; ctx.moveTo(0, 0);
        for (let s = 1; s <= 4; s++) {
          const a = base + (Math.random() - .5) * 1.2;
          const dd = r * (0.5 + s * 0.45);
          px2 = Math.cos(a) * dd; py2 = Math.sin(a) * dd;
          ctx.lineTo(px2, py2);
        }
        ctx.stroke();
      }
    }

    // núcleo brillante
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.1);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.45, color);
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.1, 0, 7); ctx.fill();

    ctx.restore();
  }

  class Player {
    constructor(charKey, stats) {
      this.char = Characters[charKey];
      this.key = charKey;
      this.x = 0; this.y = 0;
      this.facing = 1;
      this.maxhp = this.char.base.hp;
      this.hp = this.maxhp;
      this.speed = this.char.base.speed;
      this.dead = false;
      this.anim = 0; this.pose = 'idle0'; this.moving = false;
      this.hurtT = 0;
      this.radius = 12;
    }
    update(dt, input, frozen) {
      const m = frozen ? { x: 0, y: 0 } : input.move();
      this.moving = m.x !== 0 || m.y !== 0;
      if (m.x) this.facing = m.x < 0 ? -1 : 1;
      this.x += m.x * this.speed * dt;
      this.y += m.y * this.speed * dt;
      this.anim += dt * (this.moving ? 8 : 3);
      if (this.moving) this.pose = (Math.floor(this.anim) % 2) ? 'walk0' : 'walk1';
      else this.pose = (Math.floor(this.anim) % 2) ? 'idle0' : 'idle1';
      if (this.hurtT > 0) this.hurtT -= dt;
      if (this.domainT > 0) this.domainT -= dt;
      if (this.castT > 0) this.castT -= dt;
    }
    draw(ctx, cam) {
      const blink = this.hurtT > 0 && Math.floor(this.hurtT * 30) % 2;
      if (blink) ctx.globalAlpha = 0.4;
      // Gojo: arte REAL del spritesheet
      if (this.key === 'gojo' && Assets.gojoReady) {
        let anim, fi;
        if (this.castT > 0) {
          // lanzando la técnica: recorre los frames de empuje (no se queda fijo)
          anim = 'attack';
          const frames = Assets.GOJO.anims.attack.frames.length;
          const k = 1 - this.castT / (this.castDur || 1);   // 0..1
          fi = Math.min(frames - 1, Math.floor(k * frames * 1.4));
        } else if (this.attackT > 0) {
          anim = (this.attackKind === 'punch') ? 'punch' : 'attack';
          const frames = Assets.GOJO.anims[anim].frames.length;
          const k = 1 - Math.max(0, this.attackT) / (this.attackDur || 0.18);
          fi = Math.min(frames - 1, Math.floor(k * frames));
        } else if (this.hurtT > 0.45) {
          anim = 'hurt'; fi = Math.floor(this.anim);
        } else if (this.moving) {
          anim = 'walk'; fi = Math.floor(this.anim);
        } else {
          anim = 'idle'; fi = Math.floor(this.anim * 0.5);
        }
        const cx = this.x - cam.x, footY = this.y - cam.y + 18;
        Assets.drawGojoSprite(ctx, anim, fi, cx, footY, 46, this.facing);
        // sangre por la nariz tras la sobrecarga cerebral (límite de dominios)
        if (this.nosebleed) {
          const nx = cx + this.facing * 2, ny = this.y - cam.y - 15;
          const len = 6 + (Math.floor(performance.now() / 220) % 4);
          ctx.fillStyle = '#b00018';
          ctx.fillRect(nx, ny, 2, len);
          ctx.fillRect(nx - 1, ny + len, 4, 3);
        }
        ctx.globalAlpha = 1;
        return;
      }
      // SUKUNA: arte real de su spritesheet
      if (this.key === 'sukuna' && Assets.sukunaReady) {
        let anim = 'idle', fi = 0;
        if (this.domainT > 0) {
          anim = 'domainSign';
          const frames = Assets.SUKUNA.anims.domainSign.frames.length;
          fi = Math.floor((1 - this.domainT / (this.domainDur || 2.6)) * frames);
        } else if (this.castT > 0) {
          anim = this.castAnim || 'fugaSign';
          const frames = Assets.SUKUNA.anims[anim].frames.length;
          fi = Math.min(frames - 1, Math.floor((1 - this.castT / (this.castDur || 1)) * frames));
        } else if (this.attackT > 0) {
          anim = (this.attackKind === 'punch') ? 'punch' : 'slash';
          const frames = Assets.SUKUNA.anims[anim].frames.length;
          fi = Math.min(frames - 1, Math.floor((1 - Math.max(0, this.attackT) / (this.attackDur || 0.18)) * frames));
        } else if (this.moving) { anim = 'walk'; fi = Math.floor(this.anim); }
        else { anim = 'idle'; fi = Math.floor(this.anim * 0.5); }
        const cx = this.x - cam.x, footY = this.y - cam.y + 20;
        Assets.drawSukunaSprite(ctx, anim, fi, cx, footY, 56, this.facing);
        ctx.globalAlpha = 1;
        return;
      }
      const spr = Assets.sprites[this.key][this.facing][this.attackT > 0 ? 'attack' : this.pose];
      const sx = this.x - cam.x - S / 2, sy = this.y - cam.y - S / 2;
      ctx.drawImage(spr, sx, sy);
      ctx.globalAlpha = 1;
    }
  }

  class Enemy {
    constructor(kind, x, y, def) {
      this.kind = kind; this.x = x; this.y = y;
      this.maxhp = def.hp; this.hp = def.hp;
      this.speed = def.speed; this.dmg = def.dmg; this.xp = def.xp; this.gold = def.gold;
      this.radius = def.radius || 12;
      this.scale = def.scale || 1; this.big = !!def.big;
      this.vx = 0; this.vy = 0;
      this.marked = false; this.markT = 0;
      this.hitT = 0; this.dead = false;
      this.anim = Math.random() * 6;
    }
    update(dt, px, py) {
      // knockback decay
      this.x += this.vx * dt; this.y += this.vy * dt;
      this.vx *= 0.86; this.vy *= 0.86;
      // perseguir al jugador
      const dx = px - this.x, dy = py - this.y;
      const d = Math.hypot(dx, dy) || 1;
      this.x += (dx / d) * this.speed * dt;
      this.y += (dy / d) * this.speed * dt;
      this.anim += dt * 6;
      if (this.hitT > 0) this.hitT -= dt;
      if (this.markT > 0) { this.markT -= dt; if (this.markT <= 0) this.marked = false; }
    }
    draw(ctx, cam) {
      const spr = Assets.curses[this.kind];
      const bob = Math.sin(this.anim) * 1.5;
      const size = S * this.scale;
      const sx = this.x - cam.x - size / 2, sy = this.y - cam.y - size / 2 + bob;
      if (this.hitT > 0) { ctx.globalAlpha = 0.9; ctx.filter = 'brightness(2.2)'; }
      ctx.drawImage(spr, sx, sy, size, size);
      ctx.filter = 'none'; ctx.globalAlpha = 1;
      if (this.marked) {
        ctx.strokeStyle = '#ff5a8a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(this.x - cam.x, this.y - cam.y, this.radius + 4, 0, 7); ctx.stroke();
      }
      // barra de vida para portadores de dedo y grados especiales
      if (this.big) {
        const w = this.scale >= 1.6 ? 46 : 28;
        ctx.fillStyle = '#000a'; ctx.fillRect(this.x - cam.x - w / 2, sy - 6, w, 4);
        ctx.fillStyle = '#ff4b6a'; ctx.fillRect(this.x - cam.x - w / 2, sy - 6, w * (this.hp / this.maxhp), 4);
      }
    }
  }

  class Projectile {
    constructor(x, y, ang, speed, dmg, opts) {
      this.x = x; this.y = y;
      this.vx = Math.cos(ang) * speed; this.vy = Math.sin(ang) * speed;
      this.dmg = dmg; this.o = opts || {};
      this.life = this.o.life || 1; this.pierce = this.o.pierce || 1;
      this.radius = this.o.radius || 8; this.hit = new Set(); this.dead = false;
      this.t = 0;
    }
    update(dt, G) {
      this.x += this.vx * dt; this.y += this.vy * dt;
      this.life -= dt; this.t += dt;
      if (this.life <= 0) this.dead = true;
      // estela de energía (partículas que quedan atrás)
      if (this.o.kind === 'orb' || this.o.kind === 'fire') {
        this._trailAcc = (this._trailAcc || 0) + dt;
        const rate = this.o.kind === 'fire' ? 0.015 : (this.o.fx === 'purple' ? 0.012 : 0.03);
        while (this._trailAcc >= rate) {
          this._trailAcc -= rate;
          const jitter = this.radius * 0.5;
          const p = new Particle(
            this.x - this.vx * 0.02 + (Math.random() - .5) * jitter,
            this.y - this.vy * 0.02 + (Math.random() - .5) * jitter,
            this.o.color, { speed: 8, life: 0.25 + Math.random() * 0.2, size: 2 + Math.random() * 2 });
          G.particles.push(p);
        }
      }
      // efecto pull (azul) atrae enemigos
      if (this.o.pull) {
        G.enemies.forEach(e => {
          const dx = this.x - e.x, dy = this.y - e.y, d = Math.hypot(dx, dy);
          if (d < this.radius * 3 && d > 1) { e.vx += (dx / d) * this.o.pull * dt * 6; e.vy += (dy / d) * this.o.pull * dt * 6; }
        });
      }
    }
    draw(ctx, cam) {
      const x = this.x - cam.x, y = this.y - cam.y;
      const o = this.o;
      ctx.save();
      if (o.kind === 'nail') {
        ctx.strokeStyle = o.color; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - this.vx * 0.012, y - this.vy * 0.012); ctx.stroke();
      } else if (o.kind === 'slash') {
        // tajo (Desmantelar): cuchilla alargada en la dirección de avance
        const ang = Math.atan2(this.vy, this.vx);
        ctx.translate(x, y); ctx.rotate(ang);
        ctx.fillStyle = o.color; ctx.globalAlpha = .9;
        ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(10, -4); ctx.lineTo(20, 0); ctx.lineTo(10, 4); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = .5; ctx.fillStyle = '#fff'; ctx.fillRect(-14, -1, 26, 2);
      } else if (o.kind === 'fire') {
        // FLECHA DE FUEGO (Fūga): fuego real del sheet + halo, en aditivo
        const r = this.radius + Math.sin(this.t * 24) * 2;
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(x, y, 1, x, y, r * 1.9);
        g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#ff9a1a'); g.addColorStop(0.7, '#ff3a0a'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.9, 0, 7); ctx.fill();
        if (Assets.sukunaReady) {
          const fr = Assets.SUKUNA.fx.fire[Math.floor(this.t * 18) % Assets.SUKUNA.fx.fire.length];
          Assets.drawSukunaFx(ctx, fr, x, y, r * 3.4, Math.atan2(this.vy, this.vx), true);
        }
      } else {
        // ===== ORBE DE ENERGÍA MALDITA (procedural y animado) =====
        drawCursedOrb(ctx, x, y, this.radius, o.fx || 'blue', o.color, this.t, Math.atan2(this.vy, this.vx));
      }
      ctx.restore();
    }
  }

  // Melee transitorio (arco de golpe)
  class Melee {
    constructor(x, y, facing, reach, arc, dmg, opts) {
      this.x = x; this.y = y; this.facing = facing; this.reach = reach; this.arc = arc;
      this.dmg = dmg; this.o = opts || {}; this.life = opts.life || 0.16; this.maxLife = this.life;
      this.hit = new Set(); this.dead = false;
      this.dir = facing > 0 ? 0 : Math.PI;
    }
    update(dt) { this.life -= dt; if (this.life <= 0) this.dead = true; }
    contains(e) {
      const dx = e.x - this.x, dy = e.y - this.y; const d = Math.hypot(dx, dy);
      if (d > this.reach + e.radius) return false;
      let a = Math.atan2(dy, dx) - this.dir;
      while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
      return Math.abs(a) < this.arc / 2;
    }
    draw(ctx, cam) {
      const x = this.x - cam.x, y = this.y - cam.y;
      const k = this.life / this.maxLife;
      ctx.save(); ctx.globalAlpha = k * 0.8;
      ctx.fillStyle = this.o.color || '#fff';
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.arc(x, y, this.reach * (1.1 - k * 0.2), this.dir - this.arc / 2, this.dir + this.arc / 2);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  class Shikigami { // perro divino que orbita y muerde
    constructor(player, idx, total, dmg) {
      this.p = player; this.idx = idx; this.total = total; this.dmg = dmg;
      this.ang = (idx / total) * Math.PI * 2; this.dist = 46;
      this.x = player.x; this.y = player.y; this.radius = 10; this.cd = 0;
      this.dead = false; this.life = 6; // viven 6s y se renuevan
    }
    update(dt, G) {
      this.life -= dt; if (this.life <= 0) { this.dead = true; return; }
      this.ang += dt * 2.4;
      // busca enemigo cercano para abalanzarse
      const t = G.nearestEnemy(this.p.x, this.p.y, 180);
      let tx, ty;
      if (t) { tx = t.x; ty = t.y; }
      else { tx = this.p.x + Math.cos(this.ang) * this.dist; ty = this.p.y + Math.sin(this.ang) * this.dist; }
      this.x += (tx - this.x) * Math.min(1, dt * 7);
      this.y += (ty - this.y) * Math.min(1, dt * 7);
      this.cd -= dt;
      if (this.cd <= 0) {
        G.enemies.forEach(e => {
          if (Math.hypot(e.x - this.x, e.y - this.y) < e.radius + this.radius) {
            G.damage(e, this.dmg, { color: '#7ad0ff' }); this.cd = 0.35;
          }
        });
      }
    }
    draw(ctx, cam) {
      const x = this.x - cam.x, y = this.y - cam.y;
      ctx.fillStyle = '#0e1822'; ctx.beginPath(); ctx.ellipse(x, y, 11, 8, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#1c2c3a'; ctx.beginPath(); ctx.arc(x + 6, y - 3, 5, 0, 7); ctx.fill();
      ctx.fillStyle = '#7ad0ff'; ctx.fillRect(x + 7, y - 4, 2, 2);
      // orejas
      ctx.fillStyle = '#0e1822'; ctx.fillRect(x + 3, y - 9, 2, 3); ctx.fillRect(x + 8, y - 9, 2, 3);
    }
  }

  // Orbe PÚRPURA que orbita a Gojo causando daño masivo en su área
  class PurpleOrbiter {
    constructor(player, dmg, life, stats) {
      this.p = player; this.dmg = dmg; this.life = life; this.max = life;
      const area = (stats && stats.area) || 1;
      this.ang = 0; this.dist = 80 * area; this.radius = 28 * area;
      this.x = player.x; this.y = player.y; this.cd = 0; this.t = 0; this.dead = false;
    }
    update(dt, G) {
      this.life -= dt; this.t += dt;
      if (this.life <= 0) { this.dead = true; return; }
      this.ang += dt * 3.2;
      this.x = this.p.x + Math.cos(this.ang) * this.dist;
      this.y = this.p.y + Math.sin(this.ang) * this.dist;
      this.cd -= dt;
      if (this.cd <= 0) {
        this.cd = 0.12;
        G.enemiesInRadius(this.x, this.y, this.radius).forEach(e => {
          G.damage(e, this.dmg, { color: '#c77bff' });
          const a = Math.atan2(e.y - this.y, e.x - this.x);
          e.vx += Math.cos(a) * 140; e.vy += Math.sin(a) * 140;
        });
      }
      if (Math.random() < 0.6) G.particles.push(new Particle(this.x, this.y, '#a23cff', { speed: 12, life: 0.3, size: 3 }));
    }
    draw(ctx, cam) {
      drawCursedOrb(ctx, this.x - cam.x, this.y - cam.y, this.radius, 'purple', '#a23cff', this.t, this.ang);
    }
  }

  class Pickup {
    constructor(x, y, type, value) { this.x = x; this.y = y; this.type = type; this.value = value; this.dead = false; this.t = Math.random() * 6; this.vacuum = false; }
    update(dt, p) {
      this.t += dt;
      const d = Math.hypot(p.x - this.x, p.y - this.y);
      const reach = 26 * ((p.stats && p.stats.magnet) || 1);
      if (d < reach || this.vacuum) this.vacuum = true;
      if (this.vacuum) {
        const a = Math.atan2(p.y - this.y, p.x - this.x);
        this.x += Math.cos(a) * 380 * dt; this.y += Math.sin(a) * 380 * dt;
      }
    }
    draw(ctx, cam) {
      const spr = this.type === 'coin' ? Assets.coin : Assets.gem;
      ctx.drawImage(spr, this.x - cam.x - 8, this.y - cam.y - 8 + Math.sin(this.t * 4) * 2);
    }
  }

  class Particle {
    constructor(x, y, color, opts) {
      opts = opts || {};
      this.x = x; this.y = y;
      const a = opts.ang != null ? opts.ang : Math.random() * 7;
      const sp = opts.speed != null ? opts.speed : 40 + Math.random() * 120;
      this.vx = Math.cos(a) * sp; this.vy = Math.sin(a) * sp;
      this.life = opts.life || (0.3 + Math.random() * 0.4); this.maxLife = this.life;
      this.color = color; this.size = opts.size || (2 + Math.random() * 3); this.dead = false;
    }
    update(dt) { this.x += this.vx * dt; this.y += this.vy * dt; this.vx *= .9; this.vy *= .9; this.life -= dt; if (this.life <= 0) this.dead = true; }
    draw(ctx, cam) {
      ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
      ctx.fillStyle = this.color;
      ctx.fillRect(this.x - cam.x - this.size / 2, this.y - cam.y - this.size / 2, this.size, this.size);
      ctx.globalAlpha = 1;
    }
  }

  class FloatText {
    constructor(x, y, text, color) { this.x = x; this.y = y; this.text = text; this.color = color; this.life = 0.8; this.dead = false; }
    update(dt) { this.y -= 30 * dt; this.life -= dt; if (this.life <= 0) this.dead = true; }
    draw(ctx, cam) {
      ctx.globalAlpha = Math.min(1, this.life * 2);
      ctx.fillStyle = this.color; ctx.font = 'bold 14px Trebuchet MS'; ctx.textAlign = 'center';
      ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(this.text, this.x - cam.x, this.y - cam.y);
      ctx.fillText(this.text, this.x - cam.x, this.y - cam.y);
      ctx.globalAlpha = 1; ctx.textAlign = 'left';
    }
  }

  window.Ent = { Player, Enemy, Projectile, Melee, Shikigami, PurpleOrbiter, Pickup, Particle, FloatText };
})();
