(function () {
  const LINES = [['PE', 'ATA', 'PD'], ['MEI', 'MC', 'VOL'], ['LE', 'ZAG', 'DEF', 'LD'], ['GOL']];
  const MIDDLE = 1;

  function ceilingStatus({ ceiling, price, leading }) {
    if (leading === true) return { tone: 'lead', text: `Você está na frente${price === null ? '' : ` (R$ ${price})`}` };
    if (!ceiling) return { tone: 'idle', text: 'Não vale dar lance' };
    if (price === null) return { tone: 'idle', text: 'Aguardando o preço' };
    return price + 1 <= ceiling
      ? { tone: 'go', text: `Vale cobrir (está R$ ${price})` }
      : { tone: 'stop', text: `Passou do teto (está R$ ${price})` };
  }

  function lineupRows({ names, positions, shorts, previous }) {
    const wide = positions.filter((pos) => pos === 'ATA').length >= 2;
    const lines = wide ? [['ATA'], ['PE', 'MEI', 'MC', 'VOL', 'PD'], LINES[2], LINES[3]] : LINES;
    const rows = lines.map(() => []);
    names.forEach((name, i) => {
      const pos = positions[i];
      const found = lines.findIndex((line) => line.includes(pos));
      rows[found < 0 ? MIDDLE : found].push({
        index: i,
        label: shorts[name] || name,
        pos,
        moved: previous[name] !== undefined && previous[name] !== pos,
      });
    });
    rows.forEach((row, i) => row.sort((x, y) => lines[i].indexOf(x.pos) - lines[i].indexOf(y.pos)));
    return rows.filter((row) => row.length);
  }

  globalThis.PracadaView = { ceilingStatus, lineupRows };
  if (typeof module !== 'undefined') module.exports = globalThis.PracadaView;
})();
