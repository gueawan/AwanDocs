import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bold,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  MessageSquarePlus,
  RemoveFormatting,
  Underline,
} from 'lucide-react';
import type { ActiveFormatState } from './WordRibbon';
import { useI18n } from '../i18n';

interface MiniSelectionToolbarProps {
  enabled: boolean;
  disabled?: boolean;
  currentFontFamily: string;
  currentFontSizePt: number;
  activeFormats: ActiveFormatState;
  onExecCommand: (cmd: string, value?: string) => void;
  onChangeFontFamily: (font: string) => void;
  onChangeFontSize: (pt: number) => void;
  onClearFormatting: () => void;
  onAddComment: (selectedText: string) => void;
}

const MINI_FONTS = [
  'Times New Roman',
  'Calibri',
  'Arial',
  'Georgia',
  'Garamond',
  'Cambria',
  'Inter',
  'Bookman Old Style',
];

const MINI_SIZES = [9, 10, 11, 12, 14, 16, 18, 20, 24, 28];

const QUICK_TEXT_COLORS = [
  { hex: '#000000', labelId: 'Hitam', labelEn: 'Black' },
  { hex: '#0B57D0', labelId: 'Biru', labelEn: 'Blue' },
  { hex: '#C00000', labelId: 'Merah', labelEn: 'Red' },
  { hex: '#146C2E', labelId: 'Hijau', labelEn: 'Green' },
];

const QUICK_HIGHLIGHTS = [
  { hex: '#FFFF00', labelId: 'Kuning', labelEn: 'Yellow' },
  { hex: '#92D050', labelId: 'Hijau Muda', labelEn: 'Light Green' },
  { hex: '#00FFFF', labelId: 'Cyan', labelEn: 'Cyan' },
  { hex: 'transparent', labelId: 'Hapus Sorotan', labelEn: 'No Color' },
];

export const MiniSelectionToolbar: React.FC<MiniSelectionToolbarProps> = React.memo(({
  enabled,
  disabled = false,
  currentFontFamily,
  currentFontSizePt,
  activeFormats,
  onExecCommand,
  onChangeFontFamily,
  onChangeFontSize,
  onClearFormatting,
  onAddComment,
}) => {
  const { t, pick } = useI18n();
  const [state, setState] = useState<{
    visible: boolean;
    top: number;
    left: number;
    selectedText: string;
  }>({ visible: false, top: 0, left: 0, selectedText: '' });

  const [colorPicker, setColorPicker] = useState<'none' | 'text' | 'highlight'>('none');
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const hide = useCallback(() => {
    setState((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    setColorPicker('none');
  }, []);

  const updateFromSelection = useCallback(() => {
    if (!enabled || disabled) {
      hide();
      return;
    }
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      hide();
      return;
    }
    const text = sel.toString().trim();
    if (!text) {
      hide();
      return;
    }

    const anchorEl =
      sel.anchorNode instanceof HTMLElement
        ? sel.anchorNode
        : sel.anchorNode?.parentElement || null;
    if (!anchorEl) {
      hide();
      return;
    }

    // Only show inside editable A4 paper content (never inside inputs, modals, or ribbon)
    const paperSheet = anchorEl.closest('[data-testid="a4-paper-sheet"]');
    const editableHost = anchorEl.closest('[contenteditable="true"]');
    if (!paperSheet || !editableHost) {
      hide();
      return;
    }

    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (rect.width < 2 && rect.height < 2) {
      hide();
      return;
    }

    savedRangeRef.current = range.cloneRange();

    const TOOLBAR_EST_W = Math.min(480, window.innerWidth - 24);
    const TOOLBAR_EST_H = 44;
    const SAFE_PAD = 12;
    const GAP = 10;

    const centerX = rect.left + rect.width / 2;
    let left = centerX - TOOLBAR_EST_W / 2;
    left = Math.max(SAFE_PAD, Math.min(left, window.innerWidth - TOOLBAR_EST_W - SAFE_PAD));

    // Place cleanly ABOVE the selection; flip below only if too close to top chrome
    let top = rect.top - TOOLBAR_EST_H - GAP;
    if (top < 64) {
      top = Math.min(window.innerHeight - TOOLBAR_EST_H - SAFE_PAD, rect.bottom + GAP);
    }

    setState({
      visible: true,
      top: Math.round(top),
      left: Math.round(left),
      selectedText: text.slice(0, 180),
    });
  }, [enabled, disabled, hide]);

  useEffect(() => {
    if (!enabled || disabled) {
      hide();
      return;
    }

    let timer: number | null = null;
    const scheduleUpdate = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = null;
        updateFromSelection();
      }, 60);
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (toolbarRef.current?.contains(e.target as Node)) return;
      scheduleUpdate();
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (toolbarRef.current?.contains(e.target as Node)) return;
      hide();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        hide();
        return;
      }
      if (e.shiftKey || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        scheduleUpdate();
      }
    };

    const handleScroll = () => hide();

    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keyup', handleKeyUp);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleScroll);

    return () => {
      if (timer !== null) window.clearTimeout(timer);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleScroll);
    };
  }, [enabled, disabled, hide, updateFromSelection]);

  const restoreSelection = () => {
    const sel = window.getSelection();
    if (savedRangeRef.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  if (!enabled || !state.visible || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label={t('miniBar.toolbarAria')}
      data-testid="mini-selection-toolbar"
      style={{
        position: 'fixed',
        top: `${state.top}px`,
        left: `${state.left}px`,
      }}
      className="no-print m3-popover-animate z-[68] max-w-[calc(100vw-24px)] rounded-xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl px-1.5 py-1 flex items-center gap-0.5 text-[var(--m3-on-surface)]"
    >
      {/* Font Family */}
      <select
        aria-label={t('miniBar.fontAria')}
        value={MINI_FONTS.includes(currentFontFamily) ? currentFontFamily : MINI_FONTS[0]}
        onChange={(e) => {
          restoreSelection();
          onChangeFontFamily(e.target.value);
        }}
        className="h-7 max-w-[110px] px-1.5 rounded-md bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-[11px] font-semibold text-[var(--m3-on-surface)] cursor-pointer focus:border-[var(--m3-primary)] focus:outline-none"
      >
        {MINI_FONTS.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>

      {/* Font Size */}
      <select
        aria-label={t('miniBar.fontSizeAria')}
        value={MINI_SIZES.includes(currentFontSizePt) ? currentFontSizePt : 12}
        onChange={(e) => {
          restoreSelection();
          onChangeFontSize(Number(e.target.value));
        }}
        className="h-7 w-[48px] px-1 rounded-md bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-[11px] font-mono font-semibold text-[var(--m3-on-surface)] cursor-pointer focus:border-[var(--m3-primary)] focus:outline-none"
      >
        {MINI_SIZES.map((sz) => (
          <option key={sz} value={sz}>
            {sz}
          </option>
        ))}
      </select>

      <span className="h-4 w-px bg-[var(--m3-outline-variant)] mx-0.5 shrink-0" />

      {/* Bold / Italic / Underline */}
      <button
        type="button"
        title={t('ctxMenu.boldTitle')}
        aria-label={t('ctxMenu.bold')}
        aria-pressed={activeFormats.bold}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onExecCommand('bold')}
        className={`m3-tactile h-7 w-7 rounded-md flex items-center justify-center cursor-pointer ${
          activeFormats.bold
            ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
            : 'hover:bg-[var(--m3-surface-container-high)]'
        }`}
      >
        <Bold className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        title={t('ctxMenu.italicTitle')}
        aria-label={t('ctxMenu.italic')}
        aria-pressed={activeFormats.italic}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onExecCommand('italic')}
        className={`m3-tactile h-7 w-7 rounded-md flex items-center justify-center cursor-pointer ${
          activeFormats.italic
            ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
            : 'hover:bg-[var(--m3-surface-container-high)]'
        }`}
      >
        <Italic className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        title={t('ctxMenu.underlineTitle')}
        aria-label={t('ctxMenu.underline')}
        aria-pressed={activeFormats.underline}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onExecCommand('underline')}
        className={`m3-tactile h-7 w-7 rounded-md flex items-center justify-center cursor-pointer ${
          activeFormats.underline
            ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
            : 'hover:bg-[var(--m3-surface-container-high)]'
        }`}
      >
        <Underline className="w-3.5 h-3.5" />
      </button>

      <span className="h-4 w-px bg-[var(--m3-outline-variant)] mx-0.5 shrink-0" />

      {/* Highlight Picker */}
      <div className="relative">
        <button
          type="button"
          title={t('miniBar.highlightTitle')}
          aria-label={t('miniBar.highlightAria')}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setColorPicker((p) => (p === 'highlight' ? 'none' : 'highlight'))}
          className={`m3-tactile h-7 w-7 rounded-md flex items-center justify-center cursor-pointer ${
            colorPicker === 'highlight'
              ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
              : 'hover:bg-[var(--m3-surface-container-high)]'
          }`}
        >
          <Highlighter className="w-3.5 h-3.5" />
        </button>
        {colorPicker === 'highlight' && (
          <div className="absolute left-0 top-full mt-1 p-1.5 rounded-lg bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-lg flex items-center gap-1 z-10">
            {QUICK_HIGHLIGHTS.map((sw) => {
              const swLabel = pick(sw.labelId, sw.labelEn);
              return (
                <button
                  key={sw.hex}
                  type="button"
                  title={swLabel}
                  aria-label={swLabel}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onExecCommand('hiliteColor', sw.hex);
                    setColorPicker('none');
                  }}
                  style={{
                    backgroundColor: sw.hex === 'transparent' ? '#FFFFFF' : sw.hex,
                  }}
                  className="w-5 h-5 rounded border border-[var(--m3-outline-variant)] cursor-pointer flex items-center justify-center text-[9px] font-bold text-slate-700"
                >
                  {sw.hex === 'transparent' ? '×' : ''}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Text Color Picker */}
      <div className="relative">
        <button
          type="button"
          title={t('ctxMenu.textColorAria')}
          aria-label={t('ctxMenu.textColorAria')}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setColorPicker((p) => (p === 'text' ? 'none' : 'text'))}
          className={`m3-tactile h-7 w-7 rounded-md flex flex-col items-center justify-center cursor-pointer ${
            colorPicker === 'text'
              ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
              : 'hover:bg-[var(--m3-surface-container-high)]'
          }`}
        >
          <span className="font-serif font-bold text-xs leading-none">A</span>
          <span className="w-3.5 h-0.5 rounded-full bg-[var(--m3-primary)] mt-0.5" />
        </button>
        {colorPicker === 'text' && (
          <div className="absolute left-0 top-full mt-1 p-1.5 rounded-lg bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-lg flex items-center gap-1 z-10">
            {QUICK_TEXT_COLORS.map((sw) => {
              const swLabel = pick(sw.labelId, sw.labelEn);
              return (
                <button
                  key={sw.hex}
                  type="button"
                  title={swLabel}
                  aria-label={t('miniBar.colorAria', { color: swLabel })}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onExecCommand('foreColor', sw.hex);
                    setColorPicker('none');
                  }}
                  style={{ backgroundColor: sw.hex }}
                  className="w-5 h-5 rounded-full border border-[var(--m3-outline-variant)] cursor-pointer"
                />
              );
            })}
          </div>
        )}
      </div>

      <span className="h-4 w-px bg-[var(--m3-outline-variant)] mx-0.5 shrink-0" />

      {/* Bullet / Numbering */}
      <button
        type="button"
        title={t('ctxMenu.bulletsTitle')}
        aria-label={t('ctxMenu.bulletsAria')}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onExecCommand('insertUnorderedList')}
        className="m3-tactile h-7 w-7 rounded-md flex items-center justify-center hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
      >
        <List className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        title={t('ctxMenu.numberingTitle')}
        aria-label={t('ctxMenu.numberingAria')}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onExecCommand('insertOrderedList')}
        className="m3-tactile h-7 w-7 rounded-md flex items-center justify-center hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
      >
        <ListOrdered className="w-3.5 h-3.5" />
      </button>

      {/* Clear Formatting */}
      <button
        type="button"
        title={t('miniBar.clearFormattingTitle')}
        aria-label={t('miniBar.clearFormattingAria')}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          onClearFormatting();
          hide();
        }}
        className="m3-tactile h-7 w-7 rounded-md flex items-center justify-center hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
      >
        <RemoveFormatting className="w-3.5 h-3.5" />
      </button>

      <span className="h-4 w-px bg-[var(--m3-outline-variant)] mx-0.5 shrink-0" />

      {/* Add Comment */}
      <button
        type="button"
        title={t('miniBar.addCommentTitle')}
        aria-label={t('miniBar.addCommentAria')}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          onAddComment(state.selectedText);
          hide();
        }}
        className="m3-tactile h-7 px-2 rounded-md flex items-center gap-1 text-[11px] font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] cursor-pointer"
      >
        <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">{t('miniBar.comment')}</span>
      </button>
    </div>,
    document.body
  );
});

MiniSelectionToolbar.displayName = 'MiniSelectionToolbar';
