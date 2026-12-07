import React, { useEffect, useRef, useState } from 'react';
import { BarChart2, Globe, Maximize2, Minimize2, Minus, Plus, X } from 'lucide-react';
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
  focusMode,
  onToggleFocusMode,
}) => {
  const [statsOpen, setStatsOpen] = useState(false);
  const statsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (statsOpenToken > 0) {
      setStatsOpen(true);
    }
  }, [statsOpenToken]);

  useEffect(() => {
    if (!statsOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (statsRef.current && !statsRef.current.contains(e.target as Node)) {
        setStatsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStatsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [statsOpen]);

  return (
    <footer
      role="contentinfo"
      aria-label="Status Bar Dokumen"
      className="no-print relative min-h-[44px] sm:min-h-[36px] shrink-0 bg-[var(--m3-surface)] border-t border-[var(--m3-outline-variant)] px-2.5 sm:px-4 pb-[env(safe-area-inset-bottom)] flex items-center justify-between gap-1.5 sm:gap-3 text-[11px] sm:text-[11.5px] text-[var(--m3-on-surface-variant)] select-none z-20"
    >
      {/* Left: Interactive Page (Go To), Word Count Statistics, Active Section, Paper/Layout, Language */}
      <div className="flex items-center gap-1 sm:gap-2 min-w-0">
        <button
          type="button"
          onClick={onOpenGoTo}
          title="Lompat ke Halaman / Bab tertentu (Ctrl+G)"
          aria-label={`Halaman ${pageLabel || 'Sampul'} dari ${totalPages}, klik untuk membuka Ke Halaman (Ctrl+G)`}
          className="m3-tactile h-9 sm:h-7 px-2 rounded-lg font-medium text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] tabular-nums whitespace-nowrap cursor-pointer"
        >
          <span className="sm:hidden">
            Hal {pageLabel || 'Sampul'}/{totalPages}
          </span>
          <span className="hidden sm:inline">
            Halaman {pageLabel || 'Sampul'} dari {totalPages}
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
            aria-label="Statistik Dokumen Detail"
            className={`m3-tactile h-9 sm:h-7 px-2 rounded-lg tabular-nums whitespace-nowrap flex items-center gap-1 cursor-pointer font-medium ${
              statsOpen
                ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />
            <span>{stats.words.toLocaleString('id-ID')} kata</span>
          </button>

          {statsOpen && (
            <div
              role="dialog"
              aria-label="Ringkasan Statistik Dokumen"
              className="m3-popover-animate origin-bottom-left fixed sm:absolute left-3 sm:left-0 bottom-14 sm:bottom-full sm:mb-2 w-72 max-w-[calc(100vw-24px)] rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl p-3.5 z-50 text-[var(--m3-on-surface)]"
            >
              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[var(--m3-outline-variant)]">
                <span className="text-xs font-bold tracking-tight flex items-center gap-1.5">
                  <BarChart2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                  Statistik Dokumen Detail
                </span>
                <button
                  type="button"
                  onClick={() => setStatsOpen(false)}
                  aria-label="Tutup Statistik Dokumen"
                  className="h-6 w-6 rounded-md flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <dl className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[var(--m3-on-surface-variant)]">Halaman Total</dt>
                  <dd className="font-mono font-semibold tabular-nums">{totalPages}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[var(--m3-on-surface-variant)]">Total Kata</dt>
                  <dd className="font-mono font-bold tabular-nums">
                    {stats.words.toLocaleString('id-ID')}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[var(--m3-on-surface-variant)]">Karakter (dengan spasi)</dt>
                  <dd className="font-mono font-semibold tabular-nums">
                    {stats.charsWithSpaces.toLocaleString('id-ID')}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[var(--m3-on-surface-variant)]">Karakter (tanpa spasi)</dt>
                  <dd className="font-mono font-semibold tabular-nums">
                    {stats.charsWithoutSpaces.toLocaleString('id-ID')}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[var(--m3-on-surface-variant)]">Jumlah Paragraf</dt>
                  <dd className="font-mono font-semibold tabular-nums">
                    {stats.paragraphs.toLocaleString('id-ID')}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[var(--m3-on-surface-variant)]">Komentar Terbuka</dt>
                  <dd className="font-mono font-semibold tabular-nums">{openCommentCount}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1.5 mt-1.5 border-t border-[var(--m3-outline-variant)]">
                  <dt className="text-[var(--m3-on-surface-variant)]">Estimasi Waktu Baca</dt>
                  <dd className="font-semibold text-[var(--m3-primary)] tabular-nums">
                    {stats.readingTimeMinutes > 0
                      ? `~${stats.readingTimeMinutes} menit`
                      : '< 1 menit'}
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
          title="Klik untuk membuka Pengaturan Halaman (Page Setup)"
          aria-label="Pengaturan Ukuran Kertas dan Tata Letak"
          className="m3-tactile hidden lg:inline-flex items-center h-7 px-2 rounded-lg font-medium text-[var(--m3-primary)] hover:bg-[var(--m3-surface-container)] whitespace-nowrap cursor-pointer"
        >
          {paperSize} · {orientation === 'landscape' ? 'Landscape' : 'Portrait'} · {columns} Kolom
        </button>

        <span aria-hidden="true" className="hidden xl:inline opacity-45">
          |
        </span>
        <button
          type="button"
          onClick={onOpenLanguageOptions}
          title="Klik untuk mengatur bahasa pemeriksaan ejaan di Opsi"
          aria-label="Bahasa Pemeriksaan Dokumen"
          className="m3-tactile hidden xl:inline-flex items-center gap-1 h-7 px-2 rounded-lg text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] whitespace-nowrap cursor-pointer"
        >
          <Globe className="w-3 h-3 text-[var(--m3-primary)]" />
          <span>{proofingLanguage === 'en' ? 'English (US)' : 'Bahasa Indonesia'}</span>
        </button>

        {trackChangesEnabled && (
          <span className="hidden 2xl:inline-flex items-center px-2 py-0.5 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-[10px] font-bold whitespace-nowrap">
            Lacak Perubahan Aktif
          </span>
        )}
      </div>

      {/* Right: Focus Mode + Fit-to-Width + Interactive Word Zoom Slider (- [slider] + 100%) */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleFocusMode}
          aria-pressed={focusMode}
          aria-label={focusMode ? 'Keluar dari Focus Mode' : 'Aktifkan Focus Mode'}
          className={`m3-tactile h-9 sm:h-7 px-2 sm:px-2.5 rounded-lg font-semibold text-[11px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            focusMode
              ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
              : 'hover:bg-[var(--m3-surface-container)] text-[var(--m3-on-surface)]'
          }`}
        >
          {focusMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{focusMode ? 'Keluar Fokus' : 'Focus Mode'}</span>
        </button>

        {onFitWidth && (
          <button
            type="button"
            onClick={onFitWidth}
            title="Sesuaikan lebar kertas dengan layar (Fit)"
            aria-label="Sesuaikan Zoom Kertas dengan Lebar Layar"
            className="m3-tactile h-9 sm:h-7 px-2 rounded-lg bg-[var(--m3-surface-container)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] text-[var(--m3-primary)] font-semibold text-[11px] cursor-pointer whitespace-nowrap"
          >
            Fit
          </button>
        )}

        <div className="h-4 w-px bg-[var(--m3-outline-variant)] hidden sm:block" />

        <div className="flex items-center gap-0.5 sm:gap-1" role="group" aria-label="Pengaturan Zoom Kertas">
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(35, zoomPercent - 10))}
            aria-label="Perkecil Kertas"
            className="m3-tactile h-9 w-8 sm:h-7 sm:w-7 rounded-lg flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          <input
            type="range"
            aria-label="Geser Tingkat Zoom Kertas"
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
            aria-label="Perbesar Kertas"
            className="m3-tactile h-9 w-8 sm:h-7 sm:w-7 rounded-lg flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onZoomChange(100)}
            title="Reset Zoom ke 100%"
            aria-label={`Zoom saat ini ${zoomPercent}%, klik untuk reset ke 100%`}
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
