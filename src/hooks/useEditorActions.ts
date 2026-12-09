import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { buildDaftarPustakaHtml } from '../components/A4PaperRenderer';
import { applyMediaGeometry, readMediaState } from '../components/InteractiveMediaOverlay';
import type { ChartConfig } from '../components/modals/WordChartModal';
import type { FontDetailConfig } from '../components/modals/WordDesktopModals';
import type { DrawingCanvasConfig } from '../components/modals/WordShapesCatalog';
import type { SmartArtConfig } from '../components/modals/WordSmartArtModal';
import type { AccessibilityIssue } from '../components/modals/RibbonToolsModals';
import type { QuickPartKind, WordArtStyleId } from '../data/wordArtPresets';
import {
  ActiveFormatState,
  ArrangeAction,
  BreakKind,
  BulletPresetId,
  DocStyleSetId,
  DocumentThemePreset,
  MultilevelPresetId,
  NumberingPresetId,
  ParagraphBorderStyle,
  STYLE_SETS,
  ShapeKind,
  TEXT_EFFECT_PRESETS,
  TextCaseMode,
  TextEffectId,
  VisualStyleId,
} from '../components/WordRibbon';
import type { ActiveParagraphIndent } from '../components/HorizontalRuler';
import {
  createDocumentFromGalleryTemplate,
  createDocumentFromTemplate,
  GalleryTemplateId,
} from '../data/templates';
import {
  AuthorityCitation,
  AwanDocument,
  BibliographyItem,
  CitationStyle,
  DocMetadata,
  DocSection,
  MailMergeDocType,
  MailMergeRecipient,
  PageNumberInfo,
  PageSetupConfig,
  ReviewComment,
  RulerTabStop,
  TemplateKind,
} from '../types/document';
import {
  AwanDocsOptions,
  DEFAULT_APP_OPTIONS,
  saveAppOptions,
} from '../utils/appOptions';
import {
  applyMailMergeToHtml,
  DEFAULT_MAIL_MERGE_RECIPIENTS,
  DOC_ACCENT_HEX,
  documentToPlainText,
  formatCitationInline,
  getNextCaptionPrefix,
  getNextFootnoteNumber,
  getPaperDimensionsMm,
  PuebiIssue,
  scanHtmlForPuebiIssues,
  sortBibliography,
  stripHtml,
} from '../utils/documentLogic';
import {
  clearAllLocalDocumentData,
  saveDocumentToIndexedDB,
} from '../utils/documentStorage';
import { plainTextToSanitizedHtml, sanitizePastedHtml } from '../utils/pasteSanitizer';
import {
  extractDocumentBookmarks,
  extractDocumentHeadingTargets,
  insertNoteReferencePreservingSelection,
  sanitizeFootnoteHtml,
  sanitizeOoxmlBookmarkName,
  triggerHighlightPulse,
  unwrapNoteAnnotationSpans,
} from '../utils/richFootnoteAndBookmark';
import type { InsertHyperlinkPayload } from '../components/modals/Modals';
import { AUTO_OVERRIDE_KINDS } from './useDocumentState';
import type { ModalManager } from './useModalManager';

export interface CapturedFormat {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikeThrough: boolean;
  foreColor?: string;
  hiliteColor?: string;
  fontFamily?: string;
  fontSizePt?: number;
  locked: boolean;
}

export const DEFAULT_ACTIVE_FORMATS: ActiveFormatState = {
  bold: false,
  italic: false,
  underline: false,
  strikeThrough: false,
  subscript: false,
  superscript: false,
  align: 'justify',
};

export function escapeHtml(raw: string): string {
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

export interface UseEditorActionsParams {
  doc: AwanDocument;
  setDoc: React.Dispatch<React.SetStateAction<AwanDocument>>;
  resetDocHistory: (nextDoc: AwanDocument) => void;
  undoHistory: () => AwanDocument | null;
  redoHistory: () => AwanDocument | null;
  activeSection: DocSection;
  activeSectionId: string;
  setActiveSectionId: React.Dispatch<React.SetStateAction<string>>;
  pageMap: Record<string, PageNumberInfo>;
  tocEntries: Array<{ title: string; level: number; pageLabel: string }>;
  figures: Array<{ label: string; sectionId: string }>;
  tables: Array<{ label: string; sectionId: string }>;
  docStats: { words: number };
  totalPages: number;
  updateMetadata: (patch: Partial<DocMetadata>) => void;
  updatePageSetup: (patch: Partial<PageSetupConfig>) => void;
  updateSection: (sectionId: string, patch: Partial<DocSection>) => void;
  commitSurfaceHtml: (sectionId: string, html: string, immediate?: boolean) => void;
  addSection: (payload: { kind: 'bab' | 'subbab'; title: string; parentId?: string }) => DocSection;
  reorderSection: (id: string, dir: 'up' | 'down') => void;
  deleteSection: (id: string) => DocSection | null;
  modals: ModalManager;
  appOptions: AwanDocsOptions;
  setAppOptions: React.Dispatch<React.SetStateAction<AwanDocsOptions>>;
  setThemeMode: React.Dispatch<React.SetStateAction<'light' | 'dark'>>;
  showRulers: boolean;
  setShowRulers: React.Dispatch<React.SetStateAction<boolean>>;
  setShowPilcrow: React.Dispatch<React.SetStateAction<boolean>>;
  setActiveTab: React.Dispatch<React.SetStateAction<import('../types/document').RibbonTab>>;
  viewMode: 'single' | 'all';
  setViewMode: React.Dispatch<React.SetStateAction<'single' | 'all'>>;
  setTemplatePanelOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setZoomPercent: React.Dispatch<React.SetStateAction<number>>;
  setFindReplaceOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setExternalFindQuery: React.Dispatch<React.SetStateAction<string>>;
  setExternalQueryToken: React.Dispatch<React.SetStateAction<number>>;
  setCommentsPanelOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedQuote: React.Dispatch<React.SetStateAction<string>>;
  setActiveParagraphIndent: React.Dispatch<React.SetStateAction<ActiveParagraphIndent | undefined>>;
  selectedMediaEl: HTMLElement | null;
  setSelectedMediaEl: React.Dispatch<React.SetStateAction<HTMLElement | null>>;
  setExternalCropMediaEl: React.Dispatch<React.SetStateAction<HTMLElement | null>>;
  setSyncToken: React.Dispatch<React.SetStateAction<number>>;
  manualEditorRef: React.MutableRefObject<HTMLDivElement | null>;
  focusedSectionIdRef: React.MutableRefObject<string>;
  mainScrollRef: React.MutableRefObject<HTMLDivElement | null>;
  fileImportInputRef: React.MutableRefObject<HTMLInputElement | null>;
  changePictureTargetRef: React.MutableRefObject<HTMLElement | null>;
  savedSelectionRangeRef: React.MutableRefObject<Range | null>;
  showToast: (msg: string) => void;
  nextFigurePrefix: string;
  storedDocIds: string[];
}

export function useEditorActions(params: UseEditorActionsParams) {
  const { setLang, locale, t, pick } = useI18n();
  const {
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
  } = params;

  const [formatPainterStyle, setFormatPainterStyle] = useState<CapturedFormat | null>(null);
  const [activeVisualStyle, setActiveVisualStyle] = useState<VisualStyleId>('normal');
  const [activeFormats, setActiveFormats] = useState<ActiveFormatState>(DEFAULT_ACTIVE_FORMATS);
  const [mailMergePreview, setMailMergePreview] = useState<boolean>(false);
  const [mailMergeIndex, setMailMergeIndex] = useState<number>(0);
  const [mailMergePrintRecipients, setMailMergePrintRecipients] = useState<
    MailMergeRecipient[] | null
  >(null);
  const [mailMergeDocType, setMailMergeDocType] = useState<MailMergeDocType>('surat');
  const [highlightMergeFields, setHighlightMergeFields] = useState(false);
  const [speechStatus, setSpeechStatus] = useState<'idle' | 'speaking' | 'paused'>('idle');
  const [readAloudRate, setReadAloudRate] = useState<number>(1.0);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isImporting, setIsImporting] = useState<boolean>(false);

  const activeRevisionIdxRef = useRef<number>(-1);
  const activeCommentIdxRef = useRef<number>(-1);
  const activeFootnoteIdxRef = useRef<number>(-1);

  const refreshActiveFormats = useCallback(() => {
    const el = manualEditorRef.current;
    const sel = window.getSelection();
    if (!el || !sel || !sel.anchorNode || !el.contains(sel.anchorNode)) return;

    let align: ActiveFormatState['align'] = 'justify';
    if (document.queryCommandState('justifyCenter')) align = 'center';
    else if (document.queryCommandState('justifyRight')) align = 'right';
    else if (document.queryCommandState('justifyLeft')) align = 'left';
    else if (document.queryCommandState('justifyFull')) align = 'justify';
    else {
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
  }, [manualEditorRef]);

  const getFocusedSection = useCallback((): DocSection => {
    const focusedId = focusedSectionIdRef.current;
    return doc.sections.find((s) => s.id === focusedId) || activeSection;
  }, [doc.sections, activeSection, focusedSectionIdRef]);

  const commitFocusedEditorHtml = useCallback(
    (html: string) => {
      const target = getFocusedSection();
      commitSurfaceHtml(target.id, html);
    },
    [getFocusedSection, commitSurfaceHtml]
  );

  const handleFocusSurface = useCallback(
    (sectionId: string, el: HTMLDivElement) => {
      focusedSectionIdRef.current = sectionId;
      manualEditorRef.current = el;
    },
    [focusedSectionIdRef, manualEditorRef]
  );

  const openHyperlinkDialog = useCallback(() => {
    modals.setHyperlinkTargetMediaEl(null);
    modals.setHyperlinkInitialUrl('');
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && manualEditorRef.current?.contains(sel.anchorNode)) {
      savedSelectionRangeRef.current = sel.getRangeAt(0).cloneRange();
      modals.setHyperlinkInitialText(sel.toString());
    } else {
      savedSelectionRangeRef.current = null;
      modals.setHyperlinkInitialText('');
    }
    modals.setHyperlinkModalOpen(true);
  }, [manualEditorRef, savedSelectionRangeRef, modals]);

  const openMediaLinkDialog = useCallback(
    (el: HTMLElement) => {
      const existingAnchor =
        (el.closest('a[href]') as HTMLAnchorElement | null) ||
        (el.querySelector('a[href]') as HTMLAnchorElement | null);
      const img = el.tagName === 'IMG' ? (el as HTMLImageElement) : el.querySelector('img');
      const existingHref = existingAnchor?.getAttribute('href') || '';
      modals.setHyperlinkTargetMediaEl(el);
      modals.setHyperlinkInitialUrl(existingHref);
      modals.setHyperlinkInitialText(img?.alt || el.getAttribute('data-alt') || '');
      modals.setHyperlinkModalOpen(true);
    },
    [modals]
  );

  const handleRemoveMediaLink = useCallback(() => {
    const target = modals.hyperlinkTargetMediaEl;
    if (!target || !target.isConnected) return;
    const anchor =
      (target.closest('a[href]') as HTMLAnchorElement | null) ||
      (target.querySelector('a[href]') as HTMLAnchorElement | null);
    if (anchor && anchor.parentNode) {
      while (anchor.firstChild) {
        anchor.parentNode.insertBefore(anchor.firstChild, anchor);
      }
      anchor.remove();
      if (manualEditorRef.current) commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
      showToast(t('toast.mediaLinkRemoved'));
    }
    modals.setHyperlinkTargetMediaEl(null);
    modals.setHyperlinkInitialUrl('');
  }, [modals, manualEditorRef, commitFocusedEditorHtml, showToast, t]);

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
    showToast(t('toast.undoApplied'));
  }, [undoHistory, setSelectedMediaEl, setExternalCropMediaEl, setSyncToken, setActiveSectionId, showToast]);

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
    showToast(t('toast.redoApplied'));
  }, [redoHistory, setSelectedMediaEl, setExternalCropMediaEl, setSyncToken, setActiveSectionId, showToast]);

  const handleInstantSave = useCallback(async () => {
    const rawTitle = (doc.metadata.projectTitle || '').trim();
    const isUntitled =
      !rawTitle || /^dokumen baru$/i.test(rawTitle) || /^untitled$/i.test(rawTitle);
    const alreadySaved = storedDocIds.includes(doc.id);

    if (isUntitled && !alreadySaved) {
      modals.setBackstageState({ open: true, section: 'saveAs' });
      showToast(t('toast.nameDocFirst'));
      return;
    }

    try {
      await saveDocumentToIndexedDB(doc);
      const hhmm = new Date().toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
      });
      showToast(t('toast.changesSavedAt', { time: hhmm }));
    } catch {
      showToast(t('toast.saveLocalFailed'));
    }
  }, [doc, storedDocIds, modals, showToast]);

  const handleResetManualOverride = (sectionId: string) => {
    updateSection(sectionId, { manualOverride: false, contentHtml: '' });
    setSyncToken((t) => t + 1);
    showToast(t('toast.sectionResynced'));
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
    showToast(t('toast.bibManualReady'));
  };

  const handleSelectSection = useCallback(
    (sectionId: string) => {
      setActiveSectionId(sectionId);
      focusedSectionIdRef.current = sectionId;
      activeRevisionIdxRef.current = -1;
      if (viewMode === 'single' && mainScrollRef.current) {
        mainScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [setActiveSectionId, focusedSectionIdRef, viewMode, mainScrollRef]
  );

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
      showToast(t('toast.autoSectionCreated', { title: titleMap[kind] }));
      return;
    }

    showToast(t('toast.sectionMissing', { name: kind.replace('_', ' ') }));
  };

  const handleAddSection = (payload: { kind: 'bab' | 'subbab'; title: string; parentId?: string }) => {
    const newSection = addSection(payload);
    showToast(t('toast.sectionAdded', { title: newSection.title }));
  };

  const handleReorderSection = (id: string, dir: 'up' | 'down') => {
    reorderSection(id, dir);
  };

  const handleDeleteSection = (id: string) => {
    const target = deleteSection(id);
    if (target) showToast(t('toast.sectionDeleted', { title: target.title }));
  };

  const handleAddBibliography = (item: Omit<BibliographyItem, 'id'>) => {
    setDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      bibliography: [...prev.bibliography, { ...item, id: `bib-${Date.now()}` }],
    }));
    showToast(t('toast.bibAdded'));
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
    if (kind === 'kosong' || kind === 'soal_ujian') setActiveTab('home');
    showToast(t('toast.newDocReady', { type: fresh.metadata.documentType || kind }));
  };

  const handleNewBlankDocument = () => handleSwitchTemplate('kosong');

  const handleTriggerImportFile = () => fileImportInputRef.current?.click();

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      setIsImporting(true);
      const lowerName = file.name.toLowerCase();
      if (lowerName.endsWith('.pdf')) {
        showToast(t('toast.convertingPdf', { name: file.name }));
      } else if (lowerName.endsWith('.doc')) {
        showToast(t('toast.convertingDoc', { name: file.name }));
      }
      const { importDocumentFile } = await import('../utils/documentImporter');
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
      const { exportDocumentToJsonFile } = await import('../utils/documentImporter');
      const fileName = exportDocumentToJsonFile(doc);
      showToast(t('toast.projectJsonSaved', { fileName }));
    } catch {
      showToast(t('toast.projectJsonFailed'));
    }
  };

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
      showToast(t('toast.selectParagraphForShading'));
      return;
    }
    if (color === 'transparent') {
      target.style.backgroundColor = '';
      if (!target.style.border && !target.style.borderLeft && !target.style.borderBottom && !target.style.borderTop) {
        target.style.padding = '';
      }
      showToast(t('toast.shadingRemoved'));
    } else {
      target.style.backgroundColor = color;
      target.style.padding = '5pt 8pt';
      target.style.borderRadius = '3px';
      showToast(t('toast.shadingApplied'));
    }
    commitFocusedEditorHtml(el.innerHTML);
  };

  const handleApplyParagraphBorder = (border: ParagraphBorderStyle) => {
    const el = manualEditorRef.current;
    if (border === 'horizontal-line') {
      handleInsertHtmlBlock(
        '<hr class="academic-hr" /><p><br/></p>',
        t('toast.horizontalLineInserted')
      );
      return;
    }

    const sel = window.getSelection();
    const anchor = sel?.anchorNode;
    const anchorEl = anchor instanceof HTMLElement ? anchor : anchor?.parentElement || null;
    const activeCell = el && anchorEl ? (anchorEl.closest('td, th') as HTMLElement | null) : null;
    const activeTable =
      activeCell && el?.contains(activeCell)
        ? (activeCell.closest('table') as HTMLTableElement | null)
        : null;

    if (el && activeSection && activeTable && activeCell) {
      const solid = '1px solid #334155';
      const rows = Array.from(activeTable.rows);
      const clearCellBorders = (cell: HTMLElement) => {
        cell.style.border = '';
        cell.style.borderTop = '';
        cell.style.borderBottom = '';
        cell.style.borderLeft = '';
        cell.style.borderRight = '';
      };

      if (border === 'none') {
        rows.forEach((r) => Array.from(r.cells).forEach((c) => {
          clearCellBorders(c);
          c.style.border = 'none';
        }));
        showToast(t('toast.borderRemoved'));
      } else if (border === 'all') {
        rows.forEach((r) => Array.from(r.cells).forEach((c) => {
          clearCellBorders(c);
          c.style.border = solid;
        }));
        showToast(t('toast.borderBoxApplied'));
      } else if (border === 'outside') {
        rows.forEach((r, rIdx) => {
          const cells = Array.from(r.cells);
          cells.forEach((c, cIdx) => {
            clearCellBorders(c);
            c.style.borderTop = rIdx === 0 ? solid : 'none';
            c.style.borderBottom = rIdx === rows.length - 1 ? solid : 'none';
            c.style.borderLeft = cIdx === 0 ? solid : 'none';
            c.style.borderRight = cIdx === cells.length - 1 ? solid : 'none';
          });
        });
        showToast(t('toast.borderOutsideApplied'));
      } else if (border === 'inside') {
        rows.forEach((r, rIdx) => {
          const cells = Array.from(r.cells);
          cells.forEach((c, cIdx) => {
            clearCellBorders(c);
            c.style.borderTop = rIdx > 0 ? solid : 'none';
            c.style.borderBottom = rIdx < rows.length - 1 ? solid : 'none';
            c.style.borderLeft = cIdx > 0 ? solid : 'none';
            c.style.borderRight = cIdx < cells.length - 1 ? solid : 'none';
          });
        });
        showToast(t('toast.borderInsideApplied'));
      } else if (border === 'inside-h') {
        rows.forEach((r, rIdx) => {
          Array.from(r.cells).forEach((c) => {
            c.style.borderTop = rIdx > 0 ? solid : c.style.borderTop;
            c.style.borderBottom = rIdx < rows.length - 1 ? solid : c.style.borderBottom;
          });
        });
        showToast(t('toast.borderInsideHApplied'));
      } else if (border === 'inside-v') {
        rows.forEach((r) => {
          const cells = Array.from(r.cells);
          cells.forEach((c, cIdx) => {
            c.style.borderLeft = cIdx > 0 ? solid : c.style.borderLeft;
            c.style.borderRight = cIdx < cells.length - 1 ? solid : c.style.borderRight;
          });
        });
        showToast(t('toast.borderInsideVApplied'));
      } else if (border === 'bottom') {
        activeCell.style.borderBottom = '1.5px solid #1F2937';
        showToast(t('toast.borderBottomApplied'));
      } else if (border === 'top') {
        activeCell.style.borderTop = '1.5px solid #1F2937';
        showToast(t('toast.borderTopApplied'));
      } else if (border === 'left') {
        activeCell.style.borderLeft = '1.5px solid #1F2937';
        showToast(t('toast.borderLeftApplied'));
      } else if (border === 'right') {
        activeCell.style.borderRight = '1.5px solid #1F2937';
        showToast(t('toast.borderRightApplied'));
      }
      commitFocusedEditorHtml(el.innerHTML);
      return;
    }

    const target = getActiveBlockElement();
    if (!el || !activeSection || !target) {
      showToast(t('toast.selectParagraphForBorder'));
      return;
    }
    target.style.border = '';
    target.style.borderTop = '';
    target.style.borderBottom = '';
    target.style.borderLeft = '';
    target.style.borderRight = '';

    if (border === 'none') {
      if (!target.style.backgroundColor) target.style.padding = '';
      showToast(t('toast.borderRemoved'));
    } else if (border === 'all' || border === 'outside') {
      target.style.border = '1px solid #334155';
      target.style.padding = '6pt 8pt';
      target.style.borderRadius = '3px';
      showToast(t(border === 'outside' ? 'toast.borderOutsideApplied' : 'toast.borderBoxApplied'));
    } else if (border === 'bottom') {
      target.style.borderBottom = '1.5px solid #1F2937';
      target.style.paddingBottom = '4pt';
      showToast(t('toast.borderBottomApplied'));
    } else if (border === 'top') {
      target.style.borderTop = '1.5px solid #1F2937';
      target.style.paddingTop = '4pt';
      showToast(t('toast.borderTopApplied'));
    } else if (border === 'left') {
      target.style.borderLeft = '3px solid #0B57D0';
      target.style.paddingLeft = '10pt';
      showToast(t('toast.borderLeftApplied'));
    } else if (border === 'right') {
      target.style.borderRight = '3px solid #0B57D0';
      target.style.paddingRight = '10pt';
      showToast(t('toast.borderRightApplied'));
    } else if (border === 'inside' || border === 'inside-h') {
      target.style.borderTop = '1px solid #64748B';
      target.style.borderBottom = '1px solid #64748B';
      target.style.paddingTop = '4pt';
      target.style.paddingBottom = '4pt';
      showToast(t(border === 'inside' ? 'toast.borderInsideApplied' : 'toast.borderInsideHApplied'));
    } else if (border === 'inside-v') {
      target.style.borderLeft = '1px solid #64748B';
      target.style.borderRight = '1px solid #64748B';
      target.style.paddingLeft = '8pt';
      target.style.paddingRight = '8pt';
      showToast(t('toast.borderInsideVApplied'));
    }
    commitFocusedEditorHtml(el.innerHTML);
  };

  const handleClipboardCopy = async () => {
    const sel = window.getSelection();
    const selected = sel?.toString() || '';
    if (!selected) {
      showToast(t('toast.selectTextToCopy'));
      return;
    }
    try {
      await navigator.clipboard.writeText(selected);
    } catch {
      document.execCommand('copy');
    }
    showToast(t('toast.copiedToClipboard'));
  };

  const handleClipboardCut = async () => {
    const el = manualEditorRef.current;
    const sel = window.getSelection();
    const selected = sel?.toString() || '';
    if (!el || !activeSection || !selected) {
      showToast(t('toast.selectTextToCut'));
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
    showToast(t('toast.cutToClipboard'));
  };

  const handleClipboardPaste = async () => {
    const el = manualEditorRef.current;
    if (!el || !activeSection) return;
    el.focus();
    try {
      const clipText = await navigator.clipboard.readText();
      if (!clipText) {
        showToast(t('toast.clipboardEmpty'));
        return;
      }
      document.execCommand('insertText', false, clipText);
      commitFocusedEditorHtml(el.innerHTML);
      showToast(t('toast.pastedFromClipboard'));
    } catch {
      showToast(t('toast.clipboardFallbackCtrlV'));
    }
  };

  const captureCurrentSelectionFormat = (locked: boolean): CapturedFormat => {
    const sel = window.getSelection();
    const anchorEl =
      sel?.anchorNode instanceof HTMLElement
        ? sel.anchorNode
        : sel?.anchorNode?.parentElement || null;
    const computed = anchorEl ? window.getComputedStyle(anchorEl) : null;
    const rawBg = computed?.backgroundColor || '';
    const hasHighlight =
      rawBg &&
      rawBg !== 'rgba(0, 0, 0, 0)' &&
      rawBg !== 'transparent' &&
      rawBg !== 'rgb(255, 255, 255)';
    const parsedPx = computed ? parseFloat(computed.fontSize) : NaN;
    const fontSizePt = Number.isFinite(parsedPx) ? Math.round((parsedPx * 72) / 96) : undefined;
    const rawFamily = computed?.fontFamily?.split(',')[0]?.replace(/['"]/g, '').trim();

    return {
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      strikeThrough: document.queryCommandState('strikeThrough'),
      foreColor: document.queryCommandValue('foreColor') || computed?.color || undefined,
      hiliteColor: hasHighlight ? rawBg : undefined,
      fontFamily: rawFamily || undefined,
      fontSizePt,
      locked,
    };
  };

  // True Format Painter: 1 click = single apply; double-click = locked continuous mode until Esc
  const handleToggleFormatPainter = () => {
    if (formatPainterStyle) {
      setFormatPainterStyle(null);
      showToast(t('toast.formatPainterOff'));
      return;
    }
    const captured = captureCurrentSelectionFormat(false);
    setFormatPainterStyle(captured);
    showToast(t('toast.formatPainterSingle'));
  };

  const handleLockFormatPainter = () => {
    const captured = formatPainterStyle
      ? { ...formatPainterStyle, locked: true }
      : captureCurrentSelectionFormat(true);
    setFormatPainterStyle(captured);
    showToast(t('toast.formatPainterLocked'));
  };

  const handleApplyVisualStyle = (styleId: VisualStyleId) => {
    const el = manualEditorRef.current;
    if (!el || !activeSection) return;
    el.focus();
    setActiveVisualStyle(styleId);

    const accentHex = DOC_ACCENT_HEX[doc.pageSetup.docAccentColor || 'ocean']?.primary || '#0B57D0';

    const applyInlineSpanStyle = (cssText: string) => {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && el.contains(sel.anchorNode)) {
        const selectedText = sel.toString();
        document.execCommand(
          'insertHTML',
          false,
          `<span style="${cssText}">${escapeHtml(selectedText)}</span>`
        );
      } else {
        const target = getActiveBlockElement();
        if (target && el.contains(target)) {
          target.setAttribute('style', `${target.getAttribute('style') || ''};${cssText}`);
        }
      }
    };

    if (styleId === 'h1' || styleId === 'h2' || styleId === 'h3') {
      document.execCommand('formatBlock', false, `<${styleId}>`);
    } else if (styleId === 'quote') {
      document.execCommand('formatBlock', false, '<blockquote>');
      const targetBq = getActiveBlockElement();
      if (targetBq?.tagName === 'BLOCKQUOTE') {
        targetBq.classList.remove('intense-quote');
      }
    } else if (styleId === 'intense-quote') {
      document.execCommand('formatBlock', false, '<blockquote>');
      const targetBq = getActiveBlockElement();
      if (targetBq?.tagName === 'BLOCKQUOTE') {
        targetBq.classList.add('intense-quote');
        targetBq.style.borderTop = `1px solid ${accentHex}`;
        targetBq.style.borderBottom = `1px solid ${accentHex}`;
        targetBq.style.color = accentHex;
        targetBq.style.textAlign = 'center';
        targetBq.style.fontStyle = 'italic';
      }
    } else if (styleId === 'code') {
      const selText = window.getSelection()?.toString() || '// Tulis blok kode di sini';
      document.execCommand(
        'insertHTML',
        false,
        `<pre class="academic-codeblock"><code>${escapeHtml(selText)}</code></pre><p><br/></p>`
      );
    } else if (styleId === 'subtle-emphasis') {
      applyInlineSpanStyle('font-style:italic;color:#525866;');
    } else if (styleId === 'emphasis') {
      applyInlineSpanStyle('font-style:italic;color:#1B1C1E;');
    } else if (styleId === 'intense-emphasis') {
      applyInlineSpanStyle(`font-style:italic;font-weight:600;color:${accentHex};`);
    } else if (styleId === 'strong') {
      applyInlineSpanStyle('font-weight:700;');
    } else if (styleId === 'subtle-reference') {
      applyInlineSpanStyle('font-variant:small-caps;letter-spacing:0.04em;color:#525866;');
    } else if (styleId === 'intense-reference') {
      applyInlineSpanStyle(
        `font-variant:small-caps;font-weight:700;letter-spacing:0.05em;color:${accentHex};text-decoration:underline;`
      );
    } else if (styleId === 'book-title') {
      applyInlineSpanStyle('font-weight:700;font-style:italic;letter-spacing:0.03em;');
    } else if (styleId === 'title' || styleId === 'subtitle') {
      document.execCommand('formatBlock', false, '<p>');
      const targetP = getActiveBlockElement();
      if (targetP && el.contains(targetP)) {
        targetP.classList.add('no-indent');
        targetP.classList.remove('no-spacing', 'list-paragraph');
        if (styleId === 'title') {
          targetP.style.fontSize = '22pt';
          targetP.style.fontWeight = '700';
          targetP.style.fontStyle = '';
          targetP.style.color = '';
          targetP.style.textAlign = 'center';
        } else {
          targetP.style.fontSize = '13pt';
          targetP.style.fontWeight = '400';
          targetP.style.fontStyle = 'italic';
          targetP.style.color = '#475569';
          targetP.style.textAlign = 'center';
        }
      }
    } else if (styleId === 'list-paragraph') {
      document.execCommand('formatBlock', false, '<p>');
      const targetP = getActiveBlockElement();
      if (targetP && el.contains(targetP)) {
        targetP.classList.add('list-paragraph', 'no-indent');
        targetP.classList.remove('no-spacing');
        targetP.style.marginLeft = '1.27cm';
      }
    } else {
      document.execCommand('formatBlock', false, '<p>');
      const targetP = getActiveBlockElement();
      if (targetP && el.contains(targetP)) {
        targetP.classList.remove('list-paragraph');
        targetP.style.fontSize = '';
        targetP.style.fontWeight = '';
        targetP.style.fontStyle = '';
        targetP.style.color = '';
        targetP.style.marginLeft = '';
        if (styleId === 'no-spacing') {
          targetP.classList.add('no-spacing', 'no-indent');
        } else {
          targetP.classList.remove('no-spacing', 'no-indent');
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

    if (formatPainterStyle.bold !== document.queryCommandState('bold')) document.execCommand('bold');
    if (formatPainterStyle.italic !== document.queryCommandState('italic')) document.execCommand('italic');
    if (formatPainterStyle.underline !== document.queryCommandState('underline')) document.execCommand('underline');
    if (formatPainterStyle.strikeThrough !== document.queryCommandState('strikeThrough')) {
      document.execCommand('strikeThrough');
    }
    if (formatPainterStyle.foreColor) {
      document.execCommand('foreColor', false, formatPainterStyle.foreColor);
    }
    if (formatPainterStyle.hiliteColor) {
      document.execCommand('hiliteColor', false, formatPainterStyle.hiliteColor);
    }
    if (formatPainterStyle.fontFamily) {
      document.execCommand('fontName', false, formatPainterStyle.fontFamily);
    }
    if (formatPainterStyle.fontSizePt && sel.toString()) {
      const currNode =
        sel.anchorNode instanceof HTMLElement
          ? sel.anchorNode
          : sel.anchorNode?.parentElement || null;
      if (currNode && el.contains(currNode) && currNode.tagName === 'SPAN') {
        currNode.style.fontSize = `${formatPainterStyle.fontSizePt}pt`;
      }
    }

    commitFocusedEditorHtml(el.innerHTML);
    refreshActiveFormats();
    if (!formatPainterStyle.locked) {
      setFormatPainterStyle(null);
      showToast(t('toast.formatPainterApplied'));
    } else {
      showToast(t('toast.formatPainterAppliedLocked'));
    }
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
    const nextPt = direction === 'up' ? Math.min(72, current + 1) : Math.max(8, current - 1);
    handleApplyFontSize(nextPt);
    showToast(t('toast.fontSizeChanged', { size: nextPt }));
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
      showToast(t('toast.caseUpdatedSelection'));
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
      showToast(t('toast.caseUpdatedParagraph'));
    } else {
      showToast(t('toast.selectForCase'));
    }
  };

  const handleToggleFirstLineIndent = () => {
    const el = manualEditorRef.current;
    if (!el || !activeSection) return;
    const sel = window.getSelection();
    const anchor = sel?.anchorNode;
    const targetP =
      anchor instanceof HTMLElement ? anchor.closest('p') : anchor?.parentElement?.closest('p');
    if (targetP && el.contains(targetP)) {
      if (targetP.classList.contains('no-indent')) {
        targetP.classList.remove('no-indent');
        targetP.style.textIndent = '1.27cm';
      } else {
        targetP.classList.add('no-indent');
        targetP.style.textIndent = '0';
      }
      commitFocusedEditorHtml(el.innerHTML);
      showToast(t('toast.firstLineIndentUpdated'));
    } else {
      handleExecManualCommand('indent');
    }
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
    showToast(toastText || t('toast.elementInserted'));
  };

  const handleInsertMultilevelList = () => {
    if (!activeSection) return;
    handleInsertHtmlBlock(
      '<ol class="multilevel-list"><li>Pokok bahasan utama<ol><li>Rincian sub-poin pertama</li><li>Rincian sub-poin kedua</li></ol></li><li>Pokok bahasan lanjutan</li></ol><p><br/></p>',
      t('toast.multilevelListInserted')
    );
  };

  const handleSelectAllEditor = () => {
    const el = manualEditorRef.current;
    if (!el) {
      showToast(t('toast.clickPaperToSelectAll'));
      return;
    }
    el.focus();
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    showToast(t('toast.allTextSelected'));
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
        showToast(t('toast.listSingleItem'));
        return;
      }
      items.sort(
        (a, b) =>
          mult * (a.textContent || '').trim().localeCompare((b.textContent || '').trim(), 'id')
      );
      items.forEach((li) => listEl.appendChild(li));
      commitFocusedEditorHtml(el.innerHTML);
      showToast(t('toast.listSorted', { count: items.length, dir: labelDir }));
      return;
    }

    const paragraphs = Array.from(el.children).filter(
      (c) =>
        c.tagName === 'P' &&
        !c.classList.contains('table-caption') &&
        stripHtml(c.innerHTML).length > 0
    );
    if (paragraphs.length < 2) {
      showToast(t('toast.needTwoParagraphsToSort'));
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
      showToast(t('toast.paragraphsSorted', { count: sorted.length, dir: labelDir }));
    }
  };

  const handleClearFormatting = () => {
    handleExecManualCommand('removeFormat');
    handleApplyVisualStyle('normal');
  };

  const handleInsertBlankPage = () => {
    handleInsertHtmlBlock(
      '<hr class="page-break-marker" /><p class="no-indent"><br/></p><hr class="page-break-marker" /><p><br/></p>',
      t('toast.blankPageInserted')
    );
  };

  const handleInsertTextBox = () => {
    handleInsertHtmlBlock(
      '<aside class="academic-textbox"><p><strong>Sorotan Akademik:</strong> Tuliskan ringkasan definisi, catatan penting, atau temuan utama di dalam kotak teks ini.</p></aside><p><br/></p>',
      t('toast.textBoxInserted')
    );
  };

  const handleInsertShape = async (shape: ShapeKind) => {
    const accent = DOC_ACCENT_HEX[doc.pageSetup.docAccentColor || 'ocean']?.primary || '#0B57D0';
    const soft = DOC_ACCENT_HEX[doc.pageSetup.docAccentColor || 'ocean']?.softBg || '#EDF2FA';
    const { buildInteractiveShapeHtml } = await import('../components/modals/WordShapesCatalog');
    const html = buildInteractiveShapeHtml(shape, soft, accent);
    handleInsertHtmlBlock(
      html,
      t('toast.shapeInserted')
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
        t('toast.sectionBreakNext')
      );
      return;
    }
    handleInsertHtmlBlock(
      '<hr class="section-break-marker" data-section-break="continuous" data-break-label="Pemisah Bagian (Continuous)" /><p><br/></p>',
      t('toast.sectionBreakContinuous')
    );
  };

  const handleInsertQuickPart = async (kind: QuickPartKind) => {
    const { buildQuickPartHtml } = await import('../components/modals/WordInsertBuilders');
    const html = buildQuickPartHtml(kind, doc.metadata);
    handleInsertHtmlBlock(html, t('toast.quickPartInserted'));
  };

  const handleInsertWordArt = async (styleId: WordArtStyleId) => {
    const { buildWordArtHtml } = await import('../components/modals/WordInsertBuilders');
    const html = buildWordArtHtml(styleId);
    handleInsertHtmlBlock(html, t('toast.wordArtInserted'));
  };

  const handleInsertCrossReference = (label: string, targetSectionId: string) => {
    const safeLabel = escapeHtml(label);
    const refHtml = `<a href="#sec-${targetSectionId}" data-ref-section="${targetSectionId}" class="doc-crossref">${safeLabel}</a> `;
    const el = manualEditorRef.current;
    if (el && activeSection) {
      el.focus();
      const inserted = document.execCommand('insertHTML', false, refHtml);
      if (inserted) {
        commitFocusedEditorHtml(el.innerHTML);
        showToast(t('toast.crossRefInserted', { label }));
        return;
      }
    }
    handleInsertHtmlBlock(`<p class="no-indent">${refHtml}</p>`, `Rujuk silang "${label}" disisipkan.`);
  };

  const handleEditSmartArt = (config: SmartArtConfig, onApplyHtml: (newHtml: string) => void) => {
    modals.setSmartArtModalState({ open: true, initialConfig: config, onApplyEdit: onApplyHtml });
  };

  const handleEditChart = (config: ChartConfig, onApplyHtml: (newHtml: string) => void) => {
    modals.setChartModalState({ open: true, initialConfig: config, onApplyEdit: onApplyHtml });
  };

  const handleEditDrawingCanvas = (
    config: DrawingCanvasConfig,
    onApplyHtml: (newHtml: string) => void
  ) => {
    modals.setDrawingCanvasModalState({ open: true, initialConfig: config, onApplyEdit: onApplyHtml });
  };

  const handleToggleDropCap = () => {
    const el = manualEditorRef.current;
    const target = getActiveBlockElement();
    if (!el || !activeSection || !target) {
      showToast(t('toast.selectParagraphForDropCap'));
      return;
    }
    if (target.classList.contains('drop-cap')) {
      target.classList.remove('drop-cap');
      target.classList.remove('no-indent');
      showToast(t('toast.dropCapRemoved'));
    } else {
      target.classList.add('drop-cap');
      target.classList.add('no-indent');
      showToast(t('toast.dropCapApplied'));
    }
    commitFocusedEditorHtml(el.innerHTML);
  };

  const existingBookmarks = useMemo(
    () => extractDocumentBookmarks(doc.sections),
    [doc.sections]
  );

  const documentHeadingTargets = useMemo(
    () => extractDocumentHeadingTargets(doc.sections),
    [doc.sections]
  );

  const handleInsertBookmark = (rawName: string) => {
    if (!activeSection) return;
    const safeName = sanitizeOoxmlBookmarkName(rawName);
    const escaped = escapeHtml(safeName);
    const el = manualEditorRef.current;
    if (el) {
      el.focus();
      const sel = window.getSelection();
      const selectedText =
        sel && sel.rangeCount > 0 && el.contains(sel.getRangeAt(0).commonAncestorContainer)
          ? sel.toString()
          : '';
      const html = selectedText.trim()
        ? `<span id="bm-${escaped}" data-bookmark="${escaped}" data-bookmark-name="${escaped}" class="doc-bookmark-anchor">${escapeHtml(selectedText)}</span>`
        : `<span id="bm-${escaped}" data-bookmark="${escaped}" data-bookmark-name="${escaped}" class="doc-bookmark">#${escaped}</span> `;
      const inserted = document.execCommand('insertHTML', false, html);
      if (inserted) {
        commitFocusedEditorHtml(el.innerHTML);
        showToast(t('toast.bookmarkInserted', { name: safeName }));
        return;
      }
    }
    const fallbackHtml = `<span id="bm-${escaped}" data-bookmark="${escaped}" data-bookmark-name="${escaped}" class="doc-bookmark">#${escaped}</span> `;
    handleInsertHtmlBlock(`<p class="no-indent">${fallbackHtml}</p>`, t('toast.bookmarkInserted', { name: safeName }));
  };

  const handleDeleteBookmark = (name: string) => {
    const safeName = name.trim();
    if (!safeName) return;
    let changed = false;
    const nextSections = doc.sections.map((sec) => {
      const html = sec.contentHtml || '';
      if (!html.includes(safeName)) return sec;
      const parser = new DOMParser();
      const parsed = parser.parseFromString(`<div>${html}</div>`, 'text/html');
      const root = parsed.body.firstElementChild;
      if (!root) return sec;
      let secChanged = false;
      const matched = Array.from(
        root.querySelectorAll<HTMLElement>('[data-bookmark], [data-bookmark-name]')
      ).filter(
        (node) =>
          node.getAttribute('data-bookmark-name') === safeName ||
          node.getAttribute('data-bookmark') === safeName
      );
      for (const node of matched) {
        secChanged = true;
        if (
          node.tagName.toLowerCase() === 'span' &&
          (node.classList.contains('doc-bookmark') || node.classList.contains('doc-bookmark-anchor'))
        ) {
          const isPillOnly =
            node.classList.contains('doc-bookmark') && (node.textContent || '').trim() === `#${safeName}`;
          if (isPillOnly) {
            node.remove();
          } else {
            const parent = node.parentNode;
            if (parent) {
              while (node.firstChild) parent.insertBefore(node.firstChild, node);
              node.remove();
            }
          }
        } else {
          node.removeAttribute('data-bookmark');
          node.removeAttribute('data-bookmark-name');
          if (node.id === `bm-${safeName}`) node.removeAttribute('id');
        }
      }
      if (!secChanged) return sec;
      changed = true;
      return { ...sec, contentHtml: root.innerHTML };
    });
    if (changed) {
      setDoc((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        sections: nextSections,
      }));
      setSyncToken((n) => n + 1);
      showToast(t('toast.bookmarkDeleted', { name: safeName }));
    }
  };

  const scrollToAnchorInDom = (anchorName: string): boolean => {
    const safe = anchorName.trim();
    const normalized = sanitizeOoxmlBookmarkName(safe);
    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>(
        '.a4-sheet [data-bookmark-name], .a4-sheet [data-bookmark], .a4-sheet [id^="bm-"], .a4-sheet [data-section-id]'
      )
    );
    const target = candidates.find((el) => {
      const bmName = el.getAttribute('data-bookmark-name') || el.getAttribute('data-bookmark') || '';
      if (bmName === safe || bmName === normalized) return true;
      if (el.id === `bm-${safe}` || el.id === `bm-${normalized}`) return true;
      const secIdAttr = el.getAttribute('data-section-id');
      if (secIdAttr && sanitizeOoxmlBookmarkName(`sec_${secIdAttr}`) === normalized) return true;
      return false;
    });
    if (!target) return false;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.classList.add('ring-2', 'ring-[var(--m3-primary)]', 'rounded-sm');
    window.setTimeout(() => {
      target.classList.remove('ring-2', 'ring-[var(--m3-primary)]', 'rounded-sm');
    }, 1500);
    return true;
  };

  const handleJumpToBookmark = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    const normalized = sanitizeOoxmlBookmarkName(clean);
    if (scrollToAnchorInDom(clean)) {
      showToast(t('toast.bookmarkJumped', { name: clean }));
      return;
    }

    // Locate target section (bookmark or heading) across all sections and switch to it first.
    const bmMatch = existingBookmarks.find(
      (b) => b.name === clean || sanitizeOoxmlBookmarkName(b.name) === normalized
    );
    const hdgMatch = documentHeadingTargets.find(
      (h) => h.anchorName === clean || sanitizeOoxmlBookmarkName(h.anchorName) === normalized
    );
    const secMatch = doc.sections.find(
      (s) => sanitizeOoxmlBookmarkName(`sec_${s.id}`) === normalized
    );
    const targetSectionId = bmMatch?.sectionId || hdgMatch?.sectionId || secMatch?.id;
    if (targetSectionId) {
      setActiveSectionId(targetSectionId);
      window.setTimeout(() => {
        scrollToAnchorInDom(clean);
      }, 120);
      showToast(t('toast.bookmarkJumped', { name: clean }));
      return;
    }
    showToast(t('toast.bookmarkNotFound', { name: clean }));
  };

  const handleInsertEndnote = () => {
    if (!activeSection) return;
    const htmlCombined = doc.sections.map((s) => s.contentHtml || '').join(' ');
    const usedNums: number[] = [];
    const blockIdRe = /data-endnote-(?:block-id|id)=["'](\d+)["']/gi;
    let bm: RegExpExecArray | null;
    while ((bm = blockIdRe.exec(htmlCombined)) !== null) {
      const n = Number(bm[1]);
      if (Number.isInteger(n) && n > 0) usedNums.push(n);
    }
    const legacyMatches = (activeSection.contentHtml || '').match(/class="academic-endnote"/g);
    const nextNum = Math.max(
      usedNums.length > 0 ? Math.max(...usedNums) + 1 : 1,
      (legacyMatches ? legacyMatches.length : 0) + 1
    );
    const refId = String(nextNum);
    const refLabel = `e${nextNum}`;
    const endnotePlaceholder = pick(
      `Catatan akhir ke-${nextNum}: tuliskan keterangan rujukan tambahan atau lampiran ringkas di sini.`,
      `Endnote #${nextNum}: write additional reference notes or brief appendix remarks here.`
    );
    const backrefTooltip = pick(
      'Klik nomor untuk kembali ke referensi di teks',
      'Click number to jump back to text reference'
    );
    const refTooltip = pick(
      'Klik untuk melompat ke catatan akhir',
      'Click to jump to endnote'
    );
    const endnoteBlock = `<div class="academic-endnote" data-endnote-block-id="${refId}" id="endnote-item-${refId}"><sup class="doc-endnote-backref" data-endnote-backref="${refId}" title="${escapeHtml(backrefTooltip)}">${refLabel}</sup> ${escapeHtml(endnotePlaceholder)}</div>`;

    const el = manualEditorRef.current;
    if (el) {
      const sel = window.getSelection();
      const activeRange =
        sel && sel.rangeCount > 0 && el.contains(sel.getRangeAt(0).commonAncestorContainer)
          ? sel.getRangeAt(0).cloneRange()
          : savedSelectionRangeRef.current;
      el.focus();
      insertNoteReferencePreservingSelection(el, activeRange, {
        kind: 'endnote',
        refId,
        refLabel,
        tooltip: refTooltip,
      });
      savedSelectionRangeRef.current = null;
      updateSection(activeSection.id, { contentHtml: `${el.innerHTML}${endnoteBlock}` });
      setSyncToken((tk) => tk + 1);
      showToast(t('toast.endnoteInserted', { num: nextNum }));
      window.setTimeout(() => {
        const targetEl = document.querySelector<HTMLElement>(`[data-endnote-block-id="${refId}"]`);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          triggerHighlightPulse(targetEl);
        }
      }, 120);
      return;
    }
    const markerHtml = `<sup class="doc-endnote-ref" data-endnote-id="${refId}" title="${escapeHtml(refTooltip)}">${refLabel}</sup>`;
    handleInsertHtmlBlock(`<p>${markerHtml}</p>${endnoteBlock}`, t('toast.endnoteInserted', { num: nextNum }));
  };

  const handleInsertCaption = (kind: 'gambar' | 'tabel' | 'persamaan', text: string) => {
    const safeText = escapeHtml(text);
    const mediaTarget = modals.captionTargetMediaEl;
    modals.setCaptionTargetMediaEl(null);

    if (kind === 'gambar' && mediaTarget && mediaTarget.isConnected && manualEditorRef.current?.contains(mediaTarget)) {
      if (mediaTarget.tagName === 'FIGURE') {
        let cap = mediaTarget.querySelector('figcaption');
        if (!cap) {
          cap = document.createElement('figcaption');
          mediaTarget.appendChild(cap);
        }
        cap.textContent = text;
      } else {
        const capP = document.createElement('p');
        capP.className = 'table-caption';
        capP.style.textAlign = 'center';
        capP.style.fontStyle = 'italic';
        capP.style.margin = '4pt 0 8pt 0';
        capP.textContent = text;
        const hostBlock = mediaTarget.closest('p, div') || mediaTarget;
        if (hostBlock && hostBlock !== manualEditorRef.current && hostBlock.parentNode) {
          hostBlock.after(capP);
        } else {
          mediaTarget.after(capP);
        }
      }
      commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
      showToast(t('toast.captionInserted', { text }));
      return;
    }

    const html =
      kind === 'gambar'
        ? `<figure class="academic-figure"><figcaption>${safeText}</figcaption></figure><p><br/></p>`
        : kind === 'tabel'
          ? `<p class="table-caption">${safeText}</p><p><br/></p>`
          : `<p class="no-indent" style="text-align:center;font-style:italic;margin:6pt 0;">${safeText}</p><p><br/></p>`;
    handleInsertHtmlBlock(
      html,
      kind === 'persamaan'
        ? `Keterangan "${text}" disisipkan.`
        : `Caption "${text}" disisipkan & tersinkron ke Daftar ${kind === 'gambar' ? 'Gambar' : 'Tabel'}.`
    );
  };

  const handleApplyStyleSet = (setId: DocStyleSetId) => {
    const legacyAlias: Partial<Record<DocStyleSetId, DocStyleSetId>> = {
      'modern-clean': 'basic-simple',
      'journal-garamond': 'basic-elegant',
      'tech-report': 'minimalist',
    };
    const resolvedId = legacyAlias[setId] || setId;
    const preset = STYLE_SETS.find((s) => s.id === resolvedId) || STYLE_SETS[0];
    updatePageSetup({
      docStyleSetId: preset.id,
      defaultFontFamily: preset.fontFamily,
      headingFontFamily: preset.headingFont,
      defaultFontSizePt: preset.fontSizePt,
      defaultLineSpacing: preset.lineSpacing,
      paragraphSpacingAfterPt: preset.paraAfterPt,
      docAccentColor: preset.accentColor,
      docAccentCustomHex: preset.id === 'bw-classic' ? '#111827' : undefined,
      docAccentSoftHex: undefined,
    });
    showToast(t('toast.styleSetApplied', { label: pick(preset.label, preset.labelEn) }));
  };

  const handleResetStyleSet = () => {
    updatePageSetup({
      docStyleSetId: 'academic-classic',
      defaultFontFamily: 'Times New Roman',
      headingFontFamily: 'Times New Roman',
      defaultFontSizePt: 12,
      defaultLineSpacing: 1.5,
      paragraphSpacingBeforePt: 0,
      paragraphSpacingAfterPt: 6,
      docAccentColor: 'ocean',
      docColorPaletteId: undefined,
      docAccentCustomHex: undefined,
      docAccentSecondaryHex: undefined,
      docHeadingColorHex: undefined,
      docLinkColorHex: undefined,
      docAccentSoftHex: undefined,
      shapeEffectPreset: 'clean',
    });
    showToast(t('toast.styleSetResetDefault'));
  };

  const handleInsertCurrentDate = () => {
    if (!activeSection) return;
    const formattedDate = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const el = manualEditorRef.current;
    if (el) {
      el.focus();
      const ok = document.execCommand('insertText', false, formattedDate);
      if (ok) {
        commitFocusedEditorHtml(el.innerHTML);
        showToast(t('toast.dateInserted', { date: formattedDate }));
        return;
      }
    }
    handleInsertHtmlBlock(`<p>${formattedDate}</p>`, `Tanggal "${formattedDate}" disisipkan.`);
  };

  const handleInsertHyperlink = ({
    url,
    anchor,
    targetSectionId,
    targetHeadingTitle,
    label,
  }: InsertHyperlinkPayload) => {
    if (!activeSection) return;

    // If targeting a selected image/figure from context menu -> wrap/update <a> around the image without replacing it
    const mediaTarget = modals.hyperlinkTargetMediaEl;
    if (mediaTarget && mediaTarget.isConnected && manualEditorRef.current?.contains(mediaTarget)) {
      const innerImg = mediaTarget.tagName === 'IMG' ? mediaTarget : mediaTarget.querySelector('img');
      const wrapNode = innerImg || mediaTarget;
      let anchorEl =
        (wrapNode.closest('a') as HTMLAnchorElement | null) ||
        (mediaTarget.closest('a') as HTMLAnchorElement | null);
      if (!anchorEl || !manualEditorRef.current.contains(anchorEl)) {
        anchorEl = document.createElement('a');
        wrapNode.parentNode?.insertBefore(anchorEl, wrapNode);
        anchorEl.appendChild(wrapNode);
      }
      if (anchor) {
        const safeAnchor = sanitizeOoxmlBookmarkName(anchor);
        anchorEl.setAttribute('href', `#${safeAnchor}`);
        anchorEl.setAttribute('data-internal-anchor', safeAnchor);
        anchorEl.classList.add('doc-internal-link');
        anchorEl.removeAttribute('target');
        anchorEl.removeAttribute('rel');
      } else {
        const safeUrl = url || 'https://';
        anchorEl.setAttribute('href', safeUrl);
        anchorEl.removeAttribute('data-internal-anchor');
        anchorEl.classList.remove('doc-internal-link');
        anchorEl.setAttribute('target', '_blank');
        anchorEl.setAttribute('rel', 'noopener noreferrer');
      }
      if (label.trim()) anchorEl.setAttribute('title', label.trim());
      modals.setHyperlinkTargetMediaEl(null);
      modals.setHyperlinkInitialUrl('');
      commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
      showToast(t('toast.mediaLinkSaved'));
      return;
    }

    const safeLabel = escapeHtml(label);
    let linkHtml: string;
    if (anchor) {
      const safeAnchor = escapeHtml(sanitizeOoxmlBookmarkName(anchor));
      linkHtml = `<a href="#${safeAnchor}" data-internal-anchor="${safeAnchor}" class="doc-internal-link">${safeLabel}</a>`;

      if (targetSectionId && targetHeadingTitle) {
        const targetSec = doc.sections.find((s) => s.id === targetSectionId);
        if (targetSec?.contentHtml && !targetSec.contentHtml.includes(`data-bookmark-name="${safeAnchor}"`)) {
          const parser = new DOMParser();
          const parsed = parser.parseFromString(`<div>${targetSec.contentHtml}</div>`, 'text/html');
          const root = parsed.body.firstElementChild;
          if (root) {
            const hNodes = Array.from(root.querySelectorAll<HTMLElement>('h1, h2, h3'));
            const matchHeading = hNodes.find(
              (h) => (h.textContent || '').replace(/\s+/g, ' ').trim() === targetHeadingTitle
            );
            if (matchHeading && !matchHeading.getAttribute('data-bookmark-name')) {
              matchHeading.setAttribute('data-bookmark-name', safeAnchor);
              matchHeading.setAttribute('data-bookmark', safeAnchor);
              if (!matchHeading.id) matchHeading.id = `bm-${safeAnchor}`;
              updateSection(targetSectionId, { contentHtml: root.innerHTML });
            }
          }
        }
      }
    } else {
      const safeUrl = escapeHtml(url || 'https://');
      linkHtml = `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeLabel}</a>`;
    }

    const el = manualEditorRef.current;
    if (el) {
      el.focus();
      const sel = window.getSelection();
      if (savedSelectionRangeRef.current && sel) {
        sel.removeAllRanges();
        sel.addRange(savedSelectionRangeRef.current);
      }
      document.execCommand('insertHTML', false, linkHtml);
      commitFocusedEditorHtml(el.innerHTML);
      savedSelectionRangeRef.current = null;
      showToast(t('toast.hyperlinkInserted', { label }));
      return;
    }
    handleInsertHtmlBlock(`<p>${linkHtml}</p>`, t('toast.hyperlinkInserted', { label }));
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
    handleInsertHtmlBlock(html, t('toast.quickTableInserted', { rows, cols, prefix }));
  };

  const getNextNativeFootnoteId = (): string => {
    const usedIds = Object.keys(doc.footnotes || {})
      .map((k) => Number(k))
      .filter((n) => Number.isInteger(n) && n > 0);
    const sectionCombined = doc.sections.map((s) => s.contentHtml || '').join(' ');
    const markerRe = /data-footnote-id=["'](\d+)["']/gi;
    let m: RegExpExecArray | null;
    while ((m = markerRe.exec(sectionCombined)) !== null) {
      const n = Number(m[1]);
      if (Number.isInteger(n) && n > 0) usedIds.push(n);
    }
    const maxFromNative = usedIds.length > 0 ? Math.max(...usedIds) : 0;
    const legacyNext = getNextFootnoteNumber(activeSection?.contentHtml || '');
    return String(Math.max(maxFromNative + 1, legacyNext));
  };

  const handleInsertFootnote = () => {
    if (!activeSection) return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && manualEditorRef.current?.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      savedSelectionRangeRef.current = sel.getRangeAt(0).cloneRange();
    } else {
      savedSelectionRangeRef.current = null;
    }
    const nextId = getNextNativeFootnoteId();
    modals.setFootnoteModalState({
      open: true,
      mode: 'create',
      footnoteId: nextId,
      initialHtml: '',
    });
  };

  const handleOpenEditFootnote = (footnoteId: string) => {
    const existing = doc.footnotes?.[footnoteId] || '';
    modals.setFootnoteModalState({
      open: true,
      mode: 'edit',
      footnoteId,
      initialHtml: existing,
    });
  };

  const handleSaveFootnote = (footnoteId: string, richHtml: string, mode: 'create' | 'edit') => {
    const sanitized = sanitizeFootnoteHtml(richHtml).trim();
    if (!sanitized) return;

    if (mode === 'create' && activeSection) {
      const refTooltip = pick(
        'Klik untuk menuju catatan kaki dan mengedit',
        'Click to jump to footnote and edit'
      );
      const markerHtml = `<sup class="doc-footnote-ref" data-footnote-id="${escapeHtml(footnoteId)}" title="${escapeHtml(refTooltip)}">${escapeHtml(footnoteId)}</sup>`;
      const el = manualEditorRef.current;
      let nextSectionHtml: string | null = null;
      if (el) {
        el.focus();
        const inserted = insertNoteReferencePreservingSelection(el, savedSelectionRangeRef.current, {
          kind: 'footnote',
          refId: footnoteId,
          refLabel: footnoteId,
          tooltip: refTooltip,
        });
        savedSelectionRangeRef.current = null;
        if (inserted) {
          nextSectionHtml = el.innerHTML;
        }
      }
      setDoc((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        footnotes: {
          ...(prev.footnotes || {}),
          [footnoteId]: sanitized,
        },
        sections: prev.sections.map((s) =>
          s.id === activeSection.id
            ? {
                ...s,
                contentHtml:
                  nextSectionHtml !== null
                    ? nextSectionHtml
                    : `${s.contentHtml || ''}<p>${markerHtml}</p>`,
              }
            : s
        ),
      }));
      setSyncToken((n) => n + 1);
      showToast(t('toast.footnoteInserted', { num: footnoteId }));
      window.setTimeout(() => {
        const fnItem = document.querySelector<HTMLElement>(`[data-footnote-item-id="${CSS.escape(footnoteId)}"]`);
        if (fnItem) {
          fnItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
          triggerHighlightPulse(fnItem);
        }
      }, 120);
      return;
    }

    setDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      footnotes: {
        ...(prev.footnotes || {}),
        [footnoteId]: sanitized,
      },
    }));
    showToast(t('toast.footnoteUpdated', { num: footnoteId }));
  };

  const handleDeleteFootnote = (footnoteId: string) => {
    setDoc((prev) => {
      const nextNotes = { ...(prev.footnotes || {}) };
      delete nextNotes[footnoteId];
      const markerPattern = new RegExp(
        `<sup\\b[^>]*data-footnote-id=["']${footnoteId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>[\\s\\S]*?<\\/sup>`,
        'gi'
      );
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        footnotes: Object.keys(nextNotes).length > 0 ? nextNotes : undefined,
        sections: prev.sections.map((s) => ({
          ...s,
          contentHtml: unwrapNoteAnnotationSpans(
            (s.contentHtml || '').replace(markerPattern, ''),
            'footnote',
            footnoteId
          ),
        })),
      };
    });
    setSyncToken((n) => n + 1);
    showToast(t('toast.footnoteDeleted', { num: footnoteId }));
  };

  const handleInsertSymbol = (symbol: string) => {
    if (!activeSection) return;
    const el = manualEditorRef.current;
    if (el) {
      el.focus();
      const ok = document.execCommand('insertText', false, symbol);
      if (ok) {
        commitFocusedEditorHtml(el.innerHTML);
        showToast(t('toast.symbolInserted', { symbol }));
        return;
      }
    }
    const current = activeSection.contentHtml || '';
    const nextHtml = current.endsWith('</p>')
      ? `${current.slice(0, -4)} ${symbol}</p>`
      : `${current}<p>${symbol}</p>`;
    updateSection(activeSection.id, { contentHtml: nextHtml });
    setSyncToken((t) => t + 1);
    showToast(t('toast.symbolInserted', { symbol }));
  };

  const handleInsertInlineCitation = (inlineText: string) => {
    if (!activeSection) return;
    const citationMarkup = ` <span class="inline-citation">${inlineText}</span> `;
    const el = manualEditorRef.current;
    if (el) {
      el.focus();
      const inserted = document.execCommand('insertHTML', false, citationMarkup);
      if (inserted) {
        commitFocusedEditorHtml(el.innerHTML);
        showToast(t('toast.citationInserted', { text: inlineText }));
        return;
      }
    }
    const current = activeSection.contentHtml || '';
    const nextHtml = current.endsWith('</p>')
      ? `${current.slice(0, -4)}${citationMarkup}</p>`
      : `${current}<p>${citationMarkup.trim()}</p>`;
    updateSection(activeSection.id, { contentHtml: nextHtml });
    setSyncToken((t) => t + 1);
    showToast(t('toast.citationInserted', { text: inlineText }));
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

  const handleRefreshAutoIndexes = () => {
    setDoc((prev) => {
      const hasPreservedToc = prev.sections.some(
        (s) => s.kind === 'daftar_isi' && (s.manualOverride || s.headingInContent || s.contentHtml.trim().length > 0)
      );
      if (!hasPreservedToc) return prev;
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        sections: prev.sections.map((s) =>
          s.kind === 'daftar_isi'
            ? { ...s, manualOverride: false, headingInContent: false, contentHtml: '' }
            : s
        ),
      };
    });
    setSyncToken((t) => t + 1);
    showToast(
      t('toast.indexesRefreshed', {
        toc: tocEntries.length,
        figures: figures.length,
        tables: tables.length,
      })
    );
  };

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
    showToast(t('toast.commentAdded'));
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
    showToast(t('toast.commentDeleted'));
  };

  const handleToggleTrackChanges = () => {
    const next = !doc.trackChangesEnabled;
    setDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      trackChangesEnabled: next,
    }));
    showToast(
      next ? t('toast.trackChangesOn') : t('toast.trackChangesOff')
    );
  };

  const handleMarkTrackedDeletion = () => {
    const el = manualEditorRef.current;
    const sel = window.getSelection();
    if (!el || !activeSection || !sel || sel.isCollapsed || !el.contains(sel.anchorNode)) {
      showToast(t('toast.selectTextForTrackedDel'));
      return;
    }
    const safe = escapeHtml(sel.toString());
    el.focus();
    document.execCommand('insertHTML', false, `<del class="track-del">${safe}</del>`);
    commitFocusedEditorHtml(el.innerHTML);
    showToast(t('toast.trackedDelMarked'));
  };

  const handleNavigateTrackedChange = (direction: 'prev' | 'next') => {
    const el = manualEditorRef.current;
    if (!el) {
      showToast(t('toast.selectBodyForRevisions'));
      return;
    }
    const changes = Array.from(el.querySelectorAll<HTMLElement>('ins.track-ins, del.track-del'));
    if (changes.length === 0) {
      showToast(t('toast.noTrackedRevisions'));
      return;
    }
    changes.forEach((node) => node.classList.remove('track-active-focus'));
    let nextIdx = activeRevisionIdxRef.current;
    nextIdx =
      direction === 'next'
        ? (nextIdx + 1) % changes.length
        : nextIdx <= 0
          ? changes.length - 1
          : nextIdx - 1;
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
    showToast(t('toast.revisionPosition', { index: nextIdx + 1, total: changes.length, kind: kindLabel }));
  };

  const handleAcceptCurrentChange = () => {
    const el = manualEditorRef.current;
    if (!el || !activeSection) return;
    const target =
      (el.querySelector('ins.track-ins.track-active-focus, del.track-del.track-active-focus') as HTMLElement | null) ||
      (el.querySelector('ins.track-ins, del.track-del') as HTMLElement | null);
    if (!target) {
      showToast(t('toast.noSelectedRevision'));
      return;
    }
    if (target.tagName.toLowerCase() === 'del') {
      target.remove();
    } else if (target.parentNode) {
      while (target.firstChild) target.parentNode.insertBefore(target.firstChild, target);
      target.remove();
    }
    commitFocusedEditorHtml(el.innerHTML);
    showToast(t('toast.oneRevisionAccepted'));
  };

  const handleRejectCurrentChange = () => {
    const el = manualEditorRef.current;
    if (!el || !activeSection) return;
    const target =
      (el.querySelector('ins.track-ins.track-active-focus, del.track-del.track-active-focus') as HTMLElement | null) ||
      (el.querySelector('ins.track-ins, del.track-del') as HTMLElement | null);
    if (!target) {
      showToast(t('toast.noSelectedRevision'));
      return;
    }
    if (target.tagName.toLowerCase() === 'ins') {
      target.remove();
    } else if (target.parentNode) {
      while (target.firstChild) target.parentNode.insertBefore(target.firstChild, target);
      target.remove();
    }
    commitFocusedEditorHtml(el.innerHTML);
    showToast(t('toast.oneRevisionRejected'));
  };

  const handleNavigateComment = (direction: 'prev' | 'next') => {
    const list = doc.comments || [];
    if (list.length === 0) {
      setCommentsPanelOpen(true);
      showToast(t('toast.noCommentsYet'));
      return;
    }
    let nextIdx = activeCommentIdxRef.current;
    nextIdx =
      direction === 'next'
        ? (nextIdx + 1) % list.length
        : nextIdx <= 0
          ? list.length - 1
          : nextIdx - 1;
    activeCommentIdxRef.current = nextIdx;
    const target = list[nextIdx];
    setCommentsPanelOpen(true);
    if (target.sectionId !== activeSection.id) handleSelectSection(target.sectionId);
    showToast(t('toast.commentPosition', { index: nextIdx + 1, total: list.length, author: target.author }));
  };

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
    showToast(t('toast.mailMergeRecipientsSaved', { count: next.length }));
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
        showToast(t('toast.mailMergeFieldInserted', { tag: fieldTag }));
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
    window.setTimeout(() => window.print(), 80);
    window.setTimeout(cleanup, 15000);
    showToast(t('toast.mailMergePrintPrep', { count: mailMergeRecipients.length }));
  };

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
    showToast(
      t('toast.puebiFixedOne', {
        from: issue.original.trim() || pick('spasi ganda', 'double space'),
        to: issue.suggestion.trim() || pick('1 spasi', 'single space'),
      })
    );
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
    showToast(t('toast.puebiFixedAll', { count: puebiIssues.length }));
  };

  const handleToggleReadAloud = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast(t('toast.speechUnsupported'));
      return;
    }
    const synth = window.speechSynthesis;
    if (speechStatus === 'speaking') {
      synth.pause();
      setSpeechStatus('paused');
      showToast(t('toast.readAloudPaused'));
      return;
    }
    if (speechStatus === 'paused') {
      synth.resume();
      setSpeechStatus('speaking');
      showToast(t('toast.readAloudResumed'));
      return;
    }
    const plain = `${activeSection.title}. ${stripHtml(activeSection.contentHtml || '')}`.trim();
    if (!plain) {
      showToast(t('toast.readAloudEmpty'));
      return;
    }
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(plain);
    utterance.lang = doc.proofingLanguage === 'en' ? 'en-US' : 'id-ID';
    utterance.rate = readAloudRate;
    utterance.onend = () => setSpeechStatus('idle');
    utterance.onerror = () => setSpeechStatus('idle');
    setSpeechStatus('speaking');
    synth.speak(utterance);
    showToast(t('toast.readAloudSpeaking', { title: activeSection.title, rate: readAloudRate }));
  };

  const handleStopReadAloud = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeechStatus('idle');
    showToast(t('toast.readAloudStopped'));
  };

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
    showToast(t('toast.zoomFitWidth', { pct: clamped }));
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
      showToast(t('toast.noTrackedRevisions'));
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
    showToast(t('toast.allRevisionsAccepted'));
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
      showToast(t('toast.noTrackedRevisions'));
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
    showToast(t('toast.allRevisionsRejected'));
  };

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

  const handleExportDocx = async () => {
    try {
      setIsExporting(true);
      const { exportDocumentToDocx } = await import('../utils/docxExporter');
      const fileName = await exportDocumentToDocx(doc);
      showToast(t('toast.docxDownloaded', { fileName }));
    } catch {
      showToast(t('toast.docxExportFailed'));
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrintPdf = () => window.print();

  const handleExportMarkdown = async () => {
    try {
      const { exportDocumentToMarkdownFile } = await import('../utils/docxExporter');
      const fileName = exportDocumentToMarkdownFile(doc);
      showToast(t('toast.markdownDownloaded', { fileName }));
    } catch {
      showToast(t('toast.markdownFailed'));
    }
  };

  const handleCopyPlainText = async () => {
    const plain = documentToPlainText(doc);
    try {
      await navigator.clipboard.writeText(plain);
      showToast(t('toast.allPlainTextCopied'));
    } catch {
      const ta = document.createElement('textarea');
      ta.value = plain;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(t('toast.allPlainTextCopied'));
    }
  };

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
            const htmlText = sanitizePastedHtml(rawHtml, plainFallback);
            document.execCommand('insertHTML', false, htmlText);
            commitFocusedEditorHtml(el.innerHTML);
            showToast(
              mode === 'keep' ? t('toast.pasteSanitized') : t('toast.pasteMerged')
            );
            return;
          }
        }
      }
      const txt = await navigator.clipboard.readText();
      if (!txt) {
        showToast(t('toast.clipboardEmpty'));
        return;
      }
      const cleanHtml = plainTextToSanitizedHtml(txt);
      document.execCommand('insertHTML', false, cleanHtml || escapeHtml(txt));
      commitFocusedEditorHtml(el.innerHTML);
      showToast(t('toast.pastePlain'));
    } catch {
      showToast(t('toast.clipboardFallbackPaste'));
    }
  };

  const handleCopyAsMarkdown = async () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      showToast(t('toast.selectTextForMarkdown'));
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
      showToast(t('toast.copiedAsMarkdown'));
    } catch {
      showToast(t('toast.clipboardAccessFailed'));
    }
  };

  const handleCopyLinkToLocation = async () => {
    const url = `${window.location.origin}${window.location.pathname}#section-${activeSection.id}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(t('toast.sectionLinkCopied', { title: activeSection.title }));
    } catch {
      showToast(t('toast.sectionAnchorInfo', { id: activeSection.id }));
    }
  };

  const handleApplyUnderlineStyle = (style: 'solid' | 'double' | 'dashed') => {
    const el = manualEditorRef.current;
    const sel = window.getSelection();
    if (!el || !sel || sel.isCollapsed) {
      showToast(t('toast.selectTextForUnderline'));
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
        showToast(t('toast.textEffectClearedSel'));
        return;
      }
      const anchorEl =
        sel?.anchorNode instanceof HTMLElement
          ? sel.anchorNode.closest('[data-text-effect]')
          : sel?.anchorNode?.parentElement?.closest('[data-text-effect]');
      if (anchorEl && el.contains(anchorEl)) {
        anchorEl.replaceWith(document.createTextNode(anchorEl.textContent || ''));
        commitFocusedEditorHtml(el.innerHTML);
        showToast(t('toast.textEffectCleared'));
      } else {
        showToast(t('toast.selectEffectTextToClear'));
      }
      return;
    }

    if (!sel || sel.isCollapsed || !el.contains(sel.anchorNode)) {
      showToast(t('toast.selectTextForEffect'));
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
    showToast(t('toast.textEffectApplied', { label: preset.label }));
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
    showToast(t('toast.fontDetailApplied'));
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
    showToast(t('toast.paraDetailApplied'));
  };

  const handleApplyBulletStyle = (preset: BulletPresetId, customGlyph?: string) => {
    const el = manualEditorRef.current;
    if (!activeSection) return;

    const glyphMap: Record<Exclude<BulletPresetId, 'none'>, string> = {
      disc: '●',
      circle: '○',
      square: '■',
      diamond: '❖',
      arrow: '➢',
      check: '✓',
    };

    const activeList = (() => {
      const sel = window.getSelection();
      const node = sel?.anchorNode;
      const elem = node instanceof HTMLElement ? node : node?.parentElement || null;
      return el && elem && el.contains(elem) ? (elem.closest('ul, ol') as HTMLElement | null) : null;
    })();

    if (preset === 'none') {
      if (el && activeList?.tagName === 'UL') {
        el.focus();
        document.execCommand('insertUnorderedList');
        commitFocusedEditorHtml(el.innerHTML);
        refreshActiveFormats();
      }
      showToast(t('toast.bulletRemoved'));
      return;
    }

    const glyph = (customGlyph && customGlyph.trim()) || glyphMap[preset] || '●';
    const cssSafeGlyph = glyph.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

    const configureUl = (ul: HTMLElement) => {
      ul.classList.remove('ml-symbol');
      if (preset === 'disc' && !customGlyph) {
        ul.classList.remove('custom-bullet');
        ul.style.removeProperty('--bullet-glyph');
        ul.style.listStyleType = 'disc';
      } else {
        ul.classList.add('custom-bullet');
        ul.style.setProperty('--bullet-glyph', `'${cssSafeGlyph}'`);
        ul.style.listStyleType = 'none';
      }
      ul.setAttribute('data-num-fmt', 'bullet');
      ul.setAttribute('data-lvl-text', glyph);
    };

    if (el) {
      el.focus();
      const sel = window.getSelection();
      const hasFocusInEditor = Boolean(sel?.anchorNode && el.contains(sel.anchorNode));
      if (activeList && activeList.tagName === 'UL') {
        configureUl(activeList);
        commitFocusedEditorHtml(el.innerHTML);
        refreshActiveFormats();
        showToast(t('toast.bulletApplied', { label: glyph }));
        return;
      }
      if (hasFocusInEditor) {
        document.execCommand('insertUnorderedList');
        const selAfter = window.getSelection();
        const nodeAfter = selAfter?.anchorNode;
        const elemAfter =
          nodeAfter instanceof HTMLElement ? nodeAfter : nodeAfter?.parentElement || null;
        const createdUl = elemAfter?.closest('ul') as HTMLElement | null;
        if (createdUl && el.contains(createdUl)) {
          configureUl(createdUl);
          commitFocusedEditorHtml(el.innerHTML);
          refreshActiveFormats();
          showToast(t('toast.bulletApplied', { label: glyph }));
          return;
        }
      }
    }

    const isDefaultDisc = preset === 'disc' && !customGlyph;
    const ulHtml = isDefaultDisc
      ? `<ul data-num-fmt="bullet" data-lvl-text="●"><li>${pick('Poin pertama', 'First item')}</li><li>${pick('Poin kedua', 'Second item')}</li></ul><p><br/></p>`
      : `<ul class="custom-bullet" style="--bullet-glyph:'${escapeHtml(cssSafeGlyph)}';" data-num-fmt="bullet" data-lvl-text="${escapeHtml(glyph)}"><li>${pick('Poin pertama', 'First item')}</li><li>${pick('Poin kedua', 'Second item')}</li></ul><p><br/></p>`;
    handleInsertHtmlBlock(ulHtml, t('toast.bulletApplied', { label: glyph }));
  };

  const handleInsertNumberingStyle = (preset: NumberingPresetId) => {
    const el = manualEditorRef.current;
    if (!activeSection) return;

    const activeList = (() => {
      const sel = window.getSelection();
      const node = sel?.anchorNode;
      const elem = node instanceof HTMLElement ? node : node?.parentElement || null;
      return el && elem && el.contains(elem) ? (elem.closest('ol, ul') as HTMLElement | null) : null;
    })();

    if (preset === 'none') {
      if (el && activeList?.tagName === 'OL') {
        el.focus();
        document.execCommand('insertOrderedList');
        commitFocusedEditorHtml(el.innerHTML);
        refreshActiveFormats();
      }
      showToast(t('toast.numberingRemoved'));
      return;
    }

    const specMap: Record<
      Exclude<NumberingPresetId, 'none'>,
      {
        label: string;
        typeAttr: string;
        listStyle: string;
        cls: string;
        numFmt: string;
        lvlText: string;
      }
    > = {
      decimal: { label: '1. 2. 3.', typeAttr: '1', listStyle: 'decimal', cls: '', numFmt: 'decimal', lvlText: '%1.' },
      'decimal-paren': { label: '1) 2) 3)', typeAttr: '1', listStyle: 'none', cls: 'ol-decimal-paren', numFmt: 'decimal', lvlText: '%1)' },
      'upper-roman': { label: 'I. II. III.', typeAttr: 'I', listStyle: 'upper-roman', cls: '', numFmt: 'upperRoman', lvlText: '%1.' },
      'upper-alpha': { label: 'A. B. C.', typeAttr: 'A', listStyle: 'upper-alpha', cls: '', numFmt: 'upperLetter', lvlText: '%1.' },
      'lower-alpha-paren': { label: 'a) b) c)', typeAttr: 'a', listStyle: 'none', cls: 'ol-lower-alpha-paren', numFmt: 'lowerLetter', lvlText: '%1)' },
      'lower-alpha': { label: 'a. b. c.', typeAttr: 'a', listStyle: 'lower-alpha', cls: '', numFmt: 'lowerLetter', lvlText: '%1.' },
      'lower-roman': { label: 'i. ii. iii.', typeAttr: 'i', listStyle: 'lower-roman', cls: '', numFmt: 'lowerRoman', lvlText: '%1.' },
    };

    const spec = specMap[preset];
    const configureOl = (ol: HTMLElement) => {
      ol.classList.remove(
        'ol-decimal-paren',
        'ol-lower-alpha-paren',
        'multilevel-list',
        'ml-paren',
        'ml-article',
        'ml-heading'
      );
      if (spec.cls) ol.classList.add(spec.cls);
      ol.setAttribute('type', spec.typeAttr);
      ol.style.listStyleType = spec.listStyle;
      ol.setAttribute('data-num-fmt', spec.numFmt);
      ol.setAttribute('data-lvl-text', spec.lvlText);
    };

    if (el) {
      el.focus();
      const sel = window.getSelection();
      const hasFocusInEditor = Boolean(sel?.anchorNode && el.contains(sel.anchorNode));
      if (activeList && activeList.tagName === 'OL') {
        configureOl(activeList);
        commitFocusedEditorHtml(el.innerHTML);
        refreshActiveFormats();
        showToast(t('toast.numberingApplied', { label: spec.label }));
        return;
      }
      if (hasFocusInEditor) {
        document.execCommand('insertOrderedList');
        const selAfter = window.getSelection();
        const nodeAfter = selAfter?.anchorNode;
        const elemAfter =
          nodeAfter instanceof HTMLElement ? nodeAfter : nodeAfter?.parentElement || null;
        const createdOl = elemAfter?.closest('ol') as HTMLElement | null;
        if (createdOl && el.contains(createdOl)) {
          configureOl(createdOl);
          commitFocusedEditorHtml(el.innerHTML);
          refreshActiveFormats();
          showToast(t('toast.numberingApplied', { label: spec.label }));
          return;
        }
      }
    }

    const clsAttr = spec.cls ? ` class="${spec.cls}"` : '';
    handleInsertHtmlBlock(
      `<ol${clsAttr} type="${spec.typeAttr}" style="list-style-type:${spec.listStyle};" data-num-fmt="${spec.numFmt}" data-lvl-text="${spec.lvlText}"><li>${pick('Poin pertama', 'First item')}</li><li>${pick('Poin kedua', 'Second item')}</li></ol><p><br/></p>`,
      t('toast.numberingApplied', { label: spec.label })
    );
  };

  const handleSetNumberingValue = (startNum: number) => {
    const cleanStart = Math.max(1, Math.min(999, Math.round(startNum) || 1));
    const el = manualEditorRef.current;
    if (el && activeSection) {
      const sel = window.getSelection();
      const node = sel?.anchorNode;
      const elem = node instanceof HTMLElement ? node : node?.parentElement || null;
      const activeOl = elem && el.contains(elem) ? (elem.closest('ol') as HTMLElement | null) : null;
      if (activeOl) {
        activeOl.setAttribute('start', String(cleanStart));
        activeOl.setAttribute('data-num-start', String(cleanStart));
        activeOl.style.setProperty('--ol-start', String(cleanStart));
        commitFocusedEditorHtml(el.innerHTML);
        showToast(t('toast.numberingValueSet', { start: cleanStart }));
        return;
      }
    }
    handleInsertHtmlBlock(
      `<ol start="${cleanStart}" data-num-start="${cleanStart}" style="--ol-start:${cleanStart};"><li>${pick('Item dimulai dari nomor baru', 'Item starting at new number')}</li></ol><p><br/></p>`,
      t('toast.numberingValueSet', { start: cleanStart })
    );
  };

  const handleApplyMultilevelStyle = (preset: MultilevelPresetId) => {
    if (!activeSection) return;
    const el = manualEditorRef.current;

    if (preset === 'none') {
      if (el) {
        const sel = window.getSelection();
        const node = sel?.anchorNode;
        const elem = node instanceof HTMLElement ? node : node?.parentElement || null;
        const activeList = elem && el.contains(elem) ? elem.closest('ol, ul') : null;
        if (activeList) {
          el.focus();
          document.execCommand(activeList.tagName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList');
          commitFocusedEditorHtml(el.innerHTML);
          refreshActiveFormats();
        }
      }
      showToast(t('toast.numberingRemoved'));
      return;
    }

    const p1 = pick('Pokok bahasan utama', 'Main topic');
    const sub1 = pick('Rincian sub-poin pertama', 'First sub-item detail');
    const sub2 = pick('Rincian sub-poin kedua', 'Second sub-item detail');
    const p2 = pick('Pokok bahasan lanjutan', 'Next main topic');

    if (preset === 'paren-nested') {
      handleInsertHtmlBlock(
        `<ol class="ml-paren" data-num-fmt="decimal" data-lvl-text="%1)"><li>${p1}<ol data-num-fmt="lowerLetter" data-lvl-text="%2)"><li>${sub1}</li><li>${sub2}</li></ol></li><li>${p2}</li></ol><p><br/></p>`,
        t('toast.multilevelApplied', { label: '1) / a) / i)' })
      );
    } else if (preset === 'decimal-nested') {
      handleInsertHtmlBlock(
        `<ol class="multilevel-list"><li>${p1}<ol><li>${sub1}</li><li>${sub2}</li></ol></li><li>${p2}</li></ol><p><br/></p>`,
        t('toast.multilevelApplied', { label: '1. / 1.1. / 1.1.1.' })
      );
    } else if (preset === 'symbol-nested') {
      handleInsertHtmlBlock(
        `<ul class="ml-symbol" data-num-fmt="bullet" data-lvl-text="❖"><li>${p1}<ul data-num-fmt="bullet" data-lvl-text="➢"><li>${sub1}</li><li>${sub2}</li></ul></li><li>${p2}</li></ul><p><br/></p>`,
        t('toast.multilevelApplied', { label: '❖ / ➢ / ▪' })
      );
    } else if (preset === 'article-section') {
      const l1Prefix = pick('Bab ', 'Article ');
      const l2Prefix = pick('Pasal ', 'Section ');
      handleInsertHtmlBlock(
        `<ol class="ml-article" style="--ml-l1-prefix:'${l1Prefix}';--ml-l2-prefix:'${l2Prefix}';" data-num-fmt="upperRoman" data-lvl-text="${l1Prefix}%1."><li>${pick('Ketentuan Umum', 'General Provisions')}<ol data-num-fmt="decimal" data-lvl-text="${l2Prefix}%1.%2"><li>${pick('Definisi dan ruang lingkup', 'Definitions and scope')}</li><li>${pick('Dasar pelaksanaan', 'Implementation basis')}</li></ol></li><li>${pick('Ketentuan Penutup', 'Closing Provisions')}</li></ol><p><br/></p>`,
        t('toast.multilevelApplied', { label: pick('Bab I / Pasal 1.01', 'Article I / Section 1.01') })
      );
    } else if (preset === 'heading-numbered') {
      handleInsertHtmlBlock(
        `<ol class="ml-heading"><li>${pick('Judul Bagian Utama', 'Heading 1 Section')}<ol><li>${pick('Sub-bagian Rincian Pertama', 'Heading 2 Sub-section')}</li><li>${pick('Sub-bagian Rincian Kedua', 'Heading 2 Sub-section')}</li></ol></li><li>${pick('Judul Bagian Berikutnya', 'Next Heading 1 Section')}</li></ol><p><br/></p>`,
        t('toast.multilevelApplied', { label: '1 Heading 1 / 1.1' })
      );
    }
  };

  const handleToggleParagraphSpace = (position: 'before' | 'after') => {
    const el = manualEditorRef.current;
    const target = getActiveBlockElement();
    if (position === 'before') {
      const nextBefore = (doc.pageSetup.paragraphSpacingBeforePt || 0) > 0 ? 0 : 12;
      updatePageSetup({ paragraphSpacingBeforePt: nextBefore });
      if (el && target && el.contains(target)) {
        target.style.marginTop = `${nextBefore}pt`;
        commitFocusedEditorHtml(el.innerHTML);
      }
      showToast(t(nextBefore > 0 ? 'toast.spaceBeforeAdded' : 'toast.spaceBeforeRemoved'));
    } else {
      const nextAfter = (doc.pageSetup.paragraphSpacingAfterPt ?? 6) > 0 ? 0 : 6;
      updatePageSetup({ paragraphSpacingAfterPt: nextAfter });
      if (el && target && el.contains(target)) {
        target.style.marginBottom = `${nextAfter}pt`;
        commitFocusedEditorHtml(el.innerHTML);
      }
      showToast(t(nextAfter > 0 ? 'toast.spaceAfterAdded' : 'toast.spaceAfterRemoved'));
    }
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
    showToast(t('toast.coverPresetApplied', { name: typeMap[preset] }));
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
        canvas.height = Math.round(
          (canvas.width / Math.max(1, video.videoWidth || 1024)) * (video.videoHeight || 640)
        );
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
    showToast(t('toast.screenshotCancelled'));
  };

  const handleInsertObjectFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      if (/\.(docx|doc|pdf)$/i.test(file.name)) {
        const { importDocumentFile } = await import('../utils/documentImporter');
        const imported = await importDocumentFile(file);
        const bodyHtml = imported.document.sections
          .filter((s) => s.contentHtml)
          .map((s) => s.contentHtml)
          .join('');
        handleInsertHtmlBlock(bodyHtml || '<p>(File kosong)</p>', t('toast.textFromFileInserted', { name: file.name }));
      } else {
        const text = await file.text();
        const html = text
          .split(/\r?\n\r?\n/)
          .filter((p) => p.trim())
          .map((p) => `<p>${escapeHtml(p.trim()).replace(/\n/g, '<br/>')}</p>`)
          .join('');
        handleInsertHtmlBlock(html || '<p>(File kosong)</p>', t('toast.textFromFileInserted', { name: file.name }));
      }
    } catch {
      showToast(t('toast.readObjectFileFailed'));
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
        showToast(t('toast.pictureReplaced'));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAsPicture = (el: HTMLElement) => {
    const img = el.tagName === 'IMG' ? (el as HTMLImageElement) : el.querySelector('img');
    if (!img || !img.src) {
      showToast(t('toast.noImageToSave'));
      return;
    }
    const a = document.createElement('a');
    a.href = img.src;
    a.download = img.src.startsWith('data:image/svg') ? 'awandocs-ilustrasi.svg' : 'awandocs-gambar.png';
    a.click();
    showToast(t('toast.imageSaved'));
  };

  const handleCopyMedia = async (el: HTMLElement) => {
    const html = el.outerHTML;
    const img = el.tagName === 'IMG' ? (el as HTMLImageElement) : el.querySelector('img');
    const plain = img?.alt || el.getAttribute('data-alt') || '[Image]';
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob([plain], { type: 'text/plain' }),
          }),
        ]);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(html);
      }
    } catch {
      // Fallback: silent clipboard restriction
    }
    showToast(t('toast.mediaCopied'));
  };

  const handleCutMedia = async (el: HTMLElement) => {
    await handleCopyMedia(el);
    el.remove();
    setSelectedMediaEl(null);
    setExternalCropMediaEl(null);
    if (manualEditorRef.current) commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
    showToast(t('toast.mediaCut'));
  };

  const handleDuplicateMedia = (el: HTMLElement) => {
    const clone = el.cloneNode(true) as HTMLElement;
    const curr = readMediaState(el);
    if (el.parentNode) {
      el.after(clone);
    }
    if (curr.wrapMode === 'in-front' || curr.wrapMode === 'behind') {
      applyMediaGeometry(clone, {
        xPx: curr.xPx + 20,
        yPx: curr.yPx + 20,
        zIndex: Math.max(16, curr.zIndex + 1),
      });
    }
    setSelectedMediaEl(clone);
    if (manualEditorRef.current) commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
    showToast(t('toast.mediaDuplicated'));
  };

  const handleDeleteMedia = (el: HTMLElement) => {
    el.remove();
    setSelectedMediaEl(null);
    setExternalCropMediaEl(null);
    if (manualEditorRef.current) commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
    showToast(t('toast.mediaDeleted'));
  };

  const handleBringToFrontMedia = (el: HTMLElement) => {
    const editor = manualEditorRef.current;
    let maxZ = 4;
    if (editor) {
      editor.querySelectorAll<HTMLElement>('figure, img').forEach((node) => {
        if (node === el) return;
        const z = Number(node.getAttribute('data-z') || node.style.zIndex || 0);
        if (Number.isFinite(z) && z > maxZ) maxZ = z;
      });
    }
    const curr = readMediaState(el);
    setSelectedMediaEl(el);
    applyMediaGeometry(el, {
      ...(curr.wrapMode === 'behind' ? { wrapMode: 'in-front' as const } : {}),
      zIndex: Math.min(12, maxZ + 1),
    });
    if (editor) commitFocusedEditorHtml(editor.innerHTML);
    showToast(t('toast.bringToFront'));
  };

  const handleSendToBackMedia = (el: HTMLElement) => {
    const editor = manualEditorRef.current;
    let minZ = 10;
    if (editor) {
      editor.querySelectorAll<HTMLElement>('figure, img').forEach((node) => {
        if (node === el) return;
        const z = Number(node.getAttribute('data-z') || node.style.zIndex || 10);
        if (Number.isFinite(z) && z > 0 && z < minZ) minZ = z;
      });
    }
    setSelectedMediaEl(el);
    applyMediaGeometry(el, { zIndex: Math.max(1, minZ - 1) });
    if (editor) commitFocusedEditorHtml(editor.innerHTML);
    showToast(t('toast.sendToBack'));
  };

  const handleArrangeMedia = (action: ArrangeAction) => {
    const editor = manualEditorRef.current;
    const target = selectedMediaEl;
    if (!target || !editor?.contains(target)) {
      showToast(t('toast.selectMediaFirst'));
      return;
    }
    const curr = readMediaState(target);
    if (action === 'front') applyMediaGeometry(target, { zIndex: Math.max(30, curr.zIndex + 10) });
    else if (action === 'back') applyMediaGeometry(target, { zIndex: 1 });
    else if (action === 'forward') applyMediaGeometry(target, { zIndex: curr.zIndex + 5 });
    else if (action === 'backward') applyMediaGeometry(target, { zIndex: Math.max(1, curr.zIndex - 5) });
    else if (action === 'align-left') {
      target.style.textAlign = 'left';
      target.style.marginLeft = '0';
      target.style.marginRight = 'auto';
    } else if (action === 'align-center') {
      target.style.textAlign = 'center';
      target.style.marginLeft = 'auto';
      target.style.marginRight = 'auto';
    } else if (action === 'align-right') {
      target.style.textAlign = 'right';
      target.style.marginLeft = 'auto';
      target.style.marginRight = '0';
    } else if (action === 'align-top') {
      target.style.verticalAlign = 'top';
      target.style.marginTop = '0';
    } else if (action === 'align-middle') {
      target.style.verticalAlign = 'middle';
      target.style.marginTop = '12pt';
      target.style.marginBottom = '12pt';
    } else if (action === 'align-bottom') {
      target.style.verticalAlign = 'bottom';
      target.style.marginBottom = '0';
    } else if (action === 'rotate-90r') applyMediaGeometry(target, { rotation: (curr.rotation + 90) % 360 });
    else if (action === 'rotate-90l') applyMediaGeometry(target, { rotation: (curr.rotation + 270) % 360 });
    else if (action === 'flip-h') applyMediaGeometry(target, { flipH: !curr.flipH });
    else if (action === 'flip-v') applyMediaGeometry(target, { flipV: !curr.flipV });
    else if (action === 'wrap-inline') applyMediaGeometry(target, { wrapMode: 'inline' });
    else if (action === 'wrap-square') applyMediaGeometry(target, { wrapMode: 'square' });
    else if (action === 'wrap-tight') {
      applyMediaGeometry(target, { wrapMode: 'square' });
      target.style.shapeOutside = 'margin-box';
      target.style.margin = '4pt 8pt';
    } else if (action === 'wrap-infront') applyMediaGeometry(target, { wrapMode: 'in-front' });
    else if (action === 'wrap-behind') applyMediaGeometry(target, { wrapMode: 'behind' });
    else if (action.startsWith('pos-')) {
      applyMediaGeometry(target, { wrapMode: 'square' });
      if (action.endsWith('-left')) {
        target.style.float = 'left';
        target.style.margin = '4pt 12pt 8pt 0';
      } else if (action.endsWith('-right')) {
        target.style.float = 'right';
        target.style.margin = '4pt 0 8pt 12pt';
      } else {
        target.style.float = 'none';
        target.style.margin = '8pt auto';
        target.style.textAlign = 'center';
      }
      if (action.startsWith('pos-top-')) target.style.marginTop = '0';
      else if (action.startsWith('pos-bot-')) target.style.marginTop = '18pt';
    } else if (action === 'group') {
      const nextSibling = target.nextElementSibling as HTMLElement | null;
      if (nextSibling && nextSibling.matches('figure, aside.academic-textbox, img')) {
        const wrapper = document.createElement('div');
        wrapper.setAttribute('data-object-group', 'true');
        wrapper.style.display = 'flex';
        wrapper.style.flexWrap = 'wrap';
        wrapper.style.alignItems = 'center';
        wrapper.style.justifyContent = 'center';
        wrapper.style.gap = '8pt';
        wrapper.style.margin = '8pt 0';
        target.parentNode?.insertBefore(wrapper, target);
        wrapper.appendChild(target);
        wrapper.appendChild(nextSibling);
        setSelectedMediaEl(wrapper);
        commitFocusedEditorHtml(editor.innerHTML);
        showToast(t('toast.objectsGrouped'));
        return;
      }
      showToast(t('toast.needAdjacentObjects'));
      return;
    } else if (action === 'ungroup') {
      const groupEl = target.closest('[data-object-group="true"]') as HTMLElement | null;
      if (groupEl && groupEl.parentNode) {
        while (groupEl.firstChild) groupEl.parentNode.insertBefore(groupEl.firstChild, groupEl);
        groupEl.remove();
        setSelectedMediaEl(null);
        commitFocusedEditorHtml(editor.innerHTML);
        showToast(t('toast.objectsUngrouped'));
        return;
      }
      showToast(t('toast.objectNotInGroup'));
      return;
    }
    commitFocusedEditorHtml(editor.innerHTML);
    showToast(t('toast.arrangeUpdated'));
  };

  const handleApplyDocumentTheme = (theme: DocumentThemePreset) => {
    updatePageSetup({
      documentThemeId: theme.id,
      defaultFontFamily: theme.fontFamily,
      headingFontFamily: theme.headingFont,
      docAccentColor: theme.accentColor,
      docAccentCustomHex: theme.accentHex,
      docAccentSoftHex: theme.softBg,
      defaultLineSpacing: theme.lineSpacing,
      paragraphSpacingAfterPt: theme.paraAfterPt,
    });
    showToast(
      t('toast.themeApplied', {
        label: pick(theme.label, theme.labelEn),
        desc: pick(theme.desc, theme.descEn),
      })
    );
  };

  const handleResetDocumentTheme = () => {
    updatePageSetup({
      documentThemeId: undefined,
      defaultFontFamily: 'Times New Roman',
      headingFontFamily: 'Times New Roman',
      docAccentColor: 'ocean',
      docColorPaletteId: undefined,
      docAccentCustomHex: undefined,
      docAccentSecondaryHex: undefined,
      docHeadingColorHex: undefined,
      docLinkColorHex: undefined,
      docAccentSoftHex: undefined,
      shapeEffectPreset: 'clean',
      defaultLineSpacing: 1.5,
      paragraphSpacingBeforePt: 0,
      paragraphSpacingAfterPt: 6,
    });
    showToast(t('toast.themeResetDefault'));
  };

  const handleApplyTocPreset = (preset: 'classic' | 'modern') => {
    if (preset === 'classic') {
      handleJumpToSectionKind('daftar_isi');
      handleRefreshAutoIndexes();
      return;
    }
    const items = tocEntries
      .map(
        (e) =>
          `<div class="toc-row" style="padding-left:${e.level === 1 ? '18pt' : '0'};font-weight:${e.level === 0 ? 700 : 400};"><span>${escapeHtml(e.title)}</span><span class="toc-dots"></span><span class="toc-page">${escapeHtml(e.pageLabel)}</span></div>`
      )
      .join('');
    handleInsertHtmlBlock(
      `<div class="academic-toc-block" style="border-left:3px solid var(--doc-accent,#0B57D0);padding-left:10pt;margin:10pt 0;"><h2 style="margin:0 0 8pt 0;">DAFTAR ISI</h2>${items || '<p class="no-indent"><em>Belum ada bab.</em></p>'}</div><p><br/></p>`,
      t('toast.tocModernInserted')
    );
  };

  const handleRemoveToc = () => {
    const tocSec = doc.sections.find((s) => s.kind === 'daftar_isi');
    if (tocSec && doc.sections.length > 1) {
      deleteSection(tocSec.id);
      showToast(t('toast.tocSectionRemoved'));
      return;
    }
    const el = manualEditorRef.current;
    const block = el?.querySelector('.academic-toc-block');
    if (el && block) {
      block.remove();
      commitFocusedEditorHtml(el.innerHTML);
      showToast(t('toast.tocBlockRemoved'));
      return;
    }
    showToast(t('toast.noTocToRemove'));
  };

  const handleNavigateFootnote = (dir: 'next-fn' | 'prev-fn' | 'next-en' | 'prev-en') => {
    const isEndnote = dir.endsWith('-en');
    const selector = isEndnote
      ? 'sup[data-endnote-id], .academic-endnote'
      : 'sup[data-footnote-id], .academic-footnote';
    const rootScope: ParentNode = manualEditorRef.current || document;
    const nodes = Array.from(rootScope.querySelectorAll<HTMLElement>(selector));
    if (nodes.length === 0) {
      showToast(isEndnote ? t('toast.noEndnotes') : t('toast.noFootnotes'));
      return;
    }
    const isNext = dir.startsWith('next-');
    const nextIdx = isNext
      ? (activeFootnoteIdxRef.current + 1) % nodes.length
      : activeFootnoteIdxRef.current <= 0
        ? nodes.length - 1
        : activeFootnoteIdxRef.current - 1;
    activeFootnoteIdxRef.current = nextIdx;
    nodes[nextIdx].scrollIntoView({ behavior: 'smooth', block: 'center' });
    triggerHighlightPulse(nodes[nextIdx]);
    showToast(t('toast.notePosition', { index: nextIdx + 1, total: nodes.length }));
  };

  const handleShowNotes = () => {
    const note =
      document.querySelector<HTMLElement>('.a4-footnotes-area, .academic-endnote, .academic-footnote') ||
      manualEditorRef.current?.querySelector<HTMLElement>('.academic-footnote, .academic-endnote');
    if (note) {
      note.scrollIntoView({ behavior: 'smooth', block: 'center' });
      triggerHighlightPulse(note);
      showToast(t('toast.showingNotesArea'));
    } else {
      showToast(t('toast.noNotesInSection'));
    }
  };

  const handleMarkIndexEntry = () => {
    const selText = window.getSelection()?.toString().trim() || '';
    if (selText && selText.length <= 80) {
      setDoc((prev) => ({
        ...prev,
        indexEntries: Array.from(new Set([...(prev.indexEntries || []), selText])).sort(),
        updatedAt: new Date().toISOString(),
      }));
      showToast(t('toast.indexEntryMarked', { term: selText }));
    } else {
      modals.setIndexGlossaryOpen(true);
    }
  };

  const handleInsertIndexBlock = () => {
    const sorted = [...(doc.indexEntries || [])].sort((a, b) => a.localeCompare(b, 'id'));
    if (sorted.length === 0) {
      modals.setIndexGlossaryOpen(true);
      showToast(t('toast.addIndexEntryFirst'));
      return;
    }
    const html = `<h2>INDEKS ISTILAH</h2><p class="no-indent">${sorted.map((t) => escapeHtml(t)).join(' · ')}</p><p><br/></p>`;
    handleInsertHtmlBlock(html, t('toast.indexBlockInserted', { count: sorted.length }));
  };

  const handleMarkAuthorityCitation = () => {
    const selText = window.getSelection()?.toString().trim() || '';
    modals.setToaModalState({ open: true, initialText: selText.slice(0, 160) });
  };

  const handleAddAuthorityCitation = (item: Omit<AuthorityCitation, 'id'>) => {
    const entry: AuthorityCitation = { ...item, id: `toa-${Date.now()}` };
    setDoc((prev) => ({
      ...prev,
      authorityCitations: [...(prev.authorityCitations || []), entry],
      updatedAt: new Date().toISOString(),
    }));
    showToast(t('toast.authorityCitationAdded', { category: item.category }));
  };

  const handleRemoveAuthorityCitation = (id: string) => {
    setDoc((prev) => ({
      ...prev,
      authorityCitations: (prev.authorityCitations || []).filter((c) => c.id !== id),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleInsertTableOfAuthorities = () => {
    const list = doc.authorityCitations || [];
    if (list.length === 0) return;
    const grouped = new Map<string, AuthorityCitation[]>();
    for (const c of list) {
      const arr = grouped.get(c.category) || [];
      arr.push(c);
      grouped.set(c.category, arr);
    }
    let body = '<h2>DAFTAR OTORITAS</h2>';
    for (const [cat, items] of grouped.entries()) {
      body += `<p class="no-indent"><strong>${escapeHtml(cat)}</strong></p>`;
      body += items
        .map((it) => {
          const pg = pageMap[it.sectionId]?.displayLabel || '1';
          return `<div class="toc-row"><span>${escapeHtml(it.text)}</span><span class="toc-dots"></span><span class="toc-page">${escapeHtml(pg)}</span></div>`;
        })
        .join('');
    }
    handleInsertHtmlBlock(`${body}<p><br/></p>`, `Daftar Otoritas (${list.length} kutipan) disisipkan.`);
  };

  const handleSelectMailMergeDocType = (kind: MailMergeDocType) => {
    setMailMergeDocType(kind);
    if (kind === 'amplop') modals.setEnvelopeLabelModal({ open: true, mode: 'envelope' });
    else if (kind === 'label') modals.setEnvelopeLabelModal({ open: true, mode: 'label' });
    else if (kind === 'direktori') {
      handleInsertHtmlBlock(
        `<p class="no-indent"><strong>{{Nama}}</strong> ({{NIM}}) - {{Prodi}} | {{Keterangan}}</p><p><br/></p>`,
        t('toast.mailMergeDirectoryInserted')
      );
    } else {
      showToast(t('toast.mailMergeLettersMode'));
    }
  };

  const handleImportMailMergeCsvChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      let imported: MailMergeRecipient[] = [];
      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          imported = parsed.map((row, i) => ({
            id: `mm-imp-${Date.now()}-${i}`,
            nama: String(row.nama || row.Nama || row.name || `Penerima ${i + 1}`),
            nim: String(row.nim || row.NIM || row.id || ''),
            prodi: String(row.prodi || row.Prodi || row.instansi || ''),
            keterangan: String(row.keterangan || row.Keterangan || row.status || ''),
          }));
        }
      } else {
        const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const startIdx = lines.length > 1 && /nama|name|nim/i.test(lines[0]) ? 1 : 0;
        imported = lines.slice(startIdx).map((line, i) => {
          const cols = line.split(/[,;]/).map((c) => c.trim().replace(/^"|"$/g, ''));
          return {
            id: `mm-csv-${Date.now()}-${i}`,
            nama: cols[0] || `Penerima ${i + 1}`,
            nim: cols[1] || '',
            prodi: cols[2] || '',
            keterangan: cols[3] || '',
          };
        });
      }
      if (imported.length === 0) {
        showToast(t('toast.csvNoValidRows'));
        return;
      }
      handleSaveMailMergeRecipients(imported);
    } catch {
      showToast(t('toast.csvImportFailed'));
    }
  };

  const handleToggleHighlightMergeFields = () => {
    const el = manualEditorRef.current;
    const next = !highlightMergeFields;
    setHighlightMergeFields(next);
    if (el) {
      if (next) {
        const cleaned = el.innerHTML.replace(
          /<span[^>]*class="[^"]*merge-field-token[^"]*"[^>]*>([\s\S]*?)<\/span>/gi,
          '$1'
        );
        el.innerHTML = cleaned.replace(
          /(\{\{[A-Za-z0-9_]+\}\})/g,
          '<span class="merge-field-token">$1</span>'
        );
      } else {
        el.innerHTML = el.innerHTML.replace(
          /<span[^>]*class="[^"]*merge-field-token[^"]*"[^>]*>([\s\S]*?)<\/span>/gi,
          '$1'
        );
      }
      commitFocusedEditorHtml(el.innerHTML);
    }
    showToast(next ? t('toast.mergeHighlightOn') : t('toast.mergeHighlightOff'));
  };

  const handleUpdateAllLabels = () => {
    const el = manualEditorRef.current;
    if (!el) return;
    const table = el.querySelector('table');
    if (!table) {
      showToast(t('toast.insertLabelFirst'));
      return;
    }
    const cells = Array.from(table.querySelectorAll('td'));
    if (cells.length < 2) {
      showToast(t('toast.labelNeedsTwoCells'));
      return;
    }
    const templateHtml = cells[0].innerHTML;
    cells.slice(1).forEach((td) => {
      td.innerHTML = templateHtml;
    });
    commitFocusedEditorHtml(el.innerHTML);
    showToast(t('toast.labelsUpdated', { count: cells.length }));
  };

  const handleGenerateAllMailMergePages = () => {
    if (!activeSection || mailMergeRecipients.length === 0) return;
    const baseHtml = activeSection.contentHtml || '';
    const mergedPages = mailMergeRecipients
      .map((r, i) => {
        const chunk = applyMailMergeToHtml(baseHtml, r);
        return i === 0 ? chunk : `<hr class="page-break-marker" />${chunk}`;
      })
      .join('');
    updateSection(activeSection.id, { contentHtml: mergedPages });
    setMailMergePreview(false);
    setSyncToken((t) => t + 1);
    showToast(t('toast.mailMergePagesGenerated', { count: mailMergeRecipients.length }));
  };

  const handleExportMailMergeDocx = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const { exportMailMergeDocx } = await import('../utils/docxExporter');
      const fileName = await exportMailMergeDocx(doc, mailMergeRecipients);
      showToast(t('toast.mailMergeDocxExported', { fileName }));
    } catch {
      showToast(t('toast.mailMergeDocxFailed'));
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteActiveComment = () => {
    const list = doc.comments || [];
    const inSection = list.find((c) => c.sectionId === activeSection.id) || list[0];
    if (!inSection) {
      showToast(t('toast.noCommentToDelete'));
      return;
    }
    handleDeleteComment(inSection.id);
  };

  const handleResolveRevisionInSection = (
    sectionId: string,
    indexInSection: number,
    action: 'accept' | 'reject'
  ) => {
    const sec = doc.sections.find((s) => s.id === sectionId);
    if (!sec) return;
    const parser = new DOMParser();
    const parsed = parser.parseFromString(`<div>${sec.contentHtml}</div>`, 'text/html');
    const root = parsed.body.firstElementChild;
    if (!root) return;
    const nodes = root.querySelectorAll('ins.track-ins, del.track-del');
    const target = nodes[indexInSection];
    if (!target) return;
    const isIns = target.tagName.toLowerCase() === 'ins';
    const shouldRemove = (action === 'accept' && !isIns) || (action === 'reject' && isIns);
    if (shouldRemove) {
      target.remove();
    } else if (target.parentNode) {
      while (target.firstChild) target.parentNode.insertBefore(target.firstChild, target);
      target.remove();
    }
    updateSection(sectionId, { contentHtml: root.innerHTML });
    setSyncToken((t) => t + 1);
    showToast(action === 'accept' ? t('toast.revisionAccepted') : t('toast.revisionRejected'));
  };

  const handleAutoFixAccessibilityIssue = (issue: AccessibilityIssue) => {
    const sec = doc.sections.find((s) => s.id === issue.sectionId);
    if (!sec) return;
    const parser = new DOMParser();
    const parsed = parser.parseFromString(`<div>${sec.contentHtml}</div>`, 'text/html');
    const root = parsed.body.firstElementChild;
    if (!root) return;

    if (issue.kind === 'missing-alt') {
      root.querySelectorAll('img').forEach((img, idx) => {
        if (!(img.getAttribute('alt') || '').trim()) {
          img.setAttribute('alt', `Ilustrasi ${sec.title} #${idx + 1}`);
        }
      });
    } else if (issue.kind === 'table-no-header') {
      root.querySelectorAll('table').forEach((tbl) => {
        if (tbl.querySelectorAll('th').length === 0) {
          const firstRow = tbl.querySelector('tr');
          if (firstRow) {
            firstRow.querySelectorAll('td').forEach((td) => {
              const th = parsed.createElement('th');
              th.innerHTML = td.innerHTML;
              td.replaceWith(th);
            });
          }
        }
      });
    } else if (issue.kind === 'low-contrast') {
      root.querySelectorAll<HTMLElement>('[style*="color"]').forEach((el) => {
        const c = (el.style.color || '').toLowerCase();
        if (
          ['white', 'yellow', '#ffffff', '#fff', 'rgb(255, 255, 255)', 'rgb(255, 255, 0)', 'rgb(226, 232, 240)'].includes(c)
        ) {
          el.style.color = '#000000';
        }
      });
    }

    updateSection(sec.id, { contentHtml: root.innerHTML });
    setSyncToken((t) => t + 1);
    showToast(t('toast.accessibilityFixed'));
  };

  const handleReplaceWordWithSynonym = (replacement: string) => {
    const el = manualEditorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    document.execCommand('insertText', false, sel && !sel.isCollapsed ? replacement : `${replacement} `);
    commitFocusedEditorHtml(el.innerHTML);
    showToast(t('toast.synonymReplaced', { word: replacement }));
  };

  const handleRunMacro = (macroId: 'tidy-thesis' | 'clean-spaces' | 'format-quotes' | 'uppercase-headings') => {
    if (macroId === 'tidy-thesis') {
      updatePageSetup({
        margins: { top: 4, left: 4, bottom: 3, right: 3 },
        defaultFontFamily: 'Times New Roman',
        defaultFontSizePt: 12,
        defaultLineSpacing: 1.5,
      });
      showToast(t('toast.macroThesisApplied'));
    } else if (macroId === 'clean-spaces') {
      const cleaned = (activeSection.contentHtml || '')
        .replace(/(<p[^>]*>)(?:\s|&nbsp;|\t)+/gi, '$1')
        .replace(/ {2,}/g, ' ');
      commitSurfaceHtml(activeSection.id, cleaned);
      setSyncToken((t) => t + 1);
      showToast(t('toast.macroSpacesCleaned'));
    } else if (macroId === 'format-quotes') {
      handleApplyVisualStyle('quote');
      showToast(t('toast.macroQuotesApplied'));
    } else if (macroId === 'uppercase-headings') {
      setDoc((prev) => ({
        ...prev,
        sections: prev.sections.map((s) => (s.kind === 'bab' ? { ...s, title: s.title.toUpperCase() } : s)),
        updatedAt: new Date().toISOString(),
      }));
      showToast(t('toast.macroHeadingsUpper'));
    }
  };

  const handleSaveAppOptions = (next: AwanDocsOptions) => {
    const columnRuleChanged = next.showColumnRule !== appOptions.showColumnRule;
    setAppOptions(next);
    saveAppOptions(next);
    setLang(next.uiLanguage);
    if (next.themePreference === 'system' && typeof window !== 'undefined') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setThemeMode(prefersDark ? 'dark' : 'light');
    } else if (next.themePreference === 'light' || next.themePreference === 'dark') {
      setThemeMode(next.themePreference);
    }
    setShowRulers(next.showRulers);
    setShowPilcrow(next.showPilcrow);
    setDoc((prev) => ({
      ...prev,
      proofingLanguage: next.proofingLanguage === 'en-US' ? 'en' : 'id',
      ...(columnRuleChanged
        ? {
            pageSetup: {
              ...prev.pageSetup,
              columnSep: next.showColumnRule,
            },
            sections: prev.sections.map((s) =>
              s.pageSetupOverride && (s.pageSetupOverride.columnCount ?? 1) > 1
                ? {
                    ...s,
                    pageSetupOverride: {
                      ...s.pageSetupOverride,
                      columnSep: next.showColumnRule,
                    },
                  }
                : s
            ),
          }
        : {}),
      updatedAt: new Date().toISOString(),
    }));
    showToast(t('toast.optionsSaved'));
  };

  const handleSelectGalleryTemplate = (templateId: GalleryTemplateId) => {
    const fresh = createDocumentFromGalleryTemplate(
      templateId,
      appOptions.userName || doc.metadata.authorName
    );
    resetDocHistory(fresh);
    setActiveSectionId(fresh.sections[0]?.id || '');
    setSyncToken((t) => t + 1);
    saveDocumentToIndexedDB(fresh).catch(() => undefined);
    showToast(t('toast.templateDocCreated', { title: fresh.metadata.projectTitle }));
  };

  const handleImportDroppedFile = async (file: File) => {
    if (isImporting) return;
    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith('.pdf')) {
      showToast(t('toast.convertingPdf', { name: file.name }));
    } else if (lowerName.endsWith('.doc')) {
      showToast(t('toast.convertingDoc', { name: file.name }));
    } else if (appOptions.warnExternalDocx && lowerName.endsWith('.docx')) {
      showToast(t('toast.verifyingDocx', { name: file.name }));
    }
    setIsImporting(true);
    try {
      if (lowerName.endsWith('.json') || lowerName.endsWith('.awandocs')) {
        const text = await file.text();
        const parsed = JSON.parse(text) as AwanDocument;
        if (parsed && Array.isArray(parsed.sections) && parsed.metadata) {
          resetDocHistory(parsed);
          setActiveSectionId(parsed.sections[0]?.id || '');
          setSyncToken((t) => t + 1);
          showToast(t('toast.projectOpened', { title: parsed.metadata.projectTitle }));
          return;
        }
      }
      const { importDocumentFile } = await import('../utils/documentImporter');
      const result = await importDocumentFile(file);
      resetDocHistory(result.document);
      setActiveSectionId(result.document.sections[0]?.id || '');
      setSyncToken((t) => t + 1);
      showToast(pick(result.summary || t('toast.fileImportedCount', { name: file.name, count: result.document.sections.length }), t('toast.fileImportedCount', { name: file.name, count: result.document.sections.length })));
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Gagal mengimpor berkas "${file.name}".`;
      showToast(msg);
    } finally {
      setIsImporting(false);
    }
  };

  const handleExportHtmlFile = () => {
    const body = doc.sections
      .map((s) => `<section><h1>${escapeHtml(s.title)}</h1>${s.contentHtml || ''}</section>`)
      .join('\n');
    const htmlDoc = `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>${escapeHtml(doc.metadata.projectTitle)}</title><style>body{font-family:'Times New Roman',serif;max-width:210mm;margin:24px auto;padding:24px;line-height:1.5;color:#000;}</style></head><body>${body}</body></html>`;
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(doc.metadata.projectTitle || 'AwanDocs').replace(/[^a-zA-Z0-9_-]+/g, '_')}.html`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast(t('toast.htmlExported'));
  };

  const handleExportPlainTextFile = () => {
    const plain = documentToPlainText(doc);
    const blob = new Blob([plain], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(doc.metadata.projectTitle || 'AwanDocs').replace(/[^a-zA-Z0-9_-]+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast(t('toast.plainTextExported'));
  };

  const handleCopyShareSummary = async () => {
    const summary = `${doc.metadata.projectTitle} (${totalPages} hal, ${docStats.words} kata) - dibuka di AwanDocs: ${window.location.href}`;
    try {
      await navigator.clipboard.writeText(summary);
      showToast(t('toast.shareSummaryCopied'));
    } catch {
      showToast(t('toast.shareSummaryFallback'));
    }
  };

  const handleClearAppCache = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('awandocs_design_defaults_v1');
    }
    showToast(t('toast.cacheCleared'));
  };

  const handleClearAllLocalData = async () => {
    await clearAllLocalDocumentData();
    const fresh = createDocumentFromTemplate('kosong');
    setAppOptions(DEFAULT_APP_OPTIONS);
    resetDocHistory(fresh);
    setActiveSectionId(fresh.sections[0]?.id || '');
    setSyncToken((t) => t + 1);
    showToast(t('toast.allLocalDataCleared'));
  };

  const handleRenameSection = useCallback(
    (sectionId: string, newTitle: string) => {
      const clean = newTitle.replace(/\s+/g, ' ').trim();
      if (!clean) return;
      updateSection(sectionId, { title: clean });
    },
    [updateSection]
  );

  const handleRulerChangeMargin = useCallback(
    (side: 'top' | 'left' | 'bottom' | 'right', valueCm: number) => {
      setDoc((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        pageSetup: {
          ...prev.pageSetup,
          margins: {
            ...prev.pageSetup.margins,
            [side]: Math.round(valueCm * 100) / 100,
          },
        },
      }));
    },
    [setDoc]
  );

  const handleRulerChangeIndent = useCallback(
    (next: ActiveParagraphIndent) => {
      const cleanLeft = Math.max(0, Math.round(next.leftCm * 100) / 100);
      const cleanRight = Math.max(0, Math.round(next.rightCm * 100) / 100);
      const cleanDelta = Math.round(next.firstLineDeltaCm * 100) / 100;

      setActiveParagraphIndent({ leftCm: cleanLeft, rightCm: cleanRight, firstLineDeltaCm: cleanDelta });

      const editor = manualEditorRef.current;
      const sel = window.getSelection();
      if (editor && sel && sel.rangeCount > 0 && editor.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0);
        const allBlocks = Array.from(editor.querySelectorAll<HTMLElement>('p, li, blockquote'));
        const targeted = allBlocks.filter((blk) => {
          try {
            return range.intersectsNode(blk);
          } catch {
            return false;
          }
        });
        if (targeted.length === 0) {
          const anchorEl =
            sel.anchorNode?.nodeType === Node.ELEMENT_NODE
              ? (sel.anchorNode as HTMLElement)
              : sel.anchorNode?.parentElement;
          const closest = anchorEl?.closest('p, li, blockquote') as HTMLElement | null;
          if (closest && editor.contains(closest)) targeted.push(closest);
        }
        if (targeted.length > 0) {
          targeted.forEach((blk) => {
            blk.classList.remove('no-indent');
            blk.style.marginLeft = `${cleanLeft}cm`;
            blk.style.marginRight = `${cleanRight}cm`;
            blk.style.textIndent = `${cleanDelta}cm`;
          });
          commitFocusedEditorHtml(editor.innerHTML);
        }
      }

      setDoc((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        pageSetup: {
          ...prev.pageSetup,
          paragraphIndentLeftCm: cleanLeft,
          paragraphIndentRightCm: cleanRight,
          paragraphFirstLineIndentCm: cleanDelta >= 0 ? cleanDelta : 0,
          paragraphHangingIndentCm: cleanDelta < 0 ? Math.abs(cleanDelta) : 0,
        },
      }));
    },
    [commitFocusedEditorHtml, manualEditorRef, setActiveParagraphIndent, setDoc]
  );

  const handleRulerChangeTabStops = useCallback(
    (nextTabs: RulerTabStop[]) => {
      updatePageSetup({ tabStops: nextTabs });
    },
    [updatePageSetup]
  );

  return {
    formatPainterStyle,
    setFormatPainterStyle,
    activeVisualStyle,
    activeFormats,
    refreshActiveFormats,
    mailMergePreview,
    setMailMergePreview,
    mailMergeIndex,
    setMailMergeIndex,
    mailMergePrintRecipients,
    mailMergeDocType,
    highlightMergeFields,
    mailMergeRecipients,
    safeMailMergeIndex,
    activeMailMergeRecipient,
    speechStatus,
    setSpeechStatus,
    readAloudRate,
    setReadAloudRate,
    isExporting,
    isImporting,
    puebiIssues,
    existingBookmarks,
    activeSectionId,
    commitFocusedEditorHtml,
    handleFocusSurface,
    openHyperlinkDialog,
    openMediaLinkDialog,
    handleRemoveMediaLink,
    handleUndo,
    handleRedo,
    handleInstantSave,
    handleResetManualOverride,
    handleEnableManualBibliography,
    handleSelectSection,
    handleJumpToSectionKind,
    handleAddSection,
    handleReorderSection,
    handleDeleteSection,
    handleAddBibliography,
    handleRemoveBibliography,
    handleSwitchTemplate,
    handleNewBlankDocument,
    handleTriggerImportFile,
    handleImportFileChange,
    handleSaveProjectJson,
    handleExecManualCommand,
    handleApplyParagraphShading,
    handleApplyParagraphBorder,
    handleClipboardCopy,
    handleClipboardCut,
    handleClipboardPaste,
    handleToggleFormatPainter,
    handleLockFormatPainter,
    handleApplyVisualStyle,
    handleEditorMouseUp,
    handleApplyFontFamily,
    handleApplyFontSize,
    handleStepFontSize,
    handleTransformCase,
    handleToggleFirstLineIndent,
    handleInsertHtmlBlock,
    handleInsertMultilevelList,
    handleSelectAllEditor,
    handleSortText,
    handleClearFormatting,
    handleInsertBlankPage,
    handleInsertTextBox,
    handleInsertShape,
    handleInsertBreak,
    handleInsertQuickPart,
    handleInsertWordArt,
    handleInsertCrossReference,
    handleEditSmartArt,
    handleEditChart,
    handleEditDrawingCanvas,
    handleToggleDropCap,
    handleInsertBookmark,
    handleDeleteBookmark,
    handleJumpToBookmark,
    documentHeadingTargets,
    handleInsertEndnote,
    handleInsertCaption,
    handleApplyStyleSet,
    handleInsertCurrentDate,
    handleInsertHyperlink,
    handleQuickInsertTable,
    handleInsertFootnote,
    handleOpenEditFootnote,
    handleSaveFootnote,
    handleDeleteFootnote,
    handleInsertSymbol,
    handleInsertInlineCitation,
    handleCreateAndInsertCitation,
    handleRefreshAutoIndexes,
    handleAddComment,
    handleToggleResolveComment,
    handleDeleteComment,
    handleToggleTrackChanges,
    handleMarkTrackedDeletion,
    handleNavigateTrackedChange,
    handleAcceptCurrentChange,
    handleRejectCurrentChange,
    handleNavigateComment,
    handleSaveMailMergeRecipients,
    handleInsertMailMergeField,
    handleNavigateMailMerge,
    handlePrintAllMailMerge,
    handleFixOnePuebiIssue,
    handleFixAllPuebiIssues,
    handleToggleReadAloud,
    handleStopReadAloud,
    handleZoomPageWidth,
    handleQuickFindText,
    handleAcceptAllTrackedChanges,
    handleRejectAllTrackedChanges,
    handleReplaceOne,
    handleReplaceAll,
    handleExportDocx,
    handlePrintPdf,
    handleExportMarkdown,
    handleCopyPlainText,
    handlePasteWithMode,
    handleCopyAsMarkdown,
    handleCopyLinkToLocation,
    handleApplyUnderlineStyle,
    handleApplyTextEffect,
    handleApplyFontDetail,
    handleApplyParagraphDetail,
    handleApplyBulletStyle,
    handleInsertNumberingStyle,
    handleSetNumberingValue,
    handleApplyMultilevelStyle,
    handleToggleParagraphSpace,
    handleApplyCoverPreset,
    handleCaptureScreenshot,
    handleInsertObjectFileChange,
    handleChangePictureFile,
    handleSaveAsPicture,
    handleCopyMedia,
    handleCutMedia,
    handleDuplicateMedia,
    handleDeleteMedia,
    handleBringToFrontMedia,
    handleSendToBackMedia,
    handleArrangeMedia,
    handleApplyDocumentTheme,
    handleResetDocumentTheme,
    handleResetStyleSet,
    handleApplyTocPreset,
    handleRemoveToc,
    handleNavigateFootnote,
    handleShowNotes,
    handleMarkIndexEntry,
    handleInsertIndexBlock,
    handleMarkAuthorityCitation,
    handleAddAuthorityCitation,
    handleRemoveAuthorityCitation,
    handleInsertTableOfAuthorities,
    handleSelectMailMergeDocType,
    handleImportMailMergeCsvChange,
    handleToggleHighlightMergeFields,
    handleUpdateAllLabels,
    handleGenerateAllMailMergePages,
    handleExportMailMergeDocx,
    handleDeleteActiveComment,
    handleResolveRevisionInSection,
    handleAutoFixAccessibilityIssue,
    handleReplaceWordWithSynonym,
    handleRunMacro,
    handleSaveAppOptions,
    handleSelectGalleryTemplate,
    handleImportDroppedFile,
    handleExportHtmlFile,
    handleExportPlainTextFile,
    handleCopyShareSummary,
    handleClearAppCache,
    handleClearAllLocalData,
    handleRenameSection,
    handleRulerChangeMargin,
    handleRulerChangeIndent,
    handleRulerChangeTabStops,
  };
}

export type EditorActions = ReturnType<typeof useEditorActions>;
