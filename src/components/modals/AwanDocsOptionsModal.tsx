import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Accessibility,
  Check,
  Eye,
  Globe,
  HardDrive,
  LayoutGrid,
  RotateCcw,
  Save,
  Settings,
  Shield,
  ShieldCheck,
  Sliders,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  AwanDocsOptions,
  CustomizableRibbonTab,
  DEFAULT_APP_OPTIONS,
  MeasurementUnit,
  PasteDefaultMode,
  QatButtonKey,
  ScreenTipStyle,
  ThemePreference,
} from '../../utils/appOptions';
import { estimateStorageUsage } from '../../utils/documentStorage';
import { useI18n, type UiLanguagePreference } from '../../i18n';

export type OptionsCategory =
  | 'general'
  | 'display'
  | 'proofing'
  | 'save'
  | 'language'
  | 'accessibility'
  | 'advanced'
  | 'customizeRibbon'
  | 'qat'
  | 'trustCenter';

interface AwanDocsOptionsModalProps {
  open: boolean;
  initialCategory?: OptionsCategory;
  options: AwanDocsOptions;
  onClose: () => void;
  onSaveOptions: (next: AwanDocsOptions) => void;
  onClearCache: () => void;
  onClearAllLocalData: () => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const CheckboxRow: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  desc?: string;
}> = ({ checked, onChange, label, desc }) => (
  <label className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-[var(--m3-surface-container-low)] cursor-pointer">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="mt-0.5 h-4 w-4 rounded accent-[var(--m3-primary)] shrink-0"
    />
    <div className="min-w-0">
      <div className="text-xs font-semibold text-[var(--m3-on-surface)]">{label}</div>
      {desc && <div className="text-[11px] text-[var(--m3-on-surface-variant)] mt-0.5">{desc}</div>}
    </div>
  </label>
);

export const AwanDocsOptionsModal: React.FC<AwanDocsOptionsModalProps> = ({
  open,
  initialCategory = 'general',
  options,
  onClose,
  onSaveOptions,
  onClearCache,
  onClearAllLocalData,
}) => {
  const { lang, langPreference, setLang, t, pick } = useI18n();
  const [category, setCategory] = useState<OptionsCategory>(initialCategory);
  const [draft, setDraft] = useState<AwanDocsOptions>(options);
  const [storageInfo, setStorageInfo] = useState<{
    docCount: number;
    usedBytes: number;
    quotaBytes: number | null;
  } | null>(null);
  const [cacheNotice, setCacheNotice] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);

  const wasOpenRef = useRef(false);
  const initialLangRef = useRef<UiLanguagePreference>(options.uiLanguage || langPreference);

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }
    if (!wasOpenRef.current) {
      wasOpenRef.current = true;
      initialLangRef.current = options.uiLanguage || langPreference;
      setCategory(initialCategory);
      setDraft({
        ...options,
        uiLanguage: options.uiLanguage || langPreference,
        visibleRibbonTabs: { ...options.visibleRibbonTabs },
        qatButtons: { ...options.qatButtons },
      });
      setCacheNotice('');
      setConfirmWipe(false);
      estimateStorageUsage()
        .then(setStorageInfo)
        .catch(() => setStorageInfo(null));
    }
  }, [open, initialCategory, options, lang]);

  const handleCancel = useCallback(() => {
    setLang(initialLangRef.current);
    onClose();
  }, [setLang, onClose]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleCancel();
      }
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, handleCancel]);

  if (!open) return null;

  const patch = (partial: Partial<AwanDocsOptions>) =>
    setDraft((prev) => ({ ...prev, ...partial }));

  const categories: Array<{ id: OptionsCategory; label: string; icon: React.ReactNode }> = [
    { id: 'general', label: t('options.cat.general'), icon: <Settings className="w-4 h-4" /> },
    { id: 'display', label: t('options.cat.display'), icon: <Eye className="w-4 h-4" /> },
    { id: 'proofing', label: t('options.cat.proofing'), icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'save', label: t('options.cat.save'), icon: <Save className="w-4 h-4" /> },
    { id: 'language', label: t('options.cat.language'), icon: <Globe className="w-4 h-4" /> },
    { id: 'accessibility', label: t('options.cat.accessibility'), icon: <Accessibility className="w-4 h-4" /> },
    { id: 'advanced', label: t('options.cat.advanced'), icon: <Sliders className="w-4 h-4" /> },
    { id: 'customizeRibbon', label: t('options.cat.customizeRibbon'), icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'qat', label: t('options.cat.qat'), icon: <Zap className="w-4 h-4" /> },
    { id: 'trustCenter', label: t('options.cat.trustCenter'), icon: <Shield className="w-4 h-4" /> },
  ];

  const ribbonTabLabels: Array<{ key: CustomizableRibbonTab; label: string; desc: string }> = [
    {
      key: 'design',
      label: pick('Desain', 'Design'),
      desc: pick(
        'Tema, Style Set, Watermark, Warna & Batas Halaman',
        'Themes, Style Sets, Watermark, Page Color & Page Borders'
      ),
    },
    {
      key: 'layout',
      label: pick('Tata Letak', 'Layout'),
      desc: pick(
        'Margin, Ukuran Kertas, Kolom, Paragraf & Atur Objek',
        'Margins, Paper Size, Columns, Paragraph & Arrange Objects'
      ),
    },
    {
      key: 'references',
      label: pick('Referensi', 'References'),
      desc: pick(
        'Daftar Isi, Catatan Kaki, Sitasi, Keterangan & Otoritas',
        'Table of Contents, Footnotes, Citations, Captions & Authorities'
      ),
    },
    {
      key: 'mailings',
      label: pick('Surat', 'Mailings'),
      desc: pick(
        'Amplop, Label, Mail Merge & Ekspor Massal',
        'Envelopes, Labels, Mail Merge & Batch Export'
      ),
    },
    {
      key: 'review',
      label: pick('Tinjauan', 'Review'),
      desc: pick(
        'Ejaan PUEBI, Aksesibilitas, Komentar & Lacak Perubahan',
        'Spelling, Accessibility, Comments & Track Changes'
      ),
    },
    {
      key: 'view',
      label: pick('Tampilan', 'View'),
      desc: pick(
        'Mode Baca, Zoom, Penggaris, Grid & Split Screen',
        'Read Mode, Zoom, Ruler, Gridlines & Split View'
      ),
    },
    {
      key: 'help',
      label: pick('Bantuan', 'Help'),
      desc: pick(
        'Pintasan Keyboard, Panduan & Informasi Aplikasi',
        'Keyboard Shortcuts, Guided Tour & App Info'
      ),
    },
  ];

  const qatItems: Array<{ key: QatButtonKey; label: string; desc: string }> = [
    {
      key: 'newDoc',
      label: pick('Dokumen Baru', 'New Document'),
      desc: pick('Buat dokumen kosong baru 1-klik', 'Create a new blank document in 1 click'),
    },
    {
      key: 'save',
      label: pick('Simpan Lokal', 'Save Locally'),
      desc: pick('Simpan langsung ke IndexedDB', 'Save immediately to IndexedDB'),
    },
    {
      key: 'undo',
      label: 'Undo (Ctrl+Z)',
      desc: pick('Batalkan perubahan terakhir', 'Undo the last action'),
    },
    {
      key: 'redo',
      label: 'Redo (Ctrl+Y)',
      desc: pick('Ulangi perubahan yang dibatalkan', 'Redo the last undone action'),
    },
    {
      key: 'print',
      label: pick('Cetak / PDF', 'Print / PDF'),
      desc: pick('Buka dialog cetak browser', 'Open the browser print dialog'),
    },
    {
      key: 'exportDocx',
      label: pick('Ekspor .DOCX', 'Export .DOCX'),
      desc: pick('Unduh langsung file Microsoft Word', 'Download directly as a Microsoft Word file'),
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('options.ariaLabel')}
      className="no-print m3-backdrop-animate fixed inset-0 z-[60] p-2 sm:p-4 flex items-center justify-center bg-black/50"
    >
      <div className="m3-modal-animate w-full max-w-4xl max-h-[calc(100dvh-2rem)] h-[640px] flex flex-col overflow-hidden rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-2xl text-[var(--m3-on-surface)]">
        {/* Header */}
        <div className="shrink-0 px-5 py-3.5 bg-[var(--m3-surface-container)] border-b border-[var(--m3-outline-variant)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-2xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--m3-on-surface)]">{t('options.title')}</h2>
              <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                {t('options.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            aria-label={t('options.closeAria')}
            className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Left Categories Sidebar + Right Scrollable Settings */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
          <nav
            aria-label={t('options.navAria')}
            className="sm:w-56 shrink-0 bg-[var(--m3-surface-container-low)] border-b sm:border-b-0 sm:border-r border-[var(--m3-outline-variant)] p-2 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto no-scrollbar"
          >
            {categories.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`h-9 px-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                      : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)]'
                  }`}
                >
                  <span className="shrink-0 text-[var(--m3-primary)]">{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex-1 min-w-0 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-5">
            {/* 1. GENERAL */}
            {category === 'general' && (
              <>
                <section className="space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                    {pick('Opsi Antarmuka Pengguna', 'User Interface Options')}
                  </h3>
                  <CheckboxRow
                    checked={draft.showMiniToolbar}
                    onChange={(v) => patch({ showMiniToolbar: v })}
                    label={pick(
                      'Tampilkan Mini Toolbar saat teks diseleksi',
                      'Show Mini Toolbar on selection'
                    )}
                    desc={pick(
                      'Menampilkan toolbar format cepat saat klik kanan atau menyeleksi teks.',
                      'Shows a quick formatting toolbar when right-clicking or selecting text.'
                    )}
                  />
                  <CheckboxRow
                    checked={draft.enableLivePreview}
                    onChange={(v) => patch({ enableLivePreview: v })}
                    label={pick(
                      'Aktifkan Pratinjau Langsung (Live Preview)',
                      'Enable Live Preview'
                    )}
                    desc={pick(
                      'Terapkan perubahan font, tema, dan warna secara instan pada kertas.',
                      'Preview font, theme, and color changes instantly on the page.'
                    )}
                  />
                  <CheckboxRow
                    checked={draft.autoCollapseRibbon}
                    onChange={(v) => patch({ autoCollapseRibbon: v })}
                    label={pick(
                      'Ciutkan Ribbon otomatis (Mode Ringkas 1 Baris)',
                      'Collapse the Ribbon automatically (Compact 1-Row Mode)'
                    )}
                    desc={pick(
                      'Menghemat ruang vertikal agar area kertas A4 lebih lega.',
                      'Saves vertical space for a larger A4 editing canvas.'
                    )}
                  />
                  <CheckboxRow
                    checked={draft.hideSearchBox}
                    onChange={(v) => patch({ hideSearchBox: v })}
                    label={pick(
                      'Sembunyikan kotak Pencarian di header secara default',
                      'Collapse the Search box in the title bar by default'
                    )}
                    desc={pick(
                      'Tetap dapat dibuka kapan saja dengan pintasan Alt+Q.',
                      'Can still be opened anytime using Alt+Q.'
                    )}
                  />
                  <div className="px-2 pt-1 flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="opt-screentip" className="text-xs font-semibold">
                      {pick('Gaya Tooltip (ScreenTip)', 'ScreenTip Style')}
                    </label>
                    <select
                      id="opt-screentip"
                      value={draft.screenTipStyle}
                      onChange={(e) => patch({ screenTipStyle: e.target.value as ScreenTipStyle })}
                      className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                    >
                      <option value="detailed">
                        {pick('Tampilkan deskripsi fitur lengkap', 'Show feature descriptions in ScreenTips')}
                      </option>
                      <option value="simple">
                        {pick('Tampilkan nama tombol ringkas', 'Show compact button names only')}
                      </option>
                      <option value="none">
                        {pick('Jangan tampilkan ScreenTip', "Don't show ScreenTips")}
                      </option>
                    </select>
                  </div>
                </section>

                <section className="space-y-2.5 pt-3 border-t border-[var(--m3-outline-variant)]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                    {pick('Personalisasi AwanDocs Anda', 'Personalize your copy of AwanDocs')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-2.5 px-2">
                    <div>
                      <label htmlFor="opt-uname" className="block text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                        {pick('Nama Pengguna (User name)', 'User name')}
                      </label>
                      <input
                        id="opt-uname"
                        type="text"
                        value={draft.userName}
                        onChange={(e) => patch({ userName: e.target.value })}
                        placeholder={pick('Nama lengkap penulis...', 'Full author name...')}
                        className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-xs text-[var(--m3-on-surface)]"
                      />
                    </div>
                    <div>
                      <label htmlFor="opt-uinit" className="block text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                        {pick('Inisial', 'Initials')}
                      </label>
                      <input
                        id="opt-uinit"
                        type="text"
                        maxLength={4}
                        value={draft.userInitials}
                        onChange={(e) => patch({ userInitials: e.target.value.toUpperCase() })}
                        className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-xs font-mono text-[var(--m3-on-surface)]"
                      />
                    </div>
                  </div>
                  <div className="px-2 flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="opt-theme" className="text-xs font-semibold">
                      {pick('Tema Aplikasi', 'Application Theme')}
                    </label>
                    <select
                      id="opt-theme"
                      value={draft.themePreference}
                      onChange={(e) => patch({ themePreference: e.target.value as ThemePreference })}
                      className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                    >
                      <option value="light">{pick('Terang (Light Mode)', 'Light Mode')}</option>
                      <option value="dark">{pick('Gelap (Dark Mode)', 'Dark Mode')}</option>
                      <option value="system">{pick('Ikuti Pengaturan Sistem', 'Use System Setting')}</option>
                    </select>
                  </div>
                  <CheckboxRow
                    checked={draft.keepPaperWhiteInDarkMode}
                    onChange={(v) => patch({ keepPaperWhiteInDarkMode: v })}
                    label={pick(
                      'Jangan pernah ubah warna kertas dokumen saat Dark Mode',
                      'Never change the document page color in Dark Mode'
                    )}
                    desc={pick(
                      'Direkomendasikan aktif agar pratinjau kertas A4 tetap putih-hitam sesuai hasil cetak.',
                      'Recommended so the A4 page preview remains white with dark ink matching print output.'
                    )}
                  />
                </section>

                <section className="space-y-1.5 pt-3 border-t border-[var(--m3-outline-variant)]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                    {pick('Opsi Mulai (Start up)', 'Start up Options')}
                  </h3>
                  <CheckboxRow
                    checked={draft.showStartScreenOnOpen}
                    onChange={(v) => patch({ showStartScreenOnOpen: v })}
                    label={pick(
                      'Tampilkan layar Beranda (Backstage) saat aplikasi dibuka',
                      'Show the Start screen (Backstage) when this application starts'
                    )}
                  />
                </section>
              </>
            )}

            {/* 2. DISPLAY */}
            {category === 'display' && (
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  {pick('Opsi Tampilan Halaman & Marka', 'Page Display & Formatting Marks')}
                </h3>
                <CheckboxRow
                  checked={draft.showRulers}
                  onChange={(v) => patch({ showRulers: v })}
                  label={pick(
                    'Tampilkan Penggaris (Ruler) Horizontal & Vertikal',
                    'Show Horizontal & Vertical Rulers'
                  )}
                />
                <CheckboxRow
                  checked={draft.showCropMarks}
                  onChange={(v) => patch({ showCropMarks: v })}
                  label={pick(
                    'Tampilkan Garis Margin / Crop Marks di sudut area cetak kertas',
                    'Show margin guides / crop marks at page print corners'
                  )}
                />
                <CheckboxRow
                  checked={draft.showPilcrow}
                  onChange={(v) => patch({ showPilcrow: v })}
                  label={pick('Tampilkan Tanda Paragraf (¶)', 'Show Paragraph Marks (¶)')}
                />
                <CheckboxRow
                  checked={draft.showWhitespaceMarks}
                  onChange={(v) => patch({ showWhitespaceMarks: v })}
                  label={pick(
                    'Tampilkan spasi & batas antar paragraf (grid bantu halus)',
                    'Show spacing & paragraph boundaries (subtle guide grid)'
                  )}
                />
                <CheckboxRow
                  checked={draft.showEditorFocusRing}
                  onChange={(v) => patch({ showEditorFocusRing: v })}
                  label={t('options.display.editorFocusRing')}
                  desc={t('options.display.editorFocusRingDesc')}
                />
                <CheckboxRow
                  checked={draft.showColumnRule}
                  onChange={(v) => patch({ showColumnRule: v })}
                  label={t('options.display.columnRule')}
                  desc={t('options.display.columnRuleDesc')}
                />
                <CheckboxRow
                  checked={draft.printBackgroundColors}
                  onChange={(v) => patch({ printBackgroundColors: v })}
                  label={pick(
                    'Cetak warna latar & gambar halaman saat Cetak / Simpan PDF',
                    'Print background colors and images when Printing / Saving PDF'
                  )}
                />
              </section>
            )}

            {/* 3. PROOFING */}
            {category === 'proofing' && (
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  {pick('Pemeriksaan Ejaan & Pengetikan', 'Spelling & Typing Proofing')}
                </h3>
                <CheckboxRow
                  checked={draft.spellCheckAsYouType}
                  onChange={(v) => patch({ spellCheckAsYouType: v })}
                  label={pick(
                    'Cek ejaan otomatis saat mengetik (spellcheck browser)',
                    'Check spelling as you type (browser spellcheck)'
                  )}
                />
                <CheckboxRow
                  checked={draft.ignoreAllCaps}
                  onChange={(v) => patch({ ignoreAllCaps: v })}
                  label={pick(
                    'Abaikan kata berhuruf kapital semua (mis. SKRIPSI, PUEBI, API)',
                    'Ignore words in UPPERCASE (e.g., THESIS, IEEE, API)'
                  )}
                />
                <CheckboxRow
                  checked={draft.ignoreWordsWithNumbers}
                  onChange={(v) => patch({ ignoreWordsWithNumbers: v })}
                  label={pick(
                    'Abaikan kata yang mengandung angka (mis. ISO9001, Bab2)',
                    'Ignore words that contain numbers (e.g., ISO9001, Ch2)'
                  )}
                />
                <CheckboxRow
                  checked={draft.autoCapitalizeSentences}
                  onChange={(v) => patch({ autoCapitalizeSentences: v })}
                  label={pick(
                    'Kapitalisasi otomatis huruf pertama awal kalimat',
                    'Capitalize first letter of sentences automatically'
                  )}
                />
              </section>
            )}

            {/* 4. SAVE */}
            {category === 'save' && (
              <section className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  {pick('Simpan Otomatis & Penyimpanan Lokal', 'AutoSave & Local Storage')}
                </h3>
                <CheckboxRow
                  checked={draft.autoSaveEnabled}
                  onChange={(v) => patch({ autoSaveEnabled: v })}
                  label={pick(
                    'Aktifkan Simpan Otomatis (AutoSave) ke IndexedDB',
                    'Enable AutoSave to local IndexedDB'
                  )}
                />
                <div className="px-2 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="opt-autosave" className="text-xs font-semibold">
                    {pick('Interval simpan otomatis (detik)', 'AutoSave interval (seconds)')}
                  </label>
                  <input
                    id="opt-autosave"
                    type="number"
                    min={5}
                    max={300}
                    step={5}
                    disabled={!draft.autoSaveEnabled}
                    value={draft.autoSaveIntervalSec}
                    onChange={(e) =>
                      patch({
                        autoSaveIntervalSec: Math.max(5, Math.min(300, Number(e.target.value) || 30)),
                      })
                    }
                    className="h-8 w-24 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-mono text-[var(--m3-on-surface)]"
                  />
                </div>
                <div className="px-2 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="opt-exportfmt" className="text-xs font-semibold">
                    {pick('Format ekspor cepat default', 'Default quick export format')}
                  </label>
                  <select
                    id="opt-exportfmt"
                    value={draft.defaultExportFormat}
                    onChange={(e) => patch({ defaultExportFormat: e.target.value as 'docx' | 'pdf' })}
                    className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                  >
                    <option value="docx">Microsoft Word (.docx)</option>
                    <option value="pdf">{pick('Dokumen PDF (via Cetak)', 'PDF Document (via Print)')}</option>
                  </select>
                </div>

                <div className="p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <HardDrive className="w-4 h-4 text-[var(--m3-primary)]" />
                    <span>{pick('Kapasitas Penyimpanan Lokal (IndexedDB)', 'Local Storage Usage (IndexedDB)')}</span>
                  </div>
                  <div className="text-xs text-[var(--m3-on-surface-variant)]">
                    {storageInfo ? (
                      lang === 'en' ? (
                        <>
                          Saved <strong>{storageInfo.docCount} {storageInfo.docCount === 1 ? 'document' : 'documents'}</strong> (~
                          <strong>{formatBytes(storageInfo.usedBytes)}</strong>)
                          {storageInfo.quotaBytes
                            ? ` of ${formatBytes(storageInfo.quotaBytes)} browser quota`
                            : ''}
                          .
                        </>
                      ) : (
                        <>
                          Tersimpan <strong>{storageInfo.docCount} dokumen</strong> (~
                          <strong>{formatBytes(storageInfo.usedBytes)}</strong>)
                          {storageInfo.quotaBytes
                            ? ` dari kuota browser ${formatBytes(storageInfo.quotaBytes)}`
                            : ''}
                          .
                        </>
                      )
                    ) : (
                      pick('Menghitung penggunaan penyimpanan...', 'Calculating storage usage...')
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClearCache();
                        setCacheNotice(
                          pick(
                            'Cache preferensi sementara berhasil dibersihkan.',
                            'Temporary preferences cache cleared successfully.'
                          )
                        );
                      }}
                      className="m3-tactile h-8 px-3.5 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold cursor-pointer"
                    >
                      {pick('Bersihkan Cache', 'Clear Cache')}
                    </button>
                    {cacheNotice && (
                      <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        {cacheNotice}
                      </span>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* 5. LANGUAGE */}
            {category === 'language' && (
              <section className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  {pick('Bahasa Antarmuka & Pemeriksaan Ejaan', 'Display & Proofing Language')}
                </h3>
                <div className="px-2 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="opt-uilang" className="text-xs font-semibold">
                    {pick('Bahasa Antarmuka Utama', 'Primary Interface Language')}
                  </label>
                  <select
                    id="opt-uilang"
                    value={draft.uiLanguage}
                    onChange={(e) => {
                      const nextLang = e.target.value as 'auto' | 'id' | 'en';
                      patch({ uiLanguage: nextLang });
                      setLang(nextLang);
                    }}
                    className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                  >
                    <option value="auto">
                      {pick('Otomatis (Ikuti Browser)', 'Auto (Follow Browser)')}
                    </option>
                    <option value="id">Bahasa Indonesia</option>
                    <option value="en">English</option>
                  </select>
                </div>
                <div className="px-2 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="opt-prooflang" className="text-xs font-semibold">
                    {pick('Bahasa Pemeriksaan Ejaan & Baca Keras', 'Spelling & Read Aloud Language')}
                  </label>
                  <select
                    id="opt-prooflang"
                    value={draft.proofingLanguage}
                    onChange={(e) => patch({ proofingLanguage: e.target.value as 'id-ID' | 'en-US' })}
                    className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                  >
                    <option value="id-ID">{pick('Indonesia (id-ID / PUEBI)', 'Indonesian (id-ID / PUEBI)')}</option>
                    <option value="en-US">English (en-US)</option>
                  </select>
                </div>
              </section>
            )}

            {/* 6. ACCESSIBILITY */}
            {category === 'accessibility' && (
              <section className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  {pick('Aksesibilitas & Kenyamanan Visual', 'Accessibility & Visual Comfort')}
                </h3>
                <CheckboxRow
                  checked={draft.highContrastUi}
                  onChange={(v) => patch({ highContrastUi: v })}
                  label={pick('Mode Kontras Tinggi UI', 'High Contrast UI Mode')}
                  desc={pick(
                    'Mempertegas batas tombol, panel, dan kontras teks antarmuka.',
                    'Strengthens button borders, panels, and interface text contrast.'
                  )}
                />
                <CheckboxRow
                  checked={draft.reduceMotion}
                  onChange={(v) => patch({ reduceMotion: v })}
                  label={pick('Kurangi Animasi (Reduce Motion)', 'Reduce Motion')}
                  desc={pick(
                    'Menonaktifkan animasi transisi Ribbon, popover, dan modal.',
                    'Disables transition animations for the Ribbon, popovers, and modals.'
                  )}
                />
                <div className="px-2 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <label htmlFor="opt-fontscale">
                      {pick('Skala Ukuran Font UI', 'UI Font Size Scale')}
                    </label>
                    <span className="font-mono text-[var(--m3-primary)]">{draft.uiFontScalePct}%</span>
                  </div>
                  <input
                    id="opt-fontscale"
                    type="range"
                    min={90}
                    max={120}
                    step={5}
                    value={draft.uiFontScalePct}
                    onChange={(e) => patch({ uiFontScalePct: Number(e.target.value) })}
                    className="w-full accent-[var(--m3-primary)]"
                  />
                  <div className="flex justify-between text-[10.5px] text-[var(--m3-on-surface-variant)] font-mono">
                    <span>90%</span>
                    <span>{pick('100% (Standar)', '100% (Default)')}</span>
                    <span>120%</span>
                  </div>
                </div>
              </section>
            )}

            {/* 7. ADVANCED */}
            {category === 'advanced' && (
              <section className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  {pick('Pengaturan Lanjutan Editor', 'Advanced Editor Settings')}
                </h3>
                <div className="px-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label htmlFor="opt-unit" className="text-xs font-semibold block">
                      {pick('Satuan Pengukuran (Ruler & Margin)', 'Measurement Units (Ruler & Margins)')}
                    </label>
                    <span className="text-[11px] text-[var(--m3-on-surface-variant)]">
                      {pick(
                        'Mengubah label penggaris dan satuan margin/indentasi.',
                        'Changes ruler labels and margin/indentation units.'
                      )}
                    </span>
                  </div>
                  <select
                    id="opt-unit"
                    value={draft.measurementUnit}
                    onChange={(e) => patch({ measurementUnit: e.target.value as MeasurementUnit })}
                    className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                  >
                    <option value="cm">{pick('Sentimeter (cm)', 'Centimeters (cm)')}</option>
                    <option value="in">{pick('Inci (in)', 'Inches (in)')}</option>
                    <option value="pt">{pick('Poin (pt)', 'Points (pt)')}</option>
                  </select>
                </div>
                <div className="px-2 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="opt-paste" className="text-xs font-semibold">
                    {pick('Perilaku Tempel (Paste) Default', 'Default Paste Behavior')}
                  </label>
                  <select
                    id="opt-paste"
                    value={draft.defaultPasteMode}
                    onChange={(e) => patch({ defaultPasteMode: e.target.value as PasteDefaultMode })}
                    className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                  >
                    <option value="keep">
                      {pick('Pertahankan Format (Smart Sanitize)', 'Keep Formatting (Smart Sanitize)')}
                    </option>
                    <option value="merge">{pick('Gabung Format', 'Merge Formatting')}</option>
                    <option value="plain">{pick('Teks Polos Saja', 'Keep Text Only')}</option>
                  </select>
                </div>
                <div className="px-2 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="opt-undo" className="text-xs font-semibold">
                    {pick('Batas Maksimum Riwayat Undo', 'Maximum Undo History Limit')}
                  </label>
                  <select
                    id="opt-undo"
                    value={draft.maxUndoHistory}
                    onChange={(e) =>
                      patch({ maxUndoHistory: Number(e.target.value) as 50 | 100 | 200 })
                    }
                    className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                  >
                    <option value={50}>{pick('50 langkah', '50 steps')}</option>
                    <option value={100}>{pick('100 langkah (Standar)', '100 steps (Default)')}</option>
                    <option value={200}>{pick('200 langkah', '200 steps')}</option>
                  </select>
                </div>
              </section>
            )}

            {/* 8. CUSTOMIZE RIBBON */}
            {category === 'customizeRibbon' && (
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  {pick('Tampilkan / Sembunyikan Tab Ribbon', 'Show / Hide Ribbon Tabs')}
                </h3>
                <p className="text-[11px] text-[var(--m3-on-surface-variant)] px-2 pb-1">
                  {pick(
                    'Tab File, Beranda, dan Sisipkan selalu aktif agar fungsi inti editor tetap tersedia.',
                    'File, Home, and Insert tabs are always enabled so core editing tools remain accessible.'
                  )}
                </p>
                {ribbonTabLabels.map((tab) => (
                  <CheckboxRow
                    key={tab.key}
                    checked={Boolean(draft.visibleRibbonTabs[tab.key])}
                    onChange={(v) =>
                      patch({
                        visibleRibbonTabs: { ...draft.visibleRibbonTabs, [tab.key]: v },
                      })
                    }
                    label={tab.label}
                    desc={tab.desc}
                  />
                ))}
              </section>
            )}

            {/* 9. QUICK ACCESS TOOLBAR (QAT) */}
            {category === 'qat' && (
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  {pick(
                    'Tombol Quick Access Toolbar (Header Kiri Atas)',
                    'Quick Access Toolbar Buttons (Top-Left Header)'
                  )}
                </h3>
                {qatItems.map((item) => (
                  <CheckboxRow
                    key={item.key}
                    checked={Boolean(draft.qatButtons[item.key])}
                    onChange={(v) =>
                      patch({
                        qatButtons: { ...draft.qatButtons, [item.key]: v },
                      })
                    }
                    label={item.label}
                    desc={item.desc}
                  />
                ))}
              </section>
            )}

            {/* 10. TRUST CENTER */}
            {category === 'trustCenter' && (
              <section className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  {pick('Privasi & Keamanan Lokal (Trust Center)', 'Privacy & Local Security (Trust Center)')}
                </h3>
                <div className="p-4 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 space-y-1.5">
                  <div className="text-xs font-bold text-[var(--m3-on-surface)]">
                    {pick(
                      '100% Lokal di Browser Anda (Zero Cloud Upload)',
                      '100% Local in Your Browser (Zero Cloud Upload)'
                    )}
                  </div>
                  <p className="text-xs text-[var(--m3-on-surface-variant)] leading-relaxed">
                    {pick(
                      'Seluruh dokumen, metadata, sitasi, dan pengaturan AwanDocs disimpan eksklusif di penyimpanan lokal browser Anda (IndexedDB & localStorage). Tidak ada isi dokumen yang dikirim ke server eksternal mana pun.',
                      'All documents, metadata, citations, and AwanDocs settings are stored exclusively in your browser local storage (IndexedDB & localStorage). No document content is ever uploaded to any external server.'
                    )}
                  </p>
                </div>

                <CheckboxRow
                  checked={draft.warnExternalDocx}
                  onChange={(v) => patch({ warnExternalDocx: v })}
                  label={pick(
                    'Tampilkan notifikasi verifikasi saat membuka berkas .docx eksternal',
                    'Show a verification notice when opening external .docx files'
                  )}
                />

                <div className="p-4 rounded-2xl border border-red-500/35 bg-red-500/5 space-y-2.5">
                  <div className="text-xs font-bold text-red-700 dark:text-red-300">
                    {pick('Zona Hapus Data Lokal', 'Local Data Wipe Zone')}
                  </div>
                  <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                    {pick(
                      'Menghapus seluruh dokumen tersimpan di IndexedDB serta seluruh preferensi localStorage AwanDocs. Tindakan ini tidak dapat dibatalkan.',
                      'Deletes all documents saved in IndexedDB and all AwanDocs localStorage preferences. This action cannot be undone.'
                    )}
                  </p>
                  {!confirmWipe ? (
                    <button
                      type="button"
                      onClick={() => setConfirmWipe(true)}
                      className="m3-tactile h-8 px-4 rounded-xl bg-red-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {pick('Hapus Semua Data Lokal...', 'Delete All Local Data...')}
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={async () => {
                          await onClearAllLocalData();
                          setConfirmWipe(false);
                          onClose();
                        }}
                        className="m3-tactile h-8 px-4 rounded-xl bg-red-700 text-white text-xs font-bold cursor-pointer"
                      >
                        {pick('Ya, Hapus Permanen Sekarang', 'Yes, Permanently Delete Now')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmWipe(false)}
                        className="m3-tactile h-8 px-3 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-xs font-semibold cursor-pointer"
                      >
                        {t('modal.common.cancel')}
                      </button>
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 relative z-10 px-5 py-3 bg-[var(--m3-surface-container)] border-t border-[var(--m3-outline-variant)] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setDraft({
                ...DEFAULT_APP_OPTIONS,
                visibleRibbonTabs: { ...DEFAULT_APP_OPTIONS.visibleRibbonTabs },
                qatButtons: { ...DEFAULT_APP_OPTIONS.qatButtons },
              });
              setLang(DEFAULT_APP_OPTIONS.uiLanguage);
            }}
            className="m3-tactile h-9 px-4 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] hover:bg-[var(--m3-surface-container-high)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t('options.resetDefault')}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
            >
              {t('modal.common.cancel')}
            </button>
            <button
              type="button"
              onClick={() => {
                setLang(draft.uiLanguage);
                onSaveOptions(draft);
                onClose();
              }}
              className="m3-tactile h-9 px-6 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              {t('modal.common.ok')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
