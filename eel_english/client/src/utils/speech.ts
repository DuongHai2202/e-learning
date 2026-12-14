// Web Speech + Gemini Neural TTS audio wrapper for natural Voice Chat & Speech Recognition

export type AccentType = 'en-US' | 'en-GB';
export type NeuralVoicePref = 'browser' | 'Aoede' | 'Kore' | 'Puck';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

let activeAudio: HTMLAudioElement | null = null;
let activeAudioResolve: (() => void) | null = null;
const clientWavCache = new Map<string, string>();

export function stopSpeaking(): void {
  if (typeof window === 'undefined') return;
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {}
    activeAudio = null;
  }
  if (activeAudioResolve) {
    const done = activeAudioResolve;
    activeAudioResolve = null;
    done();
  }
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

function speakWithBrowser(
  text: string,
  accent: AccentType,
  rate: number,
  onStart?: () => void
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }

    try {
      window.speechSynthesis.cancel();
    } catch {}

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = accent;
    utterance.rate = rate;
    utterance.pitch = 1.02;

    const voices = window.speechSynthesis.getVoices();
    const normAccent = accent.toLowerCase();
    const preferredKeywords = [
      'Ava',
      'Jenny',
      'Aria',
      'Emma',
      'Andrew',
      'Brian',
      'Natural',
      'Google US English',
      'Google UK English',
      'Samantha',
      'Daniel',
      'Google'
    ];

    let targetVoice: SpeechSynthesisVoice | undefined;
    for (const kw of preferredKeywords) {
      targetVoice = voices.find(
        (v) =>
          v.lang.toLowerCase().replace('_', '-').startsWith(normAccent) &&
          v.name.includes(kw)
      );
      if (targetVoice) break;
    }
    if (!targetVoice) {
      targetVoice =
        voices.find((v) => v.lang.toLowerCase().replace('_', '-').startsWith(normAccent)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    }

    if (targetVoice) {
      utterance.voice = targetVoice;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    utterance.onstart = () => onStart?.();
    utterance.onend = finish;
    utterance.onerror = finish;

    window.speechSynthesis.speak(utterance);
  });
}

async function fetchNeuralWavUrl(text: string, voice: NeuralVoicePref): Promise<string | null> {
  const key = `${voice}|${text.trim()}`;
  const cached = clientWavCache.get(key);
  if (cached) return cached;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 11000);
  try {
    const res = await fetch(`${API_BASE}/api/ai/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice }),
      signal: ctrl.signal
    });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob || blob.size < 100) return null;
    const url = URL.createObjectURL(blob);
    if (clientWavCache.size >= 30) {
      const oldestKey = clientWavCache.keys().next().value;
      if (oldestKey) {
        const oldUrl = clientWavCache.get(oldestKey);
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        clientWavCache.delete(oldestKey);
      }
    }
    clientWavCache.set(key, url);
    return url;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function speakEnglish(
  text: string,
  accent: AccentType = 'en-US',
  rate: number = 0.95,
  options?: { neuralVoice?: NeuralVoicePref; onStart?: () => void }
): Promise<void> {
  if (typeof window === 'undefined' || !text.trim()) return;
  stopSpeaking();

  const neuralVoice = options?.neuralVoice || 'browser';
  if (neuralVoice !== 'browser') {
    const wavUrl = await fetchNeuralWavUrl(text, neuralVoice);
    if (wavUrl) {
      await new Promise<void>((resolve) => {
        const audio = new Audio(wavUrl);
        audio.playbackRate = Math.max(0.7, Math.min(1.3, rate));
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          if (activeAudio === audio) activeAudio = null;
          if (activeAudioResolve === finish) activeAudioResolve = null;
          resolve();
        };
        activeAudio = audio;
        activeAudioResolve = finish;
        audio.onplay = () => options?.onStart?.();
        audio.onended = finish;
        audio.onerror = finish;
        audio.play().catch(() => {
          finish();
        });
      });
      return;
    }
  }

  await speakWithBrowser(text, accent, rate, options?.onStart);
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
}

export function createSpeechRecognizer(
  onResult: (transcript: string) => void,
  onError: (err: any) => void,
  onEnd: () => void,
  lang: string = 'en-US',
  options?: {
    continuous?: boolean;
    onInterim?: (interimText: string) => void;
    onConfidence?: (confidence: number) => void;
  }
) {
  if (typeof window === 'undefined') return null;
  const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SpeechRec) return null;

  const recognition = new SpeechRec();
  recognition.lang = lang;
  recognition.continuous = options?.continuous ?? false;
  recognition.interimResults = true;

  recognition.onresult = (event: any) => {
    let finalTranscript = '';
    let interimTranscript = '';
    const finalConfidences: number[] = [];
    for (let i = event.resultIndex; i < event.results.length; ++i) {
      const text = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += text + ' ';
        const confidence = Number(event.results[i][0].confidence);
        if (Number.isFinite(confidence) && confidence > 0) {
          finalConfidences.push(confidence);
        }
      } else {
        interimTranscript += text;
      }
    }
    if (options?.onInterim) {
      options.onInterim(interimTranscript.trim());
    }
    if (finalTranscript.trim()) {
      if (options?.onConfidence && finalConfidences.length > 0) {
        const average = finalConfidences.reduce((sum, value) => sum + value, 0) / finalConfidences.length;
        options.onConfidence(Math.max(0, Math.min(1, average)));
      }
      onResult(finalTranscript.trim());
    }
  };

  recognition.onerror = (e: any) => {
    onError(e);
  };

  recognition.onend = () => {
    onEnd();
  };

  return recognition;
}

export interface CapturedVoiceAudio {
  audioUrl: string;
  audioBase64: string;
  audioMimeType: string;
  durationSeconds: number;
}

export function startVoiceAudioCapture(existingStream?: MediaStream | null): {
  stop: () => Promise<CapturedVoiceAudio | null>;
} {
  let recorder: MediaRecorder | null = null;
  let ownStream: MediaStream | null = null;
  const chunks: Blob[] = [];
  const startedAt = Date.now();
  let stopped = false;

  const initPromise = (async () => {
    if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') return;
    try {
      let stream = existingStream;
      if (!stream && navigator.mediaDevices?.getUserMedia) {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        ownStream = stream;
      }
      if (!stream) return;

      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported?.(m)) || '';
      recorder = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      if (!stopped) {
        recorder.start(250);
      }
    } catch {
      recorder = null;
    }
  })();

  return {
    stop: async () => {
      stopped = true;
      await initPromise;
      const durationSeconds = Math.max(0.5, Math.round(((Date.now() - startedAt) / 1000) * 10) / 10);

      if (!recorder || recorder.state === 'inactive') {
        if (ownStream) ownStream.getTracks().forEach((t) => t.stop());
        return null;
      }

      const blob = await new Promise<Blob | null>((resolve) => {
        if (!recorder) return resolve(null);
        recorder.onstop = () => {
          const mime = recorder?.mimeType || 'audio/webm';
          if (chunks.length === 0) return resolve(null);
          resolve(new Blob(chunks, { type: mime }));
        };
        try {
          recorder.stop();
        } catch {
          resolve(null);
        }
      });

      if (ownStream) ownStream.getTracks().forEach((t) => t.stop());
      if (!blob || blob.size < 400 || blob.size > 2_500_000) return null;

      const audioUrl = URL.createObjectURL(blob);
      const audioBase64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          const idx = result.indexOf(',');
          resolve(idx >= 0 ? result.slice(idx + 1) : '');
        };
        reader.onerror = () => resolve('');
        reader.readAsDataURL(blob);
      });

      return {
        audioUrl,
        audioBase64,
        audioMimeType: blob.type || 'audio/webm',
        durationSeconds
      };
    }
  };
}
