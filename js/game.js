/* ============================================================
   game.js — Motor del juego: bucle, oleadas, niveles, cámara,
   y los helpers que invocan las técnicas de los personajes.
   ============================================================ */
(function () {
  const W = 960, H = 540;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const Game = {
    state: 'menu',
    enemies: [], projectiles: [], melees: [], shikigami: [],
    pickups: [], particles: [], texts: [], effects: [], timers: [],
    cam: { x: 0, y: 0, sx: 0, sy: 0 },
    time: 0, kills: 0, runGold: 0,
    onLevelUp: null, onGameOver: null
  };

  /* ---------- Configuración de progresión ---------- */
  const WIN_TIME = 600; // 10 minutos = victoria

  const UPGRADES = [
    { id: 'power', ico: '⚔', name: 'Energía Maldita', desc: '+18% daño', max: 8, apply: s => s.power += 0.18 },
    { id: 'cd', ico: '⚡', name: 'Velocidad de técnica', desc: '-12% recarga ataque', max: 6, apply: s => s.cdMult *= 0.88 },
    { id: 'area', ico: '💥', name: 'Alcance', desc: '+20% área', max: 6, apply: s => s.area += 0.20 },
    { id: 'multishot', ico: '✴', name: 'Proyectil extra', desc: '+1 proyectil', max: 4, apply: s => s.multishot += 1 },
    { id: 'pierce', ico: '➤', name: 'Perforación', desc: '+1 atraviesa', max: 4, apply: s => s.pierce += 1 },
    { id: 'speed', ico: '🌀', name: 'Agilidad', desc: '+12% velocidad', max: 5, apply: s => s.moveMult += 0.12 },
    { id: 'maxhp', ico: '❤', name: 'Vitalidad', desc: '+25 vida máx (cura)', max: 6, apply: (s, p) => { p.maxhp += 25; p.hp = Math.min(p.maxhp, p.hp + 25); } },
    { id: 'regen', ico: '✚', name: 'Regeneración', desc: '+0.6 vida/s', max: 5, apply: s => s.regen += 0.6 },
    { id: 'magnet', ico: '🧲', name: 'Imán', desc: '+40% recogida', max: 4, apply: s => s.magnet += 0.4 },
    { id: 'energy', ico: '🌀', name: 'Flujo de Energía Maldita', desc: '-1.5s de recarga de energía', max: 4,
      apply: (s, p) => { p.rechargeTime = Math.max(3, p.rechargeTime - 1.5); } },
    // ---- Desbloqueos de técnica de Gojo (aparecen como mejora) ----
    { id: 'gojoBlue', ico: '🔵', name: 'Cursed Technique: Azul', desc: 'Añade el orbe Azul (atrae enemigos) a tu rotación de ataque',
      max: 1, priority: true, cond: p => p.key === 'gojo' && !p.gojoBlue, apply: (s, p) => { p.gojoBlue = true; } },
    { id: 'gojoRed', ico: '🔴', name: 'Técnica Inversa: Rojo', desc: 'Añade el orbe Rojo (repulsión, gran empuje) a tu rotación',
      max: 1, priority: true, cond: p => p.key === 'gojo' && p.gojoBlue && !p.gojoRed, apply: (s, p) => { p.gojoRed = true; } }
  ];

  function freshStats() {
    return { power: 1, cdMult: 1, area: 1, multishot: 0, pierce: 0, moveMult: 1, regen: 0, magnet: 1 };
  }

  /* ---------- Inicio de partida ---------- */
  Game.start = function (charKey) {
    this.enemies.length = 0; this.projectiles.length = 0; this.melees.length = 0;
    this.shikigami.length = 0; this.pickups.length = 0; this.particles.length = 0;
    this.texts.length = 0; this.effects.length = 0; this.timers.length = 0;
    this.orbiters = []; // orbes que orbitan al jugador (Púrpura)
    this.time = 0; this.kills = 0; this.runGold = 0;
    this.spawnAcc = 0; this.bossT = 0;
    this.upgLevels = {};

    const p = new Ent.Player(charKey, null);
    p.x = 0; p.y = 0;
    p.stats = freshStats();
    p.attackCd = 0; p.attackT = 0;
    p.specialCd = 0; p.specialCd2 = 0;
    p.level = 1; p.xp = 0; p.xpNext = 6;
    // ENERGÍA MALDITA: las técnicas la consumen; a 0 no puedes usarlas.
    p.maxEnergy = 100; p.energy = 100; p.rechargeTime = 10; // 10s para recargar del 0 al máx
    p.domainCount = 0; p.domainDisabled = false; p.nosebleed = false;
    this.player = p;
    this.cam.x = p.x - W / 2; this.cam.y = p.y - H / 2;
    this.state = 'playing';
  };

  /* ---------- Definición de enemigos (escala con el tiempo) ---------- */
  function enemyDef(kind, t) {
    const m = 1 + t / 90; // multiplicador temporal
    switch (kind) {
      case 'grunt': return { hp: 18 * m, speed: 58, dmg: 8, xp: 1, gold: 1, radius: 11 };
      case 'fast': return { hp: 12 * m, speed: 118, dmg: 7, xp: 1, gold: 1, radius: 10 };
      case 'tank': return { hp: 110 * m, speed: 42, dmg: 16, xp: 5, gold: 5, radius: 16, scale: 1.3, big: true };
      // Grados Especiales (jefes)
      case 'jogo': return { hp: 1100 * m, speed: 50, dmg: 32, xp: 45, gold: 90, radius: 24, scale: 1.8, big: true, name: 'JOGO 漏瑚' };
      case 'hanami': return { hp: 1400 * m, speed: 44, dmg: 26, xp: 45, gold: 90, radius: 24, scale: 1.8, big: true, name: 'HANAMI 花御' };
      case 'mahito': return { hp: 1000 * m, speed: 62, dmg: 30, xp: 45, gold: 90, radius: 23, scale: 1.7, big: true, name: 'MAHITO 真人' };
    }
  }

  function spawnWave(t) {
    const ring = 360 + Math.random() * 80;
    const a = Math.random() * Math.PI * 2;
    const x = Game.player.x + Math.cos(a) * ring;
    const y = Game.player.y + Math.sin(a) * ring;
    let kind = 'grunt';
    const r = Math.random();
    if (t > 60 && r < 0.18) kind = 'tank';
    else if (t > 25 && r < 0.5) kind = 'fast';
    Game.enemies.push(new Ent.Enemy(kind, x, y, enemyDef(kind, t)));
  }

  /* ---------- Bucle principal ---------- */
  let last = performance.now();
  function loop(now) {
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.05) dt = 0.05;
    if (Game.state === 'playing') Game.update(dt);
    Game.render();
    requestAnimationFrame(loop);
  }

  Game.update = function (dt) {
    const p = this.player;
    this.time += dt;

    // pausa
    if (Input.consume('pause')) { this.state = 'pause'; UI.showPause(); return; }

    // ¿desplegando Dominio o combinando el Púrpura? Gojo queda inmóvil
    const frozen = p.domainT > 0 || p.castT > 0;

    // movimiento jugador (con multiplicador)
    const baseSpeed = p.speed;
    p.speed = p.char.base.speed * p.stats.moveMult;
    p.update(dt, Input, frozen);
    p.speed = baseSpeed;
    if (p.stats.regen) { p.hp = Math.min(p.maxhp, p.hp + p.stats.regen * dt); }
    // recarga continua de energía maldita (rechargeTime = segundos de 0 a máx)
    p.energy = Math.min(p.maxEnergy, p.energy + (p.maxEnergy / p.rechargeTime) * dt);

    // cámara suave
    this.cam.x += (p.x - W / 2 - this.cam.x) * Math.min(1, dt * 8);
    this.cam.y += (p.y - H / 2 - this.cam.y) * Math.min(1, dt * 8);
    if (this.shakeT > 0) { this.shakeT -= dt; this.cam.sx = (Math.random() - .5) * this.shakeAmt; this.cam.sy = (Math.random() - .5) * this.shakeAmt; }
    else { this.cam.sx = 0; this.cam.sy = 0; }

    // ataque automático (pausado mientras despliega el dominio)
    p.attackCd -= dt; if (p.attackT > 0) p.attackT -= dt;
    if (!frozen && p.attackCd <= 0) {
      p.attackCd = p.char.weapon.baseCd * p.stats.cdMult;
      p.attackDur = p.key === 'gojo' ? 0.22 : p.key === 'sukuna' ? 0.26 : 0.18;
      p.attackT = p.attackDur;
      p.char.weapon.attack(this, p, p.stats);
    }
    // habilidad especial (E)
    p.specialCd -= dt;
    if (!frozen && Input.consume('ability')) {
      if (p.key === 'gojo') this.gojoDomainPress(p, p.stats);
      else if (p.specialCd <= 0) {
        if (this.spendEnergy(p, p.char.energyCost || 40)) { p.specialCd = p.char.ability.cd; p.char.special(this, p, p.stats); }
        else this.noEnergy(p);
      }
    }
    // segunda definitiva (Q)
    p.specialCd2 -= dt;
    if (p.char.special2 && Input.consume('ability2')) {
      const ready = p.specialCd2 <= 0;
      const unlocked = !p.char.canSpecial2 || p.char.canSpecial2(p);
      if (!frozen && ready && unlocked) {
        if (this.spendEnergy(p, 50)) { p.specialCd2 = p.char.ability2.cd; p.char.special2(this, p, p.stats); }
        else this.noEnergy(p);
      } else if (!unlocked) {
        this.popup(p.x, p.y - 30, 'Bloqueada: ' + (p.char.special2Req || ''), '#ff9bab');
      }
    }

    // spawns
    this.spawnAcc += dt;
    const rate = 0.9 - Math.min(0.7, this.time / 240); // acelera con el tiempo
    while (this.spawnAcc >= rate) { this.spawnAcc -= rate; spawnWave(this.time); }
    // jefes cada 90s
    this.bossT += dt;
    if (this.bossT >= 90) { this.bossT = 0; spawnBoss(); }

    // timers diferidos (after)
    for (const tm of this.timers) { tm.t -= dt; if (tm.t <= 0 && !tm.done) { tm.done = true; tm.fn(); } }
    this.timers = this.timers.filter(t => !t.done);

    // actualizar entidades
    this.enemies.forEach(e => e.update(dt, p.x, p.y));
    this.projectiles.forEach(pr => pr.update(dt, this));
    this.melees.forEach(m => m.update(dt));
    this.shikigami.forEach(s => s.update(dt, this));
    this.orbiters.forEach(o => o.update(dt, this));
    this.pickups.forEach(pk => pk.update(dt, p));
    this.particles.forEach(pa => pa.update(dt));
    this.texts.forEach(tx => tx.update(dt));
    this.effects.forEach(ef => ef.update(dt, this));

    // colisión proyectil → enemigo
    for (const pr of this.projectiles) {
      if (pr.dead) continue;
      for (const e of this.enemies) {
        if (e.dead || pr.hit.has(e)) continue;
        if (Math.hypot(e.x - pr.x, e.y - pr.y) < e.radius + pr.radius) {
          pr.hit.add(e);
          this.damage(e, pr.dmg, { color: pr.o.color });
          if (pr.o.marks) { e.marked = true; e.markT = 6; }
          if (pr.o.knockback) { const a = Math.atan2(e.y - pr.y, e.x - pr.x); e.vx += Math.cos(a) * pr.o.knockback; e.vy += Math.sin(a) * pr.o.knockback; }
          this.burst(pr.x, pr.y, pr.o.color, 4);
          pr.pierce--; if (pr.pierce <= 0) { pr.dead = true; break; }
        }
      }
    }
    // colisión melee → enemigo
    for (const m of this.melees) {
      for (const e of this.enemies) {
        if (e.dead || m.hit.has(e)) continue;
        if (m.contains(e)) {
          m.hit.add(e);
          let dmg = m.dmg, crit = m.o.crit;
          if (m.o.blackFlash) {
            dmg *= 2.5; crit = true;
            if (!m._bf) { m._bf = true; this.blackFlash(e.x, e.y); } // chispas + sonido (una vez por golpe)
          }
          this.damage(e, dmg, { color: m.o.color, crit });
          if (m.o.knockback) { const a = m.dir; e.vx += Math.cos(a) * m.o.knockback; e.vy += Math.sin(a) * m.o.knockback; }
        }
      }
    }
    // enemigo → jugador (intocable durante dominio o al combinar el púrpura)
    if (p.hurtT <= 0 && p.domainT <= 0 && p.castT <= 0) {
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < e.radius + p.radius) {
          // Pasiva Infinito de Gojo: posibilidad de anular el golpe
          if (p.char.infinity && Math.random() < p.char.infinity) {
            p.hurtT = 0.3; this.popup(p.x, p.y - 24, '∞ INFINITO', '#7ad0ff');
            this.burst(p.x, p.y, '#7ad0ff', 5); break;
          }
          p.hp -= e.dmg; p.hurtT = 0.6; this.shake(5);
          this.burst(p.x, p.y, '#ff3c5a', 6);
          if (p.hp <= 0) { this.endRun(false); return; }
          break;
        }
      }
    }

    // recoger pickups
    for (const pk of this.pickups) {
      if (Math.hypot(pk.x - p.x, pk.y - p.y) < 16) {
        pk.dead = true;
        if (pk.type === 'coin') { this.runGold += pk.value; }
        else { this.gainXp(pk.value); }
      }
    }

    // limpieza
    this.enemies = this.enemies.filter(e => !e.dead);
    this.projectiles = this.projectiles.filter(o => !o.dead);
    this.melees = this.melees.filter(o => !o.dead);
    this.shikigami = this.shikigami.filter(o => !o.dead);
    this.orbiters = this.orbiters.filter(o => !o.dead);
    this.pickups = this.pickups.filter(o => !o.dead);
    this.particles = this.particles.filter(o => !o.dead);
    this.texts = this.texts.filter(o => !o.dead);
    this.effects = this.effects.filter(o => !o.dead);

    UI.updateHud(this);

    if (this.time >= WIN_TIME) this.endRun(true);
  };

  function spawnBoss() {
    const variants = ['jogo', 'hanami', 'mahito'];
    const kind = variants[Math.floor(Math.random() * variants.length)];
    const def = enemyDef(kind, Game.time);
    const a = Math.random() * Math.PI * 2;
    const x = Game.player.x + Math.cos(a) * 400, y = Game.player.y + Math.sin(a) * 400;
    Game.enemies.push(new Ent.Enemy(kind, x, y, def));
    Game.popup(Game.player.x, Game.player.y - 80, '¡GRADO ESPECIAL: ' + def.name + '!', '#ff2b6e');
    Game.flash('#3a0a18'); Game.shake(8);
  }

  /* ---------- Daño / muerte ---------- */
  Game.damage = function (e, amount, opts) {
    opts = opts || {};
    let crit = opts.crit || Math.random() < 0.08;
    let dmg = amount * (crit ? 2 : 1);
    e.hp -= dmg; e.hitT = 0.1;
    this.popup(e.x, e.y - 12, Math.round(dmg) + (crit ? '!' : ''), crit ? '#ffd86b' : (opts.color || '#fff'));
    if (e.hp <= 0 && !e.dead) {
      e.dead = true; this.kills++;
      this.burst(e.x, e.y, '#6a3b9e', 8);
      // sueltan XP y a veces yenes
      this.pickups.push(new Ent.Pickup(e.x, e.y, 'gem', e.xp));
      if (Math.random() < (e.big ? (e.scale >= 1.6 ? 1 : 0.6) : 0.16))
        this.pickups.push(new Ent.Pickup(e.x + 6, e.y, 'coin', e.gold));
    }
  };

  Game.gainXp = function (n) {
    const p = this.player; p.xp += n;
    while (p.xp >= p.xpNext) {
      p.xp -= p.xpNext; p.level++;
      p.xpNext = Math.round(p.xpNext * 1.32 + 3);
      this.offerLevelUp();
    }
  };

  Game.offerLevelUp = function () {
    const p = this.player;
    // mejoras disponibles (respeta máximo y condiciones de desbloqueo)
    const avail = UPGRADES.filter(u => (this.upgLevels[u.id] || 0) < u.max && (!u.cond || u.cond(p)));
    const priority = avail.filter(u => u.priority);
    const normal = avail.filter(u => !u.priority);
    const pick = [];
    // garantiza ofrecer un desbloqueo prioritario si lo hay
    if (priority.length) pick.push(priority.splice(Math.floor(Math.random() * priority.length), 1)[0]);
    const copy = normal.slice();
    while (pick.length < 3 && copy.length) pick.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
    while (pick.length < 3 && priority.length) pick.push(priority.splice(Math.floor(Math.random() * priority.length), 1)[0]);
    this.pendingUpg = pick;
    this.state = 'levelup';
    UI.showLevelUp(pick, this);
  };

  Game.chooseUpgrade = function (id) {
    const u = UPGRADES.find(x => x.id === id);
    this.upgLevels[id] = (this.upgLevels[id] || 0) + 1;
    u.apply(this.player.stats, this.player);
    this.state = 'playing';
    UI.hideLevelUp();
    last = performance.now();
  };
  Game.upgLevel = function (id) { return this.upgLevels[id] || 0; };
  Game.upgMax = function (id) { return UPGRADES.find(u => u.id === id).max; };

  Game.endRun = function (win) {
    this.state = 'gameover';
    this.player.dead = !win;
    if (this.onGameOver) this.onGameOver(win, { time: this.time, kills: this.kills, gold: this.runGold });
  };

  Game.resume = function () { this.state = 'playing'; last = performance.now(); };

  /* ============================================================
     HELPERS expuestos a las técnicas de los personajes
     ============================================================ */
  Game.spawnProjectile = function (x, y, ang, speed, dmg, opts) {
    this.projectiles.push(new Ent.Projectile(x, y, ang, speed, dmg, opts));
  };
  Game.spawnMelee = function (x, y, facing, reach, arc, dmg, opts) {
    this.melees.push(new Ent.Melee(x, y, facing, reach, arc, dmg, opts));
    this.burst(x + facing * reach * 0.5, y, opts.color || '#fff', 5);
  };
  Game.after = function (t, fn) { this.timers.push({ t, fn, done: false }); };
  Game.nearestEnemy = function (x, y, maxR) {
    let best = null, bd = (maxR || 9999) ** 2;
    for (const e of this.enemies) { if (e.dead) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } }
    return best;
  };
  Game.enemiesInRadius = function (x, y, r) { return this.enemies.filter(e => !e.dead && Math.hypot(e.x - x, e.y - y) < r); };
  Game.spawnShock = function (x, y, r, dmg, color) {
    this.enemiesInRadius(x, y, r).forEach(e => this.damage(e, dmg, { color }));
    this.effects.push(new Ring(x, y, r, color));
  };
  Game.domain = function (x, y, r, dmg) {
    this.enemiesInRadius(x, y, r).forEach(e => { this.damage(e, dmg, { color: '#b59bff', crit: true }); });
    this.effects.push(new DomainFx(x, y, r));
  };
  // ===== EXPANSIÓN DE DOMINIO: VACÍO INFINITO (definitiva exclusiva) =====
  // Chispas + chasquido del BLACK FLASH (destello negro/carmesí característico)
  Game.blackFlash = function (x, y) {
    this.flash('#1a0010'); this.shake(12);
    this.popup(x, y - 26, 'BLACK FLASH!', '#ff2b6e');
    this.effects.push(new BlackFlashFx(x, y));
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2, sp = 120 + Math.random() * 260;
      this.particles.push(new Ent.Particle(x, y, i % 3 === 0 ? '#100008' : '#ff2b6e', { ang: a, speed: sp, life: 0.4, size: 2 + Math.random() * 3 }));
    }
    if (window.SFX) SFX.blackFlash();
  };

  Game.startDomain = function (p, baseDmg, stats) {
    p.domainT = 2.6;                 // Gojo queda inmóvil e intocable haciendo el signo
    this.flash('#ffffff'); this.shake(12);
    this.effects.push(new DomainUlt(p));
    // Su línea: "Ryōiki Tenkai... Muryōkūsho" (voz japonesa real + boom)
    UI.showDomainLine('領域展開', 'Ryōiki Tenkai', 'Expansión de Dominio');
    if (window.SFX) { SFX.sayDomain(); SFX.domainBoom(); }
    this.after(0.7, () => {
      if (p.dead) return;
      this.flash('#1a0a3a'); this.shake(20);
      UI.showDomainLine('無量空処', 'Muryōkūsho', 'Vacío Infinito');
    });
    this.after(2.6, () => UI.hideDomainLine());
    // sure-hit: pulsos de aniquilación a TODO lo que hay en pantalla
    const dmg = baseDmg * 6 * stats.power;
    [0.7, 1.1, 1.5, 1.9, 2.3].forEach((t, i) => {
      this.after(t, () => {
        if (p.dead) return;
        this.enemiesInRadius(p.x, p.y, 780).forEach(e => this.damage(e, dmg, { color: '#cbb6ff', crit: i === 0 }));
        this.shake(8);
      });
    });
  };

  // ===== HOLLOW PÚRPURA (definitiva 2): Rojo + Azul → Púrpura orbitando =====
  Game.startPurple = function (p, baseDmg, stats) {
    p.castT = 1.0; p.castDur = 1.0;  // Gojo sostiene la pose mientras combina los orbes
    this.flash('#a23cff'); this.shake(14);
    this.popup(p.x, p.y - 40, '虚式「茈」', '#c77bff');
    this.popup(p.x, p.y - 22, 'Imaginary Technique: PURPLE', '#c77bff');
    if (window.SFX) SFX.purpleCharge();
    // animación: orbe Rojo y Azul nacen a los lados y convergen al frente fusionándose
    this.effects.push(new PurpleMergeFx(p));
    this.after(0.85, () => {
      if (p.dead) return;
      this.flash('#6a3cff'); this.shake(16);
      if (window.SFX) SFX.purpleBoom();
      this.burst(p.x, p.y, '#c77bff', 24);
      // el Púrpura queda ORBITANDO a Gojo causando daño masivo
      this.orbiters.push(new Ent.PurpleOrbiter(p, baseDmg * 1.8 * stats.power, 6.5, stats));
    });
  };

  // ===== SUKUNA — FŪGA (開): flecha de fuego con sello de manos =====
  Game.fuga = function (p, baseDmg, stats) {
    p.castAnim = 'fugaSign'; p.castT = 0.5; p.castDur = 0.5;
    this.flash('#ff7a1a'); this.shake(8);
    this.popup(p.x, p.y - 42, '開 — Fūga', '#ff8a3c');
    if (window.SFX) SFX.fire();
    const dir = p.facing > 0 ? 0 : Math.PI;
    this.after(0.4, () => {
      if (p.dead) return;
      p.castAnim = 'fugaShoot'; p.castT = 0.3; p.castDur = 0.3;
      this.shake(11); this.flash('#ff5a1a');
      if (window.SFX) SFX.fire();
      this.spawnProjectile(p.x + p.facing * 22, p.y - 6, dir, 540, baseDmg * 4.2 * stats.power, {
        color: '#ff7a1a', kind: 'fire', pierce: 999, life: 1.35, radius: 30 * stats.area, knockback: 140
      });
      this.burst(p.x + p.facing * 26, p.y - 6, '#ff8a1a', 18);
    });
  };

  // ===== SUKUNA — EXPANSIÓN DE DOMINIO: SANTUARIO MALÉVOLO (伏魔御厨子) =====
  Game.malevolentShrine = function (p, baseDmg, stats) {
    p.domainT = 2.8; p.domainDur = 2.8;
    this.flash('#ffffff'); this.shake(14);
    this.effects.push(new MalevolentShrineFx(p));
    UI.showDomainLine('領域展開', 'Ryōiki Tenkai', 'Expansión de Dominio');
    if (window.SFX) { SFX.sayDomain('領域展開、伏魔御厨子'); SFX.domainBoom(); }
    this.after(0.6, () => {
      if (p.dead) return;
      this.flash('#3a0608'); this.shake(20);
      UI.showDomainLine('伏魔御厨子', 'Fukuma Mizushi', 'Santuario Malévolo');
    });
    this.after(2.8, () => UI.hideDomainLine());
    // sure-hit CONTINUO: el santuario desmantela todo lo que hay alrededor sin cesar
    const dmg = baseDmg * 2.0 * stats.power;
    for (let i = 0; i < 11; i++) {
      this.after(0.5 + i * 0.21, () => {
        if (p.dead) return;
        this.enemiesInRadius(p.x, p.y, 800).forEach(e => this.damage(e, dmg, { color: '#ffd0c0' }));
        this.shake(5);
      });
    }
  };

  /* ---------- Energía maldita ---------- */
  Game.spendEnergy = function (p, cost) {
    if (p.energy >= cost) { p.energy -= cost; return true; }
    return false;
  };
  Game.noEnergy = function (p) {
    this.popup(p.x, p.y - 30, 'Sin energía maldita', '#7ad0ff');
  };

  /* ---------- Pulsar E con Gojo (combo / límite de dominio / energía) ---------- */
  Game.gojoDomainPress = function (p, stats) {
    const baseDmg = p.char.weapon.dmg;
    // COMBO SECRETO: si el Púrpura está orbitando → Hollow Purple 200%
    const orb = this.orbiters.find(o => o instanceof Ent.PurpleOrbiter && !o.dead);
    if (orb) {
      if (!this.spendEnergy(p, 70)) { this.noEnergy(p); return; }
      orb.dead = true;                       // consume el púrpura (combo, ignora recarga)
      this.purple200(p, baseDmg, stats);
      return;
    }
    // LÍMITE DEL MANGA: 3 dominios; el 4º fríe el cerebro (sangrado) y lo inhabilita
    if (p.domainDisabled || p.domainCount >= 3) {
      this.brainOverload(p);
      return;
    }
    if (p.specialCd > 0) { this.popup(p.x, p.y - 30, 'Dominio recargando…', '#b59bff'); return; }
    // Dominio normal (cuesta energía)
    if (!this.spendEnergy(p, 45)) { this.noEnergy(p); return; }
    p.specialCd = p.char.ability.cd;
    p.domainCount++;
    this.startDomain(p, baseDmg, stats);
  };

  /* ---------- Sobrecarga cerebral (4º dominio) ---------- */
  Game.brainOverload = function (p) {
    const firstTime = !p.domainDisabled;
    p.domainDisabled = true; p.nosebleed = true;
    if (firstTime) {
      const dmg = Math.min(p.hp - 1, Math.round(p.maxhp * 0.35));
      p.hp -= Math.max(0, dmg); p.hurtT = 0.8;
      this.flash('#3a0010'); this.shake(16);
      this.popup(p.x, p.y - 40, '¡SOBRECARGA CEREBRAL!', '#ff3c5a');
      this.popup(p.x, p.y - 22, 'No puede expandir más el dominio', '#ff9bab');
      // sangre
      for (let i = 0; i < 16; i++) this.particles.push(new Ent.Particle(p.x + p.facing * 3, p.y - 16, '#b00018', { ang: Math.PI / 2 + (Math.random() - .5), speed: 40 + Math.random() * 90, life: 0.7, size: 2 + Math.random() * 2 }));
      if (window.SFX) SFX.domainBoom();
    } else {
      this.popup(p.x, p.y - 30, 'Cerebro sobrecargado…', '#ff9bab');
    }
  };

  /* ---------- HOLLOW PURPLE 200% (combo Púrpura + Dominio) ---------- */
  Game.purple200 = function (p, baseDmg, stats) {
    this.flash('#c77bff'); this.shake(26);
    this.popup(p.x, p.y - 60, '虚式「茈」 200%', '#e0b6ff');
    this.popup(p.x, p.y - 40, 'HOLLOW PURPLE 200%', '#c77bff');
    this.effects.push(new Purple200Fx(p));
    if (window.SFX) { SFX.purpleCharge(); SFX.purpleBoom(); }
    p.castT = 0.95; p.castDur = 0.95;
    // Gojo se hace daño al sobreesforzarse (no letal: deja al menos 1 de vida)
    const self = Math.min(p.hp - 1, Math.round(p.maxhp * 0.30));
    p.hp -= Math.max(0, self); p.hurtT = 0.6; p.nosebleed = true;
    this.popup(p.x, p.y - 20, '-' + Math.max(0, self), '#ff5a7a');
    // DAÑO BRUTAL de ALCANCE INFINITO: a TODOS los enemigos vivos en el mapa
    this.after(0.35, () => {
      const dmg = baseDmg * 45 * stats.power;
      this.enemies.forEach(e => { if (!e.dead) this.damage(e, dmg, { color: '#e0b6ff', crit: true }); });
      this.shake(20); this.flash('#6a3cff');
    });
  };
  Game.bolt = function (x1, y1, x2, y2, color) { this.effects.push(new Bolt(x1, y1, x2, y2, color)); };
  Game.ensureShikigami = function (p, count, dmg) {
    // mantiene 'count' perros vivos; refresca su vida
    const alive = this.shikigami;
    if (alive.length < count) {
      for (let i = alive.length; i < count; i++) alive.push(new Ent.Shikigami(p, i, count, dmg));
    }
    alive.forEach(s => { s.life = Math.max(s.life, 4); s.dmg = dmg; });
  };
  Game.burst = function (x, y, color, n) { n = n || 6; for (let i = 0; i < n; i++) this.particles.push(new Ent.Particle(x, y, color)); };
  // Anillo visual (sin daño) + estallido de partículas, para telegrafiar habilidades.
  Game.ring = function (x, y, r, color) { this.effects.push(new Ring(x, y, r, color)); };
  Game.castFx = function (x, y, color, n) {
    this.ring(x, y, 120, color);
    n = n || 18;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.particles.push(new Ent.Particle(x, y, color, { ang: a, speed: 120 + Math.random() * 80, life: 0.5, size: 3 }));
    }
  };
  Game.popup = function (x, y, t, c) { this.texts.push(new Ent.FloatText(x, y, t, c)); };
  Game.flash = function (color) { this.flashColor = color; this.flashT = 0.25; };
  Game.shake = function (amt) { this.shakeAmt = amt; this.shakeT = 0.25; };

  /* ---- Efectos visuales internos ---- */
  class Ring {
    constructor(x, y, r, color) { this.x = x; this.y = y; this.r = 10; this.maxR = r; this.color = color; this.life = 0.4; this.dead = false; }
    update(dt) { this.r += (this.maxR - this.r) * Math.min(1, dt * 8); this.life -= dt; if (this.life <= 0) this.dead = true; }
    draw(ctx, cam) { ctx.globalAlpha = Math.max(0, this.life * 2.5); ctx.strokeStyle = this.color; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(this.x - cam.x, this.y - cam.y, this.r, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  class Bolt {
    constructor(x1, y1, x2, y2, color) { this.x1 = x1; this.y1 = y1; this.x2 = x2; this.y2 = y2; this.color = color; this.life = 0.18; this.dead = false; }
    update(dt) { this.life -= dt; if (this.life <= 0) this.dead = true; }
    draw(ctx, cam) {
      ctx.globalAlpha = Math.max(0, this.life * 5); ctx.strokeStyle = this.color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(this.x1 - cam.x, this.y1 - cam.y);
      const seg = 5; for (let i = 1; i <= seg; i++) { const t = i / seg; ctx.lineTo(this.x1 + (this.x2 - this.x1) * t - cam.x + (Math.random() - .5) * 14, this.y1 + (this.y2 - this.y1) * t - cam.y + (Math.random() - .5) * 14); }
      ctx.stroke(); ctx.globalAlpha = 1;
    }
  }
  class DomainFx {
    constructor(x, y, r) { this.x = x; this.y = y; this.r = r; this.life = 1.2; this.max = 1.2; this.dead = false; this.t = 0; }
    update(dt) { this.life -= dt; this.t += dt; if (this.life <= 0) this.dead = true; }
    draw(ctx, cam) {
      const x = this.x - cam.x, y = this.y - cam.y; const k = this.life / this.max;
      ctx.globalAlpha = k * 0.55;
      const g = ctx.createRadialGradient(x, y, 10, x, y, this.r);
      g.addColorStop(0, '#fff'); g.addColorStop(.3, '#a23cff'); g.addColorStop(.7, '#3a1a6e'); g.addColorStop(1, 'transparent');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, this.r, 0, 7); ctx.fill();
      // anillos expansivos de "vacío infinito"
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = k * 0.85; ctx.strokeStyle = '#cbb6ff';
      for (let i = 0; i < 4; i++) {
        const phase = (this.t * 1.4 + i * 0.25) % 1;
        ctx.lineWidth = 3 * (1 - phase);
        ctx.beginPath(); ctx.arc(x, y, this.r * phase, 0, 7); ctx.stroke();
      }
      // estrellas/destellos orbitando
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 14; i++) {
        const a = this.t * 0.8 + i * (Math.PI * 2 / 14);
        const rr = this.r * (0.55 + 0.4 * Math.sin(this.t * 2 + i));
        ctx.globalAlpha = k * 0.7;
        ctx.fillRect(x + Math.cos(a) * rr - 1.5, y + Math.sin(a) * rr - 1.5, 3, 3);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }
  }

  /* Cinemática EXCLUSIVA — VACÍO INFINITO (無量空処):
     Gojo en el cosmos haciendo el signo de manos, con un AGUJERO NEGRO
     (disco de acreción + horizonte de sucesos) tragándose el espacio. */
  class DomainUlt {
    constructor(p) {
      this.p = p; this.life = 2.6; this.max = 2.6; this.t = 0; this.dead = false;
      // campo de estrellas fijo en pantalla (deterministe)
      this.stars = [];
      let s = 12345;
      const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
      for (let i = 0; i < 160; i++) this.stars.push({ x: rnd() * W, y: rnd() * H, r: 0.5 + rnd() * 1.8, tw: rnd() * 6.28, sp: 0.6 + rnd() });
    }
    update(dt) { this.life -= dt; this.t += dt; if (this.life <= 0) this.dead = true; }
    draw(ctx, cam) {
      const x = this.p.x - cam.x, y = this.p.y - cam.y, t = this.t;
      const fadeIn = Math.min(1, t / 0.5);
      const fadeOut = this.life < 0.45 ? this.life / 0.45 : 1;
      const A = fadeIn * fadeOut;
      // agujero negro: arriba y a un lado, LEJOS de Gojo (no lo tapa)
      const hx = x + 240, hy = y - 170;
      const R = (t < 0.6 ? 66 * (t / 0.6) : 66) * (1 + Math.sin(t * 3) * 0.03);

      ctx.save();

      // 1) ESPACIO PROFUNDO (velo casi negro a pantalla completa)
      ctx.globalAlpha = 0.96 * A;
      const space = ctx.createLinearGradient(0, 0, 0, H);
      space.addColorStop(0, '#05030f'); space.addColorStop(0.5, '#0a0618'); space.addColorStop(1, '#02010a');
      ctx.fillStyle = space; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;

      ctx.globalCompositeOperation = 'lighter';

      // 2) NEBULOSAS (manchas de color del cosmos)
      const neb = [[x - 180, y - 40, 260, 'rgba(90,40,160,0.30)'], [x + 200, y + 30, 300, 'rgba(40,70,170,0.26)'], [hx, hy, 220, 'rgba(150,60,180,0.22)']];
      neb.forEach(([nx, ny, nr, col]) => { const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = A; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(nx, ny, nr, 0, 7); ctx.fill(); });

      // 3) ESTRELLAS (con parpadeo) — distorsionadas hacia el agujero negro
      for (const st of this.stars) {
        const dx = st.x - hx, dy = st.y - hy, d = Math.hypot(dx, dy) || 1;
        const pull = Math.min(0.5, (R * 1.6) / d) * Math.min(1, t);   // lente gravitatoria
        const px = st.x - dx / d * pull * 60, py = st.y - dy / d * pull * 60;
        ctx.globalAlpha = A * (0.5 + 0.5 * Math.sin(t * st.sp * 4 + st.tw));
        ctx.fillStyle = '#dfe6ff';
        ctx.fillRect(px - st.r / 2, py - st.r / 2, st.r, st.r);
      }

      // 4) AGUJERO NEGRO
      // 4a) resplandor del disco de acreción (blanco-naranja-púrpura)
      const glow = ctx.createRadialGradient(hx, hy, R * 0.7, hx, hy, R * 2.6);
      glow.addColorStop(0, `rgba(255,240,210,${0.9 * A})`);
      glow.addColorStop(0.25, `rgba(255,150,60,${0.7 * A})`);
      glow.addColorStop(0.6, `rgba(150,60,200,${0.45 * A})`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(hx, hy, R * 2.6, 0, 7); ctx.fill();

      // 4b) disco de acreción girando (elipse inclinada)
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(-0.5);
      for (let i = 0; i < 28; i++) {
        const a = t * 2.2 + i / 28 * Math.PI * 2;
        const rr = R * 1.7, fx2 = Math.cos(a) * rr, fy2 = Math.sin(a) * rr * 0.34;
        const bright = 0.5 + 0.5 * Math.cos(a - t * 2.2);
        ctx.globalAlpha = A * bright;
        ctx.fillStyle = bright > 0.6 ? '#fff4d8' : '#ff8c3c';
        const sz = 2 + bright * 2.5;
        ctx.fillRect(fx2 - sz / 2, fy2 - sz / 2, sz, sz);
      }
      ctx.restore();

      // 4c) HORIZONTE DE SUCESOS (negro absoluto) + anillo de fotones
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = A;
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(hx, hy, R, 0, 7); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255,220,180,${A})`; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(hx, hy, R * 1.04, 0, 7); ctx.stroke();
      ctx.strokeStyle = `rgba(180,120,255,${0.6 * A})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(hx, hy, R * 1.18, 0, 7); ctx.stroke();

      // 5) materia/estrellas espiraleando hacia el horizonte
      for (let i = 0; i < 40; i++) {
        const a = -t * 3 + i * 0.62;
        const dd = R * 2.4 - ((t * 220 + i * 47) % (R * 2.0));
        ctx.globalAlpha = A * Math.max(0, 1 - dd / (R * 2.4)) * 0.9;
        ctx.fillStyle = i % 2 ? '#ffd9a0' : '#cbb6ff';
        ctx.fillRect(hx + Math.cos(a) * dd, hy + Math.sin(a) * dd * 0.6, 2, 2);
      }

      // 6) GOJO haciendo el SIGNO DE MANOS (mudra) con AURA de energía maldita
      const ax = x, ay = y - 4;
      ctx.globalCompositeOperation = 'lighter';
      // resplandor base pulsante
      const pls = 1 + Math.sin(t * 8) * 0.08;
      const aura = ctx.createRadialGradient(ax, ay, 6, ax, ay, 96 * pls);
      aura.addColorStop(0, `rgba(255,255,255,${0.55 * A})`);
      aura.addColorStop(0.35, `rgba(130,160,255,${0.45 * A})`);
      aura.addColorStop(0.7, `rgba(100,60,210,${0.30 * A})`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(ax, ay, 96 * pls, 0, 7); ctx.fill();
      // llamas de energía maldita subiendo alrededor de Gojo
      ctx.fillStyle = '#cfe0ff';
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        const wob = Math.sin(t * 10 + i * 1.3) * 0.5 + 0.5;
        const rad = 24 + Math.sin(i * 1.7) * 8;
        const fx2 = ax + Math.cos(a) * rad;
        const baseY = ay + 16, span = 30 + wob * 26;
        const fy2 = baseY - ((t * 130 + i * 37) % span);
        ctx.globalAlpha = A * 0.7 * wob * Math.max(0, 1 - (baseY - fy2) / span);
        const sz = 2 + wob * 2.5;
        ctx.fillRect(fx2 - sz / 2, fy2 - sz / 2, sz, sz);
      }
      // destello vertical (haz de energía)
      ctx.globalAlpha = A * 0.4 * pls;
      const beam = ctx.createLinearGradient(ax, ay - 70, ax, ay + 20);
      beam.addColorStop(0, 'rgba(0,0,0,0)'); beam.addColorStop(0.5, 'rgba(180,200,255,0.5)'); beam.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = beam; ctx.fillRect(ax - 10, ay - 70, 20, 90);

      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, A * 1.3);
      if (Assets.gojoReady) {
        const fi = t < 0.6 ? Math.floor(t / 0.6 * 4) : 3; // forma el signo y lo mantiene
        Assets.drawGojoSprite(ctx, 'domain', fi, x, y + 18, 58, this.p.facing);
      }

      ctx.restore();
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }

  // Destello negro/carmesí del Black Flash (forma de estrella rota)
  class BlackFlashFx {
    constructor(x, y) { this.x = x; this.y = y; this.life = 0.32; this.max = 0.32; this.dead = false; this.rot = Math.random() * 6; }
    update(dt) { this.life -= dt; if (this.life <= 0) this.dead = true; }
    draw(ctx, cam) {
      const x = this.x - cam.x, y = this.y - cam.y, k = this.life / this.max;
      const R = 40 * (1.3 - k);
      ctx.save(); ctx.translate(x, y); ctx.rotate(this.rot);
      ctx.globalCompositeOperation = 'lighter';
      // halo carmesí
      ctx.globalAlpha = k; const g = ctx.createRadialGradient(0, 0, 2, 0, 0, R * 1.4);
      g.addColorStop(0, '#ff2b6e'); g.addColorStop(0.5, '#7a0020'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.4, 0, 7); ctx.fill();
      // estrella negra (destello)
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k;
      ctx.fillStyle = '#0a0008';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, rr = i % 2 ? R * 0.35 : R; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ff2b6e'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }

  // Fusión Rojo + Azul → Púrpura, frente a Gojo (sigue al jugador)
  class PurpleMergeFx {
    constructor(p) { this.p = p; this.life = 0.85; this.max = 0.85; this.t = 0; this.dead = false; }
    update(dt) { this.life -= dt; this.t += dt; if (this.life <= 0) this.dead = true; }
    draw(ctx, cam) {
      const f = this.p.facing > 0 ? 1 : -1;
      const cx = this.p.x - cam.x + f * 34, cy = this.p.y - cam.y - 6;
      const k = Math.min(1, this.t / 0.85);
      const sep = 30 * (1 - k);           // se juntan
      const merge = k;                     // mezcla 0→1
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      // rojo y azul acercándose
      const drawBall = (ox, col) => {
        const g = ctx.createRadialGradient(cx + ox, cy, 1, cx + ox, cy, 22);
        g.addColorStop(0, '#fff'); g.addColorStop(0.4, col); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.9; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx + ox, cy, 22, 0, 7); ctx.fill();
      };
      drawBall(-sep, '#3ca0ff'); drawBall(sep, '#ff3b3b');
      // núcleo púrpura creciendo al fusionar
      if (merge > 0.3) {
        const r = 10 + merge * 26 + Math.sin(this.t * 30) * 2;
        const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#a23cff'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = merge; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
        // relámpagos
        ctx.strokeStyle = '#e8c8ff'; ctx.lineWidth = 1.5; ctx.globalAlpha = merge;
        for (let kk = 0; kk < 3; kk++) { ctx.beginPath(); ctx.moveTo(cx, cy); let a = this.t * 5 + kk * 2.1; for (let s = 1; s <= 3; s++) { a += (Math.random() - .5); ctx.lineTo(cx + Math.cos(a) * r * s / 3, cy + Math.sin(a) * r * s / 3); } ctx.stroke(); }
      }
      ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }

  // HOLLOW PURPLE 200% — explosión PROCEDURAL que Gojo desata sobre sí mismo.
  // Carga el orbe entre las manos, implota y detona envolviéndolo. (Sin sprites
  // pegados: todo dibujado y animado; el propio Gojo hace la animación de lanzarlo.)
  const CHARGE = 0.45;
  class Purple200Fx {
    constructor(p) {
      this.p = p; this.life = 1.7; this.max = 1.7; this.t = 0; this.dead = false; this._burst = false;
      this.rays = []; for (let i = 0; i < 18; i++) this.rays.push(Math.random() * Math.PI * 2);
    }
    update(dt, G) {
      this.life -= dt; this.t += dt; if (this.life <= 0) this.dead = true;
      // carga: partículas siendo atraídas al orbe
      if (this.t < CHARGE && Math.random() < 0.9) {
        const a = Math.random() * Math.PI * 2, dd = 110 + Math.random() * 130;
        G.particles.push(new Ent.Particle(this.p.x + Math.cos(a) * dd, this.p.y - 6 + Math.sin(a) * dd,
          '#e0b6ff', { ang: a + Math.PI, speed: dd * 3.2, life: 0.22, size: 2 }));
      }
      // detonación: estallido de metralla luminosa (una vez)
      if (!this._burst && this.t >= CHARGE) {
        this._burst = true;
        for (let i = 0; i < 70; i++) {
          const a = Math.random() * Math.PI * 2, sp = 180 + Math.random() * 380;
          G.particles.push(new Ent.Particle(this.p.x, this.p.y - 6, i % 4 === 0 ? '#ffffff' : '#c77bff',
            { ang: a, speed: sp, life: 0.5 + Math.random() * 0.5, size: 2 + Math.random() * 3 }));
        }
      }
    }
    draw(ctx, cam) {
      const x = this.p.x - cam.x, y = this.p.y - cam.y - 6, t = this.t;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (t < CHARGE) {
        // ----- CARGA: orbe creciente entre las manos de Gojo -----
        const hx = x + (this.p.facing > 0 ? 14 : -14), hy = y;
        const k = t / CHARGE, r = 6 + k * 42 + Math.sin(t * 30) * 2;
        const g = ctx.createRadialGradient(hx, hy, 1, hx, hy, r * 1.6);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#a23cff'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.95; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, r * 1.6, 0, 7); ctx.fill();
        // relámpagos saliendo del núcleo
        ctx.strokeStyle = '#e8c8ff'; ctx.lineWidth = 2; ctx.globalAlpha = 0.9;
        for (let kk = 0; kk < 5; kk++) { ctx.beginPath(); ctx.moveTo(hx, hy); let a = t * 6 + kk * 1.3; for (let s = 1; s <= 3; s++) { a += (Math.random() - .5) * 1.1; ctx.lineTo(hx + Math.cos(a) * r * s / 3, hy + Math.sin(a) * r * s / 3); } ctx.stroke(); }
        // anillos convergiendo
        ctx.strokeStyle = '#c77bff'; ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) { const rr = r * 1.6 + (1 - ((t * 1.8 + i * 0.33) % 1)) * 95; ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.arc(hx, hy, rr, 0, 7); ctx.stroke(); }
      } else {
        // ----- DETONACIÓN: explosión envolviendo a Gojo -----
        const vt = t - CHARGE, fade = this.life < 0.5 ? this.life / 0.5 : 1;
        const ease = 1 - Math.pow(1 - Math.min(1, vt / 0.5), 3);
        // velo púrpura a pantalla
        ctx.globalAlpha = 0.5 * fade * (1 - ease * 0.35);
        const vg = ctx.createRadialGradient(x, y, 10, x, y, 720);
        vg.addColorStop(0, '#c77bff'); vg.addColorStop(0.55, '#4a1a7a'); vg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
        // rayos de luz rotando (god rays)
        ctx.globalAlpha = 0.45 * fade * (1 - ease);
        ctx.save(); ctx.translate(x, y); ctx.rotate(vt * 0.7); ctx.fillStyle = '#e0b6ff';
        for (const a of this.rays) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - 0.02) * 560, Math.sin(a - 0.02) * 560); ctx.lineTo(Math.cos(a + 0.02) * 560, Math.sin(a + 0.02) * 560); ctx.closePath(); ctx.fill(); }
        ctx.restore();
        // núcleo que se expande
        const cr = 28 + ease * 140;
        const cg = ctx.createRadialGradient(x, y, 2, x, y, cr);
        cg.addColorStop(0, `rgba(255,255,255,${fade})`); cg.addColorStop(0.4, `rgba(180,90,255,${fade})`); cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 1; ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(x, y, cr, 0, 7); ctx.fill();
        // anillos de choque escalonados
        ctx.strokeStyle = '#e0b6ff';
        for (let i = 0; i < 3; i++) { const rr = vt * 920 - i * 75; if (rr > 0) { ctx.globalAlpha = fade * Math.max(0, 1 - rr / 920); ctx.lineWidth = 9 * Math.max(0, 1 - rr / 920); ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.stroke(); } }
      }
      ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }

  // Cinemática del SANTUARIO MALÉVOLO (伏魔御厨子): santuario real + tajos sin fin
  class MalevolentShrineFx {
    constructor(p) { this.p = p; this.life = 2.8; this.max = 2.8; this.t = 0; this.dead = false; this.slashes = []; }
    update(dt) {
      this.life -= dt; this.t += dt; if (this.life <= 0) this.dead = true;
      if (this.t > 0.5 && Math.random() < 0.8) this.slashes.push({ x: (Math.random() - .5) * 920, y: (Math.random() - .5) * 540, a: Math.random() * Math.PI * 2, life: 0.28 });
      this.slashes.forEach(s => s.life -= dt); this.slashes = this.slashes.filter(s => s.life > 0);
    }
    draw(ctx, cam) {
      const x = this.p.x - cam.x, y = this.p.y - cam.y, t = this.t;
      const fade = this.life < 0.5 ? this.life / 0.5 : 1, open = Math.min(1, t / 0.5);
      ctx.save();
      // velo oscuro carmesí del dominio
      ctx.globalAlpha = fade;
      const vg = ctx.createRadialGradient(x, y, 20, x, y, 780);
      vg.addColorStop(0, `rgba(40,6,10,${0.55 * open})`); vg.addColorStop(0.6, `rgba(18,3,6,${0.8 * open})`); vg.addColorStop(1, `rgba(6,1,3,${0.94 * open})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      // SANTUARIO real, grande, de fondo
      if (Assets.sukunaReady) { ctx.globalAlpha = fade * open; Assets.drawSukunaFx(ctx, Assets.SUKUNA.fx.shrine, x, y - 40, 380 * open, 0, false); }
      // tajos (Desmantelar) cruzando toda la pantalla
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ffe0d4'; ctx.lineWidth = 2;
      for (const s of this.slashes) { ctx.globalAlpha = Math.min(1, s.life * 5) * fade; const len = 130; ctx.beginPath(); ctx.moveTo(x + s.x - Math.cos(s.a) * len, y + s.y - Math.sin(s.a) * len); ctx.lineTo(x + s.x + Math.cos(s.a) * len, y + s.y + Math.sin(s.a) * len); ctx.stroke(); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      // Sukuna haciendo el sello, por delante del santuario
      if (Assets.sukunaReady) {
        const frames = Assets.SUKUNA.anims.domainSign.frames.length;
        const fi = Math.min(frames - 1, Math.floor(open * (frames - 1)));
        Assets.drawSukunaSprite(ctx, 'domainSign', fi, x, y + 20, 62, this.p.facing);
      }
      ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }

  /* ============================================================
     RENDER
     ============================================================ */
  Game.render = function () {
    const cam = { x: this.cam.x + this.cam.sx, y: this.cam.y + this.cam.sy };
    ctx.clearRect(0, 0, W, H);
    drawBackground(cam);

    if (this.player) {
      // orden: pickups, sombras, enemigos, jugador, proyectiles, efectos
      this.pickups.forEach(o => o.draw(ctx, cam));
      this.enemies.sort((a, b) => a.y - b.y).forEach(o => o.draw(ctx, cam));
      this.shikigami.forEach(o => o.draw(ctx, cam));
      this.melees.forEach(o => o.draw(ctx, cam));
      this.player.draw(ctx, cam);
      this.orbiters.forEach(o => o.draw(ctx, cam));
      this.projectiles.forEach(o => o.draw(ctx, cam));
      this.effects.forEach(o => o.draw(ctx, cam));
      this.particles.forEach(o => o.draw(ctx, cam));
      this.texts.forEach(o => o.draw(ctx, cam));
    }

    // flash de pantalla
    if (this.flashT > 0) {
      this.flashT -= 1 / 60;
      ctx.globalAlpha = Math.max(0, this.flashT * 1.6);
      ctx.fillStyle = this.flashColor; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    }
    // viñeta
    const vg = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 520);
    vg.addColorStop(0, 'transparent'); vg.addColorStop(1, 'rgba(0,0,8,0.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  };

  function drawBackground(cam) {
    ctx.fillStyle = '#0a0b16'; ctx.fillRect(0, 0, W, H);
    const grid = 64;
    const ox = -(cam.x % grid), oy = -(cam.y % grid);
    ctx.strokeStyle = 'rgba(80,70,140,0.10)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = ox; x < W; x += grid) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = oy; y < H; y += grid) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
    // "puntos de energía maldita" de fondo
    ctx.fillStyle = 'rgba(120,90,200,0.18)';
    for (let i = 0; i < 40; i++) {
      const gx = ((i * 137.5) % 1) ;
      const px = ((i * 173 - cam.x * 0.3) % W + W) % W;
      const py = ((i * 251 - cam.y * 0.3) % H + H) % H;
      ctx.fillRect(px, py, 2, 2);
    }
  }

  Game.canvas = canvas;
  window.Game = Game;
  Game._startLoop = function () { last = performance.now(); requestAnimationFrame(loop); };
})();
