import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlignJustify,
  ArrowDownToLine,
  ArrowUpToLine,
  Bold,
  BookOpen,
  ChevronRight,
  Clipboard,
  Copy,
  CopyPlus,
  Crop,
  Download,
  FileCode2,
  Highlighter,
  Image,
  Italic,
  Languages,
  Link2,
  List,
  ListOrdered,
  Maximize2,
  MessageSquarePlus,
  Paintbrush,
  Palette,
  Scissors,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  Type,
  Underline,
  Volume2,
} from 'lucide-react';
import { WORD_FONT_OPTIONS } from '../utils/documentLogic';
import {
  applyMediaGeometry,
  MediaWrapMode,
  PICTURE_STYLE_OPTIONS,
  PictureStyleId,
  readMediaState,
  switchMediaWrapMode,
} from './InteractiveMediaOverlay';
import { RIBBON_FONT_SIZES, VisualStyleId } from './WordRibbon';
import { useI18n, type TranslationKey } from '../i18n';

export interface ContextMenuCommandItem {
  id: string;
  label: string;
  group: string;
  run: () => void;
}

export interface EditorContextMenuState {
  open: boolean;
  x: number;
  y: number;
  mode: 'text' | 'media';
  inTable?: boolean;
  selectedText: string;
  wordUnderCursor: string;
  targetMediaEl: HTMLElement | null;
  sectionId: string;
}

interface EditorContextMenuProps {
  state: EditorContextMenuState;
  currentFontFamily: string;
  currentFontSizePt: number;
  allCommands: ContextMenuCommandItem[];
  onClose: () => void;
  onExecCommand: (cmd: string, value?: string) => void;
  onChangeFontFamily: (font: string) => void;
  onChangeFontSize: (pt: number) => void;
  onStepFontSize: (dir: 'up' | 'down') => void;
  onToggleFormatPainter: () => void;
  onApplyVisualStyle: (styleId: VisualStyleId) => void;
  onOpenNewComment: () => void;
  onClipboardCut: () => void;
  onClipboardCopy: () => void;
  onCopyAsMarkdown: () => void;
  onPasteWithMode: (mode: 'keep' | 'merge' | 'plain') => void;
  onCopyLinkToLocation: () => void;
  onOpenFontModal: () => void;
  onOpenParagraphModal: () => void;
  onReplaceWordWithSynonym: (replacement: string) => void;
  onReadAloudText: (text?: string) => void;
  onOpenTranslate: (text?: string) => void;
  onOpenHyperlink: () => void;
  // Media actions
  onCutMedia: (el: HTMLElement) => void;
  onCopyMedia: (el: HTMLElement) => void;
  onDuplicateMedia: (el: HTMLElement) => void;
  onDeleteMedia: (el: HTMLElement) => void;
  onStartCropMedia: (el: HTMLElement) => void;
  onChangePicture: (el: HTMLElement) => void;
  onOpenEditPicture: (el: HTMLElement) => void;
  onBringToFront: (el: HTMLElement) => void;
  onSendToBack: (el: HTMLElement) => void;
  onOpenMediaLink: (el: HTMLElement) => void;
  onSaveAsPicture: (el: HTMLElement) => void;
  onInsertCaptionForMedia: (el: HTMLElement) => void;
  onOpenAltText: (el: HTMLElement) => void;
  onOpenSizePosition: (el: HTMLElement) => void;
  onOpenFormatPicture: (el: HTMLElement) => void;
  onCommitMediaDom: () => void;
}

export const SYNONYM_DICTIONARY: Record<string, string[]> = {
  penting: ['krusial', 'esensial', 'utama', 'signifikan', 'fundamental'],
  analisis: ['kajian', 'telaah', 'evaluasi', 'pengkajian', 'penelaahan'],
  metode: ['pendekatan', 'cara', 'teknik', 'prosedur', 'metodologi'],
  hasil: ['temuan', 'capaian', 'luaran', 'konsekuensi', 'dampak'],
  masalah: ['permasalahan', 'kendala', 'persoalan', 'tantangan', 'isu'],
  tujuan: ['sasaran', 'target', 'maksud', 'orientasi', 'capaian'],
  penelitian: ['riset', 'studi', 'kajian ilmiah', 'investigasi', 'penyelidikan'],
  data: ['informasi', 'fakta', 'bukti empiris', 'rekaman', 'dokumen'],
  sistem: ['mekanisme', 'tatanan', 'rangkaian', 'kerangka', 'struktur'],
  pengembangan: ['penyempurnaan', 'perluasan', 'peningkatan', 'inovasi'],
  manusia: ['insan', 'umat manusia', 'individu', 'pribadi'],
  perang: ['peperangan', 'konflik bersenjata', 'pertempuran', 'pertikaian'],
  etika: ['moralitas', 'kaidah akhlak', 'norma susila', 'kode etik'],
  islam: ['syariat Islam', 'ajaran Islam', 'khazanah Islam'],
  hukum: ['ketentuan', 'aturan', 'regulasi', 'yurisprudensi', 'syariat'],
  korban: ['pihak terdampak', 'warga sipil terdampak', 'penyintas'],
  baik: ['unggul', 'positif', 'konstruktif', 'optimal', 'memadai'],
  besar: ['luas', 'signifikan', 'substansial', 'masif'],
  menggunakan: ['memanfaatkan', 'menerapkan', 'mengaplikasikan', 'memakai'],
  menunjukkan: ['memperlihatkan', 'mengindikasikan', 'membuktikan', 'mengungkapkan'],
  berdasarkan: ['merujuk pada', 'mengacu pada', 'berlandaskan', 'sesuai dengan'],
  kesimpulan: ['simpulan', 'intisari', 'ikhtisar', 'rangkuman akhir'],
  important: ['essential', 'crucial', 'significant', 'vital', 'fundamental'],
  analysis: ['examination', 'evaluation', 'assessment', 'investigation'],
  method: ['approach', 'technique', 'procedure', 'methodology'],
  result: ['outcome', 'finding', 'output', 'consequence'],
  study: ['research', 'investigation', 'inquiry', 'examination'],
  problem: ['issue', 'challenge', 'obstacle', 'difficulty'],
};

export function lookupSynonyms(word: string): string[] {
  const clean = word
    .trim()
    .toLowerCase()
    .replace(/[^a-zA-Z\u00C0-\u024F]/g, '');
  if (!clean) return [];
  if (SYNONYM_DICTIONARY[clean]) return SYNONYM_DICTIONARY[clean];
  for (const [k, list] of Object.entries(SYNONYM_DICTIONARY)) {
    if (list.some((item) => item.toLowerCase() === clean)) {
      return [k, ...list.filter((item) => item.toLowerCase() !== clean)].slice(0, 5);
    }
  }
  return ['esensial', 'signifikan', 'relevan', 'komprehensif'];
}

export const EditorContextMenu: React.FC<EditorContextMenuProps> = ({
  state,
  currentFontFamily,
  currentFontSizePt,
  allCommands,
  onClose,
  onExecCommand,
  onChangeFontFamily,
  onChangeFontSize,
  onStepFontSize,
  onToggleFormatPainter,
  onApplyVisualStyle,
  onOpenNewComment,
  onClipboardCut,
  onClipboardCopy,
  onCopyAsMarkdown,
  onPasteWithMode,
  onCopyLinkToLocation,
  onOpenFontModal,
  onOpenParagraphModal,
  onReplaceWordWithSynonym,
  onReadAloudText,
  onOpenTranslate,
  onOpenHyperlink,
  onCutMedia,
  onCopyMedia,
  onDuplicateMedia,
  onDeleteMedia,
  onStartCropMedia,
  onChangePicture,
  onOpenEditPicture,
  onBringToFront,
  onSendToBack,
  onOpenMediaLink,
  onSaveAsPicture,
  onInsertCaptionForMedia,
  onOpenAltText,
  onOpenSizePosition,
  onOpenFormatPicture,
  onCommitMediaDom,
}) => {
  const { t, pick } = useI18n();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: state.x, top: state.y });
  const [searchQuery, setSearchQuery] = useState('');
  const [openSubmenu, setOpenSubmenu] = useState<'paste' | 'synonyms' | 'wrap' | 'picstyle' | 'styles' | null>(null);

  useEffect(() => {
    if (!state.open) return;
    setSearchQuery('');
    setOpenSubmenu(null);
  }, [state.open, state.x, state.y]);

  useLayoutEffect(() => {
    if (!state.open || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = state.x;
    let top = state.y;
    if (left + rect.width > vw - 12) left = Math.max(12, vw - rect.width - 12);
    if (top + rect.height > vh - 12) top = Math.max(12, vh - rect.height - 12);
    setPos({ left, top });
  }, [state.open, state.x, state.y, state.mode, searchQuery]);

  useEffect(() => {
    if (!state.open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [state.open, onClose]);

  const synonyms = useMemo(
    () => lookupSynonyms(state.selectedText || state.wordUnderCursor),
    [state.selectedText, state.wordUnderCursor]
  );

  const filteredCommands = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allCommands
      .filter((c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q))
      .slice(0, 7);
  }, [searchQuery, allCommands]);

  if (!state.open || typeof document === 'undefined') return null;

  const mediaEl = state.targetMediaEl;
  const mediaInfo = mediaEl ? readMediaState(mediaEl) : null;

  const runAndClose = (fn: () => void) => {
    fn();
    onClose();
  };

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label={t('ctxMenu.menuAria')}
      style={{ position: 'fixed', left: `${pos.left}px`, top: `${pos.top}px` }}
      className="no-print m3-popover-animate z-50 flex flex-col gap-1.5 font-sans text-[var(--m3-on-surface)] max-w-[calc(100vw-24px)]"
    >
      {/* FLOATING MINI-TOOLBAR (MS Word Style) */}
      {state.mode === 'text' ? (
        <div className="rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl p-1.5 w-[312px] sm:w-[348px] space-y-1">
          {/* Row 1: Font Family, Size, A+, A-, Format Painter, Styles, New Comment */}
          <div className="flex items-center gap-1 flex-wrap">
            <select
              aria-label={t('ctxMenu.fontFamilyAria')}
              value={currentFontFamily}
              onChange={(e) => onChangeFontFamily(e.target.value)}
              className="h-7 max-w-[116px] rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-1.5 text-[11px] font-medium text-[var(--m3-on-surface)]"
            >
              {WORD_FONT_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
            <select
              aria-label={t('ctxMenu.fontSizeAria')}
              value={currentFontSizePt}
              onChange={(e) => onChangeFontSize(Number(e.target.value))}
              className="h-7 w-13 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-1 text-[11px] font-mono tabular-nums text-[var(--m3-on-surface)]"
            >
              {RIBBON_FONT_SIZES.map((pt) => (
                <option key={pt} value={pt}>
                  {pt}
                </option>
              ))}
            </select>
            <button
              type="button"
              title={t('ctxMenu.increaseFont')}
              onClick={() => onStepFontSize('up')}
              className="m3-tactile h-7 px-1.5 rounded-lg hover:bg-[var(--m3-surface-container-high)] text-[11px] font-bold cursor-pointer"
            >
              A+
            </button>
            <button
              type="button"
              title={t('ctxMenu.decreaseFont')}
              onClick={() => onStepFontSize('down')}
              className="m3-tactile h-7 px-1.5 rounded-lg hover:bg-[var(--m3-surface-container-high)] text-[11px] font-bold cursor-pointer"
            >
              A-
            </button>
            <button
              type="button"
              title={t('ctxMenu.formatPainter')}
              aria-label={t('ctxMenu.formatPainter')}
              onClick={() => runAndClose(onToggleFormatPainter)}
              className="m3-tactile h-7 w-7 rounded-lg hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer"
            >
              <Paintbrush className="w-3.5 h-3.5" />
            </button>
            <div className="relative">
              <button
                type="button"
                title={t('ctxMenu.styles')}
                onClick={() => setOpenSubmenu((s) => (s === 'styles' ? null : 'styles'))}
                className="m3-tactile h-7 px-2 rounded-lg hover:bg-[var(--m3-surface-container-high)] text-[11px] font-semibold cursor-pointer"
              >
                {t('ctxMenu.styles')}
              </button>
              {openSubmenu === 'styles' && (
                <div className="absolute top-full left-0 mt-1 w-40 rounded-xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl p-1 z-50">
                  {(
                    [
                      ['normal', 'Normal'],
                      ['h1', 'Heading 1'],
                      ['h2', 'Heading 2'],
                      ['h3', 'Heading 3'],
                      ['quote', t('ctxMenu.styleQuote')],
                    ] as const
                  ).map(([id, lbl]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => runAndClose(() => onApplyVisualStyle(id))}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs hover:bg-[var(--m3-secondary-container)] cursor-pointer"
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              title={t('ctxMenu.newComment')}
              aria-label={t('ctxMenu.newComment')}
              onClick={() => runAndClose(onOpenNewComment)}
              className="m3-tactile h-7 w-7 rounded-lg hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Row 2: B, I, U, Highlight, Font Color, Bullets, Numbering */}
          <div className="flex items-center gap-1 pt-0.5 border-t border-[var(--m3-outline-variant)]">
            <button
              type="button"
              title={t('ctxMenu.boldTitle')}
              aria-label={t('ctxMenu.bold')}
              onClick={() => onExecCommand('bold')}
              className="m3-tactile h-7 w-7 rounded-lg hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title={t('ctxMenu.italicTitle')}
              aria-label={t('ctxMenu.italic')}
              onClick={() => onExecCommand('italic')}
              className="m3-tactile h-7 w-7 rounded-lg hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title={t('ctxMenu.underlineTitle')}
              aria-label={t('ctxMenu.underline')}
              onClick={() => onExecCommand('underline')}
              className="m3-tactile h-7 w-7 rounded-lg hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer"
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title={t('ctxMenu.highlightTitle')}
              aria-label={t('ctxMenu.highlightAria')}
              onClick={() => onExecCommand('hiliteColor', '#FEF08A')}
              className="m3-tactile h-7 w-7 rounded-lg hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer text-amber-600 dark:text-amber-400"
            >
              <Highlighter className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title={t('ctxMenu.textColorTitle')}
              aria-label={t('ctxMenu.textColorAria')}
              onClick={() => onExecCommand('foreColor', '#0B57D0')}
              className="m3-tactile h-7 w-7 rounded-lg hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer text-[var(--m3-primary)]"
            >
              <Palette className="w-3.5 h-3.5" />
            </button>
            <span className="h-4 w-px bg-[var(--m3-outline-variant)] mx-0.5" />
            <button
              type="button"
              title={t('ctxMenu.bulletsTitle')}
              aria-label={t('ctxMenu.bulletsAria')}
              onClick={() => onExecCommand('insertUnorderedList')}
              className="m3-tactile h-7 w-7 rounded-lg hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title={t('ctxMenu.numberingTitle')}
              aria-label={t('ctxMenu.numberingAria')}
              onClick={() => onExecCommand('insertOrderedList')}
              className="m3-tactile h-7 w-7 rounded-lg hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer"
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        /* MEDIA MINI-TOOLBAR: Style + Crop */
        mediaEl && (
          <div className="rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl p-1.5 flex items-center gap-1.5 w-[240px]">
            <div className="relative flex-1">
              <button
                type="button"
                onClick={() => setOpenSubmenu((s) => (s === 'picstyle' ? null : 'picstyle'))}
                className="m3-tactile w-full h-8 px-2.5 rounded-xl bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] text-xs font-semibold flex items-center justify-between gap-1 cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> {t('ctxMenu.mediaStyle')}
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              {openSubmenu === 'picstyle' && (
                <div className="absolute top-full left-0 mt-1 w-48 rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl p-1.5 z-50 space-y-0.5">
                  {PICTURE_STYLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        runAndClose(() => {
                          applyMediaGeometry(mediaEl, { picStyle: opt.id as PictureStyleId });
                          onCommitMediaDom();
                        })
                      }
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
                        mediaInfo?.picStyle === opt.id
                          ? 'bg-[var(--m3-secondary-container)] font-semibold'
                          : 'hover:bg-[var(--m3-surface-container-high)]'
                      }`}
                    >
                      {t(`media.picStyle.${opt.id}` as TranslationKey)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => runAndClose(() => onStartCropMedia(mediaEl))}
              className="m3-tactile h-8 px-3 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Crop className="w-3.5 h-3.5" /> {t('ctxMenu.crop')}
            </button>
          </div>
        )
      )}

      {/* MAIN CONTEXT MENU LIST (Strict outer overflow-hidden + fixed search + single inner scroll body) */}
      <div className="rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-2xl w-[264px] max-h-[calc(100vh-110px)] flex flex-col overflow-hidden text-xs">
        {/* Fixed Search Header */}
        <div className="shrink-0 relative px-2 pt-2 pb-1.5 border-b border-[var(--m3-outline-variant)]">
          <Search className="w-3.5 h-3.5 absolute left-4.5 top-4 text-[var(--m3-on-surface-variant)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('ctxMenu.searchPlaceholder')}
            aria-label={t('ctxMenu.searchAria')}
            className="w-full h-8 pl-8 pr-2.5 rounded-xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] text-xs text-[var(--m3-on-surface)] focus:border-[var(--m3-primary)] focus-visible:outline-none"
          />
        </div>

        {/* Single Inner Scroll Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-1.5 space-y-0.5">
          {filteredCommands.length > 0 && (
            <div className="pb-1.5 mb-1 border-b border-[var(--m3-outline-variant)] space-y-0.5">
              {filteredCommands.map((cmd) => (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => runAndClose(cmd.run)}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--m3-secondary-container)] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="font-medium truncate">{cmd.label}</span>
                  <span className="text-[10px] text-[var(--m3-on-surface-variant)] shrink-0">{cmd.group}</span>
                </button>
              ))}
            </div>
          )}

        {state.mode === 'text' ? (
          <>
            {/* Text Clipboard row */}
            <MenuRow icon={<Scissors className="w-3.5 h-3.5" />} label={t('ctxMenu.cut')} shortcut="Ctrl+X" onClick={() => runAndClose(onClipboardCut)} />
            <MenuRow icon={<Copy className="w-3.5 h-3.5" />} label={t('ctxMenu.copy')} shortcut="Ctrl+C" onClick={() => runAndClose(onClipboardCopy)} />
            <MenuRow
              icon={<FileCode2 className="w-3.5 h-3.5" />}
              label={t('ctxMenu.copyMarkdown')}
              onClick={() => runAndClose(onCopyAsMarkdown)}
            />

            {/* Paste Options submenu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenSubmenu((s) => (s === 'paste' ? null : 'paste'))}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Clipboard className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
                  {t('ctxMenu.pasteOptions')}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
              </button>
              {openSubmenu === 'paste' && (
                <div className="mt-0.5 ml-3 pl-2 border-l-2 border-[var(--m3-outline-variant)] space-y-0.5">
                  <button
                    type="button"
                    onClick={() => runAndClose(() => onPasteWithMode('keep'))}
                    className="w-full text-left px-2 py-1 rounded-lg hover:bg-[var(--m3-secondary-container)] cursor-pointer"
                  >
                    {t('ctxMenu.pasteKeep')}
                  </button>
                  <button
                    type="button"
                    onClick={() => runAndClose(() => onPasteWithMode('merge'))}
                    className="w-full text-left px-2 py-1 rounded-lg hover:bg-[var(--m3-secondary-container)] cursor-pointer"
                  >
                    {t('ctxMenu.pasteMerge')}
                  </button>
                  <button
                    type="button"
                    onClick={() => runAndClose(() => onPasteWithMode('plain'))}
                    className="w-full text-left px-2 py-1 rounded-lg hover:bg-[var(--m3-secondary-container)] cursor-pointer"
                  >
                    {t('ctxMenu.pastePlainShortcut')}
                  </button>
                </div>
              )}
            </div>
            <MenuRow
              icon={<Clipboard className="w-3.5 h-3.5" />}
              label={t('ctxMenu.pastePlain')}
              shortcut="Ctrl+Shift+V"
              onClick={() => runAndClose(() => onPasteWithMode('plain'))}
            />

            <div className="my-1 border-t border-[var(--m3-outline-variant)]" />

            {state.inTable && (
              <MenuRow
                icon={<Tag className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
                label={t('ctxMenu.insertTableCaption')}
                onClick={() => runAndClose(() => onInsertCaptionForMedia(document.body))}
              />
            )}
            <MenuRow
              icon={<Link2 className="w-3.5 h-3.5" />}
              label={t('ctxMenu.copyLinkLocation')}
              onClick={() => runAndClose(onCopyLinkToLocation)}
            />
            <MenuRow icon={<Type className="w-3.5 h-3.5" />} label={t('ctxMenu.font')} onClick={() => runAndClose(onOpenFontModal)} />
            <MenuRow
              icon={<AlignJustify className="w-3.5 h-3.5" />}
              label={t('ctxMenu.paragraph')}
              onClick={() => runAndClose(onOpenParagraphModal)}
            />

            {/* Synonyms submenu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenSubmenu((s) => (s === 'synonyms' ? null : 'synonyms'))}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <BookOpen className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
                  {t('ctxMenu.synonyms')} {state.wordUnderCursor ? `("${state.wordUnderCursor.slice(0, 14)}")` : ''}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
              </button>
              {openSubmenu === 'synonyms' && (
                <div className="mt-0.5 ml-3 pl-2 border-l-2 border-[var(--m3-outline-variant)] space-y-0.5">
                  {synonyms.map((syn) => (
                    <button
                      key={syn}
                      type="button"
                      onClick={() => runAndClose(() => onReplaceWordWithSynonym(syn))}
                      className="w-full text-left px-2 py-1 rounded-lg hover:bg-[var(--m3-secondary-container)] cursor-pointer font-medium"
                    >
                      {syn}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <MenuRow
              icon={<Volume2 className="w-3.5 h-3.5" />}
              label={t('ctxMenu.readAloud')}
              onClick={() => runAndClose(() => onReadAloudText(state.selectedText || undefined))}
            />
            <MenuRow
              icon={<Languages className="w-3.5 h-3.5" />}
              label={t('ctxMenu.translate')}
              onClick={() => runAndClose(() => onOpenTranslate(state.selectedText || state.wordUnderCursor))}
            />
            <div className="my-1 border-t border-[var(--m3-outline-variant)]" />
            <MenuRow icon={<Link2 className="w-3.5 h-3.5" />} label={t('ctxMenu.link')} shortcut="Ctrl+K" onClick={() => runAndClose(onOpenHyperlink)} />
            <MenuRow
              icon={<MessageSquarePlus className="w-3.5 h-3.5" />}
              label={t('ctxMenu.newComment')}
              onClick={() => runAndClose(onOpenNewComment)}
            />
          </>
        ) : (
          mediaEl && (
            <>
              {/* Media Clipboard & Manipulation */}
              <MenuRow
                icon={<Scissors className="w-3.5 h-3.5" />}
                label={t('ctxMenu.cut')}
                shortcut="Ctrl+X"
                onClick={() => runAndClose(() => onCutMedia(mediaEl))}
              />
              <MenuRow
                icon={<Copy className="w-3.5 h-3.5" />}
                label={t('ctxMenu.copy')}
                shortcut="Ctrl+C"
                onClick={() => runAndClose(() => onCopyMedia(mediaEl))}
              />
              <MenuRow
                icon={<CopyPlus className="w-3.5 h-3.5" />}
                label={t('ctxMenu.duplicate')}
                onClick={() => runAndClose(() => onDuplicateMedia(mediaEl))}
              />
              <MenuRow
                icon={<Trash2 className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />}
                label={t('ctxMenu.deleteMedia')}
                shortcut="Del"
                danger
                onClick={() => runAndClose(() => onDeleteMedia(mediaEl))}
              />

              <div className="my-1 border-t border-[var(--m3-outline-variant)]" />

              <MenuRow
                icon={<Image className="w-3.5 h-3.5" />}
                label={t('ctxMenu.changePicture')}
                onClick={() => runAndClose(() => onChangePicture(mediaEl))}
              />
              <MenuRow
                icon={<ArrowUpToLine className="w-3.5 h-3.5" />}
                label={t('ctxMenu.bringToFront')}
                onClick={() => runAndClose(() => onBringToFront(mediaEl))}
              />
              <MenuRow
                icon={<ArrowDownToLine className="w-3.5 h-3.5" />}
                label={t('ctxMenu.sendToBack')}
                onClick={() => runAndClose(() => onSendToBack(mediaEl))}
              />
              <MenuRow
                icon={<Link2 className="w-3.5 h-3.5" />}
                label={
                  mediaEl.closest('a[href]') || mediaEl.querySelector('a[href]')
                    ? t('ctxMenu.editLink')
                    : t('ctxMenu.link')
                }
                onClick={() => runAndClose(() => onOpenMediaLink(mediaEl))}
              />
              <MenuRow
                icon={<Download className="w-3.5 h-3.5" />}
                label={t('ctxMenu.saveAsPicture')}
                onClick={() => runAndClose(() => onSaveAsPicture(mediaEl))}
              />
              <MenuRow
                icon={<Tag className="w-3.5 h-3.5" />}
                label={t('ctxMenu.insertCaption')}
                onClick={() => runAndClose(() => onInsertCaptionForMedia(mediaEl))}
              />

              {/* Wrap Text submenu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenSubmenu((s) => (s === 'wrap' ? null : 'wrap'))}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Maximize2 className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
                    {t('ctxMenu.wrapText')}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
                </button>
                {openSubmenu === 'wrap' && (
                  <div className="mt-0.5 ml-3 pl-2 border-l-2 border-[var(--m3-outline-variant)] space-y-0.5">
                    {(
                      [
                        { key: 'inline', mode: 'inline' as MediaWrapMode, label: t('media.wrap.inline.label') },
                        { key: 'square-left', mode: 'square' as MediaWrapMode, floatSide: 'left' as const, label: t('mediaLayout.squareLeft') },
                        { key: 'square-right', mode: 'square' as MediaWrapMode, floatSide: 'right' as const, label: t('mediaLayout.squareRight') },
                        { key: 'tight', mode: 'tight' as MediaWrapMode, label: t('media.wrap.tight.label') },
                        { key: 'top-bottom', mode: 'top-bottom' as MediaWrapMode, label: t('media.wrap.top-bottom.label') },
                        { key: 'behind', mode: 'behind' as MediaWrapMode, label: t('media.wrap.behind.label') },
                        { key: 'in-front', mode: 'in-front' as MediaWrapMode, label: t('media.wrap.in-front.label') },
                      ]
                    ).map((opt) => {
                      const active =
                        opt.mode === 'square'
                          ? mediaInfo?.wrapMode === 'square' && mediaInfo?.floatSide === opt.floatSide
                          : mediaInfo?.wrapMode === opt.mode;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() =>
                            runAndClose(() => {
                              switchMediaWrapMode(mediaEl, opt.mode, opt.floatSide);
                              onCommitMediaDom();
                            })
                          }
                          className={`w-full text-left px-2 py-1 rounded-lg cursor-pointer ${
                            active
                              ? 'bg-[var(--m3-secondary-container)] font-semibold'
                              : 'hover:bg-[var(--m3-surface-container-high)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="my-1 border-t border-[var(--m3-outline-variant)]" />
              <MenuRow
                icon={<Type className="w-3.5 h-3.5" />}
                label={t('ctxMenu.viewAltText')}
                onClick={() => runAndClose(() => onOpenAltText(mediaEl))}
              />
              <MenuRow
                icon={<Maximize2 className="w-3.5 h-3.5" />}
                label={t('ctxMenu.sizePosition')}
                onClick={() => runAndClose(() => onOpenSizePosition(mediaEl))}
              />
              <MenuRow
                icon={<Palette className="w-3.5 h-3.5" />}
                label={t('ctxMenu.formatPicture')}
                onClick={() => runAndClose(() => onOpenFormatPicture(mediaEl))}
              />
              <MenuRow
                icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
                label={pick('Koreksi & Crop...', 'Corrections & Crop...')}
                onClick={() => runAndClose(() => onOpenEditPicture(mediaEl))}
              />
            </>
          )
        )}
        </div>
      </div>
    </div>,
    document.body
  );
};

const MenuRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  danger?: boolean;
  onClick: () => void;
}> = ({ icon, label, shortcut, danger, onClick }) => (
  <button
    type="button"
    role="menuitem"
    onClick={onClick}
    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left cursor-pointer ${
      danger
        ? 'text-red-600 dark:text-red-400 hover:bg-red-500/10'
        : 'hover:bg-[var(--m3-surface-container-high)]'
    }`}
  >
    <span className="flex items-center gap-2 min-w-0 truncate">
      <span className={danger ? 'shrink-0' : 'text-[var(--m3-on-surface-variant)] shrink-0'}>{icon}</span>
      <span className="truncate">{label}</span>
    </span>
    {shortcut && (
      <span className="text-[10px] font-mono text-[var(--m3-on-surface-variant)] shrink-0">
        {shortcut}
      </span>
    )}
  </button>
);
