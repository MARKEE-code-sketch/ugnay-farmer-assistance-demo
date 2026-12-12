(() => {
  const KEY = 'ugnay.review-cases.v1';
  const { scenarios, evaluateCase, reviewEngine } = globalThis.Ugnay;

  // Presentation-only migration for saved records from the earlier frontend demo.
  // Evidence IDs, quantities, officer decisions, timestamps and proof links stay intact.
  function migratePresentation(record) {
    const replacements = [
      ['High priority follows an illustrative demo rule;', 'Prioritize officer follow-up before planting;'],
      ['All four sample quantities', 'All four recorded quantities'],
      ['Scripted call replayed', 'Call replayed'],
      ['New cumulative receipt (demo)', 'New cumulative receipt'],
      ['Independent field verification (demo)', 'Independent field verification'],
      ['Fictional corrective receipt submitted', 'Corrective receipt submitted'],
      ['Fictional local officer independently confirms', 'The local officer verification records'],
      [' This is simulated evidence, not a real field visit.', ''],
      ['Fictional seed-assistance allocation', 'Seed-assistance allocation'],
      ['Fictional dispatch', 'Dispatch'],
      ['Fictional receipt', 'Receipt'],
      ['Scripted English conversation:', 'Farmer conversation:'],
      ['Scripted no-answer outcome.', 'No-answer outcome.'],
      ['This is a simulated automated seed-assistance follow-up.', 'This is an automated seed-assistance follow-up.'],
      ['Simulated contact attempt started.', 'Contact attempt started.'],
      ['This sample record', 'This record'],
      ['these sample records', 'these records'],
      ['the sample receipt', 'the receipt'],
      ['three sample records', 'three records'],
      ['within this fictional case', 'for this case'],
      ['Eligibility assessment is outside this demo.', 'Eligibility assessment is outside this review.'],
      ['No real signature or identity document is used in this demo.', 'Signature and identity documents are not shown here.'],
      ['No real signature or identity document is displayed.', 'Signature and identity documents are not shown here.']
    ];
    const text = value => typeof value === 'string' ? replacements.reduce((current, [oldText, newText]) => current.replaceAll(oldText, newText), value) : value;
    const migrated = structuredClone(record);
    for (const field of ['severityReason', 'summary', 'recommendation']) migrated[field] = text(migrated[field]);
    migrated.transcript = migrated.transcript.map(turn => ({ ...turn, text: text(turn.text) }));
    migrated.evidence = migrated.evidence.map(source => ({ ...source, title: text(source.title), detail: text(source.detail) }));
    migrated.history = migrated.history.map(event => ({ ...event, title: text(event.title), detail: text(event.detail) }));
    if (migrated.policyId === 'DEMO-RECEIPT-01') migrated.policyId = 'PROC-RECEIPT-01';
    return migrated;
  }

  function sampleRecords() {
    const earlier = '2026-12-11T08:30:00.000Z';
    const records = scenarios.map((scenario) => reviewEngine.createRecord(scenario, evaluateCase(scenario), earlier));
    const ana = records[0];
    ana.id = 'UG-091';
    ana.farmer = { name: 'Ana Dela Cruz', location: 'Iloilo', initials: 'AC' };
    ana.transcript = ana.transcript.map((turn) => ({ ...turn, text: turn.text.replaceAll('Elena', 'Ana') }));
    ana.evidence = ana.evidence.map((source) => ({ ...source, detail: source.detail.replaceAll('Elena Reyes', 'Ana Dela Cruz').replaceAll('Elena', 'Ana') }));
    return records.map((record) => ({ ...migratePresentation(record), sampleHistory: true, callCount: 1 }));
  }

  function createCaseStore(storage) {
    let records = sampleRecords();
    let persistent = Boolean(storage);
    try {
      const saved = JSON.parse(storage?.getItem(KEY) || 'null');
      if (saved?.version === 1 && Array.isArray(saved.records) && saved.records.every((record) => record.id && record.farmer?.name && Array.isArray(record.history) && Array.isArray(record.evidence) && Array.isArray(record.transcript) && record.quantities)) records = saved.records.map(migratePresentation);
    } catch { persistent = false; }
    function persist() {
      try {
        if (storage) { storage.setItem(KEY, JSON.stringify({ version: 1, records })); persistent = true; }
      } catch { persistent = false; }
    }
    persist();
    return {
      list: () => structuredClone(records),
      get: (id) => structuredClone(records.find((record) => record.id === id)),
      isPersistent: () => persistent,
      recordCall(scenario, result, now = new Date().toISOString()) {
        const next = migratePresentation(reviewEngine.createRecord(scenario, result, now));
        const existing = records.find((record) => record.id === next.id);
        if (existing) {
          existing.callCount = (existing.callCount || 1) + 1;
          existing.updatedAt = now;
          existing.history.push({ at: now, actor: 'Coordinator', title: 'Call replayed', detail: 'Existing case retained. Officer decisions and corrective evidence are unchanged.' });
        } else records.unshift({ ...next, callCount: 1, sampleHistory: false });
        persist();
        return this.get(next.id);
      },
      update(record) {
        const index = records.findIndex((item) => item.id === record.id);
        if (index < 0) throw new Error('Case not found.');
        records[index] = structuredClone(record);
        persist();
        return this.get(record.id);
      },
      reset() { records = sampleRecords(); persist(); }
    };
  }
  globalThis.Ugnay.createCaseStore = createCaseStore;
})();
