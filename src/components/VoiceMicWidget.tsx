import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  Loader2,
  X,
  Check,
  AlertCircle,
} from 'lucide-react';
import {
  FoodItem,
  LanguageVoiceStatus,
  ParsedVoiceCommand,
  VoiceState,
  WorkingLanguage,
} from '../types/wastewise';
import { TranslationDictionary, getFoodDisplayName } from '../i18n/translations';
import {
  SPEECH_RECOGNITION_LANG,
  speakTextWithFallback,
  stopAllSpeech,
} from '../lib/voice';

interface VoiceMicWidgetProps {
  language: WorkingLanguage;
  voiceStatus: LanguageVoiceStatus;
  serverTtsConfigured?: boolean;
  foods: FoodItem[];
  t: TranslationDictionary;
  compact?: boolean;
  onExecuteCommand: (cmd: ParsedVoiceCommand) => Promise<string>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const VoiceMicWidget: React.FC<VoiceMicWidgetProps> = ({
  language,
  voiceStatus,
  serverTtsConfigured = false,
  foods,
  t,
  compact = false,
  onExecuteCommand,
}) => {
  const [voiceState, setVoiceState] = useState<VoiceState>('ready');
  const [transcript, setTranscript] = useState('');
  const [parsedCommand, setParsedCommand] = useState<ParsedVoiceCommand | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      stopAllSpeech();
    };
  }, []);

  const stateLabel =
    voiceState === 'listening'
      ? t.voice.stateListening
      : voiceState === 'processing'
      ? t.voice.stateProcessing
      : voiceState === 'speaking'
      ? t.voice.stateSpeaking
      : t.voice.stateReady;

  const speakResponse = (text: string) => {
    if (!voiceStatus.ttsSupported && !serverTtsConfigured) return;
    setVoiceState('speaking');
    void speakTextWithFallback(text, language, 1.0, serverTtsConfigured, () => {
      setVoiceState((prev) => (prev === 'speaking' ? 'ready' : prev));
    });
  };

  const handleAnalyzeText = async (textToAnalyze: string) => {
    const cleaned = textToAnalyze.trim();
    if (!cleaned) return;
    setErrorMessage(null);
    setResultMessage(null);
    setParsedCommand(null);
    setVoiceState('processing');

    try {
      const todayDate = new Date().toISOString().slice(0, 10);
      const res = await fetch('/api/voice/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: cleaned,
          language,
          todayDate,
          availableFoods: foods.map((f) => ({
            id: f.id,
            name: getFoodDisplayName(f, language),
            defaultUnit: f.defaultUnit,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Unable to parse command.');
        setVoiceState('ready');
        return;
      }

      const cmd = data as ParsedVoiceCommand;
      setParsedCommand(cmd);

      if (cmd.followUpQuestion && cmd.missingFields && cmd.missingFields.length > 0) {
        speakResponse(cmd.followUpQuestion);
      } else if (cmd.confirmationSummary) {
        speakResponse(cmd.confirmationSummary);
      } else {
        setVoiceState('ready');
      }
    } catch {
      setErrorMessage('Network error while understanding command.');
      setVoiceState('ready');
    }
  };

  const handleMicTap = () => {
    setErrorMessage(null);
    setResultMessage(null);

    // Interrupt speech immediately on tap
    if (voiceState === 'speaking') {
      stopAllSpeech();
      setVoiceState('ready');
      return;
    }

    if (voiceState === 'listening') {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setVoiceState('ready');
      return;
    }

    if (!voiceStatus.available) {
      setErrorMessage(t.voice.voiceNotSupportedAlert);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMessage(t.voice.voiceNotSupportedAlert);
      return;
    }

    try {
      stopAllSpeech();
      const rec = new SpeechRec();
      rec.lang = SPEECH_RECOGNITION_LANG[language];
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript ?? '';
        setTranscript(spoken);
        setVoiceState('ready');
      };
      rec.onerror = () => {
        setErrorMessage(t.voice.micUnavailableFallback);
        setVoiceState('ready');
      };
      rec.onend = () => {
        setVoiceState((prev) => (prev === 'listening' ? 'ready' : prev));
      };

      recognitionRef.current = rec;
      setVoiceState('listening');
      rec.start();
    } catch {
      setErrorMessage(t.voice.micUnavailableFallback);
      setVoiceState('ready');
    }
  };

  const handleConfirmCommand = async () => {
    if (!parsedCommand) return;
    setErrorMessage(null);
    try {
      const outcomeMsg = await onExecuteCommand(parsedCommand);
      setResultMessage(outcomeMsg);
      setParsedCommand(null);
      setTranscript('');
      speakResponse(outcomeMsg);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Action failed.');
      setVoiceState('ready');
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-col items-center text-center">
        {/* Large Animated TAP TO SPEAK Button */}
        <div className="relative flex items-center justify-center">
          {voiceState === 'listening' && (
            <span
              aria-hidden="true"
              className="absolute h-28 w-28 animate-ping rounded-full bg-emerald-400/35"
            />
          )}
          <button
            type="button"
            onClick={handleMicTap}
            disabled={!voiceStatus.available && voiceState !== 'speaking'}
            aria-label={`${t.voice.tapToSpeak} (${stateLabel})`}
            className={`relative flex flex-col items-center justify-center rounded-full border-4 font-display font-bold shadow-md transition-all focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600 ${
              compact ? 'h-24 w-24 text-xs' : 'h-32 w-32 text-xs'
            } ${
              !voiceStatus.available
                ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                : voiceState === 'listening'
                ? 'border-emerald-300 bg-emerald-600 text-white scale-105'
                : voiceState === 'processing'
                ? 'border-amber-300 bg-amber-500 text-white'
                : voiceState === 'speaking'
                ? 'border-sky-300 bg-sky-600 text-white'
                : 'border-emerald-100 bg-gradient-to-br from-emerald-600 to-teal-700 text-white hover:scale-[1.03] hover:shadow-lg'
            }`}
          >
            {voiceState === 'processing' ? (
              <Loader2 className="mb-1 h-7 w-7 animate-spin" />
            ) : voiceState === 'speaking' ? (
              <Volume2 className="mb-1 h-7 w-7" />
            ) : voiceStatus.available ? (
              <Mic className="mb-1 h-7 w-7" />
            ) : (
              <MicOff className="mb-1 h-7 w-7" />
            )}
            <span className="px-2 leading-tight">{t.voice.tapToSpeak}</span>
          </button>
        </div>

        {/* 4-state indicator as clean text */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-600">
          <span className="font-semibold text-slate-900">{stateLabel}</span>
          <span aria-hidden="true">·</span>
          <span className={voiceStatus.available ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
            {voiceStatus.available ? t.voice.voiceAvailable : t.voice.voiceUnavailable}
          </span>
          {voiceState === 'speaking' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-sky-700">{t.voice.tapToInterrupt}</span>
            </>
          )}
        </div>

        {!voiceStatus.available && (
          <p className="mt-2 max-w-md rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {t.voice.micUnavailableFallback}
          </p>
        )}
      </div>

      {/* Typed Command Fallback & Recognized Text Editor */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAnalyzeText(transcript);
        }}
        className="mt-5 space-y-2"
      >
        <label
          htmlFor={compact ? 'home-voice-input' : 'main-voice-input'}
          className="block text-xs font-semibold text-slate-700"
        >
          {voiceStatus.available ? t.voice.recognizedText : t.voice.typedCommandLabel}
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id={compact ? 'home-voice-input' : 'main-voice-input'}
            type="text"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder={t.voice.typedPlaceholder}
            className="min-h-[42px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
          <div className="flex gap-2">
            {transcript && (
              <button
                type="button"
                onClick={() => {
                  setTranscript('');
                  setParsedCommand(null);
                  setErrorMessage(null);
                }}
                aria-label={t.common.cancel}
                className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-slate-600 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="submit"
              disabled={!transcript.trim() || voiceState === 'processing'}
              className="flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{t.voice.sendCommand}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Error Message */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Confirmation Card before executing any save/edit */}
      {parsedCommand && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <p className="text-xs font-bold text-emerald-900">{t.voice.parsedSummaryTitle}</p>
          <p className="mt-1 text-sm text-slate-800">{parsedCommand.confirmationSummary}</p>

          {parsedCommand.missingFields && parsedCommand.missingFields.length > 0 && parsedCommand.followUpQuestion ? (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              <p className="font-semibold">{t.voice.followUpNeeded}</p>
              <p className="mt-1">{parsedCommand.followUpQuestion}</p>
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmCommand}
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Check className="h-4 w-4" />
                <span>{t.voice.executeConfirmed}</span>
              </button>
              <button
                type="button"
                onClick={() => setParsedCommand(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {t.common.cancel}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Execution Result */}
      {resultMessage && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <span>{resultMessage}</span>
        </div>
      )}
    </div>
  );
};
