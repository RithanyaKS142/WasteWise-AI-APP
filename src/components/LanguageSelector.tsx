import React, { useState, useRef, useEffect } from 'react';
import { Globe, Check, ChevronDown, X } from 'lucide-react';
import { ALL_LANGUAGES } from '../i18n/languages';
import { LanguageOption, WorkingLanguage } from '../types/wastewise';
import { TranslationDictionary } from '../i18n/translations';

interface LanguageSelectorProps {
  currentLanguage: WorkingLanguage;
  onSelectLanguage: (lang: WorkingLanguage) => void;
  t: TranslationDictionary;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  currentLanguage,
  onSelectLanguage,
  t,
}) => {
  const [open, setOpen] = useState(false);
  const [comingSoonLang, setComingSoonLang] = useState<LanguageOption | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeOption = ALL_LANGUAGES.find((l) => l.code === currentLanguage) ?? ALL_LANGUAGES[0];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleChoose = (lang: LanguageOption) => {
    setOpen(false);
    if (lang.supported) {
      onSelectLanguage(lang.code as WorkingLanguage);
    } else {
      setComingSoonLang(lang);
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select Language"
        className="flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
      >
        <Globe className="h-4 w-4 text-emerald-700" />
        <span>{activeOption.nativeName}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Languages"
          className="absolute right-0 z-50 mt-2 max-h-96 w-72 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
        >
          {ALL_LANGUAGES.map((lang) => {
            const isActive = lang.code === currentLanguage;
            return (
              <button
                key={lang.code}
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => handleChoose(lang)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                  isActive
                    ? 'bg-emerald-50 font-semibold text-emerald-900'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <span className="block truncate font-medium">{lang.nativeName}</span>
                  <span className="block text-xs text-slate-500">{lang.englishName}</span>
                </div>
                {lang.supported ? (
                  isActive && <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <span className="shrink-0 text-[11px] font-medium text-amber-700">
                    {t.common.comingSoon}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {comingSoonLang && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-amber-700">{t.common.comingSoon}</p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">
                  {comingSoonLang.nativeName} ({comingSoonLang.englishName})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setComingSoonLang(null)}
                aria-label={t.common.close}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {t.common.comingSoonMessage}
            </p>

            <p className="mt-4 text-xs font-semibold text-slate-500">
              {t.common.switchToWorkingLang}
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['en', 'ta', 'hi'] as WorkingLanguage[]).map((code) => {
                const opt = ALL_LANGUAGES.find((l) => l.code === code)!;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      onSelectLanguage(code);
                      setComingSoonLang(null);
                    }}
                    className={`min-h-[42px] rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                      currentLanguage === code
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-300 hover:bg-emerald-50/50'
                    }`}
                  >
                    {opt.nativeName}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
