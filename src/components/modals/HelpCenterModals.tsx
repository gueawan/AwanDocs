import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bug,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  FileText,
  Info,
  Keyboard,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { DocSection, PageNumberInfo } from '../../types/document';

export type HelpCenterView = 'shortcuts' | 'tour' | 'whats-new' | 'bug-report' | 'about';

interface HelpCenterModalProps {
  open: boolean;
  view: HelpCenterView;
  onChangeView: (view: HelpCenterView) => void;
  onClose: () => void;
  onJumpToFeature?: (feature: 'metadata' | 'backstage' | 'rulers' | 'export') => void;
}

interface ShortcutRow {
  keys: string;
  action: string;
  category: 'Dokumen & Navigasi' | 'Format Teks' | 'Paragraf & Ukuran' | 'Sunting & Cari';
}

const KEYBOARD_SHORTCUTS: ShortcutRow[] = [
  { keys: 'Ctrl + S', action: 'Simpan dokumen instan ke penyimpanan lokal (IndexedDB)', category: 'Dokumen & Navigasi' },
  { keys: 'Ctrl + P', action: 'Cetak dokumen atau Ekspor PDF siap cetak', category: 'Dokumen & Navigasi' },
  { keys: 'Ctrl + G', action: 'Buka dialog Ke Halaman / Lompat ke Bab tertentu (Go To)', category: 'Dokumen & Navigasi' },
  { keys: 'Alt + Q', action: 'Fokus ke Pencarian Perintah Cepat (Tell Me)', category: 'Dokumen & Navigasi' },
  { keys: 'Esc', action: 'Keluar dari Mode Baca, Focus Mode, Format Painter, atau Header/Footer', category: 'Dokumen & Navigasi' },

  { keys: 'Ctrl + B', action: 'Tebal (Bold) pada teks terpilih', category: 'Format Teks' },
  { keys: 'Ctrl + I', action: 'Miring (Italic) pada teks terpilih', category: 'Format Teks' },
  { keys: 'Ctrl + U', action: 'Garis bawah (Underline) pada teks terpilih', category: 'Format Teks' },
  { keys: 'Ctrl + K', action: 'Sisipkan atau sunting Hyperlink', category: 'Format Teks' },
  { keys: 'Klik Ganda Painter', action: 'Kunci Format Painter untuk diterapkan berulang kali hingga Esc', category: 'Format Teks' },

  { keys: 'Ctrl + L', action: 'Rata Kiri (Align Left)', category: 'Paragraf & Ukuran' },
  { keys: 'Ctrl + E', action: 'Rata Tengah (Center)', category: 'Paragraf & Ukuran' },
  { keys: 'Ctrl + R', action: 'Rata Kanan (Align Right)', category: 'Paragraf & Ukuran' },
  { keys: 'Ctrl + J', action: 'Rata Kiri-Kanan (Justify)', category: 'Paragraf & Ukuran' },
  { keys: 'Ctrl + [', action: 'Perkecil ukuran huruf sebesar 1 pt', category: 'Paragraf & Ukuran' },
  { keys: 'Ctrl + ]', action: 'Perbesar ukuran huruf sebesar 1 pt', category: 'Paragraf & Ukuran' },

  { keys: 'Ctrl + Z', action: 'Urungkan tindakan terakhir (Undo)', category: 'Sunting & Cari' },
  { keys: 'Ctrl + Y / Ctrl + Shift + Z', action: 'Ulangi tindakan (Redo)', category: 'Sunting & Cari' },
  { keys: 'Ctrl + F', action: 'Buka bilah Cari Teks (Find)', category: 'Sunting & Cari' },
  { keys: 'Ctrl + H', action: 'Buka bilah Cari & Ganti (Find & Replace)', category: 'Sunting & Cari' },
  { keys: 'Ctrl + Shift + V', action: 'Tempel Teks Polos tanpa format bawaan (Paste Plain Text)', category: 'Sunting & Cari' },
];

const TOUR_STEPS: Array<{
  title: string;
  badge: string;
  description: string;
  tips: string[];
  actionLabel: string;
  featureKey: 'metadata' | 'rulers' | 'backstage' | 'export';
}> = [
  {
    title: 'Form Metadata Otomatis & Edit Langsung di Kertas',
    badge: 'Langkah 1 dari 4',
    description:
      'Isi judul skripsi, nama penulis, NIM, pembimbing, dan kampus di Form Metadata Otomatis, lalu Cover, Pengesahan, Daftar Isi, dan Daftar Pustaka langsung terbentuk rapi. Anda juga bisa mengklik judul Bab, Sub-bab, atau isi template langsung di atas kertas A4 dan perubahannya tersinkron dua arah.',
    tips: [
      'Klik ganda judul Bab di sidebar kiri atau ketik langsung di atas kertas A4.',
      'Daftar Isi dan nomor halaman ikut terbarui secara otomatis saat judul berubah.',
    ],
    actionLabel: 'Buka Form Metadata',
    featureKey: 'metadata',
  },
  {
    title: 'Penggaris Interaktif (Horizontal & Vertikal) Presisi',
    badge: 'Langkah 2 dari 4',
    description:
      'Geser batas margin kiri, kanan, atas, dan bawah langsung dari penggaris seperti Microsoft Word Desktop. Gunakan segitiga atas untuk First-Line Indent, segitiga bawah untuk Hanging Indent, atau klik penggaris untuk memasang Tab Stop.',
    tips: [
      'Tahan tombol Alt sambil menggeser penggaris untuk presisi bebas tanpa snap.',
      'Klik kanan atau klik ganda penggaris untuk membuka dialog Page Setup lengkap.',
    ],
    actionLabel: 'Tampilkan Penggaris',
    featureKey: 'rulers',
  },
  {
    title: 'File Backstage View & 19 Template Akademik/Kerja',
    badge: 'Langkah 3 dari 4',
    description:
      'Klik tab File untuk membuka tampilan Backstage penuh: pilih 19 template siap pakai (Skripsi, Makalah, Jurnal IEEE, Proposal, CV ATS, Surat Lamaran, Invoice, hingga Soal Ujian 2 Kolom), kelola daftar dokumen lokal, dan atur preferensi di Opsi AwanDocs.',
    tips: [
      'Tekan Ctrl+S kapan saja untuk menyimpan perubahan ke IndexedDB lokal secara instan.',
      'Semua dokumen Anda tetap berada di browser perangkat sendiri tanpa dikirim ke server.',
    ],
    actionLabel: 'Buka File Backstage',
    featureKey: 'backstage',
  },
  {
    title: 'Smart Header/Footer & Ekspor .DOCX Siap Cetak',
    badge: 'Langkah 4 dari 4',
    description:
      'Klik ganda area atas atau bawah kertas A4 untuk masuk Mode Header & Footer. Aktifkan Halaman Pertama Berbeda agar sampul bebas nomor halaman, dan pilih penomoran campuran akademik (i, ii, iii lalu 1, 2, 3 mulai BAB I) yang tetap utuh saat diekspor ke .DOCX.',
    tips: [
      'Ekspor .DOCX membawa margin 4-4-3-3, indentasi penggaris, Tab Stops, tabel, gambar, grafik, hingga daftar pustaka.',
      'Tekan Ctrl+P untuk mencetak langsung atau menyimpan sebagai PDF berkualitas vektor.',
    ],
    actionLabel: 'Unduh .DOCX Sekarang',
    featureKey: 'export',
  },
];

const WHATS_NEW_ITEMS = [
  {
    version: 'v2.5 (Terbaru)',
    date: 'Rilis Siap Pakai',
    highlights: [
      'Mini Selection Toolbar melayang otomatis saat Anda memblok teks di kertas A4 (bisa diaktifkan/dimatikan lewat Opsi).',
      'Smart Header & Footer Edit Mode: klik ganda area atas/bawah kertas dengan batas putus-putus, opsi Halaman Pertama Berbeda, dan penomoran campuran Romawi + Arab yang sinkron ke .DOCX.',
      'Format Painter sejati: klik sekali untuk sekali pakai, atau klik ganda untuk mengunci kuas format hingga menekan Esc.',
      'Pintasan keyboard MS Word Desktop penuh (Ctrl+S, Ctrl+P, Ctrl+F/H, Ctrl+G, Ctrl+Shift+V, Ctrl+B/I/U, Ctrl+L/E/R/J, Ctrl+[/]).',
      'Status Bar interaktif: klik Halaman X dari Y untuk membuka Go To (Ctrl+G), klik kata untuk statistik detail, dan klik info kertas untuk Page Setup.',
    ],
  },
  {
    version: 'v2.4',
    date: 'Peningkatan UX & Arsitektur',
    highlights: [
      'File Backstage View layar penuh + Galeri 19 Template Akademik, Kantor, dan Bisnis + Opsi AwanDocs 10 kategori.',
      'Pemisahan penuh menu Simpan (instan ke IndexedDB + toast) vs Simpan Sebagai (Salinan Baru, DOCX, PDF, JSON, MD/TXT).',
      'Edit langsung seluruh judul Bab, Sub-bab, dan elemen template di kertas A4 dengan sinkronisasi dua arah ke Sidebar & Daftar Isi.',
      'Penggaris Horizontal & Vertikal interaktif lengkap dengan First-Line Indent, Hanging Indent, Tab Stops, dan garis pandu putus-putus.',
    ],
  },
];

export const HelpCenterModal: React.FC<HelpCenterModalProps> = ({
  open,
  view,
  onChangeView,
  onClose,
  onJumpToFeature,
}) => {
  const [shortcutQuery, setShortcutQuery] = useState('');
  const [tourStep, setTourStep] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filteredShortcuts = useMemo(() => {
    const q = shortcutQuery.trim().toLowerCase();
    if (!q) return KEYBOARD_SHORTCUTS;
    const qCompact = q.replace(/\s+/g, '');
    return KEYBOARD_SHORTCUTS.filter((s) => {
      const keysLower = s.keys.toLowerCase();
      const keysCompact = keysLower.replace(/\s+/g, '');
      return (
        keysLower.includes(q) ||
        keysCompact.includes(qCompact) ||
        s.action.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [shortcutQuery]);

  const groupedShortcuts = useMemo(() => {
    const map = new Map<string, ShortcutRow[]>();
    for (const row of filteredShortcuts) {
      const list = map.get(row.category) || [];
      list.push(row);
      map.set(row.category, list);
    }
    return Array.from(map.entries());
  }, [filteredShortcuts]);

  if (!open) return null;

  const navItems: Array<{ id: HelpCenterView; label: string; icon: React.ReactNode }> = [
    { id: 'shortcuts', label: 'Pintasan Keyboard', icon: <Keyboard className="w-4 h-4" /> },
    { id: 'tour', label: 'Tur Panduan', icon: <Compass className="w-4 h-4" /> },
    { id: 'whats-new', label: 'Catatan Rilis', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'bug-report', label: 'Lapor Bug', icon: <Bug className="w-4 h-4" /> },
    { id: 'about', label: 'Tentang AwanDocs', icon: <Info className="w-4 h-4" /> },
  ];

  const activeTour = TOUR_STEPS[tourStep] || TOUR_STEPS[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pusat Bantuan AwanDocs"
      onClick={onClose}
      className="no-print m3-overlay-animate fixed inset-0 z-[80] bg-black/45 flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="m3-modal-animate w-full max-w-3xl max-h-[88vh] rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-2xl flex flex-col overflow-hidden text-[var(--m3-on-surface)]"
      >
        {/* Header */}
        <div className="shrink-0 px-5 py-3.5 border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold truncate">Pusat Bantuan AwanDocs</h2>
              <p className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                Pintasan keyboard, panduan interaktif, catatan rilis, dan dukungan lokal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Pusat Bantuan"
            className="m3-tactile h-8 w-8 rounded-lg flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] hover:text-[var(--m3-on-surface)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Pills */}
        <div className="shrink-0 px-4 py-2 border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`m3-tactile h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                    : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {view === 'shortcuts' && (
            <div className="space-y-4">
              <div className="relative p-0.5">
                <Search className="w-4 h-4 text-[var(--m3-on-surface-variant)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={shortcutQuery}
                  onChange={(e) => setShortcutQuery(e.target.value)}
                  placeholder="Cari pintasan (misal: Ctrl+S, Bold, rata tengah, Go To, Paste)..."
                  aria-label="Cari pintasan keyboard"
                  className="w-full h-10 pl-10 pr-3 rounded-xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-xs text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] focus:border-[var(--m3-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--m3-primary)]/30"
                />
              </div>

              {groupedShortcuts.length === 0 ? (
                <div className="text-center py-8 text-xs text-[var(--m3-on-surface-variant)]">
                  Tidak ada pintasan yang cocok dengan kata kunci "{shortcutQuery}".
                </div>
              ) : (
                <div className="space-y-4">
                  {groupedShortcuts.map(([category, rows]) => (
                    <div key={category} className="space-y-1.5">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                        {category}
                      </h3>
                      <div className="rounded-xl border border-[var(--m3-outline-variant)] divide-y divide-[var(--m3-outline-variant)]/70 overflow-hidden">
                        {rows.map((row) => (
                          <div
                            key={`${row.keys}-${row.action}`}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-[var(--m3-surface)] hover:bg-[var(--m3-surface-container)]/60"
                          >
                            <span className="text-xs text-[var(--m3-on-surface)]">{row.action}</span>
                            <kbd className="shrink-0 px-2 py-1 rounded-md bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)] text-[11px] font-mono font-bold text-[var(--m3-on-surface)] whitespace-nowrap">
                              {row.keys}
                            </kbd>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {view === 'tour' && (
            <div className="space-y-4">
              {/* Progress Indicator */}
              <div className="flex items-center gap-2">
                {TOUR_STEPS.map((st, idx) => (
                  <button
                    key={st.title}
                    type="button"
                    onClick={() => setTourStep(idx)}
                    aria-label={`Langkah ${idx + 1}: ${st.title}`}
                    className={`h-2 flex-1 rounded-full transition-colors cursor-pointer ${
                      idx === tourStep
                        ? 'bg-[var(--m3-primary)]'
                        : idx < tourStep
                          ? 'bg-[var(--m3-primary)]/45'
                          : 'bg-[var(--m3-outline-variant)]'
                    }`}
                  />
                ))}
              </div>

              <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container)]/50 p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-[11px] font-bold">
                    {activeTour.badge}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[var(--m3-on-surface)]">
                  {activeTour.title}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--m3-on-surface-variant)]">
                  {activeTour.description}
                </p>

                <ul className="space-y-2 pt-1">
                  {activeTour.tips.map((tip) => (
                    <li key={tip} className="flex items-start gap-2 text-xs text-[var(--m3-on-surface)]">
                      <CheckCircle2 className="w-4 h-4 text-[var(--m3-primary)] shrink-0 mt-0.5" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>

                {onJumpToFeature && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onJumpToFeature(activeTour.featureKey);
                      }}
                      className="m3-tactile h-9 px-4 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>{activeTour.actionLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={tourStep === 0}
                  onClick={() => setTourStep((s) => Math.max(0, s - 1))}
                  className="m3-tactile h-9 px-3.5 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-xs font-semibold text-[var(--m3-on-surface)] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Sebelumnya</span>
                </button>
                <span className="text-xs font-mono text-[var(--m3-on-surface-variant)]">
                  {tourStep + 1} / {TOUR_STEPS.length}
                </span>
                {tourStep < TOUR_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setTourStep((s) => Math.min(TOUR_STEPS.length - 1, s + 1))}
                    className="m3-tactile h-9 px-4 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Lanjut</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="m3-tactile h-9 px-4 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
                  >
                    Selesai Tur
                  </button>
                )}
              </div>
            </div>
          )}

          {view === 'whats-new' && (
            <div className="space-y-4">
              {WHATS_NEW_ITEMS.map((rel) => (
                <div
                  key={rel.version}
                  className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container)]/40 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--m3-on-surface)]">{rel.version}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-[11px] font-semibold">
                      {rel.date}
                    </span>
                  </div>
                  <ul className="space-y-1.5">
                    {rel.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-[var(--m3-on-surface)] leading-relaxed">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {view === 'bug-report' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container)]/50 p-5 space-y-3">
                <h3 className="text-sm font-bold text-[var(--m3-on-surface)] flex items-center gap-2">
                  <Bug className="w-4 h-4 text-[var(--m3-primary)]" />
                  Laporkan Bug atau Usulkan Fitur Baru
                </h3>
                <p className="text-xs leading-relaxed text-[var(--m3-on-surface-variant)]">
                  Menemukan kendala tampilan, tata letak ekspor .DOCX, atau ingin menyarankan fitur baru untuk AwanDocs? Silakan buat laporan langsung melalui halaman GitHub Issues resmi agar bisa segera ditindaklanjuti.
                </p>
                <div className="pt-1">
                  <a
                    href="https://github.com/gueawan/AwanDocs/issues"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="m3-tactile h-10 px-4 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold inline-flex items-center gap-2"
                  >
                    <span>Buka GitHub Issues (gueawan/AwanDocs)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] p-4 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[var(--m3-primary)] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-[var(--m3-on-surface)]">
                    100% Lokal di Browser & Bebas Pelacakan
                  </h4>
                  <p className="text-xs leading-relaxed text-[var(--m3-on-surface-variant)]">
                    AwanDocs berjalan sepenuhnya secara lokal di perangkat Anda menggunakan IndexedDB dan localStorage browser. Tidak ada dokumen, metadata skripsi, atau teks ketikan yang diunggah ke server eksternal.
                  </p>
                </div>
              </div>
            </div>
          )}

          {view === 'about' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container)]/50 p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center shrink-0">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[var(--m3-on-surface)]">AwanDocs</h3>
                    <p className="text-xs text-[var(--m3-on-surface-variant)]">
                      Pengolah Dokumen Akademik & Kerja Berbasis Web (React, TypeScript, Vite)
                    </p>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[var(--m3-on-surface-variant)]">
                  Dibuat dengan dedikasi untuk mahasiswa, peneliti, dan penulis agar bisa menyusun skripsi, makalah, laporan, dan dokumen kerja langsung dari browser secara ringan tanpa perlu menginstal aplikasi berat.
                </p>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-xs">
                  <div className="rounded-xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] px-3 py-2">
                    <dt className="text-[11px] text-[var(--m3-on-surface-variant)]">Pembuat</dt>
                    <dd className="font-bold text-[var(--m3-on-surface)]">Awan (@gueawan)</dd>
                  </div>
                  <div className="rounded-xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] px-3 py-2">
                    <dt className="text-[11px] text-[var(--m3-on-surface-variant)]">Privasi & Penyimpanan</dt>
                    <dd className="font-bold text-[var(--m3-on-surface)]">100% Lokal (IndexedDB)</dd>
                  </div>
                </dl>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface GoToPageModalProps {
  open: boolean;
  sections: DocSection[];
  pageMap: Record<string, PageNumberInfo>;
  activeSectionId: string;
  totalPages: number;
  onClose: () => void;
  onJumpToSection: (sectionId: string) => void;
}

export const GoToPageModal: React.FC<GoToPageModalProps> = ({
  open,
  sections,
  pageMap,
  activeSectionId,
  totalPages,
  onClose,
  onJumpToSection,
}) => {
  const [query, setQuery] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (open) {
      setQuery('');
      setErrorMsg('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter((s) => {
      const info = pageMap[s.id];
      const lbl = (info?.displayLabel || 'sampul').toLowerCase();
      return (
        s.title.toLowerCase().includes(q) ||
        lbl === q ||
        String(info?.pageNumber || '') === q
      );
    });
  }, [sections, pageMap, query]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) {
      if (filteredSections[0]) {
        onJumpToSection(filteredSections[0].id);
        onClose();
      }
      return;
    }

    // 1. Exact displayLabel match (e.g., "ii", "iii", "1", "4")
    const exactLabel = sections.find(
      (s) => (pageMap[s.id]?.displayLabel || '').toLowerCase() === q
    );
    if (exactLabel) {
      onJumpToSection(exactLabel.id);
      onClose();
      return;
    }

    // 2. Numeric absolute or body page index match
    const parsedNum = Number(q);
    if (Number.isInteger(parsedNum) && parsedNum >= 1) {
      const byPageNum =
        sections.find((s) => pageMap[s.id]?.pageNumber === parsedNum && s.region === 'body') ||
        sections.find((s) => pageMap[s.id]?.pageNumber === parsedNum) ||
        sections[Math.min(sections.length - 1, parsedNum - 1)];
      if (byPageNum) {
        onJumpToSection(byPageNum.id);
        onClose();
        return;
      }
    }

    // 3. First title match
    if (filteredSections.length > 0) {
      onJumpToSection(filteredSections[0].id);
      onClose();
      return;
    }

    setErrorMsg(`Halaman atau bagian "${query}" tidak ditemukan.`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ke Halaman (Go To)"
      onClick={onClose}
      className="no-print m3-overlay-animate fixed inset-0 z-[80] bg-black/45 flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="m3-modal-animate w-full max-w-md rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-2xl overflow-hidden text-[var(--m3-on-surface)]"
      >
        <div className="px-4 py-3 border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container)] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold">Ke Halaman (Go To)</h2>
            <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
              Total {totalPages} halaman · Tekan Ctrl+G kapan saja
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog Ke Halaman"
            className="m3-tactile h-8 w-8 rounded-lg flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <div className="p-0.5">
            <label htmlFor="goto-page-input" className="block text-xs font-semibold mb-1.5">
              Nomor halaman atau nama Bab / Bagian
            </label>
            <div className="flex items-center gap-2">
              <input
                id="goto-page-input"
                type="text"
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Contoh: 1, ii, BAB II, Daftar Pustaka..."
                className="flex-1 h-9 px-3 rounded-xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-xs text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] focus:border-[var(--m3-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--m3-primary)]/30"
              />
              <button
                type="submit"
                className="m3-tactile h-9 px-4 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer shrink-0"
              >
                Lompat
              </button>
            </div>
            {errorMsg && (
              <p className="mt-1.5 text-[11px] font-medium text-red-600 dark:text-red-400">
                {errorMsg}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)]">
              Pilih langsung Bab / Bagian ({filteredSections.length})
            </div>
            <div className="max-h-60 overflow-y-auto rounded-xl border border-[var(--m3-outline-variant)] divide-y divide-[var(--m3-outline-variant)]/60">
              {filteredSections.map((sec) => {
                const info = pageMap[sec.id];
                const isActive = sec.id === activeSectionId;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      onJumpToSection(sec.id);
                      onClose();
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-semibold'
                        : 'bg-[var(--m3-surface)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
                    }`}
                  >
                    <span className={`truncate ${sec.kind === 'subbab' ? 'pl-3' : ''}`}>
                      {sec.title}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)]">
                      {info?.displayLabel ? `Hal ${info.displayLabel}` : 'Sampul'}
                    </span>
                  </button>
                );
              })}
              {filteredSections.length === 0 && (
                <div className="px-3 py-6 text-center text-xs text-[var(--m3-on-surface-variant)]">
                  Tidak ada bagian yang cocok.
                </div>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
