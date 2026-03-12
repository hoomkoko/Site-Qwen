'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { State } from '@/lib/state';
import { translate as t, translations } from '@/lib/i18n';

interface I18nContextType {
  lang: string;
  setLang: (lang: string) => void;
  t: (key: string) => string;
  supportedLangs: string[];
}

const I18nContext = createContext<I18nContextType | null>(null);

export const SUPPORTED_LANGS = Object.keys(translations);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState('en');

  useEffect(() => {
    setLangState(State.getLanguage());
    const handler = (e: Event) => setLangState((e as CustomEvent).detail);
    window.addEventListener('languageChange', handler);
    return () => window.removeEventListener('languageChange', handler);
  }, []);

  const setLang = useCallback((newLang: string) => {
    State.setLanguage(newLang);
    setLangState(newLang);
    document.documentElement.lang = newLang;
  }, []);

  const translate = useCallback((key: string) => t(key, lang), [lang]);

  return (
    <I18nContext.Provider value={{ lang, setLang, t: translate, supportedLangs: SUPPORTED_LANGS }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used within I18nProvider');
  return context;
}
