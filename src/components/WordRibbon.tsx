// Classic 2-3 row MS Word Desktop Ribbon + Simplified 1-row toggle (auto-simplified on < 768px mobile/tablet).
import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Eye, FileText, Ruler } from 'lucide-react';
import type { RibbonTab } from '../types/document';
import {
  PopoverKind,
  RIBBON_FONT_SIZES,
  RIBBON_MODE_STORAGE_KEY,
  TEXT_EFFECT_PRESETS,
  WordRibbonProps,
  normalizeHexColor,
} from './ribbon/RibbonControls';
import { DesignTab } from './ribbon/DesignTab';
import { FileTab } from './ribbon/FileTab';
import { HelpTab } from './ribbon/HelpTab';
import { HomeTab } from './ribbon/HomeTab';
import { InsertTab } from './ribbon/InsertTab';
import { LayoutTab } from './ribbon/LayoutTab';
import { MailingsTab } from './ribbon/MailingsTab';
import { ReferencesTab } from './ribbon/ReferencesTab';
import { ReviewTab } from './ribbon/ReviewTab';
import { RibbonPopovers } from './ribbon/RibbonPopovers';
import { ViewTab } from './ribbon/ViewTab';

export { RIBBON_FONT_SIZES, TEXT_EFFECT_PRESETS };
export type {
  ActiveFormatState,
  ArrangeAction,
  BreakKind,
  DocStyleSetId,
  ParagraphBorderStyle,
  ShapeKind,
  TextCaseMode,
  TextEffectId,
  TextEffectPreset,
  VisualStyleId,
  WordRibbonProps,
} from './ribbon/RibbonControls';

const RIBBON_TABS: Array<{ id: RibbonTab; label: string; isFile?: boolean }> = [
  { id: 'file', label: 'File', isFile: true },
  { id: 'home', label: 'Beranda' },
  { id: 'insert', label: 'Sisipkan' },
  { id: 'design', label: 'Desain' },
  { id: 'layout', label: 'Tata Letak' },
  { id: 'references', label: 'Referensi' },
  { id: 'mailings', label: 'Surat' },
  { id: 'review', label: 'Tinjauan' },
  { id: 'view', label: 'Tampilan' },
  { id: 'help', label: 'Bantuan' },
];

export const WordRibbon: React.FC<WordRibbonProps> = React.memo((props) => {
  const {
    activeTab,
    onSelectTab,
    pageSetup,
    viewMode,
    onChangeViewMode,
    showRulers,
    onToggleRulers,
    onExecCommand,
  } = props;

  // Classic (2-3 row stacked) vs Simplified (1-row compact), persisted to localStorage.
  const [desktopRibbonMode, setDesktopRibbonMode] = useState<'classic' | 'simplified'>(() => {
    if (typeof window === 'undefined') return 'classic';
    return window.localStorage.getItem(RIBBON_MODE_STORAGE_KEY) === 'simplified' ? 'simplified' : 'classic';
  });
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e: MediaQueryListEvent) => setIsCompactViewport(e.matches);
    setIsCompactViewport(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const toggleRibbonMode = () => {
    setDesktopRibbonMode((prev) => {
      const next = prev === 'classic' ? 'simplified' : 'classic';
      try {
        window.localStorage.setItem(RIBBON_MODE_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const isClassic = !isCompactViewport && desktopRibbonMode === 'classic';

  const [openPopover, setOpenPopover] = useState<PopoverKind>(null);
  const [popoverAnchor, setPopoverAnchor] = useState<HTMLElement | null>(null);
  const [customWatermark, setCustomWatermark] = useState(pageSetup.watermarkText || '');
  const [gridHover, setGridHover] = useState<{ rows: number; cols: number }>({ rows: 3, cols: 3 });
  const [activeFontColor, setActiveFontColor] = useState<string>('#C00000');
  const [activeHighlightColor, setActiveHighlightColor] = useState<string>('#FFFF00');
  const [customHexInput, setCustomHexInput] = useState<string>('#0B57D0');
  const ribbonRef = useRef<HTMLDivElement | null>(null);

  const closePopover = () => {
    setOpenPopover(null);
    setPopoverAnchor(null);
  };

  const togglePopover = (kind: Exclude<PopoverKind, null>, anchor: HTMLElement) => {
    if (openPopover === kind) {
      closePopover();
    } else {
      setOpenPopover(kind);
      setPopoverAnchor(anchor);
    }
  };

  const applyFontColor = (hex: string) => {
    const normalized = normalizeHexColor(hex) || '#000000';
    setActiveFontColor(normalized);
    setCustomHexInput(normalized);
    onExecCommand('foreColor', normalized);
    closePopover();
  };

  const applyHighlightColor = (color: string) => {
    setActiveHighlightColor(color);
    onExecCommand('hiliteColor', color);
    closePopover();
  };

  useEffect(() => {
    setCustomWatermark(pageSetup.watermarkText || '');
  }, [pageSetup.watermarkText]);

  useEffect(() => {
    const closeOnOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-ribbon-popover="true"]')) return;
      if (ribbonRef.current && target && !ribbonRef.current.contains(target)) {
        closePopover();
      }
    };
    const closeOnEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePopover();
    };
    document.addEventListener('mousedown', closeOnOutside);
    document.addEventListener('keydown', closeOnEsc);
    return () => {
      document.removeEventListener('mousedown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEsc);
    };
  }, []);

  const tabRuntime = {
    ribbonProps: props,
    isClassic,
    openPopover,
    togglePopover,
    activeFontColor,
    activeHighlightColor,
  };

  return (
    <div
      ref={ribbonRef}
      className="no-print relative shrink-0 bg-[var(--m3-surface)] border-b border-[var(--m3-outline-variant)] z-20"
    >
      {/* Row 1: Tab Strip + Unified View Pill */}
      <div className="px-3 sm:px-4 h-9 flex items-center justify-between gap-2 border-b border-[var(--m3-outline-variant)]/70 min-w-0">
        <div
          role="tablist"
          aria-label="Tab Ribbon Editor"
          className="flex items-center gap-0.5 min-w-0 flex-1 overflow-x-auto no-scrollbar h-full px-0.5"
        >
          {RIBBON_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  closePopover();
                  onSelectTab(tab.id);
                }}
                className={`relative h-full px-2.5 sm:px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center ${
                  isActive
                    ? 'text-[var(--m3-primary)]'
                    : tab.isFile
                      ? 'text-[var(--m3-primary)]/90 hover:text-[var(--m3-primary)] hover:bg-[var(--m3-surface-container-low)]'
                      : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-low)]'
                }`}
              >
                {tab.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-2 right-2 h-[2.5px] rounded-t-full bg-[var(--m3-primary)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="hidden lg:flex items-center gap-1.5 shrink-0">
          <div className="inline-flex items-center rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] p-0.5">
            <button
              type="button"
              onClick={() => onChangeViewMode('single')}
              aria-pressed={viewMode === 'single'}
              title="Tampilkan halaman bagian aktif saja"
              className={`m3-tactile h-6 px-2.5 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                viewMode === 'single'
                  ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                  : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
              }`}
            >
              <FileText className="w-3 h-3" />
              <span>Fokus</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('all')}
              aria-pressed={viewMode === 'all'}
              title="Tampilkan seluruh halaman dokumen"
              className={`m3-tactile h-6 px-2.5 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                viewMode === 'all'
                  ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                  : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>Semua</span>
            </button>
            <span aria-hidden="true" className="w-px h-3.5 bg-[var(--m3-outline-variant)] mx-0.5" />
            <button
              type="button"
              onClick={onToggleRulers}
              aria-pressed={showRulers}
              title="Tampilkan / Sembunyikan Penggaris (Ruler)"
              className={`m3-tactile h-6 px-2.5 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                showRulers
                  ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                  : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
              }`}
            >
              <Ruler className="w-3 h-3" />
              <span>Penggaris</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Classic 2-3 Row Stacked Ribbon OR Simplified 1-Row Strip */}
      <div className="relative bg-[var(--m3-surface-container)]">
        <div
          key={`${activeTab}-${isClassic ? 'classic' : 'simple'}`}
          role="toolbar"
          aria-label={`Toolbar ${RIBBON_TABS.find((t) => t.id === activeTab)?.label || ''}`}
          className={`m3-ribbon-enter px-3 sm:px-4 pr-10 flex flex-nowrap overflow-x-auto no-scrollbar ${
            isClassic ? 'h-auto min-h-[108px] pt-2 pb-2 items-stretch gap-0' : 'h-12 py-1 items-center gap-1'
          }`}
        >
          {activeTab === 'file' && <FileTab {...tabRuntime} />}
          {activeTab === 'home' && <HomeTab {...tabRuntime} />}
          {activeTab === 'insert' && <InsertTab {...tabRuntime} />}
          {activeTab === 'design' && <DesignTab {...tabRuntime} />}
          {activeTab === 'layout' && <LayoutTab {...tabRuntime} />}
          {activeTab === 'references' && <ReferencesTab {...tabRuntime} />}
          {activeTab === 'mailings' && <MailingsTab {...tabRuntime} />}
          {activeTab === 'review' && <ReviewTab {...tabRuntime} />}
          {activeTab === 'view' && <ViewTab {...tabRuntime} />}
          {activeTab === 'help' && <HelpTab {...tabRuntime} />}
        </div>

        {/* Bottom-Right Mode Toggle Button (Desktop >= 768px): Classic 2-3 Row vs Simplified 1-Row */}
        {!isCompactViewport && (
          <button
            type="button"
            onClick={toggleRibbonMode}
            title={
              desktopRibbonMode === 'classic'
                ? 'Ringkas Ribbon ke Mode 1 Baris'
                : 'Buka Ribbon Klasik (2-3 Baris Bertumpuk)'
            }
            aria-label={
              desktopRibbonMode === 'classic'
                ? 'Ubah ke Ribbon Ringkas 1 Baris'
                : 'Ubah ke Ribbon Klasik 2-3 Baris'
            }
            className="m3-tactile absolute right-1.5 bottom-1.5 h-6 w-6 rounded-lg bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] text-[var(--m3-on-surface-variant)] flex items-center justify-center shadow-xs cursor-pointer z-10"
          >
            {desktopRibbonMode === 'classic' ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Shared Portal Popovers */}
      <RibbonPopovers
        ribbonProps={props}
        openPopover={openPopover}
        popoverAnchor={popoverAnchor}
        closePopover={closePopover}
        gridHover={gridHover}
        setGridHover={setGridHover}
        customWatermark={customWatermark}
        setCustomWatermark={setCustomWatermark}
        activeFontColor={activeFontColor}
        activeHighlightColor={activeHighlightColor}
        customHexInput={customHexInput}
        setCustomHexInput={setCustomHexInput}
        applyFontColor={applyFontColor}
        applyHighlightColor={applyHighlightColor}
      />
    </div>
  );
});
