(function () {
  function createTactician() {
    let lastSet = null;
    let heldScore = null;

    function reset() {
      lastSet = null;
      heldScore = null;
    }

    function step({ auto, current, match, base }) {
      if (!auto) {
        reset();
        return null;
      }
      if (!match) return null;
      const score = `${match.my}-${match.their}`;
      if (heldScore !== null) {
        if (score === heldScore) return null;
        reset();
      }
      if (lastSet !== null && current !== lastSet) {
        heldScore = score;
        return null;
      }
      const wanted = globalThis.PracadaEngine.livePosture({ ...match, base });
      lastSet = wanted;
      return wanted === current ? null : wanted;
    }

    return { step, reset, failed: () => { lastSet = null; } };
  }

  globalThis.PracadaTactic = { createTactician };
  if (typeof module !== 'undefined') module.exports = globalThis.PracadaTactic;
})();
