# Ugnay neural recordings

The demo plays bundled synthetic neural speech, generated locally with Kokoro-82M v1.0 and kokoro-onnx 0.6.1. These are original preset voices, not clones or recordings of real callers.

- Assistant: `af_heart`, normal speed.
- Elena: `af_bella`, speed 0.98.
- Ramon: `am_michael`, normal speed.
- Case coordinator: `am_fenrir`, normal speed.

English (US) presentation voices; no Philippine accent or Tagalog capability is claimed. Pitch is unchanged. Short greetings stay connected to their next sentence. Longer sentences have a 300 ms gap between generated segments; natural punctuation is retained. The player waits 400 ms between turns. Levels are gently matched with peak headroom. Output: 24 kHz mono 16-bit PCM WAV.

`manifest.json` records exact text, speaker, preset, duration and SHA-256. `clip-index.js` provides the same records without fetch, supporting direct HTML opening. Content-tagged audio filenames prevent old recordings being reused after dialogue edits. Missing or mismatched clips use a visibly labelled browser fallback; autoplay blocking pauses with retry guidance.

## Reproduce

Install Python 3.12, Node.js, `kokoro-onnx==0.6.1` and `soundfile==0.14.0`. Download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the [model release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) into a local model directory, then run:

```powershell
py -3.12 scripts/generate-neural-voice.py --model-dir C:/path/to/model
```

An optional `--runtime-dir` accepts dependencies unpacked into a separate folder. The generation dependencies and model are development tools only; do not publish them. Regenerate after changing dialogue. The earlier System.Speech generator is a legacy desktop-voice option and does not reproduce these neural recordings.

## Sources

- [Kokoro-82M model, Apache-2.0](https://huggingface.co/hexgrad/Kokoro-82M)
- [Voice presets and limitations](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md)
- [kokoro-onnx implementation, MIT](https://github.com/thewh1teagle/kokoro-onnx)

Waveform and playback checks establish usable audio, not human-perceived naturalness. Final voice acceptance requires listening on the presentation device.
