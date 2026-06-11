/* ============================================================
   characters.js — Definición de los personajes jugables,
   sus auto-ataques (técnicas) y su habilidad especial (Espacio).
   Las funciones de ataque reciben (G, p) donde:
     G = objeto Game con helpers (spawnHit, spawnProjectile, nearest...)
     p = player
   ============================================================ */
(function () {
  const PRICE = 1000;

  const Characters = {
    yuji: {
      key: 'yuji', name: 'Yuji Itadori', price: PRICE,
      desc: 'Fuerza física descomunal. Golpea cuerpo a cuerpo con puños demoledores.',
      base: { hp: 120, speed: 175, power: 1.0 },
      ability: { name: 'Puño Divergente (Black Flash)', cd: 7 },

      // AUTO: puñetazo frontal en arco hacia donde mira
      weapon: {
        name: 'Puñetazo', baseCd: 0.62, range: 64, arc: 1.15, dmg: 22,
        attack(G, p, stats) {
          const reach = this.range * stats.area;
          G.spawnMelee(p.x, p.y, p.facing, reach, this.arc, this.dmg * stats.power, {
            knockback: 220, color: '#ffd86b', sprite: 'punch', life: 0.16
          });
          // Divergent Fist: segundo impacto retardado
          G.after(0.12, () => {
            if (!p.dead) G.spawnMelee(p.x, p.y, p.facing, reach * 0.9, this.arc, this.dmg * 0.6 * stats.power,
              { knockback: 120, color: '#ff7a3c', sprite: 'punch', life: 0.12 });
          });
        }
      },
      special(G, p, stats) {
        // Black Flash: golpe enorme con crítico garantizado alrededor
        G.flash('#ff3c5a');
        G.shake(10);
        G.castFx(p.x, p.y, '#ff7a3c');
        G.spawnMelee(p.x, p.y, p.facing, 130 * stats.area, Math.PI * 1.1,
          this.weapon.dmg * 4.5 * stats.power, { knockback: 460, color: '#ff2b6e', sprite: 'blackflash', life: 0.3, crit: true });
        G.popup(p.x, p.y - 30, 'BLACK FLASH!', '#ff3c5a');
      }
    },

    nobara: {
      key: 'nobara', name: 'Nobara Kugisaki', price: PRICE,
      desc: 'Técnica Muñeca de Paja. Lanza clavos a distancia y resuena el daño.',
      base: { hp: 95, speed: 168, power: 1.0 },
      ability: { name: 'Resonancia (Hairpin)', cd: 9 },

      // AUTO: clavos hacia el enemigo más cercano
      weapon: {
        name: 'Clavos', baseCd: 0.5, dmg: 14, speed: 460,
        attack(G, p, stats) {
          const t = G.nearestEnemy(p.x, p.y, 520);
          let ang = t ? Math.atan2(t.y - p.y, t.x - p.x) : (p.facing > 0 ? 0 : Math.PI);
          const count = 1 + Math.floor(stats.multishot);
          for (let i = 0; i < count; i++) {
            const a = ang + (i - (count - 1) / 2) * 0.16;
            G.spawnProjectile(p.x, p.y, a, this.speed, this.dmg * stats.power, {
              color: '#ffe9a3', kind: 'nail', pierce: 1 + Math.floor(stats.pierce), life: 1.1, marks: true
            });
          }
        }
      },
      special(G, p, stats) {
        // Resonancia: detona todos los enemigos marcados + onda
        G.flash('#d94f6a'); G.shake(8);
        G.castFx(p.x, p.y, '#ff8aa8');
        G.popup(p.x, p.y - 30, 'RESONANCIA', '#ff8aa8');
        let hit = false;
        G.enemies.forEach(e => {
          if (e.marked) {
            hit = true;
            G.damage(e, this.weapon.dmg * 5 * stats.power, { color: '#ff5a8a', crit: true });
            G.burst(e.x, e.y, '#ff5a8a');
          }
        });
        // onda expansiva
        G.spawnShock(p.x, p.y, 200 * stats.area, this.weapon.dmg * 2 * stats.power, '#ff8aa8');
        if (!hit) G.popup(p.x, p.y - 50, '(sin marcas)', '#a98');
      }
    },

    megumi: {
      key: 'megumi', name: 'Megumi Fushiguro', price: PRICE,
      desc: 'Técnica de las Diez Sombras. Invoca shikigami que cazan solos.',
      base: { hp: 105, speed: 162, power: 1.0 },
      ability: { name: 'Mahoraga / Nue', cd: 12 },

      // AUTO: corte de sombra al enemigo cercano + mantiene shikigami orbitando
      weapon: {
        name: 'Sombra', baseCd: 0.7, dmg: 16,
        attack(G, p, stats) {
          const t = G.nearestEnemy(p.x, p.y, 360);
          if (t) {
            const a = Math.atan2(t.y - p.y, t.x - p.x);
            G.spawnProjectile(p.x, p.y, a, 520, this.dmg * stats.power, {
              color: '#3a6b8c', kind: 'slash', pierce: 2 + Math.floor(stats.pierce), life: 0.6
            });
          }
          // asegura que tenga perros divinos (shikigami) orbitando
          G.ensureShikigami(p, 1 + Math.floor(stats.multishot), this.dmg * 0.7 * stats.power);
        }
      },
      special(G, p, stats) {
        // Nue: relámpago en área grande
        G.flash('#3ca0ff'); G.shake(9);
        G.castFx(p.x, p.y, '#7ad0ff');
        G.popup(p.x, p.y - 30, 'NUE', '#7ad0ff');
        const targets = G.enemiesInRadius(p.x, p.y, 280 * stats.area);
        targets.forEach(e => {
          G.damage(e, this.weapon.dmg * 3.5 * stats.power, { color: '#7ad0ff', crit: true });
          G.bolt(p.x, p.y, e.x, e.y, '#7ad0ff');
        });
        // invoca perro extra temporal
        G.ensureShikigami(p, 3, this.weapon.dmg * 0.9 * stats.power);
      }
    },

    gojo: {
      key: 'gojo', name: 'Satoru Gojo', price: 0,
      desc: 'El más fuerte. Puñetazo + Black Flash; desbloquea Azul/Rojo. E: Dominio · Q: Púrpura (Nv.10).',
      base: { hp: 150, speed: 200, power: 1.45 },
      ability: { name: 'Expansión de Dominio (E)', cd: 18 },
      sheet: true, // usa el spritesheet real para sprites y efectos

      // PASIVA "Infinito": probabilidad de anular daño recibido (se aplica en game.js)
      infinity: 0.25,

      ability2: { name: 'Hollow Púrpura (Q)', cd: 22 },

      // AUTO: el PRIMER ataque es el PUÑETAZO (con posibilidad de Black Flash).
      // Subiendo de nivel se desbloquean el Azul y el Rojo, que entran en la
      // rotación (Puño → Azul → Rojo).
      weapon: {
        name: 'Técnica Maldita', baseCd: 1.0, dmg: 50, _step: 0,
        attack(G, p, stats) {
          const t = G.nearestEnemy(p.x, p.y, 560);
          const ang = t ? Math.atan2(t.y - p.y, t.x - p.x) : (p.facing > 0 ? 0 : Math.PI);
          if (t) p.facing = t.x < p.x ? -1 : 1;
          const n = 1 + Math.floor(stats.multishot);
          const rot = ['punch'];
          if (p.gojoBlue) rot.push('blue');
          if (p.gojoRed) rot.push('red');
          let kind = rot[this._step % rot.length]; this._step++;
          // los orbes cuestan energía maldita; sin energía, cae al puñetazo (gratis)
          const ORB_COST = 10;
          if ((kind === 'blue' || kind === 'red') && (p.energy || 0) < ORB_COST) kind = 'punch';
          p.attackKind = kind;

          if (kind === 'punch') {
            // PUÑETAZO cuerpo a cuerpo. Black Flash: doble probabilidad (~30%),
            // x2.5 daño, chispas y chasquido (se resuelve al impactar, en game.js).
            const reach = 72 * stats.area;
            const bf = Math.random() < 0.30;
            G.spawnMelee(p.x, p.y, p.facing, reach, 1.15, this.dmg * 1.4 * stats.power, {
              color: bf ? '#ff2b6e' : '#ffe9a3', sprite: 'punch', life: 0.16,
              knockback: bf ? 520 : 280, blackFlash: bf
            });
            return;
          }

          const spec = {
            blue: { speed: 340, dmgM: 1.0, pull: 300, knockback: 0, radius: 30, life: 1.5 },
            red:  { speed: 560, dmgM: 1.4, pull: 0,   knockback: 460, radius: 24, life: 1.0 }
          }[kind];
          const color = { blue: '#3ca0ff', red: '#ff3b3b' }[kind];
          p.energy -= ORB_COST;       // consumo de energía maldita
          if (kind === 'blue') p.blueCount = (p.blueCount || 0) + 1;
          if (kind === 'red') p.redCount = (p.redCount || 0) + 1;
          for (let i = 0; i < n; i++) {
            const a = ang + (i - (n - 1) / 2) * 0.14;
            G.spawnProjectile(p.x, p.y, a, spec.speed, this.dmg * spec.dmgM * stats.power, {
              color, kind: 'orb', fx: kind, pierce: 99,
              life: spec.life, pull: spec.pull, knockback: spec.knockback, radius: spec.radius * stats.area
            });
          }
        }
      },

      // DEFINITIVA 1 (E): Expansión de Dominio (gestionada por Game.gojoDomainPress,
      // que controla energía, el límite de 3 usos y la combo del Púrpura 200%).
      special(G, p, stats) { G.startDomain(p, this.weapon.dmg, stats); },

      // DEFINITIVA 2 (Q): Hollow Púrpura. Sólo disponible a Nv.10 habiendo usado
      // Azul, Rojo y Dominio al menos 3 veces cada uno. Combina Rojo+Azul en un
      // orbe Púrpura que orbita a Gojo causando daño masivo.
      canSpecial2(p) {
        // ⚠️ PRUEBAS: bloqueo desactivado temporalmente. Para reactivarlo,
        // borra la línea `return true;` de abajo.
        return true;
        // eslint-disable-next-line no-unreachable
        return p.level >= 10 && (p.blueCount || 0) >= 3 && (p.redCount || 0) >= 3 && (p.domainCount || 0) >= 3;
      },
      special2Req: 'Nv.10 · Azul ×3 · Rojo ×3 · Dominio ×3',
      special2(G, p, stats) {
        G.startPurple(p, this.weapon.dmg, stats);
      }
    },

    sukuna: {
      key: 'sukuna', name: 'Ryōmen Sukuna', price: PRICE * 2,
      desc: 'El Rey de las Maldiciones (Shibuya). Puñetazo, Desmantelar y Cortar. E: Fūga · Q: Santuario Malévolo.',
      base: { hp: 165, speed: 192, power: 1.5 },
      ability: { name: 'Fūga (E)', cd: 8 },
      ability2: { name: 'Santuario Malévolo (Q)', cd: 24 },
      sheet: true,

      // AUTO: combo Puñetazo → Desmantelar (tajos rectos) → Cortar (tajo fuerte)
      weapon: {
        name: 'Técnica de Sukuna', baseCd: 0.7, dmg: 42, _step: 0,
        attack(G, p, stats) {
          const t = G.nearestEnemy(p.x, p.y, 560);
          const ang = t ? Math.atan2(t.y - p.y, t.x - p.x) : (p.facing > 0 ? 0 : Math.PI);
          if (t) p.facing = t.x < p.x ? -1 : 1;
          const seq = ['punch', 'dismantle', 'cleave'];
          const kind = seq[this._step % seq.length]; this._step++;
          if (kind === 'punch') {
            p.attackKind = 'punch';
            G.spawnMelee(p.x, p.y, p.facing, 72 * stats.area, 1.0, this.dmg * stats.power,
              { color: '#ff5a3c', sprite: 'punch', life: 0.16, knockback: 300 });
          } else if (kind === 'dismantle') {
            // 解 Desmantelar: tajos rectos que atraviesan todo
            p.attackKind = 'slash';
            const n = 2 + Math.floor(stats.multishot);
            for (let i = 0; i < n; i++) {
              const a = ang + (i - (n - 1) / 2) * 0.13;
              G.spawnProjectile(p.x, p.y, a, 660, this.dmg * 0.8 * stats.power,
                { color: '#ffd0c0', kind: 'slash', pierce: 999, life: 0.5 });
            }
          } else {
            // 捌 Cortar: tajo fuerte en arco, crítico
            p.attackKind = 'slash';
            G.spawnMelee(p.x, p.y, p.facing, 100 * stats.area, 1.6, this.dmg * 1.8 * stats.power,
              { color: '#ff3030', sprite: 'slash', life: 0.2, knockback: 260, crit: true });
            G.burst(p.x + p.facing * 50, p.y, '#ffd0c0', 8);
          }
        }
      },

      // DEFINITIVA 1 (E): Fūga — flecha de fuego (con sello de manos)
      special(G, p, stats) { G.fuga(p, this.weapon.dmg, stats); },

      // DEFINITIVA 2 (Q): Expansión de Dominio — Santuario Malévolo (伏魔御厨子)
      special2(G, p, stats) { G.malevolentShrine(p, this.weapon.dmg, stats); }
    }
  };

  Characters.order = ['gojo', 'sukuna', 'yuji', 'nobara', 'megumi'];
  window.Characters = Characters;
})();
