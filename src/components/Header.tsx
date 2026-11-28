import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AppMode, AppSection, WorkingLanguage } from '../types/wastewise';
import { TranslationDictionary } from '../i18n/translations';
import { LanguageSelector } from './LanguageSelector';

interface HeaderProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  language: WorkingLanguage;
  onSelectLanguage: (lang: WorkingLanguage) => void;
  activeMode: AppMode;
  hasDemoData: boolean;
  onSwitchMode: (mode: AppMode) => void;
  onClearDemoData: () => void;
  t: TranslationDictionary;
}

export const Header: React.FC<HeaderProps> = ({
  activeSection,
  onNavigate,
  language,
  onSelectLanguage,
  activeMode,
  hasDemoData,
  onSwitchMode,
  onClearDemoData,
  t,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ id: AppSection; label: string }> = [
    { id: 'home', label: t.nav.home },
    { id: 'prepare', label: t.nav.prepare },
    { id: 'cooking', label: t.nav.cooking },
    { id: 'voice', label: t.nav.voice },
    { id: 'reports', label: t.nav.reports },
  ];

  const handleNav = (id: AppSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="font-display shrink-0 whitespace-nowrap text-left text-lg font-extrabold tracking-tight text-slate-900 transition-colors hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            WasteWise <span className="text-emerald-600">AI</span>
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-6 lg:flex"
          >
            {navItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative shrink-0 whitespace-nowrap py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                    active
                      ? 'font-semibold text-emerald-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-emerald-600" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Language Selector + mobile menu toggle */}
          <div className="flex shrink-0 items-center gap-2">
            <LanguageSelector
              currentLanguage={language}
              onSelectLanguage={onSelectLanguage}
              t={t}
            />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle Menu"
              aria-expanded={mobileMenuOpen}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden"
          >
            <div className="grid grid-cols-1 gap-1">
              {navItems.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`min-h-[44px] w-full rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-emerald-50 font-semibold text-emerald-800'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* Permanent Demo Banner whenever Demo Sandbox is active */}
      {activeMode === 'demo' && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-amber-950 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
            <span className="font-semibold">{t.common.demoBanner}</span>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSwitchMode('real')}
                className="font-medium underline underline-offset-2 hover:text-amber-800"
              >
                {t.common.switchToReal}
              </button>
              <button
                type="button"
                onClick={onClearDemoData}
                className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
              >
                {t.common.clearDemoData}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle option to enter Demo Sandbox if demo records exist while viewing real data */}
      {activeMode === 'real' && hasDemoData && (
        <div className="border-b border-slate-200 bg-slate-100/70 px-4 py-1.5 text-xs text-slate-600 sm:px-6">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <span>{t.common.realModeLabel}</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onSwitchMode('demo')}
                className="font-medium text-emerald-700 hover:underline"
              >
                {t.common.switchToDemo}
              </button>
              <button
                type="button"
                onClick={onClearDemoData}
                className="text-slate-500 hover:text-red-700"
              >
                {t.common.clearDemoData}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
