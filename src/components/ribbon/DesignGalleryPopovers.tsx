import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Palette, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { useI18n } from '../../i18n';
import {
  computeSoftTintHex,
  DOC_COLOR_PALETTES,
  DOC_EFFECT_PRESETS,
} from '../../data/designPalettes';
import type { ShapeEffectPreset } from '../../types/document';
import { DOC_ACCENT_HEX } from '../../utils/documentLogic';
import { ColorPickerTrigger } from '../ColorPickerPopover';
import {
  DOCUMENT_THEMES,
  PopoverKind,
  RibbonPortalPopover,
  STYLE_SETS,
  StyleSetPresetItem,
  WordRibbonProps,
} from './RibbonControls';

/* Lightweight miniature A4 paper preview card for Style Sets (used in both Ribbon strip & expanded gallery) */
export const StyleSetMiniPaper: React.FC<{
  set: StyleSetPresetItem;
  compact?: boolean;
}> = ({ set, compact = false }) => {
  const accent = set.accentHex;
  const isCentered = set.titleAlign === 'center';
  const isMono = set.id === 'bw-classic';

  const titleClasses = compact
    ? 'text-[7.5px] leading-tight'
    : 'text-[9.5px] leading-tight';
  const h1Classes = compact
    ? 'text-[6px] leading-tight'
    : 'text-[7.5px] leading-tight';

  const renderTitle = () => {
    if (set.titleStyle === 'shaded-banner') {
      return (
        <div
          className={`${titleClasses} font-bold px-1 py-0.5 rounded-[2px] text-white truncate`}
          style={{ backgroundColor: accent, fontFamily: set.headingFont }}
        >
          TITLE
        </div>
      );
    }
    if (set.titleStyle === 'double-rule') {
      return (
        <div
          className={`${titleClasses} font-bold py-[1.5px] truncate ${
            isCentered ? 'text-center' : 'text-left'
          } ${set.titleUppercase ? 'uppercase tracking-wider' : ''}`}
          style={{
            color: isMono ? '#111827' : accent,
            borderTop: `1px solid ${accent}`,
            borderBottom: `1px solid ${accent}`,
            fontFamily: set.headingFont,
          }}
        >
          TITLE
        </div>
      );
    }
    if (set.titleStyle === 'underline') {
      return (
        <div
          className={`${titleClasses} font-bold pb-[1.5px] truncate ${
            isCentered ? 'text-center' : 'text-left'
          } ${set.titleUppercase ? 'uppercase tracking-wider' : ''}`}
          style={{
            color: isMono ? '#111827' : accent,
            borderBottom: `1px solid ${isMono ? '#111827' : accent}`,
            fontFamily: set.headingFont,
          }}
        >
          TITLE
        </div>
      );
    }
    if (set.titleStyle === 'left-bar') {
      return (
        <div
          className={`${titleClasses} font-bold pl-1 truncate uppercase tracking-wide`}
          style={{
            color: accent,
            borderLeft: `2px solid ${accent}`,
            fontFamily: set.headingFont,
          }}
        >
          TITLE
        </div>
      );
    }
    return (
      <div
        className={`${titleClasses} ${
          set.id === 'minimalist' ? 'font-normal tracking-[0.14em]' : 'font-bold'
        } truncate ${isCentered ? 'text-center' : 'text-left'} ${
          set.titleUppercase ? 'uppercase' : ''
        }`}
        style={{
          color: isMono ? '#111827' : accent,
          fontFamily: set.headingFont,
        }}
      >
        TITLE
      </div>
    );
  };

  const renderHeading = () => {
    if (set.h1Style === 'shaded-bar') {
      return (
        <div
          className={`${h1Classes} font-semibold px-1 py-[1px] rounded-[1px] truncate`}
          style={{
            backgroundColor: `${accent}1F`,
            borderLeft: `1.5px solid ${accent}`,
            color: accent,
            fontFamily: set.headingFont,
          }}
        >
          Heading 1
        </div>
      );
    }
    if (set.h1Style === 'underline') {
      return (
        <div
          className={`${h1Classes} font-semibold pb-[1px] truncate`}
          style={{
            color: isMono ? '#111827' : accent,
            borderBottom: `0.75px solid ${isMono ? '#111827' : accent}`,
            fontFamily: set.headingFont,
          }}
        >
          Heading 1
        </div>
      );
    }
    if (set.h1Style === 'left-bar') {
      return (
        <div
          className={`${h1Classes} font-semibold pl-1 truncate`}
          style={{
            color: accent,
            borderLeft: `1.5px solid ${accent}`,
            fontFamily: set.headingFont,
          }}
        >
          Heading 1
        </div>
      );
    }
    if (set.h1Style === 'centered') {
      return (
        <div
          className={`${h1Classes} font-semibold text-center truncate`}
          style={{ color: accent, fontFamily: set.headingFont }}
        >
          Heading 1
        </div>
      );
    }
    if (set.h1Style === 'uppercase-light') {
      return (
        <div
          className={`${h1Classes} font-semibold uppercase tracking-wider truncate`}
          style={{ color: '#334155', fontFamily: set.headingFont }}
        >
          HEADING 1
        </div>
      );
    }
    return (
      <div
        className={`${h1Classes} font-semibold truncate`}
        style={{ color: isMono ? '#111827' : '#1E293B', fontFamily: set.headingFont }}
      >
        Heading 1
      </div>
    );
  };

  return (
    <div
      className={`w-full rounded-md bg-white border border-slate-200 dark:border-slate-600/80 shadow-2xs flex flex-col justify-between overflow-hidden ${
        compact ? 'px-1.5 py-1 h-[36px]' : 'px-2 py-1.5 h-[62px]'
      }`}
    >
      <div className="space-y-[2px]">
        {renderTitle()}
        {renderHeading()}
      </div>
      <div className="space-y-[2px] pt-[1px]">
        <div className="h-[2px] w-full rounded-full bg-slate-300" />
        <div className={`h-[2px] rounded-full bg-slate-200 ${compact ? 'w-3/4' : 'w-4/5'}`} />
        {!compact && <div className="h-[2px] w-2/3 rounded-full bg-slate-200" />}
      </div>
    </div>
  );
};

/* Lightweight SVG/CSS Miniature Preview Card for the 15 Document Effects (Circle + Arrow ala MS Word) */
const EffectPreviewGlyph: React.FC<{
  preset: ShapeEffectPreset;
  accentHex: string;
  secondaryHex: string;
}> = ({ preset, accentHex, secondaryHex }) => {
  const gradId = `fx-grad-${preset}`;
  const glossId = `fx-gloss-${preset}`;

  const getVisualStyle = (): React.CSSProperties => {
    switch (preset) {
      case 'office':
        return { filter: 'drop-shadow(0 2px 3px rgba(15,23,42,0.22))' };
      case 'office-2007':
        return { filter: 'drop-shadow(1px 3px 4px rgba(15,23,42,0.34))' };
      case 'subtle-solids':
        return {};
      case 'banded-edges':
        return { filter: 'drop-shadow(0 1px 1px rgba(15,23,42,0.18))' };
      case 'smokey-glass':
        return { filter: 'drop-shadow(0 4px 6px rgba(15,23,42,0.45)) saturate(0.75) brightness(0.88)' };
      case 'glow-edge':
        return { filter: `drop-shadow(0 0 5px ${accentHex})` };
      case 'grunge-texture':
        return { filter: 'drop-shadow(2px 2px 0 rgba(15,23,42,0.35)) contrast(1.12)' };
      case 'frosted-glass':
        return { filter: 'drop-shadow(0 2px 4px rgba(15,23,42,0.14)) brightness(1.08)', opacity: 0.88 };
      case 'top-shadow':
        return { filter: 'drop-shadow(0 -3px 4px rgba(15,23,42,0.36))' };
      case 'inset':
        return { filter: 'drop-shadow(0 1px 0 rgba(255,255,255,0.75)) brightness(0.95)' };
      case 'milk-glass':
        return { filter: 'drop-shadow(0 2px 6px rgba(148,163,184,0.4)) brightness(1.14) saturate(0.7)' };
      case 'riblet':
        return { filter: 'drop-shadow(0 2px 2px rgba(15,23,42,0.26))' };
      case 'reflection':
        return { filter: 'drop-shadow(0 5px 4px rgba(15,23,42,0.16))' };
      case 'extreme-shadow':
        return { filter: 'drop-shadow(3px 6px 6px rgba(15,23,42,0.55))' };
      case 'glossy':
        return { filter: 'drop-shadow(0 3px 5px rgba(15,23,42,0.32)) saturate(1.15)' };
      default:
        return {};
    }
  };

  const hasBanded = preset === 'banded-edges' || preset === 'riblet';
  const hasDash = preset === 'grunge-texture';
  const hasGloss = preset === 'glossy' || preset === 'office-2007' || preset === 'frosted-glass' || preset === 'milk-glass';
  const hasInset = preset === 'inset';
  const hasReflection = preset === 'reflection';

  return (
    <div className="w-full h-[54px] rounded-lg bg-white border border-slate-200 dark:border-slate-600/80 flex items-center justify-center relative overflow-hidden">
      <svg
        viewBox="0 0 88 50"
        className="w-[74px] h-[44px]"
        style={getVisualStyle()}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={preset === 'smokey-glass' ? '#475569' : accentHex} stopOpacity={preset === 'frosted-glass' || preset === 'milk-glass' ? '0.68' : '0.96'} />
            <stop offset="100%" stopColor={preset === 'smokey-glass' ? '#1E293B' : secondaryHex} stopOpacity={preset === 'frosted-glass' || preset === 'milk-glass' ? '0.82' : '1'} />
          </linearGradient>
          <linearGradient id={glossId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Circle Shape */}
        <circle
          cx="24"
          cy={hasReflection ? '20' : '25'}
          r="13"
          fill={`url(#${gradId})`}
          stroke={preset === 'frosted-glass' || preset === 'milk-glass' ? '#FFFFFF' : hasBanded ? '#0F172A' : accentHex}
          strokeWidth={hasBanded ? '2.4' : preset === 'subtle-solids' ? '1' : '1.4'}
          strokeDasharray={hasDash ? '3 1.6' : undefined}
        />
        {hasBanded && (
          <circle
            cx="24"
            cy={hasReflection ? '20' : '25'}
            r="9.8"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.78"
            strokeWidth={preset === 'riblet' ? '1.6' : '1.1'}
          />
        )}
        {hasInset && (
          <circle
            cx="24"
            cy="25"
            r="11.2"
            fill="none"
            stroke="rgba(15,23,42,0.38)"
            strokeWidth="1.8"
          />
        )}
        {hasGloss && (
          <ellipse cx="24" cy={hasReflection ? '14.5' : '19.5'} rx="9.5" ry="5.5" fill={`url(#${glossId})`} />
        )}

        {/* Right Arrow Shape */}
        <path
          d={hasReflection ? 'M43 15 H61 V10 L75 20 L61 30 V25 H43 Z' : 'M43 20 H61 V15 L75 25 L61 35 V30 H43 Z'}
          fill={`url(#${gradId})`}
          stroke={preset === 'frosted-glass' || preset === 'milk-glass' ? '#FFFFFF' : hasBanded ? '#0F172A' : accentHex}
          strokeWidth={hasBanded ? '2.2' : preset === 'subtle-solids' ? '1' : '1.3'}
          strokeDasharray={hasDash ? '3 1.5' : undefined}
          strokeLinejoin="round"
        />
        {hasGloss && (
          <path
            d={hasReflection ? 'M44.5 16 H61.5 V12.5 L71 19 H44.5 Z' : 'M44.5 21 H61.5 V17.5 L71 24 H44.5 Z'}
            fill={`url(#${glossId})`}
          />
        )}

        {/* Subtle Bottom Mirror Reflection */}
        {hasReflection && (
          <g opacity="0.26" transform="translate(0, 62) scale(1, -0.55)">
            <circle cx="24" cy="20" r="13" fill={`url(#${gradId})`} />
            <path d="M43 15 H61 V10 L75 20 L61 30 V25 H43 Z" fill={`url(#${gradId})`} />
          </g>
        )}
      </svg>
    </div>
  );
};

/* Customize Document Theme Colors Modal (Portal z-[60], uses ColorPickerTrigger z-[90]) */
interface CustomizeDocColorsModalProps {
  open: boolean;
  initialPrimary: string;
  initialSecondary: string;
  initialHeading: string;
  initialLink: string;
  onClose: () => void;
  onSave: (colors: {
    primary: string;
    secondary: string;
    heading: string;
    link: string;
  }) => void;
}

const CustomizeDocColorsModal: React.FC<CustomizeDocColorsModalProps> = ({
  open,
  initialPrimary,
  initialSecondary,
  initialHeading,
  initialLink,
  onClose,
  onSave,
}) => {
  const { t } = useI18n();
  const [primary, setPrimary] = useState(initialPrimary);
  const [secondary, setSecondary] = useState(initialSecondary);
  const [heading, setHeading] = useState(initialHeading);
  const [link, setLink] = useState(initialLink);

  useEffect(() => {
    if (!open) return;
    setPrimary(initialPrimary);
    setSecondary(initialSecondary);
    setHeading(initialHeading);
    setLink(initialLink);
  }, [open, initialPrimary, initialSecondary, initialHeading, initialLink]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const softPreviewBg = computeSoftTintHex(primary);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('ribbon.design.customColorsTitle')}
      onClick={onClose}
      className="no-print m3-backdrop-animate fixed inset-0 z-[60] p-3 sm:p-4 flex items-center justify-center bg-black/45"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="m3-modal-animate w-full max-w-md max-h-[88vh] rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-2xl flex flex-col overflow-hidden font-sans text-[var(--m3-on-surface)]"
      >
        {/* Fixed Header */}
        <div className="shrink-0 px-5 py-3.5 border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Palette className="w-4 h-4 text-[var(--m3-primary)] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold truncate">{t('ribbon.design.customColorsTitle')}</h2>
              <p className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                {t('ribbon.design.customColorsSubtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('modal.common.close')}
            className="h-8 w-8 rounded-full hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Single Inner Scroll Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 space-y-4">
          {/* Live Paper Preview */}
          <div
            className="rounded-2xl border border-slate-200 dark:border-slate-600/80 bg-white p-3.5 space-y-2 shadow-2xs"
            aria-label={t('ribbon.design.customColorsPreview')}
          >
            <div className="text-sm font-bold leading-snug" style={{ color: heading }}>
              {t('ribbon.design.customColorsSampleHeading')}
            </div>
            <div
              className="rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 border-l-[3px]"
              style={{ backgroundColor: softPreviewBg, borderLeftColor: primary }}
            >
              {t('ribbon.design.customColorsSampleBody')}{' '}
              <span className="underline font-semibold" style={{ color: link }}>
                awandocs.app
              </span>
            </div>
            <div className="flex items-center gap-1.5 pt-0.5">
              {[primary, secondary, heading, link].map((hex, i) => (
                <span
                  key={`preview-sw-${i}`}
                  className="h-2.5 flex-1 rounded-sm border border-black/10"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* 4 Color Pickers */}
          <div className="space-y-2.5">
            {(
              [
                {
                  key: 'primary',
                  label: t('ribbon.design.customPrimary'),
                  value: primary,
                  reset: '#4472C4',
                  onChange: setPrimary,
                },
                {
                  key: 'secondary',
                  label: t('ribbon.design.customSecondary'),
                  value: secondary,
                  reset: '#ED7D31',
                  onChange: setSecondary,
                },
                {
                  key: 'heading',
                  label: t('ribbon.design.customHeading'),
                  value: heading,
                  reset: '#2F5597',
                  onChange: setHeading,
                },
                {
                  key: 'link',
                  label: t('ribbon.design.customLink'),
                  value: link,
                  reset: '#0563C1',
                  onChange: setLink,
                },
              ] as const
            ).map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)]"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{row.label}</div>
                  <div className="text-[10.5px] font-mono text-[var(--m3-on-surface-variant)] uppercase">
                    {row.value}
                  </div>
                </div>
                <ColorPickerTrigger
                  value={row.value}
                  onSelectColor={row.onChange}
                  resetMode="automatic"
                  resetValue={row.reset}
                  zIndexClass="z-[90]"
                  title={row.label}
                  ariaLabel={row.label}
                  className="h-8 px-2.5 shrink-0"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="shrink-0 px-5 py-3 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setPrimary('#4472C4');
              setSecondary('#ED7D31');
              setHeading('#2F5597');
              setLink('#0563C1');
            }}
            className="m3-tactile h-9 px-3 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t('ribbon.design.resetColors')}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
            >
              {t('modal.common.cancel')}
            </button>
            <button
              type="button"
              onClick={() => {
                onSave({ primary, secondary, heading, link });
                onClose();
              }}
              className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
            >
              {t('ribbon.design.applyColors')}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

interface DesignGalleryPopoversProps {
  ribbonProps: WordRibbonProps;
  openPopover: PopoverKind;
  popoverAnchor: HTMLElement | null;
  closePopover: () => void;
}

export const DesignGalleryPopovers: React.FC<DesignGalleryPopoversProps> = ({
  ribbonProps,
  openPopover,
  popoverAnchor,
  closePopover,
}) => {
  const { t, pick } = useI18n();
  const {
    pageSetup,
    onUpdatePageSetup,
    onApplyDocumentTheme,
    onResetDocumentTheme,
    onApplyStyleSet,
    onResetStyleSet,
  } = ribbonProps;

  const [customColorsOpen, setCustomColorsOpen] = useState(false);

  const activeThemeId = pageSetup.documentThemeId || '';
  const activeStyleSetId = pageSetup.docStyleSetId || 'academic-classic';
  const activePaletteId = pageSetup.docColorPaletteId || '';
  const activeEffectId = pageSetup.shapeEffectPreset || 'office';
  const baseAccent = DOC_ACCENT_HEX[pageSetup.docAccentColor || 'ocean'] || DOC_ACCENT_HEX.ocean;
  const activePrimaryHex = pageSetup.docAccentCustomHex || baseAccent.primary;
  const activeSecondaryHex = pageSetup.docAccentSecondaryHex || activePrimaryHex;
  const activeHeadingHex = pageSetup.docHeadingColorHex || activePrimaryHex;
  const activeLinkHex = pageSetup.docLinkColorHex || activePrimaryHex;

  return (
    <>
      {/* 1. DOCUMENT THEMES GALLERY (12 PRESETS, 4-COLUMN MINI PAGE CARDS WITH 6 COLOR SWATCHES) */}
      <RibbonPortalPopover
        open={openPopover === 'docThemes'}
        anchorEl={popoverAnchor}
        widthPx={476}
        role="dialog"
        ariaLabel={t('ribbon.design.themesGalleryTitle')}
        customScroll
      >
        <div className="shrink-0 px-3 pt-3 pb-2 border-b border-[var(--m3-outline-variant)]/70">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
            {t('ribbon.design.themesGalleryTitle')}
          </div>
          <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]/85 mt-0.5">
            {t('ribbon.design.themesGalleryHint')}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3">
          <div className="grid grid-cols-4 gap-2">
            {DOCUMENT_THEMES.map((theme) => {
              const isSelected = activeThemeId === theme.id;
              const themeLabel = pick(theme.label, theme.labelEn);
              const themeDesc = pick(theme.desc, theme.descEn);
              return (
                <button
                  key={theme.id}
                  type="button"
                  title={`${themeLabel} (${themeDesc})`}
                  aria-label={`${themeLabel}: ${themeDesc}`}
                  onClick={() => {
                    onApplyDocumentTheme?.(theme);
                    closePopover();
                  }}
                  className={`m3-tactile p-1.5 rounded-xl border flex flex-col items-center gap-1.5 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] ring-1 ring-inset ring-[var(--m3-primary)]/40'
                      : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)]/75 hover:border-[var(--m3-primary)]'
                  }`}
                >
                  <div className="w-full h-[66px] rounded-lg bg-white border border-slate-200 dark:border-slate-600/80 p-1.5 flex flex-col justify-between shadow-2xs relative overflow-hidden">
                    {isSelected && (
                      <span className="absolute top-1 right-1 h-3.5 w-3.5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                    <div className="flex items-baseline gap-0.5 leading-none pt-0.5">
                      <span
                        className="text-[18px] font-bold leading-none"
                        style={{ fontFamily: theme.headingFont, color: theme.accentHex }}
                      >
                        A
                      </span>
                      <span
                        className="text-[14px] font-medium leading-none text-slate-800"
                        style={{ fontFamily: theme.fontFamily }}
                      >
                        a
                      </span>
                    </div>
                    <div className="space-y-[2.5px]">
                      <div className="h-[2px] w-full rounded-full bg-slate-300" />
                      <div className="h-[2px] w-3/4 rounded-full bg-slate-200" />
                    </div>
                    <div className="grid grid-cols-6 gap-[2px] pt-0.5">
                      {theme.swatches.map((hex, i) => (
                        <span
                          key={`${theme.id}-sw-${i}`}
                          aria-hidden="true"
                          className="h-2 w-full rounded-[1.5px] border border-black/10"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <span className="text-[10.5px] font-semibold text-[var(--m3-on-surface)] truncate w-full text-center leading-tight">
                    {themeLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="shrink-0 px-2.5 py-2 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]">
          <button
            type="button"
            onClick={() => {
              onResetDocumentTheme?.();
              closePopover();
            }}
            className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)]/65 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />
            <span>{t('ribbon.design.resetTheme')}</span>
          </button>
        </div>
      </RibbonPortalPopover>

      {/* 2. DOCUMENT FORMATTING / STYLE SETS GALLERY (10 MINIATURE A4 CARDS) */}
      <RibbonPortalPopover
        open={openPopover === 'docStyleSets'}
        anchorEl={popoverAnchor}
        widthPx={500}
        role="dialog"
        ariaLabel={t('ribbon.design.styleSetsGalleryTitle')}
        customScroll
      >
        <div className="shrink-0 px-3 pt-3 pb-2 border-b border-[var(--m3-outline-variant)]/70">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
            {t('ribbon.design.styleSetsGalleryTitle')}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3">
          <div className="grid grid-cols-4 gap-2">
            {STYLE_SETS.map((set) => {
              const isSelected = activeStyleSetId === set.id;
              const setLabel = pick(set.label, set.labelEn);
              const setDesc = pick(set.desc, set.descEn);
              return (
                <button
                  key={set.id}
                  type="button"
                  title={`${setLabel}: ${setDesc}`}
                  aria-label={`${setLabel}: ${setDesc}`}
                  onClick={() => {
                    onApplyStyleSet(set.id);
                    closePopover();
                  }}
                  className={`m3-tactile p-1.5 rounded-xl border flex flex-col items-center gap-1.5 cursor-pointer transition-colors relative ${
                    isSelected
                      ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] ring-1 ring-inset ring-[var(--m3-primary)]/40'
                      : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)]/75 hover:border-[var(--m3-primary)]'
                  }`}
                >
                  <div className="w-full relative">
                    <StyleSetMiniPaper set={set} />
                    {isSelected && (
                      <span className="absolute top-1 right-1 h-3.5 w-3.5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-semibold text-[var(--m3-on-surface)] truncate w-full text-center leading-tight">
                    {setLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="shrink-0 px-2.5 py-2 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]">
          <button
            type="button"
            onClick={() => {
              onResetStyleSet?.();
              closePopover();
            }}
            className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)]/65 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />
            <span>{t('ribbon.design.resetStyleSet')}</span>
          </button>
        </div>
      </RibbonPortalPopover>

      {/* 3. DOCUMENT COLORS GALLERY (18 MS WORD 6-SWATCH PALETTES + CUSTOMIZE COLORS FOOTER) */}
      <RibbonPortalPopover
        open={openPopover === 'docColors'}
        anchorEl={popoverAnchor}
        widthPx={304}
        role="dialog"
        ariaLabel={t('ribbon.design.colorsGalleryTitle')}
        customScroll
      >
        <div className="shrink-0 px-3 pt-2.5 pb-2 border-b border-[var(--m3-outline-variant)]/70">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
            {t('ribbon.design.colorsGalleryTitle')}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-1.5 space-y-0.5">
          {DOC_COLOR_PALETTES.map((pal) => {
            const isSelected = activePaletteId === pal.id;
            const palLabel = pick(pal.label, pal.labelEn);
            return (
              <button
                key={pal.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onUpdatePageSetup({
                    docColorPaletteId: pal.id,
                    docAccentCustomHex: pal.primary,
                    docAccentSecondaryHex: pal.secondary,
                    docHeadingColorHex: pal.heading,
                    docLinkColorHex: pal.link,
                    docAccentSoftHex: pal.softBg,
                  });
                  closePopover();
                }}
                className={`m3-tactile w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-xl text-xs cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-semibold'
                    : 'hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface)] font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="inline-flex items-center p-[2px] rounded-md bg-white border border-slate-300 dark:border-slate-600 shrink-0 shadow-2xs"
                    aria-hidden="true"
                  >
                    {pal.swatches.map((hex, idx) => (
                      <span
                        key={`${pal.id}-sw-${idx}`}
                        className="w-3 h-3.5 first:rounded-l-[3px] last:rounded-r-[3px]"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                  <span className="truncate">{palLabel}</span>
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />}
              </button>
            );
          })}
        </div>

        <div className="shrink-0 p-1.5 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]">
          <button
            type="button"
            onClick={() => {
              closePopover();
              setCustomColorsOpen(true);
            }}
            className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)]/70 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>{t('ribbon.design.customizeColors')}</span>
          </button>
        </div>
      </RibbonPortalPopover>

      {/* 4. DOCUMENT EFFECTS GALLERY (15 MS WORD PRESETS IN 4-COLUMN VISUAL CARD GRID) */}
      <RibbonPortalPopover
        open={openPopover === 'shapeEffects'}
        anchorEl={popoverAnchor}
        widthPx={468}
        role="dialog"
        ariaLabel={t('ribbon.design.effectsGalleryTitle')}
        customScroll
      >
        <div className="shrink-0 px-3 pt-2.5 pb-2 border-b border-[var(--m3-outline-variant)]/70">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
            {t('ribbon.design.effectsGalleryTitle')}
          </div>
          <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]/85 mt-0.5">
            {t('ribbon.design.effectsGalleryHint')}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3">
          <div className="grid grid-cols-4 gap-2">
            {DOC_EFFECT_PRESETS.map((fx) => {
              const isSelected = activeEffectId === fx.id;
              const fxLabel = pick(fx.label, fx.labelEn);
              const fxDesc = pick(fx.desc, fx.descEn);
              return (
                <button
                  key={fx.id}
                  type="button"
                  title={`${fxLabel}: ${fxDesc}`}
                  aria-label={`${fxLabel}: ${fxDesc}`}
                  onClick={() => {
                    onUpdatePageSetup({ shapeEffectPreset: fx.id });
                    closePopover();
                  }}
                  className={`m3-tactile p-1.5 rounded-xl border flex flex-col items-center gap-1.5 cursor-pointer transition-colors relative ${
                    isSelected
                      ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] ring-1 ring-inset ring-[var(--m3-primary)]/40'
                      : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)]/75 hover:border-[var(--m3-primary)]'
                  }`}
                >
                  <div className="w-full relative">
                    <EffectPreviewGlyph
                      preset={fx.id}
                      accentHex={activePrimaryHex}
                      secondaryHex={activeSecondaryHex}
                    />
                    {isSelected && (
                      <span className="absolute top-1 right-1 h-3.5 w-3.5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-semibold text-[var(--m3-on-surface)] truncate w-full text-center leading-tight">
                    {fxLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="shrink-0 px-2.5 py-2 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]">
          <button
            type="button"
            onClick={() => {
              onUpdatePageSetup({ shapeEffectPreset: 'clean' });
              closePopover();
            }}
            className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)]/65 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />
            <span>{t('ribbon.design.resetEffects')}</span>
          </button>
        </div>
      </RibbonPortalPopover>

      {/* Customize Document Theme Colors Modal */}
      <CustomizeDocColorsModal
        open={customColorsOpen}
        initialPrimary={activePrimaryHex}
        initialSecondary={activeSecondaryHex}
        initialHeading={activeHeadingHex}
        initialLink={activeLinkHex}
        onClose={() => setCustomColorsOpen(false)}
        onSave={({ primary, secondary, heading, link }) => {
          onUpdatePageSetup({
            docColorPaletteId: 'custom',
            docAccentCustomHex: primary,
            docAccentSecondaryHex: secondary,
            docHeadingColorHex: heading,
            docLinkColorHex: link,
            docAccentSoftHex: computeSoftTintHex(primary),
          });
        }}
      />
    </>
  );
};
