// Fictional review procedures for a frontend demonstration, not official DA policy.
(() => {
const policyId = 'PROC-RECEIPT-01';
const reviewable = ['human-review', 'follow-up', 'changes-requested', 'evidence-conflict'];
const clone = value => JSON.parse(JSON.stringify(value));

function transition(record, allowed, status, nowIso, title, detail, actor = 'Review officer') {
  if (!allowed.includes(record.status)) throw new Error(`Cannot ${title.toLowerCase()} while case is ${record.status}.`);
  const updated = clone(record);
  updated.status = status;
  updated.updatedAt = nowIso;
  updated.history.push({ at: nowIso, actor, title, detail });
  return updated;
}

function createRecord(scenario, result, nowIso) {
  const ids = { partial: 'UG-104', complete: 'UG-208', unreachable: 'UG-312' };
  if (!ids[scenario.id]) throw new Error('Unknown case scenario.');
  const noContact = scenario.reported === null;
  const complete = result.status === 'confirmed';
  const status = noContact ? 'follow-up' : complete ? 'verified' : 'human-review';
  const severityReason = noContact
    ? 'No farmer report exists. Contact follow-up is needed; non-delivery is not established.'
    : complete ? 'All four recorded quantities agree. No delivery discrepancy is identified.'
      : 'One bag remains unaccounted for in receipt evidence, with planting in 3 days. Prioritize officer follow-up before planting; this is not an emergency.';
  return {
    id: ids[scenario.id], scenarioId: scenario.id, farmer: clone(scenario.farmer),
    severity: noContact ? 'medium' : complete ? 'low' : 'high', severityReason, status,
    quantities: { allocated: scenario.allocated, dispatched: scenario.dispatched, receipt: scenario.receipt, reported: scenario.reported },
    transcript: clone(scenario.call), createdAt: nowIso, updatedAt: nowIso,
    history: [{ at: nowIso, actor: 'Case coordinator', title: noContact ? 'Contact follow-up queued automatically' : complete ? 'Receipt verification recorded automatically' : 'Human review queued automatically', detail: severityReason }],
    evidence: clone(scenario.evidence), summary: result.summary, recommendation: result.recommendation,
    policyId, plantingInDays: scenario.id === 'partial' ? 3 : null, correctiveProof: null
  };
}

function getInvestigation(record) {
  const q = record.quantities;
  const unknown = q.reported === null;
  const complete = !unknown && q.allocated === q.dispatched && q.dispatched === q.receipt && q.receipt === q.reported;
  const facts = [`Allocation records ${q.allocated} bags.`, `Dispatch records ${q.dispatched} bags leaving the store; it does not prove receipt.`, `The original signed receipt records ${q.receipt} bags.`];
  facts.push(unknown ? 'No farmer statement was captured.' : `The recorded farmer statement reports ${q.reported} bags.`);
  if (record.plantingInDays) facts.push('Planting is planned in 3 days.');
  const proof = record.correctiveProof;
  if (proof) facts.push(proof.type === 'corroborated'
    ? `Later corrective evidence records ${proof.receipt} bags in total, corroborated by independent field verification. Original evidence is retained.`
    : `The new receipt records ${proof.receipt} bag. The corrective evidence does not establish complete receipt.`);
  return {
    headline: record.status === 'resolved' ? 'The outcome is corroborated and the officer has closed this case.'
      : proof?.type === 'corroborated' ? 'New proof supports completion; officer closure is still required.'
      : unknown ? 'Receipt remains unconfirmed without an independent check.'
        : complete ? 'All original receipt evidence agrees.' : 'The evidence gap is between dispatch and acknowledged receipt.',
    confirmedFacts: facts,
    missingEvidence: proof?.type === 'corroborated' || complete ? [] : unknown
      ? ['An independent receipt confirmation from a field officer or the farmer.', 'A recorded outcome for the contact follow-up.']
      : ['Distribution-point reconciliation explaining the remaining bag.', 'A corrected cumulative receipt and independent confirmation before closure.'],
    possibleExplanation: complete ? 'No discrepancy is established by these records.'
      : unknown ? 'The farmer may simply have been unavailable. No conclusion about delivery can be drawn from no answer.'
        : 'A split collection or distribution-record error is possible. These are hypotheses; the available evidence does not establish a root cause.',
    stages: [
      { label: 'Allocated', value: `${q.allocated} bags`, state: 'confirmed' },
      { label: 'Dispatched', value: `${q.dispatched} bags`, state: 'confirmed' },
      { label: 'Original receipt', value: `${q.receipt} bags`, state: q.receipt === q.allocated ? 'confirmed' : 'gap' },
      { label: 'Farmer report', value: unknown ? 'No report' : `${q.reported} bags`, state: unknown ? 'unknown' : q.reported === q.allocated ? 'confirmed' : 'gap' },
      ...(proof ? [{ label: 'Corrective proof', value: `${proof.receipt} bags · ${proof.fieldVerified ? 'field verified' : 'not corroborated'}`, state: proof.type === 'corroborated' ? 'confirmed' : 'gap' }] : [])
    ]
  };
}

function getActionPlan(record) {
  const noContact = record.scenarioId === 'unreachable';
  const verified = record.scenarioId === 'complete';
  return {
    title: verified ? 'Retain the corroborated receipt summary' : noContact ? 'Arrange contact and independent confirmation' : 'Reconcile the missing bag before planting',
    reason: record.severityReason,
    owner: verified ? 'Programme records officer' : `${record.farmer.location} municipal agriculture officer`,
    deadline: verified ? 'Routine record review' : noContact ? 'Within 2 working days' : 'Review within 24 hours · planting in 3 days',
    steps: verified ? ['Keep the supporting records and call summary together.', 'Record receipt confirmation; do not infer eligibility for future assistance.']
      : noContact ? ['Approve a local follow-up or another contact attempt.', 'Obtain a receipt and independent field verification of the quantity received.', 'Compare the new proof and close only after an officer confirms the outcome.']
        : ['Approve a distribution-point reconciliation; retain the original records.', 'Confirm the reason for the gap before deciding whether any delivery correction is appropriate.', 'Collect a cumulative receipt and independent field verification after the approved follow-up.', 'Compare the corrective proof; an officer closes the case only when both agree.'],
    policy: {
      id: policyId, title: 'Receipt verification procedure',
      clauses: [
        { id: 'D1', text: 'Compare allocation, dispatch, receipt and farmer evidence. Dispatch alone does not confirm receipt; no answer is not zero delivery.' },
        { id: 'D2', text: 'Automatically queue discrepancies for human review. An officer approves follow-up; this workflow does not authorize a replacement, payment or eligibility decision.' },
        { id: 'D3', text: 'Retain original evidence. Corrective closure requires a cumulative receipt matching the allocation and independent field verification of the same quantity.' },
        { id: 'D4', text: 'Prioritize a corroborated shortfall when planting is within 3 days.' }
      ]
    }
  };
}

function approveAction(record, nowIso) {
  return transition(record, reviewable, 'action-approved', nowIso, 'Follow-up action approved', 'An officer approved investigation or contact follow-up. No replacement, payment or case closure is authorized.');
}

function requestChanges(record, reason, nowIso) {
  if (!reason || !reason.trim()) throw new Error('Enter a reason for requesting changes.');
  return transition(record, [...reviewable, 'action-approved', 'ready-to-close'], 'changes-requested', nowIso, 'Changes requested', reason.trim());
}

function submitProof(record, proofType, nowIso) {
  if (!['contradictory', 'corroborated'].includes(proofType)) throw new Error('Choose contradictory or corroborated proof.');
  const corroborated = proofType === 'corroborated';
  const quantity = corroborated ? record.quantities.allocated : 1;
  const updated = transition(record, ['action-approved'], corroborated ? 'ready-to-close' : 'evidence-conflict', nowIso,
    corroborated ? 'Corrective proof corroborated' : 'Corrective proof conflicts',
    corroborated ? 'The cumulative receipt and independent field verification both match the allocation. Await officer closure.' : 'The new receipt shows one bag; complete receipt is not established. Return the case for human review.', 'Evidence verifier');
  const suffix = updated.history.length;
  updated.evidence.push({ id: `corrective-receipt-${suffix}`, title: 'New cumulative receipt', quantity, detail: `Corrective receipt submitted at ${nowIso}. This is the total quantity acknowledged, not an additional delivery. Original receipt retained.` });
  if (corroborated) updated.evidence.push({ id: `field-verification-${suffix}`, title: 'Independent field verification', quantity, detail: `The local officer verification records ${quantity} bags received in total at ${nowIso}.` });
  updated.correctiveProof = { type: proofType, receipt: quantity, fieldVerified: corroborated, at: nowIso, receiptEvidenceId: `corrective-receipt-${suffix}`, fieldEvidenceId: corroborated ? `field-verification-${suffix}` : null };
  return updated;
}

function closeCase(record, nowIso) {
  const proof = record.correctiveProof;
  const receipt = record.evidence.find(item => item.id === proof?.receiptEvidenceId);
  const field = record.evidence.find(item => item.id === proof?.fieldEvidenceId);
  if (!proof || proof.type !== 'corroborated' || !proof.fieldVerified || proof.receipt !== record.quantities.allocated || receipt?.quantity !== record.quantities.allocated || field?.quantity !== record.quantities.allocated) {
    throw new Error('Closure requires a matching cumulative receipt and independent field verification.');
  }
  return transition(record, ['ready-to-close'], 'resolved', nowIso, 'Case closed by officer', 'Corrective proof was compared with the allocation and independently corroborated. Original call and evidence remain in the record.');
}

globalThis.Ugnay = globalThis.Ugnay || {};
globalThis.Ugnay.reviewEngine = { createRecord, getInvestigation, getActionPlan, approveAction, requestChanges, submitProof, closeCase };
})();
