import React, { useEffect, useMemo, useState } from 'react';
import {
  AlignJustify,
  ArrowDown,
  ArrowUp,
  BookA,
  BookOpen,
  Boxes,
  CheckCircle2,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  FlipHorizontal2,
  FlipVertical2,
  GraduationCap,
  HelpCircle,
  Image as ImageIcon,
  Info,
  Languages,
  Layers,
  Mail,
  Maximize2,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import { useGitHubRelease } from '../../utils/releaseService';
import {
  AwanDocument,
  BibliographyItem,
  DocMetadata,
  GlossaryEntry,
  PageSetupConfig,
} from '../../types/document';
import { WORD_FONT_OPTIONS } from '../../utils/documentLogic';
import { SYNONYM_DICTIONARY, lookupSynonyms } from '../EditorContextMenu';
import { ColorPickerTrigger } from '../ColorPickerPopover';
import {
  applyMediaGeometry,
  cmToPx,
  MediaWrapMode,
  PICTURE_STYLE_OPTIONS,
  PictureStyleId,
  pxToCm,
  readMediaState,
  WRAP_MODE_OPTIONS,
} from '../InteractiveMediaOverlay';
import { RIBBON_FONT_SIZES } from '../WordRibbon';

/* Shared Solid M3 Dialog Shell */
interface DesktopDialogProps {
  open: boolean;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  maxWidthClass?: string;
  onClose: () => void;
  onSubmit?: (e: React.FormEvent) => void;
  footer: React.ReactNode;
  children: React.ReactNode;
}

const DesktopDialog: React.FC<DesktopDialogProps> = ({
  open,
  title,
  subtitle,
  icon,
  maxWidthClass = 'max-w-lg',
  onClose,
  onSubmit,
  footer,
  children,
}) => {
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const inner = (
    <>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
      <div className="shrink-0 px-5 py-3.5 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-end gap-2">
        {footer}
      </div>
    </>
  );

  return (
    <div
      className="no-print m3-backdrop-animate fixed inset-0 z-[60] p-3 sm:p-4 flex items-center justify-center bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`m3-modal-animate w-full ${maxWidthClass} max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl text-[var(--m3-on-surface)] font-sans`}
      >
        <div className="shrink-0 px-5 py-4 bg-[var(--m3-surface-container)] flex items-start justify-between gap-4 border-b border-[var(--m3-outline-variant)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-2xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center shrink-0">
              {icon}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-[var(--m3-on-surface)]">{title}</h3>
              {subtitle && <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('builders.closeModal', { title })}
            className="m3-tactile h-9 w-9 sm:h-8 sm:w-8 shrink-0 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {onSubmit ? (
          <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            {inner}
          </form>
        ) : (
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">{inner}</div>
        )}
      </div>
    </div>
  );
};

/* 1. Font Detail Modal */
export interface FontDetailConfig {
  fontFamily: string;
  fontSizePt: number;
  color: string;
  bold: boolean;
  italic: boolean;
  underlineStyle: 'none' | 'solid' | 'double' | 'dashed';
  textEffect: 'none' | 'outline' | 'shadow' | 'glow';
  allCaps: boolean;
}

export const FontDetailModal: React.FC<{
  open: boolean;
  initialFont: string;
  initialSizePt: number;
  onClose: () => void;
  onApply: (cfg: FontDetailConfig) => void;
}> = ({ open, initialFont, initialSizePt, onClose, onApply }) => {
  const { t } = useI18n();
  const [fontFamily, setFontFamily] = useState(initialFont);
  const [fontSizePt, setFontSizePt] = useState(initialSizePt);
  const [color, setColor] = useState('#000000');
  const [bold, setBold] = useState(false);
  const [italic, setItalic] = useState(false);
  const [underlineStyle, setUnderlineStyle] = useState<FontDetailConfig['underlineStyle']>('none');
  const [textEffect, setTextEffect] = useState<FontDetailConfig['textEffect']>('none');
  const [allCaps, setAllCaps] = useState(false);

  useEffect(() => {
    if (open) {
      setFontFamily(initialFont);
      setFontSizePt(initialSizePt);
    }
  }, [open, initialFont, initialSizePt]);

  return (
    <DesktopDialog
      open={open}
      title={t('fontModal.title')}
      subtitle={t('fontModal.subtitle')}
      icon={<Type className="w-5 h-5" />}
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        onApply({ fontFamily, fontSizePt, color, bold, italic, underlineStyle, textEffect, allCaps });
        onClose();
      }}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
          >
            {t('fontModal.apply')}
          </button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 flex flex-col gap-1">
            <label htmlFor="fd-family" className="font-semibold text-[var(--m3-on-surface-variant)]">
              {t('fontModal.fontFamily')}
            </label>
            <select
              id="fd-family"
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value)}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2.5 text-xs"
            >
              {WORD_FONT_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="fd-size" className="font-semibold text-[var(--m3-on-surface-variant)]">
              {t('fontModal.sizePt')}
            </label>
            <select
              id="fd-size"
              value={fontSizePt}
              onChange={(e) => setFontSizePt(Number(e.target.value))}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2.5 text-xs font-mono"
            >
              {RIBBON_FONT_SIZES.map((pt) => (
                <option key={pt} value={pt}>
                  {pt} pt
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="flex flex-col gap-1">
            <span className="font-semibold text-[var(--m3-on-surface-variant)]">
              {t('fontModal.textColor')}
            </span>
            <ColorPickerTrigger
              value={color}
              onSelectColor={(c) => setColor(c)}
              resetMode="automatic"
              resetValue="#000000"
              zIndexClass="z-[90]"
              label={color.toUpperCase()}
              title={t('fontModal.textColor')}
              ariaLabel={t('fontModal.textColor')}
              className="h-9 w-full justify-between rounded-xl"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="fd-ul" className="font-semibold text-[var(--m3-on-surface-variant)]">
              {t('fontModal.underline')}
            </label>
            <select
              id="fd-ul"
              value={underlineStyle}
              onChange={(e) => setUnderlineStyle(e.target.value as FontDetailConfig['underlineStyle'])}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2 text-xs"
            >
              <option value="none">{t('fontModal.underlineNone')}</option>
              <option value="solid">{t('fontModal.underlineSolid')}</option>
              <option value="double">{t('fontModal.underlineDouble')}</option>
              <option value="dashed">{t('fontModal.underlineDashed')}</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="fd-eff" className="font-semibold text-[var(--m3-on-surface-variant)]">
              {t('fontModal.textEffect')}
            </label>
            <select
              id="fd-eff"
              value={textEffect}
              onChange={(e) => setTextEffect(e.target.value as FontDetailConfig['textEffect'])}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2 text-xs"
            >
              <option value="none">{t('fontModal.effectNone')}</option>
              <option value="outline">{t('fontModal.effectOutline')}</option>
              <option value="shadow">{t('fontModal.effectShadow')}</option>
              <option value="glow">{t('fontModal.effectGlow')}</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={bold} onChange={(e) => setBold(e.target.checked)} /> {t('fontModal.bold')}
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={italic} onChange={(e) => setItalic(e.target.checked)} /> {t('fontModal.italic')}
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={allCaps} onChange={(e) => setAllCaps(e.target.checked)} /> {t('fontModal.allCaps')}
          </label>
        </div>

        <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-white text-black p-4 text-center">
          <span
            style={{
              fontFamily,
              fontSize: `${Math.min(28, fontSizePt)}pt`,
              color,
              fontWeight: bold ? 700 : 400,
              fontStyle: italic ? 'italic' : 'normal',
              textDecoration: underlineStyle === 'none' ? 'none' : `underline ${underlineStyle}`,
              textTransform: allCaps ? 'uppercase' : 'none',
              textShadow:
                textEffect === 'shadow'
                  ? '2px 2px 3px rgba(15,23,42,0.3)'
                  : textEffect === 'glow'
                    ? '0 0 8px rgba(11,87,208,0.55)'
                    : undefined,
              WebkitTextStroke: textEffect === 'outline' ? '0.8px #0B57D0' : undefined,
            }}
          >
            {t('fontModal.previewSample')}
          </span>
        </div>
      </div>
    </DesktopDialog>
  );
};

/* 2. Paragraph Detail Modal */
export const ParagraphDetailModal: React.FC<{
  open: boolean;
  pageSetup: PageSetupConfig;
  onClose: () => void;
  onApply: (patch: {
    align: 'left' | 'center' | 'right' | 'justify';
    indentLeftCm: number;
    indentRightCm: number;
    firstLineCm: number;
    beforePt: number;
    afterPt: number;
    lineSpacing: number;
  }) => void;
}> = ({ open, pageSetup, onClose, onApply }) => {
  const { t } = useI18n();
  const [align, setAlign] = useState<'left' | 'center' | 'right' | 'justify'>('justify');
  const [indentLeftCm, setIndentLeftCm] = useState(pageSetup.paragraphIndentLeftCm ?? 0);
  const [indentRightCm, setIndentRightCm] = useState(pageSetup.paragraphIndentRightCm ?? 0);
  const [firstLineCm, setFirstLineCm] = useState(1.27);
  const [beforePt, setBeforePt] = useState(pageSetup.paragraphSpacingBeforePt ?? 0);
  const [afterPt, setAfterPt] = useState(pageSetup.paragraphSpacingAfterPt ?? 6);
  const [lineSpacing, setLineSpacing] = useState(pageSetup.defaultLineSpacing ?? 1.5);

  useEffect(() => {
    if (open) {
      setIndentLeftCm(pageSetup.paragraphIndentLeftCm ?? 0);
      setIndentRightCm(pageSetup.paragraphIndentRightCm ?? 0);
      setBeforePt(pageSetup.paragraphSpacingBeforePt ?? 0);
      setAfterPt(pageSetup.paragraphSpacingAfterPt ?? 6);
      setLineSpacing(pageSetup.defaultLineSpacing ?? 1.5);
    }
  }, [open, pageSetup]);

  return (
    <DesktopDialog
      open={open}
      title={t('paraModal.title')}
      subtitle={t('paraModal.subtitle')}
      icon={<AlignJustify className="w-5 h-5" />}
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        onApply({ align, indentLeftCm, indentRightCm, firstLineCm, beforePt, afterPt, lineSpacing });
        onClose();
      }}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
          >
            {t('paraModal.apply')}
          </button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="flex flex-col gap-1">
          <span className="font-semibold text-[var(--m3-on-surface-variant)]">{t('paraModal.alignment')}</span>
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                ['left', t('paraModal.alignLeft')],
                ['center', t('paraModal.alignCenter')],
                ['right', t('paraModal.alignRight')],
                ['justify', t('paraModal.alignJustify')],
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setAlign(id)}
                className={`m3-tactile h-9 rounded-xl border font-semibold cursor-pointer ${
                  align === id
                    ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                    : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-[var(--m3-on-surface-variant)]">{t('paraModal.indentLeft')}</span>
            <input
              type="number"
              step="0.1"
              min="0"
              max="6"
              value={indentLeftCm}
              onChange={(e) => setIndentLeftCm(Number(e.target.value) || 0)}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2.5 font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-[var(--m3-on-surface-variant)]">{t('paraModal.indentRight')}</span>
            <input
              type="number"
              step="0.1"
              min="0"
              max="6"
              value={indentRightCm}
              onChange={(e) => setIndentRightCm(Number(e.target.value) || 0)}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2.5 font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-[var(--m3-on-surface-variant)]">{t('paraModal.firstLine')}</span>
            <input
              type="number"
              step="0.1"
              min="0"
              max="4"
              value={firstLineCm}
              onChange={(e) => setFirstLineCm(Number(e.target.value) || 0)}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2.5 font-mono"
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-[var(--m3-on-surface-variant)]">{t('paraModal.spaceBefore')}</span>
            <input
              type="number"
              step="2"
              min="0"
              max="48"
              value={beforePt}
              onChange={(e) => setBeforePt(Number(e.target.value) || 0)}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2.5 font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-[var(--m3-on-surface-variant)]">{t('paraModal.spaceAfter')}</span>
            <input
              type="number"
              step="2"
              min="0"
              max="48"
              value={afterPt}
              onChange={(e) => setAfterPt(Number(e.target.value) || 0)}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2.5 font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-[var(--m3-on-surface-variant)]">{t('paraModal.lineSpacing')}</span>
            <select
              value={lineSpacing}
              onChange={(e) => setLineSpacing(Number(e.target.value))}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2 font-mono"
            >
              <option value={1.0}>{t('paraModal.lsSingle')}</option>
              <option value={1.15}>{t('paraModal.lsCompact')}</option>
              <option value={1.5}>{t('paraModal.lsThesis')}</option>
              <option value={2.0}>{t('paraModal.lsDouble')}</option>
            </select>
          </label>
        </div>
      </div>
    </DesktopDialog>
  );
};

/* 3. Edit Picture Modal (Brightness, Contrast, Rotate, Flip) */
export const EditPictureModal: React.FC<{
  open: boolean;
  targetEl: HTMLElement | null;
  onClose: () => void;
  onCommit: () => void;
}> = ({ open, targetEl, onClose, onCommit }) => {
  const { t } = useI18n();
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  useEffect(() => {
    if (open && targetEl) {
      const s = readMediaState(targetEl);
      setBrightness(s.brightness);
      setContrast(s.contrast);
      setRotation(s.rotation);
      setFlipH(s.flipH);
      setFlipV(s.flipV);
    }
  }, [open, targetEl]);

  return (
    <DesktopDialog
      open={open}
      title={t('editPic.title')}
      subtitle={t('editPic.subtitle')}
      icon={<SlidersHorizontal className="w-5 h-5" />}
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        if (targetEl) {
          applyMediaGeometry(targetEl, { brightness, contrast, rotation, flipH, flipV });
          onCommit();
        }
        onClose();
      }}
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              setBrightness(100);
              setContrast(100);
              setRotation(0);
              setFlipH(false);
              setFlipV(false);
            }}
            className="m3-tactile mr-auto h-9 px-4 rounded-full border border-[var(--m3-outline-variant)] text-xs font-semibold cursor-pointer"
          >
            {t('editPic.resetOriginal')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] cursor-pointer"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
          >
            {t('common.apply')}
          </button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <label className="block space-y-1">
          <div className="flex justify-between font-semibold">
            <span>{t('editPic.brightness')}</span>
            <span className="font-mono">{brightness}%</span>
          </div>
          <input
            type="range"
            min={40}
            max={180}
            value={brightness}
            onChange={(e) => setBrightness(Number(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="block space-y-1">
          <div className="flex justify-between font-semibold">
            <span>{t('editPic.contrast')}</span>
            <span className="font-mono">{contrast}%</span>
          </div>
          <input
            type="range"
            min={40}
            max={180}
            value={contrast}
            onChange={(e) => setContrast(Number(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="block space-y-1">
          <div className="flex justify-between font-semibold">
            <span>{t('editPic.rotation')}</span>
            <span className="font-mono">{rotation}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={359}
            value={rotation}
            onChange={(e) => setRotation(Number(e.target.value))}
            className="w-full"
          />
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFlipH((v) => !v)}
            className={`m3-tactile flex-1 h-9 rounded-xl border font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              flipH ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)]' : 'border-[var(--m3-outline-variant)]'
            }`}
          >
            <FlipHorizontal2 className="w-4 h-4" /> {t('editPic.flipH')}
          </button>
          <button
            type="button"
            onClick={() => setFlipV((v) => !v)}
            className={`m3-tactile flex-1 h-9 rounded-xl border font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              flipV ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)]' : 'border-[var(--m3-outline-variant)]'
            }`}
          >
            <FlipVertical2 className="w-4 h-4" /> {t('editPic.flipV')}
          </button>
        </div>
      </div>
    </DesktopDialog>
  );
};

/* 4. Size and Position Modal */
export const SizePositionModal: React.FC<{
  open: boolean;
  targetEl: HTMLElement | null;
  onClose: () => void;
  onCommit: () => void;
}> = ({ open, targetEl, onClose, onCommit }) => {
  const { t, pick } = useI18n();
  const [widthCm, setWidthCm] = useState(10);
  const [heightCm, setHeightCm] = useState(6);
  const [lockAspect, setLockAspect] = useState(true);
  const [rotation, setRotation] = useState(0);
  const [xCm, setXCm] = useState(0);
  const [yCm, setYCm] = useState(0);
  const [wrapMode, setWrapMode] = useState<MediaWrapMode>('inline');
  const [aspectRatio, setAspectRatio] = useState(1.6);

  const wrapModeLabel = (id: MediaWrapMode, fallback: string) => {
    switch (id) {
      case 'inline':
        return 'In Line with Text';
      case 'square':
        return pick('Square (Persegi)', 'Square');
      case 'tight':
        return pick('Tight (Rapat)', 'Tight');
      case 'top-bottom':
        return 'Top and Bottom';
      case 'behind':
        return 'Behind Text';
      case 'in-front':
        return 'In Front of Text';
      default:
        return fallback;
    }
  };

  useEffect(() => {
    if (open && targetEl) {
      const s = readMediaState(targetEl);
      const w = pxToCm(s.widthPx);
      const h = pxToCm(s.heightPx);
      setWidthCm(w);
      setHeightCm(h);
      setAspectRatio(w / Math.max(0.5, h));
      setRotation(s.rotation);
      setXCm(pxToCm(s.xPx));
      setYCm(pxToCm(s.yPx));
      setWrapMode(s.wrapMode);
    }
  }, [open, targetEl]);

  return (
    <DesktopDialog
      open={open}
      title={t('sizePos.title')}
      subtitle={t('sizePos.subtitle')}
      icon={<Maximize2 className="w-5 h-5" />}
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        if (targetEl) {
          applyMediaGeometry(targetEl, {
            widthPx: cmToPx(widthCm),
            heightPx: lockAspect ? undefined : cmToPx(heightCm),
            rotation,
            xPx: cmToPx(xCm),
            yPx: cmToPx(yCm),
            wrapMode,
          });
          onCommit();
        }
        onClose();
      }}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] cursor-pointer"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
          >
            {t('sizePos.apply')}
          </button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-semibold">{t('sizePos.width')}</span>
            <input
              type="number"
              step="0.1"
              min="1.5"
              max="18"
              value={widthCm}
              onChange={(e) => {
                const nw = Number(e.target.value) || 2;
                setWidthCm(nw);
                if (lockAspect) setHeightCm(Math.round((nw / aspectRatio) * 10) / 10);
              }}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2.5 font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-semibold">{t('sizePos.height')}</span>
            <input
              type="number"
              step="0.1"
              min="1"
              max="24"
              value={heightCm}
              onChange={(e) => {
                const nh = Number(e.target.value) || 2;
                setHeightCm(nh);
                if (lockAspect) setWidthCm(Math.round(nh * aspectRatio * 10) / 10);
              }}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2.5 font-mono"
            />
          </label>
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={lockAspect} onChange={(e) => setLockAspect(e.target.checked)} />
          {t('sizePos.lockAspect')}
        </label>

        <div className="grid grid-cols-3 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-semibold">{t('sizePos.rotation')}</span>
            <input
              type="number"
              min="0"
              max="359"
              value={rotation}
              onChange={(e) => setRotation(Number(e.target.value) || 0)}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2.5 font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-semibold">{t('sizePos.posX')}</span>
            <input
              type="number"
              step="0.2"
              min="0"
              max="18"
              value={xCm}
              onChange={(e) => setXCm(Number(e.target.value) || 0)}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2.5 font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-semibold">{t('sizePos.posY')}</span>
            <input
              type="number"
              step="0.2"
              min="0"
              max="26"
              value={yCm}
              onChange={(e) => setYCm(Number(e.target.value) || 0)}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2.5 font-mono"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-semibold">{t('sizePos.wrapMode')}</span>
          <select
            value={wrapMode}
            onChange={(e) => setWrapMode(e.target.value as MediaWrapMode)}
            className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2.5"
          >
            {WRAP_MODE_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {wrapModeLabel(o.id, o.label)}
              </option>
            ))}
          </select>
        </label>
      </div>
    </DesktopDialog>
  );
};

/* 5. Alt Text Modal */
export const AltTextModal: React.FC<{
  open: boolean;
  targetEl: HTMLElement | null;
  onClose: () => void;
  onCommit: () => void;
}> = ({ open, targetEl, onClose, onCommit }) => {
  const { t } = useI18n();
  const [altText, setAltText] = useState('');

  useEffect(() => {
    if (open && targetEl) {
      setAltText(readMediaState(targetEl).altText);
    }
  }, [open, targetEl]);

  return (
    <DesktopDialog
      open={open}
      title={t('altText.title')}
      subtitle={t('altText.subtitle')}
      icon={<ImageIcon className="w-5 h-5" />}
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        if (targetEl) {
          applyMediaGeometry(targetEl, { altText: altText.trim() });
          onCommit();
        }
        onClose();
      }}
      footer={
        <>
          <button type="button" onClick={onClose} className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold cursor-pointer">
            {t('common.cancel')}
          </button>
          <button type="submit" className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer">
            {t('altText.save')}
          </button>
        </>
      }
    >
      <textarea
        rows={4}
        value={altText}
        onChange={(e) => setAltText(e.target.value)}
        placeholder={t('altText.placeholder')}
        className="w-full rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] p-3 text-xs"
      />
    </DesktopDialog>
  );
};

/* 6. Docked Format Picture Side Panel */
export const FormatPicturePanel: React.FC<{
  open: boolean;
  targetEl: HTMLElement | null;
  onClose: () => void;
  onCommit: () => void;
}> = ({ open, targetEl, onClose, onCommit }) => {
  const { t, pick } = useI18n();
  const [picStyle, setPicStyle] = useState<PictureStyleId>('none');
  const [borderStyle, setBorderStyle] = useState<'none' | 'solid' | 'double' | 'dashed'>('none');
  const [borderWidthPx, setBorderWidthPx] = useState(2);
  const [borderColor, setBorderColor] = useState('#0F172A');
  const [shadow, setShadow] = useState(false);
  const [opacity, setOpacity] = useState(100);

  const picStyleLabel = (id: PictureStyleId, fallback: string) => {
    switch (id) {
      case 'none':
        return pick('Asli', 'Original');
      case 'sharp':
        return pick('Bingkai Tajam', 'Sharp Frame');
      case 'rounded':
        return pick('Sudut Membulat', 'Rounded Corners');
      case 'circle':
        return pick('Lingkaran / Oval', 'Circle / Oval');
      case 'soft-shadow':
        return pick('Bayangan Lembut', 'Soft Shadow');
      case 'polaroid':
        return pick('Bingkai Polaroid', 'Polaroid Frame');
      case 'double-border':
        return pick('Garis Ganda', 'Double Border');
      default:
        return fallback;
    }
  };

  useEffect(() => {
    if (open && targetEl) {
      const s = readMediaState(targetEl);
      setPicStyle(s.picStyle);
      setOpacity(s.opacity);
    }
  }, [open, targetEl]);

  if (!open) return null;

  return (
    <aside
      aria-label={t('formatPic.panelAria')}
      className="no-print m3-slide-in-right fixed right-3 top-28 bottom-12 w-72 z-30 rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-2xl flex flex-col overflow-hidden font-sans text-xs text-[var(--m3-on-surface)]"
    >
      <div className="shrink-0 px-4 py-3 bg-[var(--m3-surface-container)] border-b border-[var(--m3-outline-variant)] flex items-center justify-between">
        <span className="font-bold flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[var(--m3-primary)]" /> {t('formatPic.title')}
        </span>
        <button type="button" onClick={onClose} aria-label={t('formatPic.closeAria')} className="h-7 w-7 rounded-full hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4">
        {!targetEl ? (
          <p className="text-[var(--m3-on-surface-variant)]">{t('formatPic.emptyHint')}</p>
        ) : (
          <>
            <div className="space-y-1.5">
              <div className="font-semibold text-[var(--m3-on-surface-variant)]">{t('formatPic.stylesHeading')}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {PICTURE_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setPicStyle(opt.id);
                      applyMediaGeometry(targetEl, { picStyle: opt.id });
                      onCommit();
                    }}
                    className={`m3-tactile px-2 py-1.5 rounded-xl border text-left text-[11px] font-medium cursor-pointer ${
                      picStyle === opt.id
                        ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)]'
                        : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]'
                    }`}
                  >
                    {picStyleLabel(opt.id, opt.label)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--m3-outline-variant)] pt-3">
              <div className="font-semibold text-[var(--m3-on-surface-variant)]">{t('formatPic.borderHeading')}</div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={borderStyle}
                  onChange={(e) => {
                    const bs = e.target.value as 'none' | 'solid' | 'double' | 'dashed';
                    setBorderStyle(bs);
                    applyMediaGeometry(targetEl, { borderStyle: bs, borderWidthPx, borderColor });
                    onCommit();
                  }}
                  className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2"
                >
                  <option value="none">{t('formatPic.borderNone')}</option>
                  <option value="solid">{t('formatPic.borderSolid')}</option>
                  <option value="double">{t('formatPic.borderDouble')}</option>
                  <option value="dashed">{t('formatPic.borderDashed')}</option>
                </select>
                <ColorPickerTrigger
                  value={borderColor}
                  onSelectColor={(c) => {
                    setBorderColor(c);
                    applyMediaGeometry(targetEl, {
                      borderStyle: borderStyle === 'none' ? 'solid' : borderStyle,
                      borderWidthPx,
                      borderColor: c,
                    });
                    onCommit();
                  }}
                  resetMode="automatic"
                  resetValue="#0F172A"
                  placement="bottom-right"
                  zIndexClass="z-[90]"
                  label={borderColor.toUpperCase()}
                  title={t('formatPic.borderHeading')}
                  ariaLabel={t('formatPic.borderHeading')}
                  className="h-8 w-full justify-between"
                />
              </div>
              <label className="flex items-center justify-between gap-2">
                <span>{t('formatPic.thickness', { px: borderWidthPx })}</span>
                <input
                  type="range"
                  min={1}
                  max={8}
                  value={borderWidthPx}
                  onChange={(e) => {
                    const w = Number(e.target.value);
                    setBorderWidthPx(w);
                    applyMediaGeometry(targetEl, { borderStyle: borderStyle === 'none' ? 'solid' : borderStyle, borderWidthPx: w, borderColor });
                    onCommit();
                  }}
                  className="w-28"
                />
              </label>
            </div>

            <div className="space-y-2 border-t border-[var(--m3-outline-variant)] pt-3">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-semibold">{t('formatPic.shadow')}</span>
                <input
                  type="checkbox"
                  checked={shadow}
                  onChange={(e) => {
                    setShadow(e.target.checked);
                    applyMediaGeometry(targetEl, { shadow: e.target.checked });
                    onCommit();
                  }}
                />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between font-semibold">
                  <span>{t('formatPic.opacity')}</span>
                  <span className="font-mono">{opacity}%</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={100}
                  value={opacity}
                  onChange={(e) => {
                    const o = Number(e.target.value);
                    setOpacity(o);
                    applyMediaGeometry(targetEl, { opacity: o });
                    onCommit();
                  }}
                  className="w-full"
                />
              </label>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};

/* 7. Docked Selection Pane (Layout -> Arrange -> Selection Pane) */
export const SelectionPanePanel: React.FC<{
  open: boolean;
  editorEl: HTMLElement | null;
  onClose: () => void;
  onSelectMedia: (el: HTMLElement) => void;
  onCommit: () => void;
}> = ({ open, editorEl, onClose, onSelectMedia, onCommit }) => {
  const { t } = useI18n();
  const [tick, setTick] = useState(0);

  const items = useMemo(() => {
    if (!open || !editorEl) return [];
    const nodes = Array.from(
      editorEl.querySelectorAll<HTMLElement>(
        'figure.academic-figure, figure.academic-shape, figure.academic-smartart, figure.academic-chart, figure.academic-drawing-canvas, figure.academic-esignature, aside.academic-textbox, img'
      )
    ).filter((el) => {
      if (el.tagName === 'IMG' && el.closest('figure')) return false;
      return true;
    });
    return nodes.map((el, idx) => {
      const label =
        el.getAttribute('data-alt') ||
        el.querySelector('figcaption')?.textContent?.trim() ||
        el.querySelector('img')?.getAttribute('alt') ||
        (el.classList.contains('academic-textbox') ? t('selPane.textBox') : t('selPane.visualObject', { index: idx + 1 }));
      const hidden = el.style.visibility === 'hidden' || el.style.opacity === '0.05';
      const z = Number(el.getAttribute('data-z') || 5);
      return { el, label: label.slice(0, 32), hidden, z };
    });
  }, [open, editorEl, tick, t]);

  if (!open) return null;

  return (
    <aside
      aria-label={t('selPane.aria')}
      className="no-print m3-slide-in-right fixed right-3 top-28 bottom-12 w-72 z-30 rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-2xl flex flex-col overflow-hidden font-sans text-xs text-[var(--m3-on-surface)]"
    >
      <div className="shrink-0 px-4 py-3 bg-[var(--m3-surface-container)] border-b border-[var(--m3-outline-variant)] flex items-center justify-between">
        <span className="font-bold flex items-center gap-1.5">
          <Layers className="w-4 h-4 text-[var(--m3-primary)]" /> {t('selPane.title', { count: items.length })}
        </span>
        <button type="button" onClick={onClose} aria-label={t('selPane.closeAria')} className="h-7 w-7 rounded-full hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-1.5">
        {items.length === 0 ? (
          <p className="text-[var(--m3-on-surface-variant)] p-2">{t('selPane.empty')}</p>
        ) : (
          items.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center gap-1.5 p-2 rounded-xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)]"
            >
              <button
                type="button"
                onClick={() => onSelectMedia(item.el)}
                className="flex-1 text-left font-medium truncate hover:text-[var(--m3-primary)] cursor-pointer"
              >
                {item.label}
              </button>
              <button
                type="button"
                title={t('selPane.bringForward')}
                onClick={() => {
                  applyMediaGeometry(item.el, { zIndex: item.z + 5 });
                  onCommit();
                  setTick((tk) => tk + 1);
                }}
                className="h-6 w-6 rounded-lg hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title={t('selPane.sendBackward')}
                onClick={() => {
                  applyMediaGeometry(item.el, { zIndex: Math.max(1, item.z - 5) });
                  onCommit();
                  setTick((tk) => tk + 1);
                }}
                className="h-6 w-6 rounded-lg hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title={item.hidden ? t('selPane.showObject') : t('selPane.hideObject')}
                onClick={() => {
                  item.el.style.visibility = item.hidden ? '' : 'hidden';
                  onCommit();
                  setTick((tk) => tk + 1);
                }}
                className="h-6 w-6 rounded-lg hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer"
              >
                {item.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          ))
        )}
      </div>
    </aside>
  );
};

/* 8. Translate Modal (ID <-> EN offline academic dictionary + sentence helper) */
const TRANSLATE_DICT_ID_EN: Record<string, string> = {
  pendahuluan: 'Introduction',
  'latar belakang': 'Background',
  'rumusan masalah': 'Problem Statement',
  'tujuan penelitian': 'Research Objectives',
  'metode penelitian': 'Research Methodology',
  'metode kajian': 'Study Methodology',
  pembahasan: 'Discussion',
  kesimpulan: 'Conclusion',
  'daftar pustaka': 'References',
  'kata pengantar': 'Preface',
  'daftar isi': 'Table of Contents',
  abstrak: 'Abstract',
  penelitian: 'research',
  kajian: 'study',
  analisis: 'analysis',
  masalah: 'problem',
  tujuan: 'objective',
  hasil: 'results',
  data: 'data',
  metode: 'method',
  etika: 'ethics',
  kemanusiaan: 'humanitarian',
  perang: 'war',
  peperangan: 'warfare',
  korban: 'victims',
  islam: 'Islam',
  hukum: 'law',
  manusia: 'human',
  masyarakat: 'society',
  sistem: 'system',
  pengembangan: 'development',
  berdasarkan: 'based on',
  menunjukkan: 'shows that',
  menggunakan: 'using',
  penting: 'important',
  dan: 'and',
  dalam: 'in',
  untuk: 'for',
  yang: 'which',
  dengan: 'with',
  pada: 'on',
  dari: 'from',
  adalah: 'is',
};

function quickAcademicTranslate(text: string, dir: 'id-en' | 'en-id'): string {
  if (!text.trim()) return '';
  let out = text;
  const pairs =
    dir === 'id-en'
      ? Object.entries(TRANSLATE_DICT_ID_EN)
      : Object.entries(TRANSLATE_DICT_ID_EN).map(([k, v]) => [v, k] as [string, string]);
  pairs.sort((a, b) => b[0].length - a[0].length);
  for (const [src, dst] of pairs) {
    const escaped = src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), dst);
  }
  return out;
}

export const TranslateModal: React.FC<{
  open: boolean;
  initialText: string;
  onClose: () => void;
  onInsertTranslated: (translated: string) => void;
}> = ({ open, initialText, onClose, onInsertTranslated }) => {
  const { t } = useI18n();
  const [source, setSource] = useState(initialText);
  const [dir, setDir] = useState<'id-en' | 'en-id'>('id-en');

  useEffect(() => {
    if (open) setSource(initialText || 'Penelitian ini bertujuan menganalisis etika kemanusiaan dalam Islam.');
  }, [open, initialText]);

  const result = useMemo(() => quickAcademicTranslate(source, dir), [source, dir]);

  return (
    <DesktopDialog
      open={open}
      title={t('translate.title')}
      subtitle={t('translate.subtitle')}
      icon={<Languages className="w-5 h-5" />}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold cursor-pointer">
            {t('common.close')}
          </button>
          <button
            type="button"
            onClick={() => {
              if (result.trim()) onInsertTranslated(result);
              onClose();
            }}
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
          >
            {t('translate.insertResult')}
          </button>
        </>
      }
    >
      <div className="space-y-3 text-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDir('id-en')}
            className={`m3-tactile flex-1 h-9 rounded-xl border font-semibold cursor-pointer ${
              dir === 'id-en' ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)]' : 'border-[var(--m3-outline-variant)]'
            }`}
          >
            {t('translate.idToEn')}
          </button>
          <button
            type="button"
            onClick={() => setDir('en-id')}
            className={`m3-tactile flex-1 h-9 rounded-xl border font-semibold cursor-pointer ${
              dir === 'en-id' ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)]' : 'border-[var(--m3-outline-variant)]'
            }`}
          >
            {t('translate.enToId')}
          </button>
        </div>
        <textarea
          rows={3}
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className="w-full rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] p-3"
          placeholder={t('translate.placeholder')}
        />
        <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container)] p-3">
          <div className="text-[10px] font-bold uppercase text-[var(--m3-primary)] mb-1">{t('translate.resultLabel')}</div>
          <p className="leading-relaxed">{result || '-'}</p>
        </div>
      </div>
    </DesktopDialog>
  );
};

/* 9. Thesaurus Modal (Review Tab) */
export const ThesaurusModal: React.FC<{
  open: boolean;
  initialWord: string;
  onClose: () => void;
  onInsertWord: (word: string) => void;
}> = ({ open, initialWord, onClose, onInsertWord }) => {
  const { t } = useI18n();
  const [query, setQuery] = useState(initialWord || 'analisis');

  useEffect(() => {
    if (open) setQuery(initialWord || 'analisis');
  }, [open, initialWord]);

  const results = useMemo(() => lookupSynonyms(query), [query]);

  return (
    <DesktopDialog
      open={open}
      title={t('thesaurus.title')}
      subtitle={t('thesaurus.subtitle')}
      icon={<BookA className="w-5 h-5" />}
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer">
          {t('thesaurus.done')}
        </button>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--m3-on-surface-variant)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('thesaurus.placeholder')}
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {results.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => {
                onInsertWord(w);
                onClose();
              }}
              className="m3-tactile px-3 py-1.5 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-semibold cursor-pointer"
            >
              {w}
            </button>
          ))}
        </div>
        <div className="pt-2 border-t border-[var(--m3-outline-variant)]">
          <div className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-1.5">{t('thesaurus.popularWords')}</div>
          <div className="flex flex-wrap gap-1">
            {Object.keys(SYNONYM_DICTIONARY)
              .slice(0, 14)
              .map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setQuery(k)}
                  className="px-2 py-1 rounded-lg bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
                >
                  {k}
                </button>
              ))}
          </div>
        </div>
      </div>
    </DesktopDialog>
  );
};

/* 10. Academic Tools Modal (Home Tab -> Alat Akademik) */
function toRomanNumeral(num: number): string {
  if (num <= 0 || num >= 4000) return String(num);
  const map: Array<[number, string]> = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let n = Math.floor(num);
  let res = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      res += sym;
      n -= val;
    }
  }
  return res;
}

function toTerbilangId(n: number): string {
  const satuan = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  const num = Math.floor(Math.abs(n));
  if (num === 0) return 'nol';
  if (num < 12) return satuan[num];
  if (num < 20) return `${satuan[num - 10]} belas`;
  if (num < 100) return `${satuan[Math.floor(num / 10)]} puluh${num % 10 ? ` ${toTerbilangId(num % 10)}` : ''}`;
  if (num < 200) return `seratus${num % 100 ? ` ${toTerbilangId(num % 100)}` : ''}`;
  if (num < 1000) return `${satuan[Math.floor(num / 100)]} ratus${num % 100 ? ` ${toTerbilangId(num % 100)}` : ''}`;
  if (num < 2000) return `seribu${num % 1000 ? ` ${toTerbilangId(num % 1000)}` : ''}`;
  if (num < 1000000) return `${toTerbilangId(Math.floor(num / 1000))} ribu${num % 1000 ? ` ${toTerbilangId(num % 1000)}` : ''}`;
  return `${toTerbilangId(Math.floor(num / 1000000))} juta${num % 1000000 ? ` ${toTerbilangId(num % 1000000)}` : ''}`;
}

export const AcademicToolsModal: React.FC<{
  open: boolean;
  doc: AwanDocument;
  onClose: () => void;
  onApplyStandard4433: () => void;
  onInsertHtml: (html: string) => void;
}> = ({ open, doc, onClose, onApplyStandard4433, onInsertHtml }) => {
  const { t } = useI18n();
  const [topic, setTopic] = useState(doc.metadata.documentTitle || 'Pengembangan Sistem Informasi Akademik');
  const [numVal, setNumVal] = useState(2026);

  const m = doc.pageSetup.margins;
  const isMargin4433 = m.top === 4 && m.left === 4 && m.bottom === 3 && m.right === 3;
  const isTnr12 = doc.pageSetup.defaultFontFamily === 'Times New Roman' && doc.pageSetup.defaultFontSizePt === 12;
  const isSpacing15 = doc.pageSetup.defaultLineSpacing === 1.5;

  const generatedOutlineHtml = `<p><strong>Kerangka Otomatis: ${topic}</strong></p><ol><li><strong>BAB I PENDAHULUAN:</strong> Latar Belakang, Rumusan Masalah, Tujuan, Manfaat</li><li><strong>BAB II TINJAUAN PUSTAKA:</strong> Landasan Teori, Kajian Terdahulu, Kerangka Pikir</li><li><strong>BAB III METODOLOGI:</strong> Jenis Kajian, Sumber Data, Teknik Analisis</li><li><strong>BAB IV HASIL DAN PEMBAHASAN:</strong> Temuan Utama, Analisis Kritis</li><li><strong>BAB V PENUTUP:</strong> Kesimpulan, Saran</li></ol><p><br/></p>`;

  return (
    <DesktopDialog
      open={open}
      title={t('acadTools.title')}
      subtitle={t('acadTools.subtitle')}
      icon={<GraduationCap className="w-5 h-5" />}
      maxWidthClass="max-w-xl"
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer">
          {t('common.close')}
        </button>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Validator 4-4-3-3 */}
        <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-[var(--m3-primary)]" /> {t('acadTools.validatorTitle')}
            </span>
            <button
              type="button"
              onClick={onApplyStandard4433}
              className="m3-tactile h-7 px-3 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-[11px] font-semibold cursor-pointer"
            >
              {t('acadTools.apply4433')}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <div className={`p-2 rounded-xl border ${isMargin4433 ? 'border-emerald-500 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200' : 'border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'}`}>
              {t('acadTools.marginLabel', { val: `${m.top}-${m.left}-${m.bottom}-${m.right}` })}
            </div>
            <div className={`p-2 rounded-xl border ${isTnr12 ? 'border-emerald-500 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200' : 'border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'}`}>
              {t('acadTools.fontLabel', { font: doc.pageSetup.defaultFontFamily, size: doc.pageSetup.defaultFontSizePt })}
            </div>
            <div className={`p-2 rounded-xl border ${isSpacing15 ? 'border-emerald-500 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200' : 'border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'}`}>
              {t('acadTools.spacingLabel', { val: doc.pageSetup.defaultLineSpacing })}
            </div>
          </div>
        </div>

        {/* Outline Generator */}
        <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] space-y-2">
          <div className="font-bold">{t('acadTools.outlineTitle')}</div>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-3"
          />
          <button
            type="button"
            onClick={() => {
              onInsertHtml(generatedOutlineHtml);
              onClose();
            }}
            className="m3-tactile h-8 px-4 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-semibold cursor-pointer"
          >
            {t('acadTools.insertOutline')}
          </button>
        </div>

        {/* Number to Terbilang / Roman */}
        <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] space-y-2">
          <div className="font-bold">{t('acadTools.converterTitle')}</div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={numVal}
              onChange={(e) => setNumVal(Number(e.target.value) || 0)}
              className="w-32 h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-3 font-mono"
            />
            <div className="flex-1 text-[11px] space-y-0.5">
              <div><strong>{t('acadTools.romanLabel')}</strong> {toRomanNumeral(numVal)}</div>
              <div><strong>{t('acadTools.wordsLabel')}</strong> {toTerbilangId(numVal)}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                onInsertHtml(`<span>${numVal} (${toTerbilangId(numVal)}) / ${toRomanNumeral(numVal)}</span>`);
                onClose();
              }}
              className="m3-tactile h-8 px-3 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-semibold cursor-pointer"
            >
              {t('common.insert')}
            </button>
          </div>
        </div>
      </div>
    </DesktopDialog>
  );
};

/* 11. 3D / Vektor Aset (Isometric Academic SVG Illustrations) */
const ISOMETRIC_ASSETS: Array<{ id: string; label: string; enLabel: string; svg: string }> = [
  {
    id: 'iso-server',
    label: 'Arsitektur Cloud & Server',
    enLabel: 'Cloud & Server Architecture',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="190" viewBox="0 0 320 190"><rect width="320" height="190" fill="#FFFFFF"/><polygon points="160,24 252,70 160,116 68,70" fill="#DBEAFE" stroke="#0B57D0" stroke-width="2"/><polygon points="68,70 160,116 160,162 68,116" fill="#93C5FD" stroke="#0B57D0" stroke-width="2"/><polygon points="252,70 160,116 160,162 252,116" fill="#3B82F6" stroke="#0B57D0" stroke-width="2"/><circle cx="110" cy="108" r="5" fill="#FFFFFF"/><circle cx="128" cy="117" r="5" fill="#FFFFFF"/><text x="160" y="182" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#1E293B">Infrastruktur Cloud Isometrik</text></svg>`,
  },
  {
    id: 'iso-books',
    label: 'Tumpukan Literatur 3D',
    enLabel: '3D Literature Stack',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="190" viewBox="0 0 320 190"><rect width="320" height="190" fill="#FFFFFF"/><polygon points="72,116 160,152 248,116 160,80" fill="#E6F4EA" stroke="#146C2E" stroke-width="2"/><polygon points="72,92 160,128 248,92 160,56" fill="#FEF3C7" stroke="#B45309" stroke-width="2"/><polygon points="72,68 160,104 248,68 160,32" fill="#DBEAFE" stroke="#0B57D0" stroke-width="2"/><text x="160" y="178" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#1E293B">Khazanah Literatur Akademik</text></svg>`,
  },
  {
    id: 'iso-analytics',
    label: 'Kubus Data Analitik',
    enLabel: 'Analytics Data Cube',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="190" viewBox="0 0 320 190"><rect width="320" height="190" fill="#FFFFFF"/><rect x="64" y="106" width="34" height="52" rx="4" fill="#93C5FD" stroke="#0B57D0" stroke-width="1.8"/><rect x="114" y="80" width="34" height="78" rx="4" fill="#3B82F6" stroke="#0B57D0" stroke-width="1.8"/><rect x="164" y="54" width="34" height="104" rx="4" fill="#146C2E" stroke="#14532D" stroke-width="1.8"/><rect x="214" y="34" width="34" height="124" rx="4" fill="#6750A4" stroke="#4C1D95" stroke-width="1.8"/><text x="160" y="178" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#1E293B">Pertumbuhan Kinerja Riset</text></svg>`,
  },
  {
    id: 'iso-network',
    label: 'Jaringan Node 3D',
    enLabel: '3D Node Network',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="190" viewBox="0 0 320 190"><rect width="320" height="190" fill="#FFFFFF"/><line x1="160" y1="86" x2="84" y2="48" stroke="#0B57D0" stroke-width="2"/><line x1="160" y1="86" x2="236" y2="48" stroke="#0B57D0" stroke-width="2"/><line x1="160" y1="86" x2="90" y2="138" stroke="#0B57D0" stroke-width="2"/><line x1="160" y1="86" x2="230" y2="138" stroke="#0B57D0" stroke-width="2"/><circle cx="160" cy="86" r="22" fill="#0B57D0"/><circle cx="84" cy="48" r="14" fill="#DBEAFE" stroke="#0B57D0" stroke-width="2"/><circle cx="236" cy="48" r="14" fill="#E6F4EA" stroke="#146C2E" stroke-width="2"/><circle cx="90" cy="138" r="14" fill="#FEF3C7" stroke="#B45309" stroke-width="2"/><circle cx="230" cy="138" r="14" fill="#F3E8FF" stroke="#6750A4" stroke-width="2"/><text x="160" y="178" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#1E293B">Konektivitas Sistem Terdistribusi</text></svg>`,
  },
];

export const IsometricAssetsModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onInsert: (html: string) => void;
}> = ({ open, onClose, onInsert }) => {
  const { t, pick } = useI18n();
  return (
    <DesktopDialog
      open={open}
      title={t('isoAssets.title')}
      subtitle={t('isoAssets.subtitle')}
      icon={<Boxes className="w-5 h-5" />}
      maxWidthClass="max-w-xl"
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold cursor-pointer">
          {t('common.close')}
        </button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {ISOMETRIC_ASSETS.map((asset) => {
          const uri = `data:image/svg+xml;utf8,${encodeURIComponent(asset.svg)}`;
          const displayLabel = pick(asset.label, asset.enLabel);
          return (
            <button
              key={asset.id}
              type="button"
              onClick={() => {
                onInsert(
                  `<figure class="academic-figure"><img src="${uri}" alt="${displayLabel}" style="width:74%;max-width:360px;height:auto;" /><figcaption>${displayLabel}</figcaption></figure><p><br/></p>`
                );
                onClose();
              }}
              className="m3-tactile p-3 rounded-2xl border border-[var(--m3-outline-variant)] bg-white hover:border-[var(--m3-primary)] text-center cursor-pointer"
            >
              <img src={uri} alt={displayLabel} className="h-28 mx-auto object-contain" />
              <div className="mt-2 text-xs font-semibold text-slate-900">{displayLabel}</div>
            </button>
          );
        })}
      </div>
    </DesktopDialog>
  );
};

/* 12. Manage Sources Modal (References Tab) */
export const ManageSourcesModal: React.FC<{
  open: boolean;
  bibliography: BibliographyItem[];
  onClose: () => void;
  onSave: (items: BibliographyItem[]) => void;
}> = ({ open, bibliography, onClose, onSave }) => {
  const { t, pick } = useI18n();
  const [draft, setDraft] = useState<BibliographyItem[]>(bibliography);

  useEffect(() => {
    if (open) setDraft(bibliography.map((b) => ({ ...b })));
  }, [open, bibliography]);

  return (
    <DesktopDialog
      open={open}
      title={t('sources.title')}
      subtitle={t('sources.subtitle')}
      icon={<BookOpen className="w-5 h-5" />}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        onSave(draft);
        onClose();
      }}
      footer={
        <>
          <button
            type="button"
            onClick={() =>
              setDraft((prev) => [
                ...prev,
                {
                  id: `bib-${Date.now()}`,
                  author: pick('Nama Penulis', 'Author Name'),
                  year: '2026',
                  title: pick('Judul Buku / Jurnal', 'Book / Journal Title'),
                  publisher: pick('Penerbit', 'Publisher'),
                },
              ])
            }
            className="m3-tactile mr-auto h-9 px-4 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {t('sources.addSource')}
          </button>
          <button type="button" onClick={onClose} className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold cursor-pointer">
            {t('common.cancel')}
          </button>
          <button type="submit" className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer">
            {t('sources.saveCount', { count: draft.length })}
          </button>
        </>
      }
    >
      <div className="space-y-2 text-xs">
        {draft.map((item) => (
          <div key={item.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] items-center">
            <input
              value={item.author}
              onChange={(e) => setDraft((p) => p.map((x) => (x.id === item.id ? { ...x, author: e.target.value } : x)))}
              placeholder={t('sources.authorPlaceholder')}
              className="sm:col-span-3 h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-2"
            />
            <input
              value={item.year}
              onChange={(e) => setDraft((p) => p.map((x) => (x.id === item.id ? { ...x, year: e.target.value } : x)))}
              placeholder={t('sources.yearPlaceholder')}
              className="sm:col-span-2 h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-2 font-mono"
            />
            <input
              value={item.title}
              onChange={(e) => setDraft((p) => p.map((x) => (x.id === item.id ? { ...x, title: e.target.value } : x)))}
              placeholder={t('sources.titlePlaceholder')}
              className="sm:col-span-4 h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-2"
            />
            <input
              value={item.publisher}
              onChange={(e) => setDraft((p) => p.map((x) => (x.id === item.id ? { ...x, publisher: e.target.value } : x)))}
              placeholder={t('sources.publisherPlaceholder')}
              className="sm:col-span-2 h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-2"
            />
            <button
              type="button"
              onClick={() => setDraft((p) => p.filter((x) => x.id !== item.id))}
              aria-label={t('sources.deleteAria')}
              className="sm:col-span-1 h-8 w-8 mx-auto rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 dark:hover:text-red-400 flex items-center justify-center cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </DesktopDialog>
  );
};

/* 13. Index & Glosarium Modal (References Tab) */
export const IndexGlossaryModal: React.FC<{
  open: boolean;
  indexEntries: string[];
  glossaryEntries: GlossaryEntry[];
  selectedText: string;
  onClose: () => void;
  onAddIndexEntry: (term: string) => void;
  onInsertIndexTable: () => void;
  onSaveGlossary: (entries: GlossaryEntry[]) => void;
  onInsertGlossaryTable: (entries: GlossaryEntry[]) => void;
}> = ({
  open,
  indexEntries,
  glossaryEntries,
  selectedText,
  onClose,
  onAddIndexEntry,
  onInsertIndexTable,
  onSaveGlossary,
  onInsertGlossaryTable,
}) => {
  const { t } = useI18n();
  const [term, setTerm] = useState(selectedText || '');
  const [gTerm, setGTerm] = useState('');
  const [gDef, setGDef] = useState('');

  useEffect(() => {
    if (open) setTerm(selectedText || '');
  }, [open, selectedText]);

  return (
    <DesktopDialog
      open={open}
      title={t('indexGloss.title')}
      subtitle={t('indexGloss.subtitle')}
      icon={<BookA className="w-5 h-5" />}
      maxWidthClass="max-w-xl"
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer">
          {t('indexGloss.done')}
        </button>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] space-y-2">
          <div className="font-bold">{t('indexGloss.markTitle', { count: indexEntries.length })}</div>
          <div className="flex gap-2">
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder={t('indexGloss.termPlaceholder')}
              className="flex-1 h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-3"
            />
            <button
              type="button"
              onClick={() => {
                if (term.trim()) {
                  onAddIndexEntry(term.trim());
                  setTerm('');
                }
              }}
              className="m3-tactile h-9 px-3 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-semibold cursor-pointer"
            >
              {t('indexGloss.markBtn')}
            </button>
          </div>
          {indexEntries.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {indexEntries.map((entry, i) => (
                <span key={i} className="px-2 py-0.5 rounded-full bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)]">
                  {entry}
                </span>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              onInsertIndexTable();
              onClose();
            }}
            className="m3-tactile h-8 px-4 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] font-semibold cursor-pointer"
          >
            {t('indexGloss.insertIndex')}
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] space-y-2">
          <div className="font-bold">{t('indexGloss.glossaryTitle', { count: glossaryEntries.length })}</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              value={gTerm}
              onChange={(e) => setGTerm(e.target.value)}
              placeholder={t('indexGloss.glossaryTerm')}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-2.5"
            />
            <input
              value={gDef}
              onChange={(e) => setGDef(e.target.value)}
              placeholder={t('indexGloss.glossaryDef')}
              className="sm:col-span-2 h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-2.5"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                if (gTerm.trim() && gDef.trim()) {
                  onSaveGlossary([...glossaryEntries, { id: `gl-${Date.now()}`, term: gTerm.trim(), definition: gDef.trim() }]);
                  setGTerm('');
                  setGDef('');
                }
              }}
              className="m3-tactile h-8 px-3 rounded-full bg-[var(--m3-secondary-container)] font-semibold cursor-pointer"
            >
              {t('indexGloss.addGlossary')}
            </button>
            <button
              type="button"
              onClick={() => {
                onInsertGlossaryTable(glossaryEntries);
                onClose();
              }}
              className="m3-tactile h-8 px-4 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] font-semibold cursor-pointer"
            >
              {t('indexGloss.insertGlossary')}
            </button>
          </div>
        </div>
      </div>
    </DesktopDialog>
  );
};

/* 14. Envelopes, Labels & Rules Modal (Mailings Tab) */
export const EnvelopesLabelsModal: React.FC<{
  open: boolean;
  mode: 'envelope' | 'label' | 'rules';
  onClose: () => void;
  onInsertHtml: (html: string) => void;
}> = ({ open, mode, onClose, onInsertHtml }) => {
  const { t } = useI18n();
  const [sender, setSender] = useState('Universitas Muhammadiyah Magelang\nJl. Mayjen Bambang Soegeng, Magelang');
  const [recipient, setRecipient] = useState('Kepada Yth.\n{{Nama}}\nProdi {{Prodi}} ({{NIM}})');
  const [ruleCond, setRuleCond] = useState('Lulus');
  const [ruleThen, setRuleThen] = useState('Dinyatakan LULUS dengan predikat memuaskan');
  const [ruleElse, setRuleElse] = useState('Menunggu jadwal evaluasi lanjutan');

  return (
    <DesktopDialog
      open={open}
      title={mode === 'envelope' ? t('envModal.envelopeTitle') : mode === 'label' ? t('envModal.labelTitle') : t('envModal.rulesTitle')}
      subtitle={t('envModal.subtitle')}
      icon={<Mail className="w-5 h-5" />}
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        if (mode === 'envelope') {
          onInsertHtml(
            `<aside class="academic-textbox"><p class="no-indent" style="font-size:10pt;"><strong>Pengirim:</strong><br/>${sender.replace(/\n/g, '<br/>')}</p><p class="no-indent" style="margin-top:24pt;margin-left:45%;font-size:11pt;">${recipient.replace(/\n/g, '<br/>')}</p></aside><p><br/></p>`
          );
        } else if (mode === 'label') {
          onInsertHtml(
            `<table class="academic-table"><tbody><tr><td><strong>{{Nama}}</strong><br/>NIM: {{NIM}}<br/>{{Prodi}}</td><td><strong>{{Nama}}</strong><br/>NIM: {{NIM}}<br/>{{Prodi}}</td></tr></tbody></table><p><br/></p>`
          );
        } else {
          onInsertHtml(
            `<p class="no-indent"><span class="bg-amber-100 px-1 rounded">[IF Keterangan == "${ruleCond}" THEN "${ruleThen}" ELSE "${ruleElse}"]</span></p>`
          );
        }
        onClose();
      }}
      footer={
        <>
          <button type="button" onClick={onClose} className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold cursor-pointer">
            {t('common.cancel')}
          </button>
          <button type="submit" className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer">
            {t('envModal.insert')}
          </button>
        </>
      }
    >
      {mode === 'rules' ? (
        <div className="space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="font-semibold">{t('envModal.ruleIf')}</span>
            <input value={ruleCond} onChange={(e) => setRuleCond(e.target.value)} className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-3" />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">{t('envModal.ruleThen')}</span>
            <input value={ruleThen} onChange={(e) => setRuleThen(e.target.value)} className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-3" />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">{t('envModal.ruleElse')}</span>
            <input value={ruleElse} onChange={(e) => setRuleElse(e.target.value)} className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-3" />
          </label>
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="font-semibold">{t('envModal.sender')}</span>
            <textarea rows={2} value={sender} onChange={(e) => setSender(e.target.value)} className="w-full rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] p-2.5" />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">{t('envModal.recipient')}</span>
            <textarea rows={3} value={recipient} onChange={(e) => setRecipient(e.target.value)} className="w-full rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] p-2.5" />
          </label>
        </div>
      )}
    </DesktopDialog>
  );
};

/* 15. Immersive Reader Overlay (View Tab) */
export const ImmersiveReaderOverlay: React.FC<{
  open: boolean;
  title: string;
  plainText: string;
  speechStatus: 'idle' | 'speaking' | 'paused';
  onToggleReadAloud: () => void;
  onStopReadAloud: () => void;
  onClose: () => void;
}> = ({ open, title, plainText, speechStatus, onToggleReadAloud, onStopReadAloud, onClose }) => {
  const { t } = useI18n();
  const [widthMode, setWidthMode] = useState<'narrow' | 'medium' | 'wide'>('medium');
  const [bgTheme, setBgTheme] = useState<'white' | 'cream' | 'sepia' | 'dark'>('cream');
  const [spaced, setSpaced] = useState(true);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const themeClass =
    bgTheme === 'dark'
      ? 'bg-slate-900 text-slate-100'
      : bgTheme === 'sepia'
        ? 'bg-[#F5EBD6] text-[#3B2F1E]'
        : bgTheme === 'cream'
          ? 'bg-[#FAF6EC] text-[#1F1F1F]'
          : 'bg-white text-black';
  const maxW = widthMode === 'narrow' ? 'max-w-xl' : widthMode === 'wide' ? 'max-w-4xl' : 'max-w-2xl';

  return (
    <div className={`no-print fixed inset-0 z-[60] flex flex-col ${themeClass} font-sans`}>
      <div className="shrink-0 px-4 py-3 border-b border-black/10 flex flex-wrap items-center justify-between gap-2">
        <div className="font-bold text-sm flex items-center gap-2">
          <BookOpen className="w-4 h-4" /> {t('immersive.title', { title })}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(['narrow', 'medium', 'wide'] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWidthMode(w)}
              className={`px-2.5 py-1 rounded-lg border cursor-pointer ${widthMode === w ? 'bg-blue-600 text-white border-blue-600' : 'border-current/25'}`}
            >
              {w === 'narrow' ? t('immersive.narrow') : w === 'medium' ? t('immersive.medium') : t('immersive.wide')}
            </button>
          ))}
          {(['white', 'cream', 'sepia', 'dark'] as const).map((bg) => (
            <button
              key={bg}
              type="button"
              onClick={() => setBgTheme(bg)}
              className={`px-2.5 py-1 rounded-lg border capitalize cursor-pointer ${bgTheme === bg ? 'ring-2 ring-blue-600 font-bold' : 'border-current/25'}`}
            >
              {bg}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSpaced((v) => !v)}
            className="px-2.5 py-1 rounded-lg border border-current/25 cursor-pointer"
          >
            {t('immersive.spacing', { mode: spaced ? t('immersive.spacingWide') : t('immersive.spacingNormal') })}
          </button>
          <button
            type="button"
            onClick={onToggleReadAloud}
            className="px-3 py-1 rounded-full bg-blue-600 text-white font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" /> {speechStatus === 'speaking' ? t('immersive.pauseVoice') : t('immersive.readAloud')}
          </button>
          {speechStatus !== 'idle' && (
            <button type="button" onClick={onStopReadAloud} className="p-1.5 rounded-full bg-red-600 text-white cursor-pointer" aria-label={t('immersive.stopVoiceAria')}>
              <VolumeX className="w-3.5 h-3.5" />
            </button>
          )}
          <button type="button" onClick={onClose} className="px-3 py-1 rounded-full bg-black/15 font-semibold cursor-pointer">
            {t('common.close')}
          </button>
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 py-10">
        <div
          className={`${maxW} mx-auto font-serif ${
            spaced ? 'text-xl leading-loose tracking-wide' : 'text-lg leading-relaxed'
          } whitespace-pre-wrap`}
        >
          {plainText || t('immersive.empty')}
        </div>
      </div>
    </div>
  );
};

/* 16. Macros Modal (View Tab) */
export const MacrosModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onRunMacro: (macroId: 'tidy-thesis' | 'clean-spaces' | 'format-quotes' | 'uppercase-headings') => void;
}> = ({ open, onClose, onRunMacro }) => {
  const { t, pick } = useI18n();
  return (
    <DesktopDialog
      open={open}
      title={t('macros.title')}
      subtitle={t('macros.subtitle')}
      icon={<Play className="w-5 h-5" />}
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold cursor-pointer">
          {t('common.close')}
        </button>
      }
    >
      <div className="space-y-2 text-xs">
        {(
          [
            [
              'tidy-thesis',
              pick('Rapikan Paragraf Skripsi (4-4-3-3, TNR 12pt, Spasi 1.5, Justify)', 'Tidy Thesis Paragraphs (4-4-3-3, TNR 12pt, 1.5 Spacing, Justify)'),
              pick('Menyetel seluruh tata letak dokumen ke standar skripsi Indonesia.', 'Applies standard Indonesian academic thesis formatting across the document.'),
            ],
            [
              'clean-spaces',
              pick('Bersihkan Spasi & Tab Ganda', 'Clean Duplicate Spaces & Tabs'),
              pick('Menghapus karakter tab dan spasi berlebih di awal paragraf pada bagian aktif.', 'Removes redundant leading tabs and extra spaces in the active section.'),
            ],
            [
              'format-quotes',
              pick('Format Kutipan Blok Akademik', 'Format Academic Block Quotes'),
              pick('Mengubah kutipan panjang pada paragraf terpilih menjadi blok kutipan rapi.', 'Formats long quotes in the selected paragraph into a clean block quote.'),
            ],
            [
              'uppercase-headings',
              pick('Kapitalisasi Semua Judul BAB', 'Uppercase All Chapter Headings'),
              pick('Memastikan seluruh judul BAB utama menggunakan huruf kapital seragam.', 'Ensures all main chapter headings use uniform uppercase letters.'),
            ],
          ] as const
        ).map(([id, label, desc]) => (
          <div key={id} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)]">
            <div>
              <div className="font-bold">{label}</div>
              <div className="text-[11px] text-[var(--m3-on-surface-variant)] mt-0.5">{desc}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                onRunMacro(id);
                onClose();
              }}
              className="m3-tactile h-8 px-3.5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] font-semibold shrink-0 flex items-center gap-1 cursor-pointer"
            >
              <Play className="w-3 h-3" /> {t('macros.run')}
            </button>
          </div>
        ))}
      </div>
    </DesktopDialog>
  );
};

/* 17. Document Properties Modal (View -> Properties) */
export const DocumentPropertiesModal: React.FC<{
  open: boolean;
  metadata: DocMetadata;
  onClose: () => void;
  onSave: (patch: Partial<DocMetadata>) => void;
}> = ({ open, metadata, onClose, onSave }) => {
  const { t } = useI18n();
  const [title, setTitle] = useState(metadata.documentTitle);
  const [docType, setDocType] = useState(metadata.documentType);
  const [author, setAuthor] = useState(metadata.authorName);
  const [nim, setNim] = useState(metadata.nim);
  const [university, setUniversity] = useState(metadata.university);
  const [keywords, setKeywords] = useState(metadata.abstractKeywordsId);

  useEffect(() => {
    if (open) {
      setTitle(metadata.documentTitle);
      setDocType(metadata.documentType);
      setAuthor(metadata.authorName);
      setNim(metadata.nim);
      setUniversity(metadata.university);
      setKeywords(metadata.abstractKeywordsId);
    }
  }, [open, metadata]);

  return (
    <DesktopDialog
      open={open}
      title={t('docProps.title')}
      subtitle={t('docProps.subtitle')}
      icon={<FileText className="w-5 h-5" />}
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ documentTitle: title, documentType: docType, authorName: author, nim, university, abstractKeywordsId: keywords });
        onClose();
      }}
      footer={
        <>
          <button type="button" onClick={onClose} className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold cursor-pointer">
            {t('common.cancel')}
          </button>
          <button type="submit" className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer">
            {t('docProps.save')}
          </button>
        </>
      }
    >
      <div className="space-y-3 text-xs">
        <label className="block space-y-1">
          <span className="font-semibold">{t('docProps.docTitle')}</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-3" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="font-semibold">{t('docProps.author')}</span>
            <input value={author} onChange={(e) => setAuthor(e.target.value)} className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-3" />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">{t('docProps.nimId')}</span>
            <input value={nim} onChange={(e) => setNim(e.target.value)} className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-3" />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="font-semibold">{t('docProps.typeSubject')}</span>
            <input value={docType} onChange={(e) => setDocType(e.target.value)} className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-3" />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">{t('docProps.institution')}</span>
            <input value={university} onChange={(e) => setUniversity(e.target.value)} className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-3" />
          </label>
        </div>
        <label className="block space-y-1">
          <span className="font-semibold">{t('docProps.keywords')}</span>
          <input value={keywords} onChange={(e) => setKeywords(e.target.value)} className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-3" />
        </label>
      </div>
    </DesktopDialog>
  );
};

/* 18. Zoom Custom Modal & Go To Modal */
export const ZoomCustomModal: React.FC<{
  open: boolean;
  currentZoom: number;
  onClose: () => void;
  onApplyZoom: (pct: number) => void;
}> = ({ open, currentZoom, onClose, onApplyZoom }) => {
  const { t } = useI18n();
  const [pct, setPct] = useState(currentZoom);
  useEffect(() => {
    if (open) setPct(currentZoom);
  }, [open, currentZoom]);

  return (
    <DesktopDialog
      open={open}
      title={t('zoomModal.title')}
      subtitle={t('zoomModal.subtitle')}
      icon={<ZoomIn className="w-5 h-5" />}
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        onApplyZoom(Math.max(40, Math.min(200, pct)));
        onClose();
      }}
      footer={
        <>
          <button type="button" onClick={onClose} className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold cursor-pointer">
            {t('common.cancel')}
          </button>
          <button type="submit" className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer">
            {t('zoomModal.apply', { pct })}
          </button>
        </>
      }
    >
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-4 gap-2">
          {[50, 75, 100, 125, 150, 175, 200].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setPct(v)}
              className={`m3-tactile h-9 rounded-xl border font-mono font-semibold cursor-pointer ${
                pct === v ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)]' : 'border-[var(--m3-outline-variant)]'
              }`}
            >
              {v}%
            </button>
          ))}
        </div>
        <input type="range" min={40} max={200} step={5} value={pct} onChange={(e) => setPct(Number(e.target.value))} className="w-full" />
      </div>
    </DesktopDialog>
  );
};

/* 19. Feedback & About Modal (Help Tab) */
export const FeedbackAboutModal: React.FC<{
  open: boolean;
  mode: 'feedback' | 'about';
  onClose: () => void;
  onSubmitted: (msg: string) => void;
}> = ({ open, mode, onClose, onSubmitted }) => {
  const { t } = useI18n();
  const { versionTag } = useGitHubRelease();
  const [note, setNote] = useState('');

  return (
    <DesktopDialog
      open={open}
      title={mode === 'feedback' ? t('feedback.title') : t('about.title')}
      subtitle={mode === 'feedback' ? t('feedback.subtitle') : t('about.subtitle')}
      icon={mode === 'feedback' ? <HelpCircle className="w-5 h-5" /> : <Info className="w-5 h-5" />}
      onClose={onClose}
      onSubmit={
        mode === 'feedback'
          ? (e) => {
              e.preventDefault();
              if (!note.trim()) return;
              onSubmitted(t('feedback.submittedToast'));
              setNote('');
              onClose();
            }
          : undefined
      }
      footer={
        mode === 'feedback' ? (
          <>
            <button type="button" onClick={onClose} className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold cursor-pointer">
              {t('common.cancel')}
            </button>
            <button type="submit" className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer">
              {t('feedback.submit')}
            </button>
          </>
        ) : (
          <button type="button" onClick={onClose} className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer">
            {t('common.close')}
          </button>
        )
      }
    >
      {mode === 'feedback' ? (
        <textarea
          rows={4}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t('feedback.placeholder')}
          className="w-full rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] p-3 text-xs"
        />
      ) : (
        <div className="space-y-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] space-y-1">
            <div className="font-bold text-sm">AwanDocs Desktop-Class Word Processor</div>
            <div className="text-[var(--m3-on-surface-variant)]">{t('about.version', { version: versionTag })}</div>
            <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold pt-1">
              <CheckCircle2 className="w-4 h-4" /> {t('about.features')}
            </div>
          </div>
          <p className="text-[var(--m3-on-surface-variant)] leading-relaxed">
            {t('about.pwaHint')}
          </p>
        </div>
      )}
    </DesktopDialog>
  );
};
