import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Eraser,
  Italic,
  Link2,
  Palette,
  Strikethrough,
  Subscript,
  Superscript,
  Trash2,
  Underline,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import { sanitizeFootnoteHtml } from '../../utils/richFootnoteAndBookmark';

interface RichFootnoteModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  footnoteId: string;
  initialHtml: string;
  onClose: () => void;
  onSave: (footnoteId: string, richHtml: string, mode: 'create' | 'edit') => void;
  onDelete?: (footnoteId: string) => void;
}

const FOOTNOTE_FONT_SIZES = ['8pt', '9pt', '10pt', '11pt', '12pt', '14pt'];
const FOOTNOTE_FONTS = [
  { label: 'Default', value: '' },
  { label: 'Times New Roman', value: 'Times New Roman' },
  { label: 'Calibri', value: 'Calibri' },
  { label: 'Arial', value: 'Arial' },
  { label: 'Georgia', value: 'Georgia' },
  { label: 'Cambria', value: 'Cambria' },
];
const FOOTNOTE_COLORS = ['#000000', '#1D4ED8', '#B91C1C', '#15803D', '#475569'];

export const RichFootnoteModal: React.FC<RichFootnoteModalProps> = ({
  open,
  mode,
  footnoteId,
  initialHtml,
  onClose,
  onSave,
  onDelete,
}) => {
  const { t } = useI18n();
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [fontSize, setFontSize] = useState('10pt');
  const [fontFamily, setFontFamily] = useState('');
  const [textColor, setTextColor] = useState('#000000');
  const [linkBarOpen, setLinkBarOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [error, setError] = useState('');
  const savedRangeRef = useRef<Range | null>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setLinkBarOpen(false);
    setLinkUrl('https://');
    setFontSize('10pt');
    setFontFamily('');
    setTextColor('#000000');
    const raf = window.requestAnimationFrame(() => {
      if (editorRef.current) {
        editorRef.current.innerHTML = sanitizeFootnoteHtml(initialHtml);
        editorRef.current.focus();
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open, initialHtml, footnoteId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const execCmd = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    setError('');
  };

  const applyInlineStyleToSelection = (cssProp: 'fontSize' | 'fontFamily' | 'color', value: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) return;

    if (cssProp === 'color') {
      document.execCommand('foreColor', false, value);
      return;
    }

    if (range.collapsed) return;
    const span = document.createElement('span');
    if (cssProp === 'fontSize') span.style.fontSize = value;
    else if (cssProp === 'fontFamily' && value) span.style.fontFamily = `'${value}'`;
    try {
      const frag = range.extractContents();
      span.appendChild(frag);
      range.insertNode(span);
      const nextRange = document.createRange();
      nextRange.selectNodeContents(span);
      sel.removeAllRanges();
      sel.addRange(nextRange);
    } catch {
      // Fall back to execCommand when selection spans block boundaries
      if (cssProp === 'fontFamily' && value) {
        document.execCommand('fontName', false, value);
      }
    }
  };

  const handleOpenLinkBar = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    } else {
      savedRangeRef.current = null;
    }
    setLinkBarOpen((v) => !v);
  };

  const handleApplyLink = () => {
    const raw = linkUrl.trim();
    if (!raw || raw === 'https://') return;
    const normalized = /^https?:\/\/|^mailto:/i.test(raw) ? raw : `https://${raw}`;
    editorRef.current?.focus();
    const sel = window.getSelection();
    if (savedRangeRef.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
    const selectedText = sel?.toString().trim() || '';
    if (selectedText) {
      document.execCommand('createLink', false, normalized);
    } else {
      const safeHref = normalized.replace(/"/g, '&quot;');
      document.execCommand(
        'insertHTML',
        false,
        `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${safeHref}</a>`
      );
    }
    savedRangeRef.current = null;
    setLinkBarOpen(false);
    setLinkUrl('https://');
  };

  const handleClearFormat = () => {
    editorRef.current?.focus();
    document.execCommand('removeFormat');
    document.execCommand('unlink');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawHtml = editorRef.current?.innerHTML || '';
    const cleaned = sanitizeFootnoteHtml(rawHtml).trim();
    const plain = (editorRef.current?.textContent || '').trim();
    if (!plain) {
      setError(t('footnoteModal.emptyError'));
      return;
    }
    onSave(footnoteId, cleaned, mode);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'create' ? t('footnoteModal.createTitle') : t('footnoteModal.editTitle', { id: footnoteId })}
        className="w-full max-w-xl rounded-3xl bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="px-5 py-4 border-b border-[var(--m3-outline-variant)] flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--m3-on-surface)] flex items-center gap-2">
              <span className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-lg bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] text-xs font-bold">
                {footnoteId}
              </span>
              {mode === 'create'
                ? t('footnoteModal.createTitle')
                : t('footnoteModal.editTitle', { id: footnoteId })}
            </h2>
            <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
              {t('footnoteModal.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('modal.common.close')}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {/* Rich Formatting Mini-Toolbar */}
          <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)]">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execCmd('bold')}
              title={t('footnoteModal.bold')}
              className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] cursor-pointer"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execCmd('italic')}
              title={t('footnoteModal.italic')}
              className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] cursor-pointer"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execCmd('underline')}
              title={t('footnoteModal.underline')}
              className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] cursor-pointer"
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execCmd('strikeThrough')}
              title={t('footnoteModal.strike')}
              className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] cursor-pointer"
            >
              <Strikethrough className="w-3.5 h-3.5" />
            </button>

            <span className="w-px h-4 bg-[var(--m3-outline-variant)] mx-0.5" />

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execCmd('superscript')}
              title={t('footnoteModal.superscript')}
              className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] cursor-pointer"
            >
              <Superscript className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execCmd('subscript')}
              title={t('footnoteModal.subscript')}
              className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] cursor-pointer"
            >
              <Subscript className="w-3.5 h-3.5" />
            </button>

            <span className="w-px h-4 bg-[var(--m3-outline-variant)] mx-0.5" />

            <select
              aria-label={t('footnoteModal.fontFamily')}
              value={fontFamily}
              onChange={(e) => {
                setFontFamily(e.target.value);
                if (e.target.value) applyInlineStyleToSelection('fontFamily', e.target.value);
              }}
              className="h-7 px-2 rounded-lg text-[11px] font-medium bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-[var(--m3-on-surface)] focus:outline-none cursor-pointer"
            >
              {FOOTNOTE_FONTS.map((f) => (
                <option key={f.label} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>

            <select
              aria-label={t('footnoteModal.fontSize')}
              value={fontSize}
              onChange={(e) => {
                setFontSize(e.target.value);
                applyInlineStyleToSelection('fontSize', e.target.value);
              }}
              className="h-7 px-1.5 rounded-lg text-[11px] font-medium bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-[var(--m3-on-surface)] focus:outline-none cursor-pointer"
            >
              {FOOTNOTE_FONT_SIZES.map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>

            <span className="w-px h-4 bg-[var(--m3-outline-variant)] mx-0.5" />

            <div className="flex items-center gap-1 px-1" title={t('footnoteModal.textColor')}>
              <Palette className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
              {FOOTNOTE_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setTextColor(hex);
                    applyInlineStyleToSelection('color', hex);
                  }}
                  aria-label={hex}
                  className={`w-4 h-4 rounded-full border cursor-pointer ${
                    textColor === hex ? 'ring-2 ring-[var(--m3-primary)] border-white' : 'border-black/20'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>

            <span className="w-px h-4 bg-[var(--m3-outline-variant)] mx-0.5" />

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleOpenLinkBar}
              title={t('footnoteModal.insertLink')}
              className={`h-7 w-7 rounded-lg flex items-center justify-center cursor-pointer ${
                linkBarOpen
                  ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                  : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)]'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleClearFormat}
              title={t('footnoteModal.clearFormat')}
              className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Inline Quick Link Bar */}
          {linkBarOpen && (
            <div className="flex items-center gap-2 p-2 rounded-xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]">
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleApplyLink();
                  }
                }}
                placeholder="https://example.com"
                className="flex-1 h-8 px-2.5 rounded-lg text-xs bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] text-[var(--m3-on-surface)] focus:outline-none focus:border-[var(--m3-primary)]"
              />
              <button
                type="button"
                onClick={handleApplyLink}
                className="h-8 px-3 rounded-lg bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
              >
                {t('footnoteModal.applyLink')}
              </button>
            </div>
          )}

          {/* Rich Content Editable Surface */}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            data-testid="rich-footnote-editor"
            aria-label={t('footnoteModal.editorLabel')}
            onInput={() => setError('')}
            className="min-h-[120px] max-h-[260px] overflow-y-auto rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--m3-on-surface)] focus:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/30 [&_a]:text-[var(--m3-primary)] [&_a]:underline [&_p]:mb-1.5"
          />

          <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
            {t('footnoteModal.hint')}
          </p>

          {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
        </div>

        <div className="px-5 py-3.5 border-t border-[var(--m3-outline-variant)] flex items-center justify-between gap-2 bg-[var(--m3-surface-container-low)]">
          <div>
            {mode === 'edit' && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(footnoteId);
                  onClose();
                }}
                className="m3-tactile h-9 px-3.5 rounded-full text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('footnoteModal.delete')}
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
            >
              {t('modal.common.cancel')}
            </button>
            <button
              type="submit"
              className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
            >
              {mode === 'create' ? t('footnoteModal.insertBtn') : t('footnoteModal.saveBtn')}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
