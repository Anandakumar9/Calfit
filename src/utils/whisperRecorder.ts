export interface WhisperSession {
  promise: Promise<{ text: string; provider?: string } | { fallback: true } | { cancelled: true }>;
  stop: () => void;
  cancel: () => void;
}

export function isWhisperRecordingSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    Boolean(navigator?.mediaDevices?.getUserMedia) &&
    navigator.onLine !== false
  );
}

/**
 * Records clean echo-cancelled microphone audio, auto-stops after ~1.35s of silence
 * (Wispr-Flow style endpoint detection), and transcribes via /api/voice/transcribe (Whisper v3 Turbo).
 */
export function startWhisperCapture(language = 'en'): WhisperSession | null {
  if (!isWhisperRecordingSupported()) return null;

  let stopped = false;
  let cancelled = false;
  let recorder: MediaRecorder | null = null;
  let stream: MediaStream | null = null;
  let audioCtx: AudioContext | null = null;
  let rafId = 0;
  let safetyTimer = 0;

  const cleanup = () => {
    if (rafId) cancelAnimationFrame(rafId);
    if (safetyTimer) window.clearTimeout(safetyTimer);
    if (stream) {
      stream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore track cleanup error
        }
      });
      stream = null;
    }
    if (audioCtx && audioCtx.state !== 'closed') {
      void audioCtx.close().catch(() => {});
      audioCtx = null;
    }
  };

  const stopRecorder = () => {
    if (stopped) return;
    stopped = true;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // Ignore stop errors
      }
    }
  };

  const promise = (async (): Promise<
    { text: string; provider?: string } | { fallback: true } | { cancelled: true }
  > => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (cancelled) {
        cleanup();
        return { cancelled: true };
      }

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      // Silence / Voice-Activity Detector via Web Audio AnalyserNode
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          audioCtx = new AudioCtx();
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 1024;
          source.connect(analyser);
          const data = new Uint8Array(analyser.fftSize);
          let hasSpoken = false;
          let lastVoiceTs = performance.now();
          const startedAt = lastVoiceTs;

          const monitorSilence = () => {
            if (stopped || cancelled) return;
            analyser.getByteTimeDomainData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i++) {
              const v = (data[i] - 128) / 128;
              sum += v * v;
            }
            const rms = Math.sqrt(sum / data.length);
            const now = performance.now();
            if (rms > 0.02) {
              hasSpoken = true;
              lastVoiceTs = now;
            } else if (hasSpoken && now - lastVoiceTs > 1350) {
              stopRecorder();
              return;
            } else if (!hasSpoken && now - startedAt > 7500) {
              // No speech detected after 7.5s
              stopRecorder();
              return;
            }
            rafId = requestAnimationFrame(monitorSilence);
          };
          rafId = requestAnimationFrame(monitorSilence);
        } catch {
          // VAD optional; manual stop + safety timer still work
        }
      }

      const audioBlob = await new Promise<Blob | null>((resolve) => {
        if (!recorder) {
          resolve(null);
          return;
        }
        recorder.onstop = () => {
          cleanup();
          if (cancelled || chunks.length === 0) {
            resolve(null);
            return;
          }
          resolve(new Blob(chunks, { type: mimeType || 'audio/webm' }));
        };
        recorder.onerror = () => {
          cleanup();
          resolve(null);
        };
        recorder.start(250);
        safetyTimer = window.setTimeout(() => stopRecorder(), 16_000);
      });

      if (cancelled) return { cancelled: true };
      if (!audioBlob || audioBlob.size < 400) return { fallback: true };

      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          const str = String(reader.result ?? '');
          resolve(str.split(',')[1] ?? '');
        };
        reader.onerror = () => resolve('');
        reader.readAsDataURL(audioBlob);
      });
      if (!base64) return { fallback: true };

      const res = await fetch('/api/voice/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64: base64, language }),
      });

      if (!res.ok) return { fallback: true };
      const data = (await res.json()) as { text?: string; provider?: string; fallback?: boolean };
      if (data.text && data.text.trim()) {
        return { text: data.text.trim(), provider: data.provider };
      }
      return { fallback: true };
    } catch {
      cleanup();
      return { fallback: true };
    }
  })();

  return {
    promise,
    stop: stopRecorder,
    cancel: () => {
      cancelled = true;
      stopRecorder();
      cleanup();
    },
  };
}
