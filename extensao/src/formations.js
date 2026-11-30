(function () {
  const split = (table) => Object.fromEntries(Object.entries(table).map(([name, slots]) => [name, slots.split(' ')]));

  const ELEVEN = split({
    '3-4-2-1': 'GOL ZAG ZAG ZAG LE MC MC LD MEI MEI ATA',
    '3-4-3': 'GOL ZAG ZAG ZAG LE MC MC LD PE ATA PD',
    '3-5-2': 'GOL ZAG ZAG ZAG LE MC VOL MC LD ATA ATA',
    '4-1-4-1': 'GOL LE ZAG ZAG LD VOL PE MC MC PD ATA',
    '4-2-3-1': 'GOL LE ZAG ZAG LD VOL VOL PE MEI PD ATA',
    '4-2-4 Tudo ou nada': 'GOL LE ZAG ZAG LD MC MC PE ATA ATA PD',
    '4-3-1-2': 'GOL LE ZAG ZAG LD MC VOL MC MEI ATA ATA',
    '4-3-3 Padrão': 'GOL LE ZAG ZAG LD MC VOL MC PE ATA PD',
    '4-4-2': 'GOL LE ZAG ZAG LD PE MC MC PD ATA ATA',
    '4-4-2 Losango': 'GOL LE ZAG ZAG LD VOL MC MC MEI ATA ATA',
    '5-3-2 Retranca': 'GOL LE ZAG ZAG ZAG LD MC VOL MC ATA ATA',
    '5-4-1 Retranca': 'GOL LE ZAG ZAG ZAG LD PE MC MC PD ATA',
  });

  const FIVE = split({
    '1-1-2': 'GOL ZAG MC ATA ATA',
    '1-2-1': 'GOL ZAG PE PD ATA',
    '1-3 Tudo ou nada': 'GOL ZAG PE ATA PD',
    '2-0-2': 'GOL ZAG ZAG ATA ATA',
    '2-1-1': 'GOL ZAG ZAG MC ATA',
    '3-1 Retranca': 'GOL LE ZAG LD ATA',
  });

  const SEVEN = Object.fromEntries(['1-2-3 Tudo ou nada', '2-2-2', '2-3-1', '3-1-2', '3-2-1', '4-1-1 Retranca'].map((name) => {
    const [def, mid, att] = name.split(' ')[0].split('-').map(Number);
    return [name, ['GOL', ...Array(def).fill('DEF'), ...Array(mid).fill('MEI'), ...Array(att).fill('ATA')]];
  }));

  const BY_SIZE = { 5: FIVE, 7: SEVEN, 11: ELEVEN };
  const REFUSED = ['4-3-3 Ofensivo', '4-3-3 Contenção', '4-3-3 Equilibrado'];

  const slotsOf = (formation, size, learned = {}) => learned[formation] ?? BY_SIZE[size]?.[formation] ?? null;

  globalThis.PracadaFormations = { slotsOf, REFUSED };
  if (typeof module !== 'undefined') module.exports = globalThis.PracadaFormations;
})();
