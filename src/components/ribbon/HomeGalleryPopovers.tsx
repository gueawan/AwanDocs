import React, { useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  Grid3x3,
  Hash,
  IndentDecrease,
  IndentIncrease,
  Plus,
  RemoveFormatting,
  SlidersHorizontal,
} from 'lucide-react';
import { useI18n, type TranslationKey } from '../../i18n';
import {
  BulletPresetId,
  LINE_SPACINGS,
  MultilevelPresetId,
  NumberingPresetId,
  ParagraphBorderStyle,
  PopoverKind,
  RibbonPortalPopover,
  VISUAL_STYLES,
  WordRibbonProps,
} from './RibbonControls';

const RECENT_BULLETS_KEY = 'awandocs_recent_bullets_v1';

interface RecentBulletEntry {
  id: string;
  preset: Exclude<BulletPresetId, 'none'>;
  glyph: string;
  custom?: boolean;
}

const DEFAULT_RECENT_BULLETS: RecentBulletEntry[] = [
  { id: 'disc', preset: 'disc', glyph: '●' },
  { id: 'circle', preset: 'circle', glyph: '○' },
  { id: 'check', preset: 'check', glyph: '✓' },
];

function loadRecentBullets(): RecentBulletEntry[] {
  if (typeof window === 'undefined') return DEFAULT_RECENT_BULLETS;
  try {
    const raw = window.localStorage.getItem(RECENT_BULLETS_KEY);
    if (!raw) return DEFAULT_RECENT_BULLETS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, 4);
  } catch {
    // ignore storage errors
  }
  return DEFAULT_RECENT_BULLETS;
}

function saveRecentBullets(entries: RecentBulletEntry[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RECENT_BULLETS_KEY, JSON.stringify(entries.slice(0, 4)));
  } catch {
    // ignore storage errors
  }
}

const BULLET_LIBRARY_ITEMS: Array<{
  preset: BulletPresetId;
  glyph: string;
  labelKey: TranslationKey;
}> = [
  { preset: 'none', glyph: '', labelKey: 'ribbon.gallery.none' },
  { preset: 'disc', glyph: '●', labelKey: 'ribbon.gallery.bullet.disc' },
  { preset: 'circle', glyph: '○', labelKey: 'ribbon.gallery.bullet.circle' },
  { preset: 'square', glyph: '■', labelKey: 'ribbon.gallery.bullet.square' },
  { preset: 'diamond', glyph: '❖', labelKey: 'ribbon.gallery.bullet.diamond' },
  { preset: 'arrow', glyph: '➢', labelKey: 'ribbon.gallery.bullet.arrow' },
  { preset: 'check', glyph: '✓', labelKey: 'ribbon.gallery.bullet.check' },
];

const QUICK_CUSTOM_BULLETS = ['★', '▸', '–', '♦', '➜', '✦'];

const NUMBERING_LIBRARY_ITEMS: Array<{
  preset: NumberingPresetId;
  rows: [string, string, string] | null;
  label: string;
}> = [
  { preset: 'none', rows: null, label: 'None' },
  { preset: 'decimal', rows: ['1.', '2.', '3.'], label: '1. 2. 3.' },
  { preset: 'decimal-paren', rows: ['1)', '2)', '3)'], label: '1) 2) 3)' },
  { preset: 'upper-roman', rows: ['I.', 'II.', 'III.'], label: 'I. II. III.' },
  { preset: 'upper-alpha', rows: ['A.', 'B.', 'C.'], label: 'A. B. C.' },
  { preset: 'lower-alpha-paren', rows: ['a)', 'b)', 'c)'], label: 'a) b) c)' },
  { preset: 'lower-alpha', rows: ['a.', 'b.', 'c.'], label: 'a. b. c.' },
  { preset: 'lower-roman', rows: ['i.', 'ii.', 'iii.'], label: 'i. ii. iii.' },
];

const MULTILEVEL_LIBRARY_ITEMS: Array<{
  preset: MultilevelPresetId;
  labelKey: TranslationKey;
  tiers: Array<{ indent: number; marker: string; accent?: boolean }> | null;
}> = [
  { preset: 'none', labelKey: 'ribbon.gallery.none', tiers: null },
  {
    preset: 'paren-nested',
    labelKey: 'ribbon.gallery.multilevel.paren',
    tiers: [
      { indent: 0, marker: '1)' },
      { indent: 8, marker: 'a)' },
      { indent: 16, marker: 'i)' },
    ],
  },
  {
    preset: 'decimal-nested',
    labelKey: 'ribbon.gallery.multilevel.decimal',
    tiers: [
      { indent: 0, marker: '1.' },
      { indent: 7, marker: '1.1.' },
      { indent: 14, marker: '1.1.1.' },
    ],
  },
  {
    preset: 'symbol-nested',
    labelKey: 'ribbon.gallery.multilevel.symbol',
    tiers: [
      { indent: 0, marker: '❖' },
      { indent: 8, marker: '➢' },
      { indent: 16, marker: '▪' },
    ],
  },
  {
    preset: 'article-section',
    labelKey: 'ribbon.gallery.multilevel.article',
    tiers: [
      { indent: 0, marker: 'Art. I', accent: true },
      { indent: 6, marker: 'Sec 1.01' },
      { indent: 12, marker: '(a)' },
    ],
  },
  {
    preset: 'heading-numbered',
    labelKey: 'ribbon.gallery.multilevel.heading',
    tiers: [
      { indent: 0, marker: '1 H1', accent: true },
      { indent: 6, marker: '1.1 H2', accent: true },
      { indent: 12, marker: '1.1.1' },
    ],
  },
];

/* Crisp 16x16 SVG Border Icons responsive to Light/Dark Mode & Material 3 */
const BorderGlyphIcon: React.FC<{ kind: ParagraphBorderStyle }> = ({ kind }) => {
  const inactive = 'currentColor';
  const active = 'var(--m3-primary)';

  if (kind === 'horizontal-line') {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
        <line x1="1.5" y1="8" x2="14.5" y2="8" stroke={active} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  const hasTop = kind === 'top' || kind === 'all' || kind === 'outside';
  const hasBottom = kind === 'bottom' || kind === 'all' || kind === 'outside';
  const hasLeft = kind === 'left' || kind === 'all' || kind === 'outside';
  const hasRight = kind === 'right' || kind === 'all' || kind === 'outside';
  const hasInH = kind === 'all' || kind === 'inside' || kind === 'inside-h';
  const hasInV = kind === 'all' || kind === 'inside' || kind === 'inside-v';

  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
      {/* Subtle dashed grid skeleton */}
      <rect
        x="2"
        y="2"
        width="12"
        height="12"
        fill="none"
        stroke={inactive}
        strokeOpacity="0.32"
        strokeWidth="1"
        strokeDasharray="1.5 1.5"
      />
      <line x1="2" y1="8" x2="14" y2="8" stroke={inactive} strokeOpacity="0.28" strokeWidth="1" strokeDasharray="1.5 1.5" />
      <line x1="8" y1="2" x2="8" y2="14" stroke={inactive} strokeOpacity="0.28" strokeWidth="1" strokeDasharray="1.5 1.5" />
      {/* Active solid edges */}
      {hasTop && <line x1="1.5" y1="2" x2="14.5" y2="2" stroke={active} strokeWidth="1.75" />}
      {hasBottom && <line x1="1.5" y1="14" x2="14.5" y2="14" stroke={active} strokeWidth="1.75" />}
      {hasLeft && <line x1="2" y1="1.5" x2="2" y2="14.5" stroke={active} strokeWidth="1.75" />}
      {hasRight && <line x1="14" y1="1.5" x2="14" y2="14.5" stroke={active} strokeWidth="1.75" />}
      {hasInH && <line x1="2" y1="8" x2="14" y2="8" stroke={active} strokeWidth="1.6" />}
      {hasInV && <line x1="8" y1="2" x2="8" y2="14" stroke={active} strokeWidth="1.6" />}
    </svg>
  );
};

interface HomeGalleryPopoversProps {
  ribbonProps: WordRibbonProps;
  openPopover: PopoverKind;
  popoverAnchor: HTMLElement | null;
  closePopover: () => void;
}

export const HomeGalleryPopovers: React.FC<HomeGalleryPopoversProps> = ({
  ribbonProps,
  openPopover,
  popoverAnchor,
  closePopover,
}) => {
  const { t, pick } = useI18n();
  const {
    pageSetup,
    showGridlines,
    onToggleGridlines,
    onExecCommand,
    onApplyBulletStyle,
    onInsertNumberingStyle,
    onSetNumberingValue,
    onApplyMultilevelStyle,
    onChangeLineSpacing,
    onToggleParagraphSpace,
    onOpenParagraphModal,
    onApplyParagraphBorder,
    onApplyVisualStyle,
    activeVisualStyle,
    onClearFormatting,
  } = ribbonProps;

  const [recentBullets, setRecentBullets] = useState<RecentBulletEntry[]>(loadRecentBullets);
  const [customBulletOpen, setCustomBulletOpen] = useState(false);
  const [customBulletInput, setCustomBulletInput] = useState('★');
  const [setNumValueOpen, setSetNumValueOpen] = useState(false);
  const [numStartInput, setNumStartInput] = useState('1');

  const recordRecentBullet = (preset: Exclude<BulletPresetId, 'none'>, glyph: string, custom = false) => {
    const id = custom ? `custom:${glyph}` : preset;
    setRecentBullets((prev) => {
      const next = [{ id, preset, glyph, custom }, ...prev.filter((item) => item.id !== id)].slice(0, 4);
      saveRecentBullets(next);
      return next;
    });
  };

  const triggerBullet = (preset: BulletPresetId, customGlyph?: string) => {
    if (preset !== 'none') {
      const found = BULLET_LIBRARY_ITEMS.find((b) => b.preset === preset);
      recordRecentBullet(preset, customGlyph || found?.glyph || '●', Boolean(customGlyph));
    }
    if (onApplyBulletStyle) {
      onApplyBulletStyle(preset, customGlyph);
    } else {
      onExecCommand('insertUnorderedList');
    }
    closePopover();
  };

  const hasSpaceBefore = (pageSetup.paragraphSpacingBeforePt || 0) > 0;
  const hasSpaceAfter = (pageSetup.paragraphSpacingAfterPt ?? 6) > 0;

  return (
    <>
      {/* 1. BULLET LIBRARY */}
      <RibbonPortalPopover
        open={openPopover === 'bulletLibrary'}
        anchorEl={popoverAnchor}
        widthPx={292}
        role="dialog"
        ariaLabel={t('ribbon.gallery.bulletLibrary')}
        className="p-2.5 space-y-2.5"
      >
        {/* Recently Used */}
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1 mb-1.5">
            {t('ribbon.gallery.recentlyUsed')}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {recentBullets.map((item) => (
              <button
                key={item.id}
                type="button"
                title={item.glyph}
                aria-label={item.glyph}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => triggerBullet(item.preset, item.custom ? item.glyph : undefined)}
                className="m3-tactile h-12 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)]/50 px-2 py-1.5 flex flex-col justify-center gap-1 cursor-pointer transition-colors"
              >
                {[0, 1, 2].map((row) => (
                  <div key={row} className="flex items-center gap-1.5">
                    <span className="text-[9px] leading-none text-[var(--m3-primary)] w-2.5 text-center shrink-0">
                      {item.glyph}
                    </span>
                    <span className="h-[2px] flex-1 rounded-full bg-[var(--m3-on-surface-variant)]/40" />
                  </div>
                ))}
              </button>
            ))}
          </div>
        </div>

        {/* Bullet Library Grid */}
        <div className="pt-2 border-t border-[var(--m3-outline-variant)]">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1 mb-1.5">
            {t('ribbon.gallery.bulletLibrary')}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {BULLET_LIBRARY_ITEMS.map((item) => (
              <button
                key={item.preset}
                type="button"
                title={t(item.labelKey)}
                aria-label={t(item.labelKey)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => triggerBullet(item.preset)}
                className="m3-tactile h-14 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)]/50 px-2 py-1.5 flex flex-col justify-center gap-1 cursor-pointer transition-colors"
              >
                {item.preset === 'none' ? (
                  <span className="text-[10.5px] font-semibold text-[var(--m3-on-surface-variant)] text-center leading-tight">
                    {t('ribbon.gallery.none')}
                  </span>
                ) : (
                  [0, 1, 2].map((row) => (
                    <div key={row} className="flex items-center gap-1.5">
                      <span className="text-[9px] leading-none text-[var(--m3-on-surface)] w-2.5 text-center shrink-0">
                        {item.glyph}
                      </span>
                      <span className="h-[2px] flex-1 rounded-full bg-[var(--m3-on-surface-variant)]/40" />
                    </div>
                  ))
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Footer Actions: Change List Level + Define New Bullet */}
        <div className="pt-2 border-t border-[var(--m3-outline-variant)] space-y-1">
          <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-xl bg-[var(--m3-surface-container-low)]">
            <span className="text-xs font-semibold text-[var(--m3-on-surface)]">
              {t('ribbon.gallery.changeListLevel')}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                title={t('ribbon.gallery.levelDecrease')}
                aria-label={t('ribbon.gallery.levelDecrease')}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onExecCommand('outdent')}
                className="m3-tactile h-7 w-7 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] hover:border-[var(--m3-primary)] flex items-center justify-center cursor-pointer"
              >
                <IndentDecrease className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title={t('ribbon.gallery.levelIncrease')}
                aria-label={t('ribbon.gallery.levelIncrease')}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onExecCommand('indent')}
                className="m3-tactile h-7 w-7 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] hover:border-[var(--m3-primary)] flex items-center justify-center cursor-pointer"
              >
                <IndentIncrease className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCustomBulletOpen((o) => !o)}
            className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)]/60 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>{t('ribbon.gallery.defineNewBullet')}</span>
          </button>

          {customBulletOpen && (
            <div className="p-2 rounded-xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] space-y-2">
              <div className="flex items-center gap-1 flex-wrap">
                {QUICK_CUSTOM_BULLETS.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => setCustomBulletInput(sym)}
                    className={`h-7 w-7 rounded-lg border text-xs flex items-center justify-center cursor-pointer ${
                      customBulletInput === sym
                        ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                        : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] hover:border-[var(--m3-primary)]'
                    }`}
                  >
                    {sym}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={3}
                  value={customBulletInput}
                  onChange={(e) => setCustomBulletInput(e.target.value)}
                  placeholder={t('ribbon.gallery.customBulletPlaceholder')}
                  className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-xs text-[var(--m3-on-surface)] focus:border-[var(--m3-primary)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = customBulletInput.trim();
                    if (!clean) return;
                    triggerBullet('disc', clean);
                    setCustomBulletOpen(false);
                  }}
                  className="m3-tactile h-8 px-3 rounded-lg bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
                >
                  {t('ribbon.gallery.apply')}
                </button>
              </div>
            </div>
          )}
        </div>
      </RibbonPortalPopover>

      {/* 2. NUMBERING LIBRARY */}
      <RibbonPortalPopover
        open={openPopover === 'numberingStyle'}
        anchorEl={popoverAnchor}
        widthPx={292}
        role="dialog"
        ariaLabel={t('ribbon.gallery.numberingLibrary')}
        className="p-2.5 space-y-2.5"
      >
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1 mb-1.5">
            {t('ribbon.gallery.numberingLibrary')}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {NUMBERING_LIBRARY_ITEMS.map((item) => (
              <button
                key={item.preset}
                type="button"
                title={item.preset === 'none' ? t('ribbon.gallery.none') : item.label}
                aria-label={item.preset === 'none' ? t('ribbon.gallery.none') : item.label}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (onInsertNumberingStyle) onInsertNumberingStyle(item.preset);
                  else onExecCommand('insertOrderedList');
                  closePopover();
                }}
                className="m3-tactile h-[62px] rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)]/50 px-2 py-1.5 flex flex-col justify-center gap-1 cursor-pointer transition-colors"
              >
                {item.rows === null ? (
                  <span className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)] text-center">
                    {t('ribbon.gallery.none')}
                  </span>
                ) : (
                  item.rows.map((prefix) => (
                    <div key={prefix} className="flex items-center gap-1.5">
                      <span className="text-[9.5px] font-mono font-semibold leading-none text-[var(--m3-on-surface)] w-4 text-right shrink-0">
                        {prefix}
                      </span>
                      <span className="h-[2px] flex-1 rounded-full bg-[var(--m3-on-surface-variant)]/40" />
                    </div>
                  ))
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Footer: Change List Level + Set Numbering Value */}
        <div className="pt-2 border-t border-[var(--m3-outline-variant)] space-y-1">
          <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-xl bg-[var(--m3-surface-container-low)]">
            <span className="text-xs font-semibold text-[var(--m3-on-surface)]">
              {t('ribbon.gallery.changeListLevel')}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                title={t('ribbon.gallery.levelDecrease')}
                aria-label={t('ribbon.gallery.levelDecrease')}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onExecCommand('outdent')}
                className="m3-tactile h-7 w-7 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] hover:border-[var(--m3-primary)] flex items-center justify-center cursor-pointer"
              >
                <IndentDecrease className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title={t('ribbon.gallery.levelIncrease')}
                aria-label={t('ribbon.gallery.levelIncrease')}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onExecCommand('indent')}
                className="m3-tactile h-7 w-7 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] hover:border-[var(--m3-primary)] flex items-center justify-center cursor-pointer"
              >
                <IndentIncrease className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSetNumValueOpen((o) => !o)}
            className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)]/60 cursor-pointer"
          >
            <Hash className="w-3.5 h-3.5 shrink-0" />
            <span>{t('ribbon.gallery.setNumberingValue')}</span>
          </button>

          {setNumValueOpen && (
            <div className="p-2 rounded-xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] flex items-center gap-2">
              <label htmlFor="numbering-start-val" className="text-[11px] font-medium text-[var(--m3-on-surface-variant)] whitespace-nowrap">
                {t('ribbon.gallery.startAtLabel')}
              </label>
              <input
                id="numbering-start-val"
                type="number"
                min={1}
                max={999}
                value={numStartInput}
                onChange={(e) => setNumStartInput(e.target.value)}
                className="w-16 h-8 px-2 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-xs font-mono tabular-nums text-[var(--m3-on-surface)] focus:border-[var(--m3-primary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  onSetNumberingValue?.(Number(numStartInput) || 1);
                  setSetNumValueOpen(false);
                  closePopover();
                }}
                className="m3-tactile h-8 px-3 rounded-lg bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer ml-auto"
              >
                {t('ribbon.gallery.apply')}
              </button>
            </div>
          )}
        </div>
      </RibbonPortalPopover>

      {/* 3. MULTILEVEL LIST LIBRARY */}
      <RibbonPortalPopover
        open={openPopover === 'multilevelLibrary'}
        anchorEl={popoverAnchor}
        widthPx={312}
        role="dialog"
        ariaLabel={t('ribbon.gallery.multilevelLibrary')}
        className="p-2.5 space-y-2"
      >
        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1">
          {t('ribbon.gallery.multilevelLibrary')}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {MULTILEVEL_LIBRARY_ITEMS.map((item) => (
            <button
              key={item.preset}
              type="button"
              title={t(item.labelKey)}
              aria-label={t(item.labelKey)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onApplyMultilevelStyle?.(item.preset);
                closePopover();
              }}
              className="m3-tactile h-[68px] rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)]/50 px-2 py-1.5 flex flex-col justify-center gap-1 cursor-pointer transition-colors"
            >
              {item.tiers === null ? (
                <span className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)] text-center">
                  {t('ribbon.gallery.none')}
                </span>
              ) : (
                item.tiers.map((tier, idx) => (
                  <div
                    key={idx}
                    style={{ paddingLeft: `${tier.indent}px` }}
                    className="flex items-center gap-1"
                  >
                    <span
                      className={`text-[8.5px] font-mono font-semibold leading-none whitespace-nowrap shrink-0 ${
                        tier.accent ? 'text-[var(--m3-primary)]' : 'text-[var(--m3-on-surface)]'
                      }`}
                    >
                      {item.preset === 'article-section' && idx === 0
                        ? pick('Bab I', 'Art. I')
                        : item.preset === 'article-section' && idx === 1
                          ? pick('Ps 1.01', 'Sec 1.01')
                          : tier.marker}
                    </span>
                    <span className="h-[2px] flex-1 min-w-[8px] rounded-full bg-[var(--m3-on-surface-variant)]/40" />
                  </div>
                ))
              )}
            </button>
          ))}
        </div>
        <div className="pt-1.5 border-t border-[var(--m3-outline-variant)] flex items-center justify-between gap-2 px-1">
          <span className="text-[11px] font-medium text-[var(--m3-on-surface-variant)]">
            {t('ribbon.gallery.changeListLevel')}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              title={t('ribbon.gallery.levelDecrease')}
              aria-label={t('ribbon.gallery.levelDecrease')}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onExecCommand('outdent')}
              className="m3-tactile h-7 w-7 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] hover:border-[var(--m3-primary)] flex items-center justify-center cursor-pointer"
            >
              <IndentDecrease className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title={t('ribbon.gallery.levelIncrease')}
              aria-label={t('ribbon.gallery.levelIncrease')}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onExecCommand('indent')}
              className="m3-tactile h-7 w-7 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] hover:border-[var(--m3-primary)] flex items-center justify-center cursor-pointer"
            >
              <IndentIncrease className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </RibbonPortalPopover>

      {/* 4. LINE & PARAGRAPH SPACING */}
      <RibbonPortalPopover
        open={openPopover === 'lineSpacing'}
        anchorEl={popoverAnchor}
        widthPx={252}
        role="menu"
        ariaLabel={t('ribbon.gallery.lineSpacingTitle')}
        className="p-1.5 space-y-0.5"
      >
        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-2.5 py-1">
          {t('ribbon.gallery.lineSpacingTitle')}
        </div>
        {LINE_SPACINGS.map((sp) => {
          const selected = Math.abs(pageSetup.defaultLineSpacing - sp.value) < 0.05;
          return (
            <button
              key={sp.value}
              type="button"
              role="menuitemradio"
              aria-checked={selected}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChangeLineSpacing(sp.value);
                closePopover();
              }}
              className={`m3-tactile w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs cursor-pointer ${
                selected
                  ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-bold'
                  : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] font-medium'
              }`}
            >
              <span>
                <span className="font-mono inline-block w-9">{sp.label}</span>
                <span className="text-[11px] opacity-80">{pick(sp.desc, sp.descEn)}</span>
              </span>
              {selected && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />}
            </button>
          );
        })}

        <div className="my-1 border-t border-[var(--m3-outline-variant)]" />

        <button
          type="button"
          role="menuitem"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            onToggleParagraphSpace?.('before');
            closePopover();
          }}
          className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs font-medium text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
        >
          <ArrowUpFromLine className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />
          <span className="truncate">
            {hasSpaceBefore
              ? t('ribbon.gallery.removeSpaceBefore')
              : t('ribbon.gallery.addSpaceBefore')}
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            onToggleParagraphSpace?.('after');
            closePopover();
          }}
          className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs font-medium text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
        >
          <ArrowDownToLine className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />
          <span className="truncate">
            {hasSpaceAfter
              ? t('ribbon.gallery.removeSpaceAfter')
              : t('ribbon.gallery.addSpaceAfter')}
          </span>
        </button>

        {onOpenParagraphModal && (
          <>
            <div className="my-1 border-t border-[var(--m3-outline-variant)]" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                closePopover();
                onOpenParagraphModal();
              }}
              className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)]/60 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>{t('ribbon.gallery.lineSpacingOptions')}</span>
            </button>
          </>
        )}
      </RibbonPortalPopover>

      {/* 5. BORDERS DROPDOWN (WITH MINI SVG BORDER ICONS) */}
      <RibbonPortalPopover
        open={openPopover === 'borders'}
        anchorEl={popoverAnchor}
        widthPx={244}
        role="menu"
        ariaLabel={t('ribbon.gallery.bordersTitle')}
        className="p-1.5 space-y-0.5"
      >
        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-2.5 py-1">
          {t('ribbon.gallery.bordersTitle')}
        </div>
        {(
          [
            ['bottom', 'ribbon.gallery.border.bottom'],
            ['top', 'ribbon.gallery.border.top'],
            ['left', 'ribbon.gallery.border.left'],
            ['right', 'ribbon.gallery.border.right'],
          ] as Array<[ParagraphBorderStyle, TranslationKey]>
        ).map(([id, key]) => (
          <button
            key={id}
            type="button"
            role="menuitem"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onApplyParagraphBorder(id);
              closePopover();
            }}
            className="m3-tactile w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-left text-xs font-medium text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)]/65 cursor-pointer"
          >
            <BorderGlyphIcon kind={id} />
            <span>{t(key)}</span>
          </button>
        ))}

        <div className="my-1 border-t border-[var(--m3-outline-variant)]" />

        {(
          [
            ['none', 'ribbon.gallery.border.none'],
            ['all', 'ribbon.gallery.border.all'],
            ['outside', 'ribbon.gallery.border.outside'],
            ['inside', 'ribbon.gallery.border.inside'],
            ['inside-h', 'ribbon.gallery.border.insideH'],
            ['inside-v', 'ribbon.gallery.border.insideV'],
          ] as Array<[ParagraphBorderStyle, TranslationKey]>
        ).map(([id, key]) => (
          <button
            key={id}
            type="button"
            role="menuitem"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onApplyParagraphBorder(id);
              closePopover();
            }}
            className="m3-tactile w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-left text-xs font-medium text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)]/65 cursor-pointer"
          >
            <BorderGlyphIcon kind={id} />
            <span>{t(key)}</span>
          </button>
        ))}

        <div className="my-1 border-t border-[var(--m3-outline-variant)]" />

        <button
          type="button"
          role="menuitem"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            onApplyParagraphBorder('horizontal-line');
            closePopover();
          }}
          className="m3-tactile w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-left text-xs font-medium text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)]/65 cursor-pointer"
        >
          <BorderGlyphIcon kind="horizontal-line" />
          <span>{t('ribbon.gallery.border.horizontalLine')}</span>
        </button>

        <button
          type="button"
          role="menuitemcheckbox"
          aria-checked={showGridlines}
          onClick={() => {
            onToggleGridlines();
            closePopover();
          }}
          className="m3-tactile w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs font-medium text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)]/65 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Grid3x3 className="w-4 h-4 text-[var(--m3-primary)] shrink-0" />
            <span>{t('ribbon.gallery.border.viewGridlines')}</span>
          </span>
          {showGridlines && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />}
        </button>
      </RibbonPortalPopover>

      {/* 6. STYLES GALLERY (16 LIVE-PREVIEW CARDS + CLEAR FORMATTING) */}
      <RibbonPortalPopover
        open={openPopover === 'stylesGallery'}
        anchorEl={popoverAnchor}
        widthPx={468}
        align="right"
        role="dialog"
        ariaLabel={t('ribbon.gallery.stylesTitle')}
        className="p-2.5 space-y-2"
      >
        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1">
          {t('ribbon.gallery.stylesTitle')}
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {VISUAL_STYLES.map((st) => {
            const isSelected = activeVisualStyle === st.id;
            return (
              <button
                key={st.id}
                type="button"
                title={pick(st.label, st.labelEn)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onApplyVisualStyle(st.id);
                  closePopover();
                }}
                className={`m3-tactile h-16 px-2 py-1.5 rounded-xl border flex flex-col items-center justify-between text-center cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)]'
                    : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)]/75 hover:border-[var(--m3-primary)]'
                }`}
              >
                <div className="flex-1 w-full flex items-center justify-center overflow-hidden">
                  <span className={`${st.previewClass} truncate max-w-full`}>
                    {pick(st.preview, st.previewEn)}
                  </span>
                </div>
                <span className="text-[9.5px] font-semibold text-[var(--m3-on-surface-variant)] truncate w-full leading-tight">
                  {pick(st.label, st.labelEn)}
                </span>
              </button>
            );
          })}
        </div>
        <div className="pt-2 border-t border-[var(--m3-outline-variant)]">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onClearFormatting();
              closePopover();
            }}
            className="m3-tactile w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)]/65 cursor-pointer"
          >
            <RemoveFormatting className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />
            <span>{t('ribbon.gallery.clearFormatting')}</span>
          </button>
        </div>
      </RibbonPortalPopover>
    </>
  );
};
