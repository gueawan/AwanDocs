import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { APP_OPTIONS_STORAGE_KEY } from '../utils/appOptions';
import { TranslationKey, translations } from './translations';
import type { TranslationParams, UiLanguage } from './types';

export type { TranslationKey, TranslationParams, UiLanguage };

export const UI_LANGUAGE_STORAGE_KEY = 'awandocs_ui_language_v1';

export function loadStoredUiLanguage(): UiLanguage {
  if (typeof window === 'undefined') return 'id';
  try {
    const direct = window.localStorage.getItem(UI_LANGUAGE_STORAGE_KEY);
    if (direct === 'en' || direct === 'id') return direct;
    const rawOpts = window.localStorage.getItem(APP_OPTIONS_STORAGE_KEY);
    if (rawOpts) {
      const parsed = JSON.parse(rawOpts) as { uiLanguage?: string };
      if (parsed.uiLanguage === 'en' || parsed.uiLanguage === 'id') {
        return parsed.uiLanguage;
      }
    }
  } catch {
    // Ignore storage access failures
  }
  return 'id';
}

export function persistUiLanguage(lang: UiLanguage): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, lang);
    const rawOpts = window.localStorage.getItem(APP_OPTIONS_STORAGE_KEY);
    if (rawOpts) {
      const parsed = JSON.parse(rawOpts) as Record<string, unknown>;
      if (parsed.uiLanguage !== lang) {
        parsed.uiLanguage = lang;
        window.localStorage.setItem(APP_OPTIONS_STORAGE_KEY, JSON.stringify(parsed));
      }
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function translate(
  lang: UiLanguage,
  key: TranslationKey,
  params?: TranslationParams
): string {
  const dict = translations[lang] || translations.id;
  let value = dict[key] ?? translations.id[key] ?? String(key);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      value = value.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return value;
}

export interface I18nContextValue {
  lang: UiLanguage;
  isEn: boolean;
  locale: 'id-ID' | 'en-US';
  setLang: (next: UiLanguage) => void;
  toggleLang: () => void;
  t: (key: TranslationKey, params?: TranslationParams) => string;
  pick: <T>(idValue: T, enValue: T) => T;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'id',
  isEn: false,
  locale: 'id-ID',
  setLang: () => undefined,
  toggleLang: () => undefined,
  t: (key, params) => translate('id', key, params),
  pick: (idValue) => idValue,
});

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<UiLanguage>(() => loadStoredUiLanguage());

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.title =
        lang === 'en'
          ? 'AwanDocs — Academic Document Editor'
          : 'AwanDocs: Pembuat Makalah, Laporan & Skripsi Otomatis';
    }
    persistUiLanguage(lang);
  }, [lang]);

  const setLang = useCallback((next: UiLanguage) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'id' ? 'en' : 'id'));
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: TranslationParams) => translate(lang, key, params),
    [lang]
  );

  const pick = useCallback(
    <T,>(idValue: T, enValue: T): T => (lang === 'en' ? enValue : idValue),
    [lang]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      isEn: lang === 'en',
      locale: lang === 'en' ? 'en-US' : 'id-ID',
      setLang,
      toggleLang,
      t,
      pick,
    }),
    [lang, setLang, toggleLang, t, pick]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
