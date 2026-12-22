'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { TRANSLATIONS, type AppLocale } from '@/lib/i18n/translations';

const LOCALE_KEY = 'craftai_locale_v1';

interface LocaleContextValue {
  locale: AppLocale;
  setLocale: (locale: AppLocale) => void;
  t: (key: string, fallback?: string) => string;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: 'en',
  setLocale: () => {},
  t: (key, fallback) => TRANSLATIONS.en[key] ?? fallback ?? key,
});

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocale>('en');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCALE_KEY) as AppLocale | null;
      if (saved && saved in TRANSLATIONS) {
        setLocaleState(saved);
      }
    } catch {}
    // Keep document direction LTR even for Urdu so inputs and navigation
    // never suffer backwards cursor movement (§4.6.3).
    if (typeof document !== 'undefined') {
      document.documentElement.dir = 'ltr';
    }
  }, []);

  const setLocale = useCallback((next: AppLocale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(LOCALE_KEY, next);
    } catch {}
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
      document.documentElement.dir = 'ltr';
    }
  }, []);

  const t = useCallback(
    (key: string, fallback?: string) => {
      return TRANSLATIONS[locale]?.[key] ?? TRANSLATIONS.en[key] ?? fallback ?? key;
    },
    [locale]
  );

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
