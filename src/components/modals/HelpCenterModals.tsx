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
import { useI18n } from '../../i18n';
import { GITHUB_RELEASES_URL, useGitHubRelease } from '../../utils/releaseService';

export type HelpCenterView = 'shortcuts' | 'tour' | 'whats-new' | 'bug-report' | 'about';

interface HelpCenterModalProps {
  open: boolean;
  view: HelpCenterView;
  onChangeView: (view: HelpCenterView) => void;
  onClose: () => void;
  onOpenReleaseNotes?: () => void;
  onJumpToFeature?: (feature: 'metadata' | 'backstage' | 'rulers' | 'export') => void;
}

interface ShortcutRow {
  keys: string;
  action: string;
  category: string;
}

export const HelpCenterModal: React.FC<HelpCenterModalProps> = ({
  open,
  view,
  onChangeView,
  onClose,
  onOpenReleaseNotes,
  onJumpToFeature,
}) => {
  const { isEn, t, pick } = useI18n();
  const { release, versionTag } = useGitHubRelease();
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

  const keyboardShortcuts = useMemo<ShortcutRow[]>(() => {
    const catDoc = isEn ? 'Document & Navigation' : 'Dokumen & Navigasi';
    const catFmt = isEn ? 'Text Formatting' : 'Format Teks';
    const catPara = isEn ? 'Paragraph & Sizing' : 'Paragraf & Ukuran';
    const catEdit = isEn ? 'Editing & Search' : 'Sunting & Cari';

    return [
      {
        keys: 'Ctrl + S',
        action: isEn
          ? 'Save document immediately to local storage (IndexedDB)'
          : 'Simpan dokumen instan ke penyimpanan lokal (IndexedDB)',
        category: catDoc,
      },
      {
        keys: 'Ctrl + P',
        action: isEn
          ? 'Print document or export print-ready PDF'
          : 'Cetak dokumen atau Ekspor PDF siap cetak',
        category: catDoc,
      },
      {
        keys: 'Ctrl + G',
        action: isEn
          ? 'Open Go To dialog to jump to a specific page or chapter'
          : 'Buka dialog Ke Halaman / Lompat ke Bab tertentu (Go To)',
        category: catDoc,
      },
      {
        keys: 'Alt + Q',
        action: isEn
          ? 'Focus the Quick Command Search bar (Tell Me)'
          : 'Fokus ke Pencarian Perintah Cepat (Tell Me)',
        category: catDoc,
      },
      {
        keys: 'Esc',
        action: isEn
          ? 'Exit Read Mode, Focus Mode, Format Painter, or Header/Footer'
          : 'Keluar dari Mode Baca, Focus Mode, Format Painter, atau Header/Footer',
        category: catDoc,
      },

      {
        keys: 'Ctrl + B',
        action: isEn ? 'Bold selected text' : 'Tebal (Bold) pada teks terpilih',
        category: catFmt,
      },
      {
        keys: 'Ctrl + I',
        action: isEn ? 'Italicize selected text' : 'Miring (Italic) pada teks terpilih',
        category: catFmt,
      },
      {
        keys: 'Ctrl + U',
        action: isEn ? 'Underline selected text' : 'Garis bawah (Underline) pada teks terpilih',
        category: catFmt,
      },
      {
        keys: 'Ctrl + K',
        action: isEn ? 'Insert or edit Hyperlink' : 'Sisipkan atau sunting Hyperlink',
        category: catFmt,
      },
      {
        keys: isEn ? 'Double-click Painter' : 'Klik Ganda Painter',
        action: isEn
          ? 'Lock Format Painter to apply repeatedly until pressing Esc'
          : 'Kunci Format Painter untuk diterapkan berulang kali hingga Esc',
        category: catFmt,
      },

      {
        keys: 'Ctrl + L',
        action: isEn ? 'Align Left' : 'Rata Kiri (Align Left)',
        category: catPara,
      },
      {
        keys: 'Ctrl + E',
        action: isEn ? 'Center Align' : 'Rata Tengah (Center)',
        category: catPara,
      },
      {
        keys: 'Ctrl + R',
        action: isEn ? 'Align Right' : 'Rata Kanan (Align Right)',
        category: catPara,
      },
      {
        keys: 'Ctrl + J',
        action: isEn ? 'Justify Paragraph' : 'Rata Kiri-Kanan (Justify)',
        category: catPara,
      },
      {
        keys: 'Ctrl + [',
        action: isEn ? 'Decrease font size by 1 pt' : 'Perkecil ukuran huruf sebesar 1 pt',
        category: catPara,
      },
      {
        keys: 'Ctrl + ]',
        action: isEn ? 'Increase font size by 1 pt' : 'Perbesar ukuran huruf sebesar 1 pt',
        category: catPara,
      },

      {
        keys: 'Ctrl + Z',
        action: isEn ? 'Undo last action' : 'Urungkan tindakan terakhir (Undo)',
        category: catEdit,
      },
      {
        keys: 'Ctrl + Y / Ctrl + Shift + Z',
        action: isEn ? 'Redo last undone action' : 'Ulangi tindakan (Redo)',
        category: catEdit,
      },
      {
        keys: 'Ctrl + F',
        action: isEn ? 'Open Find bar' : 'Buka bilah Cari Teks (Find)',
        category: catEdit,
      },
      {
        keys: 'Ctrl + H',
        action: isEn ? 'Open Find & Replace bar' : 'Buka bilah Cari & Ganti (Find & Replace)',
        category: catEdit,
      },
      {
        keys: 'Ctrl + Shift + V',
        action: isEn
          ? 'Paste plain text without source formatting'
          : 'Tempel Teks Polos tanpa format bawaan (Paste Plain Text)',
        category: catEdit,
      },
    ];
  }, [isEn]);

  const tourSteps = useMemo<
    Array<{
      title: string;
      badge: string;
      description: string;
      tips: string[];
      actionLabel: string;
      featureKey: 'metadata' | 'rulers' | 'backstage' | 'export';
    }>
  >(
    () => [
      {
        title: isEn
          ? 'Auto Metadata Form & Direct On-Page Editing'
          : 'Form Metadata Otomatis & Edit Langsung di Kertas',
        badge: isEn ? 'Step 1 of 4' : 'Langkah 1 dari 4',
        description: isEn
          ? 'Fill in your thesis title, author name, student ID, advisors, and university in the Auto Metadata Form so the Cover, Approval Pages, Table of Contents, and Bibliography generate automatically. You can also click any chapter title, sub-chapter, or template text directly on the A4 page with two-way sync.'
          : 'Isi judul skripsi, nama penulis, NIM, pembimbing, dan kampus di Form Metadata Otomatis, lalu Cover, Pengesahan, Daftar Isi, dan Daftar Pustaka langsung terbentuk rapi. Anda juga bisa mengklik judul Bab, Sub-bab, atau isi template langsung di atas kertas A4 dan perubahannya tersinkron dua arah.',
        tips: isEn
          ? [
              'Double-click a chapter title in the left sidebar or edit it directly on the A4 page.',
              'Table of Contents and page numbers update automatically whenever titles change.',
            ]
          : [
              'Klik ganda judul Bab di sidebar kiri atau ketik langsung di atas kertas A4.',
              'Daftar Isi dan nomor halaman ikut terbarui secara otomatis saat judul berubah.',
            ],
        actionLabel: isEn ? 'Open Metadata Form' : 'Buka Form Metadata',
        featureKey: 'metadata',
      },
      {
        title: isEn
          ? 'Precision Interactive Rulers (Horizontal & Vertical)'
          : 'Penggaris Interaktif (Horizontal & Vertikal) Presisi',
        badge: isEn ? 'Step 2 of 4' : 'Langkah 2 dari 4',
        description: isEn
          ? 'Drag left, right, top, and bottom margins directly on the ruler just like desktop Microsoft Word. Use the top triangle for First-Line Indent, the bottom triangle for Hanging Indent, or click the ruler to add Tab Stops.'
          : 'Geser batas margin kiri, kanan, atas, dan bawah langsung dari penggaris seperti Microsoft Word Desktop. Gunakan segitiga atas untuk First-Line Indent, segitiga bawah untuk Hanging Indent, atau klik penggaris untuk memasang Tab Stop.',
        tips: isEn
          ? [
              'Hold Alt while dragging the ruler for smooth precision without snapping.',
              'Right-click or double-click the ruler to open the full Page Setup dialog.',
            ]
          : [
              'Tahan tombol Alt sambil menggeser penggaris untuk presisi bebas tanpa snap.',
              'Klik kanan atau klik ganda penggaris untuk membuka dialog Page Setup lengkap.',
            ],
        actionLabel: isEn ? 'Show Rulers' : 'Tampilkan Penggaris',
        featureKey: 'rulers',
      },
      {
        title: isEn
          ? 'File Backstage View & 19 Academic/Work Templates'
          : 'File Backstage View & 19 Template Akademik/Kerja',
        badge: isEn ? 'Step 3 of 4' : 'Langkah 3 dari 4',
        description: isEn
          ? 'Click the File tab to open the full-screen Backstage View: choose from 19 ready-to-use templates (Thesis, Paper, Proposal, ATS Resume, Cover Letter, Invoice, and 2-Column Exam Paper), manage local documents, and customize preferences in AwanDocs Options.'
          : 'Klik tab File untuk membuka tampilan Backstage penuh: pilih 19 template siap pakai (Skripsi, Makalah, Jurnal IEEE, Proposal, CV ATS, Surat Lamaran, Invoice, hingga Soal Ujian 2 Kolom), kelola daftar dokumen lokal, dan atur preferensi di Opsi AwanDocs.',
        tips: isEn
          ? [
              'Press Ctrl+S anytime to save changes immediately to local IndexedDB.',
              'All your documents stay strictly in your device browser and are never uploaded to a server.',
            ]
          : [
              'Tekan Ctrl+S kapan saja untuk menyimpan perubahan ke IndexedDB lokal secara instan.',
              'Semua dokumen Anda tetap berada di browser perangkat sendiri tanpa dikirim ke server.',
            ],
        actionLabel: isEn ? 'Open File Backstage' : 'Buka File Backstage',
        featureKey: 'backstage',
      },
      {
        title: isEn
          ? 'Smart Header/Footer & Print-Ready .DOCX Export'
          : 'Smart Header/Footer & Ekspor .DOCX Siap Cetak',
        badge: isEn ? 'Step 4 of 4' : 'Langkah 4 dari 4',
        description: isEn
          ? 'Double-click the top or bottom margin of the A4 page to enter Header & Footer Mode. Enable Different First Page to keep the cover unnumbered, and use mixed academic numbering (i, ii, iii then 1, 2, 3 from Chapter I) preserved cleanly when exporting to .DOCX.'
          : 'Klik ganda area atas atau bawah kertas A4 untuk masuk Mode Header & Footer. Aktifkan Halaman Pertama Berbeda agar sampul bebas nomor halaman, dan pilih penomoran campuran akademik (i, ii, iii lalu 1, 2, 3 mulai BAB I) yang tetap utuh saat diekspor ke .DOCX.',
        tips: isEn
          ? [
              '.DOCX export preserves 4-4-3-3 margins, ruler indents, Tab Stops, tables, images, charts, and bibliography.',
              'Press Ctrl+P to print directly or save as a crisp vector PDF.',
            ]
          : [
              'Ekspor .DOCX membawa margin 4-4-3-3, indentasi penggaris, Tab Stops, tabel, gambar, grafik, hingga daftar pustaka.',
              'Tekan Ctrl+P untuk mencetak langsung atau menyimpan sebagai PDF berkualitas vektor.',
            ],
        actionLabel: isEn ? 'Download .DOCX Now' : 'Unduh .DOCX Sekarang',
        featureKey: 'export',
      },
    ],
    [isEn]
  );

  const whatsNewItems = useMemo(
    () => [
      {
        version: isEn ? 'v2.5 (Latest)' : 'v2.5 (Terbaru)',
        date: isEn ? 'Production Release' : 'Rilis Siap Pakai',
        highlights: isEn
          ? [
              'Floating Mini Selection Toolbar appears automatically when highlighting text on the A4 page (toggleable in Options).',
              'Smart Header & Footer Edit Mode: double-click top/bottom page areas with dashed guides, Different First Page option, and mixed Roman + Arabic page numbering synced to .DOCX.',
              'True Format Painter: single-click for one-time apply, or double-click to lock the brush until pressing Esc.',
              'Full desktop MS Word keyboard shortcuts (Ctrl+S, Ctrl+P, Ctrl+F/H, Ctrl+G, Ctrl+Shift+V, Ctrl+B/I/U, Ctrl+L/E/R/J, Ctrl+[/]).',
              'Interactive Status Bar: click Page X of Y for Go To (Ctrl+G), click word count for detailed stats, and click paper info for Page Setup.',
            ]
          : [
              'Mini Selection Toolbar melayang otomatis saat Anda memblok teks di kertas A4 (bisa diaktifkan/dimatikan lewat Opsi).',
              'Smart Header & Footer Edit Mode: klik ganda area atas/bawah kertas dengan batas putus-putus, opsi Halaman Pertama Berbeda, dan penomoran campuran Romawi + Arab yang sinkron ke .DOCX.',
              'Format Painter sejati: klik sekali untuk sekali pakai, atau klik ganda untuk mengunci kuas format hingga menekan Esc.',
              'Pintasan keyboard MS Word Desktop penuh (Ctrl+S, Ctrl+P, Ctrl+F/H, Ctrl+G, Ctrl+Shift+V, Ctrl+B/I/U, Ctrl+L/E/R/J, Ctrl+[/]).',
              'Status Bar interaktif: klik Halaman X dari Y untuk membuka Go To (Ctrl+G), klik kata untuk statistik detail, dan klik info kertas untuk Page Setup.',
            ],
      },
      {
        version: 'v2.4',
        date: isEn ? 'UX & Architecture Upgrade' : 'Peningkatan UX & Arsitektur',
        highlights: isEn
          ? [
              'Full-screen File Backstage View + Gallery of 19 Academic, Office, and Business Templates + 10-category AwanDocs Options.',
              'Clean split between Save (instant to IndexedDB + toast) and Save As (New Copy, DOCX, PDF, JSON, MD/TXT).',
              'Direct inline editing of all Chapter, Sub-chapter, and template headings on the A4 page with two-way sync to the Sidebar & Table of Contents.',
              'Interactive Horizontal & Vertical Rulers with First-Line Indent, Hanging Indent, Tab Stops, and dashed alignment guides.',
            ]
          : [
              'File Backstage View layar penuh + Galeri 19 Template Akademik, Kantor, dan Bisnis + Opsi AwanDocs 10 kategori.',
              'Pemisahan penuh menu Simpan (instan ke IndexedDB + toast) vs Simpan Sebagai (Salinan Baru, DOCX, PDF, JSON, MD/TXT).',
              'Edit langsung seluruh judul Bab, Sub-bab, dan elemen template di kertas A4 dengan sinkronisasi dua arah ke Sidebar & Daftar Isi.',
              'Penggaris Horizontal & Vertikal interaktif lengkap dengan First-Line Indent, Hanging Indent, Tab Stops, dan garis pandu putus-putus.',
            ],
      },
    ],
    [isEn]
  );

  const filteredShortcuts = useMemo(() => {
    const q = shortcutQuery.trim().toLowerCase();
    if (!q) return keyboardShortcuts;
    const qCompact = q.replace(/\s+/g, '');
    return keyboardShortcuts.filter((s) => {
      const keysLower = s.keys.toLowerCase();
      const keysCompact = keysLower.replace(/\s+/g, '');
      return (
        keysLower.includes(q) ||
        keysCompact.includes(qCompact) ||
        s.action.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [shortcutQuery, keyboardShortcuts]);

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
    { id: 'shortcuts', label: t('help.nav.shortcuts'), icon: <Keyboard className="w-4 h-4" /> },
    { id: 'tour', label: t('help.nav.tour'), icon: <Compass className="w-4 h-4" /> },
    { id: 'whats-new', label: t('help.nav.whatsNew'), icon: <Sparkles className="w-4 h-4" /> },
    { id: 'bug-report', label: t('help.nav.bugReport'), icon: <Bug className="w-4 h-4" /> },
    { id: 'about', label: t('help.nav.about'), icon: <Info className="w-4 h-4" /> },
  ];

  const activeTour = tourSteps[tourStep] || tourSteps[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('help.title')}
      onClick={onClose}
      className="no-print m3-overlay-animate fixed inset-0 z-[70] bg-black/45 flex items-center justify-center p-3 sm:p-5"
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
              <h2 className="text-sm font-bold truncate">{t('help.title')}</h2>
              <p className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                {t('help.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('help.closeAria')}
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
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5">
          {view === 'shortcuts' && (
            <div className="space-y-4">
              <div className="relative p-0.5">
                <Search className="w-4 h-4 text-[var(--m3-on-surface-variant)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={shortcutQuery}
                  onChange={(e) => setShortcutQuery(e.target.value)}
                  placeholder={pick(
                    'Cari pintasan (misal: Ctrl+S, Bold, rata tengah, Go To, Paste)...',
                    'Search shortcuts (e.g., Ctrl+S, Bold, center, Go To, Paste)...'
                  )}
                  aria-label={pick('Cari pintasan keyboard', 'Search keyboard shortcuts')}
                  className="w-full h-10 pl-10 pr-3 rounded-xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-xs text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] focus:border-[var(--m3-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--m3-primary)]/30"
                />
              </div>

              {groupedShortcuts.length === 0 ? (
                <div className="text-center py-8 text-xs text-[var(--m3-on-surface-variant)]">
                  {pick(
                    `Tidak ada pintasan yang cocok dengan kata kunci "${shortcutQuery}".`,
                    `No shortcuts match "${shortcutQuery}".`
                  )}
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
                {tourSteps.map((st, idx) => (
                  <button
                    key={st.featureKey}
                    type="button"
                    onClick={() => setTourStep(idx)}
                    aria-label={pick(`Langkah ${idx + 1}: ${st.title}`, `Step ${idx + 1}: ${st.title}`)}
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
                  <span>{pick('Sebelumnya', 'Previous')}</span>
                </button>
                <span className="text-xs font-mono text-[var(--m3-on-surface-variant)]">
                  {tourStep + 1} / {tourSteps.length}
                </span>
                {tourStep < tourSteps.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setTourStep((s) => Math.min(tourSteps.length - 1, s + 1))}
                    className="m3-tactile h-9 px-4 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{pick('Lanjut', 'Next')}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="m3-tactile h-9 px-4 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
                  >
                    {pick('Selesai Tur', 'Finish Tour')}
                  </button>
                )}
              </div>
            </div>
          )}

          {view === 'whats-new' && (
            <div className="space-y-4">
              {whatsNewItems.map((rel) => (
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
                  {pick('Laporkan Bug atau Usulkan Fitur Baru', 'Report a Bug or Request a Feature')}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--m3-on-surface-variant)]">
                  {pick(
                    'Menemukan kendala tampilan, tata letak ekspor .DOCX, atau ingin menyarankan fitur baru untuk AwanDocs? Silakan buat laporan langsung melalui halaman GitHub Issues resmi agar bisa segera ditindaklanjuti.',
                    'Found a display glitch, .DOCX export layout issue, or have a feature suggestion for AwanDocs? Please submit an issue on the official GitHub Issues page so we can follow up quickly.'
                  )}
                </p>
                <div className="pt-1">
                  <a
                    href="https://github.com/gueawan/AwanDocs/issues"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="m3-tactile h-10 px-4 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold inline-flex items-center gap-2"
                  >
                    <span>
                      {pick(
                        'Buka GitHub Issues (gueawan/AwanDocs)',
                        'Open GitHub Issues (gueawan/AwanDocs)'
                      )}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] p-4 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[var(--m3-primary)] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-[var(--m3-on-surface)]">
                    {pick(
                      '100% Lokal di Browser & Bebas Pelacakan',
                      '100% Local in Your Browser & Tracker-Free'
                    )}
                  </h4>
                  <p className="text-xs leading-relaxed text-[var(--m3-on-surface-variant)]">
                    {pick(
                      'AwanDocs berjalan sepenuhnya secara lokal di perangkat Anda menggunakan IndexedDB dan localStorage browser. Tidak ada dokumen, metadata skripsi, atau teks ketikan yang diunggah ke server eksternal.',
                      'AwanDocs runs entirely locally on your device using browser IndexedDB and localStorage. No documents, thesis metadata, or typed content are ever uploaded to external servers.'
                    )}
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
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-[var(--m3-on-surface)]">AwanDocs</h3>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-[11px] font-mono font-bold">
                        {versionTag}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--m3-on-surface-variant)]">
                      {pick(
                        'Pengolah Dokumen Akademik & Kerja Berbasis Web (React, TypeScript, Vite)',
                        'Web-Based Academic & Professional Document Processor (React, TypeScript, Vite)'
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {onOpenReleaseNotes && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenReleaseNotes();
                      }}
                      className="m3-tactile h-8 px-3.5 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{t('betaModal.releaseNotesTitle')}</span>
                    </button>
                  )}
                  <a
                    href={release.htmlUrl || GITHUB_RELEASES_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="m3-tactile h-8 px-3.5 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] hover:bg-[var(--m3-surface-container-high)] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <span>GitHub Releases</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <p className="text-xs leading-relaxed text-[var(--m3-on-surface-variant)]">
                  {pick(
                    'Dibuat dengan dedikasi untuk mahasiswa, peneliti, dan penulis agar bisa menyusun skripsi, makalah, laporan, dan dokumen kerja langsung dari browser secara ringan tanpa perlu menginstal aplikasi berat.',
                    'Built with care for students, researchers, and writers to author theses, papers, reports, and work documents right in the browser — lightweight and install-free.'
                  )}
                </p>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-xs">
                  <div className="rounded-xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] px-3 py-2">
                    <dt className="text-[11px] text-[var(--m3-on-surface-variant)]">
                      {pick('Pembuat', 'Creator')}
                    </dt>
                    <dd className="font-bold text-[var(--m3-on-surface)]">Awan (@gueawan)</dd>
                  </div>
                  <div className="rounded-xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] px-3 py-2">
                    <dt className="text-[11px] text-[var(--m3-on-surface-variant)]">
                      {pick('Privasi & Penyimpanan', 'Privacy & Storage')}
                    </dt>
                    <dd className="font-bold text-[var(--m3-on-surface)]">
                      {pick('100% Lokal (IndexedDB)', '100% Local (IndexedDB)')}
                    </dd>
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
  const { t } = useI18n();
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
      const lbl = (info?.displayLabel || '').toLowerCase();
      const isCoverMatch = !info?.displayLabel && (q === 'sampul' || q === 'cover');
      return (
        s.title.toLowerCase().includes(q) ||
        lbl === q ||
        isCoverMatch ||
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

    setErrorMsg(t('goto.notFound', { query }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('goto.title')}
      onClick={onClose}
      className="no-print m3-overlay-animate fixed inset-0 z-[70] bg-black/45 flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="m3-modal-animate w-full max-w-md max-h-[85vh] rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-2xl flex flex-col overflow-hidden text-[var(--m3-on-surface)]"
      >
        <div className="shrink-0 px-4 py-3 border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container)] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold">{t('goto.title')}</h2>
            <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
              {t('goto.subtitle', { total: totalPages })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('goto.closeAria')}
            className="m3-tactile h-8 w-8 rounded-lg flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden p-4 gap-3">
          <div className="shrink-0 p-0.5">
            <label htmlFor="goto-page-input" className="block text-xs font-semibold mb-1.5">
              {t('goto.label')}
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
                placeholder={t('goto.placeholder')}
                className="flex-1 h-9 px-3 rounded-xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-xs text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] focus:border-[var(--m3-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--m3-primary)]/30"
              />
              <button
                type="submit"
                className="m3-tactile h-9 px-4 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer shrink-0"
              >
                {t('modal.common.jump')}
              </button>
            </div>
            {errorMsg && (
              <p className="mt-1.5 text-[11px] font-medium text-red-600 dark:text-red-400">
                {errorMsg}
              </p>
            )}
          </div>

          <div className="flex-1 min-h-0 flex flex-col gap-1 overflow-hidden">
            <div className="shrink-0 text-[11px] font-semibold text-[var(--m3-on-surface-variant)]">
              {t('goto.sectionList', { count: filteredSections.length })}
            </div>
            <div className="flex-1 min-h-0 rounded-xl border border-[var(--m3-outline-variant)] flex flex-col overflow-hidden">
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-[var(--m3-outline-variant)]/60">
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
                      {info?.displayLabel
                        ? t('goto.pageBadge', { label: info.displayLabel })
                        : t('goto.coverBadge')}
                    </span>
                  </button>
                );
              })}
              {filteredSections.length === 0 && (
                <div className="px-3 py-6 text-center text-xs text-[var(--m3-on-surface-variant)]">
                  {t('goto.empty')}
                </div>
              )}
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
