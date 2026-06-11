/* input.js — teclado */
(function () {
  const keys = {};
  const pressed = {};
  const map = {
    w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down',
    a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right',
    ' ': 'ability', e: 'ability', q: 'ability2', p: 'pause', escape: 'pause'
  };
  window.addEventListener('keydown', e => {
    if (window.SFX) SFX.init();        // desbloquea el audio en el primer gesto
    const k = e.key.toLowerCase();
    const m = map[k];
    if (m) {
      e.preventDefault();
      if (!keys[m]) pressed[m] = true;
      keys[m] = true;
    }
  });
  window.addEventListener('keyup', e => {
    const m = map[e.key.toLowerCase()];
    if (m) keys[m] = false;
  });

  window.Input = {
    keys,
    // devuelve vector de movimiento normalizado
    move() {
      let x = 0, y = 0;
      if (keys.left) x -= 1; if (keys.right) x += 1;
      if (keys.up) y -= 1; if (keys.down) y += 1;
      if (x && y) { const d = Math.SQRT1_2; x *= d; y *= d; }
      return { x, y };
    },
    // "justo presionado" (se consume)
    consume(action) {
      if (pressed[action]) { pressed[action] = false; return true; }
      return false;
    }
  };
})();
