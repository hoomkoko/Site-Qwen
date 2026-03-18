'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { translate as t, translations } from '@/lib/i18n';

const LANGUAGE_KEY = 'sealand_language';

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
    const saved = localStorage.getItem(LANGUAGE_KEY);
    if (saved) setLangState(saved);
  }, []);

  const setLang = useCallback((newLang: string) => {
    localStorage.setItem(LANGUAGE_KEY, newLang);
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
