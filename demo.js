(() => {
const { scenarios, evaluateCase } = globalThis.Ugnay;

// A scripted presentation, not a phone connection or a live AI service.
function setupDemo() {
  const $ = (id) => document.getElementById(id);
  const shell = document.querySelector('.demo-shell');
  const player = globalThis.Ugnay.createVoicePlayer({
    onError(message) {
      if (state !== 'playing') return;
      stopPlayback(); state = 'paused';
      $('audio-note').textContent = `${message} You can mute and resume to read the transcript instead.`;
      $('audio-note').hidden = false;
      updateControls();
    },
    onStart({ source, voiceName, distinctVoices }) {
      if (state !== 'playing') return;
      $('audio-note').textContent = distinctVoices === false ? 'This browser exposes fewer than two English voices. The speakers use different pacing and pitch; another installed voice is needed for two distinct speakers.' : `Synthetic voice: ${voiceName || 'local audio'} · gentle pacing`;
      $('audio-note').hidden = distinctVoices !== false;
      if (source === 'browser' && Object.keys(globalThis.Ugnay.voiceClips || {}).length) {
        $('audio-note').textContent = 'Using a backup browser voice because the recorded audio is unavailable. Keep the audio files with the demo for the intended voices.';
        $('audio-note').hidden = false;
      }
    }
  });
  const supportsSpeech = player.available;
  let scenario = scenarios[0];
  let state = 'idle';
  let count = 0;
  let timer;
  let generation = 0;
  let narration = supportsSpeech;
  let result;
  let caseRecord;
  let evidenceOpenerId;

  function stopPlayback() {
    generation += 1;
    clearTimeout(timer);
    player.stop();
    shell.classList.remove('playing');
  }

  function updateAudioControl() {
    $('audio-toggle').setAttribute('aria-pressed', String(narration));
    $('audio-toggle').setAttribute('aria-label', narration ? 'Mute conversation' : 'Unmute conversation');
    $('audio-toggle').textContent = supportsSpeech ? (narration ? 'Sound on' : 'Sound off') : 'Voice unavailable';
    $('audio-toggle').disabled = !supportsSpeech;
  }

  if (!supportsSpeech) {
    $('audio-note').textContent = 'This browser cannot play a voice. The transcript still works; try a browser with speech synthesis for audio.';
    $('audio-note').hidden = false;
  }
  updateAudioControl();

  function setProgress(stage, complete = false) {
    const messages = [
      scenario.call.slice(0, count).some((turn) => turn.speaker === 'farmer') ? 'Farmer statement captured' : count ? (scenario.reported === null ? 'No farmer statement available' : 'Asking the farmer') : 'Waiting for the conversation',
      stage >= 1 ? 'Comparing all four sources' : 'Records ready to compare',
      stage >= 2 ? 'Case recorded with recommendation' : 'Automatic case preparation',
    ];
    document.querySelectorAll('[data-progress]').forEach((row, i) => {
      row.classList.toggle('active', !complete && i === stage);
      row.classList.toggle('done', complete || i < stage);
      row.querySelector('small').textContent = messages[i];
    });
    if (complete) document.querySelector('[data-progress="1"] small').textContent = 'Evidence comparison complete';
  }

  function updateControls() {
    const labels = { idle: '▶  Play conversation', playing: 'Ⅱ  Pause conversation', paused: '▶  Resume conversation', reviewing: 'Comparing evidence…', complete: '↺  Replay conversation' };
    $('play-call').textContent = labels[state];
    $('play-call').disabled = state === 'reviewing';
    $('skip-call').disabled = state === 'reviewing' || state === 'complete';
    $('skip-call').textContent = state === 'complete' ? 'Review complete' : 'Skip to findings →';
    $('call-state').textContent = { idle: 'Ready', playing: 'Playing', paused: 'Paused', reviewing: 'Reviewing', complete: 'Complete' }[state];
    $('playback-progress').textContent = `${count} of ${scenario.call.length} exchanges`;
    shell.classList.toggle('playing', state === 'playing');
  }

  function appendTurn(turn) {
    const item = document.createElement('div');
    item.className = `transcript-turn ${turn.speaker}`;
    const name = document.createElement('span');
    name.className = 'transcript-speaker';
    name.textContent = turn.speaker === 'farmer' ? scenario.farmer.name : turn.speaker === 'agent' ? 'Ugnay · Voice agent' : 'Case coordinator';
    const text = document.createElement('p');
    text.textContent = turn.text;
    item.append(name, text);
    $('transcript').append(item);
    $('transcript').scrollTop = $('transcript').scrollHeight;
  }

  function callAvailable() {
    return scenario.call.slice(0, count).some((turn) => turn.speaker === 'farmer') || state === 'complete' || state === 'reviewing';
  }

  function renderEvidence() {
    $('evidence-grid').replaceChildren();
    scenario.evidence.forEach((record, index) => {
      const pending = record.id === 'call' && (!callAvailable() || record.quantity === null);
      const button = document.createElement('button');
      button.dataset.evidenceId = record.id;
      button.className = `evidence-item${pending ? ' pending' : ''}${state === 'complete' && result.status === 'review' && record.id === 'dispatch' ? ' flagged' : ''}`;
      const heading = document.createElement('span');
      heading.textContent = `${String(index + 1).padStart(2, '0')} / ${record.title}`;
      const arrow = document.createElement('span');
      arrow.textContent = '↗';
      arrow.setAttribute('aria-hidden', 'true');
      heading.append(arrow);
      const quantity = document.createElement('strong');
      if (pending) quantity.textContent = callAvailable() ? 'Unknown' : 'Awaiting call';
      else {
        quantity.textContent = record.quantity;
        const unit = document.createElement('small');
        unit.textContent = record.quantity === 1 ? ' bag' : ' bags';
        quantity.append(unit);
      }
      const caption = document.createElement('span');
      caption.textContent = pending ? (callAvailable() ? 'No farmer statement available' : 'Play the conversation first') : record.id === 'dispatch' ? 'Recorded as dispatched' : record.id === 'receipt' ? 'Acknowledged at collection' : record.id === 'call' ? 'Reported in the conversation' : 'Assigned in the programme record';
      button.append(heading, quantity, caption);
      button.setAttribute('aria-label', `Inspect ${record.title}: ${quantity.textContent}`);
      button.addEventListener('click', () => openEvidence(record));
      $('evidence-grid').append(button);
    });
  }

  function openEvidence(record) {
    evidenceOpenerId = record.id;
    const waiting = record.id === 'call' && !callAvailable();
    $('evidence-dialog-title').textContent = record.title;
    $('dialog-quantity').textContent = waiting ? 'Awaiting call' : record.quantity === null ? 'Quantity unknown' : `${record.quantity} ${record.quantity === 1 ? 'bag' : 'bags'}`;
    $('dialog-detail').textContent = waiting ? 'The call has not supplied a farmer statement yet. Play the conversation to add this source to the case.' : record.detail;
    $('dialog-farmer').textContent = `${scenario.farmer.name} · ${scenario.farmer.location}`;
    $('evidence-dialog').showModal();
  }

  function showResult() {
    state = 'complete';
    result = evaluateCase(scenario);
    caseRecord = globalThis.Ugnay.casePortal.recordCall(scenario, result);
    $('review-placeholder').hidden = true;
    $('result-card').hidden = false;
    $('result-card').dataset.status = result.status;
    $('result-label').textContent = { review: 'REVIEW REQUIRED', confirmed: 'EVIDENCE AGREES', unverified: 'CONTACT FOLLOW-UP NEEDED' }[result.status];
    $('result-title').textContent = result.title;
    $('result-summary').textContent = result.summary;
    $('result-balance').replaceChildren();
    [[result.corroborated === null ? '—' : result.corroborated, result.corroborated === null ? 'Not yet corroborated' : 'Bags corroborated'], [result.pending, result.status === 'unverified' ? 'Bags awaiting confirmation' : 'Bags needing follow-up']].forEach(([value, label]) => {
      const cell = document.createElement('div');
      const number = document.createElement('strong');
      number.textContent = value;
      const caption = document.createElement('span');
      caption.textContent = label;
      cell.append(number, caption);
      $('result-balance').append(cell);
    });
    $('recommendation').textContent = result.recommendation;
    $('result-card').querySelector('details').open = true;
    $('officer-action').textContent = `Open case ${caseRecord.id} →`;
    $('officer-action').disabled = false;
    const replay = caseRecord.callCount > 1;
    $('assignment-status').textContent = replay ? 'Call replayed. The existing case, officer decisions and corrective evidence have been retained.' : result.status === 'confirmed' ? 'Recorded automatically. The evidence agrees; no corrective action is needed.' : `Recorded automatically with ${caseRecord.severity} priority. The case, evidence and recommendation are ready in the officer’s workspace.`;
    $('call-heading').textContent = scenario.reported === null ? 'The question stays open.' : 'The farmer has been heard.';
    $('call-caption').textContent = 'Conversation and records ready for officer review.';
    setProgress(2, true);
    renderEvidence();
    updateControls();
  }

  function compareEvidence() {
    stopPlayback();
    state = 'reviewing';
    const token = generation;
    setProgress(1);
    $('call-caption').textContent = 'Comparing allocation, dispatch, receipt and farmer report…';
    renderEvidence();
    updateControls();
    timer = setTimeout(() => {
      if (token !== generation) return;
      setProgress(2);
      timer = setTimeout(() => { if (token === generation) showResult(); }, 650);
    }, 650);
  }

  function scheduleNext(turn) {
    const token = generation;
    const advance = () => {
      if (token !== generation || state !== 'playing') return;
      clearTimeout(timer);
      // A speech error and its timeout must not both advance the conversation.
      generation += 1;
      nextTurn();
    };
    if (narration && supportsSpeech) {
      player.play(turn, { scenarioId: scenario.id, index: count - 1, onEnd: () => {
        if (token !== generation || state !== 'playing') return;
        clearTimeout(timer);
        timer = setTimeout(advance, 400);
      } });
    } else {
      timer = setTimeout(advance, Math.min(11000, Math.max(3600, turn.text.split(' ').length * 220)));
    }
  }

  function nextTurn() {
    if (count >= scenario.call.length) { compareEvidence(); return; }
    const turn = scenario.call[count];
    if (!count) $('transcript').replaceChildren();
    appendTurn(turn);
    count += 1;
    setProgress(0);
    $('call-caption').textContent = turn.speaker === 'farmer' ? 'Listening to the farmer’s account.' : turn.speaker === 'agent' ? 'A focused question. A clear answer.' : 'Keeping the case context connected.';
    renderEvidence();
    updateControls();
    scheduleNext(turn);
  }

  function reset(selected = scenario) {
    stopPlayback();
    scenario = selected;
    state = 'idle';
    count = 0;
    result = undefined;
    caseRecord = undefined;
    $('audio-note').hidden = supportsSpeech;
    $('evidence-dialog').close();
    $('farmer-name').textContent = scenario.farmer.name;
    $('farmer-initials').textContent = scenario.farmer.initials;
    $('farmer-location').textContent = scenario.farmer.location;
    $('case-title').textContent = scenario.title;
    $('allocated-number').textContent = scenario.allocated;
    $('call-heading').textContent = scenario.id === 'unreachable' ? 'Try reaching the farmer.' : 'Let’s hear the farmer.';
    $('call-caption').textContent = 'A short call. A meaningful check.';
    $('transcript').innerHTML = '<div class="transcript-empty"><span class="quote-mark" aria-hidden="true">“</span><p>The farmer’s account<br>will appear here.</p><span>Press play to hear the conversation.</span></div>';
    $('result-card').hidden = true;
    $('review-placeholder').hidden = false;
    $('assignment-status').textContent = '';
    document.querySelectorAll('[data-scenario]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.scenario === scenario.id)));
    setProgress(-1);
    renderEvidence();
    updateControls();
  }

  $('play-call').addEventListener('click', () => {
    if (state === 'playing') {
      stopPlayback();
      state = 'paused';
      updateControls();
      return;
    }
    if (state === 'reviewing') return;
    if (state === 'complete') reset();
    const resuming = state === 'paused';
    state = 'playing';
    updateControls();
    if (resuming && count) scheduleNext(scenario.call[count - 1]);
    else nextTurn();
  });
  $('restart-call').addEventListener('click', () => reset());
  $('skip-call').addEventListener('click', () => {
    stopPlayback();
    $('transcript').replaceChildren();
    scenario.call.forEach(appendTurn);
    count = scenario.call.length;
    compareEvidence();
  });
  $('audio-toggle').addEventListener('click', () => {
    if (!supportsSpeech) return;
    narration = !narration;
    updateAudioControl();
    $('audio-note').hidden = true;
    if (state === 'playing') { stopPlayback(); updateControls(); scheduleNext(scenario.call[count - 1]); }
  });
  document.querySelectorAll('[data-scenario]').forEach((button) => button.addEventListener('click', () => reset(scenarios.find((item) => item.id === button.dataset.scenario))));
  $('officer-action').addEventListener('click', () => {
    if (state !== 'complete') return;
    globalThis.Ugnay.casePortal.openCase(caseRecord.id);
  });
  $('close-dialog').addEventListener('click', () => $('evidence-dialog').close());
  $('evidence-dialog').addEventListener('click', (event) => { if (event.target === $('evidence-dialog')) { const rect = event.target.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.target.close(); } });
  $('evidence-dialog').addEventListener('close', () => { document.querySelector(`[data-evidence-id="${evidenceOpenerId}"]`)?.focus(); });
  window.addEventListener('pagehide', stopPlayback);
  reset();
}
globalThis.Ugnay.setupDemo = setupDemo;
})();
