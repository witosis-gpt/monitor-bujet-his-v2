(() => {
  const n = value => Number(value) || 0;
  const correctedRemaining = values => n(values.pagu) - n(values.potential ?? values.sp2d);
  const rowMetric = row => ({
    pagu: n(row.pagu),
    sp2d: n(row.cumulative),
    accrual: n(row.accrualOutstanding),
    potential: n(row.potential ?? row.cumulative),
    remaining: n(row.pagu) - n(row.potential ?? row.cumulative),
  });

  // Core rule: Sisa Anggaran = Pagu - Potensi Realisasi (SP2D + Akrual Berjalan).
  // Keep % SP2D as the official/definitive absorption metric.
  module2AddTotals = function module2AddTotalsCorrected(target, values) {
    target.pagu += n(values.pagu);
    target.sp2d += n(values.sp2d);
    target.accrual += n(values.accrual);
    target.potential += n(values.potential);
    target.remaining += correctedRemaining(values);
  };

  potentialComposition = function potentialCompositionCorrected() {
    const rows = activeSnapshot?.pairedRows || [];
    const scopes = { deputy: rows };
    Object.keys(directorateCatalog).forEach(id => {
      scopes[id] = rows.filter(row => row.directorateCode === id);
    });
    return Object.fromEntries(Object.entries(scopes).map(([scope, scopeRows]) => [scope, {
      categories: categoryDefinitions.map(definition => {
        const accounts = scopeRows.filter(row => accountCategory(row) === definition.category);
        return {
          category: definition.category,
          color: definition.color,
          pagu: accounts.reduce((sum, row) => sum + n(row.pagu), 0),
          realization: accounts.reduce((sum, row) => sum + n(row.cumulative), 0),
          potential: accounts.reduce((sum, row) => sum + n(row.potential ?? row.cumulative), 0),
          remaining: accounts.reduce((sum, row) => sum + n(row.pagu) - n(row.potential ?? row.cumulative), 0),
          accounts,
        };
      }),
    }]));
  };

  groupDrillAccounts = function groupDrillAccountsCorrected(accounts) {
    return Object.values(accounts.reduce((groups, row) => {
      const key = `${row.accountCode}::${row.accountName}`;
      const group = groups[key] || {
        accountCode: row.accountCode,
        accountName: row.accountName,
        pagu: 0,
        cumulative: 0,
        accrualOutstanding: 0,
        potential: 0,
        remaining: 0,
        roCount: 0,
      };
      const metric = rowMetric(row);
      group.pagu += metric.pagu;
      group.cumulative += metric.sp2d;
      group.accrualOutstanding += metric.accrual;
      group.potential += metric.potential;
      group.remaining += metric.remaining;
      group.roCount++;
      groups[key] = group;
      return groups;
    }, {}));
  };

  console.info('[Budget Logic] corrected: Sisa = Pagu - Potensi (SP2D + Akrual)');
})();
