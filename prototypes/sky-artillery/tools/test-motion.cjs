// Select the game's own motion preference in JSDOM, including opaque file: origins.
// OS reduced-motion emulation alone must never disable the game's default VFX.
module.exports = function setTestMotion(window, reduced) {
  const values = new Map([['arcadex.sky-artillery.reduce-motion', String(Boolean(reduced))]]);
  Object.defineProperty(window, 'localStorage', { configurable: true, value: {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  } });
};
