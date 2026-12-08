import { actionsEn, actionsId } from './dictionaries/actions';
import { coreEn, coreId } from './dictionaries/core';
import { modalsBuildersEn, modalsBuildersId } from './dictionaries/modalsBuilders';
import { modalsCoreEn, modalsCoreId } from './dictionaries/modalsCore';
import { ribbonEn, ribbonId } from './dictionaries/ribbon';
import type { UiLanguage } from './types';

export const idTranslations = {
  ...coreId,
  ...ribbonId,
  ...modalsCoreId,
  ...modalsBuildersId,
  ...actionsId,
} as const;

export type TranslationKey = keyof typeof idTranslations;

export const enTranslations: Record<TranslationKey, string> = {
  ...coreEn,
  ...ribbonEn,
  ...modalsCoreEn,
  ...modalsBuildersEn,
  ...actionsEn,
};

export const translations: Record<UiLanguage, Record<TranslationKey, string>> = {
  id: idTranslations,
  en: enTranslations,
};
