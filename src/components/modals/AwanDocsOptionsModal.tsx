import React, { useEffect, useState } from 'react';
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

type OptionsCategory =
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
  options: AwanDocsOptions;
  onClose: () => void;
  onSaveOptions: (next: AwanDocsOptions) => void;
  onClearCache: () => void;
  onClearAllLocalData: () => Promise<void>;
}

const CATEGORIES: Array<{ id: OptionsCategory; label: string; icon: React.ReactNode }> = [
  { id: 'general', label: 'Umum', icon: <Settings className="w-4 h-4" /> },
  { id: 'display', label: 'Tampilan', icon: <Eye className="w-4 h-4" /> },
  { id: 'proofing', label: 'Pemeriksaan', icon: <ShieldCheck className="w-4 h-4" /> },
  { id: 'save', label: 'Simpan', icon: <Save className="w-4 h-4" /> },
  { id: 'language', label: 'Bahasa', icon: <Globe className="w-4 h-4" /> },
  { id: 'accessibility', label: 'Aksesibilitas', icon: <Accessibility className="w-4 h-4" /> },
  { id: 'advanced', label: 'Lanjutan', icon: <Sliders className="w-4 h-4" /> },
  { id: 'customizeRibbon', label: 'Sesuaikan Ribbon', icon: <LayoutGrid className="w-4 h-4" /> },
  { id: 'qat', label: 'Toolbar Akses Cepat', icon: <Zap className="w-4 h-4" /> },
  { id: 'trustCenter', label: 'Pusat Kepercayaan', icon: <Shield className="w-4 h-4" /> },
];

const RIBBON_TAB_LABELS: Array<{ key: CustomizableRibbonTab; label: string; desc: string }> = [
  { key: 'design', label: 'Desain', desc: 'Tema, Style Set, Watermark, Warna & Batas Halaman' },
  { key: 'layout', label: 'Tata Letak', desc: 'Margin, Ukuran Kertas, Kolom, Paragraf & Atur Objek' },
  { key: 'references', label: 'Referensi', desc: 'Daftar Isi, Catatan Kaki, Sitasi, Keterangan & Otoritas' },
  { key: 'mailings', label: 'Surat', desc: 'Amplop, Label, Mail Merge & Ekspor Massal' },
  { key: 'review', label: 'Tinjauan', desc: 'Ejaan PUEBI, Aksesibilitas, Komentar & Lacak Perubahan' },
  { key: 'view', label: 'Tampilan', desc: 'Mode Baca, Zoom, Penggaris, Grid & Split Screen' },
  { key: 'help', label: 'Bantuan', desc: 'Pintasan Keyboard, Panduan & Informasi Aplikasi' },
];

const QAT_ITEMS: Array<{ key: QatButtonKey; label: string; desc: string }> = [
  { key: 'newDoc', label: 'Dokumen Baru', desc: 'Buat dokumen kosong baru 1-klik' },
  { key: 'save', label: 'Simpan Lokal', desc: 'Simpan langsung ke IndexedDB' },
  { key: 'undo', label: 'Undo (Ctrl+Z)', desc: 'Batalkan perubahan terakhir' },
  { key: 'redo', label: 'Redo (Ctrl+Y)', desc: 'Ulangi perubahan yang dibatalkan' },
  { key: 'print', label: 'Cetak / PDF', desc: 'Buka dialog cetak browser' },
  { key: 'exportDocx', label: 'Ekspor .DOCX', desc: 'Unduh langsung file Microsoft Word' },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const AwanDocsOptionsModal: React.FC<AwanDocsOptionsModalProps> = ({
  open,
  options,
  onClose,
  onSaveOptions,
  onClearCache,
  onClearAllLocalData,
}) => {
  const [category, setCategory] = useState<OptionsCategory>('general');
  const [draft, setDraft] = useState<AwanDocsOptions>(options);
  const [storageInfo, setStorageInfo] = useState<{
    docCount: number;
    usedBytes: number;
    quotaBytes: number | null;
  } | null>(null);
  const [cacheNotice, setCacheNotice] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDraft({
      ...options,
      visibleRibbonTabs: { ...options.visibleRibbonTabs },
      qatButtons: { ...options.qatButtons },
    });
    setCacheNotice('');
    setConfirmWipe(false);
    estimateStorageUsage()
      .then(setStorageInfo)
      .catch(() => setStorageInfo(null));
  }, [open, options]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;

  const patch = (partial: Partial<AwanDocsOptions>) =>
    setDraft((prev) => ({ ...prev, ...partial }));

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Opsi AwanDocs (Word Options)"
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
              <h2 className="text-sm font-bold text-[var(--m3-on-surface)]">Opsi AwanDocs</h2>
              <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                Seluruh pengaturan tersimpan permanen di penyimpanan lokal browser Anda.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Opsi AwanDocs"
            className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Left Categories Sidebar + Right Scrollable Settings */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
          <nav
            aria-label="Kategori Pengaturan Opsi AwanDocs"
            className="sm:w-56 shrink-0 bg-[var(--m3-surface-container-low)] border-b sm:border-b-0 sm:border-r border-[var(--m3-outline-variant)] p-2 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto no-scrollbar"
          >
            {CATEGORIES.map((cat) => {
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

          <div className="flex-1 min-w-0 overflow-y-auto p-5 space-y-5">
            {/* 1. UMUM */}
            {category === 'general' && (
              <>
                <section className="space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                    Opsi Antarmuka Pengguna
                  </h3>
                  <CheckboxRow
                    checked={draft.showMiniToolbar}
                    onChange={(v) => patch({ showMiniToolbar: v })}
                    label="Tampilkan Mini Toolbar saat teks diseleksi"
                    desc="Menampilkan toolbar format cepat saat klik kanan atau menyeleksi teks."
                  />
                  <CheckboxRow
                    checked={draft.enableLivePreview}
                    onChange={(v) => patch({ enableLivePreview: v })}
                    label="Aktifkan Pratinjau Langsung (Live Preview)"
                    desc="Terapkan perubahan font, tema, dan warna secara instan pada kertas."
                  />
                  <CheckboxRow
                    checked={draft.autoCollapseRibbon}
                    onChange={(v) => patch({ autoCollapseRibbon: v })}
                    label="Ciutkan Ribbon otomatis (Mode Ringkas 1 Baris)"
                    desc="Menghemat ruang vertikal agar area kertas A4 lebih lega."
                  />
                  <CheckboxRow
                    checked={draft.hideSearchBox}
                    onChange={(v) => patch({ hideSearchBox: v })}
                    label="Sembunyikan kotak Pencarian di header secara default"
                    desc="Tetap dapat dibuka kapan saja dengan pintasan Alt+Q."
                  />
                  <div className="px-2 pt-1 flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="opt-screentip" className="text-xs font-semibold">
                      Gaya Tooltip (ScreenTip)
                    </label>
                    <select
                      id="opt-screentip"
                      value={draft.screenTipStyle}
                      onChange={(e) => patch({ screenTipStyle: e.target.value as ScreenTipStyle })}
                      className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                    >
                      <option value="detailed">Tampilkan deskripsi fitur lengkap</option>
                      <option value="simple">Tampilkan nama tombol ringkas</option>
                      <option value="none">Jangan tampilkan ScreenTip</option>
                    </select>
                  </div>
                </section>

                <section className="space-y-2.5 pt-3 border-t border-[var(--m3-outline-variant)]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                    Personalisasi AwanDocs Anda
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-2.5 px-2">
                    <div>
                      <label htmlFor="opt-uname" className="block text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                        Nama Pengguna (User name)
                      </label>
                      <input
                        id="opt-uname"
                        type="text"
                        value={draft.userName}
                        onChange={(e) => patch({ userName: e.target.value })}
                        placeholder="Nama lengkap penulis..."
                        className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-xs text-[var(--m3-on-surface)]"
                      />
                    </div>
                    <div>
                      <label htmlFor="opt-uinit" className="block text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                        Inisial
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
                      Tema Aplikasi
                    </label>
                    <select
                      id="opt-theme"
                      value={draft.themePreference}
                      onChange={(e) => patch({ themePreference: e.target.value as ThemePreference })}
                      className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                    >
                      <option value="light">Terang (Light Mode)</option>
                      <option value="dark">Gelap (Dark Mode)</option>
                      <option value="system">Ikuti Pengaturan Sistem</option>
                    </select>
                  </div>
                  <CheckboxRow
                    checked={draft.keepPaperWhiteInDarkMode}
                    onChange={(v) => patch({ keepPaperWhiteInDarkMode: v })}
                    label="Jangan pernah ubah warna kertas dokumen saat Dark Mode"
                    desc="Direkomendasikan aktif agar pratinjau kertas A4 tetap putih-hitam sesuai hasil cetak."
                  />
                </section>

                <section className="space-y-1.5 pt-3 border-t border-[var(--m3-outline-variant)]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                    Opsi Mulai (Start up)
                  </h3>
                  <CheckboxRow
                    checked={draft.showStartScreenOnOpen}
                    onChange={(v) => patch({ showStartScreenOnOpen: v })}
                    label="Tampilkan layar Beranda (Backstage) saat aplikasi dibuka"
                  />
                </section>
              </>
            )}

            {/* 2. TAMPILAN */}
            {category === 'display' && (
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  Opsi Tampilan Halaman &amp; Marka
                </h3>
                <CheckboxRow
                  checked={draft.showRulers}
                  onChange={(v) => patch({ showRulers: v })}
                  label="Tampilkan Penggaris (Ruler) Horizontal & Vertikal"
                />
                <CheckboxRow
                  checked={draft.showCropMarks}
                  onChange={(v) => patch({ showCropMarks: v })}
                  label="Tampilkan Garis Margin / Crop Marks di sudut area cetak kertas"
                />
                <CheckboxRow
                  checked={draft.showPilcrow}
                  onChange={(v) => patch({ showPilcrow: v })}
                  label="Tampilkan Tanda Paragraf (¶)"
                />
                <CheckboxRow
                  checked={draft.showWhitespaceMarks}
                  onChange={(v) => patch({ showWhitespaceMarks: v })}
                  label="Tampilkan spasi & batas antar paragraf (grid bantu halus)"
                />
                <CheckboxRow
                  checked={draft.printBackgroundColors}
                  onChange={(v) => patch({ printBackgroundColors: v })}
                  label="Cetak warna latar & gambar halaman saat Cetak / Simpan PDF"
                />
              </section>
            )}

            {/* 3. PEMERIKSAAN */}
            {category === 'proofing' && (
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  Pemeriksaan Ejaan &amp; Pengetikan
                </h3>
                <CheckboxRow
                  checked={draft.spellCheckAsYouType}
                  onChange={(v) => patch({ spellCheckAsYouType: v })}
                  label="Cek ejaan otomatis saat mengetik (spellcheck browser)"
                />
                <CheckboxRow
                  checked={draft.ignoreAllCaps}
                  onChange={(v) => patch({ ignoreAllCaps: v })}
                  label="Abaikan kata berhuruf kapital semua (mis. SKRIPSI, PUEBI, API)"
                />
                <CheckboxRow
                  checked={draft.ignoreWordsWithNumbers}
                  onChange={(v) => patch({ ignoreWordsWithNumbers: v })}
                  label="Abaikan kata yang mengandung angka (mis. ISO9001, Bab2)"
                />
                <CheckboxRow
                  checked={draft.autoCapitalizeSentences}
                  onChange={(v) => patch({ autoCapitalizeSentences: v })}
                  label="Kapitalisasi otomatis huruf pertama awal kalimat"
                />
              </section>
            )}

            {/* 4. SIMPAN */}
            {category === 'save' && (
              <section className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  Simpan Otomatis &amp; Penyimpanan Lokal
                </h3>
                <CheckboxRow
                  checked={draft.autoSaveEnabled}
                  onChange={(v) => patch({ autoSaveEnabled: v })}
                  label="Aktifkan Simpan Otomatis (AutoSave) ke IndexedDB"
                />
                <div className="px-2 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="opt-autosave" className="text-xs font-semibold">
                    Interval simpan otomatis (detik)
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
                    Format ekspor cepat default
                  </label>
                  <select
                    id="opt-exportfmt"
                    value={draft.defaultExportFormat}
                    onChange={(e) => patch({ defaultExportFormat: e.target.value as 'docx' | 'pdf' })}
                    className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                  >
                    <option value="docx">Microsoft Word (.docx)</option>
                    <option value="pdf">Dokumen PDF (via Cetak)</option>
                  </select>
                </div>

                <div className="p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <HardDrive className="w-4 h-4 text-[var(--m3-primary)]" />
                    <span>Kapasitas Penyimpanan Lokal (IndexedDB)</span>
                  </div>
                  <div className="text-xs text-[var(--m3-on-surface-variant)]">
                    {storageInfo ? (
                      <>
                        Tersimpan <strong>{storageInfo.docCount} dokumen</strong> (~
                        <strong>{formatBytes(storageInfo.usedBytes)}</strong>)
                        {storageInfo.quotaBytes
                          ? ` dari kuota browser ${formatBytes(storageInfo.quotaBytes)}`
                          : ''}
                        .
                      </>
                    ) : (
                      'Menghitung penggunaan penyimpanan...'
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClearCache();
                        setCacheNotice('Cache preferensi sementara berhasil dibersihkan.');
                      }}
                      className="m3-tactile h-8 px-3.5 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold cursor-pointer"
                    >
                      Bersihkan Cache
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

            {/* 5. BAHASA */}
            {category === 'language' && (
              <section className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  Bahasa Antarmuka &amp; Pemeriksaan Ejaan
                </h3>
                <div className="px-2 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="opt-uilang" className="text-xs font-semibold">
                    Bahasa Antarmuka Utama
                  </label>
                  <select
                    id="opt-uilang"
                    value={draft.uiLanguage}
                    onChange={(e) => patch({ uiLanguage: e.target.value as 'id' | 'en' })}
                    className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                  >
                    <option value="id">Bahasa Indonesia</option>
                    <option value="en">English</option>
                  </select>
                </div>
                <div className="px-2 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="opt-prooflang" className="text-xs font-semibold">
                    Bahasa Pemeriksaan Ejaan &amp; Baca Keras
                  </label>
                  <select
                    id="opt-prooflang"
                    value={draft.proofingLanguage}
                    onChange={(e) => patch({ proofingLanguage: e.target.value as 'id-ID' | 'en-US' })}
                    className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                  >
                    <option value="id-ID">Indonesia (id-ID / PUEBI)</option>
                    <option value="en-US">English (en-US)</option>
                  </select>
                </div>
              </section>
            )}

            {/* 6. AKSESIBILITAS */}
            {category === 'accessibility' && (
              <section className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  Aksesibilitas &amp; Kenyamanan Visual
                </h3>
                <CheckboxRow
                  checked={draft.highContrastUi}
                  onChange={(v) => patch({ highContrastUi: v })}
                  label="Mode Kontras Tinggi UI"
                  desc="Mempertegas batas tombol, panel, dan kontras teks antarmuka."
                />
                <CheckboxRow
                  checked={draft.reduceMotion}
                  onChange={(v) => patch({ reduceMotion: v })}
                  label="Kurangi Animasi (Reduce Motion)"
                  desc="Menonaktifkan animasi transisi Ribbon, popover, dan modal."
                />
                <div className="px-2 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <label htmlFor="opt-fontscale">Skala Ukuran Font UI</label>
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
                    <span>100% (Standar)</span>
                    <span>120%</span>
                  </div>
                </div>
              </section>
            )}

            {/* 7. LANJUTAN */}
            {category === 'advanced' && (
              <section className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  Pengaturan Lanjutan Editor
                </h3>
                <div className="px-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label htmlFor="opt-unit" className="text-xs font-semibold block">
                      Satuan Pengukuran (Ruler &amp; Margin)
                    </label>
                    <span className="text-[11px] text-[var(--m3-on-surface-variant)]">
                      Mengubah label penggaris dan satuan margin/indentasi.
                    </span>
                  </div>
                  <select
                    id="opt-unit"
                    value={draft.measurementUnit}
                    onChange={(e) => patch({ measurementUnit: e.target.value as MeasurementUnit })}
                    className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                  >
                    <option value="cm">Sentimeter (cm)</option>
                    <option value="in">Inci (in)</option>
                    <option value="pt">Poin (pt)</option>
                  </select>
                </div>
                <div className="px-2 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="opt-paste" className="text-xs font-semibold">
                    Perilaku Tempel (Paste) Default
                  </label>
                  <select
                    id="opt-paste"
                    value={draft.defaultPasteMode}
                    onChange={(e) => patch({ defaultPasteMode: e.target.value as PasteDefaultMode })}
                    className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                  >
                    <option value="keep">Pertahankan Format (Smart Sanitize)</option>
                    <option value="merge">Gabung Format</option>
                    <option value="plain">Teks Polos Saja</option>
                  </select>
                </div>
                <div className="px-2 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="opt-undo" className="text-xs font-semibold">
                    Batas Maksimum Riwayat Undo
                  </label>
                  <select
                    id="opt-undo"
                    value={draft.maxUndoHistory}
                    onChange={(e) =>
                      patch({ maxUndoHistory: Number(e.target.value) as 50 | 100 | 200 })
                    }
                    className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold"
                  >
                    <option value={50}>50 langkah</option>
                    <option value={100}>100 langkah (Standar)</option>
                    <option value={200}>200 langkah</option>
                  </select>
                </div>
              </section>
            )}

            {/* 8. SESUAIKAN RIBBON */}
            {category === 'customizeRibbon' && (
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  Tampilkan / Sembunyikan Tab Ribbon
                </h3>
                <p className="text-[11px] text-[var(--m3-on-surface-variant)] px-2 pb-1">
                  Tab File, Beranda, dan Sisipkan selalu aktif agar fungsi inti editor tetap tersedia.
                </p>
                {RIBBON_TAB_LABELS.map((tab) => (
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

            {/* 9. TOOLBAR AKSES CEPAT (QAT) */}
            {category === 'qat' && (
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  Tombol Quick Access Toolbar (Header Kiri Atas)
                </h3>
                {QAT_ITEMS.map((item) => (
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

            {/* 10. PUSAT KEPERCAYAAN */}
            {category === 'trustCenter' && (
              <section className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  Privasi &amp; Keamanan Lokal (Trust Center)
                </h3>
                <div className="p-4 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 space-y-1.5">
                  <div className="text-xs font-bold text-[var(--m3-on-surface)]">
                    100% Lokal di Browser Anda (Zero Cloud Upload)
                  </div>
                  <p className="text-xs text-[var(--m3-on-surface-variant)] leading-relaxed">
                    Seluruh dokumen, metadata, sitasi, dan pengaturan AwanDocs disimpan eksklusif di penyimpanan lokal browser Anda (IndexedDB &amp; localStorage). Tidak ada isi dokumen yang dikirim ke server eksternal mana pun.
                  </p>
                </div>

                <CheckboxRow
                  checked={draft.warnExternalDocx}
                  onChange={(v) => patch({ warnExternalDocx: v })}
                  label="Tampilkan notifikasi verifikasi saat membuka berkas .docx eksternal"
                />

                <div className="p-4 rounded-2xl border border-red-500/35 bg-red-500/5 space-y-2.5">
                  <div className="text-xs font-bold text-red-700 dark:text-red-300">
                    Zona Hapus Data Lokal
                  </div>
                  <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                    Menghapus seluruh dokumen tersimpan di IndexedDB serta seluruh preferensi localStorage AwanDocs. Tindakan ini tidak dapat dibatalkan.
                  </p>
                  {!confirmWipe ? (
                    <button
                      type="button"
                      onClick={() => setConfirmWipe(true)}
                      className="m3-tactile h-8 px-4 rounded-xl bg-red-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus Semua Data Lokal...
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
                        Ya, Hapus Permanen Sekarang
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmWipe(false)}
                        className="m3-tactile h-8 px-3 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-xs font-semibold cursor-pointer"
                      >
                        Batal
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
            onClick={() => setDraft({ ...DEFAULT_APP_OPTIONS })}
            className="m3-tactile h-9 px-4 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] hover:bg-[var(--m3-surface-container-high)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Default
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                onSaveOptions(draft);
                onClose();
              }}
              className="m3-tactile h-9 px-6 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              OK
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
