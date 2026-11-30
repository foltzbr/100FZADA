(function () {
  const KEY = 'fzada.history';
  const LIMIT = 200;
  const WEIGHT = 20;

  const bucket = (edge) => (typeof edge !== 'number' ? 'igual' : edge <= -4 ? 'bem-fraco' : edge <= -2 ? 'fraco' : edge >= 2 ? 'forte' : 'igual');

  const START = {
    'bem-fraco': { defende: 0.9, pressao: 0.82, equilibrado: 0.75 },
    fraco: { pressao: 1.13, equilibrado: 1.02, defende: 1 },
    igual: { pressao: 1.48, equilibrado: 1.38, defende: 1.3 },
    forte: { pressao: 2.05, equilibrado: 1.84, defende: 1.64 },
  };

  const points = ({ my, their }) => (my > their ? 3 : my === their ? 1 : their - my >= 3 ? -0.5 : 0);

  function bestStart(matches, edge) {
    const level = bucket(edge);
    const score = (start) => {
      const mine = matches.filter((m) => m.start === start && bucket(m.edge) === level);
      return (START[level][start] * WEIGHT + mine.reduce((sum, m) => sum + points(m), 0)) / (WEIGHT + mine.length);
    };
    return Object.keys(START[level]).reduce((best, start) => (score(start) > score(best) ? start : best));
  }

  const startKey = (posture) => ({ 'Pressão total': 'pressao', Equilibrado: 'equilibrado', Defender: 'defende' })[posture] ?? null;

  function summary(matches) {
    const count = (test) => matches.filter(test).length;
    return {
      games: matches.length,
      wins: count((m) => m.my > m.their),
      draws: count((m) => m.my === m.their),
      losses: count((m) => m.my < m.their),
      goals: matches.reduce((sum, m) => sum + m.my, 0),
      against: matches.reduce((sum, m) => sum + m.their, 0),
    };
  }

  function createHistory(storage) {
    let matches = [];
    try {
      const saved = JSON.parse(storage.getItem(KEY));
      if (Array.isArray(saved)) matches = saved;
    } catch {  }
    return {
      all: () => matches,
      add(match) {
        if (matches.some((m) => m.id === match.id)) return false;
        matches = [...matches, match].slice(-LIMIT);
        try { storage.setItem(KEY, JSON.stringify(matches)); } catch {  }
        return true;
      },
    };
  }

  globalThis.PracadaHistory = { createHistory, bestStart, summary, bucket, startKey };
  if (typeof module !== 'undefined') module.exports = globalThis.PracadaHistory;
})();
