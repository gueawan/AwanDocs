import React, { useCallback, useMemo, useRef, useState } from 'react';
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
  DocStyleSetId,
  DocumentThemePreset,
  ParagraphBorderStyle,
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
    showToast('Redo diterapkan.');
  }, [redoHistory, setSelectedMediaEl, setExternalCropMediaEl, setSyncToken, setActiveSectionId, showToast]);

  const handleInstantSave = useCallback(async () => {
    const rawTitle = (doc.metadata.projectTitle || '').trim();
    const isUntitled =
      !rawTitle || /^dokumen baru$/i.test(rawTitle) || /^untitled$/i.test(rawTitle);
    const alreadySaved = storedDocIds.includes(doc.id);

    if (isUntitled && !alreadySaved) {
      modals.setBackstageState({ open: true, section: 'saveAs' });
      showToast('Beri nama dokumen terlebih dahulu di Simpan Sebagai.');
      return;
    }

    try {
      await saveDocumentToIndexedDB(doc);
      const hhmm = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });
      showToast(`Perubahan tersimpan · ${hhmm}`);
    } catch {
      showToast('Gagal menyimpan ke penyimpanan lokal.');
    }
  }, [doc, storedDocIds, modals, showToast]);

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
    if (target) showToast(`"${target.title}" dihapus dari dokumen.`);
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
    if (kind === 'kosong' || kind === 'soal_ujian') setActiveTab('home');
    showToast(`Dokumen baru (${fresh.metadata.documentType || kind}) siap disunting.`);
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
        showToast(`Mengonversi PDF "${file.name}" secara lokal di browser...`);
      } else if (lowerName.endsWith('.doc')) {
        showToast(`Membaca dan mengonversi Word (.doc) "${file.name}" secara lokal...`);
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
      showToast(`Proyek disimpan: ${fileName}`);
    } catch {
      showToast('Gagal menyimpan file proyek .JSON.');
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
      showToast('Format Painter dimatikan.');
      return;
    }
    const captured = captureCurrentSelectionFormat(false);
    setFormatPainterStyle(captured);
    showToast('Format Painter aktif (1x pakai): blok teks target. Klik ganda tombol untuk mengunci.');
  };

  const handleLockFormatPainter = () => {
    const captured = formatPainterStyle
      ? { ...formatPainterStyle, locked: true }
      : captureCurrentSelectionFormat(true);
    setFormatPainterStyle(captured);
    showToast('Format Painter TERKUNCI: terapkan ke beberapa teks, tekan Esc untuk selesai.');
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
      showToast('Gaya Format Painter diterapkan.');
    } else {
      showToast('Gaya diterapkan (Format Painter terkunci · tekan Esc untuk selesai).');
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
      showToast('First-line indent (1,27 cm) diperbarui.');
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
    showToast(toastText || 'Elemen berhasil disisipkan ke dokumen.');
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
    const accent = DOC_ACCENT_HEX[doc.pageSetup.docAccentColor || 'ocean']?.primary || '#0B57D0';
    const soft = DOC_ACCENT_HEX[doc.pageSetup.docAccentColor || 'ocean']?.softBg || '#EDF2FA';
    const { buildInteractiveShapeHtml } = await import('../components/modals/WordShapesCatalog');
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
    const { buildQuickPartHtml } = await import('../components/modals/WordInsertBuilders');
    const html = buildQuickPartHtml(kind, doc.metadata);
    handleInsertHtmlBlock(html, 'Blok Quick Parts akademik berhasil disisipkan.');
  };

  const handleInsertWordArt = async (styleId: WordArtStyleId) => {
    const { buildWordArtHtml } = await import('../components/modals/WordInsertBuilders');
    const html = buildWordArtHtml(styleId);
    handleInsertHtmlBlock(html, 'WordArt disisipkan. Klik teks pada kertas untuk mengetik judul Anda.');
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
        showToast(`Rujuk silang "${label}" disisipkan.`);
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
    if (el) {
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
    if (!el) return;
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
    if (el) {
      el.focus();
      document.execCommand('insertHTML', false, markerHtml);
      updateSection(activeSection.id, { contentHtml: `${el.innerHTML}${endnoteBlock}` });
      setSyncToken((t) => t + 1);
      showToast(`Catatan akhir [e${nextNum}] disisipkan.`);
      return;
    }
    handleInsertHtmlBlock(`<p>${markerHtml}</p>${endnoteBlock}`, `Catatan akhir [e${nextNum}] disisipkan.`);
  };

  const handleInsertCaption = (kind: 'gambar' | 'tabel' | 'persamaan', text: string) => {
    const safeText = escapeHtml(text);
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
    if (el) {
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
    if (el) {
      el.focus();
      document.execCommand('insertHTML', false, markerHtml);
      updateSection(activeSection.id, { contentHtml: `${el.innerHTML}${footnoteBlock}` });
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
    if (el) {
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
    if (el) {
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
      `Indeks diperbarui: ${tocEntries.length} Daftar Isi, ${figures.length} Gambar, ${tables.length} Tabel.`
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
    } else if (target.parentNode) {
      while (target.firstChild) target.parentNode.insertBefore(target.firstChild, target);
      target.remove();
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
    } else if (target.parentNode) {
      while (target.firstChild) target.parentNode.insertBefore(target.firstChild, target);
      target.remove();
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
    showToast(`Komentar ${nextIdx + 1} dari ${list.length} (${target.author}).`);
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
    window.setTimeout(() => window.print(), 80);
    window.setTimeout(cleanup, 15000);
    showToast(`Menyiapkan cetak massal untuk ${mailMergeRecipients.length} penerima...`);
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
      `Diperbaiki: "${issue.original.trim() || 'spasi ganda'}" -> "${issue.suggestion.trim() || '1 spasi'}".`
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
    showToast(`${puebiIssues.length} temuan ejaan & PUEBI diperbaiki.`);
  };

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
    utterance.lang = doc.proofingLanguage === 'en' ? 'en-US' : 'id-ID';
    utterance.rate = readAloudRate;
    utterance.onend = () => setSpeechStatus('idle');
    utterance.onerror = () => setSpeechStatus('idle');
    setSpeechStatus('speaking');
    synth.speak(utterance);
    showToast(`Membacakan "${activeSection.title}" (${readAloudRate}x)...`);
  };

  const handleStopReadAloud = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeechStatus('idle');
    showToast('Baca Lantang dihentikan.');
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
      showToast(`Dokumen berhasil diunduh: ${fileName}`);
    } catch {
      showToast('Gagal mengekspor .DOCX. Silakan coba lagi.');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrintPdf = () => window.print();

  const handleExportMarkdown = async () => {
    try {
      const { exportDocumentToMarkdownFile } = await import('../utils/docxExporter');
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
    showToast('Tangkapan layar dibatalkan. Anda juga bisa menyisipkan gambar lewat tombol Gambar.');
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
    const editor = manualEditorRef.current;
    const target = selectedMediaEl;
    if (!target || !editor?.contains(target)) {
      showToast('Klik gambar, bentuk, SmartArt, atau kotak teks di kertas terlebih dahulu.');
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
        showToast('2 objek visual digabungkan dalam 1 grup.');
        return;
      }
      showToast('Letakkan 2 objek visual berurutan untuk mengelompokkannya (Group).');
      return;
    } else if (action === 'ungroup') {
      const groupEl = target.closest('[data-object-group="true"]') as HTMLElement | null;
      if (groupEl && groupEl.parentNode) {
        while (groupEl.firstChild) groupEl.parentNode.insertBefore(groupEl.firstChild, groupEl);
        groupEl.remove();
        setSelectedMediaEl(null);
        commitFocusedEditorHtml(editor.innerHTML);
        showToast('Grup objek berhasil dipisahkan (Ungroup).');
        return;
      }
      showToast('Objek terpilih tidak berada di dalam grup.');
      return;
    }
    commitFocusedEditorHtml(editor.innerHTML);
    showToast('Susunan objek diperbarui.');
  };

  const handleApplyDocumentTheme = (theme: DocumentThemePreset) => {
    updatePageSetup({
      documentThemeId: theme.id,
      defaultFontFamily: theme.fontFamily,
      headingFontFamily: theme.headingFont,
      docAccentColor: theme.accentColor,
      defaultLineSpacing: theme.lineSpacing,
      paragraphSpacingAfterPt: theme.paraAfterPt,
    });
    showToast(`Tema "${theme.label}" (${theme.desc}) diterapkan.`);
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
      'Blok Daftar Isi Otomatis 2 (Modern) disisipkan.'
    );
  };

  const handleRemoveToc = () => {
    const tocSec = doc.sections.find((s) => s.kind === 'daftar_isi');
    if (tocSec && doc.sections.length > 1) {
      deleteSection(tocSec.id);
      showToast('Bagian Daftar Isi dihapus dari struktur dokumen.');
      return;
    }
    const el = manualEditorRef.current;
    const block = el?.querySelector('.academic-toc-block');
    if (el && block) {
      block.remove();
      commitFocusedEditorHtml(el.innerHTML);
      showToast('Blok Daftar Isi dihapus dari halaman aktif.');
      return;
    }
    showToast('Tidak ada Daftar Isi yang dapat dihapus.');
  };

  const handleNavigateFootnote = (dir: 'next-fn' | 'prev-fn' | 'next-en' | 'prev-en') => {
    const el = manualEditorRef.current;
    if (!el) return;
    const selector = dir.endsWith('-en') ? '.academic-endnote, sup' : '.academic-footnote, sup';
    const nodes = Array.from(el.querySelectorAll<HTMLElement>(selector));
    if (nodes.length === 0) {
      showToast(
        dir.endsWith('-en')
          ? 'Belum ada catatan akhir pada bagian ini.'
          : 'Belum ada catatan kaki pada bagian ini.'
      );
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
    showToast(`Catatan ${nextIdx + 1} dari ${nodes.length}.`);
  };

  const handleShowNotes = () => {
    const el = manualEditorRef.current;
    const note = el?.querySelector<HTMLElement>('.academic-footnote, .academic-endnote');
    if (note) {
      note.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast('Menampilkan area Catatan Kaki / Catatan Akhir.');
    } else {
      showToast('Belum ada catatan kaki atau catatan akhir pada bagian ini.');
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
      showToast(`"${selText}" ditandai sebagai entri Indeks.`);
    } else {
      modals.setIndexGlossaryOpen(true);
    }
  };

  const handleInsertIndexBlock = () => {
    const sorted = [...(doc.indexEntries || [])].sort((a, b) => a.localeCompare(b, 'id'));
    if (sorted.length === 0) {
      modals.setIndexGlossaryOpen(true);
      showToast('Tambahkan entri indeks terlebih dahulu sebelum menyisipkan Indeks.');
      return;
    }
    const html = `<h2>INDEKS ISTILAH</h2><p class="no-indent">${sorted.map((t) => escapeHtml(t)).join(' · ')}</p><p><br/></p>`;
    handleInsertHtmlBlock(html, `Daftar Indeks (${sorted.length} istilah) disisipkan.`);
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
    showToast(`Kutipan otoritas (${item.category}) ditambahkan.`);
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
        'Mode Mail Merge: Direktori disisipkan.'
      );
    } else {
      showToast('Mode Mail Merge diatur ke Surat (Letters).');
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
        showToast('Berkas tidak memiliki baris data penerima yang valid.');
        return;
      }
      handleSaveMailMergeRecipients(imported);
    } catch {
      showToast('Gagal mengimpor berkas penerima (.csv / .json).');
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
    showToast(next ? 'Sorotan bidang Mail Merge diaktifkan.' : 'Sorotan bidang Mail Merge dimatikan.');
  };

  const handleUpdateAllLabels = () => {
    const el = manualEditorRef.current;
    if (!el) return;
    const table = el.querySelector('table');
    if (!table) {
      showToast('Sisipkan lembar Label terlebih dahulu melalui tombol Label.');
      return;
    }
    const cells = Array.from(table.querySelectorAll('td'));
    if (cells.length < 2) {
      showToast('Tabel label membutuhkan minimal 2 sel untuk disalin.');
      return;
    }
    const templateHtml = cells[0].innerHTML;
    cells.slice(1).forEach((td) => {
      td.innerHTML = templateHtml;
    });
    commitFocusedEditorHtml(el.innerHTML);
    showToast(`Format label pertama disalin ke seluruh ${cells.length} sel label.`);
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
    showToast(`${mailMergeRecipients.length} halaman surat Mail Merge berhasil digabungkan ke dokumen.`);
  };

  const handleExportMailMergeDocx = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const { exportMailMergeDocx } = await import('../utils/docxExporter');
      const fileName = await exportMailMergeDocx(doc, mailMergeRecipients);
      showToast(`Ekspor massal berhasil: ${fileName}`);
    } catch {
      showToast('Gagal mengekspor berkas .DOCX Mail Merge massal.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteActiveComment = () => {
    const list = doc.comments || [];
    const inSection = list.find((c) => c.sectionId === activeSection.id) || list[0];
    if (!inSection) {
      showToast('Tidak ada komentar untuk dihapus.');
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
    showToast(action === 'accept' ? 'Revisi diterima.' : 'Revisi ditolak.');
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
    showToast('Masalah aksesibilitas berhasil diperbaiki.');
  };

  const handleReplaceWordWithSynonym = (replacement: string) => {
    const el = manualEditorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    document.execCommand('insertText', false, sel && !sel.isCollapsed ? replacement : `${replacement} `);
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

  const handleSaveAppOptions = (next: AwanDocsOptions) => {
    setAppOptions(next);
    saveAppOptions(next);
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
      updatedAt: new Date().toISOString(),
    }));
    showToast('Pengaturan Opsi AwanDocs disimpan dan diterapkan.');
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
    showToast(`Dokumen baru dibuat dari template "${fresh.metadata.projectTitle}".`);
  };

  const handleImportDroppedFile = async (file: File) => {
    if (isImporting) return;
    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith('.pdf')) {
      showToast(`Mengonversi PDF "${file.name}" secara lokal di browser...`);
    } else if (lowerName.endsWith('.doc')) {
      showToast(`Membaca dan mengonversi Word (.doc) "${file.name}" secara lokal...`);
    } else if (appOptions.warnExternalDocx && lowerName.endsWith('.docx')) {
      showToast(`Memverifikasi dan membuka berkas .docx eksternal "${file.name}" secara lokal...`);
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
          showToast(`Proyek "${parsed.metadata.projectTitle}" berhasil dibuka.`);
          return;
        }
      }
      const { importDocumentFile } = await import('../utils/documentImporter');
      const result = await importDocumentFile(file);
      resetDocHistory(result.document);
      setActiveSectionId(result.document.sections[0]?.id || '');
      setSyncToken((t) => t + 1);
      showToast(result.summary || `"${file.name}" berhasil diimpor (${result.document.sections.length} bagian).`);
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
    showToast('Dokumen diekspor ke format HTML (.html).');
  };

  const handleExportPlainTextFile = () => {
    const plain = documentToPlainText(doc);
    const blob = new Blob([plain], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(doc.metadata.projectTitle || 'AwanDocs').replace(/[^a-zA-Z0-9_-]+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('Dokumen diekspor ke format Teks Polos (.txt).');
  };

  const handleCopyShareSummary = async () => {
    const summary = `${doc.metadata.projectTitle} (${totalPages} hal, ${docStats.words} kata) - dibuka di AwanDocs: ${window.location.href}`;
    try {
      await navigator.clipboard.writeText(summary);
      showToast('Tautan & ringkasan dokumen disalin ke papan klip.');
    } catch {
      showToast('Salin tautan siap dibagikan dari address bar browser Anda.');
    }
  };

  const handleClearAppCache = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('awandocs_design_defaults_v1');
    }
    showToast('Cache preferensi sementara dibersihkan.');
  };

  const handleClearAllLocalData = async () => {
    await clearAllLocalDocumentData();
    const fresh = createDocumentFromTemplate('kosong');
    setAppOptions(DEFAULT_APP_OPTIONS);
    resetDocHistory(fresh);
    setActiveSectionId(fresh.sections[0]?.id || '');
    setSyncToken((t) => t + 1);
    showToast('Seluruh data lokal AwanDocs berhasil dihapus bersih.');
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
    handleJumpToBookmark,
    handleInsertEndnote,
    handleInsertCaption,
    handleApplyStyleSet,
    handleInsertCurrentDate,
    handleInsertHyperlink,
    handleQuickInsertTable,
    handleInsertFootnote,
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
    handleInsertNumberingStyle,
    handleApplyCoverPreset,
    handleCaptureScreenshot,
    handleInsertObjectFileChange,
    handleChangePictureFile,
    handleSaveAsPicture,
    handleArrangeMedia,
    handleApplyDocumentTheme,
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
