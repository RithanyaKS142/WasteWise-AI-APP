import { LanguageVoiceStatus, WorkingLanguage } from '../types/wastewise';

const LANG_BCP47: Record<WorkingLanguage, string[]> = {
  en: ['en-IN', 'en-US', 'en-GB', 'en'],
  ta: ['ta-IN', 'ta-LK', 'ta-SG', 'ta'],
  hi: ['hi-IN', 'hi'],
};

export const SPEECH_RECOGNITION_LANG: Record<WorkingLanguage, string> = {
  en: 'en-IN',
  ta: 'ta-IN',
  hi: 'hi-IN',
};

let activeAudioElement: HTMLAudioElement | null = null;
let activePlaybackToken = 0;

export function hasSpeechRecognition(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function getInstalledVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  try {
    return window.speechSynthesis.getVoices() ?? [];
  } catch {
    return [];
  }
}

export function findVoiceForLanguage(
  voices: SpeechSynthesisVoice[],
  lang: WorkingLanguage
): SpeechSynthesisVoice | null {
  const candidates = LANG_BCP47[lang];
  for (const tag of candidates) {
    const exact = voices.find((v) => v.lang.toLowerCase() === tag.toLowerCase());
    if (exact) return exact;
  }
  const prefix = lang.toLowerCase();
  return voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ?? null;
}

export function checkVoiceCapabilities(
  serverTtsConfigured = false
): Record<WorkingLanguage, LanguageVoiceStatus> {
  const recognitionSupported = hasSpeechRecognition();
  const browserTtsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const voices = getInstalledVoices();

  const buildStatus = (lang: WorkingLanguage): LanguageVoiceStatus => {
    const matched = browserTtsSupported ? findVoiceForLanguage(voices, lang) : null;
    const ttsAvailable = Boolean(matched) || serverTtsConfigured;
    // Honest capability check: SpeechRecognition must exist in browser for voice input,
    // and TTS must have either an installed OS voice in that language or configured server TTS.
    const available = recognitionSupported && ttsAvailable;
    return {
      language: lang,
      recognitionSupported,
      ttsSupported: ttsAvailable,
      matchedVoiceName: matched
        ? `${matched.name} (${matched.lang})`
        : serverTtsConfigured
        ? `Cloud TTS (${lang.toUpperCase()})`
        : null,
      available,
    };
  };

  return {
    en: buildStatus('en'),
    ta: buildStatus('ta'),
    hi: buildStatus('hi'),
  };
}

export function stopAllSpeech(): void {
  activePlaybackToken++;
  if (activeAudioElement) {
    try {
      activeAudioElement.pause();
      activeAudioElement.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudioElement = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function pauseActiveSpeech(): void {
  if (activeAudioElement) {
    try {
      activeAudioElement.pause();
    } catch {
      // ignore
    }
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.pause();
    } catch {
      // ignore
    }
  }
}

export function resumeActiveSpeech(): void {
  if (activeAudioElement) {
    try {
      void activeAudioElement.play();
    } catch {
      // ignore
    }
    return;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.resume();
    } catch {
      // ignore
    }
  }
}

export async function speakTextWithFallback(
  text: string,
  lang: WorkingLanguage,
  rate = 1.0,
  serverTtsConfigured = false,
  onEnd?: () => void
): Promise<boolean> {
  stopAllSpeech();
  const token = activePlaybackToken;

  const voices = getInstalledVoices();
  const nativeVoice = findVoiceForLanguage(voices, lang);

  // 1. Prefer installed native browser voice matching the exact language (never disguise English as Tamil/Hindi)
  if (nativeVoice && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.voice = nativeVoice;
      utter.lang = nativeVoice.lang;
      utter.rate = rate;
      utter.onend = () => {
        if (activePlaybackToken === token) onEnd?.();
      };
      utter.onerror = () => {
        if (activePlaybackToken === token) onEnd?.();
      };
      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      // fall through to server TTS if configured
    }
  }

  // 2. Fallback to genuine server-side Gemini TTS (returns WAV in Tamil/Hindi/English)
  if (serverTtsConfigured) {
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language: lang }),
      });
      if (activePlaybackToken !== token) return false;
      if (!res.ok) {
        onEnd?.();
        return false;
      }
      const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
      if (!data.audioBase64 || activePlaybackToken !== token) {
        onEnd?.();
        return false;
      }
      const audio = new Audio(
        `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`
      );
      audio.playbackRate = rate;
      activeAudioElement = audio;
      audio.onended = () => {
        if (activePlaybackToken === token) {
          activeAudioElement = null;
          onEnd?.();
        }
      };
      audio.onerror = () => {
        if (activePlaybackToken === token) {
          activeAudioElement = null;
          onEnd?.();
        }
      };
      await audio.play();
      return true;
    } catch {
      if (activePlaybackToken === token) onEnd?.();
      return false;
    }
  }

  onEnd?.();
  return false;
}
