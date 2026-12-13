(() => {
  const clipRoot = new URL('assets/audio/', document.currentScript?.src || document.baseURI);

  // Local clips provide consistent, separate speakers even without browser voices.
  function createVoicePlayer({ onError = () => {}, onStart = () => {} } = {}) {
    const speech = globalThis.speechSynthesis;
    const hasAudio = typeof Audio === 'function';
    const hasSpeech = Boolean(speech && typeof SpeechSynthesisUtterance === 'function');
    let generation = 0;
    let activeAudio = null;
    let activeUtterance = null;
    let startTimer;
    let endTimer;

    function stop() {
      generation += 1;
      clearTimeout(startTimer);
      clearTimeout(endTimer);
      if (activeAudio) {
        activeAudio.onplaying = activeAudio.onended = activeAudio.onerror = null;
        activeAudio.pause();
        activeAudio = null;
      }
      if (activeUtterance) {
        activeUtterance = null;
        speech.cancel();
      }
    }

    function play(turn, { scenarioId, index, onEnd = () => {} } = {}) {
      stop();
      const token = generation;
      let fallbackStarted = false;
      const current = () => token === generation;
      const finish = () => {
        if (!current()) return;
        stop();
        onEnd();
      };
      const fail = (message) => {
        if (!current()) return;
        stop();
        onError(message);
      };
      const started = (source, voiceName, distinctVoices) => {
        if (!current()) return;
        clearTimeout(startTimer);
        onStart({ source, voiceName, speaker: turn.speaker, distinctVoices });
      };
      const speechFallback = () => {
        if (!current() || fallbackStarted) return;
        fallbackStarted = true;
        clearTimeout(startTimer);
        clearTimeout(endTimer);
        if (activeAudio) {
          activeAudio.onplaying = activeAudio.onended = activeAudio.onerror = null;
          activeAudio.pause();
          activeAudio = null;
        }
        if (!hasSpeech) {
          fail('The local voice clip could not load, and browser speech is unavailable. Keep the assets/audio folder with the HTML file.');
          return;
        }
        const english = speech.getVoices().filter((voice) => /^en(?:[-_]|$)/i.test(voice.lang));
        const ordered = [...english.filter((voice) => voice.localService), ...english.filter((voice) => !voice.localService)];
        const voices = ordered.filter((voice, position) => ordered.findIndex((item) => (item.voiceURI || item.name) === (voice.voiceURI || voice.name)) === position);
        const agentVoice = voices.find((voice) => /david|guy|daniel|alex\b|ryan|\bmale\b/i.test(voice.name)) || voices[0];
        const farmerVoice = voices.find((voice) => voice !== agentVoice && /zira|jenny|samantha|victoria|susan|\bfemale\b/i.test(voice.name)) || voices.find((voice) => voice !== agentVoice) || agentVoice;
        const farmer = turn.speaker === 'farmer';
        const utterance = new SpeechSynthesisUtterance(turn.text);
        activeUtterance = utterance;
        utterance.voice = (farmer ? farmerVoice : agentVoice) || null;
        utterance.lang = utterance.voice?.lang || 'en-US';
        utterance.rate = farmer ? .9 : .88;
        utterance.pitch = farmer ? 1.08 : .9;
        utterance.volume = .88;
        utterance.onstart = () => started('browser', utterance.voice?.name || 'Browser default', Boolean(agentVoice && farmerVoice && agentVoice !== farmerVoice));
        utterance.onend = finish;
        utterance.onerror = (event) => {
          if (!current() || ['canceled', 'interrupted'].includes(event.error)) return;
          fail(event.error === 'not-allowed' ? 'The browser blocked voice playback. Press Resume to try again.' : 'Browser voice playback failed. Check the local audio files or continue muted.');
        };
        startTimer = setTimeout(() => fail('Voice playback did not start. Check your browser and device audio, then press Resume.'), 6000);
        endTimer = setTimeout(() => fail('Voice playback stopped responding. Press Resume to retry.'), Math.max(45000, turn.text.split(/\s+/).length * 1000 + 15000));
        try {
          speech.resume();
          speech.speak(utterance);
        } catch {
          fail('The browser could not start voice playback. You can continue muted.');
        }
      };

      const clip = globalThis.Ugnay.voiceClips?.[`${scenarioId}:${index}`];
      if (!hasAudio || !clip || clip.text !== turn.text || clip.speaker !== turn.speaker || !/^[a-z0-9-]+\.wav$/i.test(clip.file)) {
        speechFallback();
        return;
      }
      const audio = new Audio(new URL(clip.file, clipRoot).href);
      activeAudio = audio;
      audio.preload = 'auto';
      audio.volume = .95;
      const caseClips = Object.entries(globalThis.Ugnay.voiceClips || {}).filter(([key]) => key.startsWith(`${scenarioId}:`)).map(([, item]) => item);
      const agentClip = caseClips.find((item) => item.speaker === 'agent');
      const farmerClip = caseClips.find((item) => item.speaker === 'farmer');
      const distinct = agentClip && farmerClip ? agentClip.voice !== farmerClip.voice : undefined;
      audio.onplaying = () => { if (activeAudio === audio) started('local', clip.voice, distinct); };
      audio.onended = () => { if (activeAudio === audio) finish(); };
      audio.onerror = () => { if (activeAudio === audio) speechFallback(); };
      startTimer = setTimeout(speechFallback, 6000);
      endTimer = setTimeout(() => fail('The voice clip stopped responding. Press Resume to retry.'), Math.max(45000, turn.text.split(/\s+/).length * 1000 + 15000));
      try {
        const request = audio.play();
        if (request?.catch) request.catch((error) => {
          if (!current() || fallbackStarted) return;
          if (error.name === 'NotAllowedError') fail('The browser blocked audio. Press Resume to allow playback, or continue muted.');
          else speechFallback();
        });
      } catch {
        speechFallback();
      }
    }

    // Warm the browser voice list for the optional fallback without playing audio.
    if (hasSpeech) speech.getVoices();
    return { play, stop, available: hasSpeech || (hasAudio && Object.keys(globalThis.Ugnay.voiceClips || {}).length > 0) };
  }

  globalThis.Ugnay = globalThis.Ugnay || {};
  globalThis.Ugnay.createVoicePlayer = createVoicePlayer;
})();
