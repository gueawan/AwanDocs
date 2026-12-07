import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FilePlus2,
  FileText,
  FolderOpen,
  Home,
  Info,
  Lock,
  Printer,
  Save,
  Search,
  Settings,
  Share2,
  Star,
  Trash2,
  Upload,
  User,
  XCircle,
} from 'lucide-react';
import type { AwanDocument, DocMetadata, DocumentStats, ThemeMode, ThemePalette } from '../../types/document';
import type { StoredDocumentSummary } from '../../utils/documentStorage';
import { getPinnedDocumentIds, togglePinDocumentId } from '../../utils/documentStorage';
import {
  GalleryTemplateId,
  GalleryTemplateInfo,
  TEMPLATE_CATEGORIES,
  TEMPLATE_GALLERY,
  TemplateCategory,
} from '../../data/templates';
import type { AwanDocsOptions } from '../../utils/appOptions';
import { formatLengthFromCm } from '../../utils/appOptions';

export type BackstageSection =
  | 'home'
  | 'new'
  | 'open'
  | 'share'
  | 'info'
  | 'save'
  | 'saveAs'
  | 'print'
  | 'export'
  | 'close'
  | 'account';

interface FileBackstageViewProps {
  open: boolean;
  initialSection?: BackstageSection;
  doc: AwanDocument;
  docStats: DocumentStats;
  totalPages: number;
  storedDocuments: StoredDocumentSummary[];
  isSaving: boolean;
  isExporting: boolean;
  isImporting: boolean;
  themeMode: ThemeMode;
  themePalette: ThemePalette;
  options: AwanDocsOptions;
  onClose: () => void;
  onOpenOptions: () => void;
  onSelectGalleryTemplate: (templateId: GalleryTemplateId) => void;
  onOpenStoredDocument: (id: string) => Promise<void>;
  onDeleteStoredDocument: (id: string) => Promise<void>;
  onDuplicateDocument: (id: string) => Promise<void>;
  onSaveAsNewCopy?: (newTitle: string) => Promise<void>;
  onRenameDocument: (id: string, newTitle: string) => Promise<void>;
  onSaveNow: () => Promise<void>;
  onImportDroppedFile: (file: File) => Promise<void>;
  onTriggerImportDialog: () => void;
  onUpdateMetadata: (patch: Partial<DocMetadata>) => void;
  onExportDocx: () => void;
  onPrintPdf: () => void;
  onExportHtml: () => void;
  onExportPlainTextFile: () => void;
  onExportMarkdown: () => void;
  onSaveProjectJson: () => void;
  onCopyShareSummary: () => void;
  onOpenProtectModal: () => void;
  onOpenAccessibilityCheck: () => void;
  onCloseDocumentToBlank: (stayInBackstage: boolean) => void;
}

/* Miniature Visual Thumbnail Preview for Every Template (Never a Blank Box) */
const TemplateThumbnail: React.FC<{ tpl: GalleryTemplateInfo; compact?: boolean }> = ({
  tpl,
  compact = false,
}) => {
  const accent = tpl.accentHex || '#0B57D0';
  const hClass = compact ? 'h-[112px]' : 'h-[136px]';

  return (
    <div
      className={`w-full ${hClass} rounded-xl bg-white border border-slate-200 shadow-xs p-2.5 overflow-hidden relative flex flex-col justify-between text-slate-800 select-none`}
    >
      {tpl.id === 'kosong' || tpl.id === 'kosong_tunggal' ? (
        <div className="h-full flex flex-col justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="h-1.5 w-8 rounded-full" style={{ backgroundColor: accent }} />
              <span className="text-[8px] font-mono text-slate-400">
                {tpl.id === 'kosong_tunggal' ? '1.0' : 'A4'}
              </span>
            </div>
            <div className={`space-y-${tpl.id === 'kosong_tunggal' ? '1' : '2'} pt-1`}>
              <div className="h-1 w-full rounded bg-slate-200" />
              <div className="h-1 w-11/12 rounded bg-slate-200" />
              <div className="h-1 w-4/5 rounded bg-slate-200" />
              {tpl.id === 'kosong_tunggal' && (
                <>
                  <div className="h-1 w-full rounded bg-slate-200" />
                  <div className="h-1 w-3/4 rounded bg-slate-200" />
                </>
              )}
            </div>
          </div>
          <div className="text-[8px] font-semibold text-slate-400 text-right">
            {tpl.id === 'kosong_tunggal' ? 'Rapat 1.0' : 'Kanvas Bersih'}
          </div>
        </div>
      ) : tpl.id === 'kalender_bulanan' ? (
        <div className="h-full flex flex-col gap-1.5">
          <div
            className="h-4 rounded px-1.5 flex items-center justify-between text-white text-[8px] font-bold"
            style={{ backgroundColor: accent }}
          >
            <span>JUNI 2026</span>
            <span>JADWAL</span>
          </div>
          <div className="grid grid-cols-7 gap-0.5 flex-1">
            {Array.from({ length: 21 }, (_, idx) => (
              <div
                key={idx}
                className="rounded-[2px] border border-slate-200 bg-slate-50 p-0.5 text-[6px] text-slate-500 font-mono"
              >
                {idx + 1}
              </div>
            ))}
          </div>
        </div>
      ) : tpl.id === 'brosur_acara' || tpl.id === 'soal_ujian' ? (
        <div className="h-full flex flex-col gap-1.5">
          <div
            className="h-5 rounded px-1.5 flex items-center justify-center text-white text-[7.5px] font-bold tracking-wide"
            style={{ backgroundColor: accent }}
          >
            {tpl.id === 'soal_ujian' ? 'UJIAN AKHIR SEMESTER' : 'SEMINAR & WORKSHOP'}
          </div>
          <div className="grid grid-cols-2 gap-1.5 flex-1">
            {[0, 1].map((col) => (
              <div key={col} className="space-y-1 border-r last:border-r-0 border-slate-200 pr-1">
                <div className="h-1.5 w-4/5 rounded" style={{ backgroundColor: `${accent}55` }} />
                <div className="h-1 w-full rounded bg-slate-200" />
                <div className="h-1 w-5/6 rounded bg-slate-200" />
                <div className="h-1 w-full rounded bg-slate-200" />
                <div className="h-1 w-3/4 rounded bg-slate-200" />
              </div>
            ))}
          </div>
        </div>
      ) : tpl.id === 'cv_modern' || tpl.id === 'cv_kreatif' ? (
        <div className="h-full flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 pb-1 border-b border-slate-200">
            <div
              className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-white text-[7px] font-bold"
              style={{ backgroundColor: accent }}
            >
              CV
            </div>
            <div className="flex-1 space-y-1">
              <div className="h-1.5 w-3/4 rounded bg-slate-700" />
              <div className="h-1 w-1/2 rounded bg-slate-300" />
            </div>
          </div>
          <div className="space-y-1">
            <div className="h-1.5 w-10 rounded" style={{ backgroundColor: accent }} />
            <div className="h-1 w-full rounded bg-slate-200" />
            <div className="h-1 w-5/6 rounded bg-slate-200" />
          </div>
          <div className="space-y-1">
            <div className="h-1.5 w-12 rounded" style={{ backgroundColor: accent }} />
            <div className="h-1 w-full rounded bg-slate-200" />
            <div className="h-1 w-2/3 rounded bg-slate-200" />
          </div>
        </div>
      ) : tpl.id === 'invoice_bisnis' || tpl.id === 'notulensi_rapat' ? (
        <div className="h-full flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[8px] font-extrabold" style={{ color: accent }}>
              {tpl.id === 'invoice_bisnis' ? 'INVOICE #001' : 'NOTULENSI'}
            </span>
            <div className="h-2 w-8 rounded bg-slate-200" />
          </div>
          <div className="border border-slate-200 rounded overflow-hidden flex-1 flex flex-col">
            <div className="h-3 px-1 flex items-center justify-between text-[6px] text-white font-bold" style={{ backgroundColor: accent }}>
              <span>Item</span>
              <span>Total</span>
            </div>
            {[0, 1, 2].map((r) => (
              <div key={r} className="flex-1 border-t border-slate-200 px-1 flex items-center justify-between">
                <div className="h-1 w-1/2 rounded bg-slate-300" />
                <div className="h-1 w-5 rounded bg-slate-400" />
              </div>
            ))}
          </div>
        </div>
      ) : tpl.id === 'daftar_isi_pertama' ? (
        <div className="h-full flex flex-col gap-1.5">
          <div className="text-[8px] font-extrabold text-center tracking-wide" style={{ color: accent }}>
            DAFTAR ISI
          </div>
          <div className="space-y-1.5 flex-1">
            {['BAB I', '1.1 Latar', 'BAB II', 'BAB III'].map((row, idx) => (
              <div key={row} className="flex items-center gap-1 text-[6.5px] text-slate-600">
                <span className={idx === 1 ? 'pl-2' : 'font-bold'}>{row}</span>
                <span className="flex-1 border-b border-dotted border-slate-300" />
                <span className="font-mono">{idx + 1}</span>
              </div>
            ))}
          </div>
        </div>
      ) : tpl.id.startsWith('surat_') ? (
        <div className="h-full flex flex-col gap-1.5">
          <div className="border-b-2 pb-1 text-center" style={{ borderColor: accent }}>
            <div className="h-1.5 w-3/4 mx-auto rounded bg-slate-700" />
            <div className="h-1 w-1/2 mx-auto rounded bg-slate-300 mt-0.5" />
          </div>
          <div className="space-y-1 flex-1 pt-0.5">
            <div className="h-1 w-1/3 rounded bg-slate-400" />
            <div className="h-1 w-full rounded bg-slate-200" />
            <div className="h-1 w-11/12 rounded bg-slate-200" />
            <div className="h-1 w-4/5 rounded bg-slate-200" />
          </div>
          <div className="ml-auto w-10 space-y-0.5">
            <div className="h-1 w-full rounded bg-slate-400" />
            <div className="h-1 w-2/3 rounded bg-slate-300" />
          </div>
        </div>
      ) : (
        /* Academic Cover / Tour Preview */
        <div className="h-full flex flex-col items-center justify-between py-0.5">
          <div className="w-full space-y-1 text-center">
            <div className="h-1.5 w-4/5 mx-auto rounded" style={{ backgroundColor: accent }} />
            <div className="h-1.5 w-3/5 mx-auto rounded bg-slate-700" />
          </div>
          <div
            className="w-7 h-7 rounded-xl border-2 flex items-center justify-center text-[7px] font-bold"
            style={{ borderColor: accent, color: accent, backgroundColor: `${accent}14` }}
          >
            {tpl.id === 'panduan_cepat' ? 'GO' : 'DOC'}
          </div>
          <div className="w-full space-y-1">
            <div className="h-1 w-1/2 mx-auto rounded bg-slate-400" />
            <div className="h-1 w-2/3 mx-auto rounded bg-slate-300" />
          </div>
        </div>
      )}

      {tpl.badge && (
        <span
          className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full text-[8.5px] font-bold text-white"
          style={{ backgroundColor: accent }}
        >
          {tpl.badge}
        </span>
      )}
    </div>
  );
};

export const FileBackstageView: React.FC<FileBackstageViewProps> = ({
  open,
  initialSection = 'home',
  doc,
  docStats,
  totalPages,
  storedDocuments,
  isSaving,
  isExporting,
  isImporting,
  themeMode,
  themePalette,
  options,
  onClose,
  onOpenOptions,
  onSelectGalleryTemplate,
  onOpenStoredDocument,
  onDeleteStoredDocument,
  onDuplicateDocument,
  onSaveAsNewCopy,
  onRenameDocument,
  onSaveNow,
  onImportDroppedFile,
  onTriggerImportDialog,
  onUpdateMetadata,
  onExportDocx,
  onPrintPdf,
  onExportHtml,
  onExportPlainTextFile,
  onExportMarkdown,
  onSaveProjectJson,
  onCopyShareSummary,
  onOpenProtectModal,
  onOpenAccessibilityCheck,
  onCloseDocumentToBlank,
}) => {
  const [section, setSection] = useState<BackstageSection>(initialSection);
  const [fileSearch, setFileSearch] = useState('');
  const [fileListTab, setFileListTab] = useState<'recent' | 'favorites' | 'import'>('recent');
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => getPinnedDocumentIds());
  const [templateSearch, setTemplateSearch] = useState('');
  const [templateCategory, setTemplateCategory] = useState<TemplateCategory>('Semua');
  const [saveAsName, setSaveAsName] = useState(doc.metadata.projectTitle || '');
  const [isDragging, setIsDragging] = useState(false);
  const [closeConfirmPending, setCloseConfirmPending] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [isClosing, setIsClosing] = useState(false);
  const dropInputRef = useRef<HTMLInputElement | null>(null);
  const saveAsInputRef = useRef<HTMLInputElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const requestClose = () => {
    if (isClosing) return;
    const prefersReduced =
      options.reduceMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (prefersReduced) {
      onClose();
      return;
    }
    setIsClosing(true);
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setIsClosing(false);
      onClose();
    }, 150);
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setIsClosing(false);
      setSection(initialSection === 'save' ? 'saveAs' : initialSection);
      setSaveAsName(doc.metadata.projectTitle || '');
      setPinnedIds(getPinnedDocumentIds());
      setCloseConfirmPending(false);
      setSavedNotice('');
    }
  }, [open, initialSection, doc.metadata.projectTitle]);

  useEffect(() => {
    if (open && section === 'saveAs') {
      const id = window.setTimeout(() => {
        saveAsInputRef.current?.focus();
        saveAsInputRef.current?.select();
      }, 40);
      return () => window.clearTimeout(id);
    }
  }, [open, section]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, isClosing, options.reduceMotion]);

  const quickHomeTemplates = useMemo(
    () => TEMPLATE_GALLERY.filter((t) => t.quickHome).slice(0, 5),
    []
  );

  const heroBlankTemplates = useMemo(
    () => TEMPLATE_GALLERY.filter((t) => t.isBlankHero),
    []
  );

  const filteredGalleryTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return TEMPLATE_GALLERY.filter((t) => {
      if (t.isBlankHero && !q && templateCategory === 'Semua') return false;
      const matchCat = templateCategory === 'Semua' || t.category === templateCategory;
      const matchQ =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [templateSearch, templateCategory]);

  const filteredStoredDocs = useMemo(() => {
    const q = fileSearch.trim().toLowerCase();
    return storedDocuments
      .filter((d) => {
        if (fileListTab === 'favorites' && !pinnedIds.includes(d.id)) return false;
        if (!q) return true;
        return d.title.toLowerCase().includes(q) || d.templateKind.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const aPin = pinnedIds.includes(a.id) ? 1 : 0;
        const bPin = pinnedIds.includes(b.id) ? 1 : 0;
        if (fileListTab === 'recent' && aPin !== bPin) return bPin - aPin;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [storedDocuments, fileSearch, fileListTab, pinnedIds]);

  if (!open) return null;

  const handleTogglePin = (id: string) => {
    setPinnedIds(togglePinDocumentId(id));
  };

  const handleDropFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    await onImportDroppedFile(file);
    onClose();
  };

  const formatDateId = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const navTop: Array<{ id: BackstageSection; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Beranda', icon: <Home className="w-4 h-4" /> },
    { id: 'new', label: 'Baru', icon: <FilePlus2 className="w-4 h-4" /> },
    { id: 'open', label: 'Buka', icon: <FolderOpen className="w-4 h-4" /> },
    { id: 'share', label: 'Bagikan', icon: <Share2 className="w-4 h-4" /> },
  ];

  const navMid: Array<{ id: BackstageSection; label: string; icon: React.ReactNode }> = [
    { id: 'info', label: 'Info', icon: <Info className="w-4 h-4" /> },
    { id: 'save', label: 'Simpan', icon: <Save className="w-4 h-4" /> },
    { id: 'saveAs', label: 'Simpan Sebagai', icon: <Copy className="w-4 h-4" /> },
    { id: 'print', label: 'Cetak', icon: <Printer className="w-4 h-4" /> },
    { id: 'export', label: 'Ekspor', icon: <Download className="w-4 h-4" /> },
    { id: 'close', label: 'Tutup', icon: <XCircle className="w-4 h-4" /> },
  ];

  const handleSaveMenuClick = async () => {
    const title = (doc.metadata.projectTitle || '').trim();
    const isUntitled = !title || /^(dokumen tanpa judul|dokumen baru|untitled)$/i.test(title);
    const existsInDb = storedDocuments.some((d) => d.id === doc.id);

    if (!existsInDb || isUntitled) {
      setSection('saveAs');
      setSavedNotice('');
      window.setTimeout(() => {
        saveAsInputRef.current?.focus();
        saveAsInputRef.current?.select();
      }, 40);
      return;
    }

    await onSaveNow();
    requestClose();
  };

  const renderNavBtn = (item: { id: BackstageSection; label: string; icon: React.ReactNode }) => {
    const active = item.id !== 'save' && section === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          if (item.id === 'save') {
            handleSaveMenuClick();
            return;
          }
          setSection(item.id);
          setSavedNotice('');
          setCloseConfirmPending(false);
        }}
        className={`m3-tactile w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold cursor-pointer ${
          active
            ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
            : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)]'
        }`}
      >
        <span className="shrink-0">{item.icon}</span>
        <span className="truncate">{item.label}</span>
      </button>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Menu File Backstage AwanDocs"
      className={`no-print fixed inset-0 z-50 flex bg-[var(--m3-surface)] text-[var(--m3-on-surface)] overflow-hidden ${
        isClosing ? 'm3-backstage-exit' : ''
      }`}
    >
      {/* Hidden input for drag-drop / local file open */}
      <input
        ref={dropInputRef}
        type="file"
        accept=".docx,.doc,.pdf,.txt,.md,.markdown,.json,.awandocs"
        onChange={(e) => {
          handleDropFiles(e.target.files);
          e.target.value = '';
        }}
        className="sr-only"
      />

      {/* LEFT SIDEBAR (3 groups separated by thin dividers, fits 800px desktop height without scroll) */}
      <aside className="m3-backstage-sidebar-enter w-52 sm:w-56 shrink-0 h-full bg-[var(--m3-surface-container)] border-r border-[var(--m3-outline-variant)] flex flex-col p-2.5 overflow-y-auto">
        <div className="flex items-center gap-2.5 pb-2.5 mb-2 border-b border-[var(--m3-outline-variant)]">
          <button
            type="button"
            onClick={requestClose}
            aria-label="Kembali ke Dokumen (Esc)"
            title="Kembali ke Dokumen (Esc)"
            className="m3-tactile h-8 w-8 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] hover:bg-[var(--m3-secondary-container)] text-[var(--m3-on-surface)] flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="text-sm font-bold text-[var(--m3-on-surface)] truncate">AwanDocs</div>
            <div className="text-[10.5px] text-[var(--m3-on-surface-variant)] truncate">Menu File</div>
          </div>
        </div>

        {/* Group 1: Home, New, Open, Share */}
        <nav aria-label="Menu Utama File" className="space-y-0.5">
          {navTop.map(renderNavBtn)}
        </nav>

        <div className="my-2 border-t border-[var(--m3-outline-variant)]" />

        {/* Group 2: Info, Save, Save As, Print, Export, Close */}
        <nav aria-label="Aksi Dokumen" className="space-y-0.5">
          {navMid.map(renderNavBtn)}
        </nav>

        <div className="mt-auto pt-2 border-t border-[var(--m3-outline-variant)] space-y-0.5">
          {renderNavBtn({ id: 'account', label: 'Profil / Tentang', icon: <User className="w-4 h-4" /> })}
          <button
            type="button"
            onClick={onOpenOptions}
            className="m3-tactile w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[var(--m3-primary)] shrink-0" />
            <span className="truncate">Opsi (Options)</span>
          </button>
        </div>
      </aside>

      {/* RIGHT CONTENT PANEL */}
      <main className="flex-1 min-w-0 h-full overflow-y-auto p-5 sm:p-8 bg-[var(--m3-surface)]">
        <div key={section} className="m3-backstage-panel-enter max-w-5xl mx-auto space-y-6">
          {/* ==================== 1. BERANDA (HOME) ==================== */}
          {section === 'home' && (
            <>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-[var(--m3-on-surface)]">
                    Selamat Datang, {options.userName || doc.metadata.authorName || 'Penulis'}
                  </h1>
                  <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                    Buat dokumen baru dari template atau lanjutkan pekerjaan tersimpan di browser Anda.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="m3-tactile h-9 px-4 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold cursor-pointer shrink-0"
                >
                  Lanjut Sunting
                </button>
              </div>

              {/* Quick New Strip (5 Cards + More Templates) */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[var(--m3-on-surface)]">Baru</h2>
                  <button
                    type="button"
                    onClick={() => setSection('new')}
                    className="text-xs font-semibold text-[var(--m3-primary)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Template lainnya</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {quickHomeTemplates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        onSelectGalleryTemplate(tpl.id);
                        onClose();
                      }}
                      className="m3-tactile group p-2.5 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left flex flex-col gap-2 cursor-pointer"
                    >
                      <TemplateThumbnail tpl={tpl} compact />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--m3-on-surface)] line-clamp-2 leading-snug group-hover:text-[var(--m3-primary)]">
                          {tpl.name}
                        </div>
                        <div className="text-[10.5px] text-[var(--m3-on-surface-variant)] truncate mt-0.5">
                          {tpl.category}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Recent / Favorites / Local Import */}
              <section className="space-y-3 pt-2 border-t border-[var(--m3-outline-variant)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1">
                    {(
                      [
                        ['recent', 'Terbaru'],
                        ['favorites', `Favorit (${pinnedIds.length})`],
                        ['import', 'Impor Lokal'],
                      ] as const
                    ).map(([id, lbl]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setFileListTab(id)}
                        className={`h-8 px-3.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                          fileListTab === id
                            ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                            : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={fileSearch}
                      onChange={(e) => setFileSearch(e.target.value)}
                      placeholder="Cari file..."
                      className="w-full h-9 pl-8 pr-3 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-xs text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
                    />
                  </div>
                </div>

                {fileListTab === 'import' ? (
                  <div className="rounded-2xl border-2 border-dashed border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] p-8 text-center space-y-3">
                    <Upload className="w-8 h-8 text-[var(--m3-primary)] mx-auto" />
                    <div className="text-sm font-bold">Impor Dokumen dari Perangkat Lokal</div>
                    <p className="text-xs text-[var(--m3-on-surface-variant)]">
                      Mendukung Microsoft Word (<strong>.docx, .doc</strong>), <strong>PDF (.pdf → Edit / Konversi ke DOCX)</strong>, Markdown (.md), Teks Polos (.txt), dan Proyek AwanDocs (.json/.awandocs).
                    </p>
                    <button
                      type="button"
                      disabled={isImporting}
                      onClick={() => dropInputRef.current?.click()}
                      className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer disabled:opacity-60 inline-flex items-center gap-2"
                    >
                      {isImporting && (
                        <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
                      )}
                      {isImporting ? 'Mengonversi dokumen...' : 'Pilih File dari Perangkat...'}
                    </button>
                  </div>
                ) : filteredStoredDocs.length === 0 ? (
                  <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] p-6 text-center text-xs text-[var(--m3-on-surface-variant)]">
                    {fileListTab === 'favorites'
                      ? 'Belum ada dokumen yang disematkan. Klik ikon bintang pada daftar Terbaru untuk menandai favorit.'
                      : 'Tidak ada dokumen yang cocok dengan pencarian Anda.'}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[var(--m3-outline-variant)] divide-y divide-[var(--m3-outline-variant)] overflow-hidden">
                    {filteredStoredDocs.map((item) => {
                      const isActive = item.id === doc.id;
                      const isPinned = pinnedIds.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          className="px-4 py-3 bg-[var(--m3-surface)] hover:bg-[var(--m3-surface-container-low)] flex items-center justify-between gap-3"
                        >
                          <button
                            type="button"
                            onClick={async () => {
                              await onOpenStoredDocument(item.id);
                              onClose();
                            }}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <div className="h-9 w-9 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-[var(--m3-on-surface)] truncate">
                                  {item.title}
                                </span>
                                {isActive && (
                                  <span className="px-1.5 py-0.5 rounded bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-[9.5px] font-bold shrink-0">
                                    Aktif
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[var(--m3-on-surface-variant)] flex items-center gap-2 mt-0.5">
                                <span>Penyimpanan Lokal (IndexedDB)</span>
                                <span>·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {formatDateId(item.updatedAt)}
                                </span>
                              </div>
                            </div>
                          </button>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleTogglePin(item.id)}
                              title={isPinned ? 'Lepas dari Favorit' : 'Sematkan ke Favorit'}
                              aria-label={isPinned ? 'Lepas dari Favorit' : 'Sematkan ke Favorit'}
                              className={`h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer ${
                                isPinned
                                  ? 'text-amber-500 bg-amber-500/15'
                                  : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)]'
                              }`}
                            >
                              <Star className={`w-4 h-4 ${isPinned ? 'fill-current' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await onOpenStoredDocument(item.id);
                                onClose();
                              }}
                              className="m3-tactile h-8 px-3 rounded-lg bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-[11px] font-semibold cursor-pointer"
                            >
                              Buka
                            </button>
                            {storedDocuments.length > 1 && (
                              <button
                                type="button"
                                onClick={() => onDeleteStoredDocument(item.id)}
                                title="Hapus dokumen"
                                aria-label="Hapus dokumen"
                                className="h-8 w-8 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10 flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}

          {/* ==================== 2. BARU (NEW) - 19 TEMPLATES GALLERY ==================== */}
          {section === 'new' && (
            <>
              <div>
                <h1 className="text-2xl font-bold text-[var(--m3-on-surface)]">Baru</h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  Pilih kanvas kosong atau gunakan salah satu dari 17+ template siap pakai AwanDocs.
                </p>
              </div>

              {/* Hero Blank Document Cards */}
              {!templateSearch.trim() && templateCategory === 'Semua' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {heroBlankTemplates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        onSelectGalleryTemplate(tpl.id);
                        onClose();
                      }}
                      className="m3-tactile p-3.5 rounded-2xl border-2 border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] bg-[var(--m3-surface-container-low)] flex items-center gap-4 text-left overflow-hidden cursor-pointer"
                    >
                      <div className="w-24 shrink-0">
                        <TemplateThumbnail tpl={tpl} compact />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-[var(--m3-on-surface)] leading-snug break-words">
                          {tpl.name}
                        </div>
                        <p className="text-xs text-[var(--m3-on-surface-variant)] mt-1 leading-relaxed break-words">
                          {tpl.subtitle}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Search & Category Chips */}
              <div className="space-y-3 pt-2 border-t border-[var(--m3-outline-variant)]">
                <div className="relative max-w-md">
                  <Search className="w-4 h-4 text-[var(--m3-on-surface-variant)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                    placeholder="Cari template (Skripsi, CV, Surat, Invoice, Kalender)..."
                    className="w-full h-10 pl-10 pr-4 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-xs text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
                  />
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {TEMPLATE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setTemplateCategory(cat)}
                      className={`m3-tactile h-8 px-3.5 rounded-full text-xs font-semibold cursor-pointer ${
                        templateCategory === cat
                          ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                          : 'bg-[var(--m3-surface-container)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Template Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                {filteredGalleryTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      onSelectGalleryTemplate(tpl.id);
                      onClose();
                    }}
                    className="m3-tactile group p-3 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left flex flex-col gap-2.5 cursor-pointer"
                  >
                    <TemplateThumbnail tpl={tpl} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--m3-on-surface)] group-hover:text-[var(--m3-primary)] truncate">
                        {tpl.name}
                      </div>
                      <div className="text-[11px] text-[var(--m3-on-surface-variant)] line-clamp-2 mt-0.5">
                        {tpl.subtitle}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              {filteredGalleryTemplates.length === 0 && (
                <p className="text-xs text-center text-[var(--m3-on-surface-variant)] py-6">
                  Tidak ada template yang cocok dengan kata kunci &ldquo;{templateSearch}&rdquo;.
                </p>
              )}
            </>
          )}

          {/* ==================== 3. BUKA (OPEN) ==================== */}
          {section === 'open' && (
            <>
              <div>
                <h1 className="text-2xl font-bold">Buka</h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  Mendukung <strong>Word (.docx, .doc)</strong>, <strong>PDF (.pdf → Edit / Konversi ke DOCX)</strong>, Markdown (.md), Teks (.txt), dan Proyek (.json/.awandocs) 100% lokal di browser.
                </p>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleDropFiles(e.dataTransfer.files);
                }}
                className={`rounded-3xl border-2 border-dashed p-8 text-center space-y-3 transition-colors ${
                  isDragging
                    ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)]/50'
                    : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]'
                }`}
              >
                <Upload className="w-8 h-8 text-[var(--m3-primary)] mx-auto" />
                <div className="text-sm font-bold">
                  {isImporting
                    ? 'Sedang mengonversi dokumen secara lokal...'
                    : 'Seret & Lepas file .docx, .doc, .pdf, .txt, .md, atau .json ke sini'}
                </div>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={isImporting}
                    onClick={() => dropInputRef.current?.click()}
                    className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer disabled:opacity-60 inline-flex items-center gap-2"
                  >
                    {isImporting && (
                      <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
                    )}
                    {isImporting ? 'Memproses...' : 'Telusuri Perangkat...'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onTriggerImportDialog();
                      onClose();
                    }}
                    className="m3-tactile h-9 px-4 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-xs font-semibold cursor-pointer"
                  >
                    Dialog Impor Cepat
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="text-sm font-bold">Dokumen Tersimpan Lokal ({storedDocuments.length})</h2>
                <div className="rounded-2xl border border-[var(--m3-outline-variant)] divide-y divide-[var(--m3-outline-variant)] overflow-hidden">
                  {storedDocuments.map((item) => (
                    <div
                      key={item.id}
                      className="px-4 py-3 bg-[var(--m3-surface)] hover:bg-[var(--m3-surface-container-low)] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{item.title}</div>
                        <div className="text-[11px] text-[var(--m3-on-surface-variant)]">
                          Diperbarui {formatDateId(item.updatedAt)} · {item.sectionCount} bagian
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await onOpenStoredDocument(item.id);
                          onClose();
                        }}
                        className="m3-tactile h-8 px-3.5 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold cursor-pointer shrink-0"
                      >
                        Buka
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ==================== 4. INFO ==================== */}
          {section === 'info' && (
            <>
              <div>
                <h1 className="text-2xl font-bold">Info Dokumen</h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  Ringkasan statistik, perlindungan dokumen, pemeriksaan aksesibilitas, dan properti metadata.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5">
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Lock className="w-5 h-5 text-[var(--m3-primary)] shrink-0" />
                      <div>
                        <div className="text-xs font-bold">Lindungi Dokumen</div>
                        <div className="text-[11px] text-[var(--m3-on-surface-variant)]">
                          Status saat ini: {doc.restrictEditing ? 'Terkunci (Read-Only)' : 'Dapat Disunting'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenProtectModal();
                      }}
                      className="m3-tactile h-8 px-3.5 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold cursor-pointer shrink-0"
                    >
                      Atur Kunci
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Accessibility className="w-5 h-5 text-[var(--m3-primary)] shrink-0" />
                      <div>
                        <div className="text-xs font-bold">Periksa Aksesibilitas</div>
                        <div className="text-[11px] text-[var(--m3-on-surface-variant)]">
                          Audit gambar tanpa alt text, urutan judul, header tabel, dan kontras teks.
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAccessibilityCheck();
                      }}
                      className="m3-tactile h-8 px-3.5 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold cursor-pointer shrink-0"
                    >
                      Periksa
                    </button>
                  </div>

                  {/* Properties Form */}
                  <div className="p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-3">
                    <div className="text-xs font-bold">Properti Dokumen</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                          Judul Dokumen
                        </label>
                        <input
                          type="text"
                          value={doc.metadata.projectTitle}
                          onChange={(e) => onUpdateMetadata({ projectTitle: e.target.value })}
                          className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] px-3 text-xs text-[var(--m3-on-surface)]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                          Penulis
                        </label>
                        <input
                          type="text"
                          value={doc.metadata.authorName}
                          onChange={(e) => onUpdateMetadata({ authorName: e.target.value })}
                          className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] px-3 text-xs text-[var(--m3-on-surface)]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                          Subjek / Jenis Dokumen
                        </label>
                        <input
                          type="text"
                          value={doc.metadata.documentType}
                          onChange={(e) => onUpdateMetadata({ documentType: e.target.value })}
                          className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] px-3 text-xs text-[var(--m3-on-surface)]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                          Kata Kunci
                        </label>
                        <input
                          type="text"
                          value={doc.metadata.abstractKeywordsId}
                          onChange={(e) => onUpdateMetadata({ abstractKeywordsId: e.target.value })}
                          className="w-full h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] px-3 text-xs text-[var(--m3-on-surface)]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Stats Summary Column */}
                <div className="p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-2.5 h-fit">
                  <div className="text-xs font-bold">Statistik Dokumen</div>
                  {(
                    [
                      ['Halaman', `${totalPages} halaman`],
                      ['Jumlah Kata', `${docStats.words.toLocaleString('id-ID')} kata`],
                      ['Karakter (dengan spasi)', docStats.charsWithSpaces.toLocaleString('id-ID')],
                      ['Paragraf', String(docStats.paragraphs)],
                      ['Estimasi Waktu Baca', `${docStats.readingTimeMinutes} menit`],
                      ['Terakhir Diubah', formatDateId(doc.updatedAt)],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-2 text-xs py-1 border-b border-[var(--m3-outline-variant)]/50 last:border-b-0">
                      <span className="text-[var(--m3-on-surface-variant)]">{k}</span>
                      <span className="font-semibold text-[var(--m3-on-surface)]">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ==================== 5. SIMPAN SEBAGAI (SAVE AS) ==================== */}
          {section === 'saveAs' && (
            <>
              <div>
                <h1 className="text-2xl font-bold">Simpan Sebagai</h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  Beri nama baru untuk membuat salinan tanpa menimpa dokumen lama, atau pilih tujuan format ekspor.
                </p>
              </div>

              <div className="p-5 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-4">
                <div className="space-y-1.5 max-w-xl">
                  <label htmlFor="save-as-title" className="block text-xs font-bold">
                    Nama Dokumen Baru
                  </label>
                  <input
                    id="save-as-title"
                    ref={saveAsInputRef}
                    type="text"
                    value={saveAsName}
                    onChange={(e) => setSaveAsName(e.target.value)}
                    placeholder="Masukkan nama dokumen..."
                    className="w-full h-10 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] px-3.5 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isSaving || !saveAsName.trim()}
                    onClick={async () => {
                      const cleanName = saveAsName.trim();
                      if (!cleanName) return;
                      if (onSaveAsNewCopy) {
                        await onSaveAsNewCopy(cleanName);
                      } else {
                        await onDuplicateDocument(doc.id);
                      }
                      setSavedNotice(`Salinan baru "${cleanName}" disimpan di IndexedDB tanpa menimpa dokumen lama.`);
                    }}
                    className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Simpan sebagai Salinan Baru
                  </button>
                  <button
                    type="button"
                    disabled={isSaving || !saveAsName.trim()}
                    onClick={async () => {
                      const cleanName = saveAsName.trim();
                      if (cleanName && cleanName !== doc.metadata.projectTitle) {
                        await onRenameDocument(doc.id, cleanName);
                      }
                      await onSaveNow();
                      requestClose();
                    }}
                    className="m3-tactile h-9 px-4 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Ganti Nama &amp; Simpan Dokumen Ini
                  </button>
                </div>

                {savedNotice && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    <Check className="w-4 h-4" />
                    <span>{savedNotice}</span>
                  </div>
                )}
              </div>

              {/* Destination & Format Cards */}
              <div className="space-y-2.5">
                <h2 className="text-sm font-bold text-[var(--m3-on-surface)]">
                  Pilih Tujuan &amp; Format Penyimpanan
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={async () => {
                      const cleanName = saveAsName.trim() || `${doc.metadata.projectTitle} (Salinan)`;
                      if (onSaveAsNewCopy) {
                        await onSaveAsNewCopy(cleanName);
                      } else {
                        await onDuplicateDocument(doc.id);
                      }
                      setSavedNotice(`Salinan "${cleanName}" tersimpan di AwanDocs (IndexedDB).`);
                    }}
                    className="m3-tactile p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left space-y-2 cursor-pointer"
                  >
                    <div className="h-9 w-9 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center">
                      <Save className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold">Simpan Salinan di AwanDocs (IndexedDB)</div>
                    <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                      Simpan salinan baru lokal di browser tanpa menimpa dokumen asli.
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={onExportDocx}
                    className="m3-tactile p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left space-y-2 cursor-pointer"
                  >
                    <div className="h-9 w-9 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold">Unduh Microsoft Word (.docx)</div>
                    <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                      Format standar Word lengkap margin, indentasi, tabel &amp; gambar.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      requestClose();
                      window.setTimeout(() => onPrintPdf(), 180);
                    }}
                    className="m3-tactile p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left space-y-2 cursor-pointer"
                  >
                    <div className="h-9 w-9 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center">
                      <Printer className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold">Ekspor PDF (Siap Cetak)</div>
                    <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                      Simpan sebagai PDF berpresisi tinggi melalui dialog cetak browser.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={onSaveProjectJson}
                    className="m3-tactile p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left space-y-2 cursor-pointer"
                  >
                    <div className="h-9 w-9 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center">
                      <FileJson className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold">Proyek AwanDocs (.json)</div>
                    <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                      Arsip proyek utuh termasuk metadata, sitasi, dan komentar revisi.
                    </p>
                  </button>

                  <div className="p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-2">
                    <div className="h-9 w-9 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center">
                      <FileCode2 className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold">Markdown / Teks (.md / .txt)</div>
                    <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                      Ekspor ringkas untuk catatan teks atau repositori dokumentasi.
                    </p>
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={onExportMarkdown}
                        className="m3-tactile h-7 px-3 rounded-lg bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] text-[11px] font-semibold cursor-pointer"
                      >
                        Unduh .MD
                      </button>
                      <button
                        type="button"
                        onClick={onExportPlainTextFile}
                        className="m3-tactile h-7 px-3 rounded-lg bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] text-[11px] font-semibold cursor-pointer"
                      >
                        Unduh .TXT
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ==================== 6. CETAK (PRINT) ==================== */}
          {section === 'print' && (
            <>
              <div>
                <h1 className="text-2xl font-bold">Cetak &amp; Simpan PDF</h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  Periksa ringkasan tata letak sebelum mencetak atau menyimpan sebagai PDF melalui browser.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-5 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-3">
                  <div className="text-xs font-bold">Ringkasan Tata Letak Cetak</div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[var(--m3-on-surface-variant)]">Ukuran Kertas</span>
                      <span className="font-semibold">{doc.pageSetup.paperSize}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--m3-on-surface-variant)]">Orientasi</span>
                      <span className="font-semibold capitalize">{doc.pageSetup.orientation}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--m3-on-surface-variant)]">Margin (A/Ki/B/Ka)</span>
                      <span className="font-semibold">
                        {formatLengthFromCm(doc.pageSetup.margins.top, options.measurementUnit)} /{' '}
                        {formatLengthFromCm(doc.pageSetup.margins.left, options.measurementUnit)} /{' '}
                        {formatLengthFromCm(doc.pageSetup.margins.bottom, options.measurementUnit)} /{' '}
                        {formatLengthFromCm(doc.pageSetup.margins.right, options.measurementUnit)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--m3-on-surface-variant)]">Estimasi Halaman</span>
                      <span className="font-semibold">{totalPages} halaman</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      window.setTimeout(() => onPrintPdf(), 80);
                    }}
                    className="m3-tactile w-full h-10 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    Cetak / Simpan sebagai PDF
                  </button>
                </div>

                {/* Compact Print Preview Sheet */}
                <div className="p-5 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex flex-col items-center justify-center">
                  <div className="w-[155px] h-[218px] rounded bg-white text-black shadow-md border border-slate-300 p-4 flex flex-col justify-between text-center">
                    <div className="space-y-1">
                      <div className="text-[7px] font-bold uppercase text-blue-700 line-clamp-3">
                        {doc.metadata.documentTitle || doc.metadata.projectTitle}
                      </div>
                      <div className="text-[6.5px] font-semibold text-slate-600">
                        {doc.metadata.documentType}
                      </div>
                    </div>
                    <div className="space-y-1 text-[6px] text-slate-500">
                      <div className="font-semibold text-slate-800">{doc.metadata.authorName}</div>
                      <div>{doc.metadata.university}</div>
                    </div>
                  </div>
                  <span className="text-[11px] text-[var(--m3-on-surface-variant)] mt-2.5">
                    Pratinjau Halaman 1 dari {totalPages}
                  </span>
                </div>
              </div>
            </>
          )}

          {/* ==================== 7. EKSPOR (EXPORT) ==================== */}
          {section === 'export' && (
            <>
              <div>
                <h1 className="text-2xl font-bold">Ekspor</h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  Konversi dokumen aktif ke berbagai format siap pakai.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {(
                  [
                    {
                      title: 'Microsoft Word (.docx)',
                      desc: 'Format standar MS Word dengan margin, gaya heading, tabel & gambar.',
                      icon: <FileText className="w-5 h-5 text-[var(--m3-primary)]" />,
                      onClick: onExportDocx,
                    },
                    {
                      title: 'Dokumen PDF (via Cetak)',
                      desc: 'Tata letak halaman siap cetak menggunakan mesin cetak PDF browser.',
                      icon: <Printer className="w-5 h-5 text-[var(--m3-primary)]" />,
                      onClick: () => {
                        onClose();
                        window.setTimeout(() => onPrintPdf(), 80);
                      },
                    },
                    {
                      title: 'Halaman Web (.html)',
                      desc: 'Berkas HTML mandiri lengkap dengan gaya paragraf dan tabel.',
                      icon: <FileCode2 className="w-5 h-5 text-[var(--m3-primary)]" />,
                      onClick: onExportHtml,
                    },
                    {
                      title: 'Markdown (.md)',
                      desc: 'Format teks terstruktur untuk dokumentasi teknis atau GitHub.',
                      icon: <FileCode2 className="w-5 h-5 text-[var(--m3-primary)]" />,
                      onClick: onExportMarkdown,
                    },
                    {
                      title: 'Teks Polos (.txt)',
                      desc: 'Teks bersih tanpa pemformatan untuk olah cepat di editor lain.',
                      icon: <FileText className="w-5 h-5 text-[var(--m3-primary)]" />,
                      onClick: onExportPlainTextFile,
                    },
                    {
                      title: 'Proyek AwanDocs (.json)',
                      desc: 'Cadangan penuh termasuk metadata, daftar pustaka & komentar.',
                      icon: <FileJson className="w-5 h-5 text-[var(--m3-primary)]" />,
                      onClick: onSaveProjectJson,
                    },
                  ] as const
                ).map((card) => (
                  <button
                    key={card.title}
                    type="button"
                    disabled={isExporting}
                    onClick={card.onClick}
                    className="m3-tactile p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left space-y-2 cursor-pointer"
                  >
                    <div className="h-10 w-10 rounded-xl bg-[var(--m3-secondary-container)] flex items-center justify-center">
                      {card.icon}
                    </div>
                    <div className="text-xs font-bold text-[var(--m3-on-surface)]">{card.title}</div>
                    <p className="text-[11px] text-[var(--m3-on-surface-variant)]">{card.desc}</p>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* ==================== 8. BAGIKAN (SHARE) ==================== */}
          {section === 'share' && (
            <>
              <div>
                <h1 className="text-2xl font-bold">Bagikan</h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  AwanDocs berjalan 100% lokal demi privasi. Ekspor berkas siap kirim atau salin ringkasan tautan dokumen.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-3xl">
                <button
                  type="button"
                  onClick={onCopyShareSummary}
                  className="m3-tactile p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left space-y-2 cursor-pointer"
                >
                  <Copy className="w-5 h-5 text-[var(--m3-primary)]" />
                  <div className="text-xs font-bold">Salin Tautan &amp; Ringkasan</div>
                  <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                    Salin URL aplikasi &amp; ringkasan judul dokumen ke papan klip.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={onExportDocx}
                  className="m3-tactile p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left space-y-2 cursor-pointer"
                >
                  <FileText className="w-5 h-5 text-[var(--m3-primary)]" />
                  <div className="text-xs font-bold">Kirim sebagai .DOCX</div>
                  <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                    Unduh berkas Word siap lampirkan ke email, WhatsApp, atau Google Drive.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    window.setTimeout(() => onPrintPdf(), 80);
                  }}
                  className="m3-tactile p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left space-y-2 cursor-pointer"
                >
                  <Printer className="w-5 h-5 text-[var(--m3-primary)]" />
                  <div className="text-xs font-bold">Kirim sebagai PDF</div>
                  <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                    Ekspor PDF siap kirim agar tata letak tidak berubah di perangkat penerima.
                  </p>
                </button>
              </div>
            </>
          )}

          {/* ==================== 9. TUTUP (CLOSE) ==================== */}
          {section === 'close' && (
            <div className="max-w-lg p-6 rounded-3xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-4">
              <div className="flex items-center gap-3">
                <XCircle className="w-6 h-6 text-[var(--m3-primary)] shrink-0" />
                <div>
                  <h1 className="text-lg font-bold">Tutup Dokumen Aktif</h1>
                  <p className="text-xs text-[var(--m3-on-surface-variant)]">
                    Dokumen: <strong>{doc.metadata.projectTitle}</strong>
                  </p>
                </div>
              </div>
              {isSaving || closeConfirmPending ? (
                <p className="text-xs text-amber-700 dark:text-amber-300 font-semibold">
                  Pastikan perubahan terakhir sudah tersimpan sebelum menutup dokumen ini.
                </p>
              ) : (
                <p className="text-xs text-[var(--m3-on-surface-variant)]">
                  Dokumen Anda sudah tersimpan otomatis di penyimpanan lokal IndexedDB. Anda dapat membuka dokumen kosong baru atau kembali ke Beranda.
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveNow();
                    onCloseDocumentToBlank(false);
                    onClose();
                  }}
                  className="m3-tactile h-9 px-4 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
                >
                  Simpan &amp; Buat Dokumen Kosong
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveNow();
                    onCloseDocumentToBlank(true);
                    setSection('home');
                  }}
                  className="m3-tactile h-9 px-4 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold cursor-pointer"
                >
                  Tutup &amp; Tetap di Beranda
                </button>
              </div>
            </div>
          )}

          {/* ==================== 10. PROFIL / TENTANG (ACCOUNT) ==================== */}
          {section === 'account' && (
            <>
              <div>
                <h1 className="text-2xl font-bold">Profil &amp; Tentang AwanDocs</h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  Informasi pengguna lokal, tampilan aktif, dan kredit pengembangan aplikasi.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-4">
                  <div className="flex items-center gap-3.5">
                    <div className="h-12 w-12 rounded-2xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center text-base font-extrabold shrink-0">
                      {(options.userInitials || 'PA').slice(0, 3).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{options.userName || 'Penulis AwanDocs'}</div>
                      <div className="text-xs text-[var(--m3-on-surface-variant)]">
                        Profil Penulis Lokal (Tersimpan di Browser)
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs pt-2 border-t border-[var(--m3-outline-variant)]">
                    <div className="flex justify-between">
                      <span className="text-[var(--m3-on-surface-variant)]">Mode Tema</span>
                      <span className="font-semibold capitalize">{themeMode}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--m3-on-surface-variant)]">Palet Warna</span>
                      <span className="font-semibold capitalize">{themePalette}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenOptions}
                    className="m3-tactile h-8 px-4 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold cursor-pointer"
                  >
                    Ubah Profil &amp; Preferensi di Opsi
                  </button>
                </div>

                <div className="p-5 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-3">
                  <div className="flex items-center gap-3">
                    <img src="/logo.svg" alt="AwanDocs" width={40} height={40} className="h-10 w-10 rounded-xl" />
                    <div>
                      <div className="text-sm font-bold">AwanDocs</div>
                      <div className="text-xs font-mono text-[var(--m3-primary)] font-semibold">Versi v1.0.5</div>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--m3-on-surface-variant)] leading-relaxed">
                    Pengolah kata akademik berbasis web modern (React, TypeScript, Vite) yang ringan, bebas instalasi, dan kompatibel dengan format Microsoft Word (.docx).
                  </p>
                  <div className="pt-2 border-t border-[var(--m3-outline-variant)] text-xs">
                    <span className="text-[var(--m3-on-surface-variant)]">Dikembangkan oleh: </span>
                    <strong className="text-[var(--m3-on-surface)]">
                      Awan (@gueawan)
                    </strong>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};
