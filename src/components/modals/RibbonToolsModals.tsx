import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  BookMarked,
  Check,
  CheckCircle2,
  FileDiff,
  FileUp,
  Frame,
  GitCompare,
  Link2,
  Lock,
  MessageSquare,
  Plus,
  Scale,
  Search,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import type {
  AuthorityCategory,
  AuthorityCitation,
  AwanDocument,
  BibliographyItem,
  MailMergeFieldMapping,
  MailMergeRecipient,
  PageBorderBoxType,
  PageBorderConfig,
  PageBorderStyle,
  ReviewComment,
} from '../../types/document';
import { parseBibTexOrRis, stripHtml } from '../../utils/documentLogic';
import type { StoredDocumentSummary } from '../../utils/documentStorage';
import { useI18n } from '../../i18n';

/* Shared Modal Shell (Zero blur, 100% Dark Mode contrast) */
interface ToolModalShellProps {
  open: boolean;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  maxWidthClass?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

const ToolModalShell: React.FC<ToolModalShellProps> = ({
  open,
  title,
  subtitle,
  icon,
  maxWidthClass = 'max-w-xl',
  onClose,
  footer,
  children,
}) => {
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print m3-backdrop-animate fixed inset-0 z-[60] p-3 sm:p-4 flex items-center justify-center bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`m3-modal-animate w-full ${maxWidthClass} max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl text-[var(--m3-on-surface)]`}
      >
        <div className="shrink-0 px-5 py-4 bg-[var(--m3-surface-container)] flex items-start justify-between gap-4 border-b border-[var(--m3-outline-variant)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-2xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center shrink-0">
              {icon}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-[var(--m3-on-surface)]">{title}</h3>
              <p className="text-xs text-[var(--m3-on-surface-variant)]">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('modal.common.closeNamed', { title })}
            className="m3-tactile h-8 w-8 shrink-0 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">{children}</div>

        {footer && (
          <div className="shrink-0 px-5 py-3 bg-[var(--m3-surface-container-low)] border-t border-[var(--m3-outline-variant)] flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   1. PAGE BORDERS MODAL (Design Tab -> Page Borders)
   ============================================================================ */
interface PageBordersModalProps {
  open: boolean;
  currentBorder: PageBorderStyle;
  currentConfig?: PageBorderConfig;
  defaultColorHex: string;
  onClose: () => void;
  onApply: (border: PageBorderStyle, config: PageBorderConfig) => void;
}

const BORDER_SWATCHES = ['#1F2937', '#0B57D0', '#146C2E', '#9C4146', '#6750A4', '#B45309'];

export const PageBordersModal: React.FC<PageBordersModalProps> = ({
  open,
  currentBorder,
  currentConfig,
  defaultColorHex,
  onClose,
  onApply,
}) => {
  const { t, pick } = useI18n();
  const [boxType, setBoxType] = useState<PageBorderBoxType>(
    currentConfig?.boxType || (currentBorder === 'none' ? 'none' : 'box')
  );
  const [lineStyle, setLineStyle] = useState<Exclude<PageBorderStyle, 'none'>>(
    currentConfig?.lineStyle || (currentBorder === 'none' ? 'single' : currentBorder)
  );
  const [colorHex, setColorHex] = useState<string>(currentConfig?.colorHex || defaultColorHex || '#1F2937');
  const [widthPx, setWidthPx] = useState<number>(currentConfig?.widthPx || 2);

  useEffect(() => {
    if (!open) return;
    setBoxType(currentConfig?.boxType || (currentBorder === 'none' ? 'none' : 'box'));
    setLineStyle(currentConfig?.lineStyle || (currentBorder === 'none' ? 'single' : currentBorder));
    setColorHex(currentConfig?.colorHex || defaultColorHex || '#1F2937');
    setWidthPx(currentConfig?.widthPx || 2);
  }, [open, currentBorder, currentConfig, defaultColorHex]);

  const cssBorderStyle = lineStyle === 'double' ? 'double' : lineStyle === 'dashed' ? 'dashed' : 'solid';
  const cssShadow =
    boxType === 'shadow'
      ? `3px 3px 0 ${colorHex}55`
      : boxType === '3d'
        ? `inset 1px 1px 0 rgba(255,255,255,0.7), 2px 2px 0 ${colorHex}66`
        : 'none';

  return (
    <ToolModalShell
      open={open}
      title={t('pageBorders.title')}
      subtitle={t('pageBorders.subtitle')}
      icon={<Frame className="w-5 h-5" />}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            {t('modal.common.cancel')}
          </button>
          <button
            type="button"
            onClick={() => {
              const effectiveBorder: PageBorderStyle = boxType === 'none' ? 'none' : lineStyle;
              onApply(effectiveBorder, { boxType, lineStyle, colorHex, widthPx });
              onClose();
            }}
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
          >
            {t('pageBorders.apply')}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-4">
        <div className="space-y-4">
          <div>
            <div className="text-xs font-bold text-[var(--m3-on-surface-variant)] mb-1.5">
              {pick('Tipe Pengaturan', 'Setting')}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  ['none', pick('Tanpa', 'None')],
                  ['box', pick('Kotak', 'Box')],
                  ['shadow', pick('Bayangan', 'Shadow')],
                  ['3d', '3D'],
                ] as const
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBoxType(id)}
                  className={`m3-tactile h-9 rounded-xl border text-xs font-semibold cursor-pointer ${
                    boxType === id
                      ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                      : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-[var(--m3-on-surface-variant)] mb-1.5">
              {pick('Gaya Garis', 'Line Style')}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['single', pick('Tunggal', 'Single')],
                  ['double', pick('Ganda', 'Double')],
                  ['dashed', pick('Putus-putus', 'Dashed')],
                ] as const
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  disabled={boxType === 'none'}
                  onClick={() => setLineStyle(id)}
                  className={`m3-tactile h-9 rounded-xl border text-xs font-semibold disabled:opacity-45 cursor-pointer ${
                    lineStyle === id
                      ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                      : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="text-xs font-bold text-[var(--m3-on-surface-variant)] mb-1.5">
                {pick('Warna Garis', 'Line Color')}
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {BORDER_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={pick(`Pilih warna bingkai ${hex}`, `Select border color ${hex}`)}
                    onClick={() => setColorHex(hex)}
                    className={`w-6 h-6 rounded-full border cursor-pointer ${
                      colorHex.toLowerCase() === hex.toLowerCase()
                        ? 'ring-2 ring-offset-1 ring-[var(--m3-primary)] border-white'
                        : 'border-black/25'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  type="color"
                  aria-label={pick('Warna bingkai kustom', 'Custom border color')}
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  className="w-7 h-7 rounded-lg border border-[var(--m3-outline-variant)] bg-transparent cursor-pointer"
                />
              </div>
            </div>
            <div>
              <label htmlFor="pb-width" className="block text-xs font-bold text-[var(--m3-on-surface-variant)] mb-1.5">
                {pick('Ketebalan:', 'Width:')}{' '}
                <span className="font-mono text-[var(--m3-on-surface)]">{widthPx} px</span>
              </label>
              <input
                id="pb-width"
                type="range"
                min={1}
                max={6}
                step={0.5}
                disabled={boxType === 'none'}
                value={widthPx}
                onChange={(e) => setWidthPx(parseFloat(e.target.value))}
                className="w-full accent-[var(--m3-primary)]"
              />
            </div>
          </div>
        </div>

        {/* Live A4 Mini Preview */}
        <div className="flex flex-col items-center justify-center rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] p-3">
          <div className="text-[10px] font-bold uppercase text-[var(--m3-on-surface-variant)] mb-2">
            {t('modal.common.preview')}
          </div>
          <div className="w-[92px] h-[128px] bg-white rounded-sm shadow-sm border border-slate-300 p-2 relative flex items-center justify-center">
            <div
              className="w-full h-full p-2 flex flex-col gap-1.5"
              style={{
                border:
                  boxType === 'none'
                    ? '1px dashed #CBD5E1'
                    : `${Math.max(1, lineStyle === 'double' ? Math.max(3, widthPx) : widthPx)}px ${cssBorderStyle} ${colorHex}`,
                boxShadow: boxType === 'none' ? 'none' : cssShadow,
              }}
            >
              <div className="h-1.5 w-10 mx-auto rounded-full bg-slate-700" />
              <div className="h-1 w-full rounded-full bg-slate-300" />
              <div className="h-1 w-full rounded-full bg-slate-300" />
              <div className="h-1 w-4/5 rounded-full bg-slate-300" />
              <div className="h-1 w-full rounded-full bg-slate-200 mt-1" />
              <div className="h-1 w-3/4 rounded-full bg-slate-200" />
            </div>
          </div>
        </div>
      </div>
    </ToolModalShell>
  );
};

/* ============================================================================
   2. BIBTEX / RIS IMPORTER MODAL (References Tab -> Import BibTeX/RIS)
   ============================================================================ */
interface BibTexImportModalProps {
  open: boolean;
  onClose: () => void;
  onImportItems: (items: Array<Omit<BibliographyItem, 'id'>>) => void;
}

const SAMPLE_BIBTEX = `@article{santoso2024,
  author = {Santoso, Budi and Wijaya, Rina},
  title = {Optimasi Sistem Informasi Akademik Berbasis Web},
  journal = {Jurnal Teknologi Informasi Indonesia},
  year = {2024}
}`;

export const BibTexImportModal: React.FC<BibTexImportModalProps> = ({
  open,
  onClose,
  onImportItems,
}) => {
  const { t, pick } = useI18n();
  const [rawText, setRawText] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const parsed = useMemo(() => parseBibTexOrRis(rawText), [rawText]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const text = await f.text();
    setRawText(text);
  };

  return (
    <ToolModalShell
      open={open}
      title={t('bibtex.title')}
      subtitle={t('bibtex.subtitle')}
      icon={<BookMarked className="w-5 h-5" />}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            {t('modal.common.cancel')}
          </button>
          <button
            type="button"
            disabled={parsed.length === 0}
            onClick={() => {
              onImportItems(parsed);
              setRawText('');
              onClose();
            }}
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold disabled:opacity-45 cursor-pointer"
          >
            {t('bibtex.importCount', { count: parsed.length })}
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <input
            ref={fileRef}
            type="file"
            accept=".bib,.ris,.txt"
            onChange={handleFile}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="m3-tactile h-8 px-3 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {pick('Pilih Berkas .bib / .ris', 'Choose .bib / .ris File')}
          </button>
          <button
            type="button"
            onClick={() => setRawText(SAMPLE_BIBTEX)}
            className="m3-tactile h-8 px-3 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-xs font-semibold text-[var(--m3-on-surface)] cursor-pointer"
          >
            {pick('Muat Contoh BibTeX', 'Load Sample BibTeX')}
          </button>
        </div>

        <textarea
          rows={6}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={pick(
            'Tempel entri @article{...} (BibTeX) atau TY  - JOUR ... ER  - (RIS) di sini...',
            'Paste @article{...} (BibTeX) or TY  - JOUR ... ER  - (RIS) entries here...'
          )}
          className="w-full rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] p-3 text-xs font-mono text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
        />

        <div className="space-y-1.5">
          <div className="text-xs font-bold text-[var(--m3-on-surface-variant)]">
            {pick(
              `Terdeteksi: ${parsed.length} referensi siap masuk Daftar Pustaka`,
              `Detected: ${parsed.length} ${parsed.length === 1 ? 'reference' : 'references'} ready for Bibliography`
            )}
          </div>
          {parsed.length > 0 && (
            <div className="max-h-36 overflow-y-auto space-y-1.5">
              {parsed.map((item, i) => (
                <div
                  key={`${item.title}-${i}`}
                  className="p-2.5 rounded-xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] text-xs"
                >
                  <div className="font-bold text-[var(--m3-on-surface)]">{item.title}</div>
                  <div className="text-[11px] text-[var(--m3-on-surface-variant)]">
                    {item.author} ({item.year}) · {item.publisher}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ToolModalShell>
  );
};

/* ============================================================================
   3. TABLE OF AUTHORITIES MODAL (References Tab -> Table of Authorities)
   ============================================================================ */
interface TableOfAuthoritiesModalProps {
  open: boolean;
  initialText?: string;
  activeSectionId: string;
  citations: AuthorityCitation[];
  onClose: () => void;
  onAddCitation: (citation: Omit<AuthorityCitation, 'id'>) => void;
  onRemoveCitation: (id: string) => void;
  onInsertTableOfAuthorities: () => void;
}

const AUTHORITY_CATEGORIES: AuthorityCategory[] = [
  'Undang-Undang',
  'Peraturan Pemerintah',
  'Putusan',
  'Doktrin',
];

const AUTHORITY_CATEGORY_EN: Record<AuthorityCategory, string> = {
  'Undang-Undang': 'Statutes',
  'Peraturan Pemerintah': 'Regulations',
  Putusan: 'Cases',
  Doktrin: 'Legal Doctrine',
};

export const TableOfAuthoritiesModal: React.FC<TableOfAuthoritiesModalProps> = ({
  open,
  initialText = '',
  activeSectionId,
  citations,
  onClose,
  onAddCitation,
  onRemoveCitation,
  onInsertTableOfAuthorities,
}) => {
  const { isEn, t, pick } = useI18n();
  const [text, setText] = useState(initialText);
  const [category, setCategory] = useState<AuthorityCategory>('Undang-Undang');

  useEffect(() => {
    if (open) setText(initialText);
  }, [open, initialText]);

  const getAuthorityCatLabel = (cat: AuthorityCategory) =>
    isEn ? AUTHORITY_CATEGORY_EN[cat] || cat : cat;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    onAddCitation({ text: clean, category, sectionId: activeSectionId });
    setText('');
  };

  return (
    <ToolModalShell
      open={open}
      title={t('toa.title')}
      subtitle={t('toa.subtitle')}
      icon={<Scale className="w-5 h-5" />}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            {t('modal.common.close')}
          </button>
          <button
            type="button"
            disabled={citations.length === 0}
            onClick={() => {
              onInsertTableOfAuthorities();
              onClose();
            }}
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold disabled:opacity-45 cursor-pointer"
          >
            {t('toa.insertCount', { count: citations.length })}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <form onSubmit={handleAdd} className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_170px] gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={pick(
                'Contoh: UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi',
                'Example: Law No. 27 of 2022 on Personal Data Protection'
              )}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-xs text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as AuthorityCategory)}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2.5 text-xs font-semibold text-[var(--m3-on-surface)]"
            >
              {AUTHORITY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {getAuthorityCatLabel(cat)}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="m3-tactile h-8 px-4 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {pick('Tandai Kutipan Otoritas', 'Mark Authority Citation')}
          </button>
        </form>

        <div className="space-y-1.5">
          <div className="text-xs font-bold text-[var(--m3-on-surface-variant)]">
            {pick(
              `Kutipan Otoritas Terdaftar (${citations.length})`,
              `Marked Authority Citations (${citations.length})`
            )}
          </div>
          {citations.length === 0 ? (
            <p className="text-xs text-[var(--m3-on-surface-variant)] bg-[var(--m3-surface-container-low)] rounded-xl p-3">
              {pick(
                'Belum ada kutipan hukum/regulasi yang ditandai.',
                'No legal or regulatory citations have been marked yet.'
              )}
            </p>
          ) : (
            <div className="max-h-52 overflow-y-auto space-y-1.5">
              {citations.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] text-xs"
                >
                  <div className="min-w-0">
                    <span className="inline-block px-1.5 py-0.5 rounded bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-[10px] font-bold mr-1.5">
                      {getAuthorityCatLabel(c.category)}
                    </span>
                    <span className="font-medium text-[var(--m3-on-surface)]">{c.text}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveCitation(c.id)}
                    aria-label={pick('Hapus kutipan otoritas', 'Remove authority citation')}
                    className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ToolModalShell>
  );
};

/* ============================================================================
   4. MATCH FIELDS MODAL (Mailings Tab -> Match Fields)
   ============================================================================ */
interface MatchFieldsModalProps {
  open: boolean;
  mapping: MailMergeFieldMapping;
  onClose: () => void;
  onSave: (next: MailMergeFieldMapping) => void;
}

export const MatchFieldsModal: React.FC<MatchFieldsModalProps> = ({
  open,
  mapping,
  onClose,
  onSave,
}) => {
  const { t, pick } = useI18n();
  const [draft, setDraft] = useState<MailMergeFieldMapping>(mapping);

  useEffect(() => {
    if (open) setDraft(mapping);
  }, [open, mapping]);

  const sourceColumns = ['nama', 'nim', 'prodi', 'keterangan'];

  return (
    <ToolModalShell
      open={open}
      title={t('matchFields.title')}
      subtitle={t('matchFields.subtitle')}
      icon={<Link2 className="w-5 h-5" />}
      maxWidthClass="max-w-md"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            {t('modal.common.cancel')}
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
          >
            {t('matchFields.save')}
          </button>
        </>
      }
    >
      <div className="space-y-3">
        {(
          [
            ['nama', pick('Nama Lengkap ({{Nama}})', 'Full Name ({{Nama}})')],
            ['nim', pick('Nomor Induk / ID ({{NIM}})', 'Student / User ID ({{NIM}})')],
            ['prodi', pick('Program Studi / Instansi ({{Prodi}})', 'Study Program / Org ({{Prodi}})')],
            ['keterangan', pick('Keterangan / Status ({{Keterangan}})', 'Notes / Status ({{Keterangan}})')],
          ] as const
        ).map(([fieldKey, label]) => (
          <div key={fieldKey} className="grid grid-cols-[1fr_140px] items-center gap-2">
            <label htmlFor={`mf-${fieldKey}`} className="text-xs font-semibold text-[var(--m3-on-surface)]">
              {label}
            </label>
            <select
              id={`mf-${fieldKey}`}
              value={draft[fieldKey]}
              onChange={(e) => setDraft((prev) => ({ ...prev, [fieldKey]: e.target.value }))}
              className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-2 text-xs font-semibold text-[var(--m3-on-surface)]"
            >
              {sourceColumns.map((col) => (
                <option key={col} value={col}>
                  {pick(`Kolom: ${col}`, `Column: ${col}`)}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </ToolModalShell>
  );
};

/* ============================================================================
   5. FIND RECIPIENT MODAL (Mailings Tab -> Find Recipient)
   ============================================================================ */
interface FindRecipientModalProps {
  open: boolean;
  recipients: MailMergeRecipient[];
  onClose: () => void;
  onSelectIndex: (index: number) => void;
}

export const FindRecipientModal: React.FC<FindRecipientModalProps> = ({
  open,
  recipients,
  onClose,
  onSelectIndex,
}) => {
  const { isEn, t, pick } = useI18n();
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recipients
      .map((r, idx) => ({ r, idx }))
      .filter(({ r }) =>
        !q
          ? true
          : r.nama.toLowerCase().includes(q) ||
            r.nim.toLowerCase().includes(q) ||
            r.prodi.toLowerCase().includes(q) ||
            r.keterangan.toLowerCase().includes(q)
      );
  }, [recipients, query]);

  return (
    <ToolModalShell
      open={open}
      title={t('findRecipient.title')}
      subtitle={t('findRecipient.subtitle')}
      icon={<Search className="w-5 h-5" />}
      maxWidthClass="max-w-lg"
      onClose={onClose}
    >
      <div className="space-y-3">
        <input
          type="text"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={pick(
            'Ketik nama, NIM, atau program studi...',
            'Type name, ID, or study program...'
          )}
          className="w-full h-10 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
        />
        <div className="max-h-64 overflow-y-auto space-y-1.5">
          {matches.length === 0 ? (
            <p className="text-xs text-[var(--m3-on-surface-variant)] p-3 text-center">
              {isEn ? (
                <>No recipients match &ldquo;{query}&rdquo;.</>
              ) : (
                <>Tidak ada penerima yang cocok dengan &ldquo;{query}&rdquo;.</>
              )}
            </p>
          ) : (
            matches.map(({ r, idx }) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  onSelectIndex(idx);
                  onClose();
                }}
                className="m3-tactile w-full text-left px-3 py-2.5 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[var(--m3-on-surface)] truncate">
                    #{idx + 1} · {r.nama}
                  </div>
                  <div className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                    {pick('NIM', 'ID')} {r.nim} · {r.prodi} · {r.keterangan}
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-[var(--m3-primary)] shrink-0">
                  {t('modal.common.open')}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </ToolModalShell>
  );
};

/* ============================================================================
   6. ACCESSIBILITY CHECKER MODAL (Review Tab -> Check Accessibility)
   ============================================================================ */
export interface AccessibilityIssue {
  id: string;
  sectionId: string;
  sectionTitle: string;
  kind: 'missing-alt' | 'heading-skip' | 'table-no-header' | 'low-contrast';
  message: string;
  fixable: boolean;
}

function scanDocumentAccessibility(doc: AwanDocument, isEn: boolean): AccessibilityIssue[] {
  const issues: AccessibilityIssue[] = [];
  if (typeof DOMParser === 'undefined') return issues;
  const parser = new DOMParser();

  for (const sec of doc.sections) {
    if (!sec.contentHtml) continue;
    const parsed = parser.parseFromString(`<div>${sec.contentHtml}</div>`, 'text/html');
    const root = parsed.body.firstElementChild;
    if (!root) continue;

    // 1. Images without alt
    root.querySelectorAll('img').forEach((img, idx) => {
      const alt = (img.getAttribute('alt') || '').trim();
      if (!alt) {
        issues.push({
          id: `${sec.id}-alt-${idx}`,
          sectionId: sec.id,
          sectionTitle: sec.title,
          kind: 'missing-alt',
          message: isEn
            ? `Image #${idx + 1} is missing alternative text (alt text).`
            : `Gambar #${idx + 1} belum memiliki teks alternatif (alt text).`,
          fixable: true,
        });
      }
    });

    // 2. Skipped heading levels (e.g. H1 -> H3)
    const headings = Array.from(root.querySelectorAll('h1,h2,h3,h4,h5,h6')).map((el) =>
      parseInt(el.tagName.slice(1), 10)
    );
    for (let i = 1; i < headings.length; i++) {
      if (headings[i] - headings[i - 1] > 1) {
        issues.push({
          id: `${sec.id}-hdg-${i}`,
          sectionId: sec.id,
          sectionTitle: sec.title,
          kind: 'heading-skip',
          message: isEn
            ? `Skipped heading level detected (Heading ${headings[i - 1]} directly to Heading ${headings[i]}).`
            : `Lompatan level judul terdeteksi (Heading ${headings[i - 1]} langsung ke Heading ${headings[i]}).`,
          fixable: false,
        });
      }
    }

    // 3. Tables without <thead> or <th>
    root.querySelectorAll('table').forEach((tbl, idx) => {
      const hasTh = tbl.querySelectorAll('th').length > 0;
      const isLayoutTable = tbl.style.border === 'none' || /border:\s*none/i.test(tbl.getAttribute('style') || '');
      if (!hasTh && !isLayoutTable) {
        issues.push({
          id: `${sec.id}-tbl-${idx}`,
          sectionId: sec.id,
          sectionTitle: sec.title,
          kind: 'table-no-header',
          message: isEn
            ? `Table #${idx + 1} does not have a header row (<th>) for screen readers.`
            : `Tabel #${idx + 1} belum memiliki baris header (<th>) untuk pembaca layar.`,
          fixable: true,
        });
      }
    });

    // 4. Low-contrast light inline text colors on white paper
    root.querySelectorAll<HTMLElement>('[style*="color"]').forEach((el, idx) => {
      const color = (el.style.color || '').toLowerCase();
      if (
        color === 'white' ||
        color === 'yellow' ||
        color === '#ffffff' ||
        color === '#fff' ||
        color === 'rgb(255, 255, 255)' ||
        color === 'rgb(255, 255, 0)' ||
        color === 'rgb(226, 232, 240)'
      ) {
        issues.push({
          id: `${sec.id}-ctr-${idx}`,
          sectionId: sec.id,
          sectionTitle: sec.title,
          kind: 'low-contrast',
          message: isEn
            ? `Light text color (${color}) may be hard to read on white paper.`
            : `Teks dengan warna terang (${color}) berisiko sulit dibaca di kertas putih.`,
          fixable: true,
        });
      }
    });
  }

  return issues;
}

interface AccessibilityCheckModalProps {
  open: boolean;
  doc: AwanDocument;
  onClose: () => void;
  onJumpToSection: (sectionId: string) => void;
  onAutoFixIssue: (issue: AccessibilityIssue) => void;
}

export const AccessibilityCheckModal: React.FC<AccessibilityCheckModalProps> = ({
  open,
  doc,
  onClose,
  onJumpToSection,
  onAutoFixIssue,
}) => {
  const { isEn, t, pick } = useI18n();
  const issues = useMemo(
    () => (open ? scanDocumentAccessibility(doc, isEn) : []),
    [open, doc, isEn]
  );

  return (
    <ToolModalShell
      open={open}
      title={t('a11y.title')}
      subtitle={t('a11y.subtitle')}
      icon={<Accessibility className="w-5 h-5" />}
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
        >
          {t('modal.common.done')}
        </button>
      }
    >
      {issues.length === 0 ? (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
          <div className="text-sm font-bold text-[var(--m3-on-surface)]">
            {pick('Tidak Ada Masalah Aksesibilitas Ditemukan', 'No Accessibility Issues Found')}
          </div>
          <p className="text-xs text-[var(--m3-on-surface-variant)]">
            {pick(
              'Semua gambar memiliki teks alternatif, struktur judul rapi, tabel terstruktur, dan kontras teks aman dibaca.',
              'All images have alt text, heading levels are in order, tables have headers, and text contrast is readable.'
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {pick(
                `Ditemukan ${issues.length} temuan aksesibilitas`,
                `Found ${issues.length} accessibility ${issues.length === 1 ? 'issue' : 'issues'}`
              )}
            </span>
          </div>
          <div className="space-y-2">
            {issues.map((issue) => (
              <div
                key={issue.id}
                className="p-3 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[var(--m3-primary)] truncate">
                    {issue.sectionTitle}
                  </div>
                  <div className="text-xs text-[var(--m3-on-surface)] mt-0.5">{issue.message}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {issue.fixable && (
                    <button
                      type="button"
                      onClick={() => onAutoFixIssue(issue)}
                      className="m3-tactile h-7 px-2.5 rounded-lg bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-[11px] font-semibold cursor-pointer"
                    >
                      {t('modal.common.fix')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToSection(issue.sectionId);
                      onClose();
                    }}
                    className="m3-tactile h-7 px-2.5 rounded-lg bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-[11px] font-semibold cursor-pointer"
                  >
                    {t('modal.common.open')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </ToolModalShell>
  );
};

/* ============================================================================
   7. REVIEWING PANE PANEL (Review Tab -> Reviewing Pane)
   ============================================================================ */
interface RevisionItem {
  id: string;
  sectionId: string;
  sectionTitle: string;
  kind: 'ins' | 'del';
  indexInSection: number;
  text: string;
}

interface ReviewingPanePanelProps {
  open: boolean;
  doc: AwanDocument;
  onClose: () => void;
  onJumpToSection: (sectionId: string) => void;
  onResolveRevision: (sectionId: string, indexInSection: number, action: 'accept' | 'reject') => void;
  onDeleteComment: (commentId: string) => void;
}

export const ReviewingPanePanel: React.FC<ReviewingPanePanelProps> = ({
  open,
  doc,
  onClose,
  onJumpToSection,
  onResolveRevision,
  onDeleteComment,
}) => {
  const { isEn, t, pick } = useI18n();
  const [filter, setFilter] = useState<'all' | 'revisions' | 'comments'>('all');

  const revisions = useMemo<RevisionItem[]>(() => {
    if (!open || typeof DOMParser === 'undefined') return [];
    const parser = new DOMParser();
    const list: RevisionItem[] = [];
    for (const sec of doc.sections) {
      if (!/<(?:ins|del)\b/i.test(sec.contentHtml || '')) continue;
      const parsed = parser.parseFromString(`<div>${sec.contentHtml}</div>`, 'text/html');
      const nodes = parsed.body.querySelectorAll('ins.track-ins, del.track-del');
      nodes.forEach((node, idx) => {
        list.push({
          id: `${sec.id}-rev-${idx}`,
          sectionId: sec.id,
          sectionTitle: sec.title,
          kind: node.tagName.toLowerCase() === 'ins' ? 'ins' : 'del',
          indexInSection: idx,
          text: (node.textContent || '').trim() || (isEn ? '(empty)' : '(kosong)'),
        });
      });
    }
    return list;
  }, [open, doc.sections, isEn]);

  if (!open) return null;

  const comments: ReviewComment[] = doc.comments || [];

  return (
    <aside
      aria-label={t('reviewPane.ariaLabel')}
      className="no-print m3-slide-in-right w-72 sm:w-80 shrink-0 h-full bg-[var(--m3-surface)] border-l border-[var(--m3-outline-variant)] flex flex-col overflow-hidden text-[var(--m3-on-surface)]"
    >
      <div className="shrink-0 px-3.5 py-3 bg-[var(--m3-surface-container)] border-b border-[var(--m3-outline-variant)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FileDiff className="w-4 h-4 text-[var(--m3-primary)] shrink-0" />
          <div className="min-w-0">
            <h2 className="text-xs font-bold truncate">{t('reviewPane.title')}</h2>
            <div className="text-[10.5px] text-[var(--m3-on-surface-variant)]">
              {pick(
                `${revisions.length} revisi · ${comments.length} komentar`,
                `${revisions.length} ${revisions.length === 1 ? 'revision' : 'revisions'} · ${comments.length} ${comments.length === 1 ? 'comment' : 'comments'}`
              )}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('reviewPane.closeAria')}
          className="h-7 w-7 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="shrink-0 px-3 py-2 flex items-center gap-1 border-b border-[var(--m3-outline-variant)]">
        {(
          [
            ['all', t('modal.common.all')],
            ['revisions', pick(`Revisi (${revisions.length})`, `Revisions (${revisions.length})`)],
            ['comments', pick(`Komentar (${comments.length})`, `Comments (${comments.length})`)],
          ] as const
        ).map(([id, lbl]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`flex-1 h-7 rounded-lg text-[11px] font-semibold cursor-pointer ${
              filter === id
                ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {(filter === 'all' || filter === 'revisions') &&
          revisions.map((rev) => (
            <div
              key={rev.id}
              className="p-2.5 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    rev.kind === 'ins'
                      ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                      : 'bg-red-500/15 text-red-700 dark:text-red-300'
                  }`}
                >
                  {rev.kind === 'ins'
                    ? pick('+ Sisipan', '+ Insertion')
                    : pick('- Penghapusan', '- Deletion')}
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToSection(rev.sectionId)}
                  className="text-[10.5px] font-semibold text-[var(--m3-primary)] hover:underline truncate max-w-[130px] cursor-pointer"
                >
                  {rev.sectionTitle}
                </button>
              </div>
              <div className="text-xs text-[var(--m3-on-surface)] break-words line-clamp-3">
                &ldquo;{rev.text}&rdquo;
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => onResolveRevision(rev.sectionId, rev.indexInSection, 'accept')}
                  className="m3-tactile flex-1 h-6 rounded-lg bg-emerald-600 text-white text-[10.5px] font-semibold cursor-pointer"
                >
                  {pick('Terima', 'Accept')}
                </button>
                <button
                  type="button"
                  onClick={() => onResolveRevision(rev.sectionId, rev.indexInSection, 'reject')}
                  className="m3-tactile flex-1 h-6 rounded-lg bg-red-600 text-white text-[10.5px] font-semibold cursor-pointer"
                >
                  {pick('Tolak', 'Reject')}
                </button>
              </div>
            </div>
          ))}

        {(filter === 'all' || filter === 'comments') &&
          comments.map((cmt) => {
            const sec = doc.sections.find((s) => s.id === cmt.sectionId);
            return (
              <div
                key={cmt.id}
                className="p-2.5 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[var(--m3-primary)]">
                    <MessageSquare className="w-3 h-3" />
                    {cmt.author}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteComment(cmt.id)}
                    aria-label={pick('Hapus komentar', 'Delete comment')}
                    className="p-1 rounded text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-xs text-[var(--m3-on-surface)]">{cmt.text}</p>
                {sec && (
                  <button
                    type="button"
                    onClick={() => onJumpToSection(sec.id)}
                    className="text-[10.5px] text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-primary)] hover:underline cursor-pointer"
                  >
                    {pick(`Bagian: ${sec.title}`, `Section: ${sec.title}`)}
                  </button>
                )}
              </div>
            );
          })}

        {revisions.length === 0 && comments.length === 0 && (
          <p className="text-xs text-[var(--m3-on-surface-variant)] text-center py-6">
            {pick(
              'Belum ada revisi lacak perubahan atau komentar pada dokumen ini.',
              'No tracked revisions or comments in this document yet.'
            )}
          </p>
        )}
      </div>
    </aside>
  );
};

/* ============================================================================
   8. COMPARE DOCUMENTS MODAL (Review Tab -> Compare)
   ============================================================================ */
interface DiffLine {
  type: 'same' | 'added' | 'removed';
  text: string;
}

function computeLineDiff(baseLines: string[], currentLines: string[]): DiffLine[] {
  const baseSet = new Set(baseLines);
  const currSet = new Set(currentLines);
  const out: DiffLine[] = [];
  let bi = 0;
  let ci = 0;
  while (bi < baseLines.length || ci < currentLines.length) {
    if (bi < baseLines.length && ci < currentLines.length && baseLines[bi] === currentLines[ci]) {
      out.push({ type: 'same', text: currentLines[ci] });
      bi++;
      ci++;
    } else if (bi < baseLines.length && !currSet.has(baseLines[bi])) {
      out.push({ type: 'removed', text: baseLines[bi] });
      bi++;
    } else if (ci < currentLines.length && !baseSet.has(currentLines[ci])) {
      out.push({ type: 'added', text: currentLines[ci] });
      ci++;
    } else if (ci < currentLines.length) {
      out.push({ type: 'added', text: currentLines[ci] });
      ci++;
    } else {
      out.push({ type: 'removed', text: baseLines[bi] });
      bi++;
    }
  }
  return out;
}

interface CompareDocumentsModalProps {
  open: boolean;
  activeDoc: AwanDocument;
  storedDocuments: StoredDocumentSummary[];
  onLoadStoredDocument: (id: string) => Promise<AwanDocument | null>;
  onClose: () => void;
}

export const CompareDocumentsModal: React.FC<CompareDocumentsModalProps> = ({
  open,
  activeDoc,
  storedDocuments,
  onLoadStoredDocument,
  onClose,
}) => {
  const { t, pick } = useI18n();
  const [compareLabel, setCompareLabel] = useState<string>('');
  const [baseLines, setBaseLines] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const activeLines = useMemo(
    () =>
      activeDoc.sections
        .map((s) => `${s.title}: ${stripHtml(s.contentHtml || '')}`.trim())
        .filter((l) => l.length > 0),
    [activeDoc.sections]
  );

  const diffLines = useMemo(() => {
    if (!baseLines) return [];
    return computeLineDiff(baseLines, activeLines);
  }, [baseLines, activeLines]);

  const stats = useMemo(
    () => ({
      added: diffLines.filter((d) => d.type === 'added').length,
      removed: diffLines.filter((d) => d.type === 'removed').length,
      same: diffLines.filter((d) => d.type === 'same').length,
    }),
    [diffLines]
  );

  const handleFileCompare = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLoading(true);
    try {
      if (file.name.toLowerCase().endsWith('.docx')) {
        const { importDocumentFile } = await import('../../utils/documentImporter');
        const imported = await importDocumentFile(file);
        setBaseLines(
          imported.document.sections
            .map((s) => `${s.title}: ${stripHtml(s.contentHtml || '')}`.trim())
            .filter(Boolean)
        );
      } else {
        const txt = await file.text();
        setBaseLines(
          txt
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean)
        );
      }
      setCompareLabel(file.name);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectStored = async (id: string) => {
    if (!id) return;
    setLoading(true);
    try {
      const other = await onLoadStoredDocument(id);
      if (other) {
        setBaseLines(
          other.sections
            .map((s) => `${s.title}: ${stripHtml(s.contentHtml || '')}`.trim())
            .filter(Boolean)
        );
        setCompareLabel(other.metadata.projectTitle || pick('Dokumen Tersimpan', 'Saved Document'));
      }
    } finally {
      setLoading(false);
    }
  };

  const otherDocs = storedDocuments.filter((d) => d.id !== activeDoc.id);

  return (
    <ToolModalShell
      open={open}
      title={t('compare.title')}
      subtitle={t('compare.subtitle')}
      icon={<GitCompare className="w-5 h-5" />}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
        >
          {t('modal.common.close')}
        </button>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".docx,.txt,.md"
            onChange={handleFileCompare}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="m3-tactile h-9 px-3.5 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <FileUp className="w-4 h-4" />
            {pick('Unggah File Pembanding (.docx / .txt)', 'Upload Comparison File (.docx / .txt)')}
          </button>

          {otherDocs.length > 0 && (
            <select
              defaultValue=""
              onChange={(e) => handleSelectStored(e.target.value)}
              className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-xs font-semibold text-[var(--m3-on-surface)]"
            >
              <option value="">
                {pick('Atau pilih dokumen tersimpan...', 'Or choose a saved document...')}
              </option>
              {otherDocs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
          )}
        </div>

        {loading && (
          <div className="text-xs text-[var(--m3-on-surface-variant)] py-4 text-center">
            {pick('Menganalisis perbedaan dokumen...', 'Analyzing document differences...')}
          </div>
        )}

        {baseLines && !loading && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[var(--m3-on-surface)]">
                {pick(`Pembanding: ${compareLabel}`, `Comparing against: ${compareLabel}`)}
              </span>
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold">
                  +{stats.added} {pick('ditambah', 'added')}
                </span>
                <span className="px-2 py-0.5 rounded bg-red-500/15 text-red-700 dark:text-red-300 font-bold">
                  -{stats.removed} {pick('dihapus', 'removed')}
                </span>
                <span className="text-[var(--m3-on-surface-variant)]">
                  {stats.same} {pick('sama', 'unchanged')}
                </span>
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] p-3 space-y-1.5 text-xs font-mono">
              {diffLines.map((line, idx) => (
                <div
                  key={idx}
                  className={`px-2 py-1 rounded-lg break-words ${
                    line.type === 'added'
                      ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                      : line.type === 'removed'
                        ? 'bg-red-500/15 text-red-800 dark:text-red-200 line-through'
                        : 'text-[var(--m3-on-surface-variant)]'
                  }`}
                >
                  <span className="font-bold mr-1.5">
                    {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
                  </span>
                  {line.text.slice(0, 260)}
                  {line.text.length > 260 ? '...' : ''}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ToolModalShell>
  );
};

/* ============================================================================
   9. PROTECT DOCUMENT MODAL (Review Tab -> Protect Document with PIN)
   ============================================================================ */
function hashLocalPin(pin: string): string {
  let h = 2166136261;
  for (let i = 0; i < pin.length; i++) {
    h ^= pin.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `pin_${(h >>> 0).toString(16)}`;
}

interface ProtectDocumentModalProps {
  open: boolean;
  isLocked: boolean;
  existingPinHash?: string;
  onClose: () => void;
  onLock: (pinHash?: string) => void;
  onUnlock: () => void;
}

export const ProtectDocumentModal: React.FC<ProtectDocumentModalProps> = ({
  open,
  isLocked,
  existingPinHash,
  onClose,
  onLock,
  onUnlock,
}) => {
  const { isEn, t, pick } = useI18n();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setPin('');
      setError('');
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pin.trim();
    if (isLocked) {
      if (existingPinHash && hashLocalPin(clean) !== existingPinHash) {
        setError(
          pick(
            'PIN tidak cocok. Masukkan PIN yang dipakai saat mengunci dokumen.',
            'Incorrect PIN. Enter the PIN used when locking this document.'
          )
        );
        return;
      }
      onUnlock();
      onClose();
    } else {
      if (clean && !/^\d{4,8}$/.test(clean)) {
        setError(
          pick(
            'PIN opsional harus berupa 4 sampai 8 digit angka.',
            'Optional PIN must be 4 to 8 digits.'
          )
        );
        return;
      }
      onLock(clean ? hashLocalPin(clean) : undefined);
      onClose();
    }
  };

  return (
    <ToolModalShell
      open={open}
      title={isLocked ? t('protect.unlockTitle') : t('protect.lockTitle')}
      subtitle={
        isLocked
          ? pick(
              'Dokumen saat ini dalam mode Read-Only. Buka kunci untuk kembali menyunting.',
              'This document is currently in Read-Only mode. Unlock it to resume editing.'
            )
          : pick(
              'Kunci dokumen agar tidak terubah secara tidak sengaja. Tambahkan PIN lokal jika perlu.',
              'Lock the document to prevent accidental edits. Add an optional local PIN if needed.'
            )
      }
      icon={isLocked ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
      maxWidthClass="max-w-md"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            {t('modal.common.cancel')}
          </button>
          <button
            type="submit"
            form="protect-doc-form"
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isLocked ? <Check className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            {isLocked ? pick('Buka Kunci', 'Unlock') : pick('Aktifkan Read-Only', 'Enable Read-Only')}
          </button>
        </>
      }
    >
      <form id="protect-doc-form" onSubmit={handleSubmit} className="space-y-3">
        {(!isLocked || Boolean(existingPinHash)) && (
          <div className="space-y-1.5">
            <label htmlFor="protect-pin" className="block text-xs font-semibold text-[var(--m3-on-surface-variant)]">
              {isLocked
                ? pick('Masukkan PIN Pembuka Kunci', 'Enter Unlock PIN')
                : pick('PIN Lokal Opsional (4-8 digit angka)', 'Optional Local PIN (4–8 digits)')}
            </label>
            <input
              id="protect-pin"
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setError('');
              }}
              placeholder={
                isLocked
                  ? pick('Masukkan PIN...', 'Enter PIN...')
                  : pick('Kosongkan jika tanpa PIN', 'Leave blank for no PIN')
              }
              className="w-full h-10 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
            />
          </div>
        )}
        {isLocked && !existingPinHash && (
          <p className="text-xs text-[var(--m3-on-surface-variant)]">
            {isEn ? (
              <>
                This document was locked without a PIN. Click <strong>Unlock</strong> to continue editing.
              </>
            ) : (
              <>
                Dokumen ini dikunci tanpa PIN. Klik <strong>Buka Kunci</strong> untuk melanjutkan penyuntingan.
              </>
            )}
          </p>
        )}
        {error && <div className="text-xs font-semibold text-red-600 dark:text-red-400">{error}</div>}
      </form>
    </ToolModalShell>
  );
};
