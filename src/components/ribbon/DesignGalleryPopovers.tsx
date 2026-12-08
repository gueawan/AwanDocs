import React from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { useI18n } from '../../i18n';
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
    onApplyDocumentTheme,
    onResetDocumentTheme,
    onApplyStyleSet,
    onResetStyleSet,
  } = ribbonProps;

  const activeThemeId = pageSetup.documentThemeId || '';
  const activeStyleSetId = pageSetup.docStyleSetId || 'academic-classic';

  return (
    <>
      {/* 1. DOCUMENT THEMES GALLERY (12 PRESETS, 4-COLUMN MINI PAGE CARDS WITH 6 COLOR SWATCHES) */}
      <RibbonPortalPopover
        open={openPopover === 'docThemes'}
        anchorEl={popoverAnchor}
        widthPx={476}
        role="dialog"
        ariaLabel={t('ribbon.design.themesGalleryTitle')}
        className="p-3 space-y-2.5"
      >
        <div className="px-0.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
            {t('ribbon.design.themesGalleryTitle')}
          </div>
          <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]/85 mt-0.5">
            {t('ribbon.design.themesGalleryHint')}
          </div>
        </div>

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
                {/* Miniature Document Page Card (Always white paper surface for accurate preview) */}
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
                  {/* 6-Swatch Color Palette Bar */}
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

        {/* Footer: Reset to Default Theme */}
        <div className="pt-2 border-t border-[var(--m3-outline-variant)]">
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
        className="p-3 space-y-2.5"
      >
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-0.5">
          {t('ribbon.design.styleSetsGalleryTitle')}
        </div>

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

        {/* Footer: Reset to Default Style Set */}
        <div className="pt-2 border-t border-[var(--m3-outline-variant)]">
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
    </>
  );
};
