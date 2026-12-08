import React, { useEffect, useRef, useState } from 'react';
import { BarChart2, Check, Globe, Maximize2, Minimize2, Minus, Plus, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { ColumnLayout, DocumentStats, PageOrientation, PaperSizeKind } from '../types/document';

interface StatusBarProps {
  activeSectionTitle: string;
  pageLabel: string;
  stats: DocumentStats;
  totalPages: number;
  paperSize: PaperSizeKind;
  orientation: PageOrientation;
  columns: ColumnLayout;
  proofingLanguage?: 'id' | 'en';
  openCommentCount?: number;
  trackChangesEnabled?: boolean;
  statsOpenToken?: number;
  zoomPercent: number;
  onZoomChange: (nextZoom: number) => void;
  onFitWidth?: () => void;
  onOpenGoTo?: () => void;
  onOpenPageSetup?: () => void;
  onOpenLanguageOptions?: () => void;
  onChangeProofingLanguage?: (lang: 'id' | 'en') => void;
  focusMode: boolean;
  onToggleFocusMode: () => void;
}

export const StatusBar: React.FC<StatusBarProps> = React.memo(({
  activeSectionTitle,
  pageLabel,
  stats,
  totalPages,
  paperSize,
  orientation,
  columns,
  proofingLanguage = 'id',
  openCommentCount = 0,
  trackChangesEnabled = false,
  statsOpenToken = 0,
  zoomPercent,
  onZoomChange,
  onFitWidth,
  onOpenGoTo,
  onOpenPageSetup,
  onOpenLanguageOptions,
  onChangeProofingLanguage,
  focusMode,
  onToggleFocusMode,
}) => {
  const { lang, setLang, locale, t } = useI18n();
  const [statsOpen, setStatsOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const statsRef = useRef<HTMLDivElement | null>(null);
  const langRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (statsOpenToken > 0) {
      setStatsOpen(true);
    }
  }, [statsOpenToken]);

  useEffect(() => {
    if (!statsOpen && !langMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (statsOpen && statsRef.current && !statsRef.current.contains(e.target as Node)) {
        setStatsOpen(false);
      }
      if (langMenuOpen && langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStatsOpen(false);
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [statsOpen, langMenuOpen]);

  const resolvedPage = pageLabel || t('status.cover');

  return (
    <footer
      role="contentinfo"
      aria-label={t('status.barAria')}
      className="no-print relative min-h-[44px] sm:min-h-[36px] shrink-0 bg-[var(--m3-surface)] border-t border-[var(--m3-outline-variant)] px-2.5 sm:px-4 pb-[env(safe-area-inset-bottom)] flex items-center justify-between gap-1.5 sm:gap-3 text-[11px] sm:text-[11.5px] text-[var(--m3-on-surface-variant)] select-none z-20"
    >
      {/* Left: Interactive Page (Go To), Word Count Statistics, Active Section, Paper/Layout, Language */}
      <div className="flex items-center gap-1 sm:gap-2 min-w-0">
        <button
          type="button"
          onClick={onOpenGoTo}
          title={t('status.goToTitle')}
          aria-label={t('status.goToAria', { page: resolvedPage, total: totalPages })}
          className="m3-tactile h-9 sm:h-7 px-2 rounded-lg font-medium text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] tabular-nums whitespace-nowrap cursor-pointer"
        >
          <span className="sm:hidden">
            {t('status.pageShort', { page: resolvedPage, total: totalPages })}
          </span>
          <span className="hidden sm:inline">
            {t('status.pageLong', { page: resolvedPage, total: totalPages })}
          </span>
        </button>

        <span aria-hidden="true" className="opacity-45">
          |
        </span>

        {/* Interactive Word Count Button + Detailed Statistics Popover */}
        <div ref={statsRef} className="relative">
          <button
            type="button"
            onClick={() => setStatsOpen((prev) => !prev)}
            aria-expanded={statsOpen}
            aria-label={t('status.statsAria')}
            className={`m3-tactile h-9 sm:h-7 px-2 rounded-lg tabular-nums whitespace-nowrap flex items-center gap-1 cursor-pointer font-medium ${
              statsOpen
                ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />
            <span>{t('status.wordsShort', { count: stats.words.toLocaleString(locale) })}</span>
          </button>

          {statsOpen && (
            <div
              role="dialog"
              aria-label={t('status.statsDialogAria')}
              className="m3-popover-animate origin-bottom-left fixed sm:absolute left-3 sm:left-0 bottom-14 sm:bottom-full sm:mb-2 w-72 max-w-[calc(100vw-24px)] rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl p-3.5 z-50 text-[var(--m3-on-surface)]"
            >
              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[var(--m3-outline-variant)]">
                <span className="text-xs font-bold tracking-tight flex items-center gap-1.5">
                  <BarChart2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                  {t('status.statsTitle')}
                </span>
                <button
                  type="button"
                  onClick={() => setStatsOpen(false)}
                  aria-label={t('status.statsCloseAria')}
                  className="h-6 w-6 rounded-md flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <dl className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[var(--m3-on-surface-variant)]">{t('status.totalPages')}</dt>
                  <dd className="font-mono font-semibold tabular-nums">{totalPages}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[var(--m3-on-surface-variant)]">{t('status.totalWords')}</dt>
                  <dd className="font-mono font-bold tabular-nums">
                    {stats.words.toLocaleString(locale)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[var(--m3-on-surface-variant)]">{t('status.charsWithSpaces')}</dt>
                  <dd className="font-mono font-semibold tabular-nums">
                    {stats.charsWithSpaces.toLocaleString(locale)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[var(--m3-on-surface-variant)]">{t('status.charsWithoutSpaces')}</dt>
                  <dd className="font-mono font-semibold tabular-nums">
                    {stats.charsWithoutSpaces.toLocaleString(locale)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[var(--m3-on-surface-variant)]">{t('status.paragraphCount')}</dt>
                  <dd className="font-mono font-semibold tabular-nums">
                    {stats.paragraphs.toLocaleString(locale)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[var(--m3-on-surface-variant)]">{t('status.openComments')}</dt>
                  <dd className="font-mono font-semibold tabular-nums">{openCommentCount}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1.5 mt-1.5 border-t border-[var(--m3-outline-variant)]">
                  <dt className="text-[var(--m3-on-surface-variant)]">{t('status.readingTime')}</dt>
                  <dd className="font-semibold text-[var(--m3-primary)] tabular-nums">
                    {stats.readingTimeMinutes > 0
                      ? t('status.readingTimeMinutes', { minutes: stats.readingTimeMinutes })
                      : t('status.readingTimeLessOne')}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>

        <span aria-hidden="true" className="hidden md:inline opacity-45">
          |
        </span>
        <span className="hidden md:inline truncate max-w-[180px]" title={activeSectionTitle}>
          {activeSectionTitle}
        </span>

        <span aria-hidden="true" className="hidden lg:inline opacity-45">
          |
        </span>
        <button
          type="button"
          onClick={onOpenPageSetup}
          title={t('status.pageSetupTitle')}
          aria-label={t('status.pageSetupAria')}
          className="m3-tactile hidden lg:inline-flex items-center h-7 px-2 rounded-lg font-medium text-[var(--m3-primary)] hover:bg-[var(--m3-surface-container)] whitespace-nowrap cursor-pointer"
        >
          {paperSize} · {orientation === 'landscape' ? t('status.landscape') : t('status.portrait')} ·{' '}
          {t('status.columnsLabel', { count: columns })}
        </button>

        <span aria-hidden="true" className="hidden md:inline opacity-45">
          |
        </span>
        <div ref={langRef} className="relative">
          <button
            type="button"
            onClick={() => setLangMenuOpen((prev) => !prev)}
            aria-expanded={langMenuOpen}
            title={t('status.langTitle')}
            aria-label={t('status.langAria')}
            className={`m3-tactile inline-flex items-center gap-1 h-9 sm:h-7 px-2 rounded-lg whitespace-nowrap cursor-pointer font-medium ${
              langMenuOpen
                ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />
            <span className="hidden xl:inline">{lang === 'en' ? 'English' : 'Bahasa Indonesia'}</span>
            <span className="xl:hidden uppercase">{lang}</span>
          </button>

          {langMenuOpen && (
            <div
              role="dialog"
              aria-label={t('status.langPopoverAria')}
              className="m3-popover-animate origin-bottom-left fixed sm:absolute left-3 sm:left-0 bottom-14 sm:bottom-full sm:mb-2 w-60 rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl p-2 z-50 text-[var(--m3-on-surface)] space-y-1.5"
            >
              <div>
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                  {t('status.uiLanguageHeading')}
                </div>
                {([
                  ['id', 'Bahasa Indonesia (ID)'],
                  ['en', 'English (EN)'],
                ] as const).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      setLang(code);
                      setLangMenuOpen(false);
                    }}
                    className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      lang === code
                        ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                        : 'hover:bg-[var(--m3-surface-container)]'
                    }`}
                  >
                    <span>{label}</span>
                    {lang === code && <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
                  </button>
                ))}
              </div>

              {onChangeProofingLanguage && (
                <div className="pt-1.5 border-t border-[var(--m3-outline-variant)]">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                    {t('status.proofingLanguageHeading')}
                  </div>
                  {([
                    ['id', 'Bahasa Indonesia (PUEBI)'],
                    ['en', 'English (US)'],
                  ] as const).map(([code, label]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        onChangeProofingLanguage(code);
                        setLangMenuOpen(false);
                      }}
                      className={`m3-tactile w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                        proofingLanguage === code
                          ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                          : 'hover:bg-[var(--m3-surface-container)]'
                      }`}
                    >
                      <span>{label}</span>
                      {proofingLanguage === code && (
                        <Check className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                      )}
                    </button>
                  ))}
                </div>
              )}

              {onOpenLanguageOptions && (
                <div className="pt-1.5 border-t border-[var(--m3-outline-variant)]">
                  <button
                    type="button"
                    onClick={() => {
                      setLangMenuOpen(false);
                      onOpenLanguageOptions();
                    }}
                    className="m3-tactile w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
                  >
                    {t('status.moreLanguageOptions')}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {trackChangesEnabled && (
          <span className="hidden 2xl:inline-flex items-center px-2 py-0.5 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-[10px] font-bold whitespace-nowrap">
            {t('status.trackChangesActive')}
          </span>
        )}
      </div>

      {/* Right: Focus Mode + Fit-to-Width + Interactive Word Zoom Slider (- [slider] + 100%) */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleFocusMode}
          aria-pressed={focusMode}
          aria-label={focusMode ? t('status.exitFocusAria') : t('status.enterFocusAria')}
          className={`m3-tactile h-9 sm:h-7 px-2 sm:px-2.5 rounded-lg font-semibold text-[11px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            focusMode
              ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
              : 'hover:bg-[var(--m3-surface-container)] text-[var(--m3-on-surface)]'
          }`}
        >
          {focusMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">
            {focusMode ? t('status.exitFocus') : t('status.focusMode')}
          </span>
        </button>

        {onFitWidth && (
          <button
            type="button"
            onClick={onFitWidth}
            title={t('status.fitTitle')}
            aria-label={t('status.fitAria')}
            className="m3-tactile h-9 sm:h-7 px-2 rounded-lg bg-[var(--m3-surface-container)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] text-[var(--m3-primary)] font-semibold text-[11px] cursor-pointer whitespace-nowrap"
          >
            {t('status.fit')}
          </button>
        )}

        <div className="h-4 w-px bg-[var(--m3-outline-variant)] hidden sm:block" />

        <div className="flex items-center gap-0.5 sm:gap-1" role="group" aria-label={t('status.zoomGroupAria')}>
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(35, zoomPercent - 10))}
            aria-label={t('status.zoomOutAria')}
            className="m3-tactile h-9 w-8 sm:h-7 sm:w-7 rounded-lg flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          <input
            type="range"
            aria-label={t('status.zoomSliderAria')}
            min={50}
            max={150}
            step={5}
            value={Math.min(150, Math.max(50, zoomPercent))}
            onChange={(e) => onZoomChange(Number(e.target.value))}
            style={{ accentColor: 'var(--m3-primary)' }}
            className="hidden sm:block w-24 md:w-28 h-1.5 cursor-pointer"
          />

          <button
            type="button"
            onClick={() => onZoomChange(Math.min(150, zoomPercent + 10))}
            aria-label={t('status.zoomInAria')}
            className="m3-tactile h-9 w-8 sm:h-7 sm:w-7 rounded-lg flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onZoomChange(100)}
            title={t('status.zoomResetTitle')}
            aria-label={t('status.zoomResetAria', { zoom: zoomPercent })}
            className="m3-tactile h-9 sm:h-7 min-w-[44px] px-1.5 rounded-lg font-mono font-semibold text-[11px] tabular-nums text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            {zoomPercent}%
          </button>
        </div>
      </div>
    </footer>
  );
});

StatusBar.displayName = 'StatusBar';
