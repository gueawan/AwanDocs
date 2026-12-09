export type MeasurementUnit = 'cm' | 'in' | 'pt';
export type ScreenTipStyle = 'detailed' | 'simple' | 'none';
export type ThemePreference = 'light' | 'dark' | 'system';
export type PasteDefaultMode = 'keep' | 'merge' | 'plain';

export type CustomizableRibbonTab =
  | 'design'
  | 'layout'
  | 'references'
  | 'mailings'
  | 'review'
  | 'view'
  | 'help';

export type QatButtonKey = 'save' | 'undo' | 'redo' | 'print' | 'exportDocx' | 'newDoc';

export interface AwanDocsOptions {
  // 1. Umum (General)
  showMiniToolbar: boolean;
  enableLivePreview: boolean;
  autoCollapseRibbon: boolean;
  hideSearchBox: boolean;
  screenTipStyle: ScreenTipStyle;
  userName: string;
  userInitials: string;
  themePreference: ThemePreference;
  keepPaperWhiteInDarkMode: boolean;
  showStartScreenOnOpen: boolean;

  // 2. Tampilan (Display)
  showRulers: boolean;
  showCropMarks: boolean;
  showPilcrow: boolean;
  showWhitespaceMarks: boolean;
  showEditorFocusRing: boolean;
  showColumnRule: boolean;
  printBackgroundColors: boolean;

  // 3. Pemeriksaan (Proofing)
  spellCheckAsYouType: boolean;
  ignoreAllCaps: boolean;
  ignoreWordsWithNumbers: boolean;
  autoCapitalizeSentences: boolean;

  // 4. Simpan (Save)
  autoSaveEnabled: boolean;
  autoSaveIntervalSec: number;
  defaultExportFormat: 'docx' | 'pdf';

  // 5. Bahasa (Language)
  uiLanguage: 'auto' | 'id' | 'en';
  proofingLanguage: 'id-ID' | 'en-US';

  // 6. Aksesibilitas (Accessibility)
  highContrastUi: boolean;
  reduceMotion: boolean;
  uiFontScalePct: number;

  // 7. Lanjutan (Advanced)
  measurementUnit: MeasurementUnit;
  defaultPasteMode: PasteDefaultMode;
  maxUndoHistory: 50 | 100 | 200;

  // 8. Sesuaikan Ribbon (Customize Ribbon)
  visibleRibbonTabs: Record<CustomizableRibbonTab, boolean>;

  // 9. Toolbar Akses Cepat (Quick Access Toolbar)
  qatButtons: Record<QatButtonKey, boolean>;

  // 10. Pusat Kepercayaan (Trust Center)
  warnExternalDocx: boolean;
}

export const APP_OPTIONS_STORAGE_KEY = 'awandocs_app_options_v1';

export const DEFAULT_APP_OPTIONS: AwanDocsOptions = {
  showMiniToolbar: true,
  enableLivePreview: true,
  autoCollapseRibbon: false,
  hideSearchBox: false,
  screenTipStyle: 'detailed',
  userName: 'Penulis AwanDocs',
  userInitials: 'PA',
  themePreference: 'light',
  keepPaperWhiteInDarkMode: true,
  showStartScreenOnOpen: false,

  showRulers: true,
  showCropMarks: false,
  showPilcrow: false,
  showWhitespaceMarks: false,
  showEditorFocusRing: false,
  showColumnRule: true,
  printBackgroundColors: true,

  spellCheckAsYouType: true,
  ignoreAllCaps: true,
  ignoreWordsWithNumbers: true,
  autoCapitalizeSentences: false,

  autoSaveEnabled: true,
  autoSaveIntervalSec: 30,
  defaultExportFormat: 'docx',

  uiLanguage: 'auto',
  proofingLanguage: 'id-ID',

  highContrastUi: false,
  reduceMotion: false,
  uiFontScalePct: 100,

  measurementUnit: 'cm',
  defaultPasteMode: 'keep',
  maxUndoHistory: 100,

  visibleRibbonTabs: {
    design: true,
    layout: true,
    references: true,
    mailings: true,
    review: true,
    view: true,
    help: true,
  },

  qatButtons: {
    save: true,
    undo: true,
    redo: true,
    print: false,
    exportDocx: true,
    newDoc: false,
  },

  warnExternalDocx: true,
};

export function loadAppOptions(): AwanDocsOptions {
  if (typeof window === 'undefined') return DEFAULT_APP_OPTIONS;
  const savedTheme = window.localStorage.getItem('awandocs_theme_mode_v1');
  const fallbackTheme: ThemePreference = savedTheme === 'dark' ? 'dark' : 'light';
  const savedUiLang = window.localStorage.getItem('awandocs_ui_language_v1');
  const directUiLang: 'auto' | 'id' | 'en' | null =
    savedUiLang === 'auto' || savedUiLang === 'en' || savedUiLang === 'id' ? savedUiLang : null;
  try {
    const raw = window.localStorage.getItem(APP_OPTIONS_STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_APP_OPTIONS,
        themePreference: fallbackTheme,
        ...(directUiLang ? { uiLanguage: directUiLang } : {}),
      };
    }
    const parsed = JSON.parse(raw) as Partial<AwanDocsOptions>;
    return {
      ...DEFAULT_APP_OPTIONS,
      themePreference: fallbackTheme,
      ...parsed,
      ...(directUiLang ? { uiLanguage: directUiLang } : {}),
      visibleRibbonTabs: {
        ...DEFAULT_APP_OPTIONS.visibleRibbonTabs,
        ...(parsed.visibleRibbonTabs || {}),
      },
      qatButtons: {
        ...DEFAULT_APP_OPTIONS.qatButtons,
        ...(parsed.qatButtons || {}),
      },
    };
  } catch {
    return {
      ...DEFAULT_APP_OPTIONS,
      themePreference: fallbackTheme,
      ...(directUiLang ? { uiLanguage: directUiLang } : {}),
    };
  }
}

export function saveAppOptions(options: AwanDocsOptions): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(APP_OPTIONS_STORAGE_KEY, JSON.stringify(options));
    window.localStorage.setItem('awandocs_ui_language_v1', options.uiLanguage);
  } catch {
    // Ignore storage quota errors
  }
}

export function formatLengthFromCm(cm: number, unit: MeasurementUnit): string {
  if (unit === 'in') return `${(cm / 2.54).toFixed(2)} in`;
  if (unit === 'pt') return `${Math.round(cm * 28.3465)} pt`;
  return `${Number(cm.toFixed(2))} cm`;
}
