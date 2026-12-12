(() => {
  const { reviewEngine: engine, createCaseStore } = globalThis.Ugnay;
  const labels = { 'human-review': 'Needs human review', verified: 'Receipt verified', 'follow-up': 'Contact follow-up', 'action-approved': 'Awaiting new proof', 'changes-requested': 'Changes requested', 'evidence-conflict': 'Proof needs review', 'ready-to-close': 'Ready for officer closure', resolved: 'Resolved by officer' };
  const pending = (record) => !['verified', 'resolved'].includes(record.status);
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const stamp = (value) => new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  function setupCasePortal() {
    const $ = (id) => document.getElementById(id);
    let storage;
    try { storage = window.localStorage; } catch { /* A file preview may permit session storage only. */ }
    const store = createCaseStore(storage);
    let selected = store.list()[0].id;
    let filter = 'all';
    let view = 'all';
    let query = '';
    let step = 'investigate';
    let dialogOpener;
    let dialogCaseId;
    const badge = (record) => `<span class="severity severity-${esc(record.severity)}">${esc(record.severity)} priority</span>`;
    const list = (items) => `<ul class="portal-points">${items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`;
    const button = (action, text, primary = true) => `<button class="${primary ? 'button' : 'portal-secondary'}" data-portal-action="${action}">${text}</button>`;

    function notify(message) { $('portal-notice').textContent = message; }

    function renderList() {
      const records = store.list();
      const visible = records.filter((r) => (view === 'all' || (view === 'review' ? pending(r) : !pending(r))) && (filter === 'all' || r.severity === filter) && `${r.id} ${r.farmer.name} ${r.farmer.location}`.toLowerCase().includes(query))
        .sort((a, b) => Number(pending(b)) - Number(pending(a)) || ({ high: 0, medium: 1, low: 2 }[a.severity] - { high: 0, medium: 1, low: 2 }[b.severity]) || b.updatedAt.localeCompare(a.updatedAt));
      $('portal-total').textContent = records.length;
      $('portal-open').textContent = records.filter(pending).length;
      $('portal-urgent').textContent = records.filter((r) => r.severity === 'high' && pending(r)).length;
      $('portal-storage').textContent = store.isPersistent() ? 'All changes saved in this browser' : 'Session only · browser storage unavailable';
      $('portal-list-count').textContent = `${visible.length} ${visible.length === 1 ? 'case' : 'cases'}`;
      $('portal-title').textContent = { all: 'All cases', review: 'Review queue', resolved: 'Completed cases' }[view];
      document.querySelectorAll('[data-portal-view]').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.portalView === view)));
      document.querySelectorAll('[data-severity]').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.severity === filter)));
      $('portal-case-list').innerHTML = visible.length ? visible.map((r) => `<button class="portal-case${r.id === selected ? ' selected' : ''}" data-case-id="${esc(r.id)}" aria-pressed="${r.id === selected}"><span class="portal-case-top"><span>${esc(r.id)}</span>${badge(r)}</span><strong>${esc(r.farmer.name)}</strong><span>${esc(r.farmer.location)} · ${esc(labels[r.status] || r.status)}</span><span class="portal-case-bottom">${r.sampleHistory ? 'Previous call' : 'Call review'}<span>${esc(stamp(r.updatedAt))} ↗</span></span></button>`).join('') : '<div class="portal-empty">No cases match this view.<br>Try another priority or name.</div>';
      return visible;
    }

    function applyListFilter() {
      const visible = renderList();
      if (!visible.some((record) => record.id === selected)) {
        selected = visible[0]?.id;
        step = 'investigate';
        renderList(); renderDetail();
      }
    }

    function renderInvestigation(record) {
      const investigation = engine.getInvestigation(record);
      return `<div class="workbench-title"><span class="micro-label">01 / DELIVERY INVESTIGATION</span><h4>${esc(investigation.headline)}</h4></div><div class="delivery-trail">${investigation.stages.map((stage, i) => `<div class="trail-stage ${esc(stage.state)}"><span>${String(i + 1).padStart(2, '0')}</span><small>${esc(stage.label)}</small><strong>${esc(stage.value)}</strong></div>`).join('')}</div><p class="portal-explainer">Follow the original record from allocation to the farmer. Select a source below to see what it actually establishes.</p><div class="portal-source-grid">${record.evidence.map((source, i) => `<button data-portal-source="${i}"><span>${esc(source.title)}</span><strong>${source.quantity === null ? 'Unknown' : `${esc(source.quantity)} ${source.quantity === 1 ? 'bag' : 'bags'}`} <span aria-hidden="true">↗</span></strong></button>`).join('')}</div><div class="investigation-note"><span class="micro-label">WHAT STILL NEEDS CHECKING</span>${investigation.missingEvidence.length ? list(investigation.missingEvidence) : '<p>No quantity gap remains in the available evidence.</p>'}<p>${esc(investigation.possibleExplanation)}</p></div><div class="portal-actions">${button('next-action', pending(record) ? 'Review the proposed action →' : 'View the record summary →')}</div>`;
    }

    function renderAction(record) {
      const plan = engine.getActionPlan(record);
      const canApprove = ['human-review', 'follow-up', 'changes-requested', 'evidence-conflict'].includes(record.status);
      const reviewNote = [...record.history].reverse().find((event) => event.title === 'Changes requested');
      return `<div class="workbench-title"><span class="micro-label">02 / RECOMMENDED NEXT STEP</span><h4>${esc(plan.title)}</h4><p>${esc(plan.reason)}</p></div>${record.status === 'changes-requested' && reviewNote ? `<div class="investigation-note"><span class="micro-label">OFFICER’S REVIEW NOTE</span><p>${esc(reviewNote.detail)}</p><p>Confirm this has been addressed before approving follow-up.</p></div>` : ''}<div class="action-owner"><div><span>Responsible officer</span><strong>${esc(plan.owner)}</strong></div><div><span>Response target</span><strong>${esc(plan.deadline)}</strong></div></div><ol class="action-steps">${plan.steps.map((text) => `<li>${esc(text)}</li>`).join('')}</ol><details class="policy-reference"><summary><span>Why this action? Read the procedure</span><small>${esc(plan.policy.id)} · Operating procedure</small></summary><p>${esc(plan.policy.title)}</p>${plan.policy.clauses.map((clause) => `<p><strong>${esc(clause.id)}</strong> ${esc(clause.text)}</p>`).join('')}</details><p class="authority-note">${canApprove ? 'You are approving an investigation or contact follow-up. This does not authorize a replacement or a payment.' : record.status === 'verified' ? 'The evidence agrees. No corrective action is needed for this call.' : 'The officer decision stays in the case history. Approval alone does not resolve the case.'}</p><div class="portal-actions">${canApprove ? button('approve', record.status === 'evidence-conflict' ? 'Approve another evidence check' : 'Approve follow-up') + button('request-changes', 'Request changes', false) : pending(record) ? button('next-verify', 'Continue to outcome check →') : ''}</div>`;
    }

    function renderVerification(record) {
      const proof = record.correctiveProof;
      let body;
      if (record.status === 'action-approved') body = `<div class="proof-simulator"><span class="micro-label">INCOMING FIELD EVIDENCE</span><h5>Review the field response.</h5><p>Open an evidence packet for verification. The receipt and independent confirmation must agree before the case can be closed.</p><div class="proof-options"><article class="proof-packet"><span class="micro-label">RECEIPT ONLY</span><h6>Collection-point response</h6><p>New receipt shows 1 bag. Independent confirmation is not attached.</p>${button('proof-conflict', 'Verify receipt', false)}</article><article class="proof-packet"><span class="micro-label">RECEIPT + FIELD CHECK</span><h6>Reconciled evidence bundle</h6><p>Cumulative receipt records 2 bags, with independent field confirmation.</p>${button('proof-match', 'Verify evidence bundle')}</article></div></div>`;
      else if (record.status === 'evidence-conflict') body = `<div class="outcome-block conflict"><span class="outcome-symbol" aria-hidden="true">!</span><h5>The case stays open.</h5><p>The new receipt shows one bag. Complete receipt has not been established, so the system has returned this case for human review.</p></div><div class="portal-actions">${button('next-action', 'Review the follow-up again →')}</div>`;
      else if (record.status === 'ready-to-close') body = `<div class="outcome-block ready"><span class="outcome-symbol" aria-hidden="true">✓</span><h5>The proof agrees. Your decision comes next.</h5><p>The cumulative receipt and independent field confirmation both record two bags in total. Original evidence is retained.</p></div><div class="portal-actions">${button('close-case', 'Confirm outcome & close case')}${button('request-changes', 'Send back for changes', false)}</div>`;
      else if (record.status === 'resolved') body = '<div class="outcome-block ready"><span class="outcome-symbol" aria-hidden="true">✓</span><h5>Followed through. Closed by an officer.</h5><p>The completed outcome, original call and corrective evidence remain together in the case record.</p></div>';
      else if (record.status === 'verified') body = '<div class="outcome-block ready"><span class="outcome-symbol" aria-hidden="true">✓</span><h5>The original receipt is corroborated.</h5><p>All four sources record two bags. There is no corrective action to verify.</p></div>';
      else body = `<div class="outcome-block waiting"><span class="outcome-symbol" aria-hidden="true">↗</span><h5>Approve the next step first.</h5><p>Once an officer approves follow-up, review the field evidence here. The case stays open until the evidence supports closure.</p></div><div class="portal-actions">${button('next-action', 'Review the proposed action →')}</div>`;
      return `<div class="workbench-title"><span class="micro-label">03 / CORRECTIVE-ACTION VERIFICATION</span><h4>Evidence before closure.</h4></div>${proof ? `<div class="proof-summary"><span>Latest cumulative receipt <strong>${esc(proof.receipt)} bags</strong></span><span>Independent check <strong>${proof.fieldVerified ? 'Corroborated' : 'Not corroborated'}</strong></span></div>` : ''}${body}`;
    }

    function renderDetail() {
      const record = store.get(selected);
      if (!record) { $('portal-detail').innerHTML = '<div class="portal-empty"><h3>No matching case</h3><p>Change the search or priority filter to find a case.</p></div>'; return; }
      $('portal-detail').innerHTML = `<div class="case-detail-heading"><div><p class="micro-label">${esc(record.id)} / ${record.sampleHistory ? 'PREVIOUS CALL' : 'CALL REVIEW'}</p><h3 id="selected-case-title">${esc(record.farmer.name)}</h3><p>${esc(record.farmer.location)} · Seed assistance</p></div><div>${badge(record)}<span class="case-status">${esc(labels[record.status] || record.status)}</span></div></div><div class="case-brief"><p>${esc(record.summary)}</p><button class="text-button" data-portal-action="transcript">Read call transcript ↗</button></div><div class="workbench-tabs" role="tablist" aria-label="Case workflow">${[['investigate', '01', 'Investigate'], ['action', '02', 'Review action'], ['verify', '03', 'Verify outcome']].map(([id, n, name]) => `<button id="tab-${id}" data-workbench-tab="${id}" role="tab" aria-controls="portal-workbench" aria-selected="${step === id}" tabindex="${step === id ? '0' : '-1'}"><span>${n}</span>${name}</button>`).join('')}</div><div id="portal-workbench" class="portal-workbench" role="tabpanel" aria-labelledby="tab-${step}">${step === 'investigate' ? renderInvestigation(record) : step === 'action' ? renderAction(record) : renderVerification(record)}</div><details class="case-history"><summary>Case history <span>${record.history.length} ${record.history.length === 1 ? 'event' : 'events'}</span></summary><ol>${[...record.history].reverse().map((event) => `<li><span class="history-point"></span><div><strong>${esc(event.title)}</strong><p>${esc(event.detail)}</p><small>${esc(event.actor)} · ${esc(stamp(event.at))}</small></div></li>`).join('')}</ol></details>`;
    }

    function render() { renderList(); renderDetail(); }
    function setStep(next, focus = true) {
      step = next;
      renderDetail();
      if (focus) $('portal-detail').querySelector(`[data-workbench-tab="${step}"]`).focus();
    }
    function openCase(id) {
      window.location.hash = '#case-portal';
      syncWorkspace();
      if (!store.get(id)) { notify('This case is no longer in the workspace. Replay the conversation to record it again.'); $('portal-title').focus(); return; }
      selected = id;
      filter = 'all'; view = 'all'; query = ''; $('portal-search').value = '';
      step = 'investigate'; render();
      $('portal-title').focus({ preventScroll: true });
    }

    function showDialog(title, html, opener) {
      dialogOpener = opener;
      dialogCaseId = selected;
      $('portal-dialog-title').textContent = title;
      $('portal-dialog-body').innerHTML = html;
      $('portal-dialog').showModal();
    }
    function commit(record, message) { store.update(record); applyListFilter(); renderDetail(); notify(message); }

    $('portal-detail').addEventListener('click', (event) => {
      const target = event.target.closest('button');
      if (!target) return;
      const record = store.get(selected);
      if (target.dataset.workbenchTab) { setStep(target.dataset.workbenchTab); return; }
      if (target.dataset.portalSource !== undefined) {
        const source = record.evidence[Number(target.dataset.portalSource)];
        showDialog(source.title, `<p class="portal-dialog-quantity">${source.quantity === null ? 'Quantity unknown' : `${esc(source.quantity)} bags`}</p><p>${esc(source.detail)}</p><p class="portal-explainer">Source record · ${esc(record.id)} · ${esc(record.farmer.name)}</p>`, target); return;
      }
      const action = target.dataset.portalAction;
      const now = new Date().toISOString();
      if (action === 'next-action') setStep('action');
      if (action === 'next-verify') setStep('verify');
      if (action === 'transcript') showDialog('The recorded conversation', `<p class="portal-explainer">Call transcript · ${record.callCount || 1} recorded call attempt(s).</p><div class="portal-transcript">${record.transcript.map((turn) => `<div class="${esc(turn.speaker)}"><strong>${turn.speaker === 'farmer' ? esc(record.farmer.name) : turn.speaker === 'agent' ? 'Ugnay · Voice agent' : 'Case coordinator'}</strong><p>${esc(turn.text)}</p></div>`).join('')}</div>`, target);
      if (action === 'approve') { step = 'verify'; commit(engine.approveAction(record, now), `${record.id}: follow-up approved by the officer. New evidence is still required.`); $('portal-detail').querySelector('[data-workbench-tab="verify"]').focus(); }
      if (action === 'proof-conflict' || action === 'proof-match') { commit(engine.submitProof(record, action === 'proof-match' ? 'corroborated' : 'contradictory', now), action === 'proof-match' ? 'The new proof agrees. Officer closure is now available.' : 'Conflicting proof detected. Case returned for human review; closure is blocked.'); $('portal-detail').querySelector('[data-workbench-tab="verify"]').focus(); }
      if (action === 'close-case') { commit(engine.closeCase(record, now), `${record.id} resolved by the officer. All evidence remains in the record.`); $('portal-detail').querySelector('[aria-selected="true"]')?.focus(); }
      if (action === 'request-changes') showDialog('What needs to change?', '<form id="changes-form"><label for="change-reason">Give the follow-up officer a clear reason.</label><textarea id="change-reason" name="reason" required maxlength="600" rows="4" placeholder="For example: confirm the collection-point register before the next field check."></textarea><button class="button" type="submit">Save review note</button></form>', target);
    });
    $('portal-detail').addEventListener('keydown', (event) => {
      if (!event.target.matches('[data-workbench-tab]') || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const tabs = ['investigate', 'action', 'verify'];
      const index = tabs.indexOf(step);
      setStep(tabs[event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (index + (event.key === 'ArrowRight' ? 1 : 2)) % 3]);
    });
    $('portal-dialog-body').addEventListener('submit', (event) => {
      event.preventDefault();
      const reason = new FormData(event.target).get('reason').trim();
      if (!reason) return;
      commit(engine.requestChanges(store.get(dialogCaseId), reason, new Date().toISOString()), 'Review note saved. The case remains open for follow-up.');
      $('portal-dialog').close();
    });
    $('portal-case-list').addEventListener('click', (event) => {
      const target = event.target.closest('[data-case-id]');
      if (!target) return;
      selected = target.dataset.caseId; step = 'investigate'; render();
      $('portal-case-list').querySelector(`[data-case-id="${selected}"]`).focus();
    });
    $('portal-search').addEventListener('input', (event) => { query = event.target.value.trim().toLowerCase(); applyListFilter(); });
    document.querySelectorAll('[data-severity]').forEach((el) => el.addEventListener('click', () => { filter = el.dataset.severity; applyListFilter(); }));
    document.querySelectorAll('[data-portal-view]').forEach((el) => el.addEventListener('click', () => {
      view = el.dataset.portalView;
      filter = 'all'; query = ''; $('portal-search').value = '';
      applyListFilter();
    }));
    $('portal-dialog-close').addEventListener('click', () => $('portal-dialog').close());
    $('portal-dialog').addEventListener('close', () => { if (dialogOpener?.isConnected) dialogOpener.focus(); else $('portal-detail').querySelector('[aria-selected="true"]')?.focus(); });
    $('portal-reset').addEventListener('click', () => showDialog('Restore the initial records?', '<p>This removes the current reviews and call history saved in this browser and restores the initial three case records.</p><button class="button" data-reset-confirm>Restore records</button>', $('portal-reset')));
    $('portal-dialog-body').addEventListener('click', (event) => {
      if (!event.target.closest('[data-reset-confirm]')) return;
      store.reset(); selected = store.list()[0].id; step = 'investigate'; filter = 'all'; view = 'all'; query = ''; $('portal-search').value = '';
      render(); $('portal-dialog').close(); notify('The initial case records have been restored.');
    });
    globalThis.Ugnay.casePortal = {
      recordCall(scenario, result) {
        const record = store.recordCall(scenario, result);
        const visible = renderList();
        // A call can finish while an officer is reading or writing in another case.
        if (!$('portal-dialog').open) {
          if (!visible.some((item) => item.id === selected)) {
            selected = visible[0]?.id; step = 'investigate'; render();
          } else if (selected === record.id) renderDetail();
        }
        notify(`${record.id} saved automatically · ${labels[record.status]}. Evidence and transcript are attached.`);
        return record;
      },
      openCase
    };
    function syncWorkspace() {
      const isOpen = ['#case-portal', '#portal-title'].includes(window.location.hash);
      document.body.classList.toggle('portal-mode', isOpen);
      document.querySelector('.skip-link').setAttribute('href', isOpen ? '#portal-title' : '#main');
      document.title = isOpen ? 'Ugnay · Case operations' : 'Ugnay · Every farmer heard. Every delivery understood.';
      if (isOpen) window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', syncWorkspace);
    render();
    syncWorkspace();
  }
  globalThis.Ugnay.setupCasePortal = setupCasePortal;
})();
