// Compare the demo evidence. This does not verify identity or authorize assistance.
(() => {
function evaluateCase(scenario) {
  const { allocated, dispatched, receipt, reported, recommendation } = scenario;

  if (reported === null) {
    return {
      status: 'unverified',
      title: 'Receipt unconfirmed',
      summary: 'The records show delivery, but there is no farmer report. All allocated bags await independent receipt confirmation; this is not a finding of non-delivery.',
      corroborated: null,
      pending: allocated,
      recommendation,
      actionLabel: 'Assign contact follow-up'
    };
  }

  if (allocated === dispatched && dispatched === receipt && receipt === reported) {
    return {
      status: 'confirmed',
      title: 'Receipt corroborated',
      summary: 'Allocation, dispatch, signed receipt and farmer report agree. Receipt is corroborated for this case; identity and eligibility are assessed separately.',
      corroborated: reported,
      pending: 0,
      recommendation,
      actionLabel: 'Prepare officer summary'
    };
  }

  const corroborated = receipt === reported ? reported : null;
  const pending = corroborated === null ? allocated : Math.max(0, allocated - corroborated);
  const hasShortfall = corroborated !== null && pending > 0;
  return {
    status: 'review',
    title: hasShortfall ? `${pending} ${pending === 1 ? 'bag needs' : 'bags need'} follow-up` : 'Delivery evidence needs review',
    summary: hasShortfall
      ? `The signed receipt and farmer report agree on ${corroborated} ${corroborated === 1 ? 'bag' : 'bags'}. The remaining allocation needs officer follow-up; dispatch does not establish receipt.`
      : 'The quantities do not all agree. An officer must reconcile the evidence before confirming delivery or considering additional assistance.',
    corroborated,
    pending,
    recommendation,
    actionLabel: 'Assign officer review'
  };
}
globalThis.Ugnay = globalThis.Ugnay || {};
globalThis.Ugnay.evaluateCase = evaluateCase;
})();
