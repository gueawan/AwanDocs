import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileCode2,
  FilePlus2,
  FileText,
  Moon,
  Palette,
  PanelLeft,
  Printer,
  Redo2,
  Save,
  Search,
  Sun,
  Undo2,
  X,
} from 'lucide-react';
import { ThemeMode, ThemePalette } from '../types/document';
import { THEME_PALETTES } from '../utils/documentLogic';
import type { QatButtonKey } from '../utils/appOptions';
import { useI18n } from '../i18n';
import { PortalDropdown } from './PortalDropdown';

export interface QuickCommandItem {
  id: string;
  label: string;
  category: string;
  keywords: string;
  action: () => void;
}

interface TopAppBarProps {
  projectTitle: string;
  onProjectTitleChange: (title: string) => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
  disabledUndoRedo?: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo: () => void;
  onRedo: () => void;
  saveStatusText: string;
  isSaving: boolean;
  isExporting: boolean;
  themeMode: ThemeMode;
  onChangeThemeMode: (mode: ThemeMode) => void;
  themePalette: ThemePalette;
  onChangeThemePalette: (palette: ThemePalette) => void;
  onExportDocx: () => void;
  onPrintPdf: () => void;
  onExportMarkdown: () => void;
  onCopyPlainText: () => void;
  quickCommands: QuickCommandItem[];
  onQuickFindText: (query: string) => void;
  quickSearchInputRef?: React.RefObject<HTMLInputElement | null>;
  hideSearchBox?: boolean;
  qatButtons?: Record<QatButtonKey, boolean>;
  onQuickSaveLocal?: () => void;
  onQuickNewDoc?: () => void;
}

export const TopAppBar: React.FC<TopAppBarProps> = React.memo(({
  projectTitle,
  onProjectTitleChange,
  drawerOpen,
  onToggleDrawer,
  disabledUndoRedo = false,
  canUndo = true,
  canRedo = true,
  onUndo,
  onRedo,
  saveStatusText,
  isSaving,
  isExporting,
  themeMode,
  onChangeThemeMode,
  themePalette,
  onChangeThemePalette,
  onExportDocx,
  onPrintPdf,
  onExportMarkdown,
  onCopyPlainText,
  quickCommands,
  onQuickFindText,
  quickSearchInputRef,
  hideSearchBox = false,
  qatButtons,
  onQuickSaveLocal,
  onQuickNewDoc,
}) => {
  const { t } = useI18n();
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [quickOpen, setQuickOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const themeMenuRef = useRef<HTMLDivElement | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  const quickBoxRef = useRef<HTMLDivElement | null>(null);
  const mobileSearchRef = useRef<HTMLDivElement | null>(null);
  const mobileSearchPanelRef = useRef<HTMLDivElement | null>(null);

  const closeThemeMenu = useCallback(() => setThemeMenuOpen(false), []);
  const closeExportMenu = useCallback(() => setExportMenuOpen(false), []);
  const closeQuickMenu = useCallback(() => setQuickOpen(false), []);

  useEffect(() => {
    if (!mobileSearchOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        mobileSearchRef.current &&
        !mobileSearchRef.current.contains(target) &&
        (!mobileSearchPanelRef.current || !mobileSearchPanelRef.current.contains(target))
      ) {
        setMobileSearchOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSearchOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [mobileSearchOpen]);

  const filteredCommands = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return quickCommands.slice(0, 7);
    return quickCommands
      .filter(
        (cmd) =>
          cmd.label.toLowerCase().includes(q) ||
          cmd.category.toLowerCase().includes(q) ||
          cmd.keywords.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [quickCommands, quickQuery]);

  const activePaletteInfo =
    THEME_PALETTES.find((p) => p.id === themePalette) || THEME_PALETTES[0];

  return (
    <header className="no-print relative min-h-[60px] py-1.5 shrink-0 bg-[var(--m3-surface)] border-b border-[var(--m3-outline-variant)] px-2.5 sm:px-4 flex items-center justify-between gap-2 sm:gap-3 z-40 min-w-0">
      {/* Left Zone: Drawer Toggle, Brand, QAT (Undo, Redo, Quick Save .DOCX), Editable Title & Save Status */}
      <div className="flex items-center gap-1 sm:gap-2 min-w-0 flex-1">
        <button
          type="button"
          onClick={onToggleDrawer}
          aria-label={t('topbar.toggleDrawerAria')}
          aria-expanded={drawerOpen}
          className="m3-tactile h-8 w-8 sm:h-9 sm:w-9 shrink-0 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-primary)] cursor-pointer"
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <img
            src="/logo.svg"
            alt={t('mobile.logoAlt')}
            width={32}
            height={32}
            className="h-8 w-8 rounded-xl shrink-0 select-none"
          />
          <span className="hidden xl:inline-flex items-center text-sm font-bold tracking-tight text-[var(--m3-on-surface)] whitespace-nowrap leading-none">
            AwanDocs
          </span>
        </div>

        <div className="h-5 w-px bg-[var(--m3-outline-variant)] hidden md:block shrink-0" />

        {/* Quick Access Toolbar: Customizable via Opsi AwanDocs */}
        <div
          role="group"
          aria-label={t('topbar.qatAria')}
          className="flex items-center gap-0.5 shrink-0"
        >
          {qatButtons?.newDoc && (
            <button
              type="button"
              title={t('topbar.newDoc')}
              aria-label={t('topbar.newDoc')}
              onClick={onQuickNewDoc}
              className="m3-tactile hidden sm:flex h-8 w-8 rounded-lg items-center justify-center text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
            </button>
          )}
          {(qatButtons?.save ?? true) && (
            <button
              type="button"
              title={t('topbar.saveLocalTitle')}
              aria-label={t('topbar.saveLocalAria')}
              onClick={onQuickSaveLocal || onExportDocx}
              className="m3-tactile hidden sm:flex h-8 w-8 rounded-lg items-center justify-center text-[var(--m3-primary)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
            >
              <Save className="w-4 h-4" />
            </button>
          )}
          {(qatButtons?.undo ?? true) && (
            <button
              type="button"
              title={t('topbar.undo')}
              aria-label={t('topbar.undo')}
              disabled={disabledUndoRedo || !canUndo}
              onMouseDown={(e) => e.preventDefault()}
              onClick={onUndo}
              className="m3-tactile h-8 w-8 rounded-lg flex items-center justify-center text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
            </button>
          )}
          {(qatButtons?.redo ?? true) && (
            <button
              type="button"
              title={t('topbar.redo')}
              aria-label={t('topbar.redo')}
              disabled={disabledUndoRedo || !canRedo}
              onMouseDown={(e) => e.preventDefault()}
              onClick={onRedo}
              className="m3-tactile h-8 w-8 rounded-lg flex items-center justify-center text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          )}
          {qatButtons?.print && (
            <button
              type="button"
              title={t('topbar.printPdf')}
              aria-label={t('topbar.printPdfAria')}
              onClick={onPrintPdf}
              className="m3-tactile hidden sm:flex h-8 w-8 rounded-lg items-center justify-center text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
            </button>
          )}
          {qatButtons?.exportDocx && (
            <button
              type="button"
              title={t('topbar.quickExportDocxTitle')}
              aria-label={t('topbar.quickExportDocxAria')}
              disabled={isExporting}
              onClick={onExportDocx}
              className="m3-tactile hidden sm:flex h-8 w-8 rounded-lg items-center justify-center text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="h-5 w-px bg-[var(--m3-outline-variant)] hidden md:block shrink-0" />

        <div className="flex items-center sm:flex-col sm:items-stretch min-w-0 sm:min-w-[120px] flex-1 max-w-xs gap-1.5 sm:gap-1 py-0.5">
          <span
            title={saveStatusText}
            aria-label={saveStatusText}
            className={`sm:hidden w-2 h-2 rounded-full shrink-0 ${
              isSaving ? 'bg-amber-500' : 'bg-emerald-600 dark:bg-emerald-400'
            }`}
          />
          <input
            type="text"
            aria-label={t('topbar.projectTitleAria')}
            value={projectTitle}
            onChange={(e) => onProjectTitleChange(e.target.value)}
            placeholder={t('topbar.projectTitlePlaceholder')}
            className="w-full min-w-0 h-7 text-[12.5px] sm:text-[13px] font-semibold text-[var(--m3-on-surface)] bg-transparent border border-transparent hover:border-[var(--m3-outline-variant)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/45 focus:bg-[var(--m3-surface-container-low)] rounded-md px-2 py-0.5 truncate transition-colors"
          />
          <div className="hidden sm:flex items-center gap-1.5 px-2 text-[10.5px] leading-tight text-[var(--m3-on-surface-variant)] min-w-0">
            <span
              aria-hidden="true"
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isSaving ? 'bg-amber-500' : 'bg-emerald-600 dark:bg-emerald-400'
              }`}
            />
            <span className="truncate">{saveStatusText}</span>
          </div>
        </div>
      </div>

      {/* Center / Right Zone: Quick Command & Text Search (Alt+Q), Theme M3, Unified Export */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {/* Compact Mobile / Small-Tablet Search Icon + Floating Search Bar */}
        <div ref={mobileSearchRef} className="md:hidden">
          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen((o) => !o);
              setThemeMenuOpen(false);
              setExportMenuOpen(false);
            }}
            aria-expanded={mobileSearchOpen}
            aria-label={t('topbar.searchToolsAria')}
            className="m3-tactile h-9 w-9 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] flex items-center justify-center text-[var(--m3-on-surface)] cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          {mobileSearchOpen && typeof document !== 'undefined' && createPortal(
            <div
              ref={mobileSearchPanelRef}
              role="dialog"
              aria-label={t('topbar.quickSearchDialogAria')}
              className="no-print m3-popover-animate fixed left-3 right-3 top-14 z-50 rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl max-h-[calc(100dvh-5rem)] flex flex-col overflow-hidden text-[var(--m3-on-surface)]"
            >
              <div className="shrink-0 p-2.5 pb-2 border-b border-[var(--m3-outline-variant)]/60">
                <div className="flex items-center gap-2 h-10 px-3 rounded-xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] focus-within:border-[var(--m3-primary)] focus-within:ring-2 focus-within:ring-[var(--m3-primary)]/35 transition-colors">
                  <Search className="w-4 h-4 text-[var(--m3-on-surface-variant)] shrink-0" />
                  <input
                    type="text"
                    autoFocus
                    aria-label={t('topbar.searchInputAria')}
                    value={quickQuery}
                    onChange={(e) => setQuickQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (filteredCommands.length > 0 && quickQuery.trim()) {
                          filteredCommands[0].action();
                          setQuickQuery('');
                          setMobileSearchOpen(false);
                        } else if (quickQuery.trim()) {
                          onQuickFindText(quickQuery.trim());
                          setMobileSearchOpen(false);
                        }
                      }
                    }}
                    placeholder={t('topbar.searchMobilePlaceholder')}
                    className="flex-1 min-w-0 bg-transparent text-xs text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus-visible:shadow-none"
                  />
                  <button
                    type="button"
                    onClick={() => setMobileSearchOpen(false)}
                    aria-label={t('topbar.closeSearchAria')}
                    className="h-7 w-7 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2.5 pt-2 space-y-2">
                <div className="space-y-0.5">
                  {filteredCommands.slice(0, 6).map((cmd) => (
                    <button
                      key={cmd.id}
                      type="button"
                      onClick={() => {
                        cmd.action();
                        setQuickQuery('');
                        setMobileSearchOpen(false);
                      }}
                      className="m3-tactile w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs hover:bg-[var(--m3-secondary-container)] text-[var(--m3-on-surface)] cursor-pointer"
                    >
                      <span className="font-semibold truncate">{cmd.label}</span>
                      <span className="text-[10px] text-[var(--m3-on-surface-variant)] shrink-0">
                        {cmd.category}
                      </span>
                    </button>
                  ))}
                </div>
                {quickQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      onQuickFindText(quickQuery.trim());
                      setMobileSearchOpen(false);
                    }}
                    className="m3-tactile w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-left text-xs font-semibold text-[var(--m3-primary)] bg-[var(--m3-surface-container-low)] cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t('topbar.findTextShort', { query: quickQuery.trim() })}</span>
                  </button>
                )}
              </div>
            </div>,
            document.body
          )}
        </div>

        {/* Desktop & Tablet Quick Search Tools & Text (Alt+Q) */}
        {!hideSearchBox && (
        <div ref={quickBoxRef} className="relative hidden md:block w-48 lg:w-64">
          <div className="flex items-center gap-1.5 h-9 px-3 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] focus-within:border-[var(--m3-primary)] focus-within:ring-2 focus-within:ring-[var(--m3-primary)]/35 focus-within:bg-[var(--m3-surface)] transition-colors">
            <Search className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)] shrink-0" />
            <input
              ref={quickSearchInputRef}
              type="text"
              aria-label={t('topbar.quickSearchAria')}
              value={quickQuery}
              onFocus={() => setQuickOpen(true)}
              onChange={(e) => {
                setQuickQuery(e.target.value);
                setQuickOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (filteredCommands.length > 0 && quickQuery.trim()) {
                    filteredCommands[0].action();
                    setQuickQuery('');
                    setQuickOpen(false);
                  } else if (quickQuery.trim()) {
                    onQuickFindText(quickQuery.trim());
                    setQuickOpen(false);
                  }
                }
              }}
              placeholder={t('topbar.searchPlaceholder')}
              className="w-full min-w-0 bg-transparent text-xs text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] focus:outline-none focus-visible:outline-none focus-visible:shadow-none"
            />
          </div>

          <PortalDropdown
            open={quickOpen}
            anchorEl={quickBoxRef.current}
            onClose={closeQuickMenu}
            widthPx={288}
            placement="bottom-right"
            role="listbox"
            ariaLabel={t('topbar.quickSearchResultsAria')}
            className="p-1.5"
          >
              <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                {t('topbar.quickCommands')}
              </div>
              {filteredCommands.length > 0 ? (
                <div className="space-y-0.5">
                  {filteredCommands.map((cmd) => (
                    <button
                      key={cmd.id}
                      type="button"
                      role="option"
                      onClick={() => {
                        cmd.action();
                        setQuickQuery('');
                        setQuickOpen(false);
                      }}
                      className="m3-tactile w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] text-[var(--m3-on-surface)] cursor-pointer"
                    >
                      <span className="font-semibold truncate">{cmd.label}</span>
                      <span className="text-[10px] text-[var(--m3-on-surface-variant)] shrink-0">
                        {cmd.category}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="px-2.5 py-2 text-xs text-[var(--m3-on-surface-variant)]">
                  {t('topbar.noMatchingCommands')}
                </div>
              )}

              {quickQuery.trim() && (
                <>
                  <div className="my-1 border-t border-[var(--m3-outline-variant)]" />
                  <button
                    type="button"
                    onClick={() => {
                      onQuickFindText(quickQuery.trim());
                      setQuickOpen(false);
                    }}
                    className="m3-tactile w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-left text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t('topbar.findTextInDoc', { query: quickQuery.trim() })}</span>
                  </button>
                </>
              )}
          </PortalDropdown>
        </div>
        )}

        {/* Theme Palette & Light/Dark Dropdown */}
        <div ref={themeMenuRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setThemeMenuOpen((prev) => !prev);
              setExportMenuOpen(false);
              setQuickOpen(false);
            }}
            aria-expanded={themeMenuOpen}
            aria-label={t('topbar.themeAria')}
            className="m3-tactile h-8 w-8 sm:h-9 sm:w-auto sm:px-3 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-[var(--m3-on-surface)] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span
              className="w-3.5 h-3.5 sm:w-3 sm:h-3 rounded-full border border-[var(--m3-on-surface)]/25 shrink-0"
              style={{ backgroundColor: activePaletteInfo.swatch }}
            />
            <Palette className="w-3.5 h-3.5 text-[var(--m3-primary)] hidden sm:block" />
            <span className="hidden sm:inline">{t('topbar.theme')}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-70 hidden sm:block" />
          </button>

          <PortalDropdown
            open={themeMenuOpen}
            anchorEl={themeMenuRef.current}
            onClose={closeThemeMenu}
            widthPx={292}
            placement="bottom-right"
            role="menu"
            ariaLabel={t('topbar.themePaletteMenuAria')}
            className="p-3.5"
          >
              <div className="flex items-center justify-between gap-2 px-0.5 mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                  {t('topbar.themePaletteHeading')}
                </span>
                <span className="text-xs font-semibold text-[var(--m3-primary)] truncate">
                  {activePaletteInfo.name}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {THEME_PALETTES.map((palette) => {
                  const selected = palette.id === themePalette;
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      aria-label={palette.name}
                      title={palette.name}
                      onClick={() => onChangeThemePalette(palette.id)}
                      className={`m3-tactile group relative h-9 w-full rounded-full overflow-hidden flex border cursor-pointer transition-transform hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)] ${
                        selected
                          ? 'ring-2 ring-[var(--m3-primary)] ring-offset-2 ring-offset-[var(--m3-surface)] border-transparent'
                          : 'border-[var(--m3-on-surface)]/25 hover:border-[var(--m3-primary)]/70'
                      }`}
                    >
                      <span className="flex-1 h-full" style={{ backgroundColor: palette.swatches[0] }} />
                      <span className="flex-1 h-full" style={{ backgroundColor: palette.swatches[1] }} />
                      <span className="flex-1 h-full" style={{ backgroundColor: palette.swatches[2] }} />
                      {selected && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 flex items-center justify-center bg-black/15"
                        >
                          <span className="w-5 h-5 rounded-full bg-[var(--m3-surface)] text-[var(--m3-primary)] shadow-sm flex items-center justify-center border border-[var(--m3-primary)]/30">
                            <Check className="w-3 h-3 stroke-[2.75]" />
                          </span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 pt-2.5 border-t border-[var(--m3-outline-variant)]">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1 mb-1.5">
                  {t('topbar.displayModeHeading')}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeThemeMode('light')}
                    className={`m3-tactile h-9 sm:h-8 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border ${
                      themeMode === 'light'
                        ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] border-[var(--m3-primary)]'
                        : 'bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface-variant)] border-[var(--m3-outline-variant)]'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    {t('topbar.modeLight')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeThemeMode('dark')}
                    className={`m3-tactile h-9 sm:h-8 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border ${
                      themeMode === 'dark'
                        ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] border-[var(--m3-primary)]'
                        : 'bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface-variant)] border-[var(--m3-outline-variant)]'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    {t('topbar.modeDark')}
                  </button>
                </div>
              </div>
          </PortalDropdown>
        </div>

        {/* Single Unified Export Dropdown */}
        <div ref={exportMenuRef} className="relative flex items-center">
          <button
            type="button"
            onClick={() => {
              setExportMenuOpen((prev) => !prev);
              setThemeMenuOpen(false);
              setQuickOpen(false);
            }}
            disabled={isExporting}
            aria-expanded={exportMenuOpen}
            aria-haspopup="menu"
            aria-label={t('topbar.exportAria')}
            className="m3-tactile h-8 w-8 sm:h-9 sm:w-auto sm:px-4 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] disabled:opacity-60 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isExporting ? t('topbar.exporting') : t('topbar.export')}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-85 hidden sm:block" />
          </button>

          <PortalDropdown
            open={exportMenuOpen}
            anchorEl={exportMenuRef.current}
            onClose={closeExportMenu}
            widthPx={240}
            placement="bottom-right"
            role="menu"
            ariaLabel={t('topbar.exportMenuAria')}
            className="p-1.5"
          >
              <button
                type="button"
                role="menuitem"
                disabled={isExporting}
                onClick={() => {
                  setExportMenuOpen(false);
                  onExportDocx();
                }}
                className="m3-tactile w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[var(--m3-primary)] shrink-0" />
                <div>
                  <div>{t('topbar.exportDocxTitle')}</div>
                  <div className="text-[10.5px] font-normal text-[var(--m3-on-surface-variant)]">
                    {t('topbar.exportDocxDesc')}
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportMenuOpen(false);
                  onPrintPdf();
                }}
                className="m3-tactile w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[var(--m3-primary)] shrink-0" />
                <div>
                  <div>{t('topbar.printPdf')}</div>
                  <div className="text-[10.5px] font-normal text-[var(--m3-on-surface-variant)]">
                    {t('topbar.printPdfDesc')}
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportMenuOpen(false);
                  onExportMarkdown();
                }}
                className="m3-tactile w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
              >
                <FileCode2 className="w-4 h-4 text-[var(--m3-primary)] shrink-0" />
                <div>
                  <div>{t('topbar.exportMdTitle')}</div>
                  <div className="text-[10.5px] font-normal text-[var(--m3-on-surface-variant)]">
                    {t('topbar.exportMdDesc')}
                  </div>
                </div>
              </button>

              <div className="my-1 border-t border-[var(--m3-outline-variant)]" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportMenuOpen(false);
                  onCopyPlainText();
                }}
                className="m3-tactile w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
              >
                <Copy className="w-4 h-4 text-[var(--m3-on-surface-variant)] shrink-0" />
                <span>{t('topbar.copyPlainText')}</span>
              </button>
          </PortalDropdown>
        </div>
      </div>
    </header>
  );
});
