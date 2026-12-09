import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { APP_OPTIONS_STORAGE_KEY } from '../utils/appOptions';
import { TranslationKey, translations } from './translations';
import type { TranslationParams, UiLanguage, UiLanguagePreference } from './types';

export type { TranslationKey, TranslationParams, UiLanguage, UiLanguagePreference };

export const UI_LANGUAGE_STORAGE_KEY = 'awandocs_ui_language_v1';

export function detectBrowserUiLanguage(): UiLanguage {
  if (typeof navigator === 'undefined') return 'id';
  const candidates: string[] = [];
  if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
    candidates.push(...navigator.languages);
  }
  if (navigator.language) {
    candidates.push(navigator.language);
  }
  const primary = (candidates[0] || '').trim().toLowerCase();
  if (primary.startsWith('id') || primary.startsWith('in')) {
    return 'id';
  }
  return 'en';
}

export function resolveUiLanguage(
  preference: UiLanguagePreference,
  detected: UiLanguage = detectBrowserUiLanguage()
): UiLanguage {
  if (preference === 'id' || preference === 'en') return preference;
  return detected;
}

export function loadStoredUiLanguagePreference(): UiLanguagePreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const direct = window.localStorage.getItem(UI_LANGUAGE_STORAGE_KEY);
    if (direct === 'auto' || direct === 'en' || direct === 'id') return direct;
    const rawOpts = window.localStorage.getItem(APP_OPTIONS_STORAGE_KEY);
    if (rawOpts) {
      const parsed = JSON.parse(rawOpts) as { uiLanguage?: string };
      if (parsed.uiLanguage === 'auto' || parsed.uiLanguage === 'en' || parsed.uiLanguage === 'id') {
        return parsed.uiLanguage;
      }
    }
  } catch {
    // Ignore storage access failures
  }
  return 'auto';
}

export function loadStoredUiLanguage(): UiLanguage {
  return resolveUiLanguage(loadStoredUiLanguagePreference());
}

export function persistUiLanguage(pref: UiLanguagePreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, pref);
    const rawOpts = window.localStorage.getItem(APP_OPTIONS_STORAGE_KEY);
    if (rawOpts) {
      const parsed = JSON.parse(rawOpts) as Record<string, unknown>;
      if (parsed.uiLanguage !== pref) {
        parsed.uiLanguage = pref;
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
  /** Resolved active UI language ('id' or 'en') */
  lang: UiLanguage;
  /** User preference ('auto' | 'id' | 'en') */
  langPreference: UiLanguagePreference;
  /** Detected browser language ('id' or 'en') */
  browserDetectedLang: UiLanguage;
  isEn: boolean;
  locale: 'id-ID' | 'en-US';
  setLang: (next: UiLanguagePreference) => void;
  toggleLang: () => void;
  t: (key: TranslationKey, params?: TranslationParams) => string;
  pick: <T>(idValue: T, enValue: T) => T;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'id',
  langPreference: 'auto',
  browserDetectedLang: 'id',
  isEn: false,
  locale: 'id-ID',
  setLang: () => undefined,
  toggleLang: () => undefined,
  t: (key, params) => translate('id', key, params),
  pick: (idValue) => idValue,
});

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [langPreference, setLangPreferenceState] = useState<UiLanguagePreference>(() =>
    loadStoredUiLanguagePreference()
  );
  const [browserDetectedLang, setBrowserDetectedLang] = useState<UiLanguage>(() =>
    detectBrowserUiLanguage()
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onLanguageChange = () => {
      setBrowserDetectedLang(detectBrowserUiLanguage());
    };
    window.addEventListener('languagechange', onLanguageChange);
    return () => window.removeEventListener('languagechange', onLanguageChange);
  }, []);

  const lang = resolveUiLanguage(langPreference, browserDetectedLang);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.title =
        lang === 'en'
          ? 'AwanDocs: Academic Document Editor'
          : 'AwanDocs: Pembuat Makalah, Laporan & Skripsi Otomatis';
    }
    persistUiLanguage(langPreference);
  }, [lang, langPreference]);

  const setLang = useCallback((next: UiLanguagePreference) => {
    setLangPreferenceState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangPreferenceState((prev) => {
      if (prev === 'auto') return browserDetectedLang === 'id' ? 'en' : 'id';
      return prev === 'id' ? 'en' : 'id';
    });
  }, [browserDetectedLang]);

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
      langPreference,
      browserDetectedLang,
      isEn: lang === 'en',
      locale: lang === 'en' ? 'en-US' : 'id-ID',
      setLang,
      toggleLang,
      t,
      pick,
    }),
    [lang, langPreference, browserDetectedLang, setLang, toggleLang, t, pick]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
