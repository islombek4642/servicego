import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { storage } from '@/lib/storage';
import uz from '@/locales/uz.json';
import ru from '@/locales/ru.json';
import en from '@/locales/en.json';
import type { LanguageCode } from '@/lib/types';

const STORAGE_KEY = 'service_go_lang_v1';

const LOCALES: Record<LanguageCode, Record<string, unknown>> = {
  uz,
  ru,
  en,
};

interface I18nContextValue {
  lang: LanguageCode;
  setLang: (next: LanguageCode) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function resolvePath(obj: Record<string, unknown>, path: string): string | undefined {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>('uz');

  useEffect(() => {
    storage.getItem(STORAGE_KEY)
      .then((saved: string | null) => {
        if (saved === 'uz' || saved === 'ru' || saved === 'en') {
          setLangState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setLang = useCallback((next: LanguageCode) => {
    setLangState(next);
    storage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      const raw = resolvePath(LOCALES[lang], key) ?? resolvePath(LOCALES.en, key) ?? key;
      if (!params) return raw;
      return Object.entries(params).reduce(
        (acc, [paramKey, value]) => acc.replace(new RegExp(`{{\\s*${paramKey}\\s*}}`, 'g'), String(value)),
        raw
      );
    },
    [lang]
  );

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return ctx;
}

