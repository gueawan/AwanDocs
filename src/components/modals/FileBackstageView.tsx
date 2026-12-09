import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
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
import { GITHUB_RELEASES_URL, useGitHubRelease } from '../../utils/releaseService';
import {
  GalleryTemplateId,
  GalleryTemplateInfo,
  TEMPLATE_CATEGORIES,
  TEMPLATE_GALLERY,
  TemplateCategory,
} from '../../data/templates';
import type { AwanDocsOptions } from '../../utils/appOptions';
import { formatLengthFromCm } from '../../utils/appOptions';
import { useI18n } from '../../i18n';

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
  onOpenReleaseNotes?: () => void;
  onCloseDocumentToBlank: (stayInBackstage: boolean) => void;
}

const TEMPLATE_CATEGORY_EN: Record<TemplateCategory, string> = {
  Semua: 'All',
  Akademik: 'Academic',
  Surat: 'Letters',
  'CV & Lamaran': 'Resumes & Cover Letters',
  Bisnis: 'Business',
  'Brosur & Flyer': 'Brochures & Flyers',
  'Kalender & Jadwal': 'Calendars & Schedules',
};

const TEMPLATE_EN_META: Record<
  GalleryTemplateId,
  { name: string; subtitle: string; badge?: string }
> = {
  kosong: {
    name: 'Blank Document',
    subtitle: 'Clean A4 canvas ready for typing',
  },
  kosong_tunggal: {
    name: 'Single Spaced (Blank)',
    subtitle: 'Compact 1.0 blank document with zero paragraph spacing',
  },
  panduan_cepat: {
    name: 'AwanDocs Quick Guide',
    subtitle: 'Short tour of the editor, Ribbon, and .docx export',
    badge: 'Tour',
  },
  makalah: {
    name: 'Academic Paper',
    subtitle: 'Cover + Auto Metadata + 3 Chapters + Bibliography',
    badge: 'Popular',
  },
  skripsi: {
    name: 'Thesis / Final Project',
    subtitle: '4-4-3-3 cm layout + 8 Front Pages + 5 Chapters',
    badge: 'Full',
  },
  proposal: {
    name: 'Research / Event Proposal',
    subtitle: 'Cover, Approval Page, TOC & 3 Core Chapters',
  },
  laporan: {
    name: 'Lab / Internship Report',
    subtitle: 'Methods, Observations, Data Tables & Conclusion',
  },
  soal_ujian: {
    name: 'Exam Paper (2 Columns)',
    subtitle: '1-column letterhead + 2-column exam questions for F4 print',
  },
  daftar_isi_pertama: {
    name: 'Quick Table of Contents',
    subtitle: 'Chapter structure & auto-updating TOC ready to fill',
  },
  cv_modern: {
    name: 'Modern ATS-Friendly Resume',
    subtitle: 'Clean structure optimized for ATS recruitment scanners',
    badge: 'ATS',
  },
  cv_kreatif: {
    name: 'Minimalist Creative Resume',
    subtitle: 'Refined color accents for portfolio & design roles',
  },
  surat_lamaran: {
    name: 'Job Cover Letter',
    subtitle: 'Formal cover letter layout with attachment checklist',
  },
  surat_resmi: {
    name: 'Official Letter (Letterhead)',
    subtitle: 'Double-ruled letterhead, reference number, subject & sign-off',
  },
  surat_undangan: {
    name: 'Invitation / Notice Letter',
    subtitle: 'Meeting or event invitation with date, time & venue block',
  },
  surat_permohonan: {
    name: 'Permission / Request Letter',
    subtitle: 'Template for research, internship, or facility requests',
  },
  notulensi_rapat: {
    name: 'Meeting Minutes (MoM)',
    subtitle: 'Agenda, attendees, decisions & action items table',
  },
  invoice_bisnis: {
    name: 'Business Invoice',
    subtitle: 'Line items, subtotal, tax & payment transfer details',
  },
  brosur_acara: {
    name: 'Event Brochure / Flyer',
    subtitle: '2-column layout for seminars, workshops, or competitions',
  },
  kalender_bulanan: {
    name: 'Monthly Calendar (Schedule)',
    subtitle: '7-day calendar grid + monthly priority notes',
  },
};

/* Miniature Visual Thumbnail Preview for Every Template (Never a Blank Box) */
const TemplateThumbnail: React.FC<{
  tpl: GalleryTemplateInfo;
  badgeText?: string;
  compact?: boolean;
}> = ({ tpl, badgeText, compact = false }) => {
  const { pick } = useI18n();
  const accent = tpl.accentHex || '#0B57D0';
  const hClass = compact ? 'h-[112px]' : 'h-[136px]';
  const displayBadge = badgeText ?? tpl.badge;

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
            {tpl.id === 'kosong_tunggal'
              ? pick('Rapat 1.0', 'Single 1.0')
              : pick('Kanvas Bersih', 'Blank Canvas')}
          </div>
        </div>
      ) : tpl.id === 'kalender_bulanan' ? (
        <div className="h-full flex flex-col gap-1.5">
          <div
            className="h-4 rounded px-1.5 flex items-center justify-between text-white text-[8px] font-bold"
            style={{ backgroundColor: accent }}
          >
            <span>{pick('JUNI 2026', 'JUNE 2026')}</span>
            <span>{pick('JADWAL', 'PLAN')}</span>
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
            {tpl.id === 'soal_ujian'
              ? pick('UJIAN AKHIR SEMESTER', 'FINAL EXAMINATION')
              : 'SEMINAR & WORKSHOP'}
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
              {tpl.id === 'invoice_bisnis' ? 'INVOICE #001' : pick('NOTULENSI', 'MINUTES')}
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
            {pick('DAFTAR ISI', 'CONTENTS')}
          </div>
          <div className="space-y-1.5 flex-1">
            {pick(
              ['BAB I', '1.1 Latar', 'BAB II', 'BAB III'],
              ['CH I', '1.1 Intro', 'CH II', 'CH III']
            ).map((row, idx) => (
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

      {displayBadge && (
        <span
          className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full text-[8.5px] font-bold text-white"
          style={{ backgroundColor: accent }}
        >
          {displayBadge}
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
  onOpenReleaseNotes,
  onCloseDocumentToBlank,
}) => {
  const { isEn, locale, t, pick } = useI18n();
  const { release, versionTag } = useGitHubRelease();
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

  const getCategoryLabel = (cat: TemplateCategory): string =>
    isEn ? TEMPLATE_CATEGORY_EN[cat] || cat : cat;

  const getTemplateDisplay = (tpl: GalleryTemplateInfo) => {
    if (!isEn) {
      return {
        name: tpl.name,
        subtitle: tpl.subtitle,
        category: tpl.category,
        badge: tpl.badge,
      };
    }
    const en = TEMPLATE_EN_META[tpl.id];
    return {
      name: en?.name || tpl.name,
      subtitle: en?.subtitle || tpl.subtitle,
      category: TEMPLATE_CATEGORY_EN[tpl.category] || tpl.category,
      badge: en?.badge ?? tpl.badge,
    };
  };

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
    () => TEMPLATE_GALLERY.filter((tpl) => tpl.quickHome).slice(0, 5),
    []
  );

  const heroBlankTemplates = useMemo(
    () => TEMPLATE_GALLERY.filter((tpl) => tpl.isBlankHero),
    []
  );

  const filteredGalleryTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return TEMPLATE_GALLERY.filter((tpl) => {
      if (tpl.isBlankHero && !q && templateCategory === 'Semua') return false;
      const matchCat = templateCategory === 'Semua' || tpl.category === templateCategory;
      const en = TEMPLATE_EN_META[tpl.id];
      const enCat = TEMPLATE_CATEGORY_EN[tpl.category] || '';
      const matchQ =
        !q ||
        tpl.name.toLowerCase().includes(q) ||
        tpl.subtitle.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        (en?.name.toLowerCase().includes(q) ?? false) ||
        (en?.subtitle.toLowerCase().includes(q) ?? false) ||
        enCat.toLowerCase().includes(q);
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

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(locale, {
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
    { id: 'home', label: t('backstage.nav.home'), icon: <Home className="w-4 h-4" /> },
    { id: 'new', label: t('backstage.nav.new'), icon: <FilePlus2 className="w-4 h-4" /> },
    { id: 'open', label: t('backstage.nav.open'), icon: <FolderOpen className="w-4 h-4" /> },
    { id: 'share', label: t('backstage.nav.share'), icon: <Share2 className="w-4 h-4" /> },
  ];

  const navMid: Array<{ id: BackstageSection; label: string; icon: React.ReactNode }> = [
    { id: 'info', label: t('backstage.nav.info'), icon: <Info className="w-4 h-4" /> },
    { id: 'save', label: t('backstage.nav.save'), icon: <Save className="w-4 h-4" /> },
    { id: 'saveAs', label: t('backstage.nav.saveAs'), icon: <Copy className="w-4 h-4" /> },
    { id: 'print', label: t('backstage.nav.print'), icon: <Printer className="w-4 h-4" /> },
    { id: 'export', label: t('backstage.nav.export'), icon: <Download className="w-4 h-4" /> },
    { id: 'close', label: t('backstage.nav.close'), icon: <XCircle className="w-4 h-4" /> },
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

  const orientationLabel =
    doc.pageSetup.orientation === 'landscape'
      ? t('pageSetup.landscape')
      : t('pageSetup.portrait');

  const themeModeLabel =
    themeMode === 'dark' ? pick('Gelap', 'Dark') : pick('Terang', 'Light');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('backstage.ariaLabel')}
      className={`no-print fixed inset-0 z-[60] flex bg-[var(--m3-surface)] text-[var(--m3-on-surface)] overflow-hidden ${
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
      <aside className="m3-backstage-sidebar-enter w-52 sm:w-56 shrink-0 h-full bg-[var(--m3-surface-container)] border-r border-[var(--m3-outline-variant)] flex flex-col p-2.5 overflow-y-auto overscroll-contain">
        <div className="flex items-center gap-2.5 pb-2.5 mb-2 border-b border-[var(--m3-outline-variant)]">
          <button
            type="button"
            onClick={requestClose}
            aria-label={t('backstage.backToDoc')}
            title={t('backstage.backToDoc')}
            className="m3-tactile h-8 w-8 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] hover:bg-[var(--m3-secondary-container)] text-[var(--m3-on-surface)] flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="text-sm font-bold text-[var(--m3-on-surface)] truncate">AwanDocs</div>
            <div className="text-[10.5px] text-[var(--m3-on-surface-variant)] truncate">
              {t('backstage.fileMenu')}
            </div>
          </div>
        </div>

        {/* Group 1: Home, New, Open, Share */}
        <nav aria-label={t('backstage.navMainAria')} className="space-y-0.5">
          {navTop.map(renderNavBtn)}
        </nav>

        <div className="my-2 border-t border-[var(--m3-outline-variant)]" />

        {/* Group 2: Info, Save, Save As, Print, Export, Close */}
        <nav aria-label={t('backstage.navActionsAria')} className="space-y-0.5">
          {navMid.map(renderNavBtn)}
        </nav>

        <div className="mt-auto pt-2 border-t border-[var(--m3-outline-variant)] space-y-0.5">
          {renderNavBtn({
            id: 'account',
            label: t('backstage.nav.account'),
            icon: <User className="w-4 h-4" />,
          })}
          <button
            type="button"
            onClick={onOpenOptions}
            className="m3-tactile w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[var(--m3-primary)] shrink-0" />
            <span className="truncate">{t('backstage.nav.options')}</span>
          </button>
        </div>
      </aside>

      {/* RIGHT CONTENT PANEL */}
      <main className="flex-1 min-w-0 min-h-0 h-full overflow-y-auto overscroll-contain p-5 sm:p-8 bg-[var(--m3-surface)]">
        <div key={section} className="m3-backstage-panel-enter max-w-5xl mx-auto space-y-6">
          {/* ==================== 1. HOME ==================== */}
          {section === 'home' && (
            <>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-[var(--m3-on-surface)]">
                    {t('backstage.welcome', {
                      name: options.userName || doc.metadata.authorName || t('backstage.defaultAuthor'),
                    })}
                  </h1>
                  <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                    {pick(
                      'Buat dokumen baru dari template atau lanjutkan pekerjaan tersimpan di browser Anda.',
                      'Create a new document from a template or continue working on documents saved in your browser.'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="m3-tactile h-9 px-4 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold cursor-pointer shrink-0"
                >
                  {t('backstage.continueEditing')}
                </button>
              </div>

              {/* Quick New Strip (5 Cards + More Templates) */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[var(--m3-on-surface)]">
                    {t('backstage.nav.new')}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSection('new')}
                    className="text-xs font-semibold text-[var(--m3-primary)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{t('backstage.moreTemplates')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {quickHomeTemplates.map((tpl) => {
                    const disp = getTemplateDisplay(tpl);
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          onSelectGalleryTemplate(tpl.id);
                          onClose();
                        }}
                        className="m3-tactile group p-2.5 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left flex flex-col gap-2 cursor-pointer"
                      >
                        <TemplateThumbnail tpl={tpl} badgeText={disp.badge} compact />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--m3-on-surface)] line-clamp-2 leading-snug group-hover:text-[var(--m3-primary)]">
                            {disp.name}
                          </div>
                          <div className="text-[10.5px] text-[var(--m3-on-surface-variant)] truncate mt-0.5">
                            {disp.category}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Recent / Favorites / Local Import */}
              <section className="space-y-3 pt-2 border-t border-[var(--m3-outline-variant)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1">
                    {(
                      [
                        ['recent', t('backstage.tab.recent')],
                        ['favorites', t('backstage.tab.favorites', { count: pinnedIds.length })],
                        ['import', t('backstage.tab.import')],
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
                      placeholder={t('backstage.searchFiles')}
                      className="w-full h-9 pl-8 pr-3 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-xs text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
                    />
                  </div>
                </div>

                {fileListTab === 'import' ? (
                  <div className="rounded-2xl border-2 border-dashed border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] p-8 text-center space-y-3">
                    <Upload className="w-8 h-8 text-[var(--m3-primary)] mx-auto" />
                    <div className="text-sm font-bold">
                      {pick('Impor Dokumen dari Perangkat Lokal', 'Import Document from This Device')}
                    </div>
                    <p className="text-xs text-[var(--m3-on-surface-variant)]">
                      {isEn ? (
                        <>
                          Supports Microsoft Word (<strong>.docx, .doc</strong>),{' '}
                          <strong>PDF (.pdf → Edit / Convert to DOCX)</strong>, Markdown (.md), Plain Text (.txt), and AwanDocs Projects (.json/.awandocs).
                        </>
                      ) : (
                        <>
                          Mendukung Microsoft Word (<strong>.docx, .doc</strong>),{' '}
                          <strong>PDF (.pdf → Edit / Konversi ke DOCX)</strong>, Markdown (.md), Teks Polos (.txt), dan Proyek AwanDocs (.json/.awandocs).
                        </>
                      )}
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
                      {isImporting
                        ? pick('Mengonversi dokumen...', 'Converting document...')
                        : pick('Pilih File dari Perangkat...', 'Choose File from Device...')}
                    </button>
                  </div>
                ) : filteredStoredDocs.length === 0 ? (
                  <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] p-6 text-center text-xs text-[var(--m3-on-surface-variant)]">
                    {fileListTab === 'favorites'
                      ? pick(
                          'Belum ada dokumen yang disematkan. Klik ikon bintang pada daftar Terbaru untuk menandai favorit.',
                          'No pinned documents yet. Click the star icon in the Recent list to pin a document.'
                        )
                      : pick(
                          'Tidak ada dokumen yang cocok dengan pencarian Anda.',
                          'No documents match your search.'
                        )}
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
                                    {t('modal.common.active')}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[var(--m3-on-surface-variant)] flex items-center gap-2 mt-0.5">
                                <span>{t('backstage.localStorageLabel')}</span>
                                <span>·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {formatDate(item.updatedAt)}
                                </span>
                              </div>
                            </div>
                          </button>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleTogglePin(item.id)}
                              title={isPinned ? t('backstage.unpin') : t('backstage.pin')}
                              aria-label={isPinned ? t('backstage.unpin') : t('backstage.pin')}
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
                              {t('modal.common.open')}
                            </button>
                            {storedDocuments.length > 1 && (
                              <button
                                type="button"
                                onClick={() => onDeleteStoredDocument(item.id)}
                                title={t('backstage.deleteDoc')}
                                aria-label={t('backstage.deleteDoc')}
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

          {/* ==================== 2. NEW - 19 TEMPLATES GALLERY ==================== */}
          {section === 'new' && (
            <>
              <div>
                <h1 className="text-2xl font-bold text-[var(--m3-on-surface)]">
                  {t('backstage.nav.new')}
                </h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  {pick(
                    'Pilih kanvas kosong atau gunakan salah satu dari 17+ template siap pakai AwanDocs.',
                    'Choose a blank canvas or start with one of AwanDocs’s 17+ ready-to-use templates.'
                  )}
                </p>
              </div>

              {/* Hero Blank Document Cards */}
              {!templateSearch.trim() && templateCategory === 'Semua' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {heroBlankTemplates.map((tpl) => {
                    const disp = getTemplateDisplay(tpl);
                    return (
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
                          <TemplateThumbnail tpl={tpl} badgeText={disp.badge} compact />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-[var(--m3-on-surface)] leading-snug break-words">
                            {disp.name}
                          </div>
                          <p className="text-xs text-[var(--m3-on-surface-variant)] mt-1 leading-relaxed break-words">
                            {disp.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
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
                    placeholder={t('backstage.searchTemplates')}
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
                      {getCategoryLabel(cat)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Template Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                {filteredGalleryTemplates.map((tpl) => {
                  const disp = getTemplateDisplay(tpl);
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        onSelectGalleryTemplate(tpl.id);
                        onClose();
                      }}
                      className="m3-tactile group p-3 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left flex flex-col gap-2.5 cursor-pointer"
                    >
                      <TemplateThumbnail tpl={tpl} badgeText={disp.badge} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--m3-on-surface)] group-hover:text-[var(--m3-primary)] truncate">
                          {disp.name}
                        </div>
                        <div className="text-[11px] text-[var(--m3-on-surface-variant)] line-clamp-2 mt-0.5">
                          {disp.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              {filteredGalleryTemplates.length === 0 && (
                <p className="text-xs text-center text-[var(--m3-on-surface-variant)] py-6">
                  {isEn ? (
                    <>No templates match &ldquo;{templateSearch}&rdquo;.</>
                  ) : (
                    <>Tidak ada template yang cocok dengan kata kunci &ldquo;{templateSearch}&rdquo;.</>
                  )}
                </p>
              )}
            </>
          )}

          {/* ==================== 3. OPEN ==================== */}
          {section === 'open' && (
            <>
              <div>
                <h1 className="text-2xl font-bold">{t('backstage.nav.open')}</h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  {isEn ? (
                    <>
                      Supports <strong>Word (.docx, .doc)</strong>,{' '}
                      <strong>PDF (.pdf → Edit / Convert to DOCX)</strong>, Markdown (.md), Plain Text (.txt), and Projects (.json/.awandocs) 100% locally in your browser.
                    </>
                  ) : (
                    <>
                      Mendukung <strong>Word (.docx, .doc)</strong>,{' '}
                      <strong>PDF (.pdf → Edit / Konversi ke DOCX)</strong>, Markdown (.md), Teks (.txt), dan Proyek (.json/.awandocs) 100% lokal di browser.
                    </>
                  )}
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
                    ? pick('Sedang mengonversi dokumen secara lokal...', 'Converting document locally...')
                    : pick(
                        'Seret & Lepas file .docx, .doc, .pdf, .txt, .md, atau .json ke sini',
                        'Drag & Drop .docx, .doc, .pdf, .txt, .md, or .json files here'
                      )}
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
                    {isImporting
                      ? pick('Memproses...', 'Processing...')
                      : pick('Telusuri Perangkat...', 'Browse This Device...')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onTriggerImportDialog();
                      onClose();
                    }}
                    className="m3-tactile h-9 px-4 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-xs font-semibold cursor-pointer"
                  >
                    {pick('Dialog Impor Cepat', 'Quick Import Dialog')}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="text-sm font-bold">
                  {pick(
                    `Dokumen Tersimpan Lokal (${storedDocuments.length})`,
                    `Locally Saved Documents (${storedDocuments.length})`
                  )}
                </h2>
                <div className="rounded-2xl border border-[var(--m3-outline-variant)] divide-y divide-[var(--m3-outline-variant)] overflow-hidden">
                  {storedDocuments.map((item) => (
                    <div
                      key={item.id}
                      className="px-4 py-3 bg-[var(--m3-surface)] hover:bg-[var(--m3-surface-container-low)] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{item.title}</div>
                        <div className="text-[11px] text-[var(--m3-on-surface-variant)]">
                          {pick(
                            `Diperbarui ${formatDate(item.updatedAt)} · ${item.sectionCount} bagian`,
                            `Updated ${formatDate(item.updatedAt)} · ${item.sectionCount} ${item.sectionCount === 1 ? 'section' : 'sections'}`
                          )}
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
                        {t('modal.common.open')}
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
                <h1 className="text-2xl font-bold">
                  {pick('Info Dokumen', 'Document Info')}
                </h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  {pick(
                    'Ringkasan statistik, perlindungan dokumen, pemeriksaan aksesibilitas, dan properti metadata.',
                    'Statistics summary, document protection, accessibility check, and metadata properties.'
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5">
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Lock className="w-5 h-5 text-[var(--m3-primary)] shrink-0" />
                      <div>
                        <div className="text-xs font-bold">
                          {pick('Lindungi Dokumen', 'Protect Document')}
                        </div>
                        <div className="text-[11px] text-[var(--m3-on-surface-variant)]">
                          {pick('Status saat ini: ', 'Current status: ')}
                          {doc.restrictEditing
                            ? pick('Terkunci (Read-Only)', 'Locked (Read-Only)')
                            : pick('Dapat Disunting', 'Editable')}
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
                      {pick('Atur Kunci', 'Manage Lock')}
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Accessibility className="w-5 h-5 text-[var(--m3-primary)] shrink-0" />
                      <div>
                        <div className="text-xs font-bold">
                          {pick('Periksa Aksesibilitas', 'Check Accessibility')}
                        </div>
                        <div className="text-[11px] text-[var(--m3-on-surface-variant)]">
                          {pick(
                            'Audit gambar tanpa alt text, urutan judul, header tabel, dan kontras teks.',
                            'Audit missing image alt text, heading order, table headers, and text contrast.'
                          )}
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
                      {pick('Periksa', 'Inspect')}
                    </button>
                  </div>

                  {/* Properties Form */}
                  <div className="p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-3">
                    <div className="text-xs font-bold">
                      {pick('Properti Dokumen', 'Document Properties')}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mb-1">
                          {pick('Judul Dokumen', 'Document Title')}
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
                          {pick('Penulis', 'Author')}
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
                          {pick('Subjek / Jenis Dokumen', 'Subject / Document Type')}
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
                          {pick('Kata Kunci', 'Keywords')}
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
                  <div className="text-xs font-bold">
                    {pick('Statistik Dokumen', 'Document Statistics')}
                  </div>
                  {(
                    [
                      [
                        pick('Halaman', 'Pages'),
                        pick(
                          `${totalPages} halaman`,
                          `${totalPages} ${totalPages === 1 ? 'page' : 'pages'}`
                        ),
                      ],
                      [
                        pick('Jumlah Kata', 'Word Count'),
                        pick(
                          `${docStats.words.toLocaleString(locale)} kata`,
                          `${docStats.words.toLocaleString(locale)} words`
                        ),
                      ],
                      [
                        pick('Karakter (dengan spasi)', 'Characters (with spaces)'),
                        docStats.charsWithSpaces.toLocaleString(locale),
                      ],
                      [pick('Paragraf', 'Paragraphs'), docStats.paragraphs.toLocaleString(locale)],
                      [
                        pick('Estimasi Waktu Baca', 'Estimated Reading Time'),
                        pick(
                          `${docStats.readingTimeMinutes} menit`,
                          `${docStats.readingTimeMinutes} min`
                        ),
                      ],
                      [pick('Terakhir Diubah', 'Last Modified'), formatDate(doc.updatedAt)],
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

          {/* ==================== 5. SAVE AS ==================== */}
          {section === 'saveAs' && (
            <>
              <div>
                <h1 className="text-2xl font-bold">{t('backstage.nav.saveAs')}</h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  {pick(
                    'Beri nama baru untuk membuat salinan tanpa menimpa dokumen lama, atau pilih tujuan format ekspor.',
                    'Enter a new name to save a copy without overwriting the original, or choose an export format.'
                  )}
                </p>
              </div>

              <div className="p-5 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-4">
                <div className="space-y-1.5 max-w-xl">
                  <label htmlFor="save-as-title" className="block text-xs font-bold">
                    {pick('Nama Dokumen Baru', 'New Document Name')}
                  </label>
                  <input
                    id="save-as-title"
                    ref={saveAsInputRef}
                    type="text"
                    value={saveAsName}
                    onChange={(e) => setSaveAsName(e.target.value)}
                    placeholder={pick('Masukkan nama dokumen...', 'Enter document name...')}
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
                      setSavedNotice(
                        pick(
                          `Salinan baru "${cleanName}" disimpan di IndexedDB tanpa menimpa dokumen lama.`,
                          `New copy "${cleanName}" saved to IndexedDB without overwriting the original.`
                        )
                      );
                    }}
                    className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {pick('Simpan sebagai Salinan Baru', 'Save as New Copy')}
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
                    {pick('Ganti Nama & Simpan Dokumen Ini', 'Rename & Save This Document')}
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
                  {pick('Pilih Tujuan & Format Penyimpanan', 'Choose Destination & Save Format')}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={async () => {
                      const cleanName =
                        saveAsName.trim() ||
                        `${doc.metadata.projectTitle} (${pick('Salinan', 'Copy')})`;
                      if (onSaveAsNewCopy) {
                        await onSaveAsNewCopy(cleanName);
                      } else {
                        await onDuplicateDocument(doc.id);
                      }
                      setSavedNotice(
                        pick(
                          `Salinan "${cleanName}" tersimpan di AwanDocs (IndexedDB).`,
                          `Copy "${cleanName}" saved in AwanDocs (IndexedDB).`
                        )
                      );
                    }}
                    className="m3-tactile p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left space-y-2 cursor-pointer"
                  >
                    <div className="h-9 w-9 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center">
                      <Save className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold">
                      {pick('Simpan Salinan di AwanDocs (IndexedDB)', 'Save a Copy in AwanDocs (IndexedDB)')}
                    </div>
                    <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                      {pick(
                        'Simpan salinan baru lokal di browser tanpa menimpa dokumen asli.',
                        'Save a new local copy in your browser without overwriting the original.'
                      )}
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
                    <div className="text-xs font-bold">
                      {pick('Unduh Microsoft Word (.docx)', 'Download Microsoft Word (.docx)')}
                    </div>
                    <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                      {pick(
                        'Format standar Word lengkap margin, indentasi, tabel & gambar.',
                        'Standard Word format with margins, indentation, tables & images.'
                      )}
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
                    <div className="text-xs font-bold">
                      {pick('Ekspor PDF (Siap Cetak)', 'Export PDF (Print-Ready)')}
                    </div>
                    <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                      {pick(
                        'Simpan sebagai PDF berpresisi tinggi melalui dialog cetak browser.',
                        'Save as a high-precision PDF using your browser print dialog.'
                      )}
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
                    <div className="text-xs font-bold">
                      {pick('Proyek AwanDocs (.json)', 'AwanDocs Project (.json)')}
                    </div>
                    <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                      {pick(
                        'Arsip proyek utuh termasuk metadata, sitasi, dan komentar revisi.',
                        'Full project archive including metadata, citations, and review comments.'
                      )}
                    </p>
                  </button>

                  <div className="p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-2">
                    <div className="h-9 w-9 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center">
                      <FileCode2 className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold">
                      {pick('Markdown / Teks (.md / .txt)', 'Markdown / Plain Text (.md / .txt)')}
                    </div>
                    <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                      {pick(
                        'Ekspor ringkas untuk catatan teks atau repositori dokumentasi.',
                        'Lightweight export for text notes or documentation repositories.'
                      )}
                    </p>
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={onExportMarkdown}
                        className="m3-tactile h-7 px-3 rounded-lg bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] text-[11px] font-semibold cursor-pointer"
                      >
                        {pick('Unduh .MD', 'Download .MD')}
                      </button>
                      <button
                        type="button"
                        onClick={onExportPlainTextFile}
                        className="m3-tactile h-7 px-3 rounded-lg bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] text-[11px] font-semibold cursor-pointer"
                      >
                        {pick('Unduh .TXT', 'Download .TXT')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ==================== 6. PRINT ==================== */}
          {section === 'print' && (
            <>
              <div>
                <h1 className="text-2xl font-bold">
                  {pick('Cetak & Simpan PDF', 'Print & Save PDF')}
                </h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  {pick(
                    'Periksa ringkasan tata letak sebelum mencetak atau menyimpan sebagai PDF melalui browser.',
                    'Review your layout summary before printing or saving as PDF through your browser.'
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-5 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-3">
                  <div className="text-xs font-bold">
                    {pick('Ringkasan Tata Letak Cetak', 'Print Layout Summary')}
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[var(--m3-on-surface-variant)]">
                        {pick('Ukuran Kertas', 'Paper Size')}
                      </span>
                      <span className="font-semibold">{doc.pageSetup.paperSize}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--m3-on-surface-variant)]">
                        {pick('Orientasi', 'Orientation')}
                      </span>
                      <span className="font-semibold">{orientationLabel}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--m3-on-surface-variant)]">
                        {pick('Margin (A/Ki/B/Ka)', 'Margins (T/L/B/R)')}
                      </span>
                      <span className="font-semibold">
                        {formatLengthFromCm(doc.pageSetup.margins.top, options.measurementUnit)} /{' '}
                        {formatLengthFromCm(doc.pageSetup.margins.left, options.measurementUnit)} /{' '}
                        {formatLengthFromCm(doc.pageSetup.margins.bottom, options.measurementUnit)} /{' '}
                        {formatLengthFromCm(doc.pageSetup.margins.right, options.measurementUnit)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--m3-on-surface-variant)]">
                        {pick('Estimasi Halaman', 'Estimated Pages')}
                      </span>
                      <span className="font-semibold">
                        {pick(
                          `${totalPages} halaman`,
                          `${totalPages} ${totalPages === 1 ? 'page' : 'pages'}`
                        )}
                      </span>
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
                    {pick('Cetak / Simpan sebagai PDF', 'Print / Save as PDF')}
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
                    {pick(
                      `Pratinjau Halaman 1 dari ${totalPages}`,
                      `Preview Page 1 of ${totalPages}`
                    )}
                  </span>
                </div>
              </div>
            </>
          )}

          {/* ==================== 7. EXPORT ==================== */}
          {section === 'export' && (
            <>
              <div>
                <h1 className="text-2xl font-bold">{t('backstage.nav.export')}</h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  {pick(
                    'Konversi dokumen aktif ke berbagai format siap pakai.',
                    'Convert the active document into multiple ready-to-share formats.'
                  )}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {(
                  [
                    {
                      title: 'Microsoft Word (.docx)',
                      desc: pick(
                        'Format standar MS Word dengan margin, gaya heading, tabel & gambar.',
                        'Standard MS Word format with margins, heading styles, tables & images.'
                      ),
                      icon: <FileText className="w-5 h-5 text-[var(--m3-primary)]" />,
                      onClick: onExportDocx,
                    },
                    {
                      title: pick('Dokumen PDF (via Cetak)', 'PDF Document (via Print)'),
                      desc: pick(
                        'Tata letak halaman siap cetak menggunakan mesin cetak PDF browser.',
                        'Print-ready page layout using your browser PDF print engine.'
                      ),
                      icon: <Printer className="w-5 h-5 text-[var(--m3-primary)]" />,
                      onClick: () => {
                        onClose();
                        window.setTimeout(() => onPrintPdf(), 80);
                      },
                    },
                    {
                      title: pick('Halaman Web (.html)', 'Web Page (.html)'),
                      desc: pick(
                        'Berkas HTML mandiri lengkap dengan gaya paragraf dan tabel.',
                        'Standalone HTML file complete with paragraph styles and tables.'
                      ),
                      icon: <FileCode2 className="w-5 h-5 text-[var(--m3-primary)]" />,
                      onClick: onExportHtml,
                    },
                    {
                      title: 'Markdown (.md)',
                      desc: pick(
                        'Format teks terstruktur untuk dokumentasi teknis atau GitHub.',
                        'Structured text format for technical docs or GitHub.'
                      ),
                      icon: <FileCode2 className="w-5 h-5 text-[var(--m3-primary)]" />,
                      onClick: onExportMarkdown,
                    },
                    {
                      title: pick('Teks Polos (.txt)', 'Plain Text (.txt)'),
                      desc: pick(
                        'Teks bersih tanpa pemformatan untuk olah cepat di editor lain.',
                        'Clean unformatted text for quick editing in any text editor.'
                      ),
                      icon: <FileText className="w-5 h-5 text-[var(--m3-primary)]" />,
                      onClick: onExportPlainTextFile,
                    },
                    {
                      title: pick('Proyek AwanDocs (.json)', 'AwanDocs Project (.json)'),
                      desc: pick(
                        'Cadangan penuh termasuk metadata, daftar pustaka & komentar.',
                        'Complete backup including metadata, bibliography & comments.'
                      ),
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

          {/* ==================== 8. SHARE ==================== */}
          {section === 'share' && (
            <>
              <div>
                <h1 className="text-2xl font-bold">{t('backstage.nav.share')}</h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  {pick(
                    'AwanDocs berjalan 100% lokal demi privasi. Ekspor berkas siap kirim atau salin ringkasan tautan dokumen.',
                    'AwanDocs runs 100% locally for privacy. Export a ready-to-send file or copy a document summary link.'
                  )}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-3xl">
                <button
                  type="button"
                  onClick={onCopyShareSummary}
                  className="m3-tactile p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left space-y-2 cursor-pointer"
                >
                  <Copy className="w-5 h-5 text-[var(--m3-primary)]" />
                  <div className="text-xs font-bold">
                    {pick('Salin Tautan & Ringkasan', 'Copy Link & Summary')}
                  </div>
                  <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                    {pick(
                      'Salin URL aplikasi & ringkasan judul dokumen ke papan klip.',
                      'Copy the app URL & document title summary to your clipboard.'
                    )}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={onExportDocx}
                  className="m3-tactile p-4 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)] text-left space-y-2 cursor-pointer"
                >
                  <FileText className="w-5 h-5 text-[var(--m3-primary)]" />
                  <div className="text-xs font-bold">
                    {pick('Kirim sebagai .DOCX', 'Send as .DOCX')}
                  </div>
                  <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                    {pick(
                      'Unduh berkas Word siap lampirkan ke email, WhatsApp, atau Google Drive.',
                      'Download a Word file ready to attach to email, WhatsApp, or Google Drive.'
                    )}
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
                  <div className="text-xs font-bold">
                    {pick('Kirim sebagai PDF', 'Send as PDF')}
                  </div>
                  <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
                    {pick(
                      'Ekspor PDF siap kirim agar tata letak tidak berubah di perangkat penerima.',
                      'Export a share-ready PDF so the layout stays identical on any device.'
                    )}
                  </p>
                </button>
              </div>
            </>
          )}

          {/* ==================== 9. CLOSE ==================== */}
          {section === 'close' && (
            <div className="max-w-lg p-6 rounded-3xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-4">
              <div className="flex items-center gap-3">
                <XCircle className="w-6 h-6 text-[var(--m3-primary)] shrink-0" />
                <div>
                  <h1 className="text-lg font-bold">
                    {pick('Tutup Dokumen Aktif', 'Close Active Document')}
                  </h1>
                  <p className="text-xs text-[var(--m3-on-surface-variant)]">
                    {pick('Dokumen: ', 'Document: ')}
                    <strong>{doc.metadata.projectTitle}</strong>
                  </p>
                </div>
              </div>
              {isSaving || closeConfirmPending ? (
                <p className="text-xs text-amber-700 dark:text-amber-300 font-semibold">
                  {pick(
                    'Pastikan perubahan terakhir sudah tersimpan sebelum menutup dokumen ini.',
                    'Make sure your latest changes are saved before closing this document.'
                  )}
                </p>
              ) : (
                <p className="text-xs text-[var(--m3-on-surface-variant)]">
                  {pick(
                    'Dokumen Anda sudah tersimpan otomatis di penyimpanan lokal IndexedDB. Anda dapat membuka dokumen kosong baru atau kembali ke Beranda.',
                    'Your document is auto-saved in local IndexedDB storage. You can open a new blank document or return to Home.'
                  )}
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
                  {pick('Simpan & Buat Dokumen Kosong', 'Save & Create Blank Document')}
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
                  {pick('Tutup & Tetap di Beranda', 'Close & Stay on Home')}
                </button>
              </div>
            </div>
          )}

          {/* ==================== 10. ACCOUNT ==================== */}
          {section === 'account' && (
            <>
              <div>
                <h1 className="text-2xl font-bold">
                  {pick('Akun & Tentang AwanDocs', 'Account & About AwanDocs')}
                </h1>
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">
                  {pick(
                    'Informasi pengguna lokal, tampilan aktif, dan kredit pengembangan aplikasi.',
                    'Local user profile, active appearance settings, and application credits.'
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-4">
                  <div className="flex items-center gap-3.5">
                    <div className="h-12 w-12 rounded-2xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center text-base font-extrabold shrink-0">
                      {(options.userInitials || 'PA').slice(0, 3).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">
                        {options.userName || pick('Penulis AwanDocs', 'AwanDocs Author')}
                      </div>
                      <div className="text-xs text-[var(--m3-on-surface-variant)]">
                        {pick(
                          'Profil Penulis Lokal (Tersimpan di Browser)',
                          'Local Author Profile (Saved in Browser)'
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs pt-2 border-t border-[var(--m3-outline-variant)]">
                    <div className="flex justify-between">
                      <span className="text-[var(--m3-on-surface-variant)]">
                        {pick('Mode Tema', 'Theme Mode')}
                      </span>
                      <span className="font-semibold">{themeModeLabel}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--m3-on-surface-variant)]">
                        {pick('Palet Warna', 'Color Palette')}
                      </span>
                      <span className="font-semibold capitalize">{themePalette}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenOptions}
                    className="m3-tactile h-8 px-4 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold cursor-pointer"
                  >
                    {pick('Ubah Profil & Preferensi di Opsi', 'Edit Profile & Preferences in Options')}
                  </button>
                </div>

                <div className="p-5 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-3">
                  <div className="flex items-center gap-3">
                    <img src="/logo.svg" alt="AwanDocs" width={40} height={40} className="h-10 w-10 rounded-xl" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold">AwanDocs</div>
                      <div className="flex items-center gap-2 flex-wrap mt-0.5">
                        {onOpenReleaseNotes ? (
                          <button
                            type="button"
                            onClick={onOpenReleaseNotes}
                            title={t('betaModal.openReleaseNotesTitle')}
                            className="inline-flex items-center gap-1 text-xs font-mono text-[var(--m3-primary)] font-semibold hover:underline cursor-pointer"
                          >
                            <span>{t('betaModal.versionLabel', { version: versionTag })}</span>
                          </button>
                        ) : (
                          <span className="text-xs font-mono text-[var(--m3-primary)] font-semibold">
                            {t('betaModal.versionLabel', { version: versionTag })}
                          </span>
                        )}
                        <a
                          href={release.htmlUrl || GITHUB_RELEASES_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-primary)] hover:underline"
                        >
                          <span>{t('betaModal.releaseNotesTitle')}</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--m3-on-surface-variant)] leading-relaxed">
                    {pick(
                      'Pengolah kata akademik berbasis web modern (React, TypeScript, Vite) yang ringan, bebas instalasi, dan kompatibel dengan format Microsoft Word (.docx).',
                      'A lightweight, install-free web word processor (React, TypeScript, Vite) built for academic and professional writing, compatible with Microsoft Word (.docx).'
                    )}
                  </p>
                  <div className="pt-2 border-t border-[var(--m3-outline-variant)] text-xs">
                    <span className="text-[var(--m3-on-surface-variant)]">
                      {pick('Dikembangkan oleh: ', 'Developed by: ')}
                    </span>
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
