/* ============================================================
   ui.js — Menús, tienda de personajes, HUD, guardado y arranque.
   ============================================================ */
(function () {
  const $ = id => document.getElementById(id);
  let data = SaveSystem.load();

  const el = {
    menu: $('menu'), hud: $('hud'), levelup: $('levelup'), pause: $('pause'),
    gameover: $('gameover'), charSelect: $('charSelect'), menuGold: $('menuGold'),
    playBtn: $('playBtn'), saveBtn: $('saveBtn'), resetBtn: $('resetBtn'),
    xpFill: $('xpFill'), lvlText: $('lvlText'), timeText: $('timeText'),
    killText: $('killText'), goldText: $('goldText'), hpFill: $('hpFill'),
    hpText: $('hpText'), energyFill: $('energyFill'), energyText: $('energyText'), energyBar: document.querySelector('.hud-energy'),
    abilityIcon: $('abilityIcon'), abilityIcon2: $('abilityIcon2'), upgradeList: $('upgradeList'),
    toast: $('toast'), goTitle: $('goTitle'), goStats: $('goStats'), goBtn: $('goBtn'),
    resumeBtn: $('resumeBtn'), quitBtn: $('quitBtn')
  };

  function toast(msg) {
    el.toast.textContent = msg; el.toast.classList.remove('hidden');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.toast.classList.add('hidden'), 1600);
  }

  function fmtTime(s) { const m = Math.floor(s / 60), ss = Math.floor(s % 60); return String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0'); }

  /* ---------- Menú: tarjetas de personaje ---------- */
  function renderMenu() {
    el.menuGold.textContent = data.gold;
    el.charSelect.innerHTML = '';
    Characters.order.forEach(key => {
      const c = Characters[key];
      const unlocked = data.unlocked[key];
      const card = document.createElement('div');
      card.className = 'char-card' + (data.selected === key ? ' selected' : '') + (unlocked ? '' : ' locked');

      const cv = document.createElement('canvas'); cv.width = 96; cv.height = 96;
      card.appendChild(cv);
      Assets.drawPortrait(key, cv);

      const nm = document.createElement('div'); nm.className = 'cname'; nm.textContent = c.name; card.appendChild(nm);
      const ds = document.createElement('div'); ds.className = 'cdesc'; ds.textContent = c.desc; card.appendChild(ds);

      if (unlocked) {
        card.onclick = () => { data.selected = key; SaveSystem.save(data); renderMenu(); };
      } else {
        const badge = document.createElement('div'); badge.className = 'lock-badge'; badge.textContent = '🔒 ' + c.price + '¥';
        card.appendChild(badge);
        const btn = document.createElement('button'); btn.className = 'unlock-btn';
        btn.textContent = 'Desbloquear (' + c.price + '¥)';
        btn.onclick = (e) => { e.stopPropagation(); tryUnlock(key); };
        card.appendChild(btn);
      }
      el.charSelect.appendChild(card);
    });
  }

  function tryUnlock(key) {
    const c = Characters[key];
    if (data.gold >= c.price) {
      data.gold -= c.price; data.unlocked[key] = true; data.selected = key;
      SaveSystem.save(data); renderMenu();
      toast('¡' + c.name + ' desbloqueado!');
    } else {
      toast('Necesitas ' + (c.price - data.gold) + '¥ más');
    }
  }

  /* ---------- HUD ---------- */
  UI = {
    updateHud(G) {
      const p = G.player;
      el.xpFill.style.width = (p.xp / p.xpNext * 100) + '%';
      el.lvlText.textContent = 'Nv. ' + p.level;
      el.timeText.textContent = fmtTime(G.time);
      el.killText.textContent = '☠ ' + G.kills;
      el.goldText.textContent = G.runGold + ' ¥';
      el.hpFill.style.width = Math.max(0, p.hp / p.maxhp * 100) + '%';
      el.hpText.textContent = Math.ceil(Math.max(0, p.hp)) + ' / ' + p.maxhp;
      // energía maldita
      el.energyFill.style.width = Math.max(0, p.energy / p.maxEnergy * 100) + '%';
      el.energyText.textContent = '⟡ ' + Math.floor(p.energy) + ' / ' + p.maxEnergy;
      if (el.energyBar) el.energyBar.classList.toggle('empty', p.energy < 10);
      // recarga de la definitiva (E)
      const cd = p.specialCd;
      if (cd > 0) { el.abilityIcon.classList.add('cooling'); el.abilityIcon.textContent = Math.ceil(cd); }
      else { el.abilityIcon.classList.remove('cooling'); el.abilityIcon.textContent = 'E'; }

      // segunda definitiva (Q) — sólo si el personaje la tiene
      if (p.char.special2) {
        el.abilityIcon2.classList.remove('hidden');
        const unlocked = !p.char.canSpecial2 || p.char.canSpecial2(p);
        if (!unlocked) {
          el.abilityIcon2.classList.add('locked'); el.abilityIcon2.classList.remove('cooling');
          el.abilityIcon2.textContent = '🔒';
          el.abilityIcon2.title = p.char.special2Req || '';
        } else if (p.specialCd2 > 0) {
          el.abilityIcon2.classList.remove('locked'); el.abilityIcon2.classList.add('cooling');
          el.abilityIcon2.textContent = Math.ceil(p.specialCd2);
        } else {
          el.abilityIcon2.classList.remove('locked', 'cooling'); el.abilityIcon2.textContent = 'Q';
        }
      } else {
        el.abilityIcon2.classList.add('hidden');
      }
    },

    showLevelUp(picks, G) {
      el.levelup.classList.remove('hidden');
      el.upgradeList.innerHTML = '';
      picks.forEach(u => {
        const lvl = G.upgLevel(u.id), max = G.upgMax(u.id);
        const card = document.createElement('div'); card.className = 'upg-card';
        card.innerHTML = `<div class="ico">${u.ico}</div><div class="un">${u.name}</div>
          <div class="ud">${u.desc}</div><div class="ulvl">Nivel ${lvl}/${max}</div>`;
        card.onclick = () => G.chooseUpgrade(u.id);
        el.upgradeList.appendChild(card);
      });
    },
    hideLevelUp() { el.levelup.classList.add('hidden'); },

    showPause() {
      el.pause.classList.remove('hidden');
    },

    showDomainLine(jp, ro, sub) {
      const d = document.getElementById('domainLine');
      d.innerHTML = `<div class="dl-jp">${jp}</div><div class="dl-ro">${ro}</div>` + (sub ? `<div class="dl-sub">${sub}</div>` : '');
      d.classList.remove('hidden', 'show');
      void d.offsetWidth;          // reinicia la animación
      d.classList.add('show');
    },
    hideDomainLine() { document.getElementById('domainLine').classList.add('hidden'); }
  };

  /* ---------- Transiciones de pantalla ---------- */
  function toGame() {
    if (window.SFX) SFX.init();
    el.menu.classList.add('hidden');
    el.hud.classList.remove('hidden');
    Game.start(data.selected);
  }
  function toMenu() {
    el.hud.classList.add('hidden');
    el.gameover.classList.add('hidden');
    el.pause.classList.add('hidden');
    el.levelup.classList.add('hidden');
    UI.hideDomainLine();
    Game.state = 'menu';
    renderMenu();
    el.menu.classList.remove('hidden');
  }

  Game.onGameOver = function (win, res) {
    // sumar yenes ganados al total y guardar récords
    data.gold += res.gold;
    if (res.time > data.best.time) data.best.time = res.time;
    if (res.kills > data.best.kills) data.best.kills = res.kills;
    SaveSystem.save(data);
    el.hud.classList.add('hidden');
    el.goTitle.textContent = win ? '¡SUPERVIVIENTE!' : 'DERROTADO';
    el.goTitle.className = win ? 'win' : '';
    el.goStats.innerHTML = `Tiempo: <b>${fmtTime(res.time)}</b><br>
      Maldiciones exorcizadas: <b>${res.kills}</b><br>
      Yenes obtenidos: <b>${res.gold} ¥</b><br>
      <span style="font-size:13px;color:#9a93c4">Total: ${data.gold} ¥ · Récord: ${fmtTime(data.best.time)} / ${data.best.kills} ☠</span>`;
    el.gameover.classList.remove('hidden');
  };

  /* ---------- Botones ---------- */
  el.playBtn.onclick = toGame;
  el.goBtn.onclick = toMenu;
  el.quitBtn.onclick = () => { el.pause.classList.add('hidden'); toMenu(); };
  el.resumeBtn.onclick = () => { el.pause.classList.add('hidden'); Game.resume(); };
  el.saveBtn.onclick = () => { SaveSystem.save(data) ? toast('Progreso guardado ✓') : toast('Error al guardar'); };
  el.resetBtn.onclick = () => {
    if (confirm('¿Borrar TODO el progreso (yenes y personajes)?')) { data = SaveSystem.reset(); renderMenu(); toast('Datos borrados'); }
  };

  // permitir reanudar con Espacio/Esc desde pausa
  window.addEventListener('keydown', e => {
    if (Game.state === 'pause' && (e.key === 'Escape' || e.key.toLowerCase() === 'p')) {
      el.pause.classList.add('hidden'); Game.resume();
    }
  });

  /* ---------- Arranque ---------- */
  Assets.build();
  renderMenu();
  // cuando cargue el spritesheet de Gojo, refresca el menú para mostrar su retrato real
  if (!Assets.gojoReady) Assets.gojoSheet.addEventListener('load', () => { if (Game.state === 'menu') renderMenu(); });
  if (!Assets.sukunaReady) Assets.sukunaSheet.addEventListener('load', () => { if (Game.state === 'menu') renderMenu(); });
  Game._startLoop();
})();
