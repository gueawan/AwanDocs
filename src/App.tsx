/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Mail, X } from 'lucide-react';
import {
  A4SingleSheet,
  groupSectionsIntoVisualSheets,
  PrintDocumentStack,
  SurfaceContextMenuPayload,
} from './components/A4PaperRenderer';
import { AppModalsHost } from './components/AppModalsHost';
import {
  EditorContextMenu,
  EditorContextMenuState,
} from './components/EditorContextMenu';
import { FindReplaceBar } from './components/FindReplaceBar';
import {
  ActiveParagraphIndent,
  HorizontalRuler,
  RulerGuideState,
} from './components/HorizontalRuler';
import { applyMediaGeometry } from './components/InteractiveMediaOverlay';
import { MiniSelectionToolbar } from './components/MiniSelectionToolbar';
import { MobileUnsupportedScreen } from './components/MobileUnsupportedScreen';
import { ReviewCommentsPanel } from './components/ReviewCommentsPanel';
import { SplashScreen } from './components/SplashScreen';
import { StatusBar } from './components/StatusBar';
import { StructureDrawer } from './components/StructureDrawer';
import { TemplateFormCard } from './components/TemplateFormCard';
import { TopAppBar } from './components/TopAppBar';
import { VerticalRuler } from './components/VerticalRuler';
import { WordRibbon } from './components/WordRibbon';
import { useDocumentState } from './hooks/useDocumentState';
import { useEditorActions } from './hooks/useEditorActions';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useModalManager } from './hooks/useModalManager';
import { useQuickCommands } from './hooks/useQuickCommands';
import { useI18n } from './i18n';
import {
  DocumentViewMode,
  EditorMode,
  MailMergeFieldMapping,
  MarkupFilters,
  MarkupViewMode,
  PageMovementMode,
  RibbonTab,
  TabStopAlignment,
  ThemeMode,
  ThemePalette,
} from './types/document';
import { AwanDocsOptions, loadAppOptions, saveAppOptions } from './utils/appOptions';
import {
  DOC_ACCENT_HEX,
  getNextCaptionPrefix,
  getNextEquationNumber,
  getNextSequentialCaptionPrefix,
  PALETTE_STORAGE_KEY,
  THEME_STORAGE_KEY,
} from './utils/documentLogic';
import { saveDocumentToIndexedDB } from './utils/documentStorage';
import { isBetaNoticeDismissed } from './utils/releaseService';

const ReviewingPanePanel = lazy(() =>
  import('./components/modals/RibbonToolsModals').then((m) => ({ default: m.ReviewingPanePanel }))
);

export default function App() {
  const { lang, t, pick } = useI18n();
  const {
    doc,
    setDoc,
    resetDocHistory,
    undoHistory,
    redoHistory,
    canUndo,
    canRedo,
    activeSectionId,
    setActiveSectionId,
    isSaving,
    lastSavedLabel,
    storedDocuments,
    openStoredDocument,
    duplicateDocumentById,
    renameDocumentById,
    deleteDocumentById,
    pageMap,
    tocEntries,
    figures,
    tables,
    progress,
    docStats,
    totalPages,
    activeSection,
    babList,
    openCommentCount,
    updateMetadata,
    updatePageSetup,
    updateSection,
    commitSurfaceHtml,
    addSection,
    reorderSection,
    deleteSection,
  } = useDocumentState();

  const modals = useModalManager();

  // Theme, Workspace & Layout State
  const [themeMode, setThemeMode] = useState<ThemeMode>(() =>
    window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light'
  );
  const [themePalette, setThemePalette] = useState<ThemePalette>(() => {
    const rawSaved = window.localStorage.getItem(PALETTE_STORAGE_KEY);
    const migrated = rawSaved === 'terracotta' ? 'crimson' : rawSaved;
    const validIds: ThemePalette[] = [
      'sage',
      'graphite',
      'lime',
      'ocean',
      'emerald',
      'mint',
      'cyan',
      'violet',
      'rose',
      'crimson',
      'apricot',
      'amber',
    ];
    return migrated && validIds.includes(migrated as ThemePalette)
      ? (migrated as ThemePalette)
      : 'ocean';
  });
  const [appOptions, setAppOptions] = useState<AwanDocsOptions>(() => loadAppOptions());
  const [activeTab, setActiveTab] = useState<RibbonTab>('home');
  const [templatePanelOpen, setTemplatePanelOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [viewMode, setViewMode] = useState<'single' | 'all'>('single');
  const [readMode, setReadMode] = useState(false);
  const [showRulers, setShowRulers] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const [showGridlines, setShowGridlines] = useState(false);
  const [zoomPercent, setZoomPercent] = useState(() => {
    if (typeof window === 'undefined') return 100;
    const vw = window.innerWidth;
    if (vw >= 840) return 100;
    const availablePx = Math.max(260, vw - 28);
    const a4WidthPx = 210 * 3.7795275591;
    const rawPct = Math.floor(((availablePx / a4WidthPx) * 100) / 5) * 5;
    return Math.min(100, Math.max(40, rawPct));
  });
  const [focusMode, setFocusMode] = useState(false);
  const [splashVisible, setSplashVisible] = useState(true);
  const [findReplaceOpen, setFindReplaceOpen] = useState(false);
  const [externalFindQuery, setExternalFindQuery] = useState('');
  const [externalQueryToken, setExternalQueryToken] = useState(0);
  const [showPilcrow, setShowPilcrow] = useState(false);
  const [commentsPanelOpen, setCommentsPanelOpen] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [toastExiting, setToastExiting] = useState(false);
  const [syncToken, setSyncToken] = useState(0);
  const [headerFocusToken, setHeaderFocusToken] = useState(0);
  const [footerFocusToken, setFooterFocusToken] = useState(0);
  const [statsOpenToken, setStatsOpenToken] = useState(0);

  // View, Review, Media & Interactive Ruler State
  const [documentViewMode, setDocumentViewMode] = useState<DocumentViewMode>('print');
  const [pageMovement, setPageMovement] = useState<PageMovementMode>('vertical');
  const [splitView, setSplitView] = useState(false);
  const [selectedMediaEl, setSelectedMediaEl] = useState<HTMLElement | null>(null);
  const [externalCropMediaEl, setExternalCropMediaEl] = useState<HTMLElement | null>(null);
  const [contextMenuState, setContextMenuState] = useState<EditorContextMenuState>({
    open: false,
    x: 0,
    y: 0,
    mode: 'text',
    selectedText: '',
    wordUnderCursor: '',
    targetMediaEl: null,
    sectionId: '',
  });
  const [mailMergeFieldMapping, setMailMergeFieldMapping] = useState<MailMergeFieldMapping>({
    nama: 'nama',
    nim: 'nim',
    prodi: 'prodi',
    keterangan: 'keterangan',
  });
  const [markupView, setMarkupView] = useState<MarkupViewMode>('all');
  const [markupFilters, setMarkupFilters] = useState<MarkupFilters>({
    comments: true,
    insertions: true,
    formatting: true,
  });
  const [hideInk, setHideInk] = useState(false);
  const [rulerGuide, setRulerGuide] = useState<RulerGuideState | null>(null);
  const [activeTabType, setActiveTabType] = useState<TabStopAlignment>('left');
  const [activeParagraphIndent, setActiveParagraphIndent] = useState<ActiveParagraphIndent | undefined>(
    undefined
  );
  const [naturalPaperSize, setNaturalPaperSize] = useState<{ width: number; height: number } | null>(
    null
  );

  // Refs
  const mailMergeCsvInputRef = useRef<HTMLInputElement | null>(null);
  const changePictureInputRef = useRef<HTMLInputElement | null>(null);
  const changePictureTargetRef = useRef<HTMLElement | null>(null);
  const insertObjectFileRef = useRef<HTMLInputElement | null>(null);
  const manualEditorRef = useRef<HTMLDivElement | null>(null);
  const focusedSectionIdRef = useRef<string>(activeSectionId);
  const mainScrollRef = useRef<HTMLDivElement | null>(null);
  const paperStackRef = useRef<HTMLDivElement | null>(null);
  const fileImportInputRef = useRef<HTMLInputElement | null>(null);
  const quickSearchInputRef = useRef<HTMLInputElement | null>(null);
  const savedSelectionRangeRef = useRef<Range | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastExiting(false);
    setToastMessage(msg);
  }, []);

  const effectiveColumnRule =
    doc.pageSetup.columnSep !== undefined ? doc.pageSetup.columnSep : appOptions.showColumnRule;

  const handleToggleEditorFocusRing = useCallback(() => {
    setAppOptions((prev) => {
      const nextVal = !prev.showEditorFocusRing;
      const next = { ...prev, showEditorFocusRing: nextVal };
      saveAppOptions(next);
      showToast(t(nextVal ? 'toast.focusRingOn' : 'toast.focusRingOff'));
      return next;
    });
  }, [showToast, t]);

  const handleToggleColumnRule = useCallback(() => {
    const nextVal = !effectiveColumnRule;
    updatePageSetup({ columnSep: nextVal });
    setAppOptions((prev) => {
      const next = { ...prev, showColumnRule: nextVal };
      saveAppOptions(next);
      return next;
    });
    showToast(t(nextVal ? 'toast.columnRuleOn' : 'toast.columnRuleOff'));
  }, [effectiveColumnRule, updatePageSetup, showToast, t]);

  // Derived counters & geometry
  const nextTablePrefix = useMemo(
    () => getNextCaptionPrefix(doc.sections, activeSection.id, 'tabel'),
    [doc.sections, activeSection.id]
  );
  const nextFigurePrefix = useMemo(
    () => getNextCaptionPrefix(doc.sections, activeSection.id, 'gambar'),
    [doc.sections, activeSection.id]
  );
  const nextSequentialTablePrefix = useMemo(
    () => getNextSequentialCaptionPrefix(doc.sections, 'tabel'),
    [doc.sections]
  );
  const nextSequentialFigurePrefix = useMemo(
    () => getNextSequentialCaptionPrefix(doc.sections, 'gambar'),
    [doc.sections]
  );
  const nextEquationNumber = useMemo(
    () => getNextEquationNumber(doc.sections, activeSection.id),
    [doc.sections, activeSection.id]
  );
  const storedDocIds = useMemo(() => storedDocuments.map((d) => d.id), [storedDocuments]);

  // Core Editor & Ribbon Actions Hook
  const actions = useEditorActions({
    doc,
    setDoc,
    resetDocHistory,
    undoHistory,
    redoHistory,
    activeSection,
    activeSectionId,
    setActiveSectionId,
    pageMap,
    tocEntries,
    figures,
    tables,
    docStats,
    totalPages,
    updateMetadata,
    updatePageSetup,
    updateSection,
    commitSurfaceHtml,
    addSection,
    reorderSection,
    deleteSection,
    modals,
    appOptions,
    setAppOptions,
    setThemeMode,
    showRulers,
    setShowRulers,
    setShowPilcrow,
    setActiveTab,
    viewMode,
    setViewMode,
    setTemplatePanelOpen,
    setZoomPercent,
    setFindReplaceOpen,
    setExternalFindQuery,
    setExternalQueryToken,
    setCommentsPanelOpen,
    setSelectedQuote,
    setActiveParagraphIndent,
    selectedMediaEl,
    setSelectedMediaEl,
    setExternalCropMediaEl,
    setSyncToken,
    manualEditorRef,
    focusedSectionIdRef,
    mainScrollRef,
    fileImportInputRef,
    changePictureTargetRef,
    savedSelectionRangeRef,
    showToast,
    nextFigurePrefix,
    storedDocIds,
  });

  // Full MS Word Desktop Keyboard Shortcuts Hook
  useKeyboardShortcuts({
    enabled: !modals.backstageState.open,
    isEditorFocused: () => {
      const el = manualEditorRef.current;
      const sel = window.getSelection();
      if (el && sel?.anchorNode && el.contains(sel.anchorNode)) return true;
      const activeEl = document.activeElement as HTMLElement | null;
      return Boolean(activeEl?.closest('[data-testid="a4-paper-sheet"] [contenteditable="true"]'));
    },
    onSave: () => {
      void actions.handleInstantSave();
    },
    onPrint: actions.handlePrintPdf,
    onOpenFind: () => {
      if (readMode) setReadMode(false);
      setActiveTab('home');
      setFindReplaceOpen(true);
    },
    onOpenReplace: () => {
      if (readMode) setReadMode(false);
      setActiveTab('home');
      setFindReplaceOpen(true);
    },
    onOpenGoTo: () => modals.setGoToModalOpen(true),
    onUndo: actions.handleUndo,
    onRedo: actions.handleRedo,
    onPastePlainText: () => {
      void actions.handlePasteWithMode('plain');
    },
    onExecCommand: actions.handleExecManualCommand,
    onStepFontSize: actions.handleStepFontSize,
    onOpenHyperlink: actions.openHyperlinkDialog,
    onFocusQuickSearch: () => {
      if (focusMode) setFocusMode(false);
      if (readMode) setReadMode(false);
      window.setTimeout(() => quickSearchInputRef.current?.focus(), 20);
    },
    onEscape: () => {
      if (readMode) setReadMode(false);
      if (focusMode) setFocusMode(false);
      if (actions.formatPainterStyle) {
        actions.setFormatPainterStyle(null);
        showToast(t('toast.formatPainterOff'));
      }
      if (findReplaceOpen) setFindReplaceOpen(false);
    },
  });

  // Quick Commands & Context Menu Commands
  const { quickCommands, contextMenuCommands } = useQuickCommands({
    actions,
    modals,
    setActiveTab,
    setReadMode,
    setShowGridlines,
    updatePageSetup,
    showToast,
    depsKey: `${doc.id}-${activeSection.id}-${actions.speechStatus}-${doc.trackChangesEnabled}`,
  });

  // Keep appOptions.uiLanguage synced whenever global UI language changes (e.g. from StatusBar / ReviewTab)
  useEffect(() => {
    setAppOptions((prev) => (prev.uiLanguage === lang ? prev : { ...prev, uiLanguage: lang }));
  }, [lang]);

  // Side effects: Theme, Palette, Options, AutoSave, Ruler Sync, Format Sync, ResizeObserver, Speech cleanup
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('high-contrast-ui', Boolean(appOptions.highContrastUi));
    root.classList.toggle('reduce-motion', Boolean(appOptions.reduceMotion));
    root.classList.toggle('dark-paper-enabled', !appOptions.keepPaperWhiteInDarkMode);
    root.classList.toggle('no-print-bg', !appOptions.printBackgroundColors);
    root.style.fontSize = `${appOptions.uiFontScalePct || 100}%`;
    return () => {
      root.style.fontSize = '';
    };
  }, [appOptions]);

  useEffect(() => {
    if (!appOptions.autoSaveEnabled) return;
    const intervalMs = Math.max(5, appOptions.autoSaveIntervalSec || 30) * 1000;
    const timer = window.setInterval(() => {
      saveDocumentToIndexedDB(doc).catch(() => undefined);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [appOptions.autoSaveEnabled, appOptions.autoSaveIntervalSec, doc]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', themeMode === 'dark');
    window.localStorage.setItem(THEME_STORAGE_KEY, themeMode);
  }, [themeMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-palette', themePalette);
    window.localStorage.setItem(PALETTE_STORAGE_KEY, themePalette);
  }, [themePalette]);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const handleMediaChange = (e: MediaQueryListEvent) => setDrawerOpen(e.matches);
    media.addEventListener('change', handleMediaChange);
    return () => media.removeEventListener('change', handleMediaChange);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    setToastExiting(false);
    const fadeTimer = window.setTimeout(() => setToastExiting(true), 2800);
    const clearTimer = window.setTimeout(() => {
      setToastMessage('');
      setToastExiting(false);
    }, 3000);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(clearTimer);
    };
  }, [toastMessage]);

  useEffect(() => {
    const syncIndentFromCaret = () => {
      const editor = manualEditorRef.current;
      const sel = window.getSelection();
      if (!editor || !sel || !sel.anchorNode || !editor.contains(sel.anchorNode)) return;
      const node =
        sel.anchorNode.nodeType === Node.ELEMENT_NODE
          ? (sel.anchorNode as HTMLElement)
          : sel.anchorNode.parentElement;
      const p = node?.closest('p, li, blockquote') as HTMLElement | null;
      if (!p || !editor.contains(p)) return;
      const cs = window.getComputedStyle(p);
      const pxPerCm = 37.795275591;
      setActiveParagraphIndent({
        leftCm: Math.round(((parseFloat(cs.marginLeft) || 0) / pxPerCm) * 100) / 100,
        rightCm: Math.round(((parseFloat(cs.marginRight) || 0) / pxPerCm) * 100) / 100,
        firstLineDeltaCm: Math.round(((parseFloat(cs.textIndent) || 0) / pxPerCm) * 100) / 100,
      });
    };
    document.addEventListener('selectionchange', syncIndentFromCaret);
    document.addEventListener('selectionchange', actions.refreshActiveFormats);
    return () => {
      document.removeEventListener('selectionchange', syncIndentFromCaret);
      document.removeEventListener('selectionchange', actions.refreshActiveFormats);
    };
  }, [actions.refreshActiveFormats]);

  useEffect(() => {
    setActiveParagraphIndent(undefined);
  }, [
    doc.pageSetup.paragraphIndentLeftCm,
    doc.pageSetup.paragraphIndentRightCm,
    doc.pageSetup.paragraphFirstLineIndentCm,
    doc.pageSetup.paragraphHangingIndentCm,
    activeSectionId,
  ]);

  useEffect(() => {
    const el = paperStackRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateSize = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w > 0 && h > 0) {
        setNaturalPaperSize((prev) =>
          prev && Math.abs(prev.width - w) < 1 && Math.abs(prev.height - h) < 1
            ? prev
            : { width: w, height: h }
        );
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewMode, pageMovement, activeSectionId, showRulers, doc.pageSetup.paperSize, doc.pageSetup.orientation]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      actions.setSpeechStatus('idle');
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSectionId]);

  const editorMode: EditorMode = 'manual';
  const activePageInfo = pageMap[activeSection.id];
  const scaleFactor = zoomPercent / 100;
  const activeAccentHex =
    DOC_ACCENT_HEX[doc.pageSetup.docAccentColor || 'ocean']?.primary || '#0B57D0';
  const hideChrome = focusMode || readMode;

  const cycleRulerTabType = () =>
    setActiveTabType((prev) => (prev === 'left' ? 'center' : prev === 'center' ? 'right' : 'left'));

  const handleOpenSurfaceContextMenu = (payload: SurfaceContextMenuPayload) => {
    if (!appOptions.showMiniToolbar && payload.mode === 'text') return;
    setContextMenuState({ open: true, ...payload });
  };

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(max-width: 767px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(max-width: 767px)');
    const handleChange = (e: MediaQueryListEvent) => setIsMobileViewport(e.matches);
    setIsMobileViewport(mql.matches);
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', handleChange);
      return () => mql.removeEventListener('change', handleChange);
    }
    mql.addListener(handleChange);
    return () => mql.removeListener(handleChange);
  }, []);

  const handleHeaderTextChange = (val: string) =>
    setDoc((prev) => ({ ...prev, headerText: val, updatedAt: new Date().toISOString() }));

  const handleFooterTextChange = (val: string) =>
    setDoc((prev) => ({ ...prev, footerText: val, updatedAt: new Date().toISOString() }));

  if (isMobileViewport) {
    return <MobileUnsupportedScreen />;
  }

  return (
    <div
      className="h-dvh flex flex-col awandocs-canvas overflow-hidden"
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
        }
      }}
      onDrop={(e) => {
        const droppedFile = e.dataTransfer?.files?.[0];
        if (!droppedFile) return;
        if (/\.(docx|doc|pdf|txt|md|markdown|json|awandocs)$/i.test(droppedFile.name)) {
          e.preventDefault();
          void actions.handleImportDroppedFile(droppedFile);
        }
      }}
    >
      {/* Architectural Drafting Paper Opening Splash Screen */}
      {splashVisible && (
        <SplashScreen
          onComplete={() => {
            setSplashVisible(false);
            if (!isBetaNoticeDismissed()) {
              modals.setBetaReleaseModalOpen(true);
            }
          }}
        />
      )}
      {/* Live conversion / import loading indicator */}
      {actions.isImporting && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-12 left-1/2 -translate-x-1/2 z-[80] px-4 py-2 rounded-full bg-[var(--m3-inverse-surface,#1E293B)] text-[var(--m3-inverse-on-surface,#F8FAFC)] text-xs font-semibold shadow-lg flex items-center gap-2.5"
        >
          <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
          <span>{t('app.convertingLocally')}</span>
        </div>
      )}
      {/* Hidden File Inputs */}
      <input
        ref={fileImportInputRef}
        type="file"
        accept=".docx,.doc,.pdf,.md,.markdown,.txt,.json,.awandocs"
        aria-label={t('app.inputImportAria')}
        onChange={actions.handleImportFileChange}
        className="sr-only"
      />
      <input
        ref={changePictureInputRef}
        type="file"
        accept="image/*"
        aria-label={t('app.inputChangePicAria')}
        onChange={actions.handleChangePictureFile}
        className="sr-only"
      />
      <input
        ref={insertObjectFileRef}
        type="file"
        accept=".txt,.md,.docx,.doc,.pdf"
        aria-label={t('app.inputInsertFileAria')}
        onChange={actions.handleInsertObjectFileChange}
        className="sr-only"
      />
      <input
        ref={mailMergeCsvInputRef}
        type="file"
        accept=".csv,.json,.txt"
        aria-label={t('app.inputMailMergeCsvAria')}
        onChange={actions.handleImportMailMergeCsvChange}
        className="sr-only"
      />

      {/* Slim Read Mode Header Bar */}
      {readMode && (
        <div className="no-print shrink-0 h-11 px-4 bg-[var(--m3-surface-container)] border-b border-[var(--m3-outline-variant)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--m3-on-surface)] min-w-0">
            <BookOpen className="w-4 h-4 text-[var(--m3-primary)] shrink-0" />
            <span className="truncate">{t('app.readModeTitle', { title: doc.metadata.projectTitle })}</span>
            <span className="text-[var(--m3-on-surface-variant)] hidden sm:inline">
              ({activeSection.title})
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode((v) => (v === 'single' ? 'all' : 'single'))}
              className="m3-tactile h-7 px-3 rounded-full bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] text-xs font-semibold text-[var(--m3-on-surface)] cursor-pointer"
            >
              {viewMode === 'single' ? t('app.viewAllPages') : t('app.viewSingleSection')}
            </button>
            <button
              type="button"
              onClick={() => setReadMode(false)}
              className="m3-tactile h-7 px-3.5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              {t('app.exitReadMode')}
            </button>
          </div>
        </div>
      )}

      {/* Top App Bar & Microsoft Word Desktop Ribbon */}
      <div
        aria-hidden={hideChrome}
        className={`no-print shrink-0 transition-all duration-200 ease-out ${
          hideChrome
            ? 'max-h-0 opacity-0 overflow-hidden pointer-events-none'
            : 'max-h-[260px] opacity-100 overflow-visible'
        }`}
      >
        <TopAppBar
          projectTitle={doc.metadata.projectTitle}
          onProjectTitleChange={(projectTitle) => updateMetadata({ projectTitle })}
          drawerOpen={drawerOpen}
          onToggleDrawer={() => setDrawerOpen((prev) => !prev)}
          disabledUndoRedo={false}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={actions.handleUndo}
          onRedo={actions.handleRedo}
          saveStatusText={isSaving ? t('save.saving') : lastSavedLabel}
          isSaving={isSaving}
          isExporting={actions.isExporting}
          themeMode={themeMode}
          onChangeThemeMode={setThemeMode}
          themePalette={themePalette}
          onChangeThemePalette={setThemePalette}
          onExportDocx={actions.handleExportDocx}
          onPrintPdf={actions.handlePrintPdf}
          onExportMarkdown={actions.handleExportMarkdown}
          onCopyPlainText={actions.handleCopyPlainText}
          quickCommands={quickCommands}
          onQuickFindText={actions.handleQuickFindText}
          quickSearchInputRef={quickSearchInputRef}
          hideSearchBox={appOptions.hideSearchBox}
          qatButtons={appOptions.qatButtons}
          onQuickSaveLocal={() => {
            void actions.handleInstantSave();
          }}
          onQuickNewDoc={() => actions.handleSelectGalleryTemplate('kosong')}
        />

        <WordRibbon
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          disabledFormatting={false}
          pageSetup={doc.pageSetup}
          citationStyle={doc.citationStyle}
          onChangeCitationStyle={(style) => {
            setDoc((prev) => ({ ...prev, citationStyle: style, updatedAt: new Date().toISOString() }));
            showToast(t('toast.citationStyleChanged', { style: style === 'APA' ? 'APA 7th' : 'IEEE' }));
          }}
          viewMode={viewMode}
          onChangeViewMode={setViewMode}
          readMode={readMode}
          onToggleReadMode={() => setReadMode((r) => !r)}
          focusMode={focusMode}
          onToggleFocusMode={() => setFocusMode((f) => !f)}
          showRulers={showRulers}
          onToggleRulers={() => setShowRulers((r) => !r)}
          showGridlines={showGridlines}
          onToggleGridlines={() => setShowGridlines((g) => !g)}
          showEditorFocusRing={appOptions.showEditorFocusRing}
          onToggleEditorFocusRing={handleToggleEditorFocusRing}
          showColumnRule={effectiveColumnRule}
          onToggleColumnRule={handleToggleColumnRule}
          drawerOpen={drawerOpen}
          onToggleDrawer={() => setDrawerOpen((d) => !d)}
          onZoomReset100={() => {
            setZoomPercent(100);
            showToast(t('toast.zoomReset100'));
          }}
          onZoomPageWidth={actions.handleZoomPageWidth}
          templatePanelOpen={templatePanelOpen}
          onToggleTemplatePanel={() => setTemplatePanelOpen((open) => !open)}
          onOpenTemplates={() => modals.setTemplateModalOpen(true)}
          onJumpToSectionKind={actions.handleJumpToSectionKind}
          isImporting={actions.isImporting}
          isExporting={actions.isExporting}
          onNewBlankDocument={actions.handleNewBlankDocument}
          onTriggerImportFile={actions.handleTriggerImportFile}
          onSaveProjectJson={actions.handleSaveProjectJson}
          onExportDocx={actions.handleExportDocx}
          onPrintPdf={actions.handlePrintPdf}
          onExportMarkdown={actions.handleExportMarkdown}
          onCopyPlainText={actions.handleCopyPlainText}
          activeFormats={actions.activeFormats}
          formatPainterActive={Boolean(actions.formatPainterStyle)}
          formatPainterLocked={Boolean(actions.formatPainterStyle?.locked)}
          onToggleFormatPainter={actions.handleToggleFormatPainter}
          onLockFormatPainter={actions.handleLockFormatPainter}
          onClipboardPaste={actions.handleClipboardPaste}
          onClipboardCut={actions.handleClipboardCut}
          onClipboardCopy={actions.handleClipboardCopy}
          onExecCommand={actions.handleExecManualCommand}
          onApplyVisualStyle={actions.handleApplyVisualStyle}
          activeVisualStyle={actions.activeVisualStyle}
          onChangeFontFamily={actions.handleApplyFontFamily}
          onChangeFontSize={actions.handleApplyFontSize}
          onStepFontSize={actions.handleStepFontSize}
          onTransformCase={actions.handleTransformCase}
          onChangeLineSpacing={(val) => updatePageSetup({ defaultLineSpacing: val })}
          onInsertMultilevelList={actions.handleInsertMultilevelList}
          onToggleFirstLineIndent={actions.handleToggleFirstLineIndent}
          onApplyParagraphShading={actions.handleApplyParagraphShading}
          onApplyParagraphBorder={actions.handleApplyParagraphBorder}
          onSortText={actions.handleSortText}
          showPilcrow={showPilcrow}
          onTogglePilcrow={() => setShowPilcrow((p) => !p)}
          onClearFormatting={actions.handleClearFormatting}
          onToggleFindReplace={() => setFindReplaceOpen((o) => !o)}
          onSelectAllEditor={actions.handleSelectAllEditor}
          onInsertPageBreak={() => actions.handleInsertBreak('page')}
          onInsertBreak={actions.handleInsertBreak}
          onInsertBlankPage={actions.handleInsertBlankPage}
          onQuickInsertTable={actions.handleQuickInsertTable}
          onOpenInsertTable={() => modals.setTableModalOpen(true)}
          onOpenInsertImage={() => modals.setImageModalOpen(true)}
          onInsertShape={actions.handleInsertShape}
          onOpenDrawingCanvas={() =>
            modals.setDrawingCanvasModalState({ open: true, initialConfig: null, onApplyEdit: null })
          }
          onOpenFreeformDraw={() => modals.setFreeformModalOpen(true)}
          onOpenInsertIcon={() => modals.setVectorIconModalOpen(true)}
          onOpenInsertSmartArt={() =>
            modals.setSmartArtModalState({ open: true, initialConfig: null, onApplyEdit: null })
          }
          onOpenInsertChart={() =>
            modals.setChartModalState({ open: true, initialConfig: null, onApplyEdit: null })
          }
          onOpenInsertVideo={() => modals.setOnlineVideoModalOpen(true)}
          onInsertTextBox={actions.handleInsertTextBox}
          onInsertQuickPart={actions.handleInsertQuickPart}
          onInsertWordArt={actions.handleInsertWordArt}
          onToggleDropCap={actions.handleToggleDropCap}
          onOpenSignatureLine={() => modals.setSignatureLineModalOpen(true)}
          onOpenESignature={() => modals.setESignatureModalOpen(true)}
          onOpenInsertHyperlink={actions.openHyperlinkDialog}
          onOpenInsertBookmark={() => modals.setBookmarkModalOpen(true)}
          onOpenCrossReference={() => modals.setCrossRefModalOpen(true)}
          onOpenInsertEquation={() => modals.setEquationModalOpen(true)}
          onInsertFootnote={actions.handleInsertFootnote}
          onInsertEndnote={actions.handleInsertEndnote}
          onOpenInsertCitation={() => modals.setCitationModalOpen(true)}
          onOpenInsertCaption={() => modals.setCaptionModalOpen(true)}
          onInsertSymbol={actions.handleInsertSymbol}
          onInsertCurrentDate={actions.handleInsertCurrentDate}
          onFocusHeader={() => setHeaderFocusToken((t) => t + 1)}
          onFocusFooter={() => setFooterFocusToken((t) => t + 1)}
          onApplyStyleSet={actions.handleApplyStyleSet}
          onUpdatePageSetup={(patch) => {
            updatePageSetup(patch);
            if (patch.columnSep !== undefined) {
              setAppOptions((prev) => {
                const next = { ...prev, showColumnRule: Boolean(patch.columnSep) };
                saveAppOptions(next);
                return next;
              });
            }
            showToast(t('toast.pageLayoutUpdated'));
          }}
          onOpenPageSetupModal={() => modals.setPageSetupModalOpen(true)}
          onRefreshAutoIndexes={actions.handleRefreshAutoIndexes}
          mailMergeCount={actions.mailMergeRecipients.length}
          mailMergeIndex={actions.safeMailMergeIndex}
          mailMergePreview={actions.mailMergePreview}
          onOpenMailMergeModal={() => modals.setMailMergeModalOpen(true)}
          onInsertMailMergeField={actions.handleInsertMailMergeField}
          onToggleMailMergePreview={() => {
            actions.setMailMergePreview((p) => {
              const next = !p;
              showToast(
                next
                  ? t('toast.mailMergePreviewOn', { name: actions.mailMergeRecipients[actions.safeMailMergeIndex]?.nama || '' })
                  : t('toast.mailMergePreviewOff')
              );
              return next;
            });
          }}
          onNavigateMailMerge={actions.handleNavigateMailMerge}
          onPrintAllMailMerge={actions.handlePrintAllMailMerge}
          onOpenSpellCheck={() => modals.setSpellCheckModalOpen(true)}
          speechStatus={actions.speechStatus}
          onToggleReadAloud={actions.handleToggleReadAloud}
          onStopReadAloud={actions.handleStopReadAloud}
          commentsPanelOpen={commentsPanelOpen}
          openCommentCount={openCommentCount}
          onToggleCommentsPanel={() => setCommentsPanelOpen((o) => !o)}
          onOpenNewComment={() => {
            const sel = window.getSelection();
            if (sel && !sel.isCollapsed && manualEditorRef.current?.contains(sel.anchorNode)) {
              setSelectedQuote(sel.toString().slice(0, 180));
            }
            setCommentsPanelOpen(true);
          }}
          onNavigateComment={actions.handleNavigateComment}
          trackChangesEnabled={Boolean(doc.trackChangesEnabled)}
          onToggleTrackChanges={actions.handleToggleTrackChanges}
          onMarkTrackedDeletion={actions.handleMarkTrackedDeletion}
          onNavigateTrackedChange={actions.handleNavigateTrackedChange}
          onAcceptCurrentChange={actions.handleAcceptCurrentChange}
          onRejectCurrentChange={actions.handleRejectCurrentChange}
          onAcceptAllTrackedChanges={actions.handleAcceptAllTrackedChanges}
          onRejectAllTrackedChanges={actions.handleRejectAllTrackedChanges}
          onShowStatsSummary={() => setStatsOpenToken((t) => t + 1)}
          onOpenHelp={(tab) => {
            const mappedView = tab === 'guide' ? 'tour' : tab;
            modals.setHelpCenterModal({ open: true, view: mappedView });
          }}
          onOpenBetaReleaseNotes={() => modals.setBetaReleaseModalOpen(true)}
          onPasteWithMode={actions.handlePasteWithMode}
          onApplyUnderlineStyle={actions.handleApplyUnderlineStyle}
          onApplyTextEffect={actions.handleApplyTextEffect}
          onApplyBulletStyle={actions.handleApplyBulletStyle}
          onInsertNumberingStyle={actions.handleInsertNumberingStyle}
          onSetNumberingValue={actions.handleSetNumberingValue}
          onApplyMultilevelStyle={actions.handleApplyMultilevelStyle}
          onToggleParagraphSpace={actions.handleToggleParagraphSpace}
          onSelectObjects={() => {
            modals.setSelectionPaneOpen(true);
            showToast(t('toast.selectionPaneOpened'));
          }}
          onOpenAcademicTools={() => modals.setAcademicToolsOpen(true)}
          onOpenFontModal={() => modals.setFontModalOpen(true)}
          onApplyCoverPreset={actions.handleApplyCoverPreset}
          onOpenIsometricAssets={() => modals.setIsometricAssetsOpen(true)}
          onCaptureScreenshot={actions.handleCaptureScreenshot}
          onInsertTextFromFile={() => insertObjectFileRef.current?.click()}
          onSaveDesignDefault={() => {
            window.localStorage.setItem('awandocs_design_defaults_v1', JSON.stringify(doc.pageSetup));
            showToast(t('toast.designSavedDefault'));
          }}
          onArrangeMedia={actions.handleArrangeMedia}
          selectionPaneOpen={modals.selectionPaneOpen}
          onToggleSelectionPane={() => modals.setSelectionPaneOpen((o) => !o)}
          onAddTextTocLevel={(lvl) => {
            if (lvl === 0) actions.handleApplyVisualStyle('normal');
            else if (lvl === 1) actions.handleApplyVisualStyle('h1');
            else if (lvl === 2) actions.handleApplyVisualStyle('h2');
            else actions.handleApplyVisualStyle('h3');
            showToast(lvl === 0 ? t('toast.tocLevelRemoved') : t('toast.tocLevelSet', { level: lvl }));
          }}
          onNextFootnote={() => actions.handleNavigateFootnote('next-fn')}
          onOpenManageSources={() => modals.setManageSourcesOpen(true)}
          onOpenIndexGlossary={() => modals.setIndexGlossaryOpen(true)}
          onOpenEnvelopeLabel={(mode) => modals.setEnvelopeLabelModal({ open: true, mode })}
          onInsertAddressBlock={() =>
            actions.handleInsertHtmlBlock(
              `<p class="no-indent">Kepada Yth.<br/><strong>{{Nama}}</strong><br/>NIM. {{NIM}}<br/>Program Studi {{Prodi}}</p>`,
              t('toast.addressBlockInserted')
            )
          }
          onInsertGreetingLine={() =>
            actions.handleInsertHtmlBlock(
              `<p class="no-indent">Dengan hormat, Saudara/i <strong>{{Nama}}</strong>,</p>`,
              t('toast.greetingLineInserted')
            )
          }
          onHighlightMergeFields={actions.handleToggleHighlightMergeFields}
          onCheckMailMergeErrors={() => {
            const unknown = (activeSection.contentHtml.match(/\{\{([^}]+)\}\}/g) || []).filter(
              (tag) => !['{{Nama}}', '{{NIM}}', '{{Prodi}}', '{{Keterangan}}'].includes(tag)
            );
            showToast(
              unknown.length === 0
                ? t('toast.mailMergeNoErrors')
                : t('toast.mailMergeUnknownFields', { fields: unknown.join(', ') })
            );
          }}
          onOpenThesaurus={() => {
            const word = window.getSelection()?.toString().trim() || 'analisis';
            modals.setThesaurusModalState({ open: true, word });
          }}
          onOpenTranslate={() => {
            const text = window.getSelection()?.toString().trim() || '';
            modals.setTranslateModalState({ open: true, text });
          }}
          restrictEditing={Boolean(doc.restrictEditing)}
          onToggleRestrictEditing={() => modals.setProtectModalOpen(true)}
          onApplyDocumentTheme={actions.handleApplyDocumentTheme}
          onResetDocumentTheme={actions.handleResetDocumentTheme}
          onResetStyleSet={actions.handleResetStyleSet}
          onOpenPageBordersModal={() => modals.setPageBordersModalOpen(true)}
          onOpenParagraphModal={() => modals.setParagraphModalOpen(true)}
          onApplyTocPreset={actions.handleApplyTocPreset}
          onRemoveToc={actions.handleRemoveToc}
          onNavigateFootnote={actions.handleNavigateFootnote}
          onShowNotes={actions.handleShowNotes}
          onOpenBibTexImport={() => modals.setBibTexImportOpen(true)}
          onMarkIndexEntry={actions.handleMarkIndexEntry}
          onInsertIndexBlock={actions.handleInsertIndexBlock}
          onOpenTableOfAuthorities={() => modals.setToaModalState({ open: true, initialText: '' })}
          onMarkAuthorityCitation={actions.handleMarkAuthorityCitation}
          mailMergeDocType={actions.mailMergeDocType}
          onSelectMailMergeDocType={actions.handleSelectMailMergeDocType}
          onImportMailMergeCsv={() => mailMergeCsvInputRef.current?.click()}
          highlightMergeFields={actions.highlightMergeFields}
          onOpenMatchFields={() => modals.setMatchFieldsModalOpen(true)}
          onUpdateAllLabels={actions.handleUpdateAllLabels}
          onOpenFindRecipient={() => modals.setFindRecipientModalOpen(true)}
          onJumpMailMergeIndex={(idx) => {
            actions.setMailMergeIndex(idx);
            actions.setMailMergePreview(true);
          }}
          onGenerateAllMailMergePages={actions.handleGenerateAllMailMergePages}
          onExportMailMergeDocx={actions.handleExportMailMergeDocx}
          readAloudRate={actions.readAloudRate}
          onChangeReadAloudRate={(rate) => {
            actions.setReadAloudRate(rate);
            showToast(t('toast.readAloudRateSet', { rate }));
          }}
          onOpenAccessibilityCheck={() => modals.setAccessibilityModalOpen(true)}
          proofingLanguage={doc.proofingLanguage || 'id'}
          onChangeProofingLanguage={(nextProofLang) => {
            setDoc((prev) => ({ ...prev, proofingLanguage: nextProofLang, updatedAt: new Date().toISOString() }));
            showToast(t('toast.proofingLanguageChanged', { lang: nextProofLang === 'en' ? 'English' : 'Bahasa Indonesia' }));
          }}
          onDeleteActiveComment={actions.handleDeleteActiveComment}
          markupView={markupView}
          onChangeMarkupView={(mode) => {
            setMarkupView(mode);
            showToast(t('toast.markupViewChanged', { mode: mode.toUpperCase() }));
          }}
          markupFilters={markupFilters}
          onToggleMarkupFilter={(key) => setMarkupFilters((prev) => ({ ...prev, [key]: !prev[key] }))}
          reviewingPaneOpen={modals.reviewingPaneOpen}
          onToggleReviewingPane={() => {
            modals.setReviewingPaneOpen((v) => !v);
            if (!modals.reviewingPaneOpen) setCommentsPanelOpen(false);
          }}
          onOpenCompareModal={() => modals.setCompareModalOpen(true)}
          onOpenProtectModal={() => modals.setProtectModalOpen(true)}
          hideInk={hideInk}
          onToggleHideInk={() => {
            setHideInk((v) => {
              showToast(!v ? t('toast.inkHidden') : t('toast.inkShown'));
              return !v;
            });
          }}
          onOpenFileBackstage={() => modals.setBackstageState({ open: true, section: 'home' })}
          visibleRibbonTabs={appOptions.visibleRibbonTabs}
          autoCollapseRibbon={appOptions.autoCollapseRibbon}
          documentViewMode={documentViewMode}
          onChangeDocumentViewMode={(m) => {
            setDocumentViewMode(m);
            showToast(t('toast.viewModeChanged', { mode: m.toUpperCase() }));
          }}
          pageMovement={pageMovement}
          onChangePageMovement={(m) => {
            setPageMovement(m);
            showToast(m === 'side-by-side' ? t('toast.pageMoveSideBySide') : t('toast.pageMoveVertical'));
          }}
          onOpenImmersiveReader={() => modals.setImmersiveReaderOpen(true)}
          onOpenZoomModal={() => modals.setZoomModalOpen(true)}
          onZoomOnePage={() => {
            setViewMode('single');
            setZoomPercent(75);
            showToast(t('toast.zoomOnePage'));
          }}
          onZoomMultiplePages={() => {
            setViewMode('all');
            setPageMovement('side-by-side');
            setZoomPercent(60);
            showToast(t('toast.zoomMultiplePages'));
          }}
          splitView={splitView}
          onToggleSplitView={() => {
            setSplitView((v) => {
              showToast(!v ? t('toast.splitScreenOn') : t('toast.splitScreenOff'));
              return !v;
            });
          }}
          onOpenNewWindow={() => {
            window.open(window.location.href, '_blank', 'noopener');
            showToast(t('toast.newWindowOpened'));
          }}
          onOpenMacros={() => modals.setMacrosModalOpen(true)}
          onOpenDocProperties={() => modals.setDocPropertiesOpen(true)}
          onOpenRecentDocuments={() => modals.setBackstageState({ open: true, section: 'open' })}
          savedDocCount={storedDocuments.length || 1}
          onOpenFeedback={() => modals.setHelpCenterModal({ open: true, view: 'bug-report' })}
          onOpenAbout={() => modals.setHelpCenterModal({ open: true, view: 'about' })}
        />
      </div>

      {/* Main Workspace: Docked Left Drawer + Center Paper Canvas + Right Review Panels */}
      <div className="no-print flex-1 flex min-h-0 overflow-hidden">
        <div
          aria-hidden={hideChrome}
          className={`no-print flex shrink-0 transition-all duration-200 ease-out ${
            hideChrome || !drawerOpen
              ? 'lg:w-0 opacity-0 overflow-hidden pointer-events-none'
              : 'lg:w-[288px] opacity-100'
          }`}
        >
          <StructureDrawer
            open={drawerOpen && !hideChrome}
            onCloseMobile={() => {
              if (window.innerWidth < 1024) setDrawerOpen(false);
            }}
            sections={doc.sections}
            activeSectionId={activeSection.id}
            pageMap={pageMap}
            progress={progress}
            onSelectSection={actions.handleSelectSection}
            onRenameSection={actions.handleRenameSection}
            onOpenAddModal={() => modals.setAddModalOpen(true)}
            onReorderSection={actions.handleReorderSection}
            onDeleteSection={actions.handleDeleteSection}
          />
        </div>

        <main
          ref={mainScrollRef}
          className="relative z-0 flex-1 overflow-y-auto overflow-x-auto px-4 sm:px-8 pt-4 pb-12"
        >
          {/* Toggleable Metadata Form */}
          {!hideChrome && templatePanelOpen && viewMode === 'single' && (
            <TemplateFormCard
              section={activeSection}
              metadata={doc.metadata}
              bibliography={doc.bibliography}
              citationStyle={doc.citationStyle}
              onChangeCitationStyle={(style) =>
                setDoc((prev) => ({ ...prev, citationStyle: style, updatedAt: new Date().toISOString() }))
              }
              tocCount={tocEntries.length}
              figureCount={figures.length}
              tableCount={tables.length}
              collapsed={false}
              onToggleCollapsed={() => setTemplatePanelOpen(false)}
              onUpdateMetadata={updateMetadata}
              onUpdateSection={updateSection}
              onResetManualOverride={actions.handleResetManualOverride}
              onEnableManualBibliography={actions.handleEnableManualBibliography}
              onAddBibliography={actions.handleAddBibliography}
              onRemoveBibliography={actions.handleRemoveBibliography}
              onOpenInsertTable={() => modals.setTableModalOpen(true)}
              onOpenInsertImage={() => modals.setImageModalOpen(true)}
              onOpenInsertEquation={() => modals.setEquationModalOpen(true)}
              onOpenInsertCitation={() => modals.setCitationModalOpen(true)}
              onSwitchToManual={() => {
                setTemplatePanelOpen(false);
                setActiveTab('home');
              }}
            />
          )}

          {/* Mail Merge Preview Banner */}
          {!hideChrome && actions.mailMergePreview && actions.activeMailMergeRecipient && (
            <div className="w-full max-w-[210mm] mx-auto mb-2.5 h-9 rounded-xl bg-[var(--m3-secondary-container)] px-3 text-[11.5px] text-[var(--m3-on-secondary-container)] flex items-center justify-between gap-2">
              <span className="truncate flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 shrink-0" />
                {t('app.mailMergeBanner', {
                  current: actions.safeMailMergeIndex + 1,
                  total: actions.mailMergeRecipients.length,
                })}{' '}
                <strong>{actions.activeMailMergeRecipient.nama}</strong> ({actions.activeMailMergeRecipient.nim})
              </span>
              <button
                type="button"
                onClick={() => actions.setMailMergePreview(false)}
                className="m3-tactile h-6 px-2.5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-[11px] font-semibold cursor-pointer shrink-0 whitespace-nowrap"
              >
                {t('app.mailMergeOffBtn')}
              </button>
            </div>
          )}

          {/* Find & Replace Bar */}
          {!hideChrome && (
            <FindReplaceBar
              open={findReplaceOpen}
              currentHtml={activeSection.contentHtml}
              externalFindQuery={externalFindQuery}
              externalQueryToken={externalQueryToken}
              onClose={() => setFindReplaceOpen(false)}
              onReplaceOne={actions.handleReplaceOne}
              onReplaceAll={actions.handleReplaceAll}
            />
          )}

          {/* Paper Canvas + Calibrated Horizontal & Vertical Rulers */}
          <div className="w-fit min-w-full flex justify-center">
            <div
              data-testid="paper-zoom-sizer"
              style={
                naturalPaperSize && scaleFactor !== 1
                  ? {
                      width: `${Math.ceil(naturalPaperSize.width * scaleFactor)}px`,
                      height: `${Math.ceil(naturalPaperSize.height * scaleFactor)}px`,
                    }
                  : undefined
              }
              className="relative shrink-0"
            >
              <div
                ref={paperStackRef}
                style={{
                  transform: scaleFactor === 1 ? undefined : `scale(${scaleFactor})`,
                  transformOrigin: 'top left',
                }}
                className="w-fit transition-transform duration-150 ease-out"
              >
                {/* Top Ruler Row: Calibrated Tab-Stop Selector Corner (matches VerticalRuler w-5 sm:w-6) + Horizontal Ruler */}
                {showRulers && !readMode && (
                  <div className="flex items-center mb-2">
                    <button
                      type="button"
                      onClick={cycleRulerTabType}
                      onDoubleClick={() => modals.setPageSetupModalOpen(true)}
                      title={
                        activeTabType === 'center'
                          ? t('app.tabStopCenterTitle', { unit: appOptions.measurementUnit })
                          : activeTabType === 'right'
                            ? t('app.tabStopRightTitle', { unit: appOptions.measurementUnit })
                            : t('app.tabStopLeftTitle', { unit: appOptions.measurementUnit })
                      }
                      aria-label={t('app.tabStopAria', { type: activeTabType })}
                      className="no-print w-5 sm:w-6 h-7 mr-1 sm:mr-2 box-border shrink-0 rounded-sm bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] flex items-center justify-center text-xs font-mono font-bold text-[var(--m3-primary)] hover:border-[var(--m3-primary)] cursor-pointer"
                    >
                      {activeTabType === 'center' ? '⊥' : activeTabType === 'right' ? '┘' : '∟'}
                    </button>
                    <HorizontalRuler
                      pageSetup={doc.pageSetup}
                      activeIndent={activeParagraphIndent}
                      measurementUnit={appOptions.measurementUnit}
                      activeTabType={activeTabType}
                      onChangeMargin={actions.handleRulerChangeMargin}
                      onChangeIndent={actions.handleRulerChangeIndent}
                      onChangeTabStops={actions.handleRulerChangeTabStops}
                      onGuideChange={setRulerGuide}
                      onOpenPageSetup={() => modals.setPageSetupModalOpen(true)}
                    />
                  </div>
                )}

                {viewMode === 'single' ? (
                  <div className="flex items-start">
                    {showRulers && !readMode && (
                      <VerticalRuler
                        pageSetup={doc.pageSetup}
                        measurementUnit={appOptions.measurementUnit}
                        onChangeMargin={actions.handleRulerChangeMargin}
                        onGuideChange={setRulerGuide}
                        onOpenPageSetup={() => modals.setPageSetupModalOpen(true)}
                      />
                    )}
                    <div className="relative">
                      {rulerGuide && (
                        <div
                          aria-hidden="true"
                          className="no-print pointer-events-none absolute inset-0 z-20 overflow-visible"
                        >
                          {rulerGuide.axis === 'vertical' ? (
                            <div
                              style={{ left: `${rulerGuide.positionMm}mm` }}
                              className="absolute inset-y-0 border-l border-dashed border-[var(--m3-primary)]"
                            >
                              <div className="sticky top-2 -translate-x-1/2 mt-1 w-max px-2 py-0.5 rounded-md bg-[var(--m3-on-surface)] text-[var(--m3-surface)] text-[10px] font-mono font-bold shadow-md whitespace-nowrap">
                                {rulerGuide.title}: {rulerGuide.label}
                              </div>
                            </div>
                          ) : (
                            <div
                              style={{ top: `${rulerGuide.positionMm}mm` }}
                              className="absolute inset-x-0 border-t border-dashed border-[var(--m3-primary)]"
                            >
                              <div className="ml-2 -translate-y-1/2 w-max px-2 py-0.5 rounded-md bg-[var(--m3-on-surface)] text-[var(--m3-surface)] text-[10px] font-mono font-bold shadow-md whitespace-nowrap">
                                {rulerGuide.title}: {rulerGuide.label}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                      {(() => {
                        const visualGroups = groupSectionsIntoVisualSheets(
                          doc.sections,
                          doc.pageSetup.orientation || 'portrait'
                        );
                        const activeGroup =
                          visualGroups.find(
                            (g) =>
                              g.primary.id === activeSection.id ||
                              g.continuations.some((c) => c.id === activeSection.id)
                          ) || { primary: activeSection, continuations: [] };
                        return (
                      <A4SingleSheet
                        doc={doc}
                        section={activeGroup.primary}
                        continuationSections={activeGroup.continuations}
                        pageMap={pageMap}
                        tocEntries={tocEntries}
                        figures={figures}
                        tables={tables}
                        editorMode={editorMode}
                        syncToken={syncToken}
                        headerFocusToken={headerFocusToken}
                        footerFocusToken={footerFocusToken}
                        showPilcrow={showPilcrow}
                        showGridlines={showGridlines && !readMode}
                        showCropMarks={appOptions.showCropMarks}
                        showWhitespaceMarks={appOptions.showWhitespaceMarks}
                        showEditorFocusRing={appOptions.showEditorFocusRing}
                        showColumnRule={appOptions.showColumnRule}
                        spellCheck={appOptions.spellCheckAsYouType}
                        readMode={readMode}
                        documentViewMode={documentViewMode}
                        markupView={markupView}
                        markupFilters={markupFilters}
                        hideInk={hideInk}
                        highlightMergeFields={actions.highlightMergeFields}
                        formatPainterActive={Boolean(actions.formatPainterStyle)}
                        mailMergeRecipient={actions.activeMailMergeRecipient}
                        manualEditorRef={manualEditorRef}
                        externalCropMediaEl={externalCropMediaEl}
                        onClearExternalCrop={() => setExternalCropMediaEl(null)}
                        onSelectedMediaChange={setSelectedMediaEl}
                        onOpenFormatPicture={(el) => {
                          setSelectedMediaEl(el);
                          modals.setFormatPictureTab('border');
                          modals.setFormatPicturePanelOpen(true);
                        }}
                        onOpenContextMenu={handleOpenSurfaceContextMenu}
                        onChangeHtml={commitSurfaceHtml}
                        onChangeAutoSectionHtml={commitSurfaceHtml}
                        onRenameSection={actions.handleRenameSection}
                        onUpdateMetadata={updateMetadata}
                        onUpdatePageSetup={(patch) => {
                          updatePageSetup(patch);
                          showToast(t('toast.headerFooterUpdated'));
                        }}
                        onUndo={actions.handleUndo}
                        onRedo={actions.handleRedo}
                        onFocusSurface={actions.handleFocusSurface}
                        onEditorMouseUp={actions.handleEditorMouseUp}
                        onOpenHyperlink={actions.openHyperlinkDialog}
                        onJumpToAnchor={actions.handleJumpToBookmark}
                        onEditFootnote={actions.handleOpenEditFootnote}
                        onInsertPageBreak={() =>
                          actions.handleInsertHtmlBlock(
                            '<hr class="page-break-marker" /><p><br/></p>',
                            t('toast.pageBreakInserted')
                          )
                        }
                        onInsertTableCaption={() => modals.setCaptionModalOpen(true)}
                        onNavigateSection={actions.handleSelectSection}
                        onEditSmartArt={actions.handleEditSmartArt}
                        onEditChart={actions.handleEditChart}
                        onEditDrawingCanvas={actions.handleEditDrawingCanvas}
                        onChangeHeaderText={handleHeaderTextChange}
                        onChangeFooterText={handleFooterTextChange}
                      />
                        );
                      })()}
                    </div>
                  </div>
                ) : (
                  <div className={pageMovement === 'side-by-side' ? 'grid grid-cols-1 xl:grid-cols-2 gap-8' : 'space-y-8'}>
                    {groupSectionsIntoVisualSheets(
                      doc.sections,
                      doc.pageSetup.orientation || 'portrait'
                    ).map((grp) => (
                      <div key={grp.primary.id} className="flex items-start">
                        {showRulers && !readMode && pageMovement !== 'side-by-side' && (
                          <VerticalRuler
                            pageSetup={doc.pageSetup}
                            measurementUnit={appOptions.measurementUnit}
                            onChangeMargin={actions.handleRulerChangeMargin}
                            onGuideChange={setRulerGuide}
                            onOpenPageSetup={() => modals.setPageSetupModalOpen(true)}
                          />
                        )}
                        <A4SingleSheet
                          doc={doc}
                          section={grp.primary}
                          continuationSections={grp.continuations}
                          pageMap={pageMap}
                          tocEntries={tocEntries}
                          figures={figures}
                          tables={tables}
                          editorMode="manual"
                          syncToken={syncToken}
                          showPilcrow={showPilcrow}
                          showGridlines={showGridlines && !readMode}
                          showCropMarks={appOptions.showCropMarks}
                          showWhitespaceMarks={appOptions.showWhitespaceMarks}
                          showEditorFocusRing={appOptions.showEditorFocusRing}
                          showColumnRule={appOptions.showColumnRule}
                          spellCheck={appOptions.spellCheckAsYouType}
                          readMode={readMode}
                          documentViewMode={documentViewMode}
                          markupView={markupView}
                          markupFilters={markupFilters}
                          hideInk={hideInk}
                          highlightMergeFields={actions.highlightMergeFields}
                          formatPainterActive={Boolean(actions.formatPainterStyle)}
                          mailMergeRecipient={actions.activeMailMergeRecipient}
                          externalCropMediaEl={externalCropMediaEl}
                          onClearExternalCrop={() => setExternalCropMediaEl(null)}
                          onSelectedMediaChange={setSelectedMediaEl}
                          onOpenFormatPicture={(el) => {
                            setSelectedMediaEl(el);
                            modals.setFormatPictureTab('border');
                            modals.setFormatPicturePanelOpen(true);
                          }}
                          onOpenContextMenu={handleOpenSurfaceContextMenu}
                          onChangeHtml={commitSurfaceHtml}
                          onChangeAutoSectionHtml={commitSurfaceHtml}
                          onRenameSection={actions.handleRenameSection}
                          onUpdateMetadata={updateMetadata}
                          onUpdatePageSetup={(patch) => {
                            updatePageSetup(patch);
                            showToast(t('toast.headerFooterUpdated'));
                          }}
                          onUndo={actions.handleUndo}
                          onRedo={actions.handleRedo}
                          onFocusSurface={actions.handleFocusSurface}
                          onEditorMouseUp={actions.handleEditorMouseUp}
                          onOpenHyperlink={actions.openHyperlinkDialog}
                          onJumpToAnchor={actions.handleJumpToBookmark}
                          onEditFootnote={actions.handleOpenEditFootnote}
                          onInsertPageBreak={() =>
                            actions.handleInsertHtmlBlock(
                              '<hr class="page-break-marker" /><p><br/></p>',
                              t('toast.pageBreakInserted')
                            )
                          }
                          onInsertTableCaption={() => modals.setCaptionModalOpen(true)}
                          onNavigateSection={actions.handleSelectSection}
                          onEditSmartArt={actions.handleEditSmartArt}
                          onEditChart={actions.handleEditChart}
                          onEditDrawingCanvas={actions.handleEditDrawingCanvas}
                          onChangeHeaderText={handleHeaderTextChange}
                          onChangeFooterText={handleFooterTextChange}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Optional Split Screen Bottom Reference Pane */}
          {splitView && (
            <div className="no-print mt-6 pt-4 border-t-4 border-[var(--m3-primary)]">
              <div className="max-w-[210mm] mx-auto mb-2 flex items-center justify-between text-xs font-sans">
                <span className="font-bold text-[var(--m3-primary)]">
                  {t('app.splitScreenHeading', { title: activeSection.title })}
                </span>
                <button
                  type="button"
                  onClick={() => setSplitView(false)}
                  className="px-2.5 py-1 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-semibold cursor-pointer"
                >
                  {t('app.closeSplit')}
                </button>
              </div>
              <div className="max-w-[210mm] mx-auto rounded-2xl border border-[var(--m3-outline-variant)] bg-white text-black p-6 max-h-64 overflow-y-auto font-serif text-sm leading-relaxed">
                <div dangerouslySetInnerHTML={{ __html: activeSection.contentHtml || pick('<p>(Kosong)</p>', '<p>(Empty)</p>') }} />
              </div>
            </div>
          )}
        </main>

        {/* Right Docked Review Comments Panel */}
        {!hideChrome && markupFilters.comments && (
          <ReviewCommentsPanel
            open={commentsPanelOpen}
            sections={doc.sections}
            activeSectionId={activeSection.id}
            comments={doc.comments || []}
            defaultAuthor={appOptions.userName || doc.metadata.advisor1Name || doc.metadata.authorName || t('app.defaultReviewer')}
            selectedQuote={selectedQuote}
            onClose={() => setCommentsPanelOpen(false)}
            onAddComment={actions.handleAddComment}
            onToggleResolve={actions.handleToggleResolveComment}
            onDeleteComment={actions.handleDeleteComment}
            onJumpToSection={actions.handleSelectSection}
          />
        )}

        {/* Right Docked Reviewing Pane */}
        {!hideChrome && modals.reviewingPaneOpen && (
          <Suspense fallback={null}>
            <ReviewingPanePanel
              open={modals.reviewingPaneOpen}
              doc={doc}
              onClose={() => modals.setReviewingPaneOpen(false)}
              onJumpToSection={actions.handleSelectSection}
              onResolveRevision={actions.handleResolveRevisionInSection}
              onDeleteComment={actions.handleDeleteComment}
            />
          </Suspense>
        )}
      </div>

      {/* Interactive Status Bar with Go To (Ctrl+G), Word Count, Page Setup, Language & Zoom */}
      <StatusBar
        activeSectionTitle={activeSection.title}
        pageLabel={activePageInfo?.displayLabel || ''}
        stats={docStats}
        totalPages={totalPages}
        paperSize={doc.pageSetup.paperSize}
        orientation={doc.pageSetup.orientation || 'portrait'}
        columns={doc.pageSetup.columns || 1}
        proofingLanguage={doc.proofingLanguage || 'id'}
        openCommentCount={openCommentCount}
        trackChangesEnabled={Boolean(doc.trackChangesEnabled)}
        statsOpenToken={statsOpenToken}
        zoomPercent={zoomPercent}
        onZoomChange={setZoomPercent}
        onFitWidth={actions.handleZoomPageWidth}
        onOpenGoTo={() => modals.setGoToModalOpen(true)}
        onOpenPageSetup={() => modals.setPageSetupModalOpen(true)}
        onOpenLanguageOptions={() => modals.setOptionsModalOpen(true)}
        onChangeProofingLanguage={(nextProofLang) => {
          setDoc((prev) => ({ ...prev, proofingLanguage: nextProofLang, updatedAt: new Date().toISOString() }));
          showToast(t('toast.proofingLanguageChanged', { lang: nextProofLang === 'en' ? 'English' : 'Bahasa Indonesia' }));
        }}
        focusMode={focusMode}
        onToggleFocusMode={() => setFocusMode((f) => !f)}
      />

      {/* Floating Mini Selection Toolbar (auto-appears above selected text, controlled by Options) */}
      <MiniSelectionToolbar
        enabled={Boolean(appOptions.showMiniToolbar) && !readMode && !modals.backstageState.open}
        disabled={Boolean(doc.restrictEditing)}
        currentFontFamily={doc.pageSetup.defaultFontFamily}
        currentFontSizePt={doc.pageSetup.defaultFontSizePt}
        activeFormats={actions.activeFormats}
        onExecCommand={actions.handleExecManualCommand}
        onChangeFontFamily={actions.handleApplyFontFamily}
        onChangeFontSize={actions.handleApplyFontSize}
        onClearFormatting={actions.handleClearFormatting}
        onAddComment={(quote) => {
          setSelectedQuote(quote);
          setCommentsPanelOpen(true);
        }}
      />

      {/* Snackbar / Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`${
            toastExiting ? 'm3-toast-exit' : 'm3-toast-enter'
          } no-print fixed bottom-12 left-1/2 -translate-x-1/2 z-[80] bg-[var(--m3-on-surface)] text-[var(--m3-surface)] text-xs font-medium px-4 py-2 rounded-xl shadow-md`}
        >
          {toastMessage}
        </div>
      )}

      {/* Custom MS Word Right-Click Context Menu */}
      <EditorContextMenu
        state={contextMenuState}
        currentFontFamily={doc.pageSetup.defaultFontFamily}
        currentFontSizePt={doc.pageSetup.defaultFontSizePt}
        allCommands={contextMenuCommands}
        onClose={() => setContextMenuState((prev) => ({ ...prev, open: false }))}
        onExecCommand={actions.handleExecManualCommand}
        onChangeFontFamily={actions.handleApplyFontFamily}
        onChangeFontSize={actions.handleApplyFontSize}
        onStepFontSize={actions.handleStepFontSize}
        onToggleFormatPainter={actions.handleToggleFormatPainter}
        onApplyVisualStyle={actions.handleApplyVisualStyle}
        onOpenNewComment={() => {
          if (contextMenuState.selectedText) setSelectedQuote(contextMenuState.selectedText.slice(0, 180));
          setCommentsPanelOpen(true);
        }}
        onClipboardCut={actions.handleClipboardCut}
        onClipboardCopy={actions.handleClipboardCopy}
        onCopyAsMarkdown={actions.handleCopyAsMarkdown}
        onPasteWithMode={actions.handlePasteWithMode}
        onCopyLinkToLocation={actions.handleCopyLinkToLocation}
        onOpenFontModal={() => modals.setFontModalOpen(true)}
        onOpenParagraphModal={() => modals.setParagraphModalOpen(true)}
        onReplaceWordWithSynonym={actions.handleReplaceWordWithSynonym}
        onReadAloudText={(txt) => {
          if (txt && typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(txt);
            u.lang = doc.proofingLanguage === 'en' ? 'en-US' : 'id-ID';
            window.speechSynthesis.speak(u);
            showToast(t('toast.readingSelection'));
          } else {
            actions.handleToggleReadAloud();
          }
        }}
        onOpenTranslate={(txt) => modals.setTranslateModalState({ open: true, text: txt || '' })}
        onOpenHyperlink={actions.openHyperlinkDialog}
        onCutMedia={actions.handleCutMedia}
        onCopyMedia={actions.handleCopyMedia}
        onDuplicateMedia={actions.handleDuplicateMedia}
        onDeleteMedia={actions.handleDeleteMedia}
        onStartCropMedia={(el) => {
          setSelectedMediaEl(el);
          setExternalCropMediaEl(el);
          showToast(t('toast.cropModeActive'));
        }}
        onChangePicture={(el) => {
          changePictureTargetRef.current = el;
          changePictureInputRef.current?.click();
        }}
        onOpenEditPicture={(el) => {
          setSelectedMediaEl(el);
          modals.setFormatPictureTab('corrections');
          modals.setFormatPicturePanelOpen(true);
        }}
        onBringToFront={actions.handleBringToFrontMedia}
        onSendToBack={actions.handleSendToBackMedia}
        onOpenMediaLink={actions.openMediaLinkDialog}
        onSaveAsPicture={actions.handleSaveAsPicture}
        onInsertCaptionForMedia={(el) => {
          modals.setCaptionTargetMediaEl(el && el !== document.body ? el : null);
          modals.setCaptionModalOpen(true);
        }}
        onOpenAltText={(el) => {
          setSelectedMediaEl(el);
          modals.setAltTextModalOpen(true);
        }}
        onOpenSizePosition={(el) => {
          setSelectedMediaEl(el);
          modals.setFormatPictureTab('size');
          modals.setFormatPicturePanelOpen(true);
        }}
        onOpenFormatPicture={(el) => {
          setSelectedMediaEl(el);
          modals.setFormatPictureTab('border');
          modals.setFormatPicturePanelOpen(true);
        }}
        onCommitMediaDom={() => {
          if (manualEditorRef.current) actions.commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
        }}
      />

      {/* All Lazy-Loaded Modals Host */}
      <AppModalsHost
        doc={doc}
        setDoc={setDoc}
        resetDocHistory={resetDocHistory}
        activeSection={activeSection}
        babList={babList}
        pageMap={pageMap}
        figures={figures}
        tables={tables}
        docStats={docStats}
        totalPages={totalPages}
        storedDocuments={storedDocuments}
        openStoredDocument={openStoredDocument}
        duplicateDocumentById={duplicateDocumentById}
        renameDocumentById={renameDocumentById}
        deleteDocumentById={deleteDocumentById}
        isSaving={isSaving}
        themeMode={themeMode}
        themePalette={themePalette}
        appOptions={appOptions}
        zoomPercent={zoomPercent}
        setZoomPercent={setZoomPercent}
        selectedQuote={selectedQuote}
        selectedMediaEl={selectedMediaEl}
        setSelectedMediaEl={setSelectedMediaEl}
        onStartCropMedia={(el) => {
          setSelectedMediaEl(el);
          setExternalCropMediaEl(el);
          showToast(t('toast.cropModeActive'));
        }}
        manualEditorRef={manualEditorRef}
        setActiveSectionId={setActiveSectionId}
        setSyncToken={setSyncToken}
        setTemplatePanelOpen={setTemplatePanelOpen}
        setShowRulers={setShowRulers}
        activeAccentHex={activeAccentHex}
        nextTablePrefix={nextTablePrefix}
        nextFigurePrefix={nextFigurePrefix}
        nextSequentialTablePrefix={nextSequentialTablePrefix}
        nextSequentialFigurePrefix={nextSequentialFigurePrefix}
        nextEquationNumber={nextEquationNumber}
        mailMergeFieldMapping={mailMergeFieldMapping}
        setMailMergeFieldMapping={setMailMergeFieldMapping}
        modals={modals}
        actions={actions}
        updateMetadata={updateMetadata}
        updatePageSetup={updatePageSetup}
        showToast={showToast}
      />

      {/* Print / Save PDF Multi-Page Output Container */}
      <PrintDocumentStack
        doc={doc}
        pageMap={pageMap}
        tocEntries={tocEntries}
        figures={figures}
        tables={tables}
        showColumnRule={appOptions.showColumnRule}
        mailMergePrintRecipients={actions.mailMergePrintRecipients}
      />
    </div>
  );
}
