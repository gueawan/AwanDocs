/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Mail, X } from 'lucide-react';
import {
  A4SingleSheet,
  buildDaftarPustakaHtml,
  PrintDocumentStack,
  SurfaceContextMenuPayload,
} from './components/A4PaperRenderer';
import {
  ContextMenuCommandItem,
  EditorContextMenu,
  EditorContextMenuState,
} from './components/EditorContextMenu';
import { FindReplaceBar } from './components/FindReplaceBar';
import { HorizontalRuler } from './components/HorizontalRuler';
import {
  applyMediaGeometry,
  readMediaState,
} from './components/InteractiveMediaOverlay';
import { ReviewCommentsPanel } from './components/ReviewCommentsPanel';
import { StatusBar } from './components/StatusBar';
import { StructureDrawer } from './components/StructureDrawer';
import { TemplateFormCard } from './components/TemplateFormCard';
import { QuickCommandItem, TopAppBar } from './components/TopAppBar';
import { VerticalRuler } from './components/VerticalRuler';
import type { FontDetailConfig } from './components/modals/WordDesktopModals';
import type { ChartConfig } from './components/modals/WordChartModal';
import type { DrawingCanvasConfig } from './components/modals/WordShapesCatalog';
import type { SmartArtConfig } from './components/modals/WordSmartArtModal';
import type { QuickPartKind, WordArtStyleId } from './data/wordArtPresets';
import {
  ActiveFormatState,
  ArrangeAction,
  BreakKind,
  DocStyleSetId,
  ParagraphBorderStyle,
  ShapeKind,
  TEXT_EFFECT_PRESETS,
  TextCaseMode,
  TextEffectId,
  VisualStyleId,
  WordRibbon,
} from './components/WordRibbon';
import { createDocumentFromTemplate } from './data/templates';
import {
  AwanDocument,
  BibliographyItem,
  CitationStyle,
  DocMetadata,
  DocSection,
  DocumentViewMode,
  EditorMode,
  MailMergeRecipient,
  PageMovementMode,
  PageSetupConfig,
  ReviewComment,
  RibbonTab,
  TemplateKind,
  ThemeMode,
  ThemePalette,
} from './types/document';
import { AUTO_OVERRIDE_KINDS, useDocumentState } from './hooks/useDocumentState';
import { plainTextToSanitizedHtml, sanitizePastedHtml } from './utils/pasteSanitizer';
import {
  DEFAULT_MAIL_MERGE_RECIPIENTS,
  DOC_ACCENT_HEX,
  documentToPlainText,
  formatCitationInline,
  getNextCaptionPrefix,
  getNextEquationNumber,
  getNextFootnoteNumber,
  getNextSequentialCaptionPrefix,
  getPaperDimensionsMm,
  PALETTE_STORAGE_KEY,
  PuebiIssue,
  scanHtmlForPuebiIssues,
  sortBibliography,
  stripHtml,
  THEME_STORAGE_KEY,
} from './utils/documentLogic';

// Lazy-loaded heavy modals & docked panels (loaded on-demand only when opened)
const InsertCitationModal = lazy(() =>
  import('./components/modals/CitationEquationModals').then((m) => ({ default: m.InsertCitationModal }))
);
const InsertEquationModal = lazy(() =>
  import('./components/modals/CitationEquationModals').then((m) => ({ default: m.InsertEquationModal }))
);
const AddSectionModal = lazy(() =>
  import('./components/modals/Modals').then((m) => ({ default: m.AddSectionModal }))
);
const InsertHyperlinkModal = lazy(() =>
  import('./components/modals/Modals').then((m) => ({ default: m.InsertHyperlinkModal }))
);
const InsertImageModal = lazy(() =>
  import('./components/modals/Modals').then((m) => ({ default: m.InsertImageModal }))
);
const InsertTableModal = lazy(() =>
  import('./components/modals/Modals').then((m) => ({ default: m.InsertTableModal }))
);
const TemplatePickerModal = lazy(() =>
  import('./components/modals/Modals').then((m) => ({ default: m.TemplatePickerModal }))
);
const PageSetupModal = lazy(() =>
  import('./components/modals/PageSetupModal').then((m) => ({ default: m.PageSetupModal }))
);
const InsertChartModal = lazy(() =>
  import('./components/modals/WordChartModal').then((m) => ({ default: m.InsertChartModal }))
);
const DrawingCanvasModal = lazy(() =>
  import('./components/modals/WordShapesCatalog').then((m) => ({ default: m.DrawingCanvasModal }))
);
const FreeformScribbleModal = lazy(() =>
  import('./components/modals/WordShapesCatalog').then((m) => ({ default: m.FreeformScribbleModal }))
);
const SmartArtModal = lazy(() =>
  import('./components/modals/WordSmartArtModal').then((m) => ({ default: m.SmartArtModal }))
);
const CrossReferenceModal = lazy(() =>
  import('./components/modals/WordInsertBuilders').then((m) => ({ default: m.CrossReferenceModal }))
);
const ESignatureModal = lazy(() =>
  import('./components/modals/WordInsertBuilders').then((m) => ({ default: m.ESignatureModal }))
);
const OnlineVideoModal = lazy(() =>
  import('./components/modals/WordInsertBuilders').then((m) => ({ default: m.OnlineVideoModal }))
);
const SignatureLineModal = lazy(() =>
  import('./components/modals/WordInsertBuilders').then((m) => ({ default: m.SignatureLineModal }))
);
const VectorIconModal = lazy(() =>
  import('./components/modals/WordInsertBuilders').then((m) => ({ default: m.VectorIconModal }))
);
const HelpShortcutsModal = lazy(() =>
  import('./components/modals/WordFeatureModals').then((m) => ({ default: m.HelpShortcutsModal }))
);
const InsertBookmarkModal = lazy(() =>
  import('./components/modals/WordFeatureModals').then((m) => ({ default: m.InsertBookmarkModal }))
);
const InsertCaptionModal = lazy(() =>
  import('./components/modals/WordFeatureModals').then((m) => ({ default: m.InsertCaptionModal }))
);
const MailMergeModal = lazy(() =>
  import('./components/modals/WordFeatureModals').then((m) => ({ default: m.MailMergeModal }))
);
const SpellCheckModal = lazy(() =>
  import('./components/modals/WordFeatureModals').then((m) => ({ default: m.SpellCheckModal }))
);
const AcademicToolsModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.AcademicToolsModal }))
);
const AltTextModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.AltTextModal }))
);
const DocumentPropertiesModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.DocumentPropertiesModal }))
);
const EditPictureModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.EditPictureModal }))
);
const EnvelopesLabelsModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.EnvelopesLabelsModal }))
);
const FeedbackAboutModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.FeedbackAboutModal }))
);
const FontDetailModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.FontDetailModal }))
);
const FormatPicturePanel = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.FormatPicturePanel }))
);
const ImmersiveReaderOverlay = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.ImmersiveReaderOverlay }))
);
const IndexGlossaryModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.IndexGlossaryModal }))
);
const IsometricAssetsModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.IsometricAssetsModal }))
);
const MacrosModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.MacrosModal }))
);
const ManageSourcesModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.ManageSourcesModal }))
);
const ParagraphDetailModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.ParagraphDetailModal }))
);
const SelectionPanePanel = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.SelectionPanePanel }))
);
const SizePositionModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.SizePositionModal }))
);
const ThesaurusModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.ThesaurusModal }))
);
const TranslateModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.TranslateModal }))
);
const ZoomCustomModal = lazy(() =>
  import('./components/modals/WordDesktopModals').then((m) => ({ default: m.ZoomCustomModal }))
);
const RecentDocumentsModal = lazy(() =>
  import('./components/modals/RecentDocumentsModal').then((m) => ({
    default: m.RecentDocumentsModal,
  }))
);

interface CapturedFormat {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikeThrough: boolean;
  foreColor?: string;
}

const DEFAULT_ACTIVE_FORMATS: ActiveFormatState = {
  bold: false,
  italic: false,
  underline: false,
  strikeThrough: false,
  subscript: false,
  superscript: false,
  align: 'justify',
};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function applyTextCase(raw: string, mode: TextCaseMode): string {
  switch (mode) {
    case 'upper':
      return raw.toUpperCase();
    case 'lower':
      return raw.toLowerCase();
    case 'title':
      return raw
        .toLowerCase()
        .replace(/(^|\s)([a-zA-Z\u00C0-\u024F])/g, (m) => m.toUpperCase());
    case 'sentence':
      return raw
        .toLowerCase()
        .replace(/(^\s*[a-zA-Z\u00C0-\u024F]|[.!?]\s+[a-zA-Z\u00C0-\u024F])/g, (m) =>
          m.toUpperCase()
        );
  }
}

export default function App() {
  const {
    doc,
    setDoc,
    setDocDebounced,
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

  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [themePalette, setThemePalette] = useState<ThemePalette>(() => {
    const saved = window.localStorage.getItem(PALETTE_STORAGE_KEY) as ThemePalette | null;
    if (saved && ['ocean', 'emerald', 'violet', 'terracotta', 'graphite'].includes(saved)) {
      return saved;
    }
    return 'ocean';
  });

  const [activeTab, setActiveTab] = useState<RibbonTab>('home');
  const [templatePanelOpen, setTemplatePanelOpen] = useState<boolean>(false);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [viewMode, setViewMode] = useState<'single' | 'all'>('single');
  const [readMode, setReadMode] = useState<boolean>(false);
  const [showRulers, setShowRulers] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const [showGridlines, setShowGridlines] = useState<boolean>(false);
  const [zoomPercent, setZoomPercent] = useState<number>(() => {
    if (typeof window === 'undefined') return 100;
    const vw = window.innerWidth;
    if (vw >= 840) return 100;
    const availablePx = Math.max(260, vw - 28);
    const a4WidthPx = 210 * 3.7795275591;
    const rawPct = Math.floor(((availablePx / a4WidthPx) * 100) / 5) * 5;
    return Math.min(100, Math.max(40, rawPct));
  });
  const [focusMode, setFocusMode] = useState<boolean>(false);
  const [findReplaceOpen, setFindReplaceOpen] = useState<boolean>(false);
  const [externalFindQuery, setExternalFindQuery] = useState<string>('');
  const [externalQueryToken, setExternalQueryToken] = useState<number>(0);
  const [formatPainterStyle, setFormatPainterStyle] = useState<CapturedFormat | null>(null);
  const [showPilcrow, setShowPilcrow] = useState<boolean>(false);
  const [activeVisualStyle, setActiveVisualStyle] = useState<VisualStyleId>('normal');
  const [activeFormats, setActiveFormats] = useState<ActiveFormatState>(DEFAULT_ACTIVE_FORMATS);
  const [commentsPanelOpen, setCommentsPanelOpen] = useState<boolean>(false);
  const [selectedQuote, setSelectedQuote] = useState<string>('');

  // Mail Merge & Read Aloud state
  const [mailMergePreview, setMailMergePreview] = useState<boolean>(false);
  const [mailMergeIndex, setMailMergeIndex] = useState<number>(0);
  const [mailMergePrintRecipients, setMailMergePrintRecipients] = useState<
    MailMergeRecipient[] | null
  >(null);
  const [speechStatus, setSpeechStatus] = useState<'idle' | 'speaking' | 'paused'>('idle');

  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [syncToken, setSyncToken] = useState<number>(0);
  const [headerFocusToken, setHeaderFocusToken] = useState<number>(0);
  const [footerFocusToken, setFooterFocusToken] = useState<number>(0);
  const [statsOpenToken, setStatsOpenToken] = useState<number>(0);

  // Modals
  const [recentDocsModalOpen, setRecentDocsModalOpen] = useState<boolean>(false);
  const [addModalOpen, setAddModalOpen] = useState<boolean>(false);
  const [templateModalOpen, setTemplateModalOpen] = useState<boolean>(false);
  const [pageSetupModalOpen, setPageSetupModalOpen] = useState<boolean>(false);
  const [tableModalOpen, setTableModalOpen] = useState<boolean>(false);
  const [imageModalOpen, setImageModalOpen] = useState<boolean>(false);
  const [hyperlinkModalOpen, setHyperlinkModalOpen] = useState<boolean>(false);
  const [hyperlinkInitialText, setHyperlinkInitialText] = useState<string>('');
  const [equationModalOpen, setEquationModalOpen] = useState<boolean>(false);
  const [citationModalOpen, setCitationModalOpen] = useState<boolean>(false);
  const [chartModalState, setChartModalState] = useState<{
    open: boolean;
    initialConfig: ChartConfig | null;
    onApplyEdit: ((newHtml: string) => void) | null;
  }>({ open: false, initialConfig: null, onApplyEdit: null });
  const [drawingCanvasModalState, setDrawingCanvasModalState] = useState<{
    open: boolean;
    initialConfig: DrawingCanvasConfig | null;
    onApplyEdit: ((newHtml: string) => void) | null;
  }>({ open: false, initialConfig: null, onApplyEdit: null });
  const [freeformModalOpen, setFreeformModalOpen] = useState<boolean>(false);
  const [smartArtModalState, setSmartArtModalState] = useState<{
    open: boolean;
    initialConfig: SmartArtConfig | null;
    onApplyEdit: ((newHtml: string) => void) | null;
  }>({ open: false, initialConfig: null, onApplyEdit: null });
  const [vectorIconModalOpen, setVectorIconModalOpen] = useState<boolean>(false);
  const [onlineVideoModalOpen, setOnlineVideoModalOpen] = useState<boolean>(false);
  const [signatureLineModalOpen, setSignatureLineModalOpen] = useState<boolean>(false);
  const [eSignatureModalOpen, setESignatureModalOpen] = useState<boolean>(false);
  const [crossRefModalOpen, setCrossRefModalOpen] = useState<boolean>(false);
  const [bookmarkModalOpen, setBookmarkModalOpen] = useState<boolean>(false);
  const [captionModalOpen, setCaptionModalOpen] = useState<boolean>(false);
  const [mailMergeModalOpen, setMailMergeModalOpen] = useState<boolean>(false);
  const [spellCheckModalOpen, setSpellCheckModalOpen] = useState<boolean>(false);
  const [helpModalState, setHelpModalState] = useState<{
    open: boolean;
    tab: 'shortcuts' | 'guide';
  }>({ open: false, tab: 'shortcuts' });

  // MS Word Desktop 1:1 States (Views, Context Menu, Media Overlay & Modals)
  const [documentViewMode, setDocumentViewMode] = useState<DocumentViewMode>('print');
  const [pageMovement, setPageMovement] = useState<PageMovementMode>('vertical');
  const [splitView, setSplitView] = useState<boolean>(false);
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
  const [fontModalOpen, setFontModalOpen] = useState(false);
  const [paragraphModalOpen, setParagraphModalOpen] = useState(false);
  const [editPictureModalOpen, setEditPictureModalOpen] = useState(false);
  const [sizePositionModalOpen, setSizePositionModalOpen] = useState(false);
  const [altTextModalOpen, setAltTextModalOpen] = useState(false);
  const [formatPicturePanelOpen, setFormatPicturePanelOpen] = useState(false);
  const [selectionPaneOpen, setSelectionPaneOpen] = useState(false);
  const [translateModalState, setTranslateModalState] = useState<{ open: boolean; text: string }>({ open: false, text: '' });
  const [thesaurusModalState, setThesaurusModalState] = useState<{ open: boolean; word: string }>({ open: false, word: '' });
  const [academicToolsOpen, setAcademicToolsOpen] = useState(false);
  const [isometricAssetsOpen, setIsometricAssetsOpen] = useState(false);
  const [manageSourcesOpen, setManageSourcesOpen] = useState(false);
  const [indexGlossaryOpen, setIndexGlossaryOpen] = useState(false);
  const [envelopeLabelModal, setEnvelopeLabelModal] = useState<{ open: boolean; mode: 'envelope' | 'label' | 'rules' }>({
    open: false,
    mode: 'envelope',
  });
  const [immersiveReaderOpen, setImmersiveReaderOpen] = useState(false);
  const [macrosModalOpen, setMacrosModalOpen] = useState(false);
  const [docPropertiesOpen, setDocPropertiesOpen] = useState(false);
  const [zoomModalOpen, setZoomModalOpen] = useState(false);
  const [feedbackAboutModal, setFeedbackAboutModal] = useState<{ open: boolean; mode: 'feedback' | 'about' }>({
    open: false,
    mode: 'about',
  });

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
  const activeRevisionIdxRef = useRef<number>(-1);
  const activeCommentIdxRef = useRef<number>(-1);
  const [naturalPaperSize, setNaturalPaperSize] = useState<{ width: number; height: number } | null>(
    null
  );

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
  }, [viewMode, activeSectionId, showRulers, doc.pageSetup.paperSize, doc.pageSetup.orientation]);

  const editorMode: EditorMode = 'manual';

  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem(THEME_STORAGE_KEY, themeMode);
  }, [themeMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-palette', themePalette);
    window.localStorage.setItem(PALETTE_STORAGE_KEY, themePalette);
  }, [themePalette]);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      setDrawerOpen(e.matches);
    };
    media.addEventListener('change', handleMediaChange);
    return () => media.removeEventListener('change', handleMediaChange);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(''), 3000);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const showToast = useCallback((msg: string) => setToastMessage(msg), []);

  // Real-time selection formatting inspector for Bold/Italic/Underline/Alignment active states
  const refreshActiveFormats = useCallback(() => {
    const el = manualEditorRef.current;
    const sel = window.getSelection();
    if (!el || !sel || !sel.anchorNode || !el.contains(sel.anchorNode)) return;

    let align: ActiveFormatState['align'] = 'justify';
    if (document.queryCommandState('justifyCenter')) {
      align = 'center';
    } else if (document.queryCommandState('justifyRight')) {
      align = 'right';
    } else if (document.queryCommandState('justifyLeft')) {
      align = 'left';
    } else if (document.queryCommandState('justifyFull')) {
      align = 'justify';
    } else {
      const node =
        sel.anchorNode instanceof HTMLElement ? sel.anchorNode : sel.anchorNode.parentElement;
      const computedAlign = node ? window.getComputedStyle(node).textAlign : 'justify';
      if (computedAlign === 'center') align = 'center';
      else if (computedAlign === 'right' || computedAlign === 'end') align = 'right';
      else if (computedAlign === 'left' || computedAlign === 'start') align = 'left';
      else align = 'justify';
    }

    const next: ActiveFormatState = {
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      strikeThrough: document.queryCommandState('strikeThrough'),
      subscript: document.queryCommandState('subscript'),
      superscript: document.queryCommandState('superscript'),
      align,
    };

    setActiveFormats((prev) =>
      prev.bold === next.bold &&
      prev.italic === next.italic &&
      prev.underline === next.underline &&
      prev.strikeThrough === next.strikeThrough &&
      prev.subscript === next.subscript &&
      prev.superscript === next.superscript &&
      prev.align === next.align
        ? prev
        : next
    );

    const blockEl =
      sel.anchorNode instanceof HTMLElement
        ? sel.anchorNode.closest('h1, h2, h3, blockquote, p')
        : sel.anchorNode.parentElement?.closest('h1, h2, h3, blockquote, p');
    if (blockEl) {
      const tag = blockEl.tagName.toLowerCase();
      if (tag === 'h1') setActiveVisualStyle('h1');
      else if (tag === 'h2') setActiveVisualStyle('h2');
      else if (tag === 'h3') setActiveVisualStyle('h3');
      else if (tag === 'blockquote') setActiveVisualStyle('quote');
      else if (blockEl.classList.contains('no-spacing')) setActiveVisualStyle('no-spacing');
      else setActiveVisualStyle('normal');
    }
  }, []);

  useEffect(() => {
    document.addEventListener('selectionchange', refreshActiveFormats);
    return () => document.removeEventListener('selectionchange', refreshActiveFormats);
  }, [refreshActiveFormats]);

  // Document structure & stats are provided by useDocumentState() above.

  const openHyperlinkDialog = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && manualEditorRef.current?.contains(sel.anchorNode)) {
      savedSelectionRangeRef.current = sel.getRangeAt(0).cloneRange();
      setHyperlinkInitialText(sel.toString());
    } else {
      savedSelectionRangeRef.current = null;
      setHyperlinkInitialText('');
    }
    setHyperlinkModalOpen(true);
  };

  const handleUndo = useCallback(() => {
    const targetDoc = undoHistory();
    if (!targetDoc) return;
    setSelectedMediaEl(null);
    setExternalCropMediaEl(null);
    setSyncToken((t) => t + 1);
    setActiveSectionId((currId) =>
      targetDoc.sections.some((s) => s.id === currId)
        ? currId
        : targetDoc.sections[0]?.id || 'cover'
    );
    showToast('Undo diterapkan.');
  }, [undoHistory, setActiveSectionId, showToast]);

  const handleRedo = useCallback(() => {
    const targetDoc = redoHistory();
    if (!targetDoc) return;
    setSelectedMediaEl(null);
    setExternalCropMediaEl(null);
    setSyncToken((t) => t + 1);
    setActiveSectionId((currId) =>
      targetDoc.sections.some((s) => s.id === currId)
        ? currId
        : targetDoc.sections[0]?.id || 'cover'
    );
    showToast('Redo diterapkan.');
  }, [redoHistory, setActiveSectionId, showToast]);

  // Global keyboard shortcuts: Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z, Alt+Q, Ctrl+F / Ctrl+H, Ctrl+K, Escape
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      const isFormInput =
        targetEl &&
        (targetEl.tagName === 'INPUT' || targetEl.tagName === 'TEXTAREA') &&
        !targetEl.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const lower = e.key.toLowerCase();
        if (lower === 'z' && !e.shiftKey && !isFormInput) {
          e.preventDefault();
          handleUndo();
          return;
        }
        if ((lower === 'y' || (lower === 'z' && e.shiftKey)) && !isFormInput) {
          e.preventDefault();
          handleRedo();
          return;
        }
      }

      if (e.altKey && e.key.toLowerCase() === 'q') {
        e.preventDefault();
        if (focusMode) setFocusMode(false);
        if (readMode) setReadMode(false);
        window.setTimeout(() => quickSearchInputRef.current?.focus(), 20);
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'f' || e.key.toLowerCase() === 'h')) {
        e.preventDefault();
        if (readMode) setReadMode(false);
        setActiveTab('home');
        setFindReplaceOpen(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openHyperlinkDialog();
      } else if (e.key === 'Escape') {
        if (readMode) setReadMode(false);
        if (focusMode) setFocusMode(false);
        if (formatPainterStyle) setFormatPainterStyle(null);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [focusMode, readMode, formatPainterStyle, handleUndo, handleRedo]);

  // Cancel Read Aloud speech synthesis on section change or unmount
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeechStatus('idle');
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [activeSectionId]);

  const getFocusedSection = (): DocSection => {
    const focusedId = focusedSectionIdRef.current;
    return doc.sections.find((s) => s.id === focusedId) || activeSection;
  };

  const commitFocusedEditorHtml = (html: string) => {
    const target = getFocusedSection();
    commitSurfaceHtml(target.id, html);
  };

  const handleFocusSurface = (sectionId: string, el: HTMLDivElement) => {
    focusedSectionIdRef.current = sectionId;
    manualEditorRef.current = el;
  };

  const handleResetManualOverride = (sectionId: string) => {
    updateSection(sectionId, { manualOverride: false, contentHtml: '' });
    setSyncToken((t) => t + 1);
    showToast('Halaman disinkronkan ulang dari metadata otomatis.');
  };

  const handleEnableManualBibliography = (sectionId: string) => {
    const target = doc.sections.find((s) => s.id === sectionId);
    if (!target) return;
    const initialHtml =
      target.manualOverride && target.contentHtml
        ? target.contentHtml
        : buildDaftarPustakaHtml(doc.bibliography, doc.citationStyle);
    updateSection(sectionId, { manualOverride: true, contentHtml: initialHtml });
    setSyncToken((t) => t + 1);
    showToast('Daftar Pustaka siap disunting manual langsung di kertas.');
  };

  const handleSelectSection = (sectionId: string) => {
    setActiveSectionId(sectionId);
    focusedSectionIdRef.current = sectionId;
    activeRevisionIdxRef.current = -1;
    if (viewMode === 'single' && mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleJumpToSectionKind = (
    kind:
      | 'cover'
      | 'pengesahan'
      | 'abstrak'
      | 'daftar_isi'
      | 'daftar_gambar'
      | 'daftar_tabel'
      | 'daftar_pustaka'
  ) => {
    const target = doc.sections.find((s) => s.kind === kind);
    if (target) {
      handleSelectSection(target.id);
      if (
        kind === 'cover' ||
        kind === 'pengesahan' ||
        kind === 'daftar_isi' ||
        kind === 'daftar_gambar' ||
        kind === 'daftar_tabel' ||
        kind === 'daftar_pustaka'
      ) {
        setTemplatePanelOpen(true);
      }
      return;
    }

    // Auto-generate Daftar Isi / Daftar Gambar / Daftar Tabel sections when missing
    if (kind === 'daftar_gambar' || kind === 'daftar_tabel' || kind === 'daftar_isi') {
      const titleMap = {
        daftar_isi: 'DAFTAR ISI',
        daftar_gambar: 'DAFTAR GAMBAR',
        daftar_tabel: 'DAFTAR TABEL',
      } as const;
      const newSec: DocSection = {
        id: `${kind}-${Date.now()}`,
        title: titleMap[kind],
        kind,
        region: 'front',
        contentHtml: '',
        removable: true,
      };
      setDoc((prev) => {
        const firstBodyIdx = prev.sections.findIndex((s) => s.region === 'body');
        const nextSections = [...prev.sections];
        if (firstBodyIdx >= 0) nextSections.splice(firstBodyIdx, 0, newSec);
        else nextSections.push(newSec);
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          sections: nextSections,
        };
      });
      setActiveSectionId(newSec.id);
      showToast(`${titleMap[kind]} otomatis dibuat dan disinkronkan dengan nomor halaman.`);
      return;
    }

    showToast(`Bagian "${kind.replace('_', ' ')}" belum ada pada dokumen ini.`);
  };

  const handleAddSection = (payload: { kind: 'bab' | 'subbab'; title: string; parentId?: string }) => {
    const newSection = addSection(payload);
    showToast(`"${newSection.title}" ditambahkan ke Struktur Dokumen.`);
  };

  const handleReorderSection = (id: string, dir: 'up' | 'down') => {
    reorderSection(id, dir);
  };

  const handleDeleteSection = (id: string) => {
    const target = deleteSection(id);
    if (target) {
      showToast(`"${target.title}" dihapus dari dokumen.`);
    }
  };

  const handleAddBibliography = (item: Omit<BibliographyItem, 'id'>) => {
    setDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      bibliography: [...prev.bibliography, { ...item, id: `bib-${Date.now()}` }],
    }));
    showToast('Referensi ditambahkan ke Daftar Pustaka.');
  };

  const handleRemoveBibliography = (id: string) => {
    setDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      bibliography: prev.bibliography.filter((b) => b.id !== id),
    }));
  };

  const handleSwitchTemplate = (kind: TemplateKind) => {
    const baseFresh = createDocumentFromTemplate(kind);
    const fresh: AwanDocument = {
      ...baseFresh,
      id: `doc-${kind}-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    resetDocHistory(fresh);
    setActiveSectionId(fresh.sections[0]?.id || 'cover');
    setSyncToken((t) => t + 1);
    if (kind === 'kosong' || kind === 'soal_ujian') {
      setActiveTab('home');
    }
    showToast(`Dokumen baru (${fresh.metadata.documentType || kind}) siap disunting.`);
  };

  // File Tab: New Blank, Import (.docx, .md, .txt, .json), Save Project .json
  const handleNewBlankDocument = () => {
    handleSwitchTemplate('kosong');
  };

  const handleTriggerImportFile = () => {
    fileImportInputRef.current?.click();
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      setIsImporting(true);
      const { importDocumentFile } = await import('./utils/documentImporter');
      const { document: importedDoc, summary } = await importDocumentFile(file);
      setDoc(importedDoc);
      const firstEditable =
        importedDoc.sections.find((s) => s.kind === 'bab' || s.kind === 'subbab') ||
        importedDoc.sections[0];
      setActiveSectionId(firstEditable?.id || 'cover');
      setActiveTab('home');
      setViewMode('single');
      setSyncToken((t) => t + 1);
      showToast(summary);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengimpor berkas.';
      showToast(msg);
    } finally {
      setIsImporting(false);
    }
  };

  const handleSaveProjectJson = async () => {
    try {
      const { exportDocumentToJsonFile } = await import('./utils/documentImporter');
      const fileName = exportDocumentToJsonFile(doc);
      showToast(`Proyek disimpan: ${fileName}`);
    } catch {
      showToast('Gagal menyimpan file proyek .JSON.');
    }
  };

  // Word-style rich text commands
  const handleExecManualCommand = (cmd: string, value?: string) => {
    if (cmd === 'undo') {
      handleUndo();
      return;
    }
    if (cmd === 'redo') {
      handleRedo();
      return;
    }
    const el = manualEditorRef.current;
    if (!el || !activeSection) return;
    el.focus();
    document.execCommand(cmd, false, value);
    commitFocusedEditorHtml(el.innerHTML);
    refreshActiveFormats();
  };

  const getActiveBlockElement = (): HTMLElement | null => {
    const el = manualEditorRef.current;
    if (!el) return null;
    const sel = window.getSelection();
    const anchor = sel?.anchorNode;
    if (anchor && el.contains(anchor)) {
      const found =
        anchor instanceof HTMLElement
          ? anchor.closest('p, li, h1, h2, h3, blockquote, aside')
          : anchor.parentElement?.closest('p, li, h1, h2, h3, blockquote, aside');
      if (found && el.contains(found)) return found as HTMLElement;
    }
    return el.querySelector('p, h1, h2, h3, blockquote') as HTMLElement | null;
  };

  const handleApplyParagraphShading = (color: string) => {
    const el = manualEditorRef.current;
    const target = getActiveBlockElement();
    if (!el || !activeSection || !target) {
      showToast('Klik pada paragraf terlebih dahulu untuk menerapkan Shading.');
      return;
    }
    if (color === 'transparent') {
      target.style.backgroundColor = '';
      if (!target.style.border && !target.style.borderLeft && !target.style.borderBottom && !target.style.borderTop) {
        target.style.padding = '';
      }
      showToast('Warna latar paragraf dihapus.');
    } else {
      target.style.backgroundColor = color;
      target.style.padding = '5pt 8pt';
      target.style.borderRadius = '3px';
      showToast('Shading paragraf diterapkan.');
    }
    commitFocusedEditorHtml(el.innerHTML);
  };

  const handleApplyParagraphBorder = (border: ParagraphBorderStyle) => {
    const el = manualEditorRef.current;
    const target = getActiveBlockElement();
    if (!el || !activeSection || !target) {
      showToast('Klik pada paragraf terlebih dahulu untuk menerapkan garis batas.');
      return;
    }
    target.style.border = '';
    target.style.borderTop = '';
    target.style.borderBottom = '';
    target.style.borderLeft = '';
    target.style.borderRight = '';

    if (border === 'none') {
      if (!target.style.backgroundColor) target.style.padding = '';
      showToast('Garis batas paragraf dihapus.');
    } else if (border === 'all') {
      target.style.border = '1px solid #334155';
      target.style.padding = '6pt 8pt';
      target.style.borderRadius = '3px';
      showToast('Garis batas kotak diterapkan.');
    } else if (border === 'bottom') {
      target.style.borderBottom = '1.5px solid #1F2937';
      target.style.paddingBottom = '4pt';
      showToast('Garis bawah paragraf diterapkan.');
    } else if (border === 'top') {
      target.style.borderTop = '1.5px solid #1F2937';
      target.style.paddingTop = '4pt';
      showToast('Garis atas paragraf diterapkan.');
    } else if (border === 'left') {
      target.style.borderLeft = '3px solid #0B57D0';
      target.style.paddingLeft = '10pt';
      showToast('Garis kiri aksen diterapkan.');
    }
    commitFocusedEditorHtml(el.innerHTML);
  };

  // Clipboard (Paste, Cut, Copy)
  const handleClipboardCopy = async () => {
    const sel = window.getSelection();
    const selected = sel?.toString() || '';
    if (!selected) {
      showToast('Blok teks terlebih dahulu untuk menyalin.');
      return;
    }
    try {
      await navigator.clipboard.writeText(selected);
    } catch {
      document.execCommand('copy');
    }
    showToast('Teks terpilih disalin ke clipboard.');
  };

  const handleClipboardCut = async () => {
    const el = manualEditorRef.current;
    const sel = window.getSelection();
    const selected = sel?.toString() || '';
    if (!el || !activeSection || !selected) {
      showToast('Blok teks terlebih dahulu untuk memotong.');
      return;
    }
    try {
      await navigator.clipboard.writeText(selected);
    } catch {
      document.execCommand('copy');
    }
    el.focus();
    document.execCommand('delete');
    commitFocusedEditorHtml(el.innerHTML);
    showToast('Teks dipotong ke clipboard.');
  };

  const handleClipboardPaste = async () => {
    const el = manualEditorRef.current;
    if (!el || !activeSection) return;
    el.focus();
    try {
      const clipText = await navigator.clipboard.readText();
      if (!clipText) {
        showToast('Clipboard kosong.');
        return;
      }
      document.execCommand('insertText', false, clipText);
      commitFocusedEditorHtml(el.innerHTML);
      showToast('Teks ditempel dari clipboard.');
    } catch {
      showToast('Gunakan Ctrl+V untuk menempel jika browser membatasi akses clipboard.');
    }
  };

  const handleToggleFormatPainter = () => {
    if (formatPainterStyle) {
      setFormatPainterStyle(null);
      showToast('Painter Format dinonaktifkan.');
      return;
    }
    const captured: CapturedFormat = {
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      strikeThrough: document.queryCommandState('strikeThrough'),
      foreColor: document.queryCommandValue('foreColor') || undefined,
    };
    setFormatPainterStyle(captured);
    showToast('Painter Format aktif: blok teks target untuk menerapkan gaya.');
  };

  const handleApplyVisualStyle = (styleId: VisualStyleId) => {
    const el = manualEditorRef.current;
    if (!el || !activeSection) return;
    el.focus();
    setActiveVisualStyle(styleId);

    if (styleId === 'h1' || styleId === 'h2' || styleId === 'h3') {
      document.execCommand('formatBlock', false, `<${styleId}>`);
    } else if (styleId === 'quote') {
      document.execCommand('formatBlock', false, '<blockquote>');
    } else if (styleId === 'code') {
      const selText = window.getSelection()?.toString() || '// Tulis blok kode di sini';
      document.execCommand(
        'insertHTML',
        false,
        `<pre class="academic-codeblock"><code>${escapeHtml(selText)}</code></pre><p><br/></p>`
      );
    } else if (styleId === 'title' || styleId === 'subtitle') {
      document.execCommand('formatBlock', false, '<p>');
      const sel = window.getSelection();
      const anchor = sel?.anchorNode;
      const targetP =
        anchor instanceof HTMLElement ? anchor.closest('p') : anchor?.parentElement?.closest('p');
      if (targetP && el.contains(targetP)) {
        targetP.classList.add('no-indent');
        if (styleId === 'title') {
          targetP.style.fontSize = '20pt';
          targetP.style.fontWeight = '700';
          targetP.style.textAlign = 'center';
        } else {
          targetP.style.fontSize = '13pt';
          targetP.style.fontStyle = 'italic';
          targetP.style.color = '#475569';
          targetP.style.textAlign = 'center';
        }
      }
    } else {
      document.execCommand('formatBlock', false, '<p>');
      const sel = window.getSelection();
      const anchor = sel?.anchorNode;
      const targetP =
        anchor instanceof HTMLElement ? anchor.closest('p') : anchor?.parentElement?.closest('p');
      if (targetP && el.contains(targetP)) {
        if (styleId === 'no-spacing') {
          targetP.classList.add('no-spacing');
          targetP.classList.add('no-indent');
        } else {
          targetP.classList.remove('no-spacing');
          targetP.classList.remove('no-indent');
        }
      }
    }
    commitFocusedEditorHtml(el.innerHTML);
    refreshActiveFormats();
  };

  const handleEditorMouseUp = () => {
    refreshActiveFormats();
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && manualEditorRef.current?.contains(sel.anchorNode)) {
      setSelectedQuote(sel.toString().slice(0, 180));
    }

    if (!formatPainterStyle || !activeSection) return;
    if (!sel || sel.isCollapsed) return;
    const el = manualEditorRef.current;
    if (!el || !el.contains(sel.anchorNode)) return;

    if (formatPainterStyle.bold !== document.queryCommandState('bold')) {
      document.execCommand('bold');
    }
    if (formatPainterStyle.italic !== document.queryCommandState('italic')) {
      document.execCommand('italic');
    }
    if (formatPainterStyle.underline !== document.queryCommandState('underline')) {
      document.execCommand('underline');
    }
    if (formatPainterStyle.strikeThrough !== document.queryCommandState('strikeThrough')) {
      document.execCommand('strikeThrough');
    }
    if (formatPainterStyle.foreColor) {
      document.execCommand('foreColor', false, formatPainterStyle.foreColor);
    }
    commitFocusedEditorHtml(el.innerHTML);
    setFormatPainterStyle(null);
    refreshActiveFormats();
    showToast('Gaya Painter Format diterapkan.');
  };

  const handleApplyFontFamily = (font: string) => {
    updatePageSetup({ defaultFontFamily: font });
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && manualEditorRef.current?.contains(sel.anchorNode)) {
      handleExecManualCommand('fontName', font);
    }
  };

  const handleApplyFontSize = (pt: number) => {
    updatePageSetup({ defaultFontSizePt: pt });
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && manualEditorRef.current?.contains(sel.anchorNode)) {
      const spanHtml = `<span style="font-size:${pt}pt">${escapeHtml(sel.toString())}</span>`;
      handleExecManualCommand('insertHTML', spanHtml);
    }
  };

  const handleStepFontSize = (direction: 'up' | 'down') => {
    const current = doc.pageSetup.defaultFontSizePt || 12;
    const nextPt =
      direction === 'up' ? Math.min(72, current + 1) : Math.max(8, current - 1);
    handleApplyFontSize(nextPt);
    showToast(`Ukuran huruf diubah ke ${nextPt}pt.`);
  };

  const handleTransformCase = (mode: TextCaseMode) => {
    const el = manualEditorRef.current;
    if (!el || !activeSection) return;
    el.focus();
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && el.contains(sel.anchorNode)) {
      const transformed = applyTextCase(sel.toString(), mode);
      document.execCommand('insertText', false, transformed);
      commitFocusedEditorHtml(el.innerHTML);
      showToast('Kapitalisasi teks terpilih diperbarui.');
      return;
    }

    const anchor = sel?.anchorNode;
    const block =
      anchor instanceof HTMLElement
        ? anchor.closest('p, li, h1, h2, h3, blockquote')
        : anchor?.parentElement?.closest('p, li, h1, h2, h3, blockquote');
    if (block && el.contains(block) && block.textContent) {
      block.textContent = applyTextCase(block.textContent, mode);
      commitFocusedEditorHtml(el.innerHTML);
      showToast('Kapitalisasi paragraf diperbarui.');
    } else {
      showToast('Blok teks atau letakkan kursor pada paragraf untuk mengubah kapitalisasi.');
    }
  };

  const handleToggleFirstLineIndent = () => {
    const el = manualEditorRef.current;
    if (!el || !activeSection) return;
    const sel = window.getSelection();
    const anchor = sel?.anchorNode;
    const targetP =
      anchor instanceof HTMLElement
        ? anchor.closest('p')
        : anchor?.parentElement?.closest('p');
    if (targetP && el.contains(targetP)) {
      if (targetP.classList.contains('no-indent')) {
        targetP.classList.remove('no-indent');
        targetP.style.textIndent = '1.27cm';
      } else {
        targetP.classList.add('no-indent');
        targetP.style.textIndent = '0';
      }
      commitFocusedEditorHtml(el.innerHTML);
      showToast('First-line indent (1,27 cm) diperbarui.');
    } else {
      handleExecManualCommand('indent');
    }
  };

  const handleInsertMultilevelList = () => {
    if (!activeSection) return;
    handleInsertHtmlBlock(
      '<ol class="multilevel-list"><li>Pokok bahasan utama<ol><li>Rincian sub-poin pertama</li><li>Rincian sub-poin kedua</li></ol></li><li>Pokok bahasan lanjutan</li></ol><p><br/></p>',
      'Daftar bertingkat (Multilevel List) disisipkan.'
    );
  };

  const handleSelectAllEditor = () => {
    const el = manualEditorRef.current;
    if (!el) {
      showToast('Klik pada area kertas terlebih dahulu untuk memilih seluruh teks.');
      return;
    }
    el.focus();
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    showToast('Seluruh teks pada area aktif dipilih.');
  };

  const handleSortText = (order: 'asc' | 'desc' = 'asc') => {
    const el = manualEditorRef.current;
    if (!el || !activeSection) return;
    const mult = order === 'asc' ? 1 : -1;
    const labelDir = order === 'asc' ? 'A-Z' : 'Z-A';
    const sel = window.getSelection();
    const anchor = sel?.anchorNode;
    const listEl =
      anchor instanceof HTMLElement
        ? anchor.closest('ul, ol')
        : anchor?.parentElement?.closest('ul, ol');

    if (listEl && el.contains(listEl)) {
      const items = Array.from(listEl.children).filter((c) => c.tagName === 'LI');
      if (items.length < 2) {
        showToast('Daftar hanya memiliki 1 item.');
        return;
      }
      items.sort(
        (a, b) =>
          mult * (a.textContent || '').trim().localeCompare((b.textContent || '').trim(), 'id')
      );
      items.forEach((li) => listEl.appendChild(li));
      commitFocusedEditorHtml(el.innerHTML);
      showToast(`${items.length} item daftar diurutkan ${labelDir}.`);
      return;
    }

    const paragraphs = Array.from(el.children).filter(
      (c) =>
        c.tagName === 'P' &&
        !c.classList.contains('table-caption') &&
        stripHtml(c.innerHTML).length > 0
    );
    if (paragraphs.length < 2) {
      showToast('Perlu minimal 2 paragraf atau daftar poin untuk mengurutkan.');
      return;
    }
    const sorted = [...paragraphs].sort(
      (a, b) =>
        mult * (a.textContent || '').trim().localeCompare((b.textContent || '').trim(), 'id')
    );
    const parent = paragraphs[0].parentElement;
    if (parent) {
      sorted.forEach((p) => parent.appendChild(p));
      commitFocusedEditorHtml(el.innerHTML);
      showToast(`${sorted.length} paragraf diurutkan secara alfabetis (${labelDir}).`);
    }
  };

  const handleClearFormatting = () => {
    handleExecManualCommand('removeFormat');
    handleApplyVisualStyle('normal');
  };

  const handleInsertHtmlBlock = (htmlSnippet: string, toastText?: string) => {
    const target = getFocusedSection();
    if (!target) return;
    const el = manualEditorRef.current;
    const baseHtml =
      el && AUTO_OVERRIDE_KINDS.includes(target.kind) && !target.manualOverride
        ? el.innerHTML
        : target.contentHtml || '';
    const updatedHtml = `${baseHtml}${htmlSnippet}`;
    commitSurfaceHtml(target.id, updatedHtml);
    setSyncToken((t) => t + 1);
    showToast(toastText || 'Elemen berhasil disisipkan ke dokumen.');
  };

  const handleInsertBlankPage = () => {
    handleInsertHtmlBlock(
      '<hr class="page-break-marker" /><p class="no-indent"><br/></p><hr class="page-break-marker" /><p><br/></p>',
      'Halaman kosong (Blank Page) disisipkan.'
    );
  };

  const handleInsertTextBox = () => {
    handleInsertHtmlBlock(
      '<aside class="academic-textbox"><p><strong>Sorotan Akademik:</strong> Tuliskan ringkasan definisi, catatan penting, atau temuan utama di dalam kotak teks ini.</p></aside><p><br/></p>',
      'Kotak Teks / Sorotan Akademik disisipkan.'
    );
  };

  const handleInsertShape = async (shape: ShapeKind) => {
    const accent =
      DOC_ACCENT_HEX[doc.pageSetup.docAccentColor || 'ocean']?.primary || '#0B57D0';
    const soft =
      DOC_ACCENT_HEX[doc.pageSetup.docAccentColor || 'ocean']?.softBg || '#EDF2FA';
    const { buildInteractiveShapeHtml } = await import('./components/modals/WordShapesCatalog');
    const html = buildInteractiveShapeHtml(shape, soft, accent);
    handleInsertHtmlBlock(
      html,
      'Bentuk SVG interaktif disisipkan. Klik bentuk di kertas untuk mengubah teks atau warnanya.'
    );
  };

  const handleInsertBreak = (kind: BreakKind) => {
    if (kind === 'page') {
      handleInsertHtmlBlock('<hr class="page-break-marker" /><p><br/></p>', 'Page Break disisipkan.');
      return;
    }
    if (kind === 'column') {
      handleInsertHtmlBlock(
        '<hr class="column-break-marker" /><p><br/></p>',
        (doc.pageSetup.columns || 1) === 2
          ? 'Column Break disisipkan: konten berikutnya berpindah ke kolom kanan.'
          : 'Column Break disisipkan (aktifkan layout 2 Kolom untuk melihat perpindahan kolom).'
      );
      return;
    }
    if (kind === 'section-next') {
      handleInsertHtmlBlock(
        '<hr class="section-break-marker" data-section-break="nextPage" data-break-label="Pemisah Bagian (Next Page)" /><p><br/></p>',
        'Section Break (Next Page) disisipkan.'
      );
      return;
    }
    handleInsertHtmlBlock(
      '<hr class="section-break-marker" data-section-break="continuous" data-break-label="Pemisah Bagian (Continuous)" /><p><br/></p>',
      'Section Break (Continuous) disisipkan.'
    );
  };

  const handleInsertQuickPart = async (kind: QuickPartKind) => {
    const { buildQuickPartHtml } = await import('./components/modals/WordInsertBuilders');
    const html = buildQuickPartHtml(kind, doc.metadata);
    handleInsertHtmlBlock(html, 'Blok Quick Parts akademik berhasil disisipkan.');
  };

  const handleInsertWordArt = async (styleId: WordArtStyleId) => {
    const { buildWordArtHtml } = await import('./components/modals/WordInsertBuilders');
    const html = buildWordArtHtml(styleId);
    handleInsertHtmlBlock(html, 'WordArt disisipkan. Klik teks pada kertas untuk mengetik judul Anda.');
  };

  const handleInsertCrossReference = (label: string, targetSectionId: string) => {
    const safeLabel = escapeHtml(label);
    const refHtml = `<a href="#sec-${targetSectionId}" data-ref-section="${targetSectionId}" class="doc-crossref">${safeLabel}</a> `;
    const el = manualEditorRef.current;
    if (editorMode === 'manual' && el && activeSection) {
      el.focus();
      const inserted = document.execCommand('insertHTML', false, refHtml);
      if (inserted) {
        commitFocusedEditorHtml(el.innerHTML);
        showToast(`Rujuk silang "${label}" disisipkan.`);
        return;
      }
    }
    handleInsertHtmlBlock(`<p class="no-indent">${refHtml}</p>`, `Rujuk silang "${label}" disisipkan.`);
  };

  const handleEditSmartArt = (config: SmartArtConfig, onApplyHtml: (newHtml: string) => void) => {
    setSmartArtModalState({
      open: true,
      initialConfig: config,
      onApplyEdit: onApplyHtml,
    });
  };

  const handleEditChart = (config: ChartConfig, onApplyHtml: (newHtml: string) => void) => {
    setChartModalState({
      open: true,
      initialConfig: config,
      onApplyEdit: onApplyHtml,
    });
  };

  const handleEditDrawingCanvas = (
    config: DrawingCanvasConfig,
    onApplyHtml: (newHtml: string) => void
  ) => {
    setDrawingCanvasModalState({
      open: true,
      initialConfig: config,
      onApplyEdit: onApplyHtml,
    });
  };

  const handleToggleDropCap = () => {
    const el = manualEditorRef.current;
    const target = getActiveBlockElement();
    if (!el || !activeSection || !target) {
      showToast('Klik pada paragraf terlebih dahulu untuk mengaktifkan Drop Cap.');
      return;
    }
    if (target.classList.contains('drop-cap')) {
      target.classList.remove('drop-cap');
      target.classList.remove('no-indent');
      showToast('Drop Cap dinonaktifkan pada paragraf ini.');
    } else {
      target.classList.add('drop-cap');
      target.classList.add('no-indent');
      showToast('Drop Cap diterapkan pada huruf awal paragraf.');
    }
    commitFocusedEditorHtml(el.innerHTML);
  };

  const existingBookmarks = useMemo(() => {
    const html = activeSection?.contentHtml || '';
    const found: string[] = [];
    const regex = /data-bookmark="([^"]+)"/gi;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(html)) !== null) {
      if (match[1] && !found.includes(match[1])) found.push(match[1]);
    }
    return found;
  }, [activeSection?.contentHtml]);

  const handleInsertBookmark = (name: string) => {
    if (!activeSection) return;
    const safeName = escapeHtml(name);
    const slug = name.toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
    const html = `<span id="bm-${slug}" data-bookmark="${safeName}" class="doc-bookmark">#${safeName}</span> `;
    const el = manualEditorRef.current;
    if (editorMode === 'manual' && el) {
      el.focus();
      const inserted = document.execCommand('insertHTML', false, html);
      if (inserted) {
        commitFocusedEditorHtml(el.innerHTML);
        showToast(`Bookmark "${name}" disisipkan.`);
        return;
      }
    }
    handleInsertHtmlBlock(`<p class="no-indent">${html}</p>`, `Bookmark "${name}" disisipkan.`);
  };

  const handleJumpToBookmark = (name: string) => {
    const el = manualEditorRef.current;
    if (!el) {
      showToast('Buka mode sunting manual untuk melompat ke bookmark.');
      return;
    }
    const nodes = Array.from(el.querySelectorAll<HTMLElement>('[data-bookmark]'));
    const target = nodes.find((n) => n.getAttribute('data-bookmark') === name);
    if (!target) {
      showToast(`Bookmark "${name}" tidak ditemukan pada bagian aktif.`);
      return;
    }
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const sel = window.getSelection();
    if (sel) {
      const range = document.createRange();
      range.selectNodeContents(target);
      sel.removeAllRanges();
      sel.addRange(range);
    }
    showToast(`Melompat ke bookmark "${name}".`);
  };

  const handleInsertEndnote = () => {
    if (!activeSection) return;
    const matches = (activeSection.contentHtml || '').match(/class="academic-endnote"/g);
    const nextNum = (matches ? matches.length : 0) + 1;
    const markerHtml = `<sup>[e${nextNum}]</sup> `;
    const endnoteBlock = `<div class="academic-endnote"><sup>e${nextNum}</sup> Catatan akhir ke-${nextNum}: tuliskan keterangan rujukan tambahan atau lampiran ringkas di sini.</div>`;

    const el = manualEditorRef.current;
    if (editorMode === 'manual' && el) {
      el.focus();
      document.execCommand('insertHTML', false, markerHtml);
      const nextHtml = `${el.innerHTML}${endnoteBlock}`;
      updateSection(activeSection.id, { contentHtml: nextHtml });
      setSyncToken((t) => t + 1);
      showToast(`Catatan akhir [e${nextNum}] disisipkan.`);
      return;
    }
    handleInsertHtmlBlock(
      `<p>${markerHtml}</p>${endnoteBlock}`,
      `Catatan akhir [e${nextNum}] disisipkan.`
    );
  };

  const handleInsertCaption = (kind: 'gambar' | 'tabel', text: string) => {
    const safeText = escapeHtml(text);
    const html =
      kind === 'gambar'
        ? `<figure class="academic-figure"><figcaption>${safeText}</figcaption></figure><p><br/></p>`
        : `<p class="table-caption">${safeText}</p><p><br/></p>`;
    handleInsertHtmlBlock(
      html,
      `Caption "${text}" disisipkan & tersinkron ke Daftar ${kind === 'gambar' ? 'Gambar' : 'Tabel'}.`
    );
  };

  const handleApplyStyleSet = (setId: DocStyleSetId) => {
    if (setId === 'academic-classic') {
      updatePageSetup({
        defaultFontFamily: 'Times New Roman',
        defaultFontSizePt: 12,
        defaultLineSpacing: 1.5,
        docAccentColor: 'ocean',
      });
      showToast('Set Gaya "Akademik Klasik" (Times New Roman 12pt · 1.5) diterapkan.');
    } else if (setId === 'modern-clean') {
      updatePageSetup({
        defaultFontFamily: 'Calibri',
        defaultFontSizePt: 11,
        defaultLineSpacing: 1.15,
        docAccentColor: 'emerald',
      });
      showToast('Set Gaya "Modern Bersih" (Calibri 11pt · 1.15) diterapkan.');
    } else if (setId === 'journal-garamond') {
      updatePageSetup({
        defaultFontFamily: 'Garamond',
        defaultFontSizePt: 12,
        defaultLineSpacing: 1.15,
        docAccentColor: 'violet',
      });
      showToast('Set Gaya "Jurnal Garamond" (Garamond 12pt · 1.15) diterapkan.');
    } else {
      updatePageSetup({
        defaultFontFamily: 'Arial',
        defaultFontSizePt: 11,
        defaultLineSpacing: 1.15,
        docAccentColor: 'classic-black',
      });
      showToast('Set Gaya "Laporan Teknis" (Arial 11pt · 1.15) diterapkan.');
    }
  };

  const handleInsertCurrentDate = () => {
    if (!activeSection) return;
    const formattedDate = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const el = manualEditorRef.current;
    if (editorMode === 'manual' && el) {
      el.focus();
      const ok = document.execCommand('insertText', false, formattedDate);
      if (ok) {
        commitFocusedEditorHtml(el.innerHTML);
        showToast(`Tanggal "${formattedDate}" disisipkan.`);
        return;
      }
    }
    handleInsertHtmlBlock(`<p>${formattedDate}</p>`, `Tanggal "${formattedDate}" disisipkan.`);
  };

  const handleInsertHyperlink = ({ url, label }: { url: string; label: string }) => {
    if (!activeSection) return;
    const safeUrl = escapeHtml(url);
    const safeLabel = escapeHtml(label);
    const linkHtml = `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeLabel}</a>`;
    const el = manualEditorRef.current;

    if (editorMode === 'manual' && el) {
      el.focus();
      const sel = window.getSelection();
      if (savedSelectionRangeRef.current && sel) {
        sel.removeAllRanges();
        sel.addRange(savedSelectionRangeRef.current);
      }
      document.execCommand('insertHTML', false, linkHtml);
      commitFocusedEditorHtml(el.innerHTML);
      savedSelectionRangeRef.current = null;
      showToast(`Hyperlink "${label}" disisipkan.`);
      return;
    }

    handleInsertHtmlBlock(`<p>${linkHtml}</p>`, `Hyperlink "${label}" disisipkan.`);
  };

  const handleQuickInsertTable = (rows: number, cols: number) => {
    if (!activeSection) return;
    const prefix = getNextCaptionPrefix(doc.sections, activeSection.id, 'tabel');
    const headers = Array.from({ length: cols }, (_, idx) => `<th>Kolom ${idx + 1}</th>`).join('');
    const bodyRows = Array.from({ length: rows }, (_, rIdx) => {
      const cells = Array.from({ length: cols }, (_, cIdx) => `<td>Data ${rIdx + 1}.${cIdx + 1}</td>`).join('');
      return `<tr>${cells}</tr>`;
    }).join('');
    const html = `<p class="table-caption">${prefix} Data Penelitian</p><table class="academic-table"><thead><tr>${headers}</tr></thead><tbody>${bodyRows}</tbody></table><p><br/></p>`;
    handleInsertHtmlBlock(html, `Tabel ${rows} × ${cols} (${prefix}) disisipkan.`);
  };

  const handleInsertFootnote = () => {
    if (!activeSection) return;
    const nextNum = getNextFootnoteNumber(activeSection.contentHtml || '');
    const markerHtml = `<sup>[${nextNum}]</sup> `;
    const footnoteBlock = `<div class="academic-footnote"><sup>${nextNum}</sup> Catatan kaki ke-${nextNum}: tuliskan keterangan sumber atau penjelasan tambahan di sini.</div>`;

    const el = manualEditorRef.current;
    if (editorMode === 'manual' && el) {
      el.focus();
      document.execCommand('insertHTML', false, markerHtml);
      const nextHtml = `${el.innerHTML}${footnoteBlock}`;
      updateSection(activeSection.id, { contentHtml: nextHtml });
      setSyncToken((t) => t + 1);
      showToast(`Catatan kaki [${nextNum}] disisipkan.`);
      return;
    }

    const current = activeSection.contentHtml || '';
    const withMarker = current.endsWith('</p>')
      ? `${current.slice(0, -4)}${markerHtml}</p>`
      : `${current}<p>${markerHtml}</p>`;
    handleInsertHtmlBlock(`${withMarker}${footnoteBlock}`, `Catatan kaki [${nextNum}] disisipkan.`);
  };

  const handleInsertSymbol = (symbol: string) => {
    if (!activeSection) return;
    const el = manualEditorRef.current;
    if (editorMode === 'manual' && el) {
      el.focus();
      const ok = document.execCommand('insertText', false, symbol);
      if (ok) {
        commitFocusedEditorHtml(el.innerHTML);
        showToast(`Simbol "${symbol}" disisipkan.`);
        return;
      }
    }
    const current = activeSection.contentHtml || '';
    const nextHtml = current.endsWith('</p>')
      ? `${current.slice(0, -4)} ${symbol}</p>`
      : `${current}<p>${symbol}</p>`;
    updateSection(activeSection.id, { contentHtml: nextHtml });
    setSyncToken((t) => t + 1);
    showToast(`Simbol "${symbol}" disisipkan.`);
  };

  const handleInsertInlineCitation = (inlineText: string) => {
    if (!activeSection) return;
    const citationMarkup = ` <span class="inline-citation">${inlineText}</span> `;
    const el = manualEditorRef.current;
    if (editorMode === 'manual' && el) {
      el.focus();
      const inserted = document.execCommand('insertHTML', false, citationMarkup);
      if (inserted) {
        commitFocusedEditorHtml(el.innerHTML);
        showToast(`Sitasi ${inlineText} disisipkan.`);
        return;
      }
    }
    const current = activeSection.contentHtml || '';
    const nextHtml = current.endsWith('</p>')
      ? `${current.slice(0, -4)}${citationMarkup}</p>`
      : `${current}<p>${citationMarkup.trim()}</p>`;
    updateSection(activeSection.id, { contentHtml: nextHtml });
    setSyncToken((t) => t + 1);
    showToast(`Sitasi ${inlineText} disisipkan.`);
  };

  const handleCreateAndInsertCitation = (
    item: Omit<BibliographyItem, 'id'>,
    style: CitationStyle
  ) => {
    const newItem: BibliographyItem = { ...item, id: `bib-${Date.now()}` };
    const nextBib = [...doc.bibliography, newItem];
    const sorted = sortBibliography(nextBib);
    const idx = sorted.findIndex((b) => b.id === newItem.id);
    const inline = formatCitationInline(newItem, style, idx >= 0 ? idx + 1 : sorted.length);

    setDoc((prev) => ({
      ...prev,
      citationStyle: style,
      updatedAt: new Date().toISOString(),
      bibliography: nextBib,
    }));
    handleInsertInlineCitation(inline);
  };

  // References: refresh auto indexes
  const handleRefreshAutoIndexes = () => {
    setSyncToken((t) => t + 1);
    showToast(
      `Indeks diperbarui: ${tocEntries.length} Daftar Isi, ${figures.length} Gambar, ${tables.length} Tabel.`
    );
  };

  // Review: Comments & Track Changes
  const handleAddComment = (payload: {
    sectionId: string;
    author: string;
    text: string;
    quote?: string;
  }) => {
    const newComment: ReviewComment = {
      id: `cmt-${Date.now()}`,
      sectionId: payload.sectionId,
      author: payload.author,
      quote: payload.quote,
      text: payload.text,
      createdAt: new Date().toISOString(),
      resolved: false,
    };
    setDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      comments: [newComment, ...(prev.comments || [])],
    }));
    setSelectedQuote('');
    showToast('Komentar revisi ditambahkan.');
  };

  const handleToggleResolveComment = (commentId: string) => {
    setDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      comments: (prev.comments || []).map((c) =>
        c.id === commentId ? { ...c, resolved: !c.resolved } : c
      ),
    }));
  };

  const handleDeleteComment = (commentId: string) => {
    setDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      comments: (prev.comments || []).filter((c) => c.id !== commentId),
    }));
    showToast('Komentar dihapus.');
  };

  const handleToggleTrackChanges = () => {
    const next = !doc.trackChangesEnabled;
    setDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      trackChangesEnabled: next,
    }));
    showToast(
      next
        ? 'Track Changes aktif: ketikan baru ditandai biru dan penghapusan dicoret merah.'
        : 'Track Changes dinonaktifkan.'
    );
  };

  const handleMarkTrackedDeletion = () => {
    const el = manualEditorRef.current;
    const sel = window.getSelection();
    if (!el || !activeSection || !sel || sel.isCollapsed || !el.contains(sel.anchorNode)) {
      showToast('Blok teks di kertas untuk menandai penghapusan revisi.');
      return;
    }
    const safe = escapeHtml(sel.toString());
    el.focus();
    document.execCommand('insertHTML', false, `<del class="track-del">${safe}</del>`);
    commitFocusedEditorHtml(el.innerHTML);
    showToast('Teks ditandai sebagai penghapusan revisi.');
  };

  const handleNavigateTrackedChange = (direction: 'prev' | 'next') => {
    const el = manualEditorRef.current;
    if (!el) {
      showToast('Pilih bagian isi (Bab/Sub-bab) untuk menavigasi revisi.');
      return;
    }
    const changes = Array.from(el.querySelectorAll<HTMLElement>('ins.track-ins, del.track-del'));
    if (changes.length === 0) {
      showToast('Tidak ada revisi Track Changes pada bagian ini.');
      return;
    }
    changes.forEach((node) => node.classList.remove('track-active-focus'));

    let nextIdx = activeRevisionIdxRef.current;
    if (direction === 'next') {
      nextIdx = (nextIdx + 1) % changes.length;
    } else {
      nextIdx = nextIdx <= 0 ? changes.length - 1 : nextIdx - 1;
    }
    activeRevisionIdxRef.current = nextIdx;

    const target = changes[nextIdx];
    target.classList.add('track-active-focus');
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });

    const sel = window.getSelection();
    if (sel) {
      const range = document.createRange();
      range.selectNodeContents(target);
      sel.removeAllRanges();
      sel.addRange(range);
    }

    const kindLabel = target.tagName.toLowerCase() === 'ins' ? 'Penambahan' : 'Penghapusan';
    showToast(`Revisi ${nextIdx + 1} dari ${changes.length} (${kindLabel}).`);
  };

  const handleAcceptCurrentChange = () => {
    const el = manualEditorRef.current;
    if (!el || !activeSection) return;
    const target =
      (el.querySelector('ins.track-ins.track-active-focus, del.track-del.track-active-focus') as HTMLElement | null) ||
      (el.querySelector('ins.track-ins, del.track-del') as HTMLElement | null);
    if (!target) {
      showToast('Tidak ada revisi Track Changes yang dipilih pada bagian ini.');
      return;
    }
    if (target.tagName.toLowerCase() === 'del') {
      target.remove();
    } else {
      const parent = target.parentNode;
      if (parent) {
        while (target.firstChild) parent.insertBefore(target.firstChild, target);
        target.remove();
      }
    }
    commitFocusedEditorHtml(el.innerHTML);
    showToast('1 revisi diterima.');
  };

  const handleRejectCurrentChange = () => {
    const el = manualEditorRef.current;
    if (!el || !activeSection) return;
    const target =
      (el.querySelector('ins.track-ins.track-active-focus, del.track-del.track-active-focus') as HTMLElement | null) ||
      (el.querySelector('ins.track-ins, del.track-del') as HTMLElement | null);
    if (!target) {
      showToast('Tidak ada revisi Track Changes yang dipilih pada bagian ini.');
      return;
    }
    if (target.tagName.toLowerCase() === 'ins') {
      target.remove();
    } else {
      const parent = target.parentNode;
      if (parent) {
        while (target.firstChild) parent.insertBefore(target.firstChild, target);
        target.remove();
      }
    }
    commitFocusedEditorHtml(el.innerHTML);
    showToast('1 revisi ditolak.');
  };

  const handleNavigateComment = (direction: 'prev' | 'next') => {
    const list = doc.comments || [];
    if (list.length === 0) {
      setCommentsPanelOpen(true);
      showToast('Belum ada komentar pada dokumen ini.');
      return;
    }
    let nextIdx = activeCommentIdxRef.current;
    if (direction === 'next') {
      nextIdx = (nextIdx + 1) % list.length;
    } else {
      nextIdx = nextIdx <= 0 ? list.length - 1 : nextIdx - 1;
    }
    activeCommentIdxRef.current = nextIdx;
    const target = list[nextIdx];
    setCommentsPanelOpen(true);
    if (target.sectionId !== activeSection.id) {
      handleSelectSection(target.sectionId);
    }
    showToast(`Komentar ${nextIdx + 1} dari ${list.length} (${target.author}).`);
  };

  // Mail Merge (Surat Tab)
  const mailMergeRecipients = useMemo(
    () =>
      doc.mailMergeRecipients && doc.mailMergeRecipients.length > 0
        ? doc.mailMergeRecipients
        : DEFAULT_MAIL_MERGE_RECIPIENTS,
    [doc.mailMergeRecipients]
  );

  const safeMailMergeIndex = Math.min(mailMergeIndex, Math.max(0, mailMergeRecipients.length - 1));
  const activeMailMergeRecipient = mailMergePreview
    ? mailMergeRecipients[safeMailMergeIndex] || null
    : null;

  const handleSaveMailMergeRecipients = (next: MailMergeRecipient[]) => {
    setDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      mailMergeRecipients: next,
    }));
    setMailMergeIndex(0);
    showToast(`Data penerima Mail Merge disimpan (${next.length} penerima).`);
  };

  const handleInsertMailMergeField = (fieldTag: string) => {
    if (!activeSection) return;
    if (mailMergePreview) setMailMergePreview(false);
    const el = manualEditorRef.current;
    if (el) {
      el.focus();
      const inserted = document.execCommand('insertText', false, fieldTag);
      if (inserted) {
        commitFocusedEditorHtml(el.innerHTML);
        showToast(`Field ${fieldTag} disisipkan.`);
        return;
      }
    }
    handleInsertHtmlBlock(`<p>${fieldTag}</p>`, `Field ${fieldTag} disisipkan.`);
  };

  const handleNavigateMailMerge = (target: 'first' | 'prev' | 'next' | 'last') => {
    const count = mailMergeRecipients.length;
    if (count === 0) return;
    setMailMergeIndex((prev) => {
      if (target === 'first') return 0;
      if (target === 'last') return count - 1;
      if (target === 'prev') return prev <= 0 ? count - 1 : prev - 1;
      return (prev + 1) % count;
    });
  };

  const handlePrintAllMailMerge = () => {
    setMailMergePrintRecipients(mailMergeRecipients);
    const cleanup = () => {
      setMailMergePrintRecipients(null);
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.setTimeout(() => {
      window.print();
    }, 80);
    window.setTimeout(cleanup, 15000);
    showToast(`Menyiapkan cetak massal untuk ${mailMergeRecipients.length} penerima...`);
  };

  // Spell Check & PUEBI Scanner
  const puebiIssues = useMemo(
    () => scanHtmlForPuebiIssues(activeSection?.contentHtml || ''),
    [activeSection?.contentHtml]
  );

  const handleFixOnePuebiIssue = (issue: PuebiIssue) => {
    if (!activeSection) return;
    const escaped = issue.original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?![^<]*>)${escaped}`, 'i');
    const nextHtml = activeSection.contentHtml.replace(regex, issue.suggestion);
    updateSection(activeSection.id, { contentHtml: nextHtml });
    setSyncToken((t) => t + 1);
    showToast(`Diperbaiki: "${issue.original.trim() || 'spasi ganda'}" -> "${issue.suggestion.trim() || '1 spasi'}".`);
  };

  const handleFixAllPuebiIssues = () => {
    if (!activeSection || puebiIssues.length === 0) return;
    let nextHtml = activeSection.contentHtml;
    puebiIssues.forEach((issue) => {
      const escaped = issue.original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?![^<]*>)${escaped}`, 'gi');
      nextHtml = nextHtml.replace(regex, issue.suggestion);
    });
    updateSection(activeSection.id, { contentHtml: nextHtml });
    setSyncToken((t) => t + 1);
    showToast(`${puebiIssues.length} temuan ejaan & PUEBI diperbaiki.`);
  };

  // Read Aloud (SpeechSynthesis id-ID)
  const handleToggleReadAloud = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast('Browser ini belum mendukung fitur Baca Lantang (SpeechSynthesis).');
      return;
    }
    const synth = window.speechSynthesis;
    if (speechStatus === 'speaking') {
      synth.pause();
      setSpeechStatus('paused');
      showToast('Baca Lantang dijeda.');
      return;
    }
    if (speechStatus === 'paused') {
      synth.resume();
      setSpeechStatus('speaking');
      showToast('Baca Lantang dilanjutkan.');
      return;
    }
    const plain = `${activeSection.title}. ${stripHtml(activeSection.contentHtml || '')}`.trim();
    if (!plain) {
      showToast('Tidak ada teks untuk dibacakan pada bagian ini.');
      return;
    }
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(plain);
    utterance.lang = 'id-ID';
    utterance.rate = 1.0;
    utterance.onend = () => setSpeechStatus('idle');
    utterance.onerror = () => setSpeechStatus('idle');
    setSpeechStatus('speaking');
    synth.speak(utterance);
    showToast(`Membacakan "${activeSection.title}"...`);
  };

  const handleStopReadAloud = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeechStatus('idle');
    showToast('Baca Lantang dihentikan.');
  };

  // Zoom Page Width / Auto-Fit (StatusBar & Tampilan Tab)
  const handleZoomPageWidth = () => {
    const container = mainScrollRef.current;
    if (!container) return;
    const dim = getPaperDimensionsMm(
      doc.pageSetup.paperSize,
      doc.pageSetup.orientation || 'portrait'
    );
    const paperPx = dim.widthMm * 3.7795275591;
    const availablePx = Math.max(260, container.clientWidth - (showRulers ? 72 : 28));
    const rawPct = Math.floor(((availablePx / paperPx) * 100) / 5) * 5;
    const clamped = Math.min(150, Math.max(35, rawPct));
    setZoomPercent(clamped);
    showToast(`Zoom disesuaikan ke Lebar Layar (${clamped}%).`);
  };

  const handleQuickFindText = (query: string) => {
    setExternalFindQuery(query);
    setExternalQueryToken((t) => t + 1);
    setFindReplaceOpen(true);
    setTemplatePanelOpen(false);
  };

  const handleAcceptAllTrackedChanges = () => {
    if (!activeSection) return;
    const parser = new DOMParser();
    const parsed = parser.parseFromString(`<div>${activeSection.contentHtml}</div>`, 'text/html');
    const root = parsed.body.firstElementChild;
    if (!root) return;

    const delNodes = root.querySelectorAll('del.track-del');
    const insNodes = root.querySelectorAll('ins.track-ins');
    if (delNodes.length === 0 && insNodes.length === 0) {
      showToast('Tidak ada revisi Track Changes pada bagian ini.');
      return;
    }
    delNodes.forEach((n) => n.remove());
    insNodes.forEach((n) => {
      const parent = n.parentNode;
      if (!parent) return;
      while (n.firstChild) parent.insertBefore(n.firstChild, n);
      n.remove();
    });
    activeRevisionIdxRef.current = -1;
    updateSection(activeSection.id, { contentHtml: root.innerHTML });
    setSyncToken((t) => t + 1);
    showToast('Semua revisi pada bagian ini diterima.');
  };

  const handleRejectAllTrackedChanges = () => {
    if (!activeSection) return;
    const parser = new DOMParser();
    const parsed = parser.parseFromString(`<div>${activeSection.contentHtml}</div>`, 'text/html');
    const root = parsed.body.firstElementChild;
    if (!root) return;

    const delNodes = root.querySelectorAll('del.track-del');
    const insNodes = root.querySelectorAll('ins.track-ins');
    if (delNodes.length === 0 && insNodes.length === 0) {
      showToast('Tidak ada revisi Track Changes pada bagian ini.');
      return;
    }
    insNodes.forEach((n) => n.remove());
    delNodes.forEach((n) => {
      const parent = n.parentNode;
      if (!parent) return;
      while (n.firstChild) parent.insertBefore(n.firstChild, n);
      n.remove();
    });
    activeRevisionIdxRef.current = -1;
    updateSection(activeSection.id, { contentHtml: root.innerHTML });
    setSyncToken((t) => t + 1);
    showToast('Semua revisi pada bagian ini ditolak dan dikembalikan.');
  };

  // Find & Replace
  const handleReplaceOne = (findText: string, replaceText: string): boolean => {
    if (!activeSection || !findText.trim()) return false;
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?![^<]*>)${escaped}`, 'i');
    if (!regex.test(activeSection.contentHtml)) return false;
    const nextHtml = activeSection.contentHtml.replace(regex, replaceText);
    updateSection(activeSection.id, { contentHtml: nextHtml });
    setSyncToken((t) => t + 1);
    return true;
  };

  const handleReplaceAll = (findText: string, replaceText: string): number => {
    if (!activeSection || !findText.trim()) return 0;
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?![^<]*>)${escaped}`, 'gi');
    let count = 0;
    const nextHtml = activeSection.contentHtml.replace(regex, () => {
      count += 1;
      return replaceText;
    });
    if (count > 0) {
      updateSection(activeSection.id, { contentHtml: nextHtml });
      setSyncToken((t) => t + 1);
    }
    return count;
  };

  // Export handlers
  const handleExportDocx = async () => {
    try {
      setIsExporting(true);
      const { exportDocumentToDocx } = await import('./utils/docxExporter');
      const fileName = await exportDocumentToDocx(doc);
      showToast(`Dokumen berhasil diunduh: ${fileName}`);
    } catch {
      showToast('Gagal mengekspor .DOCX. Silakan coba lagi.');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const handleExportMarkdown = async () => {
    try {
      const { exportDocumentToMarkdownFile } = await import('./utils/docxExporter');
      const fileName = exportDocumentToMarkdownFile(doc);
      showToast(`Markdown berhasil diunduh: ${fileName}`);
    } catch {
      showToast('Gagal mengunduh file Markdown.');
    }
  };

  const handleCopyPlainText = async () => {
    const plain = documentToPlainText(doc);
    try {
      await navigator.clipboard.writeText(plain);
      showToast('Seluruh teks dokumen disalin ke clipboard.');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = plain;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('Seluruh teks dokumen disalin ke clipboard.');
    }
  };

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

  const activePageInfo = pageMap[activeSection.id];
  const scaleFactor = zoomPercent / 100;
  const activeAccentHex =
    DOC_ACCENT_HEX[doc.pageSetup.docAccentColor || 'ocean']?.primary || '#0B57D0';

  const quickCommands: QuickCommandItem[] = useMemo(
    () => [
      {
        id: 'cmd-docx',
        label: 'Ekspor Microsoft Word (.DOCX)',
        category: 'File',
        keywords: 'download simpan export word docx',
        action: handleExportDocx,
      },
      {
        id: 'cmd-pdf',
        label: 'Cetak / Simpan PDF',
        category: 'File',
        keywords: 'print cetak pdf',
        action: handlePrintPdf,
      },
      {
        id: 'cmd-import',
        label: 'Buka / Impor Dokumen (.DOCX, .MD, .TXT, .JSON)',
        category: 'File',
        keywords: 'open import buka file',
        action: handleTriggerImportFile,
      },
      {
        id: 'cmd-preset',
        label: 'Galeri Preset Dokumen (Skripsi, Makalah, Soal Ujian 2 Kolom)',
        category: 'Desain',
        keywords: 'preset template skripsi soal ujian makalah galeri',
        action: () => setTemplateModalOpen(true),
      },
      {
        id: 'cmd-table',
        label: 'Sisipkan Tabel Akademik',
        category: 'Sisipkan',
        keywords: 'insert table tabel baris kolom',
        action: () => {
          setActiveTab('insert');
          setTableModalOpen(true);
        },
      },
      {
        id: 'cmd-image',
        label: 'Sisipkan Gambar & Caption',
        category: 'Sisipkan',
        keywords: 'insert image foto gambar',
        action: () => {
          setActiveTab('insert');
          setImageModalOpen(true);
        },
      },
      {
        id: 'cmd-chart',
        label: 'Sisipkan Grafik Batang (Chart SVG)',
        category: 'Sisipkan',
        keywords: 'chart grafik batang diagram',
        action: () => {
          setActiveTab('insert');
          setChartModalState({ open: true, initialConfig: null, onApplyEdit: null });
        },
      },
      {
        id: 'cmd-bookmark',
        label: 'Kelola Penanda (Bookmark)',
        category: 'Sisipkan',
        keywords: 'bookmark penanda lompat',
        action: () => {
          setActiveTab('insert');
          setBookmarkModalOpen(true);
        },
      },
      {
        id: 'cmd-equation',
        label: 'Sisipkan Persamaan / Rumus Ilmiah',
        category: 'Sisipkan',
        keywords: 'equation rumus matematika',
        action: () => {
          setActiveTab('insert');
          setEquationModalOpen(true);
        },
      },
      {
        id: 'cmd-citation',
        label: 'Sisipkan Sitasi & Daftar Pustaka (APA / IEEE)',
        category: 'Referensi',
        keywords: 'citation sitasi referensi daftar pustaka',
        action: () => {
          setActiveTab('references');
          setCitationModalOpen(true);
        },
      },
      {
        id: 'cmd-pagesetup',
        label: 'Pengaturan Halaman, Margin, Ukuran Kertas & Kolom',
        category: 'Tata Letak',
        keywords: 'page setup margin a4 f4 letter kolom landscape',
        action: () => setPageSetupModalOpen(true),
      },
      {
        id: 'cmd-2col',
        label: 'Aktifkan Layout 2 Kolom (Jurnal / Soal Ujian)',
        category: 'Tata Letak',
        keywords: '2 kolom columns soal ujian jurnal',
        action: () => {
          updatePageSetup({ columns: 2 });
          showToast('Layout diubah ke 2 Kolom.');
        },
      },
      {
        id: 'cmd-mailmerge',
        label: 'Kelola Data Penerima Mail Merge',
        category: 'Surat',
        keywords: 'mail merge surat massal penerima',
        action: () => {
          setActiveTab('mailings');
          setMailMergeModalOpen(true);
        },
      },
      {
        id: 'cmd-spell',
        label: 'Periksa Ejaan & PUEBI Dasar',
        category: 'Tinjauan',
        keywords: 'spell check ejaan puebi kbbi typo',
        action: () => {
          setActiveTab('review');
          setSpellCheckModalOpen(true);
        },
      },
      {
        id: 'cmd-readaloud',
        label: 'Baca Lantang Bagian Aktif (Read Aloud)',
        category: 'Tinjauan',
        keywords: 'read aloud baca suara speech',
        action: handleToggleReadAloud,
      },
      {
        id: 'cmd-track',
        label: 'Aktifkan / Matikan Track Changes (Lacak Perubahan)',
        category: 'Tinjauan',
        keywords: 'track changes lacak perubahan revisi',
        action: handleToggleTrackChanges,
      },
      {
        id: 'cmd-readmode',
        label: 'Mode Baca Layar Penuh (Read Mode)',
        category: 'Tampilan',
        keywords: 'read mode baca layar penuh',
        action: () => setReadMode((r) => !r),
      },
      {
        id: 'cmd-gridlines',
        label: 'Tampilkan / Sembunyikan Garis Kisi (Gridlines)',
        category: 'Tampilan',
        keywords: 'gridlines garis kisi penggaris',
        action: () => setShowGridlines((g) => !g),
      },
      {
        id: 'cmd-shortcuts',
        label: 'Daftar Pintasan Keyboard & Panduan AwanDocs',
        category: 'Bantuan',
        keywords: 'help bantuan shortcuts pintasan keyboard panduan',
        action: () => setHelpModalState({ open: true, tab: 'shortcuts' }),
      },
    ],
    [doc, speechStatus, activeSection]
  );

  const hideChrome = focusMode || readMode;

  // ===== MS Word Desktop 1:1 Extended Handlers =====
  const handlePasteWithMode = async (mode: 'keep' | 'merge' | 'plain') => {
    const el = manualEditorRef.current;
    if (!el || !activeSection) return;
    el.focus();
    try {
      if (mode !== 'plain' && navigator.clipboard.read) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          if (item.types.includes('text/html')) {
            const blob = await item.getType('text/html');
            const rawHtml = await blob.text();
            const plainFallback = item.types.includes('text/plain')
              ? await (await item.getType('text/plain')).text()
              : '';
            const htmlText =
              mode === 'merge'
                ? sanitizePastedHtml(rawHtml, plainFallback)
                : sanitizePastedHtml(rawHtml, plainFallback);
            document.execCommand('insertHTML', false, htmlText);
            commitFocusedEditorHtml(el.innerHTML);
            showToast(
              mode === 'keep'
                ? 'Ditempel rapi dengan Smart Paste Sanitizer.'
                : 'Ditempel (Gabungkan Format).'
            );
            return;
          }
        }
      }
      const txt = await navigator.clipboard.readText();
      if (!txt) {
        showToast('Clipboard kosong.');
        return;
      }
      const cleanHtml = plainTextToSanitizedHtml(txt);
      document.execCommand('insertHTML', false, cleanHtml || escapeHtml(txt));
      commitFocusedEditorHtml(el.innerHTML);
      showToast('Ditempel tanpa format (Ctrl+Shift+V).');
    } catch {
      showToast('Gunakan Ctrl+V atau Ctrl+Shift+V langsung di kertas jika browser membatasi akses clipboard.');
    }
  };

  const handleCopyAsMarkdown = async () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      showToast('Blok teks terlebih dahulu untuk menyalin sebagai Markdown.');
      return;
    }
    const container = document.createElement('div');
    container.appendChild(sel.getRangeAt(0).cloneContents());
    const md = container.innerHTML
      .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n')
      .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n')
      .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n')
      .replace(/<(strong|b)[^>]*>(.*?)<\/\1>/gi, '**$2**')
      .replace(/<(em|i)[^>]*>(.*?)<\/\1>/gi, '*$2*')
      .replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n')
      .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n')
      .replace(/<[^>]+>/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    try {
      await navigator.clipboard.writeText(md || sel.toString());
      showToast('Teks terpilih disalin dalam format Markdown.');
    } catch {
      showToast('Gagal mengakses clipboard browser.');
    }
  };

  const handleCopyLinkToLocation = async () => {
    const url = `${window.location.origin}${window.location.pathname}#section-${activeSection.id}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Tautan bagian "${activeSection.title}" disalin.`);
    } catch {
      showToast(`Anchor lokasi: #section-${activeSection.id}`);
    }
  };

  const handleApplyUnderlineStyle = (style: 'solid' | 'double' | 'dashed') => {
    const el = manualEditorRef.current;
    const sel = window.getSelection();
    if (!el || !sel || sel.isCollapsed) {
      showToast('Blok teks terlebih dahulu untuk menerapkan gaya garis bawah.');
      return;
    }
    const txt = escapeHtml(sel.toString());
    document.execCommand('insertHTML', false, `<span style="text-decoration:underline ${style};">${txt}</span>`);
    commitFocusedEditorHtml(el.innerHTML);
  };

  const handleApplyTextEffect = (effect: TextEffectId) => {
    const el = manualEditorRef.current;
    const sel = window.getSelection();
    if (!el) return;

    if (effect === 'clear') {
      if (sel && !sel.isCollapsed && el.contains(sel.anchorNode)) {
        const plain = sel.toString();
        el.focus();
        document.execCommand('insertText', false, plain);
        commitFocusedEditorHtml(el.innerHTML);
        showToast('Efek teks dihapus dari teks terpilih.');
        return;
      }
      const anchorEl =
        sel?.anchorNode instanceof HTMLElement
          ? sel.anchorNode.closest('[data-text-effect]')
          : sel?.anchorNode?.parentElement?.closest('[data-text-effect]');
      if (anchorEl && el.contains(anchorEl)) {
        anchorEl.replaceWith(document.createTextNode(anchorEl.textContent || ''));
        commitFocusedEditorHtml(el.innerHTML);
        showToast('Efek teks dihapus.');
      } else {
        showToast('Blok teks berefek terlebih dahulu untuk menghapus efek teks.');
      }
      return;
    }

    if (!sel || sel.isCollapsed || !el.contains(sel.anchorNode)) {
      showToast('Blok teks terlebih dahulu untuk menerapkan efek tipografi.');
      return;
    }
    const preset = TEXT_EFFECT_PRESETS.find((p) => p.id === effect);
    if (!preset) return;
    const txt = escapeHtml(sel.toString());
    el.focus();
    document.execCommand(
      'insertHTML',
      false,
      `<span data-text-effect="${preset.id}" style="${preset.inlineCss}">${txt}</span>`
    );
    commitFocusedEditorHtml(el.innerHTML);
    showToast(`Efek "${preset.label}" diterapkan.`);
  };

  const handleApplyFontDetail = (cfg: FontDetailConfig) => {
    const el = manualEditorRef.current;
    const sel = window.getSelection();
    if (!el) return;
    if (sel && !sel.isCollapsed && el.contains(sel.anchorNode)) {
      const txt = escapeHtml(sel.toString());
      const styles = [
        `font-family:'${cfg.fontFamily}', serif`,
        `font-size:${cfg.fontSizePt}pt`,
        `color:${cfg.color}`,
        cfg.bold ? 'font-weight:700' : '',
        cfg.italic ? 'font-style:italic' : '',
        cfg.underlineStyle !== 'none' ? `text-decoration:underline ${cfg.underlineStyle}` : '',
        cfg.allCaps ? 'text-transform:uppercase' : '',
        cfg.textEffect === 'outline' ? '-webkit-text-stroke:0.75px #0B57D0' : '',
        cfg.textEffect === 'shadow' ? 'text-shadow:2px 2px 3px rgba(15,23,42,0.35)' : '',
        cfg.textEffect === 'glow' ? 'text-shadow:0 0 8px rgba(11,87,208,0.55)' : '',
      ]
        .filter(Boolean)
        .join(';');
      document.execCommand('insertHTML', false, `<span style="${styles}">${txt}</span>`);
      commitFocusedEditorHtml(el.innerHTML);
    } else {
      updatePageSetup({ defaultFontFamily: cfg.fontFamily, defaultFontSizePt: cfg.fontSizePt });
    }
    showToast('Pengaturan Font detail diterapkan.');
  };

  const handleApplyParagraphDetail = (patch: {
    align: 'left' | 'center' | 'right' | 'justify';
    indentLeftCm: number;
    indentRightCm: number;
    firstLineCm: number;
    beforePt: number;
    afterPt: number;
    lineSpacing: number;
  }) => {
    const el = manualEditorRef.current;
    const blk = getActiveBlockElement();
    if (el && blk) {
      blk.style.textAlign = patch.align;
      blk.style.marginLeft = `${patch.indentLeftCm}cm`;
      blk.style.marginRight = `${patch.indentRightCm}cm`;
      blk.style.textIndent = `${patch.firstLineCm}cm`;
      blk.style.marginTop = `${patch.beforePt}pt`;
      blk.style.marginBottom = `${patch.afterPt}pt`;
      blk.style.lineHeight = String(patch.lineSpacing);
      commitFocusedEditorHtml(el.innerHTML);
    }
    updatePageSetup({
      paragraphIndentLeftCm: patch.indentLeftCm,
      paragraphIndentRightCm: patch.indentRightCm,
      paragraphSpacingBeforePt: patch.beforePt,
      paragraphSpacingAfterPt: patch.afterPt,
      defaultLineSpacing: patch.lineSpacing,
    });
    showToast('Pengaturan Paragraf detail diterapkan.');
  };

  const handleInsertNumberingStyle = (
    listType: 'decimal' | 'lower-alpha' | 'upper-alpha' | 'upper-roman' | 'lower-roman'
  ) => {
    handleInsertHtmlBlock(
      `<ol style="list-style-type:${listType};"><li>Poin pertama</li><li>Poin kedua</li></ol><p><br/></p>`,
      `Daftar penomoran (${listType}) disisipkan.`
    );
  };

  const handleApplyCoverPreset = (preset: 'skripsi' | 'makalah' | 'laporan' | 'modern') => {
    const typeMap = {
      skripsi: 'SKRIPSI',
      makalah: 'MAKALAH',
      laporan: 'LAPORAN PRAKTIKUM',
      modern: 'DOKUMEN MODERN',
    };
    updateMetadata({ documentType: typeMap[preset] });
    handleJumpToSectionKind('cover');
    showToast(`Gaya halaman sampul "${typeMap[preset]}" diterapkan.`);
  };

  const handleCaptureScreenshot = async () => {
    try {
      if (navigator.mediaDevices && 'getDisplayMedia' in navigator.mediaDevices) {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const video = document.createElement('video');
        video.srcObject = stream;
        await video.play();
        const canvas = document.createElement('canvas');
        canvas.width = Math.min(1280, video.videoWidth || 1024);
        canvas.height = Math.round((canvas.width / Math.max(1, video.videoWidth || 1024)) * (video.videoHeight || 640));
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
        stream.getTracks().forEach((t) => t.stop());
        const pngUrl = canvas.toDataURL('image/png');
        handleInsertHtmlBlock(
          `<figure class="academic-figure"><img src="${pngUrl}" alt="Tangkapan Layar" style="width:86%;height:auto;" /><figcaption>${nextFigurePrefix} Tangkapan Layar</figcaption></figure><p><br/></p>`,
          'Tangkapan layar berhasil disisipkan.'
        );
        return;
      }
    } catch {
      // Fallback to clipboard image check
    }
    try {
      if (navigator.clipboard.read) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imgType = item.types.find((t) => t.startsWith('image/'));
          if (imgType) {
            const blob = await item.getType(imgType);
            const reader = new FileReader();
            reader.onload = () => {
              handleInsertHtmlBlock(
                `<figure class="academic-figure"><img src="${String(reader.result)}" alt="Screenshot Clipboard" style="width:86%;height:auto;" /><figcaption>${nextFigurePrefix} Screenshot</figcaption></figure><p><br/></p>`,
                'Gambar dari clipboard berhasil disisipkan.'
              );
            };
            reader.readAsDataURL(blob);
            return;
          }
        }
      }
    } catch {
      // ignore
    }
    showToast('Tangkapan layar dibatalkan. Anda juga bisa menyisipkan gambar lewat tombol Gambar.');
  };

  const handleInsertObjectFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      if (file.name.toLowerCase().endsWith('.docx')) {
        const { importDocumentFile } = await import('./utils/documentImporter');
        const imported = await importDocumentFile(file);
        const bodyHtml = imported.document.sections
          .filter((s) => s.contentHtml)
          .map((s) => s.contentHtml)
          .join('');
        handleInsertHtmlBlock(bodyHtml || '<p>(File kosong)</p>', `Teks dari "${file.name}" disisipkan.`);
      } else {
        const text = await file.text();
        const html = text
          .split(/\r?\n\r?\n/)
          .filter((p) => p.trim())
          .map((p) => `<p>${escapeHtml(p.trim()).replace(/\n/g, '<br/>')}</p>`)
          .join('');
        handleInsertHtmlBlock(html || '<p>(File kosong)</p>', `Teks dari "${file.name}" disisipkan.`);
      }
    } catch {
      showToast('Gagal membaca berkas objek yang dipilih.');
    }
  };

  const handleChangePictureFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = changePictureTargetRef.current;
    e.target.value = '';
    if (!file || !target) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = target.tagName === 'IMG' ? (target as HTMLImageElement) : target.querySelector('img');
      if (img) {
        img.src = String(reader.result || '');
        if (manualEditorRef.current) commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
        showToast('Gambar berhasil diganti.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAsPicture = (el: HTMLElement) => {
    const img = el.tagName === 'IMG' ? (el as HTMLImageElement) : el.querySelector('img');
    if (!img || !img.src) {
      showToast('Objek terpilih tidak memiliki sumber gambar untuk diunduh.');
      return;
    }
    const a = document.createElement('a');
    a.href = img.src;
    a.download = img.src.startsWith('data:image/svg') ? 'awandocs-ilustrasi.svg' : 'awandocs-gambar.png';
    a.click();
    showToast('Gambar diunduh ke perangkat Anda.');
  };

  const handleArrangeMedia = (action: ArrangeAction) => {
    const target = selectedMediaEl;
    if (!target || !manualEditorRef.current?.contains(target)) {
      showToast('Klik gambar, bentuk, SmartArt, atau kotak teks di kertas terlebih dahulu.');
      return;
    }
    const curr = readMediaState(target);
    if (action === 'front') applyMediaGeometry(target, { zIndex: Math.max(30, curr.zIndex + 10) });
    else if (action === 'back') applyMediaGeometry(target, { zIndex: 1 });
    else if (action === 'forward') applyMediaGeometry(target, { zIndex: curr.zIndex + 5 });
    else if (action === 'backward') applyMediaGeometry(target, { zIndex: Math.max(1, curr.zIndex - 5) });
    else if (action === 'align-left') target.style.textAlign = 'left';
    else if (action === 'align-center') target.style.textAlign = 'center';
    else if (action === 'align-right') target.style.textAlign = 'right';
    else if (action === 'rotate-90r') applyMediaGeometry(target, { rotation: (curr.rotation + 90) % 360 });
    else if (action === 'rotate-90l') applyMediaGeometry(target, { rotation: (curr.rotation + 270) % 360 });
    else if (action === 'flip-h') applyMediaGeometry(target, { flipH: !curr.flipH });
    else if (action === 'flip-v') applyMediaGeometry(target, { flipV: !curr.flipV });
    else if (action === 'wrap-inline') applyMediaGeometry(target, { wrapMode: 'inline' });
    else if (action === 'wrap-square') applyMediaGeometry(target, { wrapMode: 'square' });
    else if (action === 'wrap-infront') applyMediaGeometry(target, { wrapMode: 'in-front' });
    else if (action === 'wrap-behind') applyMediaGeometry(target, { wrapMode: 'behind' });
    commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
    showToast('Susunan objek diperbarui.');
  };

  const handleReplaceWordWithSynonym = (replacement: string) => {
    const el = manualEditorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) {
      document.execCommand('insertText', false, replacement);
    } else {
      document.execCommand('insertText', false, `${replacement} `);
    }
    commitFocusedEditorHtml(el.innerHTML);
    showToast(`Diganti dengan sinonim "${replacement}".`);
  };

  const handleRunMacro = (macroId: 'tidy-thesis' | 'clean-spaces' | 'format-quotes' | 'uppercase-headings') => {
    if (macroId === 'tidy-thesis') {
      updatePageSetup({
        margins: { top: 4, left: 4, bottom: 3, right: 3 },
        defaultFontFamily: 'Times New Roman',
        defaultFontSizePt: 12,
        defaultLineSpacing: 1.5,
      });
      showToast('Makro Skripsi 4-4-3-3 · TNR 12pt · Spasi 1.5 diterapkan.');
    } else if (macroId === 'clean-spaces') {
      const cleaned = (activeSection.contentHtml || '')
        .replace(/(<p[^>]*>)(?:\s|&nbsp;|\t)+/gi, '$1')
        .replace(/ {2,}/g, ' ');
      commitSurfaceHtml(activeSection.id, cleaned);
      setSyncToken((t) => t + 1);
      showToast('Spasi & tab berlebih berhasil dibersihkan.');
    } else if (macroId === 'format-quotes') {
      handleApplyVisualStyle('quote');
      showToast('Format kutipan blok diterapkan.');
    } else if (macroId === 'uppercase-headings') {
      setDoc((prev) => ({
        ...prev,
        sections: prev.sections.map((s) => (s.kind === 'bab' ? { ...s, title: s.title.toUpperCase() } : s)),
        updatedAt: new Date().toISOString(),
      }));
      showToast('Seluruh judul BAB diubah ke huruf kapital.');
    }
  };

  const contextMenuCommands: ContextMenuCommandItem[] = useMemo(
    () => [
      ...quickCommands.map((qc) => ({ id: qc.id, label: qc.label, group: qc.category, run: qc.action })),
      { id: 'cm-font', label: 'Pengaturan Font Detail...', group: 'Beranda', run: () => setFontModalOpen(true) },
      { id: 'cm-para', label: 'Pengaturan Paragraf Detail...', group: 'Beranda', run: () => setParagraphModalOpen(true) },
      { id: 'cm-acad', label: 'Alat Akademik (Validator 4-4-3-3 & Outline)', group: 'Beranda', run: () => setAcademicToolsOpen(true) },
      { id: 'cm-iso', label: '3D / Vektor Aset Ilustrasi', group: 'Sisipkan', run: () => setIsometricAssetsOpen(true) },
      { id: 'cm-selpane', label: 'Selection Pane (Layer Objek)', group: 'Tata Letak', run: () => setSelectionPaneOpen((v) => !v) },
      { id: 'cm-thesaurus', label: 'Tesaurus & Sinonim', group: 'Tinjauan', run: () => setThesaurusModalState({ open: true, word: '' }) },
      { id: 'cm-translate', label: 'Translate (ID ↔ EN)', group: 'Tinjauan', run: () => setTranslateModalState({ open: true, text: '' }) },
      { id: 'cm-immersive', label: 'Immersive Reader', group: 'Tampilan', run: () => setImmersiveReaderOpen(true) },
      { id: 'cm-macros', label: 'Makro Pemformatan Otomatis', group: 'Tampilan', run: () => setMacrosModalOpen(true) },
    ],
    [quickCommands]
  );

  const handleOpenSurfaceContextMenu = (payload: SurfaceContextMenuPayload) => {
    setContextMenuState({
      open: true,
      ...payload,
    });
  };

  return (
    <div className="h-dvh flex flex-col awandocs-canvas overflow-hidden">
      {/* Hidden File Inputs: Import, Change Picture, Insert Object */}
      <input
        ref={fileImportInputRef}
        type="file"
        accept=".docx,.md,.markdown,.txt,.json"
        aria-label="Impor berkas dokumen (.docx, .md, .txt, .json)"
        onChange={handleImportFileChange}
        className="sr-only"
      />
      <input
        ref={changePictureInputRef}
        type="file"
        accept="image/*"
        aria-label="Ganti gambar terpilih"
        onChange={handleChangePictureFile}
        className="sr-only"
      />
      <input
        ref={insertObjectFileRef}
        type="file"
        accept=".txt,.md,.docx"
        aria-label="Sisipkan teks dari berkas"
        onChange={handleInsertObjectFileChange}
        className="sr-only"
      />

      {/* Slim Read Mode Header Bar */}
      {readMode && (
        <div className="no-print shrink-0 h-11 px-4 bg-[var(--m3-surface-container)] border-b border-[var(--m3-outline-variant)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--m3-on-surface)] min-w-0">
            <BookOpen className="w-4 h-4 text-[var(--m3-primary)] shrink-0" />
            <span className="truncate">Mode Baca: {doc.metadata.projectTitle}</span>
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
              {viewMode === 'single' ? 'Semua Halaman' : 'Fokus Bagian'}
            </button>
            <button
              type="button"
              onClick={() => setReadMode(false)}
              className="m3-tactile h-7 px-3.5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Keluar Mode Baca (Esc)
            </button>
          </div>
        </div>
      )}

      {/* Top Bar (with QAT Undo/Redo/Save & Alt+Q Quick Search) + 11-Tab Microsoft Word Ribbon */}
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
          onUndo={handleUndo}
          onRedo={handleRedo}
          saveStatusText={isSaving ? 'Menyimpan...' : lastSavedLabel}
          isSaving={isSaving}
          isExporting={isExporting}
          themeMode={themeMode}
          onChangeThemeMode={setThemeMode}
          themePalette={themePalette}
          onChangeThemePalette={setThemePalette}
          onExportDocx={handleExportDocx}
          onPrintPdf={handlePrintPdf}
          onExportMarkdown={handleExportMarkdown}
          onCopyPlainText={handleCopyPlainText}
          quickCommands={quickCommands}
          onQuickFindText={handleQuickFindText}
          quickSearchInputRef={quickSearchInputRef}
        />

        <WordRibbon
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
          }}
          disabledFormatting={false}
          pageSetup={doc.pageSetup}
          citationStyle={doc.citationStyle}
          onChangeCitationStyle={(style) => {
            setDoc((prev) => ({
              ...prev,
              citationStyle: style,
              updatedAt: new Date().toISOString(),
            }));
            showToast(`Gaya sitasi diubah ke ${style === 'APA' ? 'APA 7th' : 'IEEE'}.`);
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
          drawerOpen={drawerOpen}
          onToggleDrawer={() => setDrawerOpen((d) => !d)}
          onZoomReset100={() => {
            setZoomPercent(100);
            showToast('Zoom diatur ulang ke 100%.');
          }}
          onZoomPageWidth={handleZoomPageWidth}
          templatePanelOpen={templatePanelOpen}
          onToggleTemplatePanel={() => setTemplatePanelOpen((open) => !open)}
          onOpenTemplates={() => setTemplateModalOpen(true)}
          onJumpToSectionKind={handleJumpToSectionKind}
          isImporting={isImporting}
          isExporting={isExporting}
          onNewBlankDocument={handleNewBlankDocument}
          onTriggerImportFile={handleTriggerImportFile}
          onSaveProjectJson={handleSaveProjectJson}
          onExportDocx={handleExportDocx}
          onPrintPdf={handlePrintPdf}
          onExportMarkdown={handleExportMarkdown}
          onCopyPlainText={handleCopyPlainText}
          activeFormats={activeFormats}
          formatPainterActive={Boolean(formatPainterStyle)}
          onToggleFormatPainter={handleToggleFormatPainter}
          onClipboardPaste={handleClipboardPaste}
          onClipboardCut={handleClipboardCut}
          onClipboardCopy={handleClipboardCopy}
          onExecCommand={handleExecManualCommand}
          onApplyVisualStyle={handleApplyVisualStyle}
          activeVisualStyle={activeVisualStyle}
          onChangeFontFamily={handleApplyFontFamily}
          onChangeFontSize={handleApplyFontSize}
          onStepFontSize={handleStepFontSize}
          onTransformCase={handleTransformCase}
          onChangeLineSpacing={(val) => updatePageSetup({ defaultLineSpacing: val })}
          onInsertMultilevelList={handleInsertMultilevelList}
          onToggleFirstLineIndent={handleToggleFirstLineIndent}
          onApplyParagraphShading={handleApplyParagraphShading}
          onApplyParagraphBorder={handleApplyParagraphBorder}
          onSortText={handleSortText}
          showPilcrow={showPilcrow}
          onTogglePilcrow={() => setShowPilcrow((p) => !p)}
          onClearFormatting={handleClearFormatting}
          onToggleFindReplace={() => setFindReplaceOpen((o) => !o)}
          onSelectAllEditor={handleSelectAllEditor}
          onInsertPageBreak={() => handleInsertBreak('page')}
          onInsertBreak={handleInsertBreak}
          onInsertBlankPage={handleInsertBlankPage}
          onQuickInsertTable={handleQuickInsertTable}
          onOpenInsertTable={() => setTableModalOpen(true)}
          onOpenInsertImage={() => setImageModalOpen(true)}
          onInsertShape={handleInsertShape}
          onOpenDrawingCanvas={() =>
            setDrawingCanvasModalState({ open: true, initialConfig: null, onApplyEdit: null })
          }
          onOpenFreeformDraw={() => setFreeformModalOpen(true)}
          onOpenInsertIcon={() => setVectorIconModalOpen(true)}
          onOpenInsertSmartArt={() =>
            setSmartArtModalState({ open: true, initialConfig: null, onApplyEdit: null })
          }
          onOpenInsertChart={() =>
            setChartModalState({ open: true, initialConfig: null, onApplyEdit: null })
          }
          onOpenInsertVideo={() => setOnlineVideoModalOpen(true)}
          onInsertTextBox={handleInsertTextBox}
          onInsertQuickPart={handleInsertQuickPart}
          onInsertWordArt={handleInsertWordArt}
          onToggleDropCap={handleToggleDropCap}
          onOpenSignatureLine={() => setSignatureLineModalOpen(true)}
          onOpenESignature={() => setESignatureModalOpen(true)}
          onOpenInsertHyperlink={openHyperlinkDialog}
          onOpenInsertBookmark={() => setBookmarkModalOpen(true)}
          onOpenCrossReference={() => setCrossRefModalOpen(true)}
          onOpenInsertEquation={() => setEquationModalOpen(true)}
          onInsertFootnote={handleInsertFootnote}
          onInsertEndnote={handleInsertEndnote}
          onOpenInsertCitation={() => setCitationModalOpen(true)}
          onOpenInsertCaption={() => setCaptionModalOpen(true)}
          onInsertSymbol={handleInsertSymbol}
          onInsertCurrentDate={handleInsertCurrentDate}
          onFocusHeader={() => {
            if (activeSection.kind === 'cover') {
              showToast('Header disembunyikan pada halaman Cover. Pilih bab lain untuk mengedit Header.');
              return;
            }
            setHeaderFocusToken((t) => t + 1);
          }}
          onFocusFooter={() => {
            if (activeSection.kind === 'cover') {
              showToast('Footer disembunyikan pada halaman Cover. Pilih bab lain untuk mengedit Footer.');
              return;
            }
            setFooterFocusToken((t) => t + 1);
          }}
          onApplyStyleSet={handleApplyStyleSet}
          onUpdatePageSetup={(patch) => {
            updatePageSetup(patch);
            showToast('Tata letak halaman diperbarui.');
          }}
          onOpenPageSetupModal={() => setPageSetupModalOpen(true)}
          onRefreshAutoIndexes={handleRefreshAutoIndexes}
          mailMergeCount={mailMergeRecipients.length}
          mailMergeIndex={safeMailMergeIndex}
          mailMergePreview={mailMergePreview}
          onOpenMailMergeModal={() => setMailMergeModalOpen(true)}
          onInsertMailMergeField={handleInsertMailMergeField}
          onToggleMailMergePreview={() => {
            setMailMergePreview((p) => {
              const next = !p;
              showToast(
                next
                  ? `Pratinjau Mail Merge aktif (${mailMergeRecipients[safeMailMergeIndex]?.nama || ''}).`
                  : 'Pratinjau Mail Merge dimatikan.'
              );
              return next;
            });
          }}
          onNavigateMailMerge={handleNavigateMailMerge}
          onPrintAllMailMerge={handlePrintAllMailMerge}
          onOpenSpellCheck={() => setSpellCheckModalOpen(true)}
          speechStatus={speechStatus}
          onToggleReadAloud={handleToggleReadAloud}
          onStopReadAloud={handleStopReadAloud}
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
          onNavigateComment={handleNavigateComment}
          trackChangesEnabled={Boolean(doc.trackChangesEnabled)}
          onToggleTrackChanges={handleToggleTrackChanges}
          onMarkTrackedDeletion={handleMarkTrackedDeletion}
          onNavigateTrackedChange={handleNavigateTrackedChange}
          onAcceptCurrentChange={handleAcceptCurrentChange}
          onRejectCurrentChange={handleRejectCurrentChange}
          onAcceptAllTrackedChanges={handleAcceptAllTrackedChanges}
          onRejectAllTrackedChanges={handleRejectAllTrackedChanges}
          onShowStatsSummary={() => setStatsOpenToken((t) => t + 1)}
          onOpenHelp={(tab) => setHelpModalState({ open: true, tab })}
          onPasteWithMode={handlePasteWithMode}
          onApplyUnderlineStyle={handleApplyUnderlineStyle}
          onApplyTextEffect={handleApplyTextEffect}
          onInsertNumberingStyle={handleInsertNumberingStyle}
          onSelectObjects={() => {
            setSelectionPaneOpen(true);
            showToast('Selection Pane dibuka untuk memilih objek visual.');
          }}
          onOpenAcademicTools={() => setAcademicToolsOpen(true)}
          onOpenFontModal={() => setFontModalOpen(true)}
          onApplyCoverPreset={handleApplyCoverPreset}
          onOpenIsometricAssets={() => setIsometricAssetsOpen(true)}
          onCaptureScreenshot={handleCaptureScreenshot}
          onInsertTextFromFile={() => insertObjectFileRef.current?.click()}
          onSaveDesignDefault={() => {
            window.localStorage.setItem('awandocs_design_defaults_v1', JSON.stringify(doc.pageSetup));
            showToast('Desain & font saat ini disimpan sebagai Default bawaan.');
          }}
          onArrangeMedia={handleArrangeMedia}
          selectionPaneOpen={selectionPaneOpen}
          onToggleSelectionPane={() => setSelectionPaneOpen((o) => !o)}
          onAddTextTocLevel={(lvl) => {
            if (lvl === 0) handleApplyVisualStyle('normal');
            else if (lvl === 1) handleApplyVisualStyle('h1');
            else if (lvl === 2) handleApplyVisualStyle('h2');
            else handleApplyVisualStyle('h3');
            showToast(lvl === 0 ? 'Teks dikeluarkan dari Daftar Isi.' : `Teks ditetapkan sebagai Heading Level ${lvl}.`);
          }}
          onNextFootnote={() => {
            const fn = manualEditorRef.current?.querySelector('.academic-footnote, sup');
            if (fn) {
              fn.scrollIntoView({ behavior: 'smooth', block: 'center' });
              showToast('Melompat ke catatan kaki berikutnya.');
            } else {
              showToast('Belum ada catatan kaki pada bagian ini.');
            }
          }}
          onOpenManageSources={() => setManageSourcesOpen(true)}
          onOpenIndexGlossary={() => setIndexGlossaryOpen(true)}
          onOpenEnvelopeLabel={(mode) => setEnvelopeLabelModal({ open: true, mode })}
          onInsertAddressBlock={() =>
            handleInsertHtmlBlock(
              `<p class="no-indent">Kepada Yth.<br/><strong>{{Nama}}</strong><br/>NIM. {{NIM}}<br/>Program Studi {{Prodi}}</p>`,
              'Address Block Mail Merge disisipkan.'
            )
          }
          onInsertGreetingLine={() =>
            handleInsertHtmlBlock(`<p class="no-indent">Dengan hormat, Saudara/i <strong>{{Nama}}</strong>,</p>`, 'Greeting Line disisipkan.')
          }
          onHighlightMergeFields={() => {
            const el = manualEditorRef.current;
            if (!el) return;
            el.innerHTML = el.innerHTML.replace(
              /(\{\{[A-Za-z]+\}\})/g,
              '<span style="background-color:#FEF08A;padding:0 3px;border-radius:3px;">$1</span>'
            );
            commitFocusedEditorHtml(el.innerHTML);
            showToast('Seluruh field Mail Merge disorot.');
          }}
          onCheckMailMergeErrors={() => {
            const unknown = (activeSection.contentHtml.match(/\{\{([^}]+)\}\}/g) || []).filter(
              (tag) => !['{{Nama}}', '{{NIM}}', '{{Prodi}}', '{{Keterangan}}'].includes(tag)
            );
            showToast(
              unknown.length === 0
                ? 'Pemeriksaan selesai: 0 kesalahan field Mail Merge ditemukan.'
                : `Ditemukan field tidak dikenal: ${unknown.join(', ')}`
            );
          }}
          onOpenThesaurus={() => {
            const word = window.getSelection()?.toString().trim() || 'analisis';
            setThesaurusModalState({ open: true, word });
          }}
          onOpenTranslate={() => {
            const text = window.getSelection()?.toString().trim() || '';
            setTranslateModalState({ open: true, text });
          }}
          restrictEditing={Boolean(doc.restrictEditing)}
          onToggleRestrictEditing={() => {
            setDoc((prev) => {
              const next = !prev.restrictEditing;
              showToast(next ? 'Dokumen dikunci (Mode Read-Only aktif).' : 'Kunci penyuntingan dibuka.');
              return { ...prev, restrictEditing: next };
            });
          }}
          documentViewMode={documentViewMode}
          onChangeDocumentViewMode={(m) => {
            setDocumentViewMode(m);
            showToast(`Tampilan diubah ke ${m.toUpperCase()} Layout.`);
          }}
          pageMovement={pageMovement}
          onChangePageMovement={(m) => {
            setPageMovement(m);
            showToast(m === 'side-by-side' ? 'Tampilan Side-to-Side (berdampingan) aktif.' : 'Tampilan gulir vertikal aktif.');
          }}
          onOpenImmersiveReader={() => setImmersiveReaderOpen(true)}
          onOpenZoomModal={() => setZoomModalOpen(true)}
          onZoomOnePage={() => {
            setViewMode('single');
            setZoomPercent(75);
            showToast('Zoom disesuaikan untuk Satu Halaman Penuh.');
          }}
          onZoomMultiplePages={() => {
            setViewMode('all');
            setPageMovement('side-by-side');
            setZoomPercent(60);
            showToast('Tampilan Banyak Halaman (Side-by-Side) aktif.');
          }}
          splitView={splitView}
          onToggleSplitView={() => {
            setSplitView((v) => {
              showToast(!v ? 'Split Screen (layar atas/bawah) diaktifkan.' : 'Split Screen ditutup.');
              return !v;
            });
          }}
          onOpenNewWindow={() => {
            window.open(window.location.href, '_blank', 'noopener');
            showToast('Membuka jendela AwanDocs baru.');
          }}
          onOpenMacros={() => setMacrosModalOpen(true)}
          onOpenDocProperties={() => setDocPropertiesOpen(true)}
          onOpenRecentDocuments={() => setRecentDocsModalOpen(true)}
          savedDocCount={storedDocuments.length || 1}
          onOpenFeedback={() => setFeedbackAboutModal({ open: true, mode: 'feedback' })}
          onOpenAbout={() => setFeedbackAboutModal({ open: true, mode: 'about' })}
        />
      </div>

      {/* Main Workspace: Docked Left Drawer + Center Paper Canvas + Docked Right Review Comments Panel */}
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
            onSelectSection={handleSelectSection}
            onOpenAddModal={() => setAddModalOpen(true)}
            onReorderSection={handleReorderSection}
            onDeleteSection={handleDeleteSection}
          />
        </div>

        <main
          ref={mainScrollRef}
          className="flex-1 overflow-y-auto overflow-x-auto px-4 sm:px-8 pt-4 pb-12"
        >
          {/* Template Metadata Form (Toggleable from Desain tab; paper remains directly editable below) */}
          {!hideChrome && templatePanelOpen && viewMode === 'single' && (
            <TemplateFormCard
              section={activeSection}
              metadata={doc.metadata}
              bibliography={doc.bibliography}
              citationStyle={doc.citationStyle}
              onChangeCitationStyle={(style) =>
                setDoc((prev) => ({
                  ...prev,
                  citationStyle: style,
                  updatedAt: new Date().toISOString(),
                }))
              }
              tocCount={tocEntries.length}
              figureCount={figures.length}
              tableCount={tables.length}
              collapsed={false}
              onToggleCollapsed={() => setTemplatePanelOpen(false)}
              onUpdateMetadata={updateMetadata}
              onUpdateSection={updateSection}
              onResetManualOverride={handleResetManualOverride}
              onEnableManualBibliography={handleEnableManualBibliography}
              onAddBibliography={handleAddBibliography}
              onRemoveBibliography={handleRemoveBibliography}
              onOpenInsertTable={() => setTableModalOpen(true)}
              onOpenInsertImage={() => setImageModalOpen(true)}
              onOpenInsertEquation={() => setEquationModalOpen(true)}
              onOpenInsertCitation={() => setCitationModalOpen(true)}
              onSwitchToManual={() => {
                setTemplatePanelOpen(false);
                setActiveTab('home');
              }}
            />
          )}

          {/* Slim Mail Merge Preview Indicator Banner */}
          {!hideChrome && mailMergePreview && activeMailMergeRecipient && (
            <div className="w-full max-w-[210mm] mx-auto mb-2.5 h-9 rounded-xl bg-[var(--m3-secondary-container)] px-3 text-[11.5px] text-[var(--m3-on-secondary-container)] flex items-center justify-between gap-2">
              <span className="truncate flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 shrink-0" />
                Pratinjau Mail Merge ({safeMailMergeIndex + 1}/{mailMergeRecipients.length}):{' '}
                <strong>{activeMailMergeRecipient.nama}</strong> ({activeMailMergeRecipient.nim})
              </span>
              <button
                type="button"
                onClick={() => setMailMergePreview(false)}
                className="m3-tactile h-6 px-2.5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-[11px] font-semibold cursor-pointer shrink-0 whitespace-nowrap"
              >
                Matikan Pratinjau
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
              onReplaceOne={handleReplaceOne}
              onReplaceAll={handleReplaceAll}
            />
          )}

          {/* Paper Canvas + Toggleable Horizontal & Vertical Cm Rulers */}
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
                {/* Top Ruler Row: Ruler Corner Square + Horizontal Cm Ruler */}
                {showRulers && !readMode && (
                  <div className="flex items-center mb-2">
                    <button
                      type="button"
                      onClick={() => setPageSetupModalOpen(true)}
                      title="Pengaturan Margin & Tata Letak Halaman"
                      aria-label="Sudut Penggaris, klik untuk Pengaturan Halaman"
                      className="no-print w-6 h-6 mr-2 shrink-0 rounded-sm bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] flex items-center justify-center text-[9px] font-mono font-bold text-[var(--m3-on-surface-variant)] hover:border-[var(--m3-primary)] cursor-pointer"
                    >
                      cm
                    </button>
                    <HorizontalRuler
                      pageSetup={doc.pageSetup}
                      firstLineIndentCm={1.27}
                      onOpenPageSetup={() => setPageSetupModalOpen(true)}
                    />
                  </div>
                )}

                {viewMode === 'single' ? (
                  <div className="flex items-start">
                    {showRulers && !readMode && (
                      <VerticalRuler
                        pageSetup={doc.pageSetup}
                        onOpenPageSetup={() => setPageSetupModalOpen(true)}
                      />
                    )}
                    <A4SingleSheet
                      doc={doc}
                      section={activeSection}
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
                      readMode={readMode}
                      documentViewMode={documentViewMode}
                      mailMergeRecipient={activeMailMergeRecipient}
                      manualEditorRef={manualEditorRef}
                      externalCropMediaEl={externalCropMediaEl}
                      onClearExternalCrop={() => setExternalCropMediaEl(null)}
                      onSelectedMediaChange={setSelectedMediaEl}
                      onOpenContextMenu={handleOpenSurfaceContextMenu}
                      onChangeHtml={commitSurfaceHtml}
                      onChangeAutoSectionHtml={commitSurfaceHtml}
                      onUndo={handleUndo}
                      onRedo={handleRedo}
                      onFocusSurface={handleFocusSurface}
                      onEditorMouseUp={handleEditorMouseUp}
                      onOpenHyperlink={openHyperlinkDialog}
                      onInsertPageBreak={() =>
                        handleInsertHtmlBlock(
                          '<hr class="page-break-marker" /><p><br/></p>',
                          'Page Break disisipkan.'
                        )
                      }
                      onInsertTableCaption={() => setCaptionModalOpen(true)}
                      onNavigateSection={handleSelectSection}
                      onEditSmartArt={handleEditSmartArt}
                      onEditChart={handleEditChart}
                      onEditDrawingCanvas={handleEditDrawingCanvas}
                      onChangeHeaderText={(val) =>
                        setDoc((prev) => ({
                          ...prev,
                          headerText: val,
                          updatedAt: new Date().toISOString(),
                        }))
                      }
                      onChangeFooterText={(val) =>
                        setDoc((prev) => ({
                          ...prev,
                          footerText: val,
                          updatedAt: new Date().toISOString(),
                        }))
                      }
                    />
                  </div>
                ) : (
                  <div className={pageMovement === 'side-by-side' ? 'grid grid-cols-1 xl:grid-cols-2 gap-8' : 'space-y-8'}>
                    {doc.sections.map((sec) => (
                      <div key={sec.id} className="flex items-start">
                        {showRulers && !readMode && pageMovement !== 'side-by-side' && (
                          <VerticalRuler
                            pageSetup={doc.pageSetup}
                            onOpenPageSetup={() => setPageSetupModalOpen(true)}
                          />
                        )}
                        <A4SingleSheet
                          doc={doc}
                          section={sec}
                          pageMap={pageMap}
                          tocEntries={tocEntries}
                          figures={figures}
                          tables={tables}
                          editorMode="manual"
                          syncToken={syncToken}
                          showPilcrow={showPilcrow}
                          showGridlines={showGridlines && !readMode}
                          readMode={readMode}
                          documentViewMode={documentViewMode}
                          mailMergeRecipient={activeMailMergeRecipient}
                          externalCropMediaEl={externalCropMediaEl}
                          onClearExternalCrop={() => setExternalCropMediaEl(null)}
                          onSelectedMediaChange={setSelectedMediaEl}
                          onOpenContextMenu={handleOpenSurfaceContextMenu}
                          onChangeHtml={commitSurfaceHtml}
                          onChangeAutoSectionHtml={commitSurfaceHtml}
                          onUndo={handleUndo}
                          onRedo={handleRedo}
                          onFocusSurface={handleFocusSurface}
                          onEditorMouseUp={handleEditorMouseUp}
                          onOpenHyperlink={openHyperlinkDialog}
                          onNavigateSection={handleSelectSection}
                      onEditSmartArt={handleEditSmartArt}
                      onEditChart={handleEditChart}
                      onEditDrawingCanvas={handleEditDrawingCanvas}
                          onChangeHeaderText={(val) =>
                            setDoc((prev) => ({
                              ...prev,
                              headerText: val,
                              updatedAt: new Date().toISOString(),
                            }))
                          }
                          onChangeFooterText={(val) =>
                            setDoc((prev) => ({
                              ...prev,
                              footerText: val,
                              updatedAt: new Date().toISOString(),
                            }))
                          }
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
                  Panel Split Screen (Pratinjau Referensi Langsung: {activeSection.title})
                </span>
                <button
                  type="button"
                  onClick={() => setSplitView(false)}
                  className="px-2.5 py-1 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-semibold cursor-pointer"
                >
                  Tutup Split
                </button>
              </div>
              <div className="max-w-[210mm] mx-auto rounded-2xl border border-[var(--m3-outline-variant)] bg-white text-black p-6 max-h-64 overflow-y-auto font-serif text-sm leading-relaxed">
                <div dangerouslySetInnerHTML={{ __html: activeSection.contentHtml || '<p>(Kosong)</p>' }} />
              </div>
            </div>
          )}
        </main>

        {/* Right Docked Review Comments Panel */}
        {!hideChrome && (
          <ReviewCommentsPanel
            open={commentsPanelOpen}
            sections={doc.sections}
            activeSectionId={activeSection.id}
            comments={doc.comments || []}
            defaultAuthor={doc.metadata.advisor1Name || doc.metadata.authorName || 'Peninjau'}
            selectedQuote={selectedQuote}
            onClose={() => setCommentsPanelOpen(false)}
            onAddComment={handleAddComment}
            onToggleResolve={handleToggleResolveComment}
            onDeleteComment={handleDeleteComment}
            onJumpToSection={handleSelectSection}
          />
        )}
      </div>

      {/* Solid Thin Microsoft Word-Style Bottom Status Bar with Zoom Slider */}
      <StatusBar
        activeSectionTitle={activeSection.title}
        pageLabel={activePageInfo?.displayLabel || ''}
        stats={docStats}
        totalPages={totalPages}
        paperSize={doc.pageSetup.paperSize}
        orientation={doc.pageSetup.orientation || 'portrait'}
        columns={doc.pageSetup.columns || 1}
        openCommentCount={openCommentCount}
        trackChangesEnabled={Boolean(doc.trackChangesEnabled)}
        statsOpenToken={statsOpenToken}
        zoomPercent={zoomPercent}
        onZoomChange={setZoomPercent}
        onFitWidth={handleZoomPageWidth}
        focusMode={focusMode}
        onToggleFocusMode={() => setFocusMode((f) => !f)}
      />

      {/* Snackbar / Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="m3-popover-enter no-print fixed bottom-12 left-1/2 -translate-x-1/2 z-50 bg-[var(--m3-on-surface)] text-[var(--m3-surface)] text-xs font-medium px-4 py-2 rounded-xl shadow-md"
        >
          {toastMessage}
        </div>
      )}

      {/* Lazy-Loaded Modals (mounted on demand with zero-flicker Suspense) */}
      <Suspense fallback={null}>
      {recentDocsModalOpen && (
      <RecentDocumentsModal
        open={recentDocsModalOpen}
        activeDocId={doc.id}
        documents={storedDocuments}
        onClose={() => setRecentDocsModalOpen(false)}
        onOpenDocument={async (id) => {
          const opened = await openStoredDocument(id);
          if (opened) {
            setSyncToken((t) => t + 1);
            showToast(`Dokumen "${opened.metadata.projectTitle}" dibuka.`);
          }
        }}
        onCreateNew={handleNewBlankDocument}
        onDuplicateDocument={async (id) => {
          const copy = await duplicateDocumentById(id);
          if (copy) showToast(`Salinan "${copy.metadata.projectTitle}" dibuat.`);
        }}
        onRenameDocument={async (id, newTitle) => {
          const updated = await renameDocumentById(id, newTitle);
          if (updated) showToast(`Dokumen diganti nama menjadi "${newTitle}".`);
        }}
        onDeleteDocument={async (id) => {
          await deleteDocumentById(id);
          setSyncToken((t) => t + 1);
          showToast('Dokumen dihapus dari penyimpanan lokal.');
        }}
      />
      )}
      {addModalOpen && (
      <AddSectionModal
        open={addModalOpen}
        babList={babList}
        defaultParentId={
          activeSection.kind === 'bab'
            ? activeSection.id
            : activeSection.parentId || babList[0]?.id
        }
        onClose={() => setAddModalOpen(false)}
        onConfirm={handleAddSection}
      />
      )}

      {templateModalOpen && (
      <TemplatePickerModal
        open={templateModalOpen}
        currentTemplate={doc.templateKind}
        onClose={() => setTemplateModalOpen(false)}
        onSelectTemplate={handleSwitchTemplate}
      />
      )}

      {pageSetupModalOpen && (
      <PageSetupModal
        open={pageSetupModalOpen}
        pageSetup={doc.pageSetup}
        citationStyle={doc.citationStyle}
        onClose={() => setPageSetupModalOpen(false)}
        onSave={(nextSetup, nextStyle) => {
          setDoc((prev) => ({
            ...prev,
            pageSetup: nextSetup,
            citationStyle: nextStyle,
            updatedAt: new Date().toISOString(),
          }));
          showToast(
            `Tata letak diperbarui: ${nextSetup.paperSize} ${
              nextSetup.orientation === 'landscape' ? 'Landscape' : 'Portrait'
            }, ${nextSetup.columns || 1} Kolom (${nextSetup.margins.top}-${nextSetup.margins.left}-${
              nextSetup.margins.bottom
            }-${nextSetup.margins.right} cm)`
          );
        }}
      />
      )}

      {tableModalOpen && (
      <InsertTableModal
        open={tableModalOpen}
        suggestedPrefix={nextTablePrefix}
        onClose={() => setTableModalOpen(false)}
        onInsert={(html) =>
          handleInsertHtmlBlock(html, 'Tabel akademik disisipkan dan Daftar Tabel diperbarui.')
        }
      />
      )}

      {imageModalOpen && (
      <InsertImageModal
        open={imageModalOpen}
        suggestedPrefix={nextFigurePrefix}
        onClose={() => setImageModalOpen(false)}
        onInsert={(html) =>
          handleInsertHtmlBlock(html, 'Gambar & caption disisipkan dan Daftar Gambar diperbarui.')
        }
      />
      )}

      {chartModalState.open && (
      <InsertChartModal
        open={chartModalState.open}
        initialConfig={chartModalState.initialConfig}
        suggestedPrefix={nextFigurePrefix}
        accentHex={activeAccentHex}
        onClose={() => setChartModalState({ open: false, initialConfig: null, onApplyEdit: null })}
        onInsert={(html, isEdit) => {
          if (isEdit && chartModalState.onApplyEdit) {
            chartModalState.onApplyEdit(html);
            showToast('Grafik berhasil diperbarui.');
          } else {
            handleInsertHtmlBlock(html, 'Grafik SVG disisipkan dan Daftar Gambar diperbarui.');
          }
        }}
      />
      )}

      {drawingCanvasModalState.open && (
      <DrawingCanvasModal
        open={drawingCanvasModalState.open}
        initialConfig={drawingCanvasModalState.initialConfig}
        onClose={() =>
          setDrawingCanvasModalState({ open: false, initialConfig: null, onApplyEdit: null })
        }
        onInsert={(html, isEdit) => {
          if (isEdit && drawingCanvasModalState.onApplyEdit) {
            drawingCanvasModalState.onApplyEdit(html);
            showToast('Kanvas Gambar berhasil diperbarui.');
          } else {
            handleInsertHtmlBlock(html, 'Kanvas Gambar terpadu disisipkan ke dokumen.');
          }
        }}
      />
      )}

      {freeformModalOpen && (
      <FreeformScribbleModal
        open={freeformModalOpen}
        onClose={() => setFreeformModalOpen(false)}
        onInsert={(html) => handleInsertHtmlBlock(html, 'Coretan bebas (Scribble) disisipkan.')}
      />
      )}

      {smartArtModalState.open && (
      <SmartArtModal
        open={smartArtModalState.open}
        initialConfig={smartArtModalState.initialConfig}
        suggestedPrefix={nextFigurePrefix}
        onClose={() =>
          setSmartArtModalState({ open: false, initialConfig: null, onApplyEdit: null })
        }
        onInsert={(html, isEdit) => {
          if (isEdit && smartArtModalState.onApplyEdit) {
            smartArtModalState.onApplyEdit(html);
            showToast('Diagram SmartArt berhasil diperbarui.');
          } else {
            handleInsertHtmlBlock(
              html,
              'Diagram SmartArt disisipkan. Klik diagram di kertas kapan saja untuk mengedit ulang.'
            );
          }
        }}
      />
      )}

      {vectorIconModalOpen && (
      <VectorIconModal
        open={vectorIconModalOpen}
        accentHex={activeAccentHex}
        onClose={() => setVectorIconModalOpen(false)}
        onInsert={(html) => handleInsertHtmlBlock(html, 'Ikon vektor SVG disisipkan ke dokumen.')}
      />
      )}

      {onlineVideoModalOpen && (
      <OnlineVideoModal
        open={onlineVideoModalOpen}
        onClose={() => setOnlineVideoModalOpen(false)}
        onInsert={(html) => handleInsertHtmlBlock(html, 'Kartu video online disisipkan ke dokumen.')}
      />
      )}

      {signatureLineModalOpen && (
      <SignatureLineModal
        open={signatureLineModalOpen}
        defaultCity={doc.metadata.city || 'Yogyakarta'}
        onClose={() => setSignatureLineModalOpen(false)}
        onInsert={(html) => handleInsertHtmlBlock(html, 'Blok garis tanda tangan resmi disisipkan.')}
      />
      )}

      {eSignatureModalOpen && (
      <ESignatureModal
        open={eSignatureModalOpen}
        onClose={() => setESignatureModalOpen(false)}
        onInsert={(html) =>
          handleInsertHtmlBlock(html, 'Tanda tangan digital (PNG transparan) disisipkan.')
        }
      />
      )}

      {crossRefModalOpen && (
      <CrossReferenceModal
        open={crossRefModalOpen}
        sections={doc.sections}
        figures={figures}
        tables={tables}
        onClose={() => setCrossRefModalOpen(false)}
        onInsertReference={handleInsertCrossReference}
      />
      )}

      {bookmarkModalOpen && (
      <InsertBookmarkModal
        open={bookmarkModalOpen}
        existingBookmarks={existingBookmarks}
        onClose={() => setBookmarkModalOpen(false)}
        onInsertBookmark={handleInsertBookmark}
        onJumpToBookmark={handleJumpToBookmark}
      />
      )}

      {captionModalOpen && (
      <InsertCaptionModal
        open={captionModalOpen}
        nextFigurePrefix={nextFigurePrefix}
        nextTablePrefix={nextTablePrefix}
        nextSequentialFigurePrefix={nextSequentialFigurePrefix}
        nextSequentialTablePrefix={nextSequentialTablePrefix}
        onClose={() => setCaptionModalOpen(false)}
        onInsertCaption={handleInsertCaption}
      />
      )}

      {mailMergeModalOpen && (
      <MailMergeModal
        open={mailMergeModalOpen}
        recipients={mailMergeRecipients}
        onClose={() => setMailMergeModalOpen(false)}
        onSaveRecipients={handleSaveMailMergeRecipients}
        onInsertField={handleInsertMailMergeField}
      />
      )}

      {spellCheckModalOpen && (
      <SpellCheckModal
        open={spellCheckModalOpen}
        sectionTitle={activeSection.title}
        issues={puebiIssues}
        onClose={() => setSpellCheckModalOpen(false)}
        onFixOne={handleFixOnePuebiIssue}
        onFixAll={handleFixAllPuebiIssues}
      />
      )}

      {helpModalState.open && (
      <HelpShortcutsModal
        open={helpModalState.open}
        initialTab={helpModalState.tab}
        onClose={() => setHelpModalState((prev) => ({ ...prev, open: false }))}
      />
      )}

      {hyperlinkModalOpen && (
      <InsertHyperlinkModal
        open={hyperlinkModalOpen}
        initialText={hyperlinkInitialText}
        onClose={() => setHyperlinkModalOpen(false)}
        onInsert={handleInsertHyperlink}
      />
      )}

      {equationModalOpen && (
      <InsertEquationModal
        open={equationModalOpen}
        equationNumber={nextEquationNumber}
        onClose={() => setEquationModalOpen(false)}
        onInsert={(html) =>
          handleInsertHtmlBlock(html, `Persamaan ilmiah ${nextEquationNumber} disisipkan.`)
        }
      />
      )}

      {citationModalOpen && (
      <InsertCitationModal
        open={citationModalOpen}
        bibliography={doc.bibliography}
        citationStyle={doc.citationStyle}
        onChangeStyle={(style) =>
          setDoc((prev) => ({
            ...prev,
            citationStyle: style,
            updatedAt: new Date().toISOString(),
          }))
        }
        onClose={() => setCitationModalOpen(false)}
        onInsertExisting={(_item, inlineText) => handleInsertInlineCitation(inlineText)}
        onCreateAndInsert={handleCreateAndInsertCitation}
      />
      )}
      </Suspense>

      {/* Custom MS Word Right-Click Context Menu & Floating Mini-Toolbar */}
      <EditorContextMenu
        state={contextMenuState}
        currentFontFamily={doc.pageSetup.defaultFontFamily}
        currentFontSizePt={doc.pageSetup.defaultFontSizePt}
        allCommands={contextMenuCommands}
        onClose={() => setContextMenuState((prev) => ({ ...prev, open: false }))}
        onExecCommand={handleExecManualCommand}
        onChangeFontFamily={handleApplyFontFamily}
        onChangeFontSize={handleApplyFontSize}
        onStepFontSize={handleStepFontSize}
        onToggleFormatPainter={handleToggleFormatPainter}
        onApplyVisualStyle={handleApplyVisualStyle}
        onOpenNewComment={() => {
          if (contextMenuState.selectedText) setSelectedQuote(contextMenuState.selectedText.slice(0, 180));
          setCommentsPanelOpen(true);
        }}
        onClipboardCut={handleClipboardCut}
        onClipboardCopy={handleClipboardCopy}
        onCopyAsMarkdown={handleCopyAsMarkdown}
        onPasteWithMode={handlePasteWithMode}
        onCopyLinkToLocation={handleCopyLinkToLocation}
        onOpenFontModal={() => setFontModalOpen(true)}
        onOpenParagraphModal={() => setParagraphModalOpen(true)}
        onReplaceWordWithSynonym={handleReplaceWordWithSynonym}
        onReadAloudText={(txt) => {
          if (txt && typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(txt);
            u.lang = 'id-ID';
            window.speechSynthesis.speak(u);
            showToast('Membacakan teks terpilih...');
          } else {
            handleToggleReadAloud();
          }
        }}
        onOpenTranslate={(txt) => setTranslateModalState({ open: true, text: txt || '' })}
        onOpenHyperlink={openHyperlinkDialog}
        onStartCropMedia={(el) => {
          setSelectedMediaEl(el);
          setExternalCropMediaEl(el);
          showToast('Mode Crop aktif: geser sisi hitam, lalu tekan Enter untuk menerapkan.');
        }}
        onChangePicture={(el) => {
          changePictureTargetRef.current = el;
          changePictureInputRef.current?.click();
        }}
        onOpenEditPicture={(el) => {
          setSelectedMediaEl(el);
          setEditPictureModalOpen(true);
        }}
        onBringToFront={(el) => {
          setSelectedMediaEl(el);
          applyMediaGeometry(el, { zIndex: 35 });
          if (manualEditorRef.current) commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
          showToast('Objek dibawa ke depan (Bring to Front).');
        }}
        onSendToBack={(el) => {
          setSelectedMediaEl(el);
          applyMediaGeometry(el, { zIndex: 1 });
          if (manualEditorRef.current) commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
          showToast('Objek dikirim ke belakang (Send to Back).');
        }}
        onSaveAsPicture={handleSaveAsPicture}
        onInsertCaptionForMedia={() => setCaptionModalOpen(true)}
        onOpenAltText={(el) => {
          setSelectedMediaEl(el);
          setAltTextModalOpen(true);
        }}
        onOpenSizePosition={(el) => {
          setSelectedMediaEl(el);
          setSizePositionModalOpen(true);
        }}
        onOpenFormatPicture={(el) => {
          setSelectedMediaEl(el);
          setFormatPicturePanelOpen(true);
        }}
        onCommitMediaDom={() => {
          if (manualEditorRef.current) commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
        }}
      />

      {/* Docked Right Panels & Desktop Word Feature Modals (Lazy-Loaded on demand) */}
      <Suspense fallback={null}>
      {formatPicturePanelOpen && (
      <FormatPicturePanel
        open={formatPicturePanelOpen}
        targetEl={selectedMediaEl}
        onClose={() => setFormatPicturePanelOpen(false)}
        onCommit={() => {
          if (manualEditorRef.current) commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
        }}
      />
      )}
      {selectionPaneOpen && (
      <SelectionPanePanel
        open={selectionPaneOpen}
        editorEl={manualEditorRef.current}
        onClose={() => setSelectionPaneOpen(false)}
        onSelectMedia={(el) => {
          setSelectedMediaEl(el);
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }}
        onCommit={() => {
          if (manualEditorRef.current) commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
        }}
      />
      )}

      {fontModalOpen && (
      <FontDetailModal
        open={fontModalOpen}
        initialFont={doc.pageSetup.defaultFontFamily}
        initialSizePt={doc.pageSetup.defaultFontSizePt}
        onClose={() => setFontModalOpen(false)}
        onApply={handleApplyFontDetail}
      />
      )}
      {paragraphModalOpen && (
      <ParagraphDetailModal
        open={paragraphModalOpen}
        pageSetup={doc.pageSetup}
        onClose={() => setParagraphModalOpen(false)}
        onApply={handleApplyParagraphDetail}
      />
      )}
      {editPictureModalOpen && (
      <EditPictureModal
        open={editPictureModalOpen}
        targetEl={selectedMediaEl}
        onClose={() => setEditPictureModalOpen(false)}
        onCommit={() => {
          if (manualEditorRef.current) commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
          showToast('Koreksi gambar diterapkan.');
        }}
      />
      )}
      {sizePositionModalOpen && (
      <SizePositionModal
        open={sizePositionModalOpen}
        targetEl={selectedMediaEl}
        onClose={() => setSizePositionModalOpen(false)}
        onCommit={() => {
          if (manualEditorRef.current) commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
          showToast('Ukuran dan posisi gambar diperbarui.');
        }}
      />
      )}
      {altTextModalOpen && (
      <AltTextModal
        open={altTextModalOpen}
        targetEl={selectedMediaEl}
        onClose={() => setAltTextModalOpen(false)}
        onCommit={() => {
          if (manualEditorRef.current) commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
          showToast('Alt Text gambar disimpan.');
        }}
      />
      )}
      {translateModalState.open && (
      <TranslateModal
        open={translateModalState.open}
        initialText={translateModalState.text}
        onClose={() => setTranslateModalState({ open: false, text: '' })}
        onInsertTranslated={(tr) => handleInsertHtmlBlock(`<span>${escapeHtml(tr)}</span>`, 'Hasil terjemahan disisipkan.')}
      />
      )}
      {thesaurusModalState.open && (
      <ThesaurusModal
        open={thesaurusModalState.open}
        initialWord={thesaurusModalState.word}
        onClose={() => setThesaurusModalState({ open: false, word: '' })}
        onInsertWord={handleReplaceWordWithSynonym}
      />
      )}
      {academicToolsOpen && (
      <AcademicToolsModal
        open={academicToolsOpen}
        doc={doc}
        onClose={() => setAcademicToolsOpen(false)}
        onApplyStandard4433={() => {
          updatePageSetup({
            margins: { top: 4, left: 4, bottom: 3, right: 3 },
            defaultFontFamily: 'Times New Roman',
            defaultFontSizePt: 12,
            defaultLineSpacing: 1.5,
          });
          showToast('Format Standar Skripsi 4-4-3-3 diterapkan.');
        }}
        onInsertHtml={(html) => handleInsertHtmlBlock(html, 'Konten alat akademik disisipkan.')}
      />
      )}
      {isometricAssetsOpen && (
      <IsometricAssetsModal
        open={isometricAssetsOpen}
        onClose={() => setIsometricAssetsOpen(false)}
        onInsert={(html) => handleInsertHtmlBlock(html, 'Ilustrasi 3D / Vektor Aset disisipkan.')}
      />
      )}
      {manageSourcesOpen && (
      <ManageSourcesModal
        open={manageSourcesOpen}
        bibliography={doc.bibliography}
        onClose={() => setManageSourcesOpen(false)}
        onSave={(items) => {
          setDoc((prev) => ({ ...prev, bibliography: items, updatedAt: new Date().toISOString() }));
          showToast(`Sumber pustaka disimpan (${items.length} referensi).`);
        }}
      />
      )}
      {indexGlossaryOpen && (
      <IndexGlossaryModal
        open={indexGlossaryOpen}
        indexEntries={doc.indexEntries || []}
        glossaryEntries={doc.glossaryEntries || []}
        selectedText={selectedQuote}
        onClose={() => setIndexGlossaryOpen(false)}
        onAddIndexEntry={(term) => {
          setDoc((prev) => ({
            ...prev,
            indexEntries: Array.from(new Set([...(prev.indexEntries || []), term])).sort(),
          }));
          showToast(`Istilah "${term}" ditambahkan ke Indeks.`);
        }}
        onInsertIndexTable={() => {
          const sorted = [...(doc.indexEntries || [])].sort((a, b) => a.localeCompare(b, 'id'));
          const html =
            sorted.length === 0
              ? '<p class="no-indent"><em>Belum ada entri indeks. Gunakan Mark Entry terlebih dahulu.</em></p>'
              : `<h2>INDEKS ISTILAH</h2><p class="no-indent">${sorted.map((t) => escapeHtml(t)).join(' · ')}</p><p><br/></p>`;
          handleInsertHtmlBlock(html, 'Daftar Indeks alfabetis disisipkan.');
        }}
        onSaveGlossary={(entries) => {
          setDoc((prev) => ({ ...prev, glossaryEntries: entries }));
          showToast('Entri Glosarium disimpan.');
        }}
        onInsertGlossaryTable={(entries) => {
          const rows = entries
            .map((e) => `<tr><td><strong>${escapeHtml(e.term)}</strong></td><td>${escapeHtml(e.definition)}</td></tr>`)
            .join('');
          handleInsertHtmlBlock(
            `<h2>GLOSARIUM</h2><table class="academic-table"><thead><tr><th>Istilah</th><th>Definisi</th></tr></thead><tbody>${rows || '<tr><td>Istilah</td><td>Definisi</td></tr>'}</tbody></table><p><br/></p>`,
            'Tabel Glosarium disisipkan.'
          );
        }}
      />
      )}
      {envelopeLabelModal.open && (
      <EnvelopesLabelsModal
        open={envelopeLabelModal.open}
        mode={envelopeLabelModal.mode}
        onClose={() => setEnvelopeLabelModal((prev) => ({ ...prev, open: false }))}
        onInsertHtml={(html) => handleInsertHtmlBlock(html, 'Template surat/aturan Mail Merge disisipkan.')}
      />
      )}
      {immersiveReaderOpen && (
      <ImmersiveReaderOverlay
        open={immersiveReaderOpen}
        title={activeSection.title}
        plainText={stripHtml(activeSection.contentHtml)}
        speechStatus={speechStatus}
        onToggleReadAloud={handleToggleReadAloud}
        onStopReadAloud={handleStopReadAloud}
        onClose={() => setImmersiveReaderOpen(false)}
      />
      )}
      {macrosModalOpen && (
      <MacrosModal
        open={macrosModalOpen}
        onClose={() => setMacrosModalOpen(false)}
        onRunMacro={handleRunMacro}
      />
      )}
      {docPropertiesOpen && (
      <DocumentPropertiesModal
        open={docPropertiesOpen}
        metadata={doc.metadata}
        onClose={() => setDocPropertiesOpen(false)}
        onSave={(patch) => {
          updateMetadata(patch);
          showToast('Properti dokumen diperbarui.');
        }}
      />
      )}
      {zoomModalOpen && (
      <ZoomCustomModal
        open={zoomModalOpen}
        currentZoom={zoomPercent}
        onClose={() => setZoomModalOpen(false)}
        onApplyZoom={(pct) => {
          setZoomPercent(pct);
          showToast(`Zoom diatur ke ${pct}%.`);
        }}
      />
      )}
      {feedbackAboutModal.open && (
      <FeedbackAboutModal
        open={feedbackAboutModal.open}
        mode={feedbackAboutModal.mode}
        onClose={() => setFeedbackAboutModal((prev) => ({ ...prev, open: false }))}
        onSubmitted={(msg) => showToast(msg)}
      />
      )}
      </Suspense>

      {/* Print / Save PDF Multi-Page Output Container */}
      <PrintDocumentStack
        doc={doc}
        pageMap={pageMap}
        tocEntries={tocEntries}
        figures={figures}
        tables={tables}
        mailMergePrintRecipients={mailMergePrintRecipients}
      />
    </div>
  );
}
