// All people, programme records and conversations are fictional demonstration data.
(() => {
const scenarios = [
  {
    id: 'partial',
    label: 'Partial receipt',
    title: 'Two bags allocated. One received.',
    description: 'A farmer conversation reveals a gap between dispatch and receipt.',
    farmer: { name: 'Elena Reyes', location: 'Iloilo', initials: 'ER' },
    allocated: 2, dispatched: 2, receipt: 1, reported: 1,
    call: [
      { speaker: 'agent', text: 'Hello, Elena. This is an automated seed-assistance follow-up. May we ask what you received? Please do not share any account or identity details.' },
      { speaker: 'farmer', text: 'Yes. I collected one bag of seeds at the distribution point.' },
      { speaker: 'agent', text: 'The allocation and dispatch records each show two bags. Your signed receipt shows one. Did you receive another bag separately?' },
      { speaker: 'farmer', text: 'No, just the one bag. That is the quantity I signed for.' },
      { speaker: 'agent', text: 'Thank you. Your report agrees with the receipt. We will prepare the one-bag gap for an officer to investigate; this does not approve a replacement.' },
      { speaker: 'system', text: 'Conversation complete. Compare the allocation, dispatch, signed receipt and farmer report before recommending follow-up.' }
    ],
    evidence: [
      { id: 'allocation', title: 'Programme allocation', quantity: 2, detail: 'Seed-assistance allocation AL-104: two bags assigned to Elena Reyes. Eligibility is assessed separately.' },
      { id: 'dispatch', title: 'Dispatch record', quantity: 2, detail: 'Dispatch DS-104 records two bags leaving the distribution store. Dispatch is not proof that the farmer received both bags.' },
      { id: 'receipt', title: 'Signed receipt', quantity: 1, detail: 'Receipt RC-104 records one bag acknowledged at collection. The acknowledged quantity is available for review.' },
      { id: 'call', title: 'Farmer conversation', quantity: 1, detail: 'Farmer conversation: Elena reports one bag received and no separate delivery. Her report agrees with the receipt.' }
    ],
    recommendation: 'Assign an officer to reconcile the dispatch record with the distribution point and confirm what happened to the remaining bag. Contact the farmer after review. Do not issue replacement assistance automatically.'
  },
  {
    id: 'complete',
    label: 'Complete receipt',
    title: 'A complete delivery, corroborated.',
    description: 'The conversation and the delivery evidence tell the same story.',
    farmer: { name: 'Ramon Santos', location: 'Negros Occidental', initials: 'RS' },
    allocated: 2, dispatched: 2, receipt: 2, reported: 2,
    call: [
      { speaker: 'agent', text: 'Hello, Ramon. This is an automated seed-assistance follow-up. May we check the quantity you received? No account or identity details are needed.' },
      { speaker: 'farmer', text: 'Yes. I received both bags of seeds.' },
      { speaker: 'agent', text: 'Your allocation, dispatch record and signed receipt each show two bags. To confirm, did you collect both bags together?' },
      { speaker: 'farmer', text: 'Yes, I collected the two bags together and signed the receipt for both.' },
      { speaker: 'agent', text: 'Thank you. Your report agrees with all three records. We will prepare a receipt-confirmation summary for the officer.' },
      { speaker: 'system', text: 'Conversation complete. All four quantities agree. The result concerns receipt only, not identity or future eligibility.' }
    ],
    evidence: [
      { id: 'allocation', title: 'Programme allocation', quantity: 2, detail: 'Seed-assistance allocation AL-208: two bags assigned to Ramon Santos. Eligibility is assessed separately.' },
      { id: 'dispatch', title: 'Dispatch record', quantity: 2, detail: 'Dispatch DS-208 records two bags sent to the distribution point for this allocation.' },
      { id: 'receipt', title: 'Signed receipt', quantity: 2, detail: 'Receipt RC-208 records two bags acknowledged at collection. The acknowledged quantity is available for review.' },
      { id: 'call', title: 'Farmer conversation', quantity: 2, detail: 'Farmer conversation: Ramon reports collecting both bags together. The reported quantity matches allocation, dispatch and receipt.' }
    ],
    recommendation: 'Present the corroborated receipt summary to the officer for recording. No delivery gap appears in these records; no additional assistance is recommended.'
  },
  {
    id: 'unreachable',
    label: 'No contact',
    title: 'A delivery record is not a conversation.',
    description: 'The records show two bags, but the farmer has not yet been reached.',
    farmer: { name: 'Lina Cruz', location: 'Leyte', initials: 'LC' },
    allocated: 2, dispatched: 2, receipt: 2, reported: null,
    call: [
      { speaker: 'system', text: 'Contact attempt started. No conversation has taken place.' },
      { speaker: 'system', text: 'No answer. There is no farmer report to compare with the delivery records. Keep receipt confirmation pending and recommend another contact attempt.' }
    ],
    evidence: [
      { id: 'allocation', title: 'Programme allocation', quantity: 2, detail: 'Seed-assistance allocation AL-312 records two bags assigned to Lina Cruz.' },
      { id: 'dispatch', title: 'Dispatch record', quantity: 2, detail: 'Dispatch DS-312 records two bags dispatched. A dispatch entry alone cannot confirm receipt.' },
      { id: 'receipt', title: 'Signed receipt', quantity: 2, detail: 'Receipt RC-312 records two bags acknowledged. The independent farmer conversation has not happened.' },
      { id: 'call', title: 'Contact attempt', quantity: null, detail: 'No-answer outcome. No farmer statement exists. An unknown reported quantity is not zero and is not evidence of non-delivery.' }
    ],
    recommendation: 'Ask the assigned officer to arrange another contact attempt or an appropriate local follow-up. Keep the receipt unconfirmed; do not classify the farmer as ineligible or assume non-delivery.'
  }
];
globalThis.Ugnay = globalThis.Ugnay || {};
globalThis.Ugnay.scenarios = scenarios;
})();
