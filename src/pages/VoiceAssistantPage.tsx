import React from 'react';
import { CheckCircle2, XCircle, MessageSquareText } from 'lucide-react';
import {
  FoodItem,
  LanguageVoiceStatus,
  ParsedVoiceCommand,
  WorkingLanguage,
} from '../types/wastewise';
import { TranslationDictionary } from '../i18n/translations';
import { VoiceMicWidget } from '../components/VoiceMicWidget';

interface VoiceAssistantPageProps {
  language: WorkingLanguage;
  t: TranslationDictionary;
  foods: FoodItem[];
  capabilities: Record<WorkingLanguage, LanguageVoiceStatus>;
  serverTtsConfigured?: boolean;
  onExecuteCommand: (cmd: ParsedVoiceCommand) => Promise<string>;
}

export const VoiceAssistantPage: React.FC<VoiceAssistantPageProps> = ({
  language,
  t,
  foods,
  capabilities,
  serverTtsConfigured = false,
  onExecuteCommand,
}) => {
  const activeStatus = capabilities[language];
  const langLabels: Record<WorkingLanguage, string> = {
    en: 'English',
    ta: 'தமிழ் (Tamil)',
    hi: 'हिन्दी (Hindi)',
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
          {t.voice.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t.voice.subtitle}</p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Interactive Mic + Typed Fallback */}
        <div className="lg:col-span-7">
          <VoiceMicWidget
            language={language}
            voiceStatus={activeStatus}
            serverTtsConfigured={serverTtsConfigured}
            foods={foods}
            t={t}
            onExecuteCommand={onExecuteCommand}
          />
        </div>

        {/* Device Capability Check + Sample Commands */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">{t.voice.capabilityTitle}</h2>
            <div className="mt-3 divide-y divide-slate-100">
              {(['en', 'ta', 'hi'] as WorkingLanguage[]).map((code) => {
                const st = capabilities[code];
                return (
                  <div key={code} className="flex items-start justify-between gap-3 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{langLabels[code]}</p>
                      <p className="mt-0.5 text-slate-500">
                        Mic: {st.recognitionSupported ? 'Supported' : 'Unsupported'} · TTS:{' '}
                        {st.matchedVoiceName ? st.matchedVoiceName : 'No installed voice'}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 font-semibold ${
                        st.available ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {st.available ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                      <span>
                        {st.available ? t.voice.voiceAvailable : t.voice.voiceUnavailable}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <MessageSquareText className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">{t.voice.sampleCommandsTitle}</h2>
            </div>
            <ul className="mt-3 space-y-2 text-xs text-slate-700">
              {t.voice.samples.map((sample, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
                >
                  “{sample}”
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
