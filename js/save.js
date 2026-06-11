/* save.js — persistencia en localStorage */
(function () {
  const KEY = 'jujutsu_survivors_save_v1';
  const DEFAULT = {
    gold: 0,
    unlocked: { gojo: true, sukuna: true, yuji: false, nobara: false, megumi: false },
    selected: 'gojo',
    best: { time: 0, kills: 0 }
  };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return structuredClone(DEFAULT);
      const data = JSON.parse(raw);
      // merge defensivo
      return Object.assign(structuredClone(DEFAULT), data, {
        unlocked: Object.assign({}, DEFAULT.unlocked, data.unlocked),
        best: Object.assign({}, DEFAULT.best, data.best)
      });
    } catch (e) {
      return structuredClone(DEFAULT);
    }
  }

  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
    catch (e) { return false; }
  }

  function reset() {
    localStorage.removeItem(KEY);
    return structuredClone(DEFAULT);
  }

  window.SaveSystem = { load, save, reset, DEFAULT };
})();
