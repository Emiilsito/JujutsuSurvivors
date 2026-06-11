/* ============================================================
   audio.js — Efectos de sonido sintetizados (Web Audio API) y
   voz japonesa real para la Expansión de Dominio (SpeechSynthesis).
   No usa archivos externos. Se llama window.SFX (no pisar window.Audio).
   ============================================================ */
(function () {
  let ctx = null;
  function ac() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } }
    return ctx;
  }
  function noiseBuffer(c, dur) {
    const n = Math.max(1, Math.floor(c.sampleRate * dur));
    const b = c.createBuffer(1, n, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function env(c, node, t, a, peak, d) {
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    node.connect(g);
    return g;
  }

  // precarga de voces (algunos navegadores las cargan async)
  let voicesReady = false;
  function loadVoices() { try { if (window.speechSynthesis) { speechSynthesis.getVoices(); voicesReady = true; } } catch (e) {} }
  if (window.speechSynthesis) {
    loadVoices();
    speechSynthesis.onvoiceschanged = loadVoices;
  }

  const SFX = {
    enabled: true,
    init() { const c = ac(); if (c && c.state === 'suspended') c.resume(); loadVoices(); },

    // CHASQUIDO de Black Flash: crack agudo + golpe grave
    blackFlash() {
      const c = ac(); if (!c || !this.enabled) return; const t = c.currentTime;
      // crack (ruido filtrado, muy corto)
      const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 0.16);
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(2600, t); bp.frequency.exponentialRampToValueAtTime(700, t + 0.14); bp.Q.value = 0.9;
      src.connect(bp);
      const g = env(c, bp, t, 0.004, 0.8, 0.14); g.connect(c.destination);
      src.start(t); src.stop(t + 0.18);
      // golpe grave (impacto)
      const o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.16);
      const og = env(c, o, t, 0.003, 0.6, 0.16); og.connect(c.destination);
      o.start(t); o.stop(t + 0.2);
      // brillo metálico
      const o2 = c.createOscillator(); o2.type = 'square'; o2.frequency.setValueAtTime(1400, t); o2.frequency.exponentialRampToValueAtTime(300, t + 0.1);
      const og2 = env(c, o2, t, 0.002, 0.12, 0.1); og2.connect(c.destination); o2.start(t); o2.stop(t + 0.12);
    },

    // BOOM grave del despliegue del dominio
    domainBoom() {
      const c = ac(); if (!c || !this.enabled) return; const t = c.currentTime;
      const o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(28, t + 1.1);
      const og = env(c, o, t, 0.05, 0.7, 1.2); og.connect(c.destination); o.start(t); o.stop(t + 1.4);
      // swell de ruido (aire)
      const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 1.4);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(200, t); lp.frequency.exponentialRampToValueAtTime(1200, t + 0.6); src.connect(lp);
      const g = env(c, lp, t, 0.4, 0.25, 0.9); g.connect(c.destination); src.start(t); src.stop(t + 1.4);
    },

    // CARGA + estallido del Púrpura
    purpleCharge() {
      const c = ac(); if (!c || !this.enabled) return; const t = c.currentTime;
      const o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(80, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.7);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; o.connect(lp);
      const g = env(c, lp, t, 0.5, 0.35, 0.3); g.connect(c.destination); o.start(t); o.stop(t + 0.85);
    },
    purpleBoom() {
      const c = ac(); if (!c || !this.enabled) return; const t = c.currentTime;
      const o = c.createOscillator(); o.type = 'triangle';
      o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.5);
      const og = env(c, o, t, 0.01, 0.7, 0.6); og.connect(c.destination); o.start(t); o.stop(t + 0.7);
      const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 0.5);
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 600; src.connect(bp);
      const g = env(c, bp, t, 0.01, 0.4, 0.45); g.connect(c.destination); src.start(t); src.stop(t + 0.5);
    },

    // Llamarada de fuego (Fūga)
    fire() {
      const c = ac(); if (!c || !this.enabled) return; const t = c.currentTime;
      const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 0.5);
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(2600, t + 0.3); bp.Q.value = 0.6; src.connect(bp);
      const g = env(c, bp, t, 0.02, 0.45, 0.4); g.connect(c.destination); src.start(t); src.stop(t + 0.5);
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.4);
      const og = env(c, o, t, 0.02, 0.25, 0.4); og.connect(c.destination); o.start(t); o.stop(t + 0.45);
    },

    // VOZ japonesa del dominio (Gojo: Muryōkūsho · Sukuna: Fukuma Mizushi…)
    sayDomain(text) {
      try {
        if (!window.speechSynthesis) return;
        const u = new SpeechSynthesisUtterance(text || '領域展開、無量空処');
        u.lang = 'ja-JP'; u.rate = 0.92; u.pitch = 0.6; u.volume = 1;
        const vs = speechSynthesis.getVoices();
        const jv = vs.find(v => /ja(-|_)?JP|japan|日本/i.test(v.lang + ' ' + v.name));
        if (jv) u.voice = jv;
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
      } catch (e) {}
    }
  };

  window.SFX = SFX;
})();
